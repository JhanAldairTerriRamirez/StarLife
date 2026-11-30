import { z } from 'zod';

export const TIPOS_MOVIMIENTO_INVENTARIO = [
    'Ingreso por Llenado/Producción',
    'Salida a Ruta de Despacho',
    'Retorno de Vacíos desde Ruta',
    'Devolución de Llenos desde Ruta',
    'Baja Definitiva por Merma',
    'Compra y Alta de Bidones Nuevos',
    'Ajuste por Venta de Envase Nuevo',
    'Corrección/Anulación de Merma',
    'Ingreso por Excedente de Cliente en Ruta',
    'Devolución de Excedente a Cliente',
    'Alta por Sobrante Confirmado',
    'Baja por Pérdida',
    'Ajuste de Custodia Clientes',
];

export const registrarLlenadoSchema = z.object({
    cantidad: z.coerce
        .number({ invalid_type_error: 'La cantidad de llenado debe ser numérica' })
        .int('La cantidad de llenado debe ser un número entero')
        .min(1, 'Debe registrar al menos 1 bidón llenado')
        .max(5000, 'La cantidad excede el máximo permitido por lote'),
    requestId: z
        .string()
        .trim()
        .min(8, 'requestId inválido')
        .max(64, 'requestId demasiado largo')
        .optional(),
});

export const ORIGENES_MERMA_PLANTA = ['Lavado Planta', 'Llenado Producción', 'Almacén'];
export const STOCKS_ORIGEN_MERMA = ['Vacíos', 'Llenos'];
export const STOCKS_DESTINO_ANULACION_MERMA = ['Vacíos', 'Llenos', 'En Ruta'];
export const TIPOS_CONTENIDO_MERMA = ['Vacío', 'Lleno'];

export const TIPOS_FALLA_ROTURA = [
    'Fisura Cuerpo',
    'Golpe Base',
    'Rotura Boca/Asa',
    'Contaminación Química/Olor',
    'Desgaste Térmico/Luz',
];

export const registrarMermaVacioSchema = z
    .object({
        cantidad: z
            .number({ invalid_type_error: 'La cantidad debe ser un número entero' })
            .int('La cantidad debe ser un número entero')
            .positive('La cantidad debe ser un entero positivo mayor a cero'),
        tipoFallaRotura: z.enum(TIPOS_FALLA_ROTURA, {
            errorMap: () => ({ message: 'Tipo de falla o rotura no reconocido por la normativa de calidad' }),
        }),
        motivoBaja: z
            .string({ required_error: 'El motivo de la baja es obligatorio' })
            .trim()
            .min(5, 'El motivo de la baja debe contener al menos 5 caracteres')
            .max(150, 'El motivo de la baja no puede exceder los 150 caracteres'),
        origenMerma: z
            .enum(ORIGENES_MERMA_PLANTA, {
                errorMap: () => ({
                    message: 'El origen de merma en planta debe ser "Lavado Planta", "Llenado Producción" o "Almacén"',
                }),
            })
            .default('Lavado Planta'),
        stockOrigen: z
            .enum(STOCKS_ORIGEN_MERMA, {
                errorMap: () => ({ message: 'stockOrigen en planta debe ser "Vacíos" o "Llenos"' }),
            })
            .default('Vacíos'),
        tipoContenido: z
            .enum(TIPOS_CONTENIDO_MERMA, {
                errorMap: () => ({ message: 'tipoContenido debe ser "Vacío" o "Lleno"' }),
            })
            .optional(),
        requestId: z
            .string({ required_error: 'requestId es obligatorio para evitar mermas duplicadas' })
            .trim()
            .min(8, 'requestId inválido')
            .max(64, 'requestId demasiado largo'),
    })
    .transform((data) => {
        const tipoContenido = data.tipoContenido || (data.stockOrigen === 'Llenos' ? 'Lleno' : 'Vacío');
        return { ...data, tipoContenido };
    })
    .superRefine((data, ctx) => {
        if (data.origenMerma === 'Lavado Planta' && data.stockOrigen !== 'Vacíos') {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['stockOrigen'],
                message: 'Las mermas de "Lavado Planta" deben descontarse del stock "Vacíos"',
            });
        }
        if (
            (data.stockOrigen === 'Llenos' && data.tipoContenido !== 'Lleno') ||
            (data.stockOrigen === 'Vacíos' && data.tipoContenido !== 'Vacío')
        ) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['tipoContenido'],
                message: 'tipoContenido debe coincidir con stockOrigen (Llenos->Lleno, Vacíos->Vacío)',
            });
        }
    });

export const anularMermaSchema = z.object({
    stockDestino: z.enum(STOCKS_DESTINO_ANULACION_MERMA, {
        errorMap: () => ({ message: 'El stock de destino debe ser "Vacíos", "Llenos" o "En Ruta"' }),
    }),
    motivoAnulacion: z
        .string({ required_error: 'El motivo de anulación es obligatorio' })
        .trim()
        .min(5, 'El motivo de anulación debe tener al menos 5 caracteres')
        .max(200, 'El motivo de anulación no puede superar 200 caracteres'),
});

export const TURNOS_CUADRE_DIARIO = ['Cierre Mañana', 'Cierre Diario/Noche'];

export const registrarCuadreSchema = z.object({
    turnoAuditoria: z.enum(TURNOS_CUADRE_DIARIO, {
        errorMap: () => ({ message: 'El turno debe ser "Cierre Mañana" o "Cierre Diario/Noche"' }),
    }),
    plantaLlenos: z.coerce.number().int().min(0).max(50000),
    plantaVacios: z.coerce.number().int().min(0).max(50000),
    vehiculosLlenos: z.coerce.number().int().min(0).max(50000).optional().default(0),
    vehiculosVacios: z.coerce.number().int().min(0).max(50000).optional().default(0),
    motivoDescuadre: z.string().trim().max(100, 'El motivo no puede superar 100 caracteres').optional().default(''),
});
