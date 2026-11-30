import prisma from '../../config/prisma.js';

const MAX_REINTENTOS_CONCURRENCIA = 3;
const CODIGOS_CONCURRENCIA_TRANSITORIA = new Set(['P2034', '40001', '40P01']);

function crearError(message, statusCode = 400) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function esErrorConcurrenciaTransitoria(error) {
    const codigo = String(error?.code || error?.meta?.code || '');
    return Boolean(codigo && CODIGOS_CONCURRENCIA_TRANSITORIA.has(codigo));
}

async function ejecutarTransaccionConReintento(db, operacionTx) {
    let intento = 0;
    while (true) {
        try {
            return await db.$transaction(operacionTx, {
                maxWait: 5000,
                timeout: 15000,
            });
        } catch (error) {
            intento += 1;
            if (intento >= MAX_REINTENTOS_CONCURRENCIA || !esErrorConcurrenciaTransitoria(error)) {
                throw error;
            }
        }
    }
}

export function formatearBalanceInventario(row) {
    if (!row) return null;
    const llenos = Number(row.stock_llenos_planta || 0);
    const vacios = Number(row.stock_vacios_planta || 0);
    const enRuta = Number(row.stock_en_ruta || 0);
    const custodia = Number(row.stock_clientes_custodia || 0);
    const mermas = Number(row.stock_mermas_bajas || 0);
    const totalParque = Number(row.total_parque_empresa || 0);
    const totalCalculado = llenos + vacios + enRuta + custodia + mermas;

    return {
        idInventario: row.id_inventario,
        llenos,
        vacios,
        enRuta,
        custodia,
        mermas,
        totalParque,
        totalCalculado,
        cuadrado: totalCalculado === totalParque,
        fechaBalance: row.fecha_balance,
    };
}

export function formatearMovimientoInventario(mov) {
    if (!mov) return null;
    return {
        idMovimiento: mov.id_movimiento,
        idInventario: mov.id_inventario,
        tipoMovimiento: mov.tipo_movimiento,
        cantidadBidones: Number(mov.cantidad_bidones || 0),
        origenUbicacion: mov.origen_ubicacion,
        destinoUbicacion: mov.destino_ubicacion,
        fechaMovimiento: mov.fecha_movimiento,
    };
}

export function formatearRegistroMerma(rm) {
    if (!rm) return null;
    return {
        idMerma: rm.id_merma,
        idParada: rm.id_parada,
        origenMerma: rm.origen_merma,
        cantidadDeteriorada: Number(rm.cantidad_deteriorada || 0),
        tipoFallaRotura: rm.tipo_falla_rotura,
        motivoBaja: rm.motivo_baja,
        fechaRegistro: rm.fecha_registro,
    };
}

export class InventarioService {
    constructor(db = prisma) {
        this.db = db;
    }

    /**
     * Obtiene el balance actual de inventario_bidon, movimientos recientes y últimos cuadres.
     */
    async obtenerEstadoInventario() {
        const [balanceActual, movimientos, cuadres] = await Promise.all([
            this.db.inventario_bidon.findFirst({
                orderBy: { id_inventario: 'desc' },
            }),
            this.db.movimiento_inventario.findMany({
                orderBy: [{ fecha_movimiento: 'desc' }, { id_movimiento: 'desc' }],
                take: 50,
            }),
            this.db.cuadre_diario_inventario.findMany({
                include: {
                    usuario: {
                        select: { nombre_completo: true },
                    },
                },
                orderBy: [{ fecha_auditoria: 'desc' }, { id_cuadre_inv: 'desc' }],
                take: 10,
            }),
        ]);

        return {
            stock: formatearBalanceInventario(balanceActual),
            movimientos: movimientos.map(formatearMovimientoInventario),
            cuadres: cuadres.map((c) => ({
                idCuadreInv: c.id_cuadre_inv,
                auditor: c.usuario?.nombre_completo || 'Auditor Planta',
                fechaAuditoria: c.fecha_auditoria,
                turnoAuditoria: c.turno_auditoria,
                conteoFisicoTotal: Number(c.conteo_fisico_total || 0),
                saldoTeoricoEsperado: Number(c.saldo_teorico_esperado || 0),
                diferenciaBalance: Number(c.diferencia_balance || 0),
                resultadoEvaluacion: c.resultado_evaluacion,
                motivoDescuadre: c.motivo_descuadre || null,
            })),
        };
    }

