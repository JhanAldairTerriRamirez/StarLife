import { prisma as defaultPrisma } from '../../config/prisma.js';
import {
    validarApertura,
    validarGasto,
    validarAnulacionGasto,
    centimos,
    formatoDinero,
    descomponerDescripcion,
} from './caja.validation.js';

const TZ = 'America/Lima';
const fmtFecha = (d) =>
    new Intl.DateTimeFormat('es-PE', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(d));
const fmtHora = (d) =>
    new Intl.DateTimeFormat('es-PE', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: true }).format(new Date(d));

function errorHTTP(mensaje, codigo = 409) {
    const err = new Error(mensaje);
    err.statusCode = codigo;
    return err;
}

function transformarTurno(t, gastos = []) {
    if (!t) return null;
    const gastosActivos = gastos.filter((g) => !g.anulado);
    const egresosCent = gastosActivos.reduce((s, g) => s + centimos(g.monto_gasto), 0);
    const efectivoChoferesCent = centimos(t.total_efectivo_caja);
    const teoricoCent = centimos(t.monto_apertura) + efectivoChoferesCent - egresosCent;

    return {
        id: t.id_caja_turno,
        idCajaTurno: t.id_caja_turno,
        idUsuarioCajero: t.id_usuario_cajero,
        estado: t.estado_caja === 'Abierta' ? 'ABIERTO' : 'CERRADO',
        estadoCaja: t.estado_caja,
        turno: t.turno,
        cajero: t.usuario?.nombre_completo || 'Cajero',
        fechaApertura: fmtFecha(t.fecha_apertura),
        horaApertura: fmtHora(t.fecha_apertura),
        montoApertura: Number(t.monto_apertura),
        totalGastos: egresosCent / 100,
        totalEfectivoChoferes: efectivoChoferesCent / 100,
        totalDigitalValidado: Number(t.total_digital_validado),
        efectivoTeorico: teoricoCent / 100,
        montoCierreReal: t.monto_cierre_real != null ? Number(t.monto_cierre_real) : null,
        diferenciaCierre: t.diferencia_cierre != null ? Number(t.diferencia_cierre) : null,
        observacionesCierre: t.observaciones_cierre || null,
        fechaCierre: t.fecha_cierre ? fmtFecha(t.fecha_cierre) : null,
    };
}

function transformarGasto(g) {
    const { descripcion, comprobante } = descomponerDescripcion(g.descripcion_motivo);
    return {
        id: g.id_gasto,
        idGasto: g.id_gasto,
        idCajaTurno: g.id_caja_turno,
        categoriaId: g.categoria_gasto,
        descripcion,
        comprobante,
        monto: Number(g.monto_gasto),
        fecha: fmtFecha(g.fecha_registro),
        fechaRegistro: g.fecha_registro,
        anulado: Boolean(g.anulado),
        motivoAnulacion: g.motivo_anulacion || null,
        fechaAnulacion: g.fecha_anulacion || null,
        anulador: g.usuario?.nombre_completo || null,
    };
}

const TURNO_INCLUDE = {
    usuario: { select: { id_usuario: true, nombre_completo: true } },
    gasto_operativo: {
        include: {
            usuario: { select: { id_usuario: true, nombre_completo: true } },
        },
        orderBy: [{ fecha_registro: 'desc' }, { id_gasto: 'desc' }],
    },
};

export class CajaService {
    constructor(db = defaultPrisma) {
        this.db = db;
    }

    /**
     * Consulta el turno único global abierto en planta y sus gastos asociados.
     */
    async obtenerTurno() {
        const turno = await this.db.caja_turno.findFirst({
            where: { estado_caja: 'Abierta' },
            orderBy: { fecha_apertura: 'desc' },
            include: TURNO_INCLUDE,
        });
        const gastos = turno?.gasto_operativo || [];
        return {
            turno: transformarTurno(turno, gastos),
            gastos: gastos.map(transformarGasto),
        };
    }

    /**
     * Abre un turno de caja global (regla: solo una caja abierta a la vez en toda la planta).
     */
    async abrirTurno(idUsuario, body) {
        const datos = validarApertura(body);
        try {
            const nuevo = await this.db.$transaction(
                async (tx) => {
                    await tx.$queryRaw`SELECT pg_advisory_xact_lock(2026, 1701)::text AS locked`;

                    const vigente = await tx.caja_turno.findFirst({
                        where: { estado_caja: 'Abierta' },
                        include: { usuario: { select: { nombre_completo: true } } },
                    });

                    if (vigente) {
                        const quien =
                            vigente.id_usuario_cajero === idUsuario
                                ? 'Ya tienes un turno de caja abierto.'
                                : `Ya existe una caja abierta en planta (Cajero: ${vigente.usuario?.nombre_completo || 'otro usuario'}). Debe cerrarse antes de abrir otra.`;
                        throw errorHTTP(quien, 409);
                    }

                    return tx.caja_turno.create({
                        data: {
                            id_usuario_cajero: idUsuario,
                            turno: datos.turno,
                            monto_apertura: formatoDinero(datos.monto),
                            estado_caja: 'Abierta',
                        },
                        include: TURNO_INCLUDE,
                    });
                },
                { maxWait: 10000, timeout: 25000 }
            );

            return transformarTurno(nuevo, []);
        } catch (err) {
            if (err?.code === 'P2002') {
                throw errorHTTP('Ya existe un turno de caja abierto globalmente en planta.', 409);
            }
            throw err;
        }
    }

