import { prisma as defaultPrisma } from '../../config/prisma.js';
import { resolverUrlComprobante } from '../pedidos/comprobantes.storage.js';
import {
    validarApertura,
    validarGasto,
    validarAnulacionGasto,
    validarLiquidacion,
    validarResolucionIncidencia,
    validarCierre,
    validarCodigoOperacion,
    validarRechazoPago,
    calcularArqueo,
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
     * Consulta el historial reciente de turnos de caja (cerrados y abierto actual).
     */
    async obtenerHistorialTurnos(limit = 30) {
        const take = Math.min(Math.max(Number(limit) || 30, 1), 100);
        const turnos = await this.db.caja_turno.findMany({
            include: {
                ...TURNO_INCLUDE,
                _count: {
                    select: {
                        liquidacion_ruta: true,
                        pago: true,
                    },
                },
            },
            orderBy: [{ fecha_apertura: 'desc' }, { id_caja_turno: 'desc' }],
            take,
        });

        return {
            turnos: turnos.map((t) => ({
                ...transformarTurno(t, t.gasto_operativo || []),
                liquidacionesCount: t._count?.liquidacion_ruta ?? 0,
                pagosValidadosCount: t._count?.pago ?? 0,
            })),
        };
    }

    /**
     * Lista los clientes B2B reales registrados en la plataforma (sin datos de préstamo o crédito ficticio).
     */
    async obtenerClientesPlanta() {
        const ahora = Date.now();
        const clientes = await this.db.cliente.findMany({
            include: {
                usuario: {
                    select: {
                        telefono: true,
                        email: true,
                        estado_activo: true,
                    },
                },
                direccion_entrega: {
                    orderBy: [{ es_principal: 'desc' }, { id_direccion: 'asc' }],
                    take: 1,
                },
                pedido: {
                    orderBy: { fecha_emision: 'desc' },
                    take: 10,
                    include: {
                        detalle_pedido: {
                            select: { cantidad: true },
                        },
                    },
                },
            },
            orderBy: [{ razon_social: 'asc' }, { id_cliente: 'asc' }],
            take: 200,
        });

        return {
            clientes: clientes.map((c) => {
                const dirPrincipal = c.direccion_entrega?.[0] || null;
                const pedidosActivos = (c.pedido || []).filter((p) => p.estado_pedido !== 'Cancelado');
                const ultimoPedido = pedidosActivos[0] || c.pedido?.[0] || null;
                const diasInactivo = ultimoPedido
                    ? Math.max(0, Math.floor((ahora - new Date(ultimoPedido.fecha_emision).getTime()) / 86400000))
                    : 0;
                const totalCompradoCent = pedidosActivos.reduce((acc, p) => acc + centimos(p.monto_total), 0);

                return {
                    id: c.id_cliente,
                    idCliente: c.id_cliente,
                    tipoDocumento: c.tipo_documento,
                    ruc: c.numero_documento,
                    razonSocial: c.razon_social,
                    encargado: c.contacto_encargado,
                    telefono: c.usuario?.telefono || '',
                    email: c.usuario?.email || '',
                    activo: Boolean(c.usuario?.estado_activo ?? true),
                    direccion: dirPrincipal?.direccion_texto || 'Sin dirección registrada',
                    distrito: dirPrincipal?.distrito || 'Chimbote',
                    envasesCustodia: Number(c.saldo_envases_custodia || 0),
                    saldoRecargasBonificacion: Number(c.saldo_recargas_bonificacion || 0),
                    totalPedidos: pedidosActivos.length,
                    totalComprado: totalCompradoCent / 100,
                    ultimoPedidoFecha: ultimoPedido ? fmtFecha(ultimoPedido.fecha_emision) : 'Sin pedidos',
                    diasInactivo,
                    historialPedidos: (c.pedido || []).slice(0, 5).map((p) => ({
                        codigo: p.codigo_pedido,
                        fecha: fmtFecha(p.fecha_emision),
                        cantidad: (p.detalle_pedido || []).reduce((s, d) => s + Number(d.cantidad || 0), 0),
                        total: Number(p.monto_total || 0),
                        estado: p.estado_pedido,
                    })),
                };
            }),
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
                await tx.$queryRaw`SELECT pg_advisory_xact_lock(2026, 1701)::text AS locked`;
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
                await tx.$queryRaw`
                    SELECT id_caja_turno FROM caja_turno WHERE id_caja_turno = CAST(${gasto.id_caja_turno} AS INTEGER) FOR UPDATE
                `;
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

    /**
     * Calcula los totales esperados y reales de una hoja_ruta sin compensar llenos con vacíos ni mermas duplicadas.
     */
    _resumirHojaRutaParaLiquidacion(r) {
        const paradas = r.parada_ruta || [];
        const paradasEntregadas = paradas.filter(
            (p) => p.estado_visita === 'Visitado y Entregado' || p.estado_visita === 'Entregado'
        );
        const cobranzaEsperadaCent = paradasEntregadas.reduce((s, p) => s + centimos(p.cobranza_realizada), 0);

        let llenosEntregados = 0;
        let vaciosRecibidosRuta = 0;

        for (const p of paradasEntregadas) {
            const ped = p.pedido || {};
            const dets = ped.detalle_pedido || [];
            let recargas = 0;
            for (const d of dets) {
                const cod = d.producto?.codigo_producto || '';
                if (cod.includes('PUR') || d.producto?.es_retornable) {
                    recargas += Number(d.cantidad || 0);
                }
            }
            if (recargas === 0 && ped.intercambio_envases) {
                recargas = Number(ped.intercambio_envases.bidones_entregados_llenos || 0);
            } else {
                const bonif = Number(ped.intercambio_envases?.bonificacion_recargas_entregadas || 0);
                if (recargas > 0 && bonif > 0) {
                    recargas += bonif;
                }
            }
            llenosEntregados += recargas;
            vaciosRecibidosRuta += Number(ped.intercambio_envases?.bidones_recibidos_vacios || 0);
        }

        // Deduplicar mermas activas de ruta (por parada + directas de hoja_ruta)
        const mermasMap = new Map();
        for (const p of paradas) {
            for (const m of p.registro_merma || []) {
                if (m.estado_merma !== 'Anulada') mermasMap.set(m.id_merma, m);
            }
        }
        for (const m of r.registro_merma || []) {
            if (m.estado_merma !== 'Anulada') mermasMap.set(m.id_merma, m);
        }

        let mermasRutaLlenos = 0;
        let mermasRutaVacios = 0;
        for (const m of mermasMap.values()) {
            const cant = Number(m.cantidad_deteriorada || 0);
            if (m.tipo_contenido === 'Lleno') mermasRutaLlenos += cant;
            else mermasRutaVacios += cant;
        }
        const mermasRutaRegistradas = mermasRutaLlenos + mermasRutaVacios;

        const salida = Number(r.bidones_cargados_salida || 0);
        const llenosDevueltosEsperados = Math.max(0, salida - llenosEntregados - mermasRutaLlenos);
        const vaciosEsperados = Math.max(0, vaciosRecibidosRuta - mermasRutaVacios);

        const liq = r.liquidacion_ruta || null;
        return {
            id: r.id_hoja_ruta,
            idHojaRuta: r.id_hoja_ruta,
            codigoRuta: r.codigo_ruta,
            nombre: r.usuario?.nombre_completo || 'Chofer',
            chofer: r.usuario?.nombre_completo || 'Chofer',
            unidad: r.vehiculo ? `${r.vehiculo.placa_rodaje} · ${r.vehiculo.marca_modelo}` : 'Unidad asignada',
            ruta: `${r.codigo_ruta} · Turno ${r.turno_despacho}`,
            turno: r.turno_despacho,
            fecha: fmtFecha(r.fecha_despacho),
            estado: r.estado_ruta === 'Liquidada' ? 'LIQUIDADO' : 'EN_RUTA',
            estadoRuta: r.estado_ruta,
            puedeLiquidar: r.estado_ruta === 'Completada',
            liquidado: r.estado_ruta === 'Liquidada',
            pedidosTotal: paradas.length,
            pedidosEntregados: paradasEntregadas.length,
            bidonesCargadosSalida: salida,
            llenosEntregados,
            vaciosRecibidosRuta,
            mermasRutaLlenos,
            mermasRutaVacios,
            mermasRutaRegistradas,
            llenosDevueltosEsperados,
            vaciosEsperados,
            envasesEntregados: salida,
            envasesRecogidos: vaciosEsperados,
            envasesPendientes: llenosDevueltosEsperados,
            efectivoRecaudado: cobranzaEsperadaCent / 100,
            liquidacion: liq
                ? {
                      idLiquidacion: liq.id_liquidacion,
                      estadoLiquidacion: liq.estado_liquidacion,
                      totalCobranzaEsperada: Number(liq.total_cobranza_esperada),
                      totalEfectivoRendido: Number(liq.total_efectivo_rendido),
                      diferenciaEfectivo: Number(liq.diferencia_efectivo),
                      llenosDevueltosEsperados: liq.llenos_devueltos_esperados,
                      llenosDevueltos: liq.llenos_devueltos,
                      diferenciaLlenos: liq.diferencia_llenos,
                      vaciosEsperados: liq.vacios_esperados,
                      bidonesRetorno: liq.bidones_retorno,
                      diferenciaVacios: liq.diferencia_vacios,
                      mermasRutaRegistradas: liq.mermas_ruta_registradas,
                      mermasAdicionalesLiquidacion: liq.mermas_adicionales_liquidacion,
                      observaciones: liq.observaciones || null,
                      incidenciasPendientes: (liq.incidencia_operativa || []).filter((i) => i.estado === 'Pendiente').length,
                  }
                : null,
        };
    }

    /**
     * Lista rutas Completadas listas para liquidar y liquidadas recientes con sus cálculos separados.
     */
    async obtenerRutasPendientes() {
        const [turno, rutas] = await Promise.all([
            this.db.caja_turno.findFirst({
                where: { estado_caja: 'Abierta' },
                select: { id_caja_turno: true },
            }),
            this.db.hoja_ruta.findMany({
                where: { estado_ruta: { in: ['Completada', 'Liquidada'] } },
                include: {
                    usuario: { select: { id_usuario: true, nombre_completo: true } },
                    vehiculo: { select: { placa_rodaje: true, marca_modelo: true } },
                    registro_merma: true,
                    liquidacion_ruta: {
                        include: { incidencia_operativa: true },
                    },
                    parada_ruta: {
                        include: {
                            registro_merma: true,
                            pedido: {
                                include: {
                                    detalle_pedido: { include: { producto: true } },
                                    intercambio_envases: true,
                                    pago: true,
                                },
                            },
                        },
                    },
                },
                orderBy: [{ estado_ruta: 'asc' }, { fecha_despacho: 'desc' }, { id_hoja_ruta: 'desc' }],
                take: 30,
            }),
        ]);

        return {
            turnoId: turno?.id_caja_turno || null,
            rutas: rutas.map((r) => this._resumirHojaRutaParaLiquidacion(r)),
        };
    }

    /**
     * Liquida integralmente una ruta Completada contra caja abierta, guardando dinero, llenos, vacíos y mermas adicionales por separado.
     */
    async liquidarRuta(idUsuario, idHojaRuta, body) {
        const idRuta = Number(idHojaRuta);
        if (!Number.isInteger(idRuta) || idRuta <= 0) {
            throw errorHTTP('ID de hoja de ruta inválido.', 400);
        }
        const datos = validarLiquidacion(body);

        const ejecutar = async () =>
            this.db.$transaction(
                async (tx) => {
                    await tx.$queryRaw`SELECT pg_advisory_xact_lock(2027, CAST(${idRuta} AS INTEGER))::text AS locked`;
                    await tx.$queryRaw`SELECT id_hoja_ruta FROM hoja_ruta WHERE id_hoja_ruta = CAST(${idRuta} AS INTEGER) FOR UPDATE`;

                    if (datos.requestId) {
                        const prevLiq = await tx.liquidacion_ruta.findFirst({
                            where: { request_id: datos.requestId },
                            include: { incidencia_operativa: true },
                        });
                        if (prevLiq) {
                            return { liquidacion: prevLiq, idempotente: true };
                        }
                    }

                    const turnos = await tx.$queryRaw`
                        SELECT id_caja_turno, id_usuario_cajero, total_efectivo_caja, estado_caja
                        FROM caja_turno
                        WHERE estado_caja = 'Abierta'
                        ORDER BY fecha_apertura DESC
                        LIMIT 1
                        FOR UPDATE
                    `;
                    const turno = turnos?.[0] || null;
                    if (!turno) {
                        throw errorHTTP('No hay ningún turno de caja abierto. Abre la caja antes de liquidar rutas.', 403);
                    }

                    await tx.$queryRaw`
                        SELECT id_hoja_ruta FROM hoja_ruta WHERE id_hoja_ruta = CAST(${idRuta} AS INTEGER) FOR UPDATE
                    `;

                    const ruta = await tx.hoja_ruta.findUnique({
                        where: { id_hoja_ruta: idRuta },
                        include: {
                            usuario: { select: { id_usuario: true, nombre_completo: true } },
                            vehiculo: true,
                            registro_merma: true,
                            parada_ruta: {
                                include: {
                                    registro_merma: true,
                                    pedido: {
                                        include: {
                                            detalle_pedido: { include: { producto: true } },
                                            intercambio_envases: true,
                                            pago: true,
                                        },
                                    },
                                },
                            },
                        },
                    });
                    if (!ruta) throw errorHTTP(`Ruta #${idRuta} no encontrada.`, 404);
                    if (ruta.estado_ruta === 'Liquidada') {
                        throw errorHTTP(`La ruta ${ruta.codigo_ruta} ya fue liquidada previamente.`, 409);
                    }
                    if (ruta.estado_ruta !== 'Completada') {
                        throw errorHTTP(`La ruta debe estar Completada para liquidar (estado actual: "${ruta.estado_ruta}").`, 409);
                    }

                    // Lock inventario_bidon
                    await tx.$queryRaw`
                        SELECT id_inventario FROM inventario_bidon ORDER BY id_inventario DESC LIMIT 1 FOR UPDATE
                    `;
                    const balance = await tx.inventario_bidon.findFirst({
                        orderBy: { id_inventario: 'desc' },
                    });
                    if (!balance) {
                        throw errorHTTP('No existe registro maestro inicial en inventario_bidon.', 404);
                    }
                    const sLlenos = Number(balance.stock_llenos_planta || 0);
                    const sVacios = Number(balance.stock_vacios_planta || 0);
                    const sEnRuta = Number(balance.stock_en_ruta || 0);
                    const sCustodia = Number(balance.stock_clientes_custodia || 0);
                    const sMermas = Number(balance.stock_mermas_bajas || 0);
                    const sTotal = Number(balance.total_parque_empresa || 0);
                    if (sLlenos + sVacios + sEnRuta + sCustodia + sMermas !== sTotal) {
                        throw errorHTTP('Inconsistencia previa en balance patrimonial de inventario.', 409);
                    }

                    const resumen = this._resumirHojaRutaParaLiquidacion(ruta);
                    const cobranzaEspCent = centimos(resumen.efectivoRecaudado);
                    const efectivoFinalCent = datos.efectivoRendidoCent !== null ? datos.efectivoRendidoCent : cobranzaEspCent;
                    const difEfectivoCent = efectivoFinalCent - cobranzaEspCent;

                    const mermasAdic = datos.mermasAdicionales;
                    const adicLleno = mermasAdic > 0 && datos.tipoContenidoMermaAdicional === 'Lleno' ? mermasAdic : 0;
                    const adicVacio = mermasAdic > 0 && datos.tipoContenidoMermaAdicional !== 'Lleno' ? mermasAdic : 0;

                    const llenosEsperados = Math.max(0, resumen.llenosDevueltosEsperados - adicLleno);
                    const vaciosEsperados = Math.max(0, resumen.vaciosEsperados - adicVacio);

                    const llenosContados = datos.llenosDevueltos !== null ? datos.llenosDevueltos : llenosEsperados;
                    const vaciosContados = datos.vaciosDevueltos !== null ? datos.vaciosDevueltos : vaciosEsperados;

                    const difLlenos = llenosContados - llenosEsperados;
                    const difVacios = vaciosContados - vaciosEsperados;
                    const difEnvases = difLlenos + difVacios;

                    const hayDiferencia = difEfectivoCent !== 0 || difLlenos !== 0 || difVacios !== 0;
                    if (hayDiferencia && (!datos.observaciones || datos.observaciones.length < 5)) {
                        throw errorHTTP(
                            'Existe una diferencia en efectivo, llenos o vacíos respecto a lo esperado. Ingresa una observación obligatoria (mínimo 5 caracteres).',
                            400
                        );
                    }

                    const retornarLlenos = Math.min(llenosContados, llenosEsperados);
                    const retornarVacios = Math.min(vaciosContados, vaciosEsperados);
                    const debitarDeEnRuta = retornarLlenos + retornarVacios + mermasAdic;

                    if (debitarDeEnRuta > sEnRuta) {
                        throw errorHTTP(
                            `Stock en ruta insuficiente (${sEnRuta} bid.) para devolver ${debitarDeEnRuta} bidón(es). Verifica si esta ruta salió sin descuento previo de inventario.`,
                            409
                        );
                    }

                    const ahora = new Date();

                    if (debitarDeEnRuta > 0) {
                        await tx.inventario_bidon.update({
                            where: { id_inventario: balance.id_inventario },
                            data: {
                                stock_llenos_planta: sLlenos + retornarLlenos,
                                stock_vacios_planta: sVacios + retornarVacios,
                                stock_en_ruta: sEnRuta - debitarDeEnRuta,
                                stock_mermas_bajas: sMermas + mermasAdic,
                                fecha_balance: ahora,
                            },
                        });
                    }

                    if (retornarLlenos > 0) {
                        await tx.movimiento_inventario.create({
                            data: {
                                id_inventario: balance.id_inventario,
                                tipo_movimiento: 'Devolución de Llenos desde Ruta',
                                cantidad_bidones: retornarLlenos,
                                origen_ubicacion: 'Unidades en Reparto',
                                destino_ubicacion: 'Almacén Llenos Planta',
                                id_usuario: idUsuario,
                                id_hoja_ruta: idRuta,
                            },
                        });
                    }

                    if (retornarVacios > 0) {
                        await tx.movimiento_inventario.create({
                            data: {
                                id_inventario: balance.id_inventario,
                                tipo_movimiento: 'Retorno de Vacíos desde Ruta',
                                cantidad_bidones: retornarVacios,
                                origen_ubicacion: 'Unidades en Reparto',
                                destino_ubicacion: 'Patio de Vacíos Planta',
                                id_usuario: idUsuario,
                                id_hoja_ruta: idRuta,
                            },
                        });
                    }

                    if (mermasAdic > 0) {
                        const mermaRequestId = datos.requestId
                            ? `liq:${datos.requestId}`.slice(0, 64)
                            : `liq-ruta-${idRuta}-merma`.slice(0, 64);

                        const movMerma = await tx.movimiento_inventario.create({
                            data: {
                                id_inventario: balance.id_inventario,
                                tipo_movimiento: 'Baja Definitiva por Merma',
                                cantidad_bidones: mermasAdic,
                                origen_ubicacion: 'Unidades en Reparto',
                                destino_ubicacion: 'Almacén Mermas',
                                id_usuario: idUsuario,
                                id_hoja_ruta: idRuta,
                                request_id: `mov:${mermaRequestId}`.slice(0, 64),
                            },
                        });
                        await tx.registro_merma.create({
                            data: {
                                id_parada: null,
                                id_hoja_ruta: idRuta,
                                origen_merma: 'Ruta Reparto',
                                stock_origen: 'En Ruta',
                                tipo_contenido: datos.tipoContenidoMermaAdicional,
                                cantidad_deteriorada: mermasAdic,
                                tipo_falla_rotura: datos.tipoFallaMerma,
                                motivo_baja: datos.motivoMerma,
                                estado_merma: 'Activa',
                                id_usuario_responsable: idUsuario,
                                id_movimiento: movMerma.id_movimiento,
                                request_id: mermaRequestId,
                            },
                        });
                    }

                    await tx.hoja_ruta.update({
                        where: { id_hoja_ruta: idRuta },
                        data: {
                            estado_ruta: 'Liquidada',
                            bidones_retornados_vacios: vaciosContados,
                            total_efectivo_rendido: formatoDinero(efectivoFinalCent),
                        },
                    });

                    const nuevoTotalEfectivoCaja = centimos(turno.total_efectivo_caja) + efectivoFinalCent;
                    await tx.caja_turno.update({
                        where: { id_caja_turno: turno.id_caja_turno },
                        data: { total_efectivo_caja: formatoDinero(nuevoTotalEfectivoCaja) },
                    });

                    const liq = await tx.liquidacion_ruta.create({
                        data: {
                            id_hoja_ruta: idRuta,
                            id_caja_turno: turno.id_caja_turno,
                            id_usuario_cajero: idUsuario,
                            fecha_liquidacion: ahora,
                            total_cobranza_esperada: formatoDinero(cobranzaEspCent),
                            total_efectivo_rendido: formatoDinero(efectivoFinalCent),
                            diferencia_efectivo: formatoDinero(difEfectivoCent),
                            bidones_salida: resumen.bidonesCargadosSalida,
                            bidones_retorno: vaciosContados,
                            diferencia_envases: difEnvases,
                            llenos_devueltos_esperados: llenosEsperados,
                            llenos_devueltos: llenosContados,
                            diferencia_llenos: difLlenos,
                            vacios_esperados: vaciosEsperados,
                            diferencia_vacios: difVacios,
                            mermas_ruta_registradas: resumen.mermasRutaRegistradas,
                            mermas_adicionales_liquidacion: mermasAdic,
                            observaciones: datos.observaciones || null,
                            estado_liquidacion: hayDiferencia ? 'Observada' : 'Conforme',
                            ...(datos.requestId ? { request_id: datos.requestId } : {}),
                        },
                    });

                    const incidenciasCreadas = [];
                    if (difEfectivoCent !== 0) {
                        incidenciasCreadas.push(
                            await tx.incidencia_operativa.create({
                                data: {
                                    origen: 'Liquidación Ruta',
                                    id_liquidacion: liq.id_liquidacion,
                                    tipo_diferencia: 'Dinero',
                                    valor_diferencia: formatoDinero(difEfectivoCent),
                                    motivo: datos.observaciones,
                                    estado: 'Pendiente',
                                },
                            })
                        );
                    }
                    if (difLlenos !== 0) {
                        incidenciasCreadas.push(
                            await tx.incidencia_operativa.create({
                                data: {
                                    origen: 'Liquidación Ruta',
                                    id_liquidacion: liq.id_liquidacion,
                                    tipo_diferencia: 'Llenos',
                                    valor_diferencia: String(difLlenos),
                                    motivo: datos.observaciones,
                                    estado: 'Pendiente',
                                },
                            })
                        );
                    }
                    if (difVacios !== 0) {
                        incidenciasCreadas.push(
                            await tx.incidencia_operativa.create({
                                data: {
                                    origen: 'Liquidación Ruta',
                                    id_liquidacion: liq.id_liquidacion,
                                    tipo_diferencia: 'Vacíos',
                                    valor_diferencia: String(difVacios),
                                    motivo: datos.observaciones,
                                    estado: 'Pendiente',
                                },
                            })
                        );
                    }

                    // Vincular pagos en efectivo de entregas conformes si aplica
                    if (difEfectivoCent === 0) {
                        for (const p of ruta.parada_ruta || []) {
                            if (p.estado_visita !== 'Visitado y Entregado') continue;
                            const pg = (p.pedido?.pago || []).find(
                                (item) => item.metodo_pago === 'Efectivo' && item.estado_pago === 'Pendiente'
                            );
                            if (pg) {
                                await tx.pago.update({
                                    where: { id_pago: pg.id_pago },
                                    data: {
                                        estado_pago: 'Validado',
                                        id_caja_turno: turno.id_caja_turno,
                                        id_usuario_validador: idUsuario,
                                        fecha_pago: ahora,
                                    },
                                });
                            }
                        }
                    }

                    return {
                        liquidacion: liq,
                        incidencias: incidenciasCreadas,
                        idempotente: false,
                    };
                },
                { maxWait: 10000, timeout: 25000 }
            );

        try {
            return await ejecutar();
        } catch (err) {
            if (err?.code === 'P2002' && datos.requestId) {
                const prevLiq = await this.db.liquidacion_ruta.findFirst({
                    where: { request_id: datos.requestId },
                    include: { incidencia_operativa: true },
                });
                if (prevLiq) return { liquidacion: prevLiq, idempotente: true };
            }
            throw err;
        }
    }

    /**
     * Lista incidencias operativas (Liquidación Ruta, Entrega Ruta, Cierre Caja, Cuadre Inventario).
     */
    async listarIncidencias({ estado } = {}) {
        const where = estado ? { estado } : {};
        const items = await this.db.incidencia_operativa.findMany({
            where,
            include: {
                usuario: { select: { id_usuario: true, nombre_completo: true } },
                liquidacion_ruta: {
                    select: { id_hoja_ruta: true, hoja_ruta: { select: { codigo_ruta: true } } },
                },
                parada_ruta: {
                    select: {
                        id_parada: true,
                        pedido: { select: { codigo_pedido: true } },
                    },
                },
            },
            orderBy: [{ estado: 'desc' }, { fecha_registro: 'desc' }, { id_incidencia: 'desc' }],
            take: 100,
        });

        return {
            incidencias: items.map((inc) => ({
                idIncidencia: inc.id_incidencia,
                origen: inc.origen,
                idLiquidacion: inc.id_liquidacion,
                idParada: inc.id_parada,
                idCajaTurno: inc.id_caja_turno,
                idCuadreInv: inc.id_cuadre_inv,
                codigoReferencia:
                    inc.liquidacion_ruta?.hoja_ruta?.codigo_ruta ||
                    inc.parada_ruta?.pedido?.codigo_pedido ||
                    (inc.id_caja_turno ? `Caja #${inc.id_caja_turno}` : inc.id_cuadre_inv ? `Cuadre #${inc.id_cuadre_inv}` : ''),
                tipoDiferencia: inc.tipo_diferencia,
                valorDiferencia: Number(inc.valor_diferencia),
                motivo: inc.motivo,
                estado: inc.estado,
                accionResolucion: inc.accion_resolucion || null,
                idMovimiento: inc.id_movimiento || null,
                motivoResolucion: inc.motivo_resolucion || null,
                autorizador: inc.usuario?.nombre_completo || null,
                fechaRegistro: inc.fecha_registro,
                fechaResolucion: inc.fecha_resolucion || null,
            })),
        };
    }

    /**
     * Resuelve una incidencia operativa bajo autorización de Supervisor o Administrador, aplicando el movimiento exacto sin doble alta.
     */
    async resolverIncidencia(idUsuario, idIncidencia, body) {
        const incId = Number(idIncidencia);
        if (!Number.isInteger(incId) || incId <= 0) {
            throw errorHTTP('ID de incidencia inválido.', 400);
        }
        const { accionResolucion, motivoResolucion, estadoFinal } = validarResolucionIncidencia(body);

        return this.db.$transaction(
            async (tx) => {
                await tx.$queryRaw`
                    SELECT id_incidencia FROM incidencia_operativa WHERE id_incidencia = CAST(${incId} AS INTEGER) FOR UPDATE
                `;
                const inc = await tx.incidencia_operativa.findUnique({
                    where: { id_incidencia: incId },
                });
                if (!inc) throw errorHTTP('Incidencia operativa no encontrada.', 404);
                if (inc.estado !== 'Pendiente') {
                    throw errorHTTP(`Esta incidencia ya fue resuelta (${inc.estado}).`, 409);
                }

                const valor = Number(inc.valor_diferencia);
                const ahora = new Date();
                let idMovimiento = null;

                if (estadoFinal === 'Rechazada' && !['Conciliado sin Ajuste Stock', 'Ajuste Dinero'].includes(accionResolucion)) {
                    throw errorHTTP('Una incidencia rechazada no puede ejecutar movimientos de inventario.', 400);
                }

                if (inc.tipo_diferencia === 'Dinero') {
                    if (!['Ajuste Dinero', 'Conciliado sin Ajuste Stock'].includes(accionResolucion)) {
                        throw errorHTTP('Una incidencia de Dinero solo admite "Ajuste Dinero" o "Conciliado sin Ajuste Stock".', 400);
                    }
                } else {
                    const cant = Math.round(Math.abs(valor));
                    await tx.$queryRaw`SELECT id_inventario FROM inventario_bidon ORDER BY id_inventario DESC LIMIT 1 FOR UPDATE`;
                    const balance = await tx.inventario_bidon.findFirst({ orderBy: { id_inventario: 'desc' } });
                    if (!balance) throw errorHTTP('No existe registro maestro en inventario_bidon.', 404);

                    const sL = Number(balance.stock_llenos_planta || 0);
                    const sV = Number(balance.stock_vacios_planta || 0);
                    const sR = Number(balance.stock_en_ruta || 0);
                    const sC = Number(balance.stock_clientes_custodia || 0);
                    const sM = Number(balance.stock_mermas_bajas || 0);
                    const sT = Number(balance.total_parque_empresa || 0);
                    if (sL + sV + sR + sC + sM !== sT) {
                        throw errorHTTP('El balance patrimonial previo está descuadrado.', 409);
                    }

                    if (valor < 0) {
                        // Faltante
                        if (!['Recuperado a Llenos', 'Recuperado a Vacíos', 'Baja por Pérdida', 'Conciliado sin Ajuste Stock'].includes(accionResolucion)) {
                            throw errorHTTP(`Acción "${accionResolucion}" incompatible con un faltante de ${inc.tipo_diferencia}.`, 400);
                        }

                        if (accionResolucion === 'Recuperado a Llenos') {
                            if (inc.origen !== 'Liquidación Ruta') {
                                throw errorHTTP('La recuperación desde ruta solo aplica a incidencias de Liquidación Ruta.', 400);
                            }
                            if (sR < cant) throw errorHTTP(`Stock en ruta insuficiente (${sR}) para recuperar ${cant}.`, 409);
                            await tx.inventario_bidon.update({
                                where: { id_inventario: balance.id_inventario },
                                data: { stock_en_ruta: sR - cant, stock_llenos_planta: sL + cant, fecha_balance: ahora },
                            });
                            const mov = await tx.movimiento_inventario.create({
                                data: {
                                    id_inventario: balance.id_inventario,
                                    tipo_movimiento: 'Devolución de Llenos desde Ruta',
                                    cantidad_bidones: cant,
                                    origen_ubicacion: 'Unidades en Reparto',
                                    destino_ubicacion: 'Almacén Llenos Planta',
                                    id_usuario: idUsuario,
                                },
                            });
                            idMovimiento = mov.id_movimiento;
                        } else if (accionResolucion === 'Recuperado a Vacíos') {
                            if (inc.origen !== 'Liquidación Ruta') {
                                throw errorHTTP('La recuperación desde ruta solo aplica a incidencias de Liquidación Ruta.', 400);
                            }
                            if (sR < cant) throw errorHTTP(`Stock en ruta insuficiente (${sR}) para recuperar ${cant}.`, 409);
                            await tx.inventario_bidon.update({
                                where: { id_inventario: balance.id_inventario },
                                data: { stock_en_ruta: sR - cant, stock_vacios_planta: sV + cant, fecha_balance: ahora },
                            });
                            const mov = await tx.movimiento_inventario.create({
                                data: {
                                    id_inventario: balance.id_inventario,
                                    tipo_movimiento: 'Retorno de Vacíos desde Ruta',
                                    cantidad_bidones: cant,
                                    origen_ubicacion: 'Unidades en Reparto',
                                    destino_ubicacion: 'Patio de Vacíos Planta',
                                    id_usuario: idUsuario,
                                },
                            });
                            idMovimiento = mov.id_movimiento;
                        } else if (accionResolucion === 'Baja por Pérdida') {
                            if (inc.origen === 'Cuadre Inventario') {
                                const desdeLlenos = inc.tipo_diferencia === 'Llenos';
                                const disp = desdeLlenos ? sL : sV;
                                if (disp < cant) throw errorHTTP(`Stock insuficiente en planta (${disp}) para dar de baja ${cant}.`, 409);
                                await tx.inventario_bidon.update({
                                    where: { id_inventario: balance.id_inventario },
                                    data: {
                                        ...(desdeLlenos ? { stock_llenos_planta: sL - cant } : { stock_vacios_planta: sV - cant }),
                                        total_parque_empresa: sT - cant,
                                        fecha_balance: ahora,
                                    },
                                });
                                const mov = await tx.movimiento_inventario.create({
                                    data: {
                                        id_inventario: balance.id_inventario,
                                        tipo_movimiento: 'Baja por Pérdida',
                                        cantidad_bidones: cant,
                                        origen_ubicacion: desdeLlenos ? 'Almacén Llenos Planta' : 'Patio de Vacíos Planta',
                                        destino_ubicacion: 'Baja Patrimonial',
                                        id_usuario: idUsuario,
                                    },
                                });
                                idMovimiento = mov.id_movimiento;
                            } else {
                                if (sR < cant) throw errorHTTP(`Stock en ruta insuficiente (${sR}) para dar de baja ${cant}.`, 409);
                                await tx.inventario_bidon.update({
                                    where: { id_inventario: balance.id_inventario },
                                    data: { stock_en_ruta: sR - cant, total_parque_empresa: sT - cant, fecha_balance: ahora },
                                });
                                const mov = await tx.movimiento_inventario.create({
                                    data: {
                                        id_inventario: balance.id_inventario,
                                        tipo_movimiento: 'Baja por Pérdida',
                                        cantidad_bidones: cant,
                                        origen_ubicacion: 'Unidades en Reparto',
                                        destino_ubicacion: 'Baja Patrimonial',
                                        id_usuario: idUsuario,
                                    },
                                });
                                idMovimiento = mov.id_movimiento;
                            }
                        }
                    } else {
                        // Sobrante (valor > 0)
                        if (inc.origen === 'Entrega Ruta') {
                            if (!['Devolución a Cliente', 'Conciliado sin Ajuste Stock'].includes(accionResolucion)) {
                                throw errorHTTP('Un excedente de Entrega Ruta solo admite "Devolución a Cliente" o "Conciliado sin Ajuste Stock" (ya ingresó al parque en ruta).', 400);
                            }
                            if (accionResolucion === 'Devolución a Cliente') {
                                if (sV < cant) {
                                    throw errorHTTP(`No hay suficientes vacíos en planta (${sV}) para devolver ${cant} envase(s) al cliente.`, 409);
                                }
                                await tx.inventario_bidon.update({
                                    where: { id_inventario: balance.id_inventario },
                                    data: {
                                        stock_vacios_planta: sV - cant,
                                        total_parque_empresa: sT - cant,
                                        fecha_balance: ahora,
                                    },
                                });
                                const mov = await tx.movimiento_inventario.create({
                                    data: {
                                        id_inventario: balance.id_inventario,
                                        tipo_movimiento: 'Devolución de Excedente a Cliente',
                                        cantidad_bidones: cant,
                                        origen_ubicacion: 'Patio de Vacíos Planta',
                                        destino_ubicacion: 'Cliente Excedente',
                                        id_usuario: idUsuario,
                                    },
                                });
                                idMovimiento = mov.id_movimiento;
                            }
                        } else {
                            if (!['Alta a Vacíos', 'Alta a Llenos', 'Conciliado sin Ajuste Stock'].includes(accionResolucion)) {
                                throw errorHTTP(`Acción "${accionResolucion}" incompatible con un sobrante de ${inc.tipo_diferencia}.`, 400);
                            }
                            if (accionResolucion === 'Alta a Vacíos') {
                                await tx.inventario_bidon.update({
                                    where: { id_inventario: balance.id_inventario },
                                    data: { stock_vacios_planta: sV + cant, total_parque_empresa: sT + cant, fecha_balance: ahora },
                                });
                                const mov = await tx.movimiento_inventario.create({
                                    data: {
                                        id_inventario: balance.id_inventario,
                                        tipo_movimiento: 'Alta por Sobrante Confirmado',
                                        cantidad_bidones: cant,
                                        origen_ubicacion: 'Sobrante Verificado',
                                        destino_ubicacion: 'Patio de Vacíos Planta',
                                        id_usuario: idUsuario,
                                    },
                                });
                                idMovimiento = mov.id_movimiento;
                            } else if (accionResolucion === 'Alta a Llenos') {
                                await tx.inventario_bidon.update({
                                    where: { id_inventario: balance.id_inventario },
                                    data: { stock_llenos_planta: sL + cant, total_parque_empresa: sT + cant, fecha_balance: ahora },
                                });
                                const mov = await tx.movimiento_inventario.create({
                                    data: {
                                        id_inventario: balance.id_inventario,
                                        tipo_movimiento: 'Alta por Sobrante Confirmado',
                                        cantidad_bidones: cant,
                                        origen_ubicacion: 'Sobrante Verificado',
                                        destino_ubicacion: 'Almacén Llenos Planta',
                                        id_usuario: idUsuario,
                                    },
                                });
                                idMovimiento = mov.id_movimiento;
                            }
                        }
                    }
                }

                const incActualizada = await tx.incidencia_operativa.update({
                    where: { id_incidencia: incId },
                    data: {
                        estado: estadoFinal,
                        id_usuario_autorizador: idUsuario,
                        accion_resolucion: accionResolucion,
                        id_movimiento: idMovimiento,
                        motivo_resolucion: motivoResolucion,
                        fecha_resolucion: ahora,
                    },
                    include: { usuario: { select: { nombre_completo: true } } },
                });

                if (inc.id_liquidacion) {
                    if (
                        inc.tipo_diferencia === 'Dinero' &&
                        estadoFinal === 'Aprobada' &&
                        typeof tx.liquidacion_ruta?.findUnique === 'function' &&
                        typeof tx.pago?.update === 'function'
                    ) {
                        const liqRel = await tx.liquidacion_ruta.findUnique({
                            where: { id_liquidacion: inc.id_liquidacion },
                            include: {
                                hoja_ruta: {
                                    include: {
                                        parada_ruta: {
                                            include: { pedido: { include: { pago: true } } },
                                        },
                                    },
                                },
                            },
                        });
                        if (liqRel?.hoja_ruta) {
                            for (const p of liqRel.hoja_ruta.parada_ruta || []) {
                                if (p.estado_visita !== 'Visitado y Entregado') continue;
                                const pg = (p.pedido?.pago || []).find(
                                    (item) => item.metodo_pago === 'Efectivo' && item.estado_pago === 'Pendiente'
                                );
                                if (pg) {
                                    await tx.pago.update({
                                        where: { id_pago: pg.id_pago },
                                        data: {
                                            estado_pago: 'Validado',
                                            id_caja_turno: liqRel.id_caja_turno,
                                            id_usuario_validador: idUsuario,
                                            fecha_pago: ahora,
                                        },
                                    });
                                }
                            }
                        }
                    }

                    const pendientes = await tx.incidencia_operativa.count({
                        where: { id_liquidacion: inc.id_liquidacion, estado: 'Pendiente' },
                    });
                    if (pendientes === 0) {
                        await tx.liquidacion_ruta.update({
                            where: { id_liquidacion: inc.id_liquidacion },
                            data: { estado_liquidacion: 'Ajustada' },
                        });
                    }
                }

                if (
                    inc.id_caja_turno &&
                    typeof tx.caja_turno?.findUnique === 'function' &&
                    typeof tx.caja_turno?.update === 'function'
                ) {
                    const turnoRel = await tx.caja_turno.findUnique({
                        where: { id_caja_turno: inc.id_caja_turno },
                        select: { id_caja_turno: true, observaciones_cierre: true },
                    });
                    if (turnoRel) {
                        const notaRes = `[${estadoFinal} (${accionResolucion}): ${motivoResolucion}]`.slice(0, 255);
                        const obsBase = turnoRel.observaciones_cierre ? `${turnoRel.observaciones_cierre} | ` : '';
                        const obsFinal = obsBase.length + notaRes.length <= 255
                            ? `${obsBase}${notaRes}`
                            : `${obsBase.slice(0, Math.max(0, 255 - notaRes.length - 4))}${obsBase ? '… | ' : ''}${notaRes}`.slice(0, 255);
                        await tx.caja_turno.update({
                            where: { id_caja_turno: turnoRel.id_caja_turno },
                            data: { observaciones_cierre: obsFinal },
                        });
                    }
                }

                return {
                    incidencia: {
                        idIncidencia: incActualizada.id_incidencia,
                        estado: incActualizada.estado,
                        accionResolucion: incActualizada.accion_resolucion,
                        idMovimiento: incActualizada.id_movimiento,
                        autorizador: incActualizada.usuario?.nombre_completo || null,
                    },
                };
            },
            { maxWait: 10000, timeout: 25000 }
        );
    }

    /**
     * Cierra el turno de caja abierto con arqueo real, registrando Cuadrada/Descuadrada e incidencia si hay diferencia.
     */
    async cerrarTurno(idUsuario, body) {
        const datos = validarCierre(body);

        return this.db.$transaction(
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
                    throw errorHTTP('No hay ningún turno de caja abierto para cerrar.', 409);
                }

                const sumaGastos = await tx.gasto_operativo.aggregate({
                    where: { id_caja_turno: turno.id_caja_turno, anulado: false },
                    _sum: { monto_gasto: true },
                });

                const arqueo = calcularArqueo({
                    montoApertura: turno.monto_apertura,
                    totalEfectivoCaja: turno.total_efectivo_caja,
                    egresos: sumaGastos._sum.monto_gasto || 0,
                    montoContado: formatoDinero(datos.montoContadoCent),
                });

                if (arqueo.diferenciaCentimos !== 0 && datos.observaciones.length < 5) {
                    throw errorHTTP(
                        `Existe un descuadre de S/ ${formatoDinero(Math.abs(arqueo.diferenciaCentimos))} respecto al teórico (S/ ${formatoDinero(arqueo.teoricoCentimos)}). Ingresa observaciones obligatorias (mín. 5 caracteres).`,
                        400
                    );
                }

                const ahora = new Date();
                const estadoFinal = arqueo.diferenciaCentimos === 0 ? 'Cuadrada' : 'Descuadrada';

                const cerrado = await tx.caja_turno.update({
                    where: { id_caja_turno: turno.id_caja_turno },
                    data: {
                        estado_caja: estadoFinal,
                        monto_cierre_real: formatoDinero(arqueo.contadoCentimos),
                        diferencia_cierre: formatoDinero(arqueo.diferenciaCentimos),
                        observaciones_cierre: datos.observaciones || null,
                        fecha_cierre: ahora,
                    },
                });

                let incidencia = null;
                if (arqueo.diferenciaCentimos !== 0) {
                    incidencia = await tx.incidencia_operativa.create({
                        data: {
                            origen: 'Cierre Caja',
                            id_caja_turno: turno.id_caja_turno,
                            tipo_diferencia: 'Dinero',
                            valor_diferencia: formatoDinero(arqueo.diferenciaCentimos),
                            motivo: datos.observaciones,
                            estado: 'Pendiente',
                        },
                    });
                }

                return {
                    idCajaTurno: cerrado.id_caja_turno,
                    estado: 'CERRADO',
                    estadoCaja: cerrado.estado_caja,
                    efectivoTeorico: arqueo.teoricoCentimos / 100,
                    montoContado: arqueo.contadoCentimos / 100,
                    diferencia: arqueo.diferenciaCentimos / 100,
                    fechaCierre: fmtFecha(cerrado.fecha_cierre),
                    incidencia: incidencia
                        ? {
                              idIncidencia: incidencia.id_incidencia,
                              valorDiferencia: Number(incidencia.valor_diferencia),
                          }
                        : null,
                };
            },
            { maxWait: 10000, timeout: 25000 }
        );
    }

    _formatearPagoDigital(p) {
        const ped = p.pedido || {};
        const cli = ped.cliente || {};
        const dir = ped.direccion_entrega || {};
        const recargas = (ped.detalle_pedido || []).reduce((s, d) => s + Number(d.cantidad || 0), 0);
        return {
            id: p.id_pago,
            idPago: p.id_pago,
            idPedido: p.id_pedido,
            idCajaTurno: p.id_caja_turno,
            codigo: ped.codigo_pedido || `#${p.id_pedido}`,
            metodoPago: p.metodo_pago,
            estadoPago: p.estado_pago,
            codigoOperacion: p.codigo_operacion || '',
            voucherUrl: p.voucher_url || null,
            total: Number(p.monto_pagado),
            cantidad: recargas || Number(ped.intercambio_envases?.bidones_entregados_llenos || 0),
            negocio: cli.razon_social || 'Cliente B2B',
            encargado: cli.contacto_encargado || 'Titular',
            telefono: cli.usuario?.telefono || '',
            direccion: dir.direccion_texto || '',
            turno: ped.turno_entrega || 'Mañana',
            estadoPedido: ped.estado_pedido,
            validador: p.usuario?.nombre_completo || null,
            fecha: fmtFecha(p.fecha_pago),
            fechaPago: p.fecha_pago,
        };
    }

    /**
     * Lista pagos digitales (Yape/Plin/Transferencias) excluyendo pedidos cancelados para la bandeja de Caja.
     */
    async obtenerPagosDigitales() {
        const pagoInclude = {
            usuario: { select: { nombre_completo: true } },
            pedido: {
                include: {
                    cliente: { include: { usuario: { select: { telefono: true } } } },
                    direccion_entrega: true,
                    detalle_pedido: true,
                    intercambio_envases: true,
                },
            },
        };

        const [pendientesRaw, validadosRaw, rechazadosRaw] = await Promise.all([
            this.db.pago.findMany({
                where: {
                    metodo_pago: { notIn: ['Efectivo', 'Crédito'] },
                    estado_pago: { in: ['Pendiente', 'Observado'] },
                    pedido: { estado_pedido: { not: 'Cancelado' } },
                },
                include: pagoInclude,
                orderBy: [{ fecha_pago: 'desc' }, { id_pago: 'desc' }],
                take: 150,
            }),
            this.db.pago.findMany({
                where: {
                    metodo_pago: { notIn: ['Efectivo', 'Crédito'] },
                    estado_pago: 'Validado',
                },
                include: pagoInclude,
                orderBy: [{ fecha_pago: 'desc' }, { id_pago: 'desc' }],
                take: 80,
            }),
            this.db.pago.findMany({
                where: {
                    metodo_pago: { notIn: ['Efectivo', 'Crédito'] },
                    estado_pago: 'Rechazado',
                    pedido: { estado_pedido: { not: 'Cancelado' } },
                },
                include: pagoInclude,
                orderBy: [{ fecha_pago: 'desc' }, { id_pago: 'desc' }],
                take: 50,
            }),
        ]);

        const resolverLista = (lista) =>
            Promise.all(
                lista
                    .filter((p) => p?.pedido?.estado_pedido !== 'Cancelado' || p?.estado_pago === 'Validado')
                    .map(async (p) => {
                        const item = this._formatearPagoDigital(p);
                        if (item.voucherUrl) {
                            item.voucherUrl = await resolverUrlComprobante(item.voucherUrl);
                        }
                        return item;
                    })
            );

        const [pendientes, validados, rechazados] = await Promise.all([
            resolverLista(pendientesRaw),
            resolverLista(validadosRaw),
            resolverLista(rechazadosRaw),
        ]);

        return { pendientes, validados, rechazados };
    }

    async _validarPagoEnTx(idUsuario, pagoId, codigoOperacionInput) {
        try {
            return await this.db.$transaction(
                async (tx) => {
                    const turnos = await tx.$queryRaw`
                        SELECT id_caja_turno, total_digital_validado, estado_caja
                        FROM caja_turno
                        WHERE estado_caja = 'Abierta'
                        ORDER BY fecha_apertura DESC
                        LIMIT 1
                        FOR UPDATE
                    `;
                    const turno = turnos?.[0] || null;
                    if (!turno) {
                        throw errorHTTP(
                            'No hay ningún turno de caja abierto. Abre la caja antes de validar comprobantes digitales.',
                            409
                        );
                    }

                    await tx.$queryRaw`
                        SELECT id_pago FROM pago WHERE id_pago = CAST(${pagoId} AS INTEGER) FOR UPDATE
                    `;

                    const pago = await tx.pago.findUnique({
                        where: { id_pago: pagoId },
                        include: { pedido: true },
                    });
                    if (!pago) throw errorHTTP('Registro de pago no encontrado.', 404);
                    if (pago.estado_pago === 'Validado') {
                        throw errorHTTP('Este pago ya fue validado previamente.', 409);
                    }
                    if (pago.estado_pago === 'Rechazado') {
                        throw errorHTTP('Este pago fue rechazado y no puede validarse.', 409);
                    }
                    if (pago.pedido?.estado_pedido === 'Cancelado') {
                        throw errorHTTP('No se puede validar el pago porque el pedido fue cancelado por el cliente.', 409);
                    }

                    const opFinal = validarCodigoOperacion(codigoOperacionInput ?? pago.codigo_operacion);

                    const dup = await tx.$queryRaw`
                        SELECT id_pago FROM pago
                        WHERE estado_pago = 'Validado'
                          AND metodo_pago = ${pago.metodo_pago}
                          AND lower(btrim(codigo_operacion)) = lower(btrim(${opFinal}))
                          AND id_pago <> CAST(${pagoId} AS INTEGER)
                        LIMIT 1
                    `;
                    if (dup?.length > 0) {
                        throw errorHTTP(
                            `Código de operación duplicado: "${opFinal}" ya fue validado en otro pago vía ${pago.metodo_pago}.`,
                            409
                        );
                    }

                    const ahora = new Date();
                    const actualizado = await tx.pago.update({
                        where: { id_pago: pagoId },
                        data: {
                            estado_pago: 'Validado',
                            codigo_operacion: opFinal,
                            id_caja_turno: turno.id_caja_turno,
                            id_usuario_validador: idUsuario,
                            fecha_pago: ahora,
                        },
                    });

                    // Digital NUNCA suma al efectivo: incrementa exclusivamente total_digital_validado
                    const nuevoDigital = centimos(turno.total_digital_validado) + centimos(pago.monto_pagado);
                    await tx.caja_turno.update({
                        where: { id_caja_turno: turno.id_caja_turno },
                        data: { total_digital_validado: formatoDinero(nuevoDigital) },
                    });

                    // Solo avanzar de Pendiente -> Aprobado; NUNCA retroceder pedidos En Ruta / Entregado / Cancelado
                    if (pago.pedido?.estado_pedido === 'Pendiente') {
                        await tx.pedido.update({
                            where: { id_pedido: pago.id_pedido },
                            data: { estado_pedido: 'Aprobado', fecha_actualizacion: ahora },
                        });
                    }

                    return { pago: actualizado };
                },
                { maxWait: 10000, timeout: 25000 }
            );
        } catch (err) {
            if (err?.code === 'P2002') {
                throw errorHTTP('Código de operación duplicado para este método de pago.', 409);
            }
            throw err;
        }
    }

    async validarPagoDigital(idUsuario, idPago, body) {
        const pagoId = Number(idPago);
        if (!Number.isInteger(pagoId) || pagoId <= 0) {
            throw errorHTTP('ID de pago inválido.', 400);
        }
        return this._validarPagoEnTx(idUsuario, pagoId, body?.codigoOperacion);
    }

    /**
     * Puente seguro para PATCH /api/pedidos/:id/validar-pago: requiere caja abierta, código único y no retrocede estados avanzados.
     */
    async validarPagoPedidoDesdePlanta(idPedido, idUsuario, { codigoOperacion } = {}) {
        const pedidoId = Number(idPedido);
        if (!Number.isInteger(pedidoId) || pedidoId <= 0) {
            throw errorHTTP('ID de pedido inválido.', 400);
        }
        const pago = await this.db.pago.findFirst({
            where: { id_pedido: pedidoId },
            orderBy: { id_pago: 'asc' },
        });
        if (!pago) throw errorHTTP('Pedido o pago no encontrado', 404);
        const { pago: pagoValidado } = await this._validarPagoEnTx(idUsuario, pago.id_pago, codigoOperacion);
        return {
            success: true,
            message: 'Pago validado exitosamente en caja',
            pago: pagoValidado,
        };
    }

    async rechazarPagoDigital(idUsuario, idPago, body) {
        const pagoId = Number(idPago);
        if (!Number.isInteger(pagoId) || pagoId <= 0) {
            throw errorHTTP('ID de pago inválido.', 400);
        }
        const { motivo } = validarRechazoPago(body);

        return this.db.$transaction(
            async (tx) => {
                await tx.$queryRaw`
                    SELECT id_pago FROM pago WHERE id_pago = CAST(${pagoId} AS INTEGER) FOR UPDATE
                `;
                const pago = await tx.pago.findUnique({
                    where: { id_pago: pagoId },
                    include: { pedido: true },
                });
                if (!pago) throw errorHTTP('Registro de pago no encontrado.', 404);
                if (pago.estado_pago === 'Validado') {
                    throw errorHTTP('No se puede rechazar un pago que ya fue validado.', 409);
                }
                if (pago.estado_pago === 'Rechazado') {
                    throw errorHTTP('Este pago fue rechazado previamente.', 409);
                }
                if (['Cancelado', 'Entregado', 'En Ruta'].includes(pago.pedido?.estado_pedido)) {
                    throw errorHTTP(
                        `No se puede rechazar el comprobante porque el pedido ya se encuentra "${pago.pedido.estado_pedido}".`,
                        409
                    );
                }

                const actualizado = await tx.pago.update({
                    where: { id_pago: pagoId },
                    data: {
                        estado_pago: 'Rechazado',
                        id_usuario_validador: idUsuario,
                    },
                });

                const notaMotivo = `[Comprobante rechazado: ${motivo}]`.slice(0, 200);
                const obsBase = pago.pedido?.observaciones ? `${pago.pedido.observaciones} | ` : '';
                const obsNueva = obsBase.length + notaMotivo.length <= 200
                    ? `${obsBase}${notaMotivo}`
                    : `${obsBase.slice(0, Math.max(0, 200 - notaMotivo.length - 4))}${obsBase ? '… | ' : ''}${notaMotivo}`.slice(0, 200);
                await tx.pedido.update({
                    where: { id_pedido: pago.id_pedido },
                    data: { observaciones: obsNueva, fecha_actualizacion: new Date() },
                });

                return { pago: actualizado };
            },
            { maxWait: 10000, timeout: 25000 }
        );
    }

    /**
     * Historial de movimientos reales del turno abierto (o último turno cerrado si no hay abierto).
     */
    async obtenerMovimientos() {
        let turno = await this.db.caja_turno.findFirst({
            where: { estado_caja: 'Abierta' },
        });
        if (!turno) {
            turno = await this.db.caja_turno.findFirst({
                orderBy: [{ fecha_apertura: 'desc' }, { id_caja_turno: 'desc' }],
            });
        }
        if (!turno) return { movimientos: [] };

        const [gastos, pagos, liquidaciones] = await Promise.all([
            this.db.gasto_operativo.findMany({
                where: { id_caja_turno: turno.id_caja_turno },
                orderBy: { fecha_registro: 'desc' },
            }),
            this.db.pago.findMany({
                where: { id_caja_turno: turno.id_caja_turno, estado_pago: 'Validado', metodo_pago: { not: 'Efectivo' } },
                include: {
                    pedido: { select: { codigo_pedido: true } },
                    usuario: { select: { nombre_completo: true } },
                },
                orderBy: { fecha_pago: 'desc' },
            }),
            this.db.liquidacion_ruta.findMany({
                where: { id_caja_turno: turno.id_caja_turno },
                include: {
                    hoja_ruta: {
                        include: {
                            usuario: { select: { nombre_completo: true } },
                            vehiculo: { select: { placa_rodaje: true } },
                        },
                    },
                },
                orderBy: { fecha_liquidacion: 'desc' },
                take: 100,
            }),
        ]);

        const movimientos = [
            ...pagos.map((p) => ({
                id: `pago-${p.id_pago}`,
                tipo: 'digital',
                titulo: `Cobro Digital · ${p.pedido?.codigo_pedido || `Pedido #${p.id_pedido}`}`,
                subtitulo: `${p.metodo_pago} · OP #${p.codigo_operacion || 'S/N'} · Validado por ${p.usuario?.nombre_completo || 'Cajero'}`,
                fecha: fmtFecha(p.fecha_pago),
                ordenTimestamp: new Date(p.fecha_pago).getTime(),
                monto: Number(p.monto_pagado),
                esIngreso: true,
            })),
            ...liquidaciones.map((l) => ({
                id: `ruta-${l.id_liquidacion}`,
                tipo: 'efectivo',
                titulo: `Liquidación Chofer · ${l.hoja_ruta?.usuario?.nombre_completo || 'Chofer'}`,
                subtitulo: `${l.hoja_ruta?.vehiculo?.placa_rodaje || ''} · Ruta ${l.hoja_ruta?.codigo_ruta || l.id_hoja_ruta} (${l.estado_liquidacion})`,
                fecha: fmtFecha(l.fecha_liquidacion),
                ordenTimestamp: new Date(l.fecha_liquidacion).getTime(),
                monto: Number(l.total_efectivo_rendido),
                esIngreso: true,
            })),
            ...gastos.map((g) => {
                const { descripcion, comprobante } = descomponerDescripcion(g.descripcion_motivo);
                return {
                    id: `gasto-${g.id_gasto}`,
                    tipo: 'egreso',
                    anulado: Boolean(g.anulado),
                    titulo: `${g.anulado ? '[ANULADO] ' : ''}Egreso · ${descripcion}`,
                    subtitulo: comprobante ? `Comprobante: ${comprobante}` : 'Vale Interno',
                    fecha: fmtFecha(g.fecha_registro),
                    ordenTimestamp: new Date(g.fecha_registro).getTime(),
                    monto: Number(g.monto_gasto),
                    esIngreso: false,
                };
            }),
        ]
            .sort((a, b) => b.ordenTimestamp - a.ordenTimestamp)
            .map(({ ordenTimestamp, ...resto }) => resto);

        return { movimientos };
    }
}

export const cajaService = new CajaService();
export default cajaService;