    /**
     * Registra un Llenado Rápido en Planta (Vacíos -> Llenos) garantizando chk_balance_parque_total y FOR UPDATE.
     */
    async registrarLlenadoRapido({ payload }) {
        const cantidad = Number(payload.cantidad);
        if (!Number.isInteger(cantidad) || cantidad <= 0) {
            throw crearError('La cantidad de llenado debe ser un entero mayor a 0', 400);
        }

        return ejecutarTransaccionConReintento(this.db, async (tx) => {
            await tx.$queryRaw`
                SELECT "id_inventario"
                FROM "inventario_bidon"
                ORDER BY "id_inventario" DESC
                LIMIT 1
                FOR UPDATE
            `;

            const balance = await tx.inventario_bidon.findFirst({
                orderBy: { id_inventario: 'desc' },
            });

            if (!balance) {
                throw crearError(
                    'No existe un registro maestro inicial en inventario_bidon para operar llenados',
                    404
                );
            }

            const vaciosActual = Number(balance.stock_vacios_planta || 0);
            const llenosActual = Number(balance.stock_llenos_planta || 0);
            const enRutaActual = Number(balance.stock_en_ruta || 0);
            const custodiaActual = Number(balance.stock_clientes_custodia || 0);
            const mermasActual = Number(balance.stock_mermas_bajas || 0);
            const totalParque = Number(balance.total_parque_empresa || 0);

            if (cantidad > vaciosActual) {
                throw crearError(
                    `Stock insuficiente: solo hay ${vaciosActual} bidón(es) vacío(s) disponibles en planta para llenar`,
                    409
                );
            }

            const nuevosVacios = vaciosActual - cantidad;
            const nuevosLlenos = llenosActual + cantidad;
            const sumaVerificada = nuevosLlenos + nuevosVacios + enRutaActual + custodiaActual + mermasActual;

            if (sumaVerificada !== totalParque) {
                throw crearError(
                    `El balance patrimonial previo (${sumaVerificada}) no coincide con total_parque_empresa (${totalParque})`,
                    409
                );
            }

            const balanceActualizado = await tx.inventario_bidon.update({
                where: { id_inventario: balance.id_inventario },
                data: {
                    stock_vacios_planta: nuevosVacios,
                    stock_llenos_planta: nuevosLlenos,
                    fecha_balance: new Date(),
                },
            });

            const movimiento = await tx.movimiento_inventario.create({
                data: {
                    id_inventario: balance.id_inventario,
                    tipo_movimiento: 'Ingreso por Llenado/Producción',
                    cantidad_bidones: cantidad,
                    origen_ubicacion: 'Patio de Vacíos Planta',
                    destino_ubicacion: 'Almacén Llenos Planta',
                },
            });

            return {
                stock: formatearBalanceInventario(balanceActualizado),
                movimiento: formatearMovimientoInventario(movimiento),
            };
        });
    }

