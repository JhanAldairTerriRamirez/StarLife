import { z } from 'zod';

/**
 * Esquema de validación para la creación de un nuevo pedido B2B o recompra
 */
export const crearPedidoSchema = z.object({
    cantidad: z.coerce
        .number({ invalid_type_error: 'La cantidad debe ser un número entero' })
        .int('La cantidad debe ser un número entero sin decimales')
        .min(5, 'El pedido mínimo para clientes B2B es de 5 recargas')
        .max(200, 'Para pedidos mayores a 200 bidones comuníquese directamente con la planta'),

    envasesNuevos: z.coerce
        .number({ invalid_type_error: 'La cantidad de envases debe ser un número' })
        .int('Los envases nuevos deben ser un número entero')
        .min(0, 'Los envases nuevos no pueden ser un número negativo')
        .max(200, 'El número máximo de envases nuevos permitidos por pedido es 200')
        .default(0),

    envasesVacios: z.coerce
        .number({ invalid_type_error: 'Los envases vacíos deben ser un número' })
        .int('Los envases vacíos deben ser un número entero')
        .min(0, 'Los envases vacíos no pueden ser negativos')
        .max(250, 'El número máximo de envases vacíos no puede exceder 250')
        .optional(),

    metodoPago: z.enum(
        ['Yape', 'Efectivo', 'Plin', 'Transferencia BCP', 'Transferencia Interbank', 'Crédito'],
        { errorMap: () => ({ message: 'Método de pago no válido para StarLife' }) }
    ).default('Yape'),

    turnoEntrega: z.string()
        .trim()
        .min(3, 'El turno de entrega debe tener al menos 3 caracteres')
        .max(100, 'El turno no debe exceder 100 caracteres')
        .default('Mañana, 8:00 a 13:00'),

    idDireccion: z.coerce
        .number()
        .int('El ID de dirección debe ser un entero')
        .positive('ID de dirección inválido')
        .optional(),

    direccionTexto: z.string()
        .trim()
        .min(5, 'La dirección debe tener al menos 5 caracteres')
        .max(200, 'La dirección no debe exceder 200 caracteres')
        .optional(),

    referencia: z.string()
        .trim()
        .max(150, 'La referencia no puede exceder 150 caracteres')
        .optional()
        .nullable(),

    distrito: z.string()
        .trim()
        .max(50, 'El distrito no puede exceder 50 caracteres')
        .default('Chimbote'),

    observaciones: z.string()
        .trim()
        .max(300, 'Las observaciones no pueden exceder 300 caracteres')
        .optional()
        .nullable()
});

/**
 * Esquema para guardar o actualizar dirección de entrega
 */
export const guardarDireccionSchema = z.object({
    idDireccion: z.preprocess(
        (val) => (val === null || val === '' ? undefined : val),
        z.coerce.number().int().positive().optional()
    ),
    direccionTexto: z.string().trim().min(5, 'La dirección debe tener al menos 5 caracteres').max(255),
    referencia: z.string().trim().max(255).optional().nullable(),
    distrito: z.string().trim().max(100).default('Chimbote')
});

/**
 * Esquema para registrar comprobante o código de operación de pago digital
 */
export const registrarComprobanteSchema = z.object({
    codigoOperacion: z.string()
        .trim()
        .min(4, 'El código de operación debe tener al menos 4 caracteres')
        .max(50, 'El código de operación no puede superar 50 caracteres')
        .optional(),

    voucherUrl: z.string()
        .url('La URL del comprobante debe ser válida')
        .optional()
}).refine(data => data.codigoOperacion || data.voucherUrl, {
    message: 'Debe ingresar el código de operación o el enlace a la captura del comprobante'
});

/**
 * Esquema para validación de pago por parte del personal de planta
 */
export const validarPagoSchema = z.object({
    codigoOperacion: z.string().trim().max(50).optional(),
    idCajaTurno: z.coerce.number().int().positive('El ID del turno de caja debe ser un número positivo').optional(),
    observaciones: z.string().max(200, 'Las observaciones no pueden superar 200 caracteres').optional()
});

/**
 * Esquema para rechazo de comprobante de pago por el cajero / supervisor
 */
export const rechazarPagoSchema = z.object({
    motivo: z.string({ required_error: 'El motivo del rechazo es obligatorio' })
        .trim()
        .min(3, 'El motivo del rechazo debe tener al menos 3 caracteres')
        .max(200, 'El motivo del rechazo no puede superar 200 caracteres')
});

/**
 * Esquema para filtrado de pagos validados
 */
export const consultarValidadosSchema = z.object({
    fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha inválido (debe ser YYYY-MM-DD)').optional(),
    turno: z.string().trim().max(50).optional(),
    idCajaTurno: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50).optional(),
    offset: z.coerce.number().int().min(0).default(0).optional()
});

/**
 * Esquema para asignación de programación y turno por logística
 */
export const programarEntregaSchema = z.object({
    fechaProgramada: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha inválido (debe ser YYYY-MM-DD)'),
    turnoEntrega: z.enum(['Mañana, 8:00 a 13:00', 'Tarde, 14:00 a 18:00']),
    estadoPedido: z.enum(['Aprobado', 'En Ruta', 'Entregado']).optional()
});

/**
 * Esquema para cancelación de pedido pendiente por el cliente dueño
 */
export const cancelarPedidoSchema = z.object({
    motivo: z.string()
        .trim()
        .min(3, 'El motivo debe tener al menos 3 caracteres')
        .max(200, 'El motivo no debe exceder 200 caracteres')
        .optional()
}).default({});
