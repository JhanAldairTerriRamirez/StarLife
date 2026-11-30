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