    /**
     * Registra una Merma de Bidones Vacíos en Planta (Vacíos -> Mermas)
     * Reglas de balance:
     * - Disminuye stock_vacios_planta en N
     * - Aumenta stock_mermas_bajas en N
     * - Llenos y Custodia quedan inalterados
     * - Balance total permanece constante: L + (V-N) + C + (M+N) = total_parque_empresa
     * - Inserta en registro_merma (id_parada = NULL para planta)
     * - Inserta en movimiento_inventario (tipo = 'Baja Definitiva por Merma', origen = 'Patio de Vacíos Planta', destino = 'Almacén Mermas')
     * 
     * PENDIENTES DOCUMENTADOS (No implementados en BD / requieren migración futura aprobada):
     * 1. Clave de idempotencia única en registro_merma para deduplicación estricta a nivel BD.
     * 2. Columna id_usuario_auditor en registro_merma para trazabilidad del operador responsable.
     * 3. Llave foránea entre registro_merma y movimiento_inventario.
     * 4. Política formal de anulación/reversión contable de mermas erróneas sin eliminar historial.
     */
    async registrarMermaVacio({ payload }) {
        const cantidad = Number(payload.cantidad);
        if (!Number.isInteger(cantidad) || cantidad <= 0) {
            throw crearError('La cantidad de merma debe ser un entero mayor a 0', 400);
        }

        const origenMerma = payload.origenMerma || 'Lavado Planta';
        const tipoFallaRotura = payload.tipoFallaRotura;
        const motivoBaja = String(payload.motivoBaja || '').trim();

        return ejecutarTransaccionConReintento(this.db, async (tx) => {
            await tx.$queryRaw`
                SELECT "id_inventario"
                FROM "inventario_bidon"
                ORDER BY "id_inventario" DESC
                LIMIT 1
                FOR UPDATE
            `;

            const balance = await tx.inventario_bidon.findFirst({
                orderBy: { id_inventario: 'desc' },
            });

            if (!balance) {
                throw crearError(
                    'No existe un registro maestro inicial en inventario_bidon para operar mermas',
                    404
                );
            }

            const vaciosActual = Number(balance.stock_vacios_planta || 0);
            const llenosActual = Number(balance.stock_llenos_planta || 0);
            const enRutaActual = Number(balance.stock_en_ruta || 0);
            const custodiaActual = Number(balance.stock_clientes_custodia || 0);
            const mermasActual = Number(balance.stock_mermas_bajas || 0);
            const totalParque = Number(balance.total_parque_empresa || 0);

            if (cantidad > vaciosActual) {
                throw crearError(
                    `Stock insuficiente de vacíos: solo hay ${vaciosActual} bidón(es) disponible(s) en planta para declarar merma`,
                    409
                );
            }

            const nuevosVacios = vaciosActual - cantidad;
            const nuevasMermas = mermasActual + cantidad;
            const sumaVerificada = llenosActual + nuevosVacios + enRutaActual + custodiaActual + nuevasMermas;

            if (sumaVerificada !== totalParque) {
                throw crearError(
                    `El balance patrimonial resultante (${sumaVerificada}) no coincide con total_parque_empresa (${totalParque})`,
                    409
                );
            }

            const balanceActualizado = await tx.inventario_bidon.update({
                where: { id_inventario: balance.id_inventario },
                data: {
                    stock_vacios_planta: nuevosVacios,
                    stock_mermas_bajas: nuevasMermas,
                    fecha_balance: new Date(),
                },
            });

            const registroMerma = await tx.registro_merma.create({
                data: {
                    id_parada: null,
                    origen_merma: origenMerma,
                    cantidad_deteriorada: cantidad,
                    tipo_falla_rotura: tipoFallaRotura,
                    motivo_baja: motivoBaja,
                    fecha_registro: new Date(),
                },
            });

            const movimiento = await tx.movimiento_inventario.create({
                data: {
                    id_inventario: balance.id_inventario,
                    tipo_movimiento: 'Baja Definitiva por Merma',
                    cantidad_bidones: cantidad,
                    origen_ubicacion: 'Patio de Vacíos Planta',
                    destino_ubicacion: 'Almacén Mermas',
                },
            });

            return {
                stock: formatearBalanceInventario(balanceActualizado),
                merma: formatearRegistroMerma(registroMerma),
                movimiento: formatearMovimientoInventario(movimiento),
            };
        });
    }
}

export const inventarioService = new InventarioService();
export default inventarioService;
