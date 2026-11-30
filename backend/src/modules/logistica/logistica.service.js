import prisma from '../../config/prisma.js';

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
        mermas: (parada.registro_merma || []).map((m) => ({
            idMerma: m.id_merma,
            origenMerma: m.origen_merma,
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
            pedidosDisponibles: pedidosDisponibles.map(formatearPedidoDisponibleDespacho),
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

            const ahora = new Date();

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

            const cantidadMermasExistentes = Array.isArray(parada.registro_merma)
                ? parada.registro_merma.length
                : 0;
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

            // Custodia ya aplicada si la parada ya estaba marcada como entregada en este mismo turno
            const custodiaAplicadaPrevia =
                parada.estado_visita === 'Visitado y Entregado'
                    ? Number(pedido.intercambio_envases?.diferencia_canje ?? 0)
                    : 0;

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

                const deltaCustodia = nuevaDiferenciaCanje - custodiaAplicadaPrevia;
                const nuevoSaldoCustodia = Number(cliente.saldo_envases_custodia || 0) + deltaCustodia;

                if (nuevoSaldoCustodia < 0) {
                    throw crearError(
                        `No puedes recibir ${vaciosRecibidos} vacíos: excede los llenos entregados (${llenosRecargas}) más el saldo en custodia del cliente (${cliente.saldo_envases_custodia}).`,
                        400
                    );
                }

                const cobranzaEfectiva = esMetodoEfectivo(metodoPago)
                    ? redondearDosDecimales(payload.cobranzaRealizada)
                    : 0;

                if (deltaCustodia !== 0) {
                    await tx.cliente.update({
                        where: { id_cliente: cliente.id_cliente },
                        data: {
                            saldo_envases_custodia: nuevoSaldoCustodia,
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

                if (!tieneMultiplesMermas) {
                    // Reemplazar merma previa de esta misma parada solo cuando tiene 0 o 1 merma
                    await tx.registro_merma.deleteMany({
                        where: { id_parada: paradaId },
                    });

                    if (payload.merma && Number(payload.merma.cantidadDeteriorada) > 0) {
                        await tx.registro_merma.create({
                            data: {
                                id_parada: paradaId,
                                origen_merma: 'Ruta Reparto',
                                cantidad_deteriorada: Number(payload.merma.cantidadDeteriorada),
                                tipo_falla_rotura: payload.merma.tipoFallaRotura,
                                motivo_baja: payload.merma.motivoBaja,
                            },
                        });
                    }
                }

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
                if (custodiaAplicadaPrevia !== 0) {
                    const saldoRestaurado = Math.max(
                        0,
                        Number(cliente.saldo_envases_custodia || 0) - custodiaAplicadaPrevia
                    );
                    await tx.cliente.update({
                        where: { id_cliente: cliente.id_cliente },
                        data: {
                            saldo_envases_custodia: saldoRestaurado,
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

                if (!tieneMultiplesMermas) {
                    await tx.registro_merma.deleteMany({
                        where: { id_parada: paradaId },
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
