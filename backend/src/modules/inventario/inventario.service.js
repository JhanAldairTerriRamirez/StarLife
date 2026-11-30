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
        idUsuario: mov.id_usuario ?? null,
        idHojaRuta: mov.id_hoja_ruta ?? null,
        fechaMovimiento: mov.fecha_movimiento,
    };
}

export function formatearRegistroMerma(rm) {
    if (!rm) return null;
    return {
        idMerma: rm.id_merma,
        idParada: rm.id_parada,
        idHojaRuta: rm.id_hoja_ruta ?? rm.parada_ruta?.id_hoja_ruta ?? null,
        rutaEstado: rm.hoja_ruta?.estado_ruta ?? rm.parada_ruta?.hoja_ruta?.estado_ruta ?? null,
        rutaCodigo: rm.hoja_ruta?.codigo_ruta ?? rm.parada_ruta?.hoja_ruta?.codigo_ruta ?? null,
        origenMerma: rm.origen_merma,
        stockOrigen: rm.stock_origen ?? null,
        tipoContenido: rm.tipo_contenido ?? null,
        cantidadDeteriorada: Number(rm.cantidad_deteriorada || 0),
        tipoFallaRotura: rm.tipo_falla_rotura,
        motivoBaja: rm.motivo_baja,
        idUsuarioResponsable: rm.id_usuario_responsable ?? null,
        responsable: rm.usuario_registro_merma_id_usuario_responsableTousuario?.nombre_completo ?? null,
        idMovimiento: rm.id_movimiento ?? null,
        estadoMerma: rm.estado_merma || 'Activa',
        idUsuarioAnulador: rm.id_usuario_anulador ?? null,
        anulador: rm.usuario_registro_merma_id_usuario_anuladorTousuario?.nombre_completo ?? null,
        stockDestinoAnulacion: rm.stock_destino_anulacion ?? null,
        idMovimientoAnulacion: rm.id_movimiento_anulacion ?? null,
        motivoAnulacion: rm.motivo_anulacion ?? null,
        fechaAnulacion: rm.fecha_anulacion ?? null,
        fechaRegistro: rm.fecha_registro,
    };
}

export function leerStocksInventario(balance) {
    const llenos = Number(balance.stock_llenos_planta || 0);
    const vacios = Number(balance.stock_vacios_planta || 0);
    const enRuta = Number(balance.stock_en_ruta || 0);
    const custodia = Number(balance.stock_clientes_custodia || 0);
    const mermas = Number(balance.stock_mermas_bajas || 0);
    const totalParque = Number(balance.total_parque_empresa || 0);
    const suma = llenos + vacios + enRuta + custodia + mermas;
    return { llenos, vacios, enRuta, custodia, mermas, totalParque, suma };
}

async function leerBalanceBloqueado(tx, mensajeSinRegistro) {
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
        throw crearError(mensajeSinRegistro, 404);
    }

    const stocks = leerStocksInventario(balance);
    if (stocks.suma !== stocks.totalParque) {
        throw crearError(
            `El balance patrimonial previo (${stocks.suma}) no coincide con total_parque_empresa (${stocks.totalParque})`,
            409
        );
    }
    return { balance, stocks };
}

const UBICACION_POR_STOCK = {
    Vacíos: 'Patio de Vacíos Planta',
    Llenos: 'Almacén Llenos Planta',
    'En Ruta': 'Unidades en Reparto',
};

export class InventarioService {
    constructor(db = prisma) {
        this.db = db;
    }

