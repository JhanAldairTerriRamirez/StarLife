import { z } from 'zod';

/**
 * Elimina únicamente caracteres de control ASCII (\u0000-\u001F y \u007F) y recorta espacios.
 * Conserva caracteres comerciales legítimos como apóstrofes, comillas, tildes y símbolos (&, ., -).
 */
export function limpiarTexto(valor) {
    if (typeof valor !== 'string') return '';
    return valor.replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

/**
 * Normaliza un número de celular peruano a exactamente 9 dígitos (9XXXXXXXX).
 * Acepta formatos como: 943000001, 943 000 001, +51943000001, +51 943 000 001, 51943000001.
 * Retorna null si el texto no corresponde a un celular peruano válido.
 */
export function normalizarTelefono(valor) {
    if (typeof valor !== 'string') return null;
    const limpio = limpiarTexto(valor);
    if (!limpio) return null;

    // Rechazar letras, '@' u otros caracteres ajenos a un teléfono (evita extraer dígitos de un email)
    if (!/^\(?\+?\s*[\d\s().-]+$/.test(limpio)) {
        return null;
    }

    const digitos = limpio.replace(/\D/g, '');
    if (/^9\d{8}$/.test(digitos)) {
        return digitos;
    }
    if (/^51(9\d{8})$/.test(digitos)) {
        return digitos.slice(2);
    }
    return null;
}

function cleanOptionalNullableText(schema) {
    return z.preprocess((val) => {
        if (val === undefined || val === null) return null;
        if (typeof val !== 'string') return val;
        const cleaned = limpiarTexto(val);
        return cleaned === '' ? null : cleaned;
    }, schema.nullable().optional());
}

const googleTokenField = z.string({
    invalid_type_error: 'El token de Google debe ser una cadena de texto'
})
    .trim()
    .min(1, 'El token de Google no puede estar vacío')
    .max(4096, 'El token de Google excede el límite permitido (4096 caracteres)');

/**
 * Regla compartida de contraseña robusta compatible con Bcrypt (máximo 72 bytes UTF-8)
 */
export const strongPasswordSchema = z.string({
    required_error: 'La contraseña es obligatoria',
    invalid_type_error: 'La contraseña debe ser una cadena de texto'
})
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .max(72, 'La contraseña no puede exceder los 72 caracteres')
    .regex(/[A-Za-z]/, 'La contraseña debe contener al menos una letra')
    .regex(/\d/, 'La contraseña debe contener al menos un número')
    .refine(
        (val) => Buffer.byteLength(val, 'utf8') <= 72,
        { message: 'La contraseña excede el límite de 72 bytes permitido por seguridad' }
    );

/**
 * Esquema de validación para POST /api/auth/login
 */
export const loginSchema = z.object({
    identificador: z.preprocess(
        (val) => (typeof val === 'string' ? limpiarTexto(val) : val),
        z.string({
            required_error: 'Debe proporcionar el identificador (correo o celular)',
            invalid_type_error: 'El identificador debe ser una cadena de texto'
        })
            .min(3, 'El identificador debe tener al menos 3 caracteres')
            .max(255, 'El identificador no puede exceder los 255 caracteres')
    ),
    password: z.string({
        required_error: 'Debe proporcionar la contraseña',
        invalid_type_error: 'La contraseña debe ser una cadena de texto'
    })
        .min(1, 'Debe ingresar su contraseña')
        .max(128, 'La contraseña no puede exceder los 128 caracteres')
});

/**
 * Esquema de validación estricta para POST /api/auth/register
 */
export const registerSchema = z.object({
    nombre_completo: z.preprocess(
        (val) => (typeof val === 'string' ? limpiarTexto(val) : val),
        z.string({
            required_error: 'El nombre de negocio o titular es obligatorio',
            invalid_type_error: 'El nombre de negocio o titular debe ser una cadena de texto'
        })
            .min(2, 'El nombre de negocio o titular debe tener al menos 2 caracteres')
            .max(100, 'El nombre de negocio o titular no puede exceder los 100 caracteres')
    ),

    email: z.preprocess(
        (val) => {
            if (val === undefined || val === null) return null;
            if (typeof val !== 'string') return val;
            const cleaned = limpiarTexto(val).toLowerCase();
            return cleaned === '' ? null : cleaned;
        },
        z.string({ invalid_type_error: 'El correo electrónico debe ser una cadena de texto' })
            .max(100, 'El correo electrónico no puede exceder los 100 caracteres')
            .email('El formato del correo electrónico es inválido')
            .nullable()
            .optional()
    ),

    telefono: cleanOptionalNullableText(
        z.string({ invalid_type_error: 'El número de celular debe ser una cadena de texto' })
    ).transform((val, ctx) => {
        if (val === null || val === undefined) return null;
        const normalized = normalizarTelefono(val);
        if (!normalized) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'El número de celular debe tener 9 dígitos y empezar con 9 (puede incluir prefijo +51 o 51)'
            });
            return z.NEVER;
        }
        return normalized;
    }),

    password: strongPasswordSchema,

    tipo_documento: z.preprocess(
        (val) => {
            if (val === undefined || val === null) return undefined;
            if (typeof val !== 'string') return val;
            const cleaned = limpiarTexto(val);
            return cleaned === '' ? undefined : cleaned;
        },
        z.enum(['RUC', 'DNI'], {
            errorMap: () => ({ message: "El tipo de documento debe ser 'RUC' o 'DNI'" })
        }).optional()
    ),

    numero_documento: cleanOptionalNullableText(
        z.string({ invalid_type_error: 'El número de documento debe ser una cadena de texto' })
    ),

    razon_social: cleanOptionalNullableText(
        z.string({ invalid_type_error: 'La razón social debe ser una cadena de texto' })
            .max(120, 'La razón social no puede exceder los 120 caracteres')
    ),

    contacto_encargado: cleanOptionalNullableText(
        z.string({ invalid_type_error: 'El contacto encargado debe ser una cadena de texto' })
            .max(80, 'El contacto encargado no puede exceder los 80 caracteres')
    ),

    direccion_texto: cleanOptionalNullableText(
        z.string({ invalid_type_error: 'La dirección debe ser una cadena de texto' })
            .min(5, 'La dirección debe tener al menos 5 caracteres')
            .max(200, 'La dirección no puede exceder los 200 caracteres')
    ),

    distrito: z.preprocess(
        (val) => {
            if (val === undefined || val === null) return 'Chimbote';
            if (typeof val !== 'string') return val;
            const cleaned = limpiarTexto(val);
            return cleaned === '' ? 'Chimbote' : cleaned;
        },
        z.string({ invalid_type_error: 'El distrito debe ser una cadena de texto' })
            .max(50, 'El distrito no puede exceder los 50 caracteres')
    ),

    referencia: cleanOptionalNullableText(
        z.string({ invalid_type_error: 'La referencia debe ser una cadena de texto' })
            .max(150, 'La referencia no puede exceder los 150 caracteres')
    )
}).superRefine((data, ctx) => {
    if (!data.email && !data.telefono) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['email'],
            message: 'Debe proporcionar al menos un medio de contacto válido (correo electrónico o celular)'
        });
    }

    if (data.numero_documento) {
        if (!/^\d+$/.test(data.numero_documento)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['numero_documento'],
                message: 'El número de documento debe contener únicamente dígitos'
            });
            return;
        }

        const len = data.numero_documento.length;
        if (data.tipo_documento === 'RUC' && len !== 11) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['numero_documento'],
                message: 'El RUC debe tener exactamente 11 dígitos'
            });
            return;
        }

        if (data.tipo_documento === 'DNI' && len !== 8) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['numero_documento'],
                message: 'El DNI debe tener exactamente 8 dígitos'
            });
            return;
        }

        if (!data.tipo_documento && len !== 11 && len !== 8) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['numero_documento'],
                message: 'El documento comercial debe tener 11 dígitos (RUC) u 8 dígitos (DNI)'
            });
        }
    }
}).transform((data) => {
    if (!data.numero_documento) {
        return {
            ...data,
            numero_documento: null,
            tipo_documento: undefined
        };
    }

    return {
        ...data,
        tipo_documento: data.tipo_documento || (data.numero_documento.length === 11 ? 'RUC' : 'DNI')
    };
});

/**
 * Esquema de validación para POST /api/auth/google
 */
export const googleAuthSchema = z.object({
    credential: googleTokenField.optional().nullable(),
    access_token: googleTokenField.optional().nullable()
}).refine(
    (data) => Boolean(data.credential || data.access_token),
    { message: 'Debe proporcionar credential o access_token de Google' }
);

/**
 * Esquema de validación para PATCH /api/auth/password
 */
export const changePasswordSchema = z.object({
    currentPassword: z.string({
        required_error: 'Debe proporcionar la contraseña actual',
        invalid_type_error: 'La contraseña actual debe ser una cadena de texto'
    })
        .min(1, 'Debe ingresar su contraseña actual')
        .max(128, 'La contraseña actual no puede exceder los 128 caracteres'),
    newPassword: strongPasswordSchema
}).refine(
    (data) => data.newPassword !== data.currentPassword,
    {
        path: ['newPassword'],
        message: 'La nueva contraseña debe ser diferente a la contraseña actual'
    }
);
