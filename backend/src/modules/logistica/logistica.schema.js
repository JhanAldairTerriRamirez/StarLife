import { z } from 'zod';

export const ESTADOS_VISITA_FINALES = [
    'Visitado y Entregado',
    'Cliente Ausente',
    'Reprogramado',
    'Cancelado',
];

export const TIPOS_FALLA_ROTURA = [
    'Fisura Cuerpo',
    'Golpe Base',
    'Rotura Boca/Asa',
    'Contaminación Química/Olor',
    'Desgaste Térmico/Luz',
];

export const TURNO_DESPACHO = ['Mañana', 'Tarde'];

const paradaDespachoItemSchema = z.object({
    idPedido: z.coerce
        .number({ invalid_type_error: 'El ID de pedido debe ser numérico' })
        .int('ID de pedido inválido')
        .positive('ID de pedido inválido'),
    horaEstimadaLlegada: z
        .string()
        .trim()
        .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'La hora estimada debe tener formato HH:mm válido (00:00 a 23:59)')
        .optional()
        .nullable()
        .or(z.literal('')),
}).strict();

export const emptyStrictSchema = z.object({}).strict();

export const crearHojaRutaDespachoSchema = z
    .object({
        idVehiculo: z.coerce
            .number({ invalid_type_error: 'Seleccione un vehículo válido' })
            .int('Vehículo inválido')
            .positive('Seleccione un vehículo válido'),
        idUsuarioChofer: z.coerce
            .number({ invalid_type_error: 'Seleccione un chofer válido' })
            .int('Chofer inválido')
            .positive('Seleccione un chofer válido'),
        fechaDespacho: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha de despacho debe tener formato YYYY-MM-DD')
            .refine((val) => {
                const parsed = new Date(`${val}T00:00:00.000Z`);
                return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === val;
            }, 'La fecha de despacho no es una fecha calendario válida'),
        turnoDespacho: z.enum(TURNO_DESPACHO, {
            errorMap: () => ({ message: 'El turno de despacho debe ser "Mañana" o "Tarde"' }),
        }),
        bidonesCargadosSalida: z.coerce
            .number({ invalid_type_error: 'La carga de salida debe ser numérica' })
            .int('La carga de salida debe ser un número entero')
            .min(1, 'Debe cargar al menos 1 bidón lleno para despachar la ruta')
            .max(1000, 'La carga de salida excede el máximo permitido'),
        paradas: z
            .array(paradaDespachoItemSchema)
            .min(1, 'Debe asignar al menos un pedido a la hoja de ruta')
            .max(100, 'La hoja de ruta excede el máximo de paradas permitidas'),
    })
    .strict()
    .superRefine((data, ctx) => {
        const vistos = new Set();
        data.paradas.forEach((parada, idx) => {
            if (vistos.has(parada.idPedido)) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['paradas', idx, 'idPedido'],
                    message: `El pedido #${parada.idPedido} está duplicado en la programación de ruta`,
                });
            }
            vistos.add(parada.idPedido);
        });
    });

export const miRutaQuerySchema = z.object({
    fecha: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener formato YYYY-MM-DD')
        .optional(),
    choferId: z.coerce.number().int().positive().optional(),
}).strict();

const mermaRutaSchema = z.object({
    cantidadDeteriorada: z.coerce
        .number({ invalid_type_error: 'La cantidad deteriorada debe ser numérica' })
        .int('La cantidad deteriorada debe ser un entero')
        .min(1, 'Debe registrar al menos 1 bidón deteriorado')
        .max(200, 'La cantidad deteriorada no puede exceder 200 bidones'),
    tipoFallaRotura: z.enum(TIPOS_FALLA_ROTURA, {
        errorMap: () => ({ message: 'Seleccione un tipo de falla válido según catálogo' }),
    }),
    tipoContenido: z
        .enum(['Lleno', 'Vacío'], {
            errorMap: () => ({ message: 'El contenido de merma debe ser Lleno o Vacío' }),
        })
        .optional()
        .default('Vacío'),
    motivoBaja: z
        .string()
        .trim()
        .min(3, 'Describa el motivo de la merma (mínimo 3 caracteres)')
        .max(150, 'El motivo de baja no puede superar 150 caracteres'),
}).strict();

export const registrarResultadoParadaSchema = z
    .object({
        estadoVisita: z.enum(ESTADOS_VISITA_FINALES, {
            errorMap: () => ({ message: 'Estado de visita inválido para parada de ruta' }),
        }),
        vaciosRecibidos: z.coerce
            .number({ invalid_type_error: 'La cantidad de vacíos debe ser numérica' })
            .int('Los envases vacíos deben ser un número entero')
            .min(0, 'Los envases vacíos no pueden ser negativos')
            .max(500, 'La cantidad de vacíos excede el máximo permitido')
            .default(0),
        cobranzaRealizada: z.coerce
            .number({ invalid_type_error: 'El monto cobrado debe ser numérico' })
            .min(0, 'El monto cobrado no puede ser negativo')
            .max(100000, 'El monto cobrado excede el máximo permitido')
            .default(0),
        confirmarEntregaDigitalPendiente: z.boolean().optional().default(false),
        requestId: z.string().trim().min(8).max(64).optional(),
        merma: mermaRutaSchema.nullable().optional(),
    })
    .strict()
    .superRefine((data, ctx) => {
        if (data.estadoVisita !== 'Visitado y Entregado') {
            if (data.cobranzaRealizada > 0) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['cobranzaRealizada'],
                    message: 'No puede registrar cobranza si el pedido no fue entregado',
                });
            }
            if (data.vaciosRecibidos > 0) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['vaciosRecibidos'],
                    message: 'No puede registrar devolución de vacíos si la parada no fue entregada',
                });
            }
            if (data.merma) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['merma'],
                    message: 'Solo se asocian mermas de entrega sobre paradas visitadas y entregadas',
                });
            }
        }
    });