    /**
     * Obtiene el balance actual de inventario_bidon, movimientos recientes, mermas y últimos cuadres.
     */
    async obtenerEstadoInventario() {
        const [balanceActual, movimientos, cuadres, mermas] = await Promise.all([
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
            typeof this.db.registro_merma?.findMany === 'function'
                ? this.db.registro_merma.findMany({
                      include: {
                          hoja_ruta: { select: { codigo_ruta: true, estado_ruta: true } },
                          parada_ruta: {
                              select: {
                                  id_hoja_ruta: true,
                                  hoja_ruta: { select: { codigo_ruta: true, estado_ruta: true } },
                              },
                          },
                          usuario_registro_merma_id_usuario_responsableTousuario: {
                              select: { nombre_completo: true },
                          },
                          usuario_registro_merma_id_usuario_anuladorTousuario: {
                              select: { nombre_completo: true },
                          },
                      },
                      orderBy: [{ fecha_registro: 'desc' }, { id_merma: 'desc' }],
                      take: 30,
                  })
                : Promise.resolve([]),
        ]);

        return {
            stock: formatearBalanceInventario(balanceActual),
            movimientos: movimientos.map(formatearMovimientoInventario),
            mermas: (mermas || []).map(formatearRegistroMerma),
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
                estadoCuadre: c.estado_cuadre ?? null,
            })),
        };
    }

    /**
     * Registra un Llenado Rápido en Planta (Vacíos -> Llenos) garantizando balance de 5 stocks, FOR UPDATE e idempotencia por requestId.
     */
    async registrarLlenadoRapido({ payload, idUsuario = null }) {
        const cantidad = Number(payload.cantidad);
        if (!Number.isInteger(cantidad) || cantidad <= 0) {
            throw crearError('La cantidad de llenado debe ser un entero mayor a 0', 400);
        }
        const requestId = payload.requestId || null;

        return ejecutarTransaccionConReintento(this.db, async (tx) => {
            const { balance, stocks } = await leerBalanceBloqueado(
                tx,
                'No existe un registro maestro inicial en inventario_bidon para operar llenados'
            );

            if (requestId && typeof tx.movimiento_inventario?.findFirst === 'function') {
                const previo = await tx.movimiento_inventario.findFirst({
                    where: { request_id: requestId },
                });
                if (previo) {
                    return {
                        stock: formatearBalanceInventario(balance),
                        movimiento: formatearMovimientoInventario(previo),
                        idempotente: true,
                    };
                }
            }

            if (cantidad > stocks.vacios) {
                throw crearError(
                    `Stock insuficiente: solo hay ${stocks.vacios} bidón(es) vacío(s) disponibles en planta para llenar`,
                    409
                );
            }

            const nuevosVacios = stocks.vacios - cantidad;
            const nuevosLlenos = stocks.llenos + cantidad;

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
                    ...(idUsuario ? { id_usuario: idUsuario } : {}),
                    ...(requestId ? { request_id: requestId } : {}),
                },
            });

            return {
                stock: formatearBalanceInventario(balanceActualizado),
                movimiento: formatearMovimientoInventario(movimiento),
            };
        });
    }

    /**
     * Registra una Merma en Planta (Vacíos o Llenos -> Mermas) con responsable, enlace a kardex y deduplicación por requestId.
     */
    async registrarMermaVacio({ payload, idUsuario = null }) {
        const cantidad = Number(payload.cantidad);
        if (!Number.isInteger(cantidad) || cantidad <= 0) {
            throw crearError('La cantidad de merma debe ser un entero mayor a 0', 400);
        }

        const origenMerma = payload.origenMerma || 'Lavado Planta';
        const stockOrigen = payload.stockOrigen || 'Vacíos';
        const tipoContenido = payload.tipoContenido || (stockOrigen === 'Llenos' ? 'Lleno' : 'Vacío');
        const tipoFallaRotura = payload.tipoFallaRotura;
        const motivoBaja = String(payload.motivoBaja || '').trim();
        const requestId = typeof payload.requestId === 'string' ? payload.requestId.trim() : '';
        if (!requestId || requestId.length < 8) {
            throw crearError('requestId es obligatorio para evitar mermas duplicadas', 400);
        }

        return ejecutarTransaccionConReintento(this.db, async (tx) => {
            const { balance, stocks } = await leerBalanceBloqueado(
                tx,
                'No existe un registro maestro inicial en inventario_bidon para operar mermas'
            );

            if (requestId && typeof tx.registro_merma?.findFirst === 'function') {
                const mermaPrevia = await tx.registro_merma.findFirst({
                    where: { request_id: requestId },
                });
                if (mermaPrevia) {
                    const movPrevio = mermaPrevia.id_movimiento && typeof tx.movimiento_inventario?.findFirst === 'function'
                        ? await tx.movimiento_inventario.findFirst({
                              where: { id_movimiento: mermaPrevia.id_movimiento },
                          })
                        : null;
                    return {
                        stock: formatearBalanceInventario(balance),
                        merma: formatearRegistroMerma(mermaPrevia),
                        movimiento: formatearMovimientoInventario(movPrevio),
                        idempotente: true,
                    };
                }
            }

            const disponible = stockOrigen === 'Llenos' ? stocks.llenos : stocks.vacios;
            if (cantidad > disponible) {
                throw crearError(
                    `Stock insuficiente de ${stockOrigen.toLowerCase()}: solo hay ${disponible} bidón(es) disponible(s) en planta para declarar merma`,
                    409
                );
            }

            const nuevasMermas = stocks.mermas + cantidad;
            const updateStock =
                stockOrigen === 'Llenos'
                    ? { stock_llenos_planta: stocks.llenos - cantidad }
                    : { stock_vacios_planta: stocks.vacios - cantidad };

            const balanceActualizado = await tx.inventario_bidon.update({
                where: { id_inventario: balance.id_inventario },
                data: {
                    ...updateStock,
                    stock_mermas_bajas: nuevasMermas,
                    fecha_balance: new Date(),
                },
            });

            const movimiento = await tx.movimiento_inventario.create({
                data: {
                    id_inventario: balance.id_inventario,
                    tipo_movimiento: 'Baja Definitiva por Merma',
                    cantidad_bidones: cantidad,
                    origen_ubicacion: UBICACION_POR_STOCK[stockOrigen] || 'Patio de Vacíos Planta',
                    destino_ubicacion: 'Almacén Mermas',
                    ...(idUsuario ? { id_usuario: idUsuario } : {}),
                    ...(requestId ? { request_id: `merma:${requestId}` } : {}),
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
                    stock_origen: stockOrigen,
                    tipo_contenido: tipoContenido,
                    estado_merma: 'Activa',
                    ...(idUsuario ? { id_usuario_responsable: idUsuario } : {}),
                    ...(movimiento?.id_movimiento ? { id_movimiento: movimiento.id_movimiento } : {}),
                    ...(requestId ? { request_id: requestId } : {}),
                },
            });

            return {
                stock: formatearBalanceInventario(balanceActualizado),
                merma: formatearRegistroMerma(registroMerma),
                movimiento: formatearMovimientoInventario(movimiento),
            };
        });
    }

    /**
     * Anula o corrige una merma activa devolviéndola al stock físico indicado sin eliminar el historial.
     * Regla: Si la merma pertenece a una ruta ya liquidada/completada o a planta, NO puede volver a "En Ruta".
     */
    async anularMerma({ idMerma, payload, idUsuario }) {
        const mermaId = Number(idMerma);
        if (!Number.isInteger(mermaId) || mermaId <= 0) {
            throw crearError('ID de merma inválido', 400);
        }
        if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
            throw crearError('Usuario autorizador inválido', 401);
        }

        const { stockDestino, motivoAnulacion } = payload;

        return ejecutarTransaccionConReintento(this.db, async (tx) => {
            await tx.$queryRaw`
                SELECT "id_merma" FROM "registro_merma" WHERE "id_merma" = CAST(${mermaId} AS INTEGER) FOR UPDATE
            `;

            const merma = await tx.registro_merma.findUnique({
                where: { id_merma: mermaId },
                include: {
                    hoja_ruta: { select: { id_hoja_ruta: true, estado_ruta: true } },
                    parada_ruta: {
                        select: {
                            id_hoja_ruta: true,
                            hoja_ruta: { select: { id_hoja_ruta: true, estado_ruta: true } },
                        },
                    },
                },
            });

            if (!merma) {
                throw crearError('Registro de merma no encontrado', 404);
            }
            if (merma.estado_merma === 'Anulada') {
                throw crearError('Esta merma ya fue anulada previamente', 409);
            }

            const rutaRel = merma.hoja_ruta || merma.parada_ruta?.hoja_ruta || null;
            const idHojaRuta = merma.id_hoja_ruta ?? merma.parada_ruta?.id_hoja_ruta ?? null;

            if (stockDestino === 'En Ruta') {
                if (!rutaRel) {
                    throw crearError('Una merma de planta no puede devolverse a "En Ruta"; elige Vacíos o Llenos', 409);
                }
                if (rutaRel.estado_ruta !== 'En Despacho') {
                    throw crearError(
                        `La ruta está "${rutaRel.estado_ruta}". El envase ya no puede volver a "En Ruta"; indica si está físicamente en Llenos o Vacíos`,
                        409
                    );
                }
            }

            const { balance, stocks } = await leerBalanceBloqueado(
                tx,
                'No existe registro maestro en inventario_bidon para anular merma'
            );

            const cant = Number(merma.cantidad_deteriorada);
            if (cant > stocks.mermas) {
                throw crearError(
                    `Inconsistencia: solo hay ${stocks.mermas} merma(s) registradas para revertir ${cant}`,
                    409
                );
            }

            const updateDestino =
                stockDestino === 'Llenos'
                    ? { stock_llenos_planta: stocks.llenos + cant }
                    : stockDestino === 'En Ruta'
                    ? { stock_en_ruta: stocks.enRuta + cant }
                    : { stock_vacios_planta: stocks.vacios + cant };

            const balanceActualizado = await tx.inventario_bidon.update({
                where: { id_inventario: balance.id_inventario },
                data: {
                    ...updateDestino,
                    stock_mermas_bajas: stocks.mermas - cant,
                    fecha_balance: new Date(),
                },
            });

            const movAnulacion = await tx.movimiento_inventario.create({
                data: {
                    id_inventario: balance.id_inventario,
                    tipo_movimiento: 'Corrección/Anulación de Merma',
                    cantidad_bidones: cant,
                    origen_ubicacion: 'Almacén Mermas',
                    destino_ubicacion: UBICACION_POR_STOCK[stockDestino],
                    id_usuario: idUsuario,
                    ...(idHojaRuta ? { id_hoja_ruta: idHojaRuta } : {}),
                },
            });

            const mermaAnulada = await tx.registro_merma.update({
                where: { id_merma: mermaId },
                data: {
                    estado_merma: 'Anulada',
                    id_usuario_anulador: idUsuario,
                    stock_destino_anulacion: stockDestino,
                    id_movimiento_anulacion: movAnulacion.id_movimiento,
                    motivo_anulacion: motivoAnulacion,
                    fecha_anulacion: new Date(),
                },
            });

            return {
                stock: formatearBalanceInventario(balanceActualizado),
                merma: formatearRegistroMerma(mermaAnulada),
                movimiento: formatearMovimientoInventario(movAnulacion),
            };
        });
    }

    /**
     * Registra un cuadre diario físico (Llenos + Vacíos en planta + Vehículos) contra el balance de 5 stocks (Llenos + Vacíos + En Ruta).
     * Ante cualquier diferencia distinta de 0 (sin compensar Llenos con Vacíos), genera incidencia_operativa pendiente.
     */
    async registrarCuadreDiario({ payload, idUsuarioAuditor }) {
        if (!Number.isInteger(idUsuarioAuditor) || idUsuarioAuditor <= 0) {
            throw crearError('Usuario auditor inválido', 401);
        }

        const ahora = new Date();
        const diaPeru = new Date(ahora.getTime() - 5 * 3600000).toISOString().slice(0, 10);
        const inicioDia = new Date(`${diaPeru}T05:00:00.000Z`);
        const finDia = new Date(inicioDia.getTime() + 86400000);

        return ejecutarTransaccionConReintento(this.db, async (tx) => {
            await tx.$queryRaw`SELECT pg_advisory_xact_lock(2026, 5501)::text AS locked`;

            const existente = await tx.cuadre_diario_inventario.findFirst({
                where: {
                    turno_auditoria: payload.turnoAuditoria,
                    fecha_auditoria: { gte: inicioDia, lt: finDia },
                },
            });
            if (existente) {
                throw crearError(
                    `Ya se registró un cuadre diario para el turno "${payload.turnoAuditoria}" hoy (${diaPeru}).`,
                    409
                );
            }

            const { stocks } = await leerBalanceBloqueado(
                tx,
                'No existe registro maestro inicial en inventario_bidon para ejecutar el cuadre'
            );

            const conteoFisicoLlenos = Number(payload.plantaLlenos) + Number(payload.vehiculosLlenos || 0);
            const conteoFisicoVacios = Number(payload.plantaVacios) + Number(payload.vehiculosVacios || 0);
            const conteoFisicoTotal = conteoFisicoLlenos + conteoFisicoVacios;

            const saldoTeoricoEsperado = stocks.llenos + stocks.vacios + stocks.enRuta;
            const diferenciaBalance = conteoFisicoTotal - saldoTeoricoEsperado;

            const difLlenosPlanta = Number(payload.plantaLlenos) - stocks.llenos;
            const difVaciosPlanta = Number(payload.plantaVacios) - stocks.vacios;
            const difVehiculosEnRuta = (Number(payload.vehiculosLlenos || 0) + Number(payload.vehiculosVacios || 0)) - stocks.enRuta;

            const hayDiscrepancia = difLlenosPlanta !== 0 || difVaciosPlanta !== 0 || difVehiculosEnRuta !== 0;
            const motivo = String(payload.motivoDescuadre || '').trim();

            if (hayDiscrepancia && motivo.length < 5) {
                throw crearError(
                    'Se detectó discrepancia entre el conteo físico y el sistema. Ingresa un motivo detallado (mínimo 5 caracteres).',
                    400
                );
            }

            const resultadoEvaluacion = !hayDiscrepancia
                ? 'Cuadrado Exacto'
                : diferenciaBalance > 0
                ? 'Sobrante no Registrado'
                : 'Faltante de Envases';

            const estadoCuadre = hayDiscrepancia ? 'Pendiente' : 'Conforme';

            const cuadre = await tx.cuadre_diario_inventario.create({
                data: {
                    id_usuario_auditor: idUsuarioAuditor,
                    fecha_auditoria: ahora,
                    turno_auditoria: payload.turnoAuditoria,
                    conteo_fisico_llenos: conteoFisicoLlenos,
                    conteo_fisico_vacios: conteoFisicoVacios,
                    conteo_fisico_total: conteoFisicoTotal,
                    saldo_teorico_esperado: saldoTeoricoEsperado,
                    diferencia_balance: diferenciaBalance,
                    resultado_evaluacion: resultadoEvaluacion,
                    motivo_descuadre: motivo || null,
                    estado_cuadre: estadoCuadre,
                },
            });

            const incidencias = [];
            if (hayDiscrepancia) {
                // Evitar compensar faltantes de un tipo con sobrantes del otro
                const totalDifVacios = difVaciosPlanta + (difLlenosPlanta === 0 ? difVehiculosEnRuta : 0);
                const totalDifLlenos = difLlenosPlanta + (difLlenosPlanta !== 0 ? difVehiculosEnRuta : 0);

                if (totalDifLlenos !== 0) {
                    incidencias.push(
                        await tx.incidencia_operativa.create({
                            data: {
                                origen: 'Cuadre Inventario',
                                id_cuadre_inv: cuadre.id_cuadre_inv,
                                tipo_diferencia: 'Llenos',
                                valor_diferencia: String(totalDifLlenos),
                                motivo,
                                estado: 'Pendiente',
                            },
                        })
                    );
                }
                if (totalDifVacios !== 0) {
                    incidencias.push(
                        await tx.incidencia_operativa.create({
                            data: {
                                origen: 'Cuadre Inventario',
                                id_cuadre_inv: cuadre.id_cuadre_inv,
                                tipo_diferencia: 'Vacíos',
                                valor_diferencia: String(totalDifVacios),
                                motivo,
                                estado: 'Pendiente',
                            },
                        })
                    );
                }
                if (incidencias.length === 0 && diferenciaBalance !== 0) {
                    incidencias.push(
                        await tx.incidencia_operativa.create({
                            data: {
                                origen: 'Cuadre Inventario',
                                id_cuadre_inv: cuadre.id_cuadre_inv,
                                tipo_diferencia: 'Vacíos',
                                valor_diferencia: String(diferenciaBalance),
                                motivo,
                                estado: 'Pendiente',
                            },
                        })
                    );
                }
            }

            return {
                cuadre: {
                    idCuadreInv: cuadre.id_cuadre_inv,
                    fechaAuditoria: cuadre.fecha_auditoria,
                    turnoAuditoria: cuadre.turno_auditoria,
                    conteoFisicoLlenos: cuadre.conteo_fisico_llenos,
                    conteoFisicoVacios: cuadre.conteo_fisico_vacios,
                    conteoFisicoTotal: cuadre.conteo_fisico_total,
                    saldoTeoricoEsperado: cuadre.saldo_teorico_esperado,
                    diferenciaBalance: cuadre.diferencia_balance,
                    resultadoEvaluacion: cuadre.resultado_evaluacion,
                    motivoDescuadre: cuadre.motivo_descuadre,
                    estadoCuadre: cuadre.estado_cuadre,
                },
                incidencias: incidencias.map((i) => ({
                    idIncidencia: i.id_incidencia,
                    tipoDiferencia: i.tipo_diferencia,
                    valorDiferencia: Number(i.valor_diferencia),
                })),
            };
        });
    }
}

export const inventarioService = new InventarioService();
export default inventarioService;
