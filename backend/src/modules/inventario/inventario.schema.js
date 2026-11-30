import { z } from 'zod';

export const TIPOS_MOVIMIENTO_INVENTARIO = [
    'Ingreso por Llenado/Producción',
    'Salida a Ruta de Despacho',
    'Retorno de Vacíos desde Ruta',
    'Baja Definitiva por Merma',
    'Compra y Alta de Bidones Nuevos',
];

export const registrarLlenadoSchema = z.object({
    cantidad: z.coerce
        .number({ invalid_type_error: 'La cantidad de llenado debe ser numérica' })
        .int('La cantidad de llenado debe ser un número entero')
        .min(1, 'Debe registrar al menos 1 bidón llenado')
        .max(5000, 'La cantidad excede el máximo permitido por lote'),
});

export const ORIGENES_MERMA_PLANTA = ['Lavado Planta', 'Almacén'];

export const TIPOS_FALLA_ROTURA = [
    'Fisura Cuerpo',
    'Golpe Base',
    'Rotura Boca/Asa',
    'Contaminación Química/Olor',
    'Desgaste Térmico/Luz',
];

export const registrarMermaVacioSchema = z.object({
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
            errorMap: () => ({ message: 'El origen de merma en planta debe ser "Lavado Planta" o "Almacén"' }),
        })
        .default('Lavado Planta'),
});
