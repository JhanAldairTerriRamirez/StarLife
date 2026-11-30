import prisma from '../../config/prisma.js';
import { resolverUrlComprobante } from '../pedidos/comprobantes.storage.js';

const TZ_PERU = 'America/Lima';

const HOJA_RUTA_INCLUDE = {
    vehiculo: true,
    usuario: {
        select: {
            id_usuario: true,
            nombre_completo: true,
            telefono: true,
            email: true,
        },
    },
    parada_ruta: {
        orderBy: { numero_orden_visita: 'asc' },
        include: {
            registro_merma: {
                orderBy: { fecha_registro: 'asc' },
            },
            pedido: {
                include: {
                    cliente: {
                        include: {
                            usuario: {
                                select: {
                                    telefono: true,
                                    email: true,
                                },
                            },
                        },
                    },
                    direccion_entrega: true,
                    detalle_pedido: {
                        include: { producto: true },
                    },
                    pago: {
                        orderBy: { id_pago: 'asc' },
                    },
                    intercambio_envases: true,
                },
            },
        },
    },
};

function crearError(message, statusCode = 400) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

/**
 * Obtiene la fecha calendario actual en Perú (YYYY-MM-DD) sin desfase UTC.
 */
export function fechaHoyPeruISO(ahora = new Date()) {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: TZ_PERU,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(ahora);
    const get = (type) => parts.find((p) => p.type === type)?.value;
    return `${get('year')}-${get('month')}-${get('day')}`;
}

/**
 * Construye un Date en UTC con la hora local de Perú para columnas TIME(6).
 */
export function horaLimaParaTime(ahora = new Date()) {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: TZ_PERU,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
    }).formatToParts(ahora);
    const num = (type) => Number(parts.find((p) => p.type === type)?.value || 0);
    return new Date(Date.UTC(1970, 0, 1, num('hour'), num('minute'), num('second')));
}

/**
 * Formatea una columna DATE de PostgreSQL a 'YYYY-MM-DD'.
 */
export function formatearFechaISO(valor) {
    if (!valor) return null;
    if (valor instanceof Date) {
        return Number.isNaN(valor.getTime()) ? null : valor.toISOString().slice(0, 10);
    }
    const str = String(valor).trim();
    return str.length >= 10 ? str.slice(0, 10) : null;
}

/**
 * Convierte una cadena 'HH:mm' a Date UTC compatible con columnas TIME(6).
 */
export function parsearHoraTime(horaTexto) {
    if (!horaTexto || typeof horaTexto !== 'string') return null;
    const match = horaTexto.trim().match(/^([01]\d|2[0-3]):([0-5]\d)$/);
    if (!match) return null;
    return new Date(Date.UTC(1970, 0, 1, Number(match[1]), Number(match[2]), 0));
}

/**
 * Formatea una columna TIME(6) de PostgreSQL a 'HH:mm'.
 */