    /**
     * Registra un gasto operativo (egreso) contra la caja abierta global con deduplicación por requestId.
     */
    async registrarGasto(idUsuario, body) {
        const datos = validarGasto(body);

        const realizarInsert = async () =>
            this.db.$transaction(
                async (tx) => {
                    await tx.$queryRaw`SELECT pg_advisory_xact_lock(2026, 1701)::text AS locked`;

                    const turnos = await tx.$queryRaw`
                        SELECT id_caja_turno, monto_apertura, total_efectivo_caja, estado_caja
                        FROM caja_turno
                        WHERE estado_caja = 'Abierta'
                        ORDER BY fecha_apertura DESC
                        LIMIT 1
                        FOR UPDATE
                    `;
                    const turno = turnos?.[0] || null;
                    if (!turno) {
                        throw errorHTTP('No hay ningún turno de caja abierto. Abre la caja antes de registrar egresos.', 403);
                    }

                    if (datos.requestId) {
                        const previo = await tx.gasto_operativo.findFirst({
                            where: { request_id: datos.requestId },
                        });
                        if (previo) {
                            return { gasto: transformarGasto(previo), idempotente: true };
                        }
                    }

                    const sumaGastos = await tx.gasto_operativo.aggregate({
                        where: { id_caja_turno: turno.id_caja_turno, anulado: false },
                        _sum: { monto_gasto: true },
                    });

                    const disponible =
                        centimos(turno.monto_apertura) +
                        centimos(turno.total_efectivo_caja) -
                        centimos(sumaGastos._sum.monto_gasto);

                    if (datos.monto > disponible) {
                        throw errorHTTP(
                            `Saldo insuficiente en gaveta (Disponible: S/ ${formatoDinero(disponible)}, Solicitado: S/ ${formatoDinero(datos.monto)}).`,
                            409
                        );
                    }

                    const creado = await tx.gasto_operativo.create({
                        data: {
                            id_caja_turno: turno.id_caja_turno,
                            categoria_gasto: datos.categoria,
                            descripcion_motivo: datos.descripcionBD,
                            monto_gasto: formatoDinero(datos.monto),
                            ...(datos.requestId ? { request_id: datos.requestId } : {}),
                        },
                    });

                    return { gasto: transformarGasto(creado), idempotente: false };
                },
                { maxWait: 10000, timeout: 25000 }
            );

        try {
            return await realizarInsert();
        } catch (err) {
            if (err?.code === 'P2002' && datos.requestId) {
                const previo = await this.db.gasto_operativo.findFirst({
                    where: { request_id: datos.requestId },
                });
                if (previo) {
                    return { gasto: transformarGasto(previo), idempotente: true };
                }
            }
            throw err;
        }
    }

    /**
     * Anula un gasto operativo sin eliminarlo, exigiendo motivo y turno abierto.
     */
    async anularGasto(idUsuario, idGasto, body) {
        const gastoId = Number(idGasto);
        if (!Number.isInteger(gastoId) || gastoId <= 0) {
            throw errorHTTP('ID de gasto inválido.', 400);
        }
        const { motivoAnulacion } = validarAnulacionGasto(body);

        return this.db.$transaction(
            async (tx) => {
                await tx.$queryRaw`SELECT id_gasto FROM gasto_operativo WHERE id_gasto = CAST(${gastoId} AS INTEGER) FOR UPDATE`;

                const gasto = await tx.gasto_operativo.findUnique({
                    where: { id_gasto: gastoId },
                    include: {
                        caja_turno: { select: { id_caja_turno: true, estado_caja: true } },
                    },
                });
                if (!gasto) {
                    throw errorHTTP('Gasto operativo no encontrado.', 404);
                }
                if (gasto.anulado) {
                    throw errorHTTP('Este gasto ya fue anulado previamente.', 409);
                }
                if (gasto.caja_turno?.estado_caja !== 'Abierta') {
                    throw errorHTTP('No se puede anular un gasto perteneciente a un turno de caja cerrado.', 409);
                }

                const actualizado = await tx.gasto_operativo.update({
                    where: { id_gasto: gastoId },
                    data: {
                        anulado: true,
                        motivo_anulacion: motivoAnulacion,
                        fecha_anulacion: new Date(),
                        id_usuario_anulador: idUsuario,
                    },
                    include: {
                        usuario: { select: { id_usuario: true, nombre_completo: true } },
                    },
                });

                return { gasto: transformarGasto(actualizado) };
            },
            { maxWait: 10000, timeout: 25000 }
        );
    }
}

export const cajaService = new CajaService();
export default cajaService;