export function formatearHoraTime(valor) {
    if (!valor) return null;
    const d = valor instanceof Date ? valor : new Date(valor);
    if (Number.isNaN(d.getTime())) return null;
    const hh = String(d.getUTCHours()).padStart(2, '0');
    const mm = String(d.getUTCMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
}

/**
 * Extrae las cantidades de recargas retornables (BID-20L-PUR) y envases nuevos (ENV-20L-VACIO).
 */
export function extraerResumenProductos(detallePedido = [], intercambioPrevio = null) {
    let llenosRecargas = 0;
    let envasesNuevosComprados = 0;

    for (const det of detallePedido) {
        const codigo = det.producto?.codigo_producto || '';
        const cantidad = Number(det.cantidad || 0);
        if (codigo.includes('PUR') || det.producto?.es_retornable) {
            llenosRecargas += cantidad;
        } else if (codigo.includes('VACIO') || det.producto?.es_retornable === false) {
            envasesNuevosComprados += cantidad;
        }
    }

    if (llenosRecargas === 0 && envasesNuevosComprados === 0 && intercambioPrevio) {
        llenosRecargas = Number(intercambioPrevio.bidones_entregados_llenos || 0);
        envasesNuevosComprados = Number(intercambioPrevio.bidones_nuevos_comprados || 0);
    } else {
        const bonificacionRecargas = Number(intercambioPrevio?.bonificacion_recargas_entregadas || 0);
        if (llenosRecargas > 0 && bonificacionRecargas > 0) {
            llenosRecargas += bonificacionRecargas;
        }
    }

    return { llenosRecargas, envasesNuevosComprados };
}

/**
 * Regla canónica StarLife: diferencia_canje = llenos - (vacios_recibidos + nuevos_comprados).
 */
export function calcularDiferenciaCanje({ llenosEntregados, vaciosRecibidos, nuevosComprados }) {
    return Number(llenosEntregados || 0) - (Number(vaciosRecibidos || 0) + Number(nuevosComprados || 0));
}

function redondearDosDecimales(valor) {
    return Math.round((Number(valor || 0) + Number.EPSILON) * 100) / 100;
}

function esMetodoEfectivo(metodoPago = '') {
    return metodoPago.trim().toLowerCase() === 'efectivo';
}

function formatearParada(parada) {
    const pedido = parada.pedido || {};
    const cliente = pedido.cliente || {};
    const direccion = pedido.direccion_entrega || {};
    const pagoPrincipal = Array.isArray(pedido.pago) && pedido.pago.length > 0 ? pedido.pago[0] : null;
    const { llenosRecargas, envasesNuevosComprados } = extraerResumenProductos(
        pedido.detalle_pedido || [],
        pedido.intercambio_envases
    );

    const items = (pedido.detalle_pedido || []).map((det) => ({
        idDetalle: det.id_detalle,
        codigoProducto: det.producto?.codigo_producto || 'ITEM',
        nombreProducto: det.producto?.nombre_producto || 'Producto StarLife',
        esRetornable: det.producto?.es_retornable ?? true,
        cantidad: Number(det.cantidad || 0),
        precioUnitario: Number(det.precio_unitario || 0),
        subtotal: Number(det.subtotal ?? Number(det.cantidad || 0) * Number(det.precio_unitario || 0)),
    }));

    return {
        idParada: parada.id_parada,
        idHojaRuta: parada.id_hoja_ruta,
        numeroOrdenVisita: parada.numero_orden_visita,
        horaEstimadaLlegada: formatearHoraTime(parada.hora_estimada_llegada),
        horaVisitaReal: formatearHoraTime(parada.hora_visita_real),
        estadoVisita: parada.estado_visita,
        cobranzaRealizada: Number(parada.cobranza_realizada || 0),
        pedido: {
            idPedido: pedido.id_pedido,
            codigoPedido: pedido.codigo_pedido,
            montoTotal: Number(pedido.monto_total || 0),
            estadoPedido: pedido.estado_pedido,
            fechaProgramada: formatearFechaISO(pedido.fecha_programada),
            turnoEntrega: pedido.turno_entrega || '',
            observaciones: pedido.observaciones || '',
            llenosRecargas,
            envasesNuevosComprados,
            items,
        },
        cliente: {
            idCliente: cliente.id_cliente,
            razonSocial: cliente.razon_social || 'Cliente B2B',
            tipoDocumento: cliente.tipo_documento || 'RUC',
            numeroDocumento: cliente.numero_documento || '',
            contactoEncargado: cliente.contacto_encargado || '',
            saldoEnvasesCustodia: Number(cliente.saldo_envases_custodia || 0),
            telefono: cliente.usuario?.telefono || '',
        },
        direccion: {
            idDireccion: direccion.id_direccion,
            direccionTexto: direccion.direccion_texto || '',
            referencia: direccion.referencia || '',
            distrito: direccion.distrito || 'Chimbote',
            coordenadasGps: direccion.coordenadas_gps || null,
        },
        pago: {
            idPago: pagoPrincipal?.id_pago || null,
            metodoPago: pagoPrincipal?.metodo_pago || 'Efectivo',
            estadoPago: pagoPrincipal?.estado_pago || 'Pendiente',
            codigoOperacion: pagoPrincipal?.codigo_operacion || null,
            voucherUrl: pagoPrincipal?.voucher_url || null,
            montoPagado: Number(pagoPrincipal?.monto_pagado ?? pedido.monto_total ?? 0),
        },
        intercambioEnvases: pedido.intercambio_envases
            ? {
                  bidonesEntregadosLlenos: pedido.intercambio_envases.bidones_entregados_llenos,
                  bidonesRecibidosVacios: pedido.intercambio_envases.bidones_recibidos_vacios,
                  bidonesNuevosComprados: pedido.intercambio_envases.bidones_nuevos_comprados,
                  diferenciaCanje: pedido.intercambio_envases.diferencia_canje,
              }
            : null,
        mermas: (parada.registro_merma || [])
            .filter((m) => m.estado_merma !== 'Anulada')
            .map((m) => ({
                idMerma: m.id_merma,
                origenMerma: m.origen_merma,
                stockOrigen: m.stock_origen || null,
                tipoContenido: m.tipo_contenido || null,
                estadoMerma: m.estado_merma || 'Activa',
                cantidadDeteriorada: m.cantidad_deteriorada,
                tipoFallaRotura: m.tipo_falla_rotura,
                motivoBaja: m.motivo_baja,
                fechaRegistro: m.fecha_registro,
            })),
    };
}

export function construirResumenRuta(bidonesCargadosSalida, paradasFormateadas = []) {
    let paradasPendientes = 0;
    let paradasEntregadas = 0;
    let paradasIncidencia = 0;
    let llenosEntregados = 0;
    let vaciosRecogidos = 0;
    let nuevosEntregados = 0;
    let mermasTotal = 0;
    let efectivoRecaudado = 0;
    let ventasDigitales = 0;
    let ventasCredito = 0;

    for (const p of paradasFormateadas) {
        if (p.estadoVisita === 'Pendiente') {
            paradasPendientes += 1;
        } else if (p.estadoVisita === 'Visitado y Entregado') {
            paradasEntregadas += 1;
            const llenos = p.pedido?.llenosRecargas || 0;
            const nuevos = p.pedido?.envasesNuevosComprados || 0;
            const vacios = p.intercambioEnvases?.bidonesRecibidosVacios ?? 0;

            llenosEntregados += llenos;
            nuevosEntregados += nuevos;
            vaciosRecogidos += vacios;
            efectivoRecaudado += Number(p.cobranzaRealizada || 0);

            const metodo = (p.pago?.metodoPago || '').trim().toLowerCase();
            if (metodo === 'crédito' || metodo === 'credito') {
                ventasCredito += Number(p.pedido?.montoTotal || 0);
            } else if (!esMetodoEfectivo(metodo)) {
                ventasDigitales += Number(p.pedido?.montoTotal || 0);
            }
        } else {
            paradasIncidencia += 1;
        }

        for (const m of p.mermas || []) {
            mermasTotal += Number(m.cantidadDeteriorada || 0);
        }
    }

    const salida = Number(bidonesCargadosSalida || 0);
    return {
        totalParadas: paradasFormateadas.length,
        paradasPendientes,
        paradasEntregadas,
        paradasIncidencia,
        bidonesCargadosSalida: salida,
        llenosEntregados,
        llenosSobrantes: Math.max(0, salida - llenosEntregados),
        vaciosRecogidos,
        nuevosEntregados,
        mermasTotal,
        efectivoRecaudado: redondearDosDecimales(efectivoRecaudado),
        ventasDigitales: redondearDosDecimales(ventasDigitales),
        ventasCredito: redondearDosDecimales(ventasCredito),
    };
}

function formatearPedidoDisponibleDespacho(ped) {
    const cliente = ped.cliente || {};
    const direccion = ped.direccion_entrega || {};
    const pagoPrincipal = Array.isArray(ped.pago) && ped.pago.length > 0 ? ped.pago[0] : null;
    const { llenosRecargas, envasesNuevosComprados } = extraerResumenProductos(
        ped.detalle_pedido || [],
        ped.intercambio_envases
    );

    return {
        idPedido: ped.id_pedido,
        codigoPedido: ped.codigo_pedido,
        estadoPedido: ped.estado_pedido,
        montoTotal: Number(ped.monto_total || 0),
        fechaProgramada: formatearFechaISO(ped.fecha_programada),
        turnoEntrega: ped.turno_entrega || '',
        observaciones: ped.observaciones || '',
        llenosRecargas,
        envasesNuevosComprados,
        cliente: {
            idCliente: cliente.id_cliente,
            razonSocial: cliente.razon_social || 'Cliente B2B',
            saldoEnvasesCustodia: Number(cliente.saldo_envases_custodia || 0),
        },
        direccion: {
            idDireccion: direccion.id_direccion,
            direccionTexto: direccion.direccion_texto || '',
            distrito: direccion.distrito || 'Chimbote',
        },
        pago: {
            idPago: pagoPrincipal?.id_pago || null,
            metodoPago: pagoPrincipal?.metodo_pago || 'Efectivo',
            estadoPago: pagoPrincipal?.estado_pago || 'Pendiente',
            codigoOperacion: pagoPrincipal?.codigo_operacion || null,
            voucherUrl: pagoPrincipal?.voucher_url || null,
        },
    };
}

export function formatearHojaRuta(ruta) {
    if (!ruta) return null;
    const paradas = (ruta.parada_ruta || []).map(formatearParada);
    const distritosUnicos = [...new Set(paradas.map((p) => p.direccion?.distrito).filter(Boolean))];
    const resumen = construirResumenRuta(ruta.bidones_cargados_salida, paradas);

    return {
        idHojaRuta: ruta.id_hoja_ruta,
        codigoRuta: ruta.codigo_ruta,
        fechaDespacho: formatearFechaISO(ruta.fecha_despacho),
        turnoDespacho: ruta.turno_despacho,
        estadoRuta: ruta.estado_ruta,
        bidonesCargadosSalida: ruta.bidones_cargados_salida,
        bidonesRetornadosVacios: ruta.bidones_retornados_vacios,
        totalEfectivoRendido: Number(ruta.total_efectivo_rendido || 0),
        zonaDistritos: distritosUnicos.length > 0 ? distritosUnicos.join(' · ') : 'Chimbote',
        vehiculo: ruta.vehiculo
            ? {
                  idVehiculo: ruta.vehiculo.id_vehiculo,
                  placaRodaje: ruta.vehiculo.placa_rodaje,
                  marcaModelo: ruta.vehiculo.marca_modelo,
                  capacidadBidones: ruta.vehiculo.capacidad_bidones,
                  estadoOperativo: ruta.vehiculo.estado_operativo,
              }
            : null,
        chofer: ruta.usuario
            ? {
                  idUsuario: ruta.usuario.id_usuario,
                  nombreCompleto: ruta.usuario.nombre_completo,
                  telefono: ruta.usuario.telefono || '',
              }
            : null,
        paradas,
        resumen,
    };
}

/**
 * Resuelve rutas privadas `comprobantes-pago/...` a URLs firmadas en rutas y pedidos disponibles.
 */
async function resolverComprobantesLogistica(rutas = [], pedidosDisponibles = []) {
    await Promise.all([
        ...rutas.flatMap((ruta) =>
            (ruta?.paradas || []).map(async (parada) => {
                if (parada?.pago?.voucherUrl) {
                    parada.pago.voucherUrl = await resolverUrlComprobante(parada.pago.voucherUrl);
                }
            })
        ),
        ...pedidosDisponibles.map(async (ped) => {
            if (ped?.pago?.voucherUrl) {
                ped.pago.voucherUrl = await resolverUrlComprobante(ped.pago.voucherUrl);
            }
        }),
    ]);
}

const PRIORIDAD_ESTADO_RUTA = {
    'En Despacho': 0,
    Planificada: 1,
    Completada: 2,
    Liquidada: 3,
};

const MAX_REINTENTOS_CONCURRENCIA = 3;
const CODIGOS_CONCURRENCIA_TRANSITORIA = new Set(['P2034', '40001', '40P01']);

function esErrorConcurrenciaTransitoria(error, { reintentarCodigoUnico = false } = {}) {
    const codigo = String(error?.code || error?.meta?.code || '');
    if (CODIGOS_CONCURRENCIA_TRANSITORIA.has(codigo)) return true;
    return reintentarCodigoUnico && (codigo === 'P2002' || codigo === '23505');
}

async function ejecutarTransaccionConReintento(db, operacionTx, opciones = {}) {
    let intento = 0;
    while (true) {
        try {
            return await db.$transaction(operacionTx, {
                maxWait: 5000,
                timeout: 15000,
            });
        } catch (error) {
            intento += 1;
            if (intento >= MAX_REINTENTOS_CONCURRENCIA || !esErrorConcurrenciaTransitoria(error, opciones)) {
                throw error;
            }
        }
    }
}

async function generarCodigoRutaSiguiente(tx, fechaDespachoISO) {
    const fechaCompacta = fechaDespachoISO.replace(/-/g, '');
    const prefijo = `HR-${fechaCompacta}-`;
    const existentes = await tx.hoja_ruta.findMany({
        where: { codigo_ruta: { startsWith: prefijo } },
        select: { codigo_ruta: true },
    });

    let maxCorrelativo = 0;
    for (const item of existentes) {
        const sufijo = String(item.codigo_ruta || '').slice(prefijo.length);
        const numero = Number.parseInt(sufijo, 10);
        if (Number.isInteger(numero) && numero > maxCorrelativo) {
            maxCorrelativo = numero;
        }
    }

    return `${prefijo}${String(maxCorrelativo + 1).padStart(2, '0')}`;
}

async function bloquearHojaRutaYVehiculo(tx, idRuta) {
    const filasRuta = await tx.$queryRaw`
        SELECT "id_hoja_ruta", "id_vehiculo"
        FROM "hoja_ruta"
        WHERE "id_hoja_ruta" = CAST(${idRuta} AS INTEGER)
        FOR UPDATE
    `;
    const refRuta = filasRuta?.[0];
    if (!refRuta) {
        throw crearError('Hoja de ruta no encontrada', 404);
    }

    await tx.$queryRaw`
        SELECT "id_vehiculo"
        FROM "vehiculo"
        WHERE "id_vehiculo" = CAST(${refRuta.id_vehiculo} AS INTEGER)
        FOR UPDATE
    `;

    return refRuta;
}

async function bloquearCadenaParadaCliente(tx, paradaId) {
    const refParada = await tx.parada_ruta.findUnique({
        where: { id_parada: paradaId },
        select: {
            id_parada: true,
            id_hoja_ruta: true,
            pedido: {
                select: {
                    id_cliente: true,
                },
            },
        },
    });
    if (!refParada) {
        throw crearError('Parada de ruta no encontrada', 404);
    }

    await tx.$queryRaw`
        SELECT "id_hoja_ruta"
        FROM "hoja_ruta"
        WHERE "id_hoja_ruta" = CAST(${refParada.id_hoja_ruta} AS INTEGER)
        FOR UPDATE
    `;
    await tx.$queryRaw`
        SELECT "id_parada"
        FROM "parada_ruta"
        WHERE "id_parada" = CAST(${paradaId} AS INTEGER)
        FOR UPDATE
    `;
    if (refParada.pedido?.id_cliente) {
        await tx.$queryRaw`
            SELECT "id_cliente"
            FROM "cliente"
            WHERE "id_cliente" = CAST(${refParada.pedido.id_cliente} AS INTEGER)
            FOR UPDATE
        `;
    }

    return refParada;
}

async function bloquearInventarioBidon(tx, mensajeSinRegistro = 'No existe registro maestro inicial en inventario_bidon') {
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
    const llenos = Number(balance.stock_llenos_planta || 0);
    const vacios = Number(balance.stock_vacios_planta || 0);
    const enRuta = Number(balance.stock_en_ruta || 0);
    const custodia = Number(balance.stock_clientes_custodia || 0);
    const mermas = Number(balance.stock_mermas_bajas || 0);
    const totalParque = Number(balance.total_parque_empresa || 0);
    const suma = llenos + vacios + enRuta + custodia + mermas;
    if (suma !== totalParque) {
        throw crearError(
            `El balance de inventario (${suma}) no coincide con total_parque_empresa (${totalParque})`,
            409
        );
    }
    return { balance, stocks: { llenos, vacios, enRuta, custodia, mermas, totalParque } };
}

function validarPermisoChofer(ruta, idUsuario, rolUsuario) {
    if (rolUsuario !== 'ADMINISTRADOR' && ruta.id_usuario_chofer !== idUsuario) {
        throw crearError('No tiene permisos para operar una hoja de ruta asignada a otro chofer', 403);
    }
}

export class LogisticaService {
    constructor(db = prisma) {
        this.db = db;
    }

    /**
     * Contexto completo de Despacho en Planta: flota, choferes activos, pedidos elegibles y rutas recientes.
     */
    async obtenerContextoDespacho() {
        const [vehiculos, choferes, pedidosDisponibles, rutas] = await Promise.all([
            this.db.vehiculo.findMany({
                orderBy: { id_vehiculo: 'asc' },
            }),
            this.db.usuario.findMany({
                where: {
                    estado_activo: true,
                    rol: { nombre_rol: 'CHOFER' },
                },
                select: {
                    id_usuario: true,
                    nombre_completo: true,
                    telefono: true,
                    email: true,
                },
                orderBy: { nombre_completo: 'asc' },
            }),
            this.db.pedido.findMany({
                where: {
                    estado_pedido: { in: ['Pendiente', 'Aprobado'] },
                    pago: {
                        none: { estado_pago: 'Rechazado' },
                    },
                    parada_ruta: {
                        none: {
                            hoja_ruta: {
                                estado_ruta: { in: ['Planificada', 'En Despacho'] },
                            },
                        },
                    },
                },
                include: {
                    cliente: true,
                    direccion_entrega: true,
                    detalle_pedido: { include: { producto: true } },
                    pago: { orderBy: { id_pago: 'asc' } },
                    intercambio_envases: true,
                },
                orderBy: [{ fecha_programada: 'asc' }, { id_pedido: 'asc' }],
            }),
            this.db.hoja_ruta.findMany({
                include: HOJA_RUTA_INCLUDE,
                orderBy: [{ fecha_despacho: 'desc' }, { id_hoja_ruta: 'desc' }],
                take: 50,
            }),
        ]);

        const rutasFormateadas = rutas.map(formatearHojaRuta);
        rutasFormateadas.sort((a, b) => {
            const pA = PRIORIDAD_ESTADO_RUTA[a.estadoRuta] ?? 9;
            const pB = PRIORIDAD_ESTADO_RUTA[b.estadoRuta] ?? 9;
            if (pA !== pB) return pA - pB;
            return b.idHojaRuta - a.idHojaRuta;
        });

        const pedidosDisponiblesFormateados = pedidosDisponibles.map(formatearPedidoDisponibleDespacho);
        await resolverComprobantesLogistica(rutasFormateadas, pedidosDisponiblesFormateados);

        return {
            fechaHoyPeru: fechaHoyPeruISO(),
            vehiculos: vehiculos.map((v) => ({
                idVehiculo: v.id_vehiculo,
                placaRodaje: v.placa_rodaje,
                marcaModelo: v.marca_modelo,
                capacidadBidones: Number(v.capacidad_bidones || 0),
                estadoOperativo: v.estado_operativo,
            })),
            choferes: choferes.map((c) => ({
                idUsuario: c.id_usuario,
                nombreCompleto: c.nombre_completo,
                telefono: c.telefono || '',
                email: c.email || '',
            })),
            pedidosDisponibles: pedidosDisponiblesFormateados,
            rutas: rutasFormateadas,
        };
    }

    /**
     * Crea una hoja de ruta en estado 'Planificada' y sus paradas ordenadas dentro de transacción atómica.
     */
    async crearHojaRutaDespacho({ payload }) {
        const idVehiculo = Number(payload.idVehiculo);
        const idUsuarioChofer = Number(payload.idUsuarioChofer);
        const fechaDespachoDate = new Date(`${payload.fechaDespacho}T00:00:00.000Z`);
        if (
            Number.isNaN(fechaDespachoDate.getTime()) ||
            fechaDespachoDate.toISOString().slice(0, 10) !== payload.fechaDespacho
        ) {
            throw crearError('La fecha de despacho ingresada no es válida', 400);
        }

        const idsPedidosOrdenados = [...new Set(payload.paradas.map((p) => Number(p.idPedido)))].sort(
            (a, b) => a - b
        );

        return ejecutarTransaccionConReintento(
            this.db,
            async (tx) => {
                // Orden determinista global: vehiculo -> pedidos (evita deadlocks con iniciarRuta/completarRuta)
                await tx.$queryRaw`
                    SELECT "id_vehiculo"
                    FROM "vehiculo"
                    WHERE "id_vehiculo" = CAST(${idVehiculo} AS INTEGER)
                    FOR UPDATE
                `;
                const vehiculo = await tx.vehiculo.findUnique({
                    where: { id_vehiculo: idVehiculo },
                });
                if (!vehiculo) {
                    throw crearError('El vehículo seleccionado no existe', 404);
                }
                if (
                    vehiculo.estado_operativo === 'En Mantenimiento' ||
                    vehiculo.estado_operativo === 'Fuera de Servicio'
                ) {
                    throw crearError(
                        `El vehículo ${vehiculo.placa_rodaje} se encuentra "${vehiculo.estado_operativo}" y no puede despacharse`,
                        409
                    );
                }
                if (payload.bidonesCargadosSalida > Number(vehiculo.capacidad_bidones || 0)) {
                    throw crearError(
                        `La carga de salida (${payload.bidonesCargadosSalida} bid.) supera la capacidad del vehículo ${vehiculo.placa_rodaje} (${vehiculo.capacidad_bidones} bid.)`,
                        400
                    );
                }

                const chofer = await tx.usuario.findUnique({
                    where: { id_usuario: idUsuarioChofer },
                    include: { rol: true },
                });
                if (!chofer) {
                    throw crearError('El chofer seleccionado no existe', 404);
                }
                if (!chofer.estado_activo) {
                    throw crearError(`El chofer ${chofer.nombre_completo} se encuentra inactivo`, 409);
                }
                if (chofer.rol?.nombre_rol !== 'CHOFER') {
                    throw crearError('El usuario seleccionado no tiene rol CHOFER', 400);
                }

                for (const idPedido of idsPedidosOrdenados) {
                    await tx.$queryRaw`
                        SELECT "id_pedido"
                        FROM "pedido"
                        WHERE "id_pedido" = CAST(${idPedido} AS INTEGER)
                        FOR UPDATE
                    `;
                }

                const pedidos = await tx.pedido.findMany({
                    where: { id_pedido: { in: idsPedidosOrdenados } },
                    include: {
                        detalle_pedido: { include: { producto: true } },
                        intercambio_envases: true,
                        pago: true,
                        parada_ruta: {
                            include: {
                                hoja_ruta: {
                                    select: { id_hoja_ruta: true, codigo_ruta: true, estado_ruta: true },
                                },
                            },
                        },
                    },
                });

                const pedidosPorId = new Map(pedidos.map((p) => [p.id_pedido, p]));
                let totalLlenosRequeridos = 0;

                for (const paradaInput of payload.paradas) {
                    const ped = pedidosPorId.get(Number(paradaInput.idPedido));
                    if (!ped) {
                        throw crearError(`El pedido #${paradaInput.idPedido} no existe`, 404);
                    }
                    if (!['Pendiente', 'Aprobado'].includes(ped.estado_pedido)) {
                        throw crearError(
                            `El pedido ${ped.codigo_pedido} está en estado "${ped.estado_pedido}" y no puede programarse a ruta`,
                            409
                        );
                    }
                    if ((ped.pago || []).some((pg) => pg.estado_pago === 'Rechazado')) {
                        throw crearError(
                            `El pedido ${ped.codigo_pedido} tiene un pago rechazado en Caja y no puede despacharse`,
                            409
                        );
                    }
                    const paradaActiva = (ped.parada_ruta || []).find(
                        (pr) => pr.hoja_ruta?.estado_ruta === 'Planificada' || pr.hoja_ruta?.estado_ruta === 'En Despacho'
                    );
                    if (paradaActiva) {
                        throw crearError(
                            `El pedido ${ped.codigo_pedido} ya pertenece a la hoja de ruta activa ${paradaActiva.hoja_ruta?.codigo_ruta}`,
                            409
                        );
                    }

                    const { llenosRecargas } = extraerResumenProductos(
                        ped.detalle_pedido || [],
                        ped.intercambio_envases
                    );
                    totalLlenosRequeridos += llenosRecargas;
                }

                if (payload.bidonesCargadosSalida < totalLlenosRequeridos) {
                    throw crearError(
                        `La carga declarada (${payload.bidonesCargadosSalida} bid.) es menor al total de recargas requeridas por los pedidos (${totalLlenosRequeridos} bid.)`,
                        400
                    );
                }

                const codigoRuta = await generarCodigoRutaSiguiente(tx, payload.fechaDespacho);
                const nuevaRuta = await tx.hoja_ruta.create({
                    data: {
                        codigo_ruta: codigoRuta,
                        id_vehiculo: idVehiculo,
                        id_usuario_chofer: idUsuarioChofer,
                        fecha_despacho: fechaDespachoDate,
                        turno_despacho: payload.turnoDespacho,
                        estado_ruta: 'Planificada',
                        bidones_cargados_salida: payload.bidonesCargadosSalida,
                        bidones_retornados_vacios: 0,
                        total_efectivo_rendido: 0,
                    },
                });

                for (let idx = 0; idx < payload.paradas.length; idx += 1) {
                    const paradaInput = payload.paradas[idx];
                    await tx.parada_ruta.create({
                        data: {
                            id_hoja_ruta: nuevaRuta.id_hoja_ruta,
                            id_pedido: Number(paradaInput.idPedido),
                            numero_orden_visita: idx + 1,
                            hora_estimada_llegada: parsearHoraTime(paradaInput.horaEstimadaLlegada),
                            estado_visita: 'Pendiente',
                            cobranza_realizada: 0,
                        },
                    });
                }

                const rutaCreada = await tx.hoja_ruta.findUnique({
                    where: { id_hoja_ruta: nuevaRuta.id_hoja_ruta },
                    include: HOJA_RUTA_INCLUDE,
                });

                return formatearHojaRuta(rutaCreada);
            },
            { reintentarCodigoUnico: true }
        );
    }

    /**
     * Lista las hojas de ruta asignadas al chofer autenticado (activas o del día).
     */
    async obtenerMisRutas({ idUsuario, rolUsuario, fecha, choferId }) {
        const targetChoferId = rolUsuario === 'ADMINISTRADOR' && choferId ? Number(choferId) : idUsuario;

        let where = { id_usuario_chofer: targetChoferId };
        if (fecha) {
            where = {
                ...where,
                fecha_despacho: new Date(`${fecha}T00:00:00.000Z`),
            };
        } else {
            const hoy = new Date(`${fechaHoyPeruISO()}T00:00:00.000Z`);
            where = {
                ...where,
                OR: [
                    { fecha_despacho: hoy },
                    { estado_ruta: { in: ['Planificada', 'En Despacho', 'Completada'] } },
                ],
            };
        }

        // Si un administrador inspecciona sin choferId explícito y no tiene rutas propias,
        // devolvemos las rutas operativas activas del día para inspección supervisada.
        let rutas = await this.db.hoja_ruta.findMany({
            where,
            include: HOJA_RUTA_INCLUDE,
            orderBy: [{ fecha_despacho: 'desc' }, { id_hoja_ruta: 'desc' }],
        });

        if (rutas.length === 0 && rolUsuario === 'ADMINISTRADOR' && !choferId) {
            const filtroAdmin = fecha
                ? { fecha_despacho: new Date(`${fecha}T00:00:00.000Z`) }
                : { estado_ruta: { in: ['Planificada', 'En Despacho', 'Completada'] } };
            rutas = await this.db.hoja_ruta.findMany({
                where: filtroAdmin,
                include: HOJA_RUTA_INCLUDE,
                orderBy: [{ fecha_despacho: 'desc' }, { id_hoja_ruta: 'desc' }],
                take: 10,
            });
        }

        rutas.sort((a, b) => {
            const pA = PRIORIDAD_ESTADO_RUTA[a.estado_ruta] ?? 9;
            const pB = PRIORIDAD_ESTADO_RUTA[b.estado_ruta] ?? 9;
            if (pA !== pB) return pA - pB;
            return b.id_hoja_ruta - a.id_hoja_ruta;
        });

        const rutasFormateadas = rutas.map(formatearHojaRuta);
        await resolverComprobantesLogistica(rutasFormateadas);

        return {
            rutas: rutasFormateadas,
            rutaActivaId: rutasFormateadas[0]?.idHojaRuta || null,
        };
    }

    /**
     * Marca la salida de planta del vehículo: Planificada -> En Despacho.
     */
    async iniciarRuta({ idHojaRuta, idUsuario, rolUsuario }) {
        const idRuta = Number(idHojaRuta);
        if (!Number.isInteger(idRuta) || idRuta <= 0) {
            throw crearError('ID de hoja de ruta inválido', 400);
        }

        return ejecutarTransaccionConReintento(this.db, async (tx) => {
            // Bloqueo pesimista determinista: hoja_ruta -> vehiculo (evita carreras con completarRuta y doble inicio)
            await bloquearHojaRutaYVehiculo(tx, idRuta);

            const ruta = await tx.hoja_ruta.findUnique({
                where: { id_hoja_ruta: idRuta },
                include: { parada_ruta: true },
            });

            if (!ruta) {
                throw crearError('Hoja de ruta no encontrada', 404);
            }
            validarPermisoChofer(ruta, idUsuario, rolUsuario);

            if (ruta.estado_ruta === 'En Despacho') {
                const actual = await tx.hoja_ruta.findUnique({
                    where: { id_hoja_ruta: idRuta },
                    include: HOJA_RUTA_INCLUDE,
                });
                return formatearHojaRuta(actual);
            }

            if (ruta.estado_ruta !== 'Planificada') {
                throw crearError(
                    `La ruta ${ruta.codigo_ruta} no puede iniciarse porque se encuentra en estado "${ruta.estado_ruta}"`,
                    409
                );
            }

            const cargaSalida = Number(ruta.bidones_cargados_salida || 0);
            const { balance, stocks } = await bloquearInventarioBidon(
                tx,
                'No existe registro maestro inicial en inventario_bidon para despachar la ruta'
            );
            if (stocks.llenos < cargaSalida) {
                throw crearError(
                    `Stock insuficiente de llenos en planta: hay ${stocks.llenos} disponible(s) y la ruta requiere ${cargaSalida} bidón(es)`,
                    409
                );
            }

            const ahora = new Date();

            if (cargaSalida > 0) {
                await tx.inventario_bidon.update({
                    where: { id_inventario: balance.id_inventario },
                    data: {
                        stock_llenos_planta: stocks.llenos - cargaSalida,
                        stock_en_ruta: stocks.enRuta + cargaSalida,
                        fecha_balance: ahora,
                    },
                });

                await tx.movimiento_inventario.create({
                    data: {
                        id_inventario: balance.id_inventario,
                        tipo_movimiento: 'Salida a Ruta de Despacho',
                        cantidad_bidones: cargaSalida,
                        origen_ubicacion: 'Almacén Llenos Planta',
                        destino_ubicacion: 'Unidades en Reparto',
                        id_usuario: idUsuario,
                        id_hoja_ruta: idRuta,
                        request_id: `salida-ruta-${idRuta}`,
                    },
                });
            }

            await tx.hoja_ruta.update({
                where: { id_hoja_ruta: idRuta },
                data: { estado_ruta: 'En Despacho' },
            });

            await tx.vehiculo.update({
                where: { id_vehiculo: ruta.id_vehiculo },
                data: { estado_operativo: 'En Ruta' },
            });

            const idsPedidos = ruta.parada_ruta.map((p) => p.id_pedido);
            if (idsPedidos.length > 0) {
                await tx.pedido.updateMany({
                    where: {
                        id_pedido: { in: idsPedidos },
                        estado_pedido: { in: ['Pendiente', 'Aprobado'] },
                    },
                    data: {
                        estado_pedido: 'En Ruta',
                        fecha_actualizacion: ahora,
                    },
                });
            }

            const actualizada = await tx.hoja_ruta.findUnique({
                where: { id_hoja_ruta: idRuta },
                include: HOJA_RUTA_INCLUDE,
            });

            return formatearHojaRuta(actualizada);
        });
    }

    /**
     * Registra o actualiza el resultado de una parada en ruta de forma atómica.
     */
    async registrarResultadoParada({ idParada, idUsuario, rolUsuario, payload }) {
        const paradaId = Number(idParada);
        if (!Number.isInteger(paradaId) || paradaId <= 0) {
            throw crearError('ID de parada inválido', 400);
        }

        return ejecutarTransaccionConReintento(this.db, async (tx) => {
            // Bloqueo pesimista determinista: hoja_ruta -> parada_ruta -> cliente
            // Serializa paradas paralelas de la misma ruta, doble envío y paradas del mismo cliente en rutas distintas.
            await bloquearCadenaParadaCliente(tx, paradaId);

            const parada = await tx.parada_ruta.findUnique({
                where: { id_parada: paradaId },
                include: {
                    hoja_ruta: true,
                    registro_merma: {
                        orderBy: { fecha_registro: 'asc' },
                    },
                    pedido: {
                        include: {
                            cliente: true,
                            detalle_pedido: { include: { producto: true } },
                            pago: { orderBy: { id_pago: 'asc' } },
                            intercambio_envases: true,
                        },
                    },
                },
            });

            if (!parada) {
                throw crearError('Parada de ruta no encontrada', 404);
            }

            validarPermisoChofer(parada.hoja_ruta, idUsuario, rolUsuario);

            if (parada.hoja_ruta.estado_ruta !== 'En Despacho') {
                throw crearError(
                    `Solo se pueden registrar paradas cuando la ruta está "En Despacho" (estado actual: "${parada.hoja_ruta.estado_ruta}")`,
                    409
                );
            }

            const mermasActivasPrevias = (Array.isArray(parada.registro_merma) ? parada.registro_merma : []).filter(
                (m) => m.estado_merma !== 'Anulada'
            );
            const cantidadMermasExistentes = mermasActivasPrevias.length;
            const tieneMultiplesMermas = cantidadMermasExistentes > 1;
            if (tieneMultiplesMermas && payload.merma !== null && payload.merma !== undefined) {
                throw crearError(
                    `Esta parada ya tiene ${cantidadMermasExistentes} mermas registradas en modo de conservación y no permite enviar ni modificar una merma desde esta operación. Guarda el resultado sin enviar mermas o coordina la edición con Planta/Supervisión.`,
                    409
                );
            }

            const ahora = new Date();
            const horaReal = horaLimaParaTime(ahora);
            const pedido = parada.pedido;
            const cliente = pedido.cliente;
            const pagoPrincipal = pedido.pago?.[0] || null;
            const metodoPago = pagoPrincipal?.metodo_pago || 'Efectivo';
            const { llenosRecargas, envasesNuevosComprados } = extraerResumenProductos(
                pedido.detalle_pedido,
                pedido.intercambio_envases
            );

            const { balance, stocks } = await bloquearInventarioBidon(
                tx,
                'No existe registro maestro inicial en inventario_bidon para sincronizar entrega en ruta'
            );

            const incEntregaPrevia =
                typeof tx.incidencia_operativa?.findFirst === 'function'
                    ? await tx.incidencia_operativa.findFirst({
                          where: { id_parada: paradaId, origen: 'Entrega Ruta' },
                          orderBy: { id_incidencia: 'desc' },
                      })
                    : null;

            const estabaEntregadaPrevia = parada.estado_visita === 'Visitado y Entregado';
            const prevLlenosDeliv = estabaEntregadaPrevia ? llenosRecargas : 0;
            const prevNuevosSold = estabaEntregadaPrevia
                ? Number(pedido.intercambio_envases?.bidones_nuevos_comprados ?? envasesNuevosComprados)
                : 0;
            const prevVaciosRecv = estabaEntregadaPrevia
                ? Number(pedido.intercambio_envases?.bidones_recibidos_vacios ?? 0)
                : 0;
            const prevExcedente = incEntregaPrevia ? Math.round(Number(incEntregaPrevia.valor_diferencia || 0)) : 0;
            const prevCustodiaDelta = estabaEntregadaPrevia
                ? prevLlenosDeliv - (prevVaciosRecv + prevNuevosSold) + prevExcedente
                : 0;
            const saldoActualCliente = Number(cliente.saldo_envases_custodia || 0);
            const saldoSinParada = Math.max(0, saldoActualCliente - prevCustodiaDelta);

            let nuevoSaldoCliente = saldoSinParada;
            let nuevoExcedente = 0;
            let newLlenosDeliv = 0;
            let newNuevosSold = 0;
            let newVaciosRecv = 0;

            if (payload.estadoVisita === 'Visitado y Entregado') {
                if (pagoPrincipal?.estado_pago === 'Rechazado') {
                    throw crearError(
                        'El comprobante digital de este pedido fue rechazado en Caja. Coordina con Planta antes de entregar.',
                        409
                    );
                }

                const esDigitalSinValidar =
                    !esMetodoEfectivo(metodoPago) &&
                    metodoPago.toLowerCase() !== 'crédito' &&
                    metodoPago.toLowerCase() !== 'credito' &&
                    pagoPrincipal?.estado_pago !== 'Validado';

                if (esDigitalSinValidar && !payload.confirmarEntregaDigitalPendiente) {
                    throw crearError(
                        `El pago vía ${metodoPago} aún figura "${pagoPrincipal?.estado_pago || 'Pendiente'}" en Caja. Confirma explícitamente tras verificar con Planta.`,
                        409
                    );
                }

                const vaciosRecibidos = Number(payload.vaciosRecibidos || 0);
                const nuevaDiferenciaCanje = calcularDiferenciaCanje({
                    llenosEntregados: llenosRecargas,
                    vaciosRecibidos,
                    nuevosComprados: envasesNuevosComprados,
                });

                const saldoDeseado = saldoSinParada + nuevaDiferenciaCanje;
                nuevoSaldoCliente = Math.max(0, saldoDeseado);
                nuevoExcedente = saldoDeseado < 0 ? Math.abs(saldoDeseado) : 0;
                newLlenosDeliv = llenosRecargas;
                newNuevosSold = envasesNuevosComprados;
                newVaciosRecv = vaciosRecibidos;
            }

            if (incEntregaPrevia && incEntregaPrevia.estado !== 'Pendiente' && nuevoExcedente !== prevExcedente) {
                throw crearError(
                    `La incidencia de excedente en esta parada ya fue ${incEntregaPrevia.estado} en Planta; no puedes alterar los vacíos recibidos.`,
                    409
                );
            }

            // Calcular impacto de mermas en inventario antes de persistir
            let deltaMermaNeta = 0; // positivo = más mermas (resta de stock_en_ruta)
            const prevMermaUnica = !tieneMultiplesMermas ? mermasActivasPrevias[0] || null : null;
            const nuevaMermaPayload =
                !tieneMultiplesMermas && payload.estadoVisita === 'Visitado y Entregado' && payload.merma && Number(payload.merma.cantidadDeteriorada) > 0
                    ? {
                          cantidadDeteriorada: Number(payload.merma.cantidadDeteriorada),
                          tipoFallaRotura: payload.merma.tipoFallaRotura,
                          tipoContenido: payload.merma.tipoContenido || 'Vacío',
                          motivoBaja: payload.merma.motivoBaja,
                      }
                    : null;

            const mermaCambio = !tieneMultiplesMermas && (
                Boolean(prevMermaUnica) !== Boolean(nuevaMermaPayload) ||
                (prevMermaUnica &&
                    nuevaMermaPayload &&
                    (Number(prevMermaUnica.cantidad_deteriorada) !== nuevaMermaPayload.cantidadDeteriorada ||
                        prevMermaUnica.tipo_falla_rotura !== nuevaMermaPayload.tipoFallaRotura ||
                        (prevMermaUnica.tipo_contenido || 'Vacío') !== nuevaMermaPayload.tipoContenido ||
                        prevMermaUnica.motivo_baja !== nuevaMermaPayload.motivoBaja))
            );

            if (mermaCambio) {
                if (prevMermaUnica) deltaMermaNeta -= Number(prevMermaUnica.cantidad_deteriorada || 0);
                if (nuevaMermaPayload) deltaMermaNeta += nuevaMermaPayload.cantidadDeteriorada;
            }

            const deltaCustodiaParque = nuevoSaldoCliente - saldoActualCliente;
            const deltaVentaNuevos = newNuevosSold - prevNuevosSold;
            const deltaExcedente = nuevoExcedente - prevExcedente;
            const deltaEnRutaEntrega = newVaciosRecv - newLlenosDeliv - (prevVaciosRecv - prevLlenosDeliv);

            const enRutaFinal = stocks.enRuta + deltaEnRutaEntrega - deltaMermaNeta;
            const custodiaFinal = stocks.custodia + deltaCustodiaParque;
            const mermasFinal = stocks.mermas + deltaMermaNeta;
            const totalParqueFinal = stocks.totalParque - deltaVentaNuevos + deltaExcedente;

            if (enRutaFinal < 0) {
                throw crearError(
                    `Stock insuficiente en ruta (${stocks.enRuta} bid.) para cubrir la entrega y mermas declaradas`,
                    409
                );
            }
            if (custodiaFinal < 0 || mermasFinal < 0 || totalParqueFinal < 0) {
                throw crearError('Inconsistencia en el balance patrimonial de envases al sincronizar la entrega', 409);
            }

            // Actualizar inventario_bidon de forma atómica con el cambio de cliente y parada
            if (
                deltaEnRutaEntrega !== 0 ||
                deltaMermaNeta !== 0 ||
                deltaCustodiaParque !== 0 ||
                deltaVentaNuevos !== 0 ||
                deltaExcedente !== 0
            ) {
                await tx.inventario_bidon.update({
                    where: { id_inventario: balance.id_inventario },
                    data: {
                        stock_en_ruta: enRutaFinal,
                        stock_clientes_custodia: custodiaFinal,
                        stock_mermas_bajas: mermasFinal,
                        total_parque_empresa: totalParqueFinal,
                        fecha_balance: ahora,
                    },
                });
            }

            if (deltaVentaNuevos !== 0) {
                await tx.movimiento_inventario.create({
                    data: {
                        id_inventario: balance.id_inventario,
                        tipo_movimiento: 'Ajuste por Venta de Envase Nuevo',
                        cantidad_bidones: Math.abs(deltaVentaNuevos),
                        origen_ubicacion: deltaVentaNuevos > 0 ? 'Unidades en Reparto' : 'Venta Cliente',
                        destino_ubicacion: deltaVentaNuevos > 0 ? 'Venta Cliente' : 'Unidades en Reparto',
                        id_usuario: idUsuario,
                        id_hoja_ruta: parada.id_hoja_ruta,
                    },
                });
            }

            let movExcedente = null;
            if (deltaExcedente > 0) {
                movExcedente = await tx.movimiento_inventario.create({
                    data: {
                        id_inventario: balance.id_inventario,
                        tipo_movimiento: 'Ingreso por Excedente de Cliente en Ruta',
                        cantidad_bidones: deltaExcedente,
                        origen_ubicacion: 'Cliente Excedente',
                        destino_ubicacion: 'Unidades en Reparto',
                        id_usuario: idUsuario,
                        id_hoja_ruta: parada.id_hoja_ruta,
                    },
                });
            } else if (deltaExcedente < 0) {
                await tx.movimiento_inventario.create({
                    data: {
                        id_inventario: balance.id_inventario,
                        tipo_movimiento: 'Devolución de Excedente a Cliente',
                        cantidad_bidones: Math.abs(deltaExcedente),
                        origen_ubicacion: 'Unidades en Reparto',
                        destino_ubicacion: 'Cliente Excedente',
                        id_usuario: idUsuario,
                        id_hoja_ruta: parada.id_hoja_ruta,
                    },
                });
            }

            if (typeof tx.incidencia_operativa?.findFirst === 'function') {
                if (nuevoExcedente > 0) {
                    const motivoInc = `Excedente de ${nuevoExcedente} envase(s) vacío(s) devuelto(s) sobre deuda en ${pedido.codigo_pedido} (${cliente.razon_social})`;
                    if (incEntregaPrevia) {
                        await tx.incidencia_operativa.update({
                            where: { id_incidencia: incEntregaPrevia.id_incidencia },
                            data: {
                                valor_diferencia: nuevoExcedente,
                                motivo: motivoInc,
                                ...(movExcedente ? { id_movimiento: movExcedente.id_movimiento } : {}),
                            },
                        });
                    } else {
                        await tx.incidencia_operativa.create({
                            data: {
                                origen: 'Entrega Ruta',
                                id_parada: paradaId,
                                tipo_diferencia: 'Vacíos',
                                valor_diferencia: nuevoExcedente,
                                motivo: motivoInc,
                                estado: 'Pendiente',
                                ...(movExcedente ? { id_movimiento: movExcedente.id_movimiento } : {}),
                            },
                        });
                    }
                } else if (incEntregaPrevia && incEntregaPrevia.estado === 'Pendiente') {
                    await tx.incidencia_operativa.delete({
                        where: { id_incidencia: incEntregaPrevia.id_incidencia },
                    });
                }
            }

            if (mermaCambio) {
                if (prevMermaUnica) {
                    const cantRev = Number(prevMermaUnica.cantidad_deteriorada || 0);
                    const movRev = await tx.movimiento_inventario.create({
                        data: {
                            id_inventario: balance.id_inventario,
                            tipo_movimiento: 'Corrección/Anulación de Merma',
                            cantidad_bidones: cantRev,
                            origen_ubicacion: 'Almacén Mermas',
                            destino_ubicacion: 'Unidades en Reparto',
                            id_usuario: idUsuario,
                            id_hoja_ruta: parada.id_hoja_ruta,
                        },
                    });
                    await tx.registro_merma.update({
                        where: { id_merma: prevMermaUnica.id_merma },
                        data: {
                            estado_merma: 'Anulada',
                            id_usuario_anulador: idUsuario,
                            stock_destino_anulacion: 'En Ruta',
                            id_movimiento_anulacion: movRev.id_movimiento,
                            motivo_anulacion: 'Actualizada al editar resultado de parada en despacho',
                            fecha_anulacion: ahora,
                        },
                    });
                }

                if (nuevaMermaPayload) {
                    const seqMermaParada = (Array.isArray(parada.registro_merma) ? parada.registro_merma.length : 0) + 1;
                    const mermaRequestId = payload.requestId
                        ? `parada:${paradaId}:${payload.requestId}`.slice(0, 64)
                        : `parada:${paradaId}:ruta:${parada.id_hoja_ruta}:v${seqMermaParada}`.slice(0, 64);

                    const movMerma = await tx.movimiento_inventario.create({
                        data: {
                            id_inventario: balance.id_inventario,
                            tipo_movimiento: 'Baja Definitiva por Merma',
                            cantidad_bidones: nuevaMermaPayload.cantidadDeteriorada,
                            origen_ubicacion: 'Unidades en Reparto',
                            destino_ubicacion: 'Almacén Mermas',
                            id_usuario: idUsuario,
                            id_hoja_ruta: parada.id_hoja_ruta,
                            request_id: `mov:${mermaRequestId}`.slice(0, 64),
                        },
                    });
                    await tx.registro_merma.create({
                        data: {
                            id_parada: paradaId,
                            id_hoja_ruta: parada.id_hoja_ruta,
                            origen_merma: 'Ruta Reparto',
                            stock_origen: 'En Ruta',
                            tipo_contenido: nuevaMermaPayload.tipoContenido,
                            cantidad_deteriorada: nuevaMermaPayload.cantidadDeteriorada,
                            tipo_falla_rotura: nuevaMermaPayload.tipoFallaRotura,
                            motivo_baja: nuevaMermaPayload.motivoBaja,
                            estado_merma: 'Activa',
                            id_usuario_responsable: idUsuario,
                            id_movimiento: movMerma.id_movimiento,
                            request_id: mermaRequestId,
                        },
                    });
                }
            }

            if (payload.estadoVisita === 'Visitado y Entregado') {
                const vaciosRecibidos = Number(payload.vaciosRecibidos || 0);
                const nuevaDiferenciaCanje = calcularDiferenciaCanje({
                    llenosEntregados: llenosRecargas,
                    vaciosRecibidos,
                    nuevosComprados: envasesNuevosComprados,
                });
                const cobranzaEfectiva = esMetodoEfectivo(metodoPago)
                    ? redondearDosDecimales(payload.cobranzaRealizada)
                    : 0;

                if (nuevoSaldoCliente !== saldoActualCliente) {
                    await tx.cliente.update({
                        where: { id_cliente: cliente.id_cliente },
                        data: {
                            saldo_envases_custodia: nuevoSaldoCliente,
                            fecha_actualizacion: ahora,
                        },
                    });
                }

                await tx.intercambio_envases.upsert({
                    where: { id_pedido: pedido.id_pedido },
                    create: {
                        id_pedido: pedido.id_pedido,
                        bidones_entregados_llenos: llenosRecargas,
                        bidones_recibidos_vacios: vaciosRecibidos,
                        bidones_nuevos_comprados: envasesNuevosComprados,
                        diferencia_canje: nuevaDiferenciaCanje,
                    },
                    update: {
                        bidones_entregados_llenos: llenosRecargas,
                        bidones_recibidos_vacios: vaciosRecibidos,
                        bidones_nuevos_comprados: envasesNuevosComprados,
                        diferencia_canje: nuevaDiferenciaCanje,
                        fecha_registro: ahora,
                    },
                });

                await tx.pedido.update({
                    where: { id_pedido: pedido.id_pedido },
                    data: {
                        estado_pedido: 'Entregado',
                        fecha_actualizacion: ahora,
                    },
                });

                await tx.parada_ruta.update({
                    where: { id_parada: paradaId },
                    data: {
                        estado_visita: 'Visitado y Entregado',
                        hora_visita_real: horaReal,
                        cobranza_realizada: cobranzaEfectiva,
                    },
                });
            } else {
                // Cliente Ausente | Reprogramado | Cancelado
                if (nuevoSaldoCliente !== saldoActualCliente) {
                    await tx.cliente.update({
                        where: { id_cliente: cliente.id_cliente },
                        data: {
                            saldo_envases_custodia: nuevoSaldoCliente,
                            fecha_actualizacion: ahora,
                        },
                    });
                }

                if (pedido.intercambio_envases) {
                    await tx.intercambio_envases.update({
                        where: { id_pedido: pedido.id_pedido },
                        data: {
                            bidones_recibidos_vacios: 0,
                            diferencia_canje: Math.max(0, llenosRecargas - envasesNuevosComprados),
                            fecha_registro: ahora,
                        },
                    });
                }

                await tx.pedido.update({
                    where: { id_pedido: pedido.id_pedido },
                    data: {
                        estado_pedido: payload.estadoVisita === 'Cancelado' ? 'Cancelado' : 'Aprobado',
                        fecha_actualizacion: ahora,
                    },
                });

                await tx.parada_ruta.update({
                    where: { id_parada: paradaId },
                    data: {
                        estado_visita: payload.estadoVisita,
                        hora_visita_real: horaReal,
                        cobranza_realizada: 0,
                    },
                });
            }

            // Recalcular totales declarados en la hoja de ruta para mantener sincronía en vivo
            const rutaActualizada = await tx.hoja_ruta.findUnique({
                where: { id_hoja_ruta: parada.id_hoja_ruta },
                include: HOJA_RUTA_INCLUDE,
            });

            const dto = formatearHojaRuta(rutaActualizada);
            await tx.hoja_ruta.update({
                where: { id_hoja_ruta: parada.id_hoja_ruta },
                data: {
                    bidones_retornados_vacios: dto.resumen.vaciosRecogidos,
                    total_efectivo_rendido: dto.resumen.efectivoRecaudado,
                },
            });

            dto.bidonesRetornadosVacios = dto.resumen.vaciosRecogidos;
            dto.totalEfectivoRendido = dto.resumen.efectivoRecaudado;
            return dto;
        });
    }

    /**
     * Cierra la ruta en campo y la deja en estado 'Completada' lista para liquidación en Planta.
     */
    async completarRuta({ idHojaRuta, idUsuario, rolUsuario }) {
        const idRuta = Number(idHojaRuta);
        if (!Number.isInteger(idRuta) || idRuta <= 0) {
            throw crearError('ID de hoja de ruta inválido', 400);
        }

        return ejecutarTransaccionConReintento(this.db, async (tx) => {
            // Bloqueo pesimista determinista: hoja_ruta -> vehiculo (protege cierre, totales y estado_operativo)
            await bloquearHojaRutaYVehiculo(tx, idRuta);

            const ruta = await tx.hoja_ruta.findUnique({
                where: { id_hoja_ruta: idRuta },
                include: HOJA_RUTA_INCLUDE,
            });

            if (!ruta) {
                throw crearError('Hoja de ruta no encontrada', 404);
            }
            validarPermisoChofer(ruta, idUsuario, rolUsuario);

            if (ruta.estado_ruta === 'Completada' || ruta.estado_ruta === 'Liquidada') {
                throw crearError(`La ruta ${ruta.codigo_ruta} ya se encuentra "${ruta.estado_ruta}"`, 409);
            }

            if (ruta.estado_ruta !== 'En Despacho') {
                throw crearError('Debes iniciar la ruta antes de pasarla a rendición final', 409);
            }

            const paradasPendientes = ruta.parada_ruta.filter((p) => p.estado_visita === 'Pendiente');
            if (paradasPendientes.length > 0) {
                throw crearError(
                    `No puedes finalizar el reparto: aún quedan ${paradasPendientes.length} parada(s) en estado Pendiente`,
                    400
                );
            }

            const dtoPrevio = formatearHojaRuta(ruta);

            await tx.hoja_ruta.update({
                where: { id_hoja_ruta: idRuta },
                data: {
                    estado_ruta: 'Completada',
                    bidones_retornados_vacios: dtoPrevio.resumen.vaciosRecogidos,
                    total_efectivo_rendido: dtoPrevio.resumen.efectivoRecaudado,
                },
            });

            const otrasEnDespacho = await tx.hoja_ruta.count({
                where: {
                    id_vehiculo: ruta.id_vehiculo,
                    id_hoja_ruta: { not: idRuta },
                    estado_ruta: 'En Despacho',
                },
            });

            if (otrasEnDespacho === 0) {
                await tx.vehiculo.update({
                    where: { id_vehiculo: ruta.id_vehiculo },
                    data: { estado_operativo: 'Disponible' },
                });
            }

            const finalizada = await tx.hoja_ruta.findUnique({
                where: { id_hoja_ruta: idRuta },
                include: HOJA_RUTA_INCLUDE,
            });

            return formatearHojaRuta(finalizada);
        });
    }
}

export const logisticaService = new LogisticaService();
export default logisticaService;
