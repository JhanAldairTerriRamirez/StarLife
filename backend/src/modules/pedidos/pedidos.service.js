import prisma from '../../config/prisma.js';
import { seleccionarPagoDigital, colocarPagoPrimero, ESTADOS_POR_VALIDAR } from './pagoDigital.utils.js';
import {
    obtenerTarifasVigentes,
    calcularCotizacionPedido,
    calcularSaldoBonificacionTrasCancelacion
} from './tarifas.service.js';
import {
    subirComprobanteStorage,
    resolverUrlComprobante,
    resolverUrlsComprobantesEnPedidos
} from './comprobantes.storage.js';

export const MAX_PEDIDOS_PENDIENTES_CLIENTE = 2;

const DIAS_CORTO_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MESES_CORTO_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function formatearRangoAproximadoLlegada(horaDate, ventanaHoras = 2) {
    if (!horaDate) return null;
    let h = null;
    let m = null;
    if (horaDate instanceof Date && !Number.isNaN(horaDate.getTime())) {
        h = horaDate.getUTCHours();
        m = horaDate.getUTCMinutes();
    } else if (typeof horaDate === 'string') {
        const match = horaDate.trim().match(/^(\d{1,2}):(\d{2})/);
        if (match) {
            h = Number(match[1]);
            m = Number(match[2]);
        }
    }
    if (h === null || m === null || Number.isNaN(h) || Number.isNaN(m)) return null;
    const hFin = Math.min(23, h + ventanaHoras);
    const mm = String(m).padStart(2, '0');
    return `${String(h).padStart(2, '0')}:${mm} a ${String(hFin).padStart(2, '0')}:${mm}`;
}

function formatearFechaRutaCorta(fecha) {
    if (!fecha) return '';
    const d = fecha instanceof Date ? fecha : new Date(fecha);
    if (Number.isNaN(d.getTime())) return '';
    return `${DIAS_CORTO_ES[d.getUTCDay()]}, ${d.getUTCDate()} ${MESES_CORTO_ES[d.getUTCMonth()]}`;
}

export const METODOS_DIGITALES = [
    'Yape',
    'Plin',
    'Transferencia BCP',
    'Transferencia Interbank',
    'yape_transferencia',
    'Transferencia',
    'YAPE',
    'PLIN'
];

/**
 * Servicio de Lógica de Negocio para el Módulo de Pedidos StarLife S.A.C.
 */
class PedidosService {

    /**
     * Mapea un pedido de la base de datos a una estructura enriquecida para el cliente
     */
    formatearPedidoParaCliente(p) {
        if (!p) return null;

        // Extraer cantidad de recargas y envases nuevos del detalle
        let cantidadRecargas = 0;
        let envasesNuevos = 0;

        if (Array.isArray(p.detalle_pedido)) {
            p.detalle_pedido.forEach(det => {
                const cod = det.producto?.codigo_producto || '';
                if (cod.includes('PUR') || det.producto?.es_retornable) {
                    cantidadRecargas += det.cantidad;
                } else if (cod.includes('VACIO') || !det.producto?.es_retornable) {
                    envasesNuevos += det.cantidad;
                }
            });
        }

        // Si no se discriminó por código, tomar el primer ítem como recargas
        if (cantidadRecargas === 0 && p.detalle_pedido?.length > 0) {
            cantidadRecargas = p.detalle_pedido[0].cantidad;
        }

        // Mapear pago principal
        const pagoPrincipal = p.pago && p.pago.length > 0 ? p.pago[0] : null;
        const metodoPago = pagoPrincipal?.metodo_pago || 'Yape';
        const estadoPago = pagoPrincipal?.estado_pago || 'Pendiente';
        const esEfectivo = metodoPago.toLowerCase().includes('efectivo');

        // Mapear estado al vocabulario estándar del Stepper del cliente:
        // 'pago_por_validar' | 'por_coordinar' | 'programada' | 'en_camino' | 'entregado' | 'cancelado'
        let estadoNormalizado = 'pago_por_validar';
        const estBD = (p.estado_pedido || '').trim();

        if (estBD === 'Entregado') {
            estadoNormalizado = 'entregado';
        } else if (estBD === 'Cancelado') {
            estadoNormalizado = 'cancelado';
        } else if (estBD === 'En Ruta') {
            estadoNormalizado = 'en_camino';
        } else if (estBD === 'Aprobado') {
            estadoNormalizado = 'programada';
        } else if (estBD === 'Pendiente') {
            if (esEfectivo) {
                estadoNormalizado = 'pago_por_validar'; // Muestra "Pedido registrado · Coordinando entrega"
            } else if (estadoPago === 'Validado') {
                estadoNormalizado = 'por_coordinar';
            } else {
                estadoNormalizado = 'pago_por_validar';
            }
        }

        const paradaActiva = Array.isArray(p.parada_ruta) && p.parada_ruta.length > 0 ? p.parada_ruta[0] : null;
        const rangoHoraLlegada = paradaActiva
            ? formatearRangoAproximadoLlegada(paradaActiva.hora_estimada_llegada)
            : null;
        const fechaRutaTexto = paradaActiva
            ? formatearFechaRutaCorta(paradaActiva.hoja_ruta?.fecha_despacho || p.fecha_programada)
            : '';
        const turnoDespachoRuta = paradaActiva?.hoja_ruta?.turno_despacho || '';

        return {
            id: p.id_pedido,
            id_pedido: p.id_pedido,
            codigo: p.codigo_pedido,
            codigo_pedido: p.codigo_pedido,
            fecha: p.fecha_emision,
            fecha_emision: p.fecha_emision,
            fechaProgramada: p.fecha_programada,
            turno: p.turno_entrega || 'Mañana, 8:00 a 13:00',
            turno_entrega: p.turno_entrega || 'Mañana, 8:00 a 13:00',
            entrega: paradaActiva
                ? {
                      fecha: fechaRutaTexto,
                      franja: rangoHoraLlegada || (turnoDespachoRuta ? `Turno ${turnoDespachoRuta.toLowerCase()}` : p.turno_entrega || 'Horario coordinado'),
                      rutaAsignada: true,
                      rangoAproximado: Boolean(rangoHoraLlegada),
                      turnoDespacho: turnoDespachoRuta,
                  }
                : null,
            total: Number(p.monto_total),
            monto_total: Number(p.monto_total),
            estado: estadoNormalizado,
            estado_pedido_db: p.estado_pedido,
            observaciones: p.observaciones || '',

            // Cantidades
            cantidad: cantidadRecargas,
            envasesComprados: envasesNuevos,
            bonificacionEntregada: p.intercambio_envases?.bonificacion_recargas_entregadas ?? 0,
            bonificacionGuardada: p.intercambio_envases?.bonificacion_recargas_guardadas ?? 0,
            totalBidonesEntregar: p.intercambio_envases?.bidones_entregados_llenos ?? cantidadRecargas,

            // Negocio y contacto auténticos
            negocio: p.cliente?.razon_social || '',
            encargado: p.cliente?.contacto_encargado || '',
            telefono: p.cliente?.usuario?.telefono || '',
            ruc: p.cliente?.numero_documento || '',

            // Dirección
            direccion: p.direccion_entrega?.direccion_texto || '',
            referencia: p.direccion_entrega?.referencia || '',
            distrito: p.direccion_entrega?.distrito || 'Chimbote',

            // Datos de pago
            metodo_pago: metodoPago,
            metodoPago: metodoPago,
            estadoPago: estadoPago,
            codigoOperacion: pagoPrincipal?.codigo_operacion || '',
            voucherUrl: pagoPrincipal?.voucher_url || null,
            fechaPago: pagoPrincipal?.fecha_pago || null,
            idCajaTurno: pagoPrincipal?.id_caja_turno || null,
            idUsuarioValidador: pagoPrincipal?.id_usuario_validador || null,

            // Intercambio de envases
            intercambioEnvases: p.intercambio_envases ? {
                llenosEntregados: p.intercambio_envases.bidones_entregados_llenos,
                vaciosRecibidos: p.intercambio_envases.bidones_recibidos_vacios,
                nuevosComprados: p.intercambio_envases.bidones_nuevos_comprados,
                diferenciaCanje: p.intercambio_envases.diferencia_canje,
                bonificacionEntregada: p.intercambio_envases.bonificacion_recargas_entregadas ?? 0,
                bonificacionGuardada: p.intercambio_envases.bonificacion_recargas_guardadas ?? 0
            } : null,

            // Detalle de ítems
            items: (p.detalle_pedido || []).map(d => ({
                id_detalle: d.id_detalle,
                id_producto: d.id_producto,
                nombre: d.producto?.nombre_producto || 'Recarga de Agua 20L',
                codigoProducto: d.producto?.codigo_producto,
                cantidad: d.cantidad,
                precioUnitario: Number(d.precio_unitario),
                subtotal: Number(d.subtotal || (d.cantidad * Number(d.precio_unitario)))
            }))
        };
    }

    /**
     * Obtiene el pedido en curso (activo) del cliente autenticado
     * @param {number} idCliente
     */
    async obtenerPedidoActivoCliente(idCliente) {
        if (!idCliente) {
            const error = new Error('Se requiere un cliente válido para consultar el pedido activo');
            error.statusCode = 400;
            throw error;
        }

        // Obtener todos los pedidos del cliente que NO estén finalizados ni cancelados
        const pedidosEnCurso = await prisma.pedido.findMany({
            where: {
                id_cliente: idCliente,
                estado_pedido: {
                    notIn: ['Entregado', 'Cancelado']
                }
            },
            include: {
                cliente: {
                    include: { usuario: true }
                },
                direccion_entrega: true,
                pago: true,
                intercambio_envases: true,
                detalle_pedido: {
                    include: { producto: true }
                },
                parada_ruta: {
                    where: {
                        hoja_ruta: {
                            estado_ruta: { in: ['Planificada', 'En Despacho', 'Completada'] }
                        }
                    },
                    include: {
                        hoja_ruta: {
                            select: {
                                fecha_despacho: true,
                                turno_despacho: true,
                                estado_ruta: true
                            }
                        }
                    },
                    orderBy: { id_parada: 'desc' },
                    take: 1
                }
            },
            orderBy: { fecha_emision: 'desc' }
        });

        if (pedidosEnCurso.length === 0) {
            return {
                pedidoActivo: null,
                otrosPedidosEnCursoCount: 0
            };
        }

        // Prioridad: 1) En Ruta, 2) Aprobado (Programada), 3) El más reciente
        const ordenados = [...pedidosEnCurso].sort((a, b) => {
            if (a.estado_pedido === 'En Ruta' && b.estado_pedido !== 'En Ruta') return -1;
            if (b.estado_pedido === 'En Ruta' && a.estado_pedido !== 'En Ruta') return 1;
            if (a.estado_pedido === 'Aprobado' && b.estado_pedido !== 'Aprobado') return -1;
            if (b.estado_pedido === 'Aprobado' && a.estado_pedido !== 'Aprobado') return 1;
            return new Date(b.fecha_emision).getTime() - new Date(a.fecha_emision).getTime();
        });

        const pedidoSeleccionado = ordenados[0];
        const otrosCount = ordenados.length > 1 ? ordenados.length - 1 : 0;

        const pedidoFormateado = this.formatearPedidoParaCliente(pedidoSeleccionado);
        if (pedidoFormateado?.voucherUrl) {
            pedidoFormateado.voucherUrl = await resolverUrlComprobante(pedidoFormateado.voucherUrl);
        }

        return {
            pedidoActivo: pedidoFormateado,
            otrosPedidosEnCursoCount: otrosCount
        };
    }

    /**
     * Obtiene el historial de pedidos de un cliente (para la tabla de pedidos recientes)
     * @param {number} idCliente
     * @param {Object} options
     */
    async obtenerHistorialCliente(idCliente, { limit = 10, offset = 0 } = {}) {
        if (!idCliente) {
            const error = new Error('Se requiere un cliente válido para consultar el historial');
            error.statusCode = 400;
            throw error;
        }

        const parsedLimit = Number.parseInt(limit, 10);
        const takeLimit = Number.isFinite(parsedLimit) && parsedLimit > 0
            ? Math.min(parsedLimit, 50)
            : 10;
        const parsedOffset = Number.parseInt(offset, 10);
        const skipOffset = Number.isFinite(parsedOffset) && parsedOffset >= 0
            ? Math.min(parsedOffset, 100000)
            : 0;

        const [pedidos, total] = await Promise.all([
            prisma.pedido.findMany({
                where: {
                    id_cliente: idCliente,
                    estado_pedido: { in: ['Entregado', 'Cancelado'] }
                },
                include: {
                    cliente: {
                        include: { usuario: { select: { telefono: true } } }
                    },
                    direccion_entrega: true,
                    pago: { orderBy: { id_pago: 'desc' } },
                    intercambio_envases: true,
                    detalle_pedido: {
                        include: { producto: true }
                    }
                },
                orderBy: { fecha_emision: 'desc' },
                take: takeLimit,
                skip: skipOffset
            }),
            prisma.pedido.count({
                where: {
                    id_cliente: idCliente,
                    estado_pedido: { in: ['Entregado', 'Cancelado'] }
                }
            })
        ]);

        const pedidosFormateados = await resolverUrlsComprobantesEnPedidos(
            pedidos.map(p => this.formatearPedidoParaCliente(colocarPagoPrimero(p, METODOS_DIGITALES, ESTADOS_POR_VALIDAR)))
        );

        return {
            total,
            pedidos: pedidosFormateados
        };
    }

    /**
     * Endpoint consolidado para el Panel de Cliente (/cliente):
     * Obtiene en un solo viaje HTTP el pedido activo, otros en curso, historial reciente,
     * saldo de bonificaciones y tarifas vigentes reutilizando req.user cuando esté disponible.
     */
    async obtenerResumenPanelCliente(idCliente, { limit = 10, usuarioCliente = null } = {}) {
        if (!idCliente) {
            const error = new Error('Se requiere un cliente válido para consultar el resumen del panel');
            error.statusCode = 400;
            throw error;
        }

        const takeHistorial = Math.min(Math.max(Number(limit) || 10, 1), 50);
        const tienePerfilEnReq = usuarioCliente?.cliente?.id_cliente === idCliente;

        const includeLigeroPedido = {
            direccion_entrega: true,
            pago: true,
            intercambio_envases: true,
            detalle_pedido: {
                include: { producto: true }
            },
            parada_ruta: {
                where: {
                    hoja_ruta: {
                        estado_ruta: { in: ['Planificada', 'En Despacho', 'Completada'] }
                    }
                },
                include: {
                    hoja_ruta: {
                        select: {
                            fecha_despacho: true,
                            turno_despacho: true,
                            estado_ruta: true
                        }
                    }
                },
                orderBy: { id_parada: 'desc' },
                take: 1
            }
        };

        const [pedidosEnCurso, pedidosHistorial, clienteConsultado] = await Promise.all([
            prisma.pedido.findMany({
                where: {
                    id_cliente: idCliente,
                    estado_pedido: { notIn: ['Entregado', 'Cancelado'] }
                },
                include: includeLigeroPedido,
                orderBy: { fecha_emision: 'desc' }
            }),
            prisma.pedido.findMany({
                where: {
                    id_cliente: idCliente,
                    estado_pedido: { in: ['Entregado', 'Cancelado'] }
                },
                include: includeLigeroPedido,
                orderBy: { fecha_emision: 'desc' },
                take: takeHistorial
            }),
            tienePerfilEnReq
                ? Promise.resolve(null)
                : prisma.cliente.findUnique({
                    where: { id_cliente: idCliente },
                    select: {
                        razon_social: true,
                        contacto_encargado: true,
                        numero_documento: true,
                        saldo_recargas_bonificacion: true,
                        usuario: { select: { telefono: true } }
                    }
                })
        ]);

        const clientePerfil = tienePerfilEnReq
            ? {
                razon_social: usuarioCliente.cliente.razon_social,
                contacto_encargado: usuarioCliente.cliente.contacto_encargado,
                numero_documento: usuarioCliente.cliente.numero_documento,
                saldo_recargas_bonificacion: usuarioCliente.cliente.saldo_recargas_bonificacion,
                usuario: { telefono: usuarioCliente.telefono || '' }
            }
            : clienteConsultado;

        const adjuntarCliente = (pedido) => ({
            ...pedido,
            cliente: pedido.cliente || clientePerfil || null
        });

        let pedidoActivo = null;
        let otrosPedidosEnCursoCount = 0;
        let otrosPedidosEnCurso = [];

        if (pedidosEnCurso.length > 0) {
            const ordenados = [...pedidosEnCurso].sort((a, b) => {
                if (a.estado_pedido === 'En Ruta' && b.estado_pedido !== 'En Ruta') return -1;
                if (b.estado_pedido === 'En Ruta' && a.estado_pedido !== 'En Ruta') return 1;
                if (a.estado_pedido === 'Aprobado' && b.estado_pedido !== 'Aprobado') return -1;
                if (b.estado_pedido === 'Aprobado' && a.estado_pedido !== 'Aprobado') return 1;
                return new Date(b.fecha_emision).getTime() - new Date(a.fecha_emision).getTime();
            });

            otrosPedidosEnCursoCount = ordenados.length > 1 ? ordenados.length - 1 : 0;
            pedidoActivo = this.formatearPedidoParaCliente(adjuntarCliente(ordenados[0]));
            if (pedidoActivo?.voucherUrl) {
                pedidoActivo.voucherUrl = await resolverUrlComprobante(pedidoActivo.voucherUrl);
            }

            if (ordenados.length > 1) {
                const secundariosFormateados = ordenados.slice(1).map((p) =>
                    this.formatearPedidoParaCliente(colocarPagoPrimero(adjuntarCliente(p), METODOS_DIGITALES, ESTADOS_POR_VALIDAR))
                );
                otrosPedidosEnCurso = await resolverUrlsComprobantesEnPedidos(secundariosFormateados);
            }
        }

        const historialCerrado = pedidosHistorial.map((p) =>
            this.formatearPedidoParaCliente(colocarPagoPrimero(adjuntarCliente(p), METODOS_DIGITALES, ESTADOS_POR_VALIDAR))
        );
        const historialFormateado = [...otrosPedidosEnCurso, ...historialCerrado].slice(0, takeHistorial);

        return {
            pedidoActivo,
            otrosPedidosEnCursoCount,
            historial: historialFormateado,
            saldoRecargasBonificacion: Number(clientePerfil?.saldo_recargas_bonificacion ?? 0),
            tarifas: obtenerTarifasVigentes()
        };
    }

    /**
     * Obtiene todos los pedidos del cliente (tanto activos como historial completo)
     * @param {number} idCliente
     */
    async obtenerTodosPedidosCliente(idCliente) {
        if (!idCliente) {
            const error = new Error('Cliente inválido');
            error.statusCode = 400;
            throw error;
        }

        const pedidos = await prisma.pedido.findMany({
            where: { id_cliente: idCliente },
            include: {
                cliente: {
                    include: { usuario: { select: { telefono: true } } }
                },
                direccion_entrega: true,
                pago: { orderBy: { id_pago: 'desc' } },
                intercambio_envases: true,
                detalle_pedido: {
                    include: { producto: true }
                },
                parada_ruta: {
                    where: {
                        hoja_ruta: {
                            estado_ruta: { in: ['Planificada', 'En Despacho', 'Completada'] }
                        }
                    },
                    include: {
                        hoja_ruta: {
                            select: {
                                fecha_despacho: true,
                                turno_despacho: true,
                                estado_ruta: true
                            }
                        }
                    },
                    orderBy: { id_parada: 'desc' },
                    take: 1
                }
            },
            orderBy: { fecha_emision: 'desc' }
        });

        return resolverUrlsComprobantesEnPedidos(
            pedidos.map(p => this.formatearPedidoParaCliente(colocarPagoPrimero(p, METODOS_DIGITALES, ESTADOS_POR_VALIDAR)))
        );
    }

    /**
     * Obtiene un pedido por ID o Código garantizando control de acceso (anti-IDOR)
     * @param {string|number} identificador ID o #SL-XXXX
     * @param {number} idCliente ID del cliente que hace la solicitud
     * @param {string} rolUsuario Nombre del rol del usuario
     */
    async obtenerPedidoPorIdentificador(identificador, idCliente, rolUsuario) {
        const raw = String(identificador ?? '').trim();
        if (!raw) {
            const error = new Error('El identificador del pedido es obligatorio');
            error.statusCode = 400;
            throw error;
        }

        const esSoloDigitos = /^\d+$/.test(raw);
        let whereCondition = null;

        if (esSoloDigitos) {
            const idNum = Number(raw);
            if (!Number.isSafeInteger(idNum) || idNum < 1 || idNum > 2147483647) {
                const error = new Error(`El pedido ${raw} no fue encontrado`);
                error.statusCode = 404;
                throw error;
            }
            whereCondition = { id_pedido: idNum };
        } else {
            const posiblesCodigos = raw.startsWith('#')
                ? [raw, raw.slice(1)]
                : [raw, `#${raw}`];
            whereCondition = { codigo_pedido: { in: posiblesCodigos } };
        }

        const pedido = await prisma.pedido.findFirst({
            where: whereCondition,
            include: {
                cliente: {
                    include: { usuario: { select: { telefono: true } } }
                },
                direccion_entrega: true,
                pago: { orderBy: { id_pago: 'desc' } },
                intercambio_envases: true,
                detalle_pedido: {
                    include: { producto: true }
                }
            }
        });

        if (!pedido) {
            const error = new Error(`El pedido ${raw} no fue encontrado`);
            error.statusCode = 404;
            throw error;
        }

        // Control de acceso anti-IDOR: los clientes B2B solo pueden ver sus propios pedidos
        if (rolUsuario === 'CLIENTE_B2B' && pedido.id_cliente !== idCliente) {
            const error = new Error('No tiene permisos para acceder a este pedido');
            error.statusCode = 403;
            throw error;
        }

        const formateado = this.formatearPedidoParaCliente(
            colocarPagoPrimero(pedido, METODOS_DIGITALES, ESTADOS_POR_VALIDAR)
        );
        if (formateado?.voucherUrl) {
            formateado.voucherUrl = await resolverUrlComprobante(formateado.voucherUrl);
        }
        return formateado;
    }

    /**
     * Obtiene el contexto comercial completo del cliente autenticado para el asistente de pedido
     * @param {number} idCliente
     * @param {number} idUsuario
     */
    async obtenerContextoCliente(idCliente, idUsuario) {
        const cliente = await prisma.cliente.findUnique({
            where: { id_cliente: idCliente },
            include: {
                usuario: {
                    select: {
                        id_usuario: true,
                        nombre_completo: true,
                        telefono: true,
                        email: true
                    }
                },
                direccion_entrega: {
                    orderBy: [
                        { es_principal: 'desc' },
                        { id_direccion: 'asc' }
                    ]
                }
            }
        });

        if (!cliente) {
            const error = new Error('Cliente no encontrado en el sistema');
            error.statusCode = 404;
            throw error;
        }

        // Consultar conteo de pedidos entregados y pendientes en la base de datos
        const [pedidosEntregadosCount, pedidosPendientesCount] = await Promise.all([
            prisma.pedido.count({
                where: {
                    id_cliente: idCliente,
                    estado_pedido: 'Entregado'
                }
            }),
            prisma.pedido.count({
                where: {
                    id_cliente: idCliente,
                    estado_pedido: 'Pendiente'
                }
            })
        ]);

        // Último pedido para referencia
        const ultimoPedido = await prisma.pedido.findFirst({
            where: { id_cliente: idCliente },
            orderBy: { fecha_emision: 'desc' },
            include: {
                cliente: { include: { usuario: true } },
                direccion_entrega: true,
                detalle_pedido: { include: { producto: true } },
                pago: true,
                intercambio_envases: true
            }
        });

        const direccionPrincipal = cliente.direccion_entrega?.find(d => d.es_principal) || cliente.direccion_entrega?.[0] || null;

        return {
            cliente: {
                id_cliente: cliente.id_cliente,
                razon_social: cliente.razon_social,
                contacto_encargado: cliente.contacto_encargado,
                numero_documento: cliente.numero_documento,
                tipo_documento: cliente.tipo_documento,
                saldo_envases_custodia: cliente.saldo_envases_custodia,
                saldo_recargas_bonificacion: cliente.saldo_recargas_bonificacion ?? 0,
                telefono: cliente.usuario?.telefono || '',
                email: cliente.usuario?.email || '',
                nombre_completo: cliente.usuario?.nombre_completo || ''
            },
            direcciones: cliente.direccion_entrega || [],
            direccionPrincipal,
            tienePedidoEntregado: pedidosEntregadosCount > 0,
            pedidosEntregadosCount,
            pedidosPendientesCount,
            limitePedidosPendientes: MAX_PEDIDOS_PENDIENTES_CLIENTE,
            ultimoPedido: ultimoPedido ? this.formatearPedidoParaCliente(ultimoPedido) : null,
            tarifas: obtenerTarifasVigentes()
        };
    }

    /**
     * Guarda o actualiza la dirección de entrega de un cliente B2B
     * @param {number} idCliente
     * @param {Object} data
     */
    async guardarDireccion(idCliente, { idDireccion, direccionTexto, referencia, distrito = 'Chimbote' }) {
        if (idDireccion) {
            const dirExiste = await prisma.direccion_entrega.findFirst({
                where: { id_direccion: Number(idDireccion), id_cliente: idCliente }
            });
            if (dirExiste) {
                return await prisma.direccion_entrega.update({
                    where: { id_direccion: Number(idDireccion) },
                    data: {
                        direccion_texto: direccionTexto.trim(),
                        referencia: referencia ? referencia.trim() : null,
                        distrito: distrito.trim()
                    }
                });
            }
        }

        const principalExistente = await prisma.direccion_entrega.findFirst({
            where: { id_cliente: idCliente, es_principal: true }
        });

        if (principalExistente) {
            return await prisma.direccion_entrega.update({
                where: { id_direccion: principalExistente.id_direccion },
                data: {
                    direccion_texto: direccionTexto.trim(),
                    referencia: referencia ? referencia.trim() : null,
                    distrito: distrito.trim()
                }
            });
        }

        return await prisma.direccion_entrega.create({
            data: {
                id_cliente: idCliente,
                direccion_texto: direccionTexto.trim(),
                referencia: referencia ? referencia.trim() : null,
                distrito: distrito.trim(),
                es_principal: true
            }
        });
    }

    /**
     * Crea un nuevo pedido para el cliente autenticado
     * Realiza validación de existencias, cálculo y transacción atómica en Prisma
     */
    async crearPedido({ idCliente, data }) {
        const {
            cantidad,
            envasesNuevos = 0,
            envasesVacios,
            metodoPago = 'Yape',
            turnoEntrega = 'Mañana, 8:00 a 13:00',
            idDireccion,
            direccionTexto,
            referencia,
            observaciones
        } = data;

        // 1. Obtener productos activos en paralelo
        const [prodRecarga, prodEnvase] = await Promise.all([
            prisma.producto.findFirst({
                where: { codigo_producto: 'BID-20L-PUR', estado_activo: true }
            }),
            prisma.producto.findFirst({
                where: { codigo_producto: 'ENV-20L-VACIO', estado_activo: true }
            })
        ]);

        if (!prodRecarga) {
            const error = new Error('El producto de recarga de 20L no está configurado en el catálogo');
            error.statusCode = 500;
            throw error;
        }

        // 2. Obtener dirección de entrega
        let direccionId = idDireccion;
        if (direccionId) {
            const dirValida = await prisma.direccion_entrega.findFirst({
                where: { id_direccion: Number(direccionId), id_cliente: idCliente }
            });
            if (!dirValida) {
                direccionId = null;
            }
        }

        if (!direccionId) {
            const dirPrincipal = await prisma.direccion_entrega.findFirst({
                where: { id_cliente: idCliente, es_principal: true }
            });
            if (dirPrincipal) {
                direccionId = dirPrincipal.id_direccion;
                if (direccionTexto && direccionTexto.trim() !== dirPrincipal.direccion_texto) {
                    await prisma.direccion_entrega.update({
                        where: { id_direccion: dirPrincipal.id_direccion },
                        data: {
                            direccion_texto: direccionTexto.trim(),
                            referencia: referencia ? referencia.trim() : dirPrincipal.referencia
                        }
                    });
                }
            } else {
                const dirCualquiera = await prisma.direccion_entrega.findFirst({
                    where: { id_cliente: idCliente }
                });
                if (dirCualquiera) {
                    direccionId = dirCualquiera.id_direccion;
                } else if (direccionTexto && direccionTexto.trim().length >= 3) {
                    const nueva = await prisma.direccion_entrega.create({
                        data: {
                            id_cliente: idCliente,
                            direccion_texto: direccionTexto.trim(),
                            referencia: referencia ? referencia.trim() : null,
                            distrito: 'Chimbote',
                            es_principal: true
                        }
                    });
                    direccionId = nueva.id_direccion;
                } else {
                    // Resguardo de resiliencia: auto-crea dirección comercial para cliente nuevo si aún no tenía
                    const nueva = await prisma.direccion_entrega.create({
                        data: {
                            id_cliente: idCliente,
                            direccion_texto: 'Chimbote, Áncash (Local comercial)',
                            referencia: 'Punto de entrega comercial',
                            distrito: 'Chimbote',
                            es_principal: true
                        }
                    });
                    direccionId = nueva.id_direccion;
                }
            }
        }

        const observacionesLimpias = observaciones
            ? observaciones.replace(/<[^>]*>?/gm, '').trim().slice(0, 300)
            : null;
        const fechaProgramada = new Date(Date.now() + 24 * 3600 * 1000);

        // 3–6. Cálculo modular de tarifas/bonificaciones y creación atómica en transacción
        const nuevoPedido = await prisma.$transaction(async (tx) => {
            const filasCliente = await tx.$queryRaw`
                SELECT id_cliente, saldo_recargas_bonificacion
                FROM public.cliente
                WHERE id_cliente = ${idCliente}
                FOR UPDATE
            `;
            if (!Array.isArray(filasCliente) || filasCliente.length === 0) {
                const error = new Error('Cliente no encontrado en el sistema');
                error.statusCode = 404;
                throw error;
            }

            const pedidosPendientes = await tx.pedido.count({
                where: {
                    id_cliente: idCliente,
                    estado_pedido: 'Pendiente'
                }
            });

            if (pedidosPendientes >= MAX_PEDIDOS_PENDIENTES_CLIENTE) {
                const error = new Error(
                    `Ya tienes ${pedidosPendientes} pedidos pendientes. Completa o cancela uno antes de crear otro.`
                );
                error.statusCode = 409;
                throw error;
            }

            const saldoBonificacionDisponible = Number(filasCliente[0].saldo_recargas_bonificacion ?? 0);
            const cotizacion = calcularCotizacionPedido({
                cantidad,
                envasesNuevos,
                envasesVacios,
                saldoBonificacionDisponible
            });

            if (isNaN(cotizacion.montoTotal) || cotizacion.montoTotal < 20 || cotizacion.montoTotal > 15000) {
                const error = new Error('El importe total calculado es inválido para el pedido comercial');
                error.statusCode = 400;
                throw error;
            }

            // Generación segura y rápida del código correlativo #SL-XXXX sin múltiples viajes de red
            let correlativoNum = 1001;
            if (typeof tx.pedido.findFirst === 'function') {
                const ultimoPedido = await tx.pedido.findFirst({
                    orderBy: { id_pedido: 'desc' },
                    select: { id_pedido: true, codigo_pedido: true }
                });
                const matchCodigo = ultimoPedido?.codigo_pedido?.match(/(\d+)$/);
                const numUltimoCodigo = matchCodigo ? Number(matchCodigo[1]) : 0;
                const numPorId = ultimoPedido?.id_pedido ? ultimoPedido.id_pedido + 1000 : 1000;
                correlativoNum = Math.max(1001, numUltimoCodigo + 1, numPorId + 1);
            } else {
                const countPedidos = await tx.pedido.count();
                correlativoNum = countPedidos + 1001;
            }
            let codigoPedido = `#SL-${String(correlativoNum).padStart(4, '0')}`;
            let existe = await tx.pedido.findUnique({ where: { codigo_pedido: codigoPedido } });
            while (existe) {
                correlativoNum++;
                codigoPedido = `#SL-${String(correlativoNum).padStart(4, '0')}`;
                existe = await tx.pedido.findUnique({ where: { codigo_pedido: codigoPedido } });
            }

            // Actualizar saldo acumulado de recargas extra del cliente
            await tx.cliente.update({
                where: { id_cliente: idCliente },
                data: { saldo_recargas_bonificacion: cotizacion.nuevoSaldoBonificacion }
            });

            return tx.pedido.create({
                data: {
                    codigo_pedido: codigoPedido,
                    id_cliente: idCliente,
                    id_direccion: direccionId,
                    fecha_emision: new Date(),
                    fecha_programada: fechaProgramada,
                    turno_entrega: turnoEntrega,
                    monto_total: cotizacion.montoTotal,
                    estado_pedido: 'Pendiente',
                    observaciones: observacionesLimpias,
                    detalle_pedido: {
                        create: [
                            {
                                id_producto: prodRecarga.id_producto,
                                cantidad: cantidad,
                                precio_unitario: cotizacion.precioRecargaUnitario
                            },
                            ...(envasesNuevos > 0 && prodEnvase ? [{
                                id_producto: prodEnvase.id_producto,
                                cantidad: envasesNuevos,
                                precio_unitario: cotizacion.precioEnvaseUnitario
                            }] : [])
                        ]
                    },
                    pago: {
                        create: {
                            monto_pagado: cotizacion.montoTotal,
                            metodo_pago: metodoPago,
                            estado_pago: 'Pendiente'
                        }
                    },
                    intercambio_envases: {
                        create: {
                            bidones_entregados_llenos: cotizacion.bidonesEntregadosLlenos,
                            bidones_recibidos_vacios: 0,
                            bidones_nuevos_comprados: envasesNuevos,
                            diferencia_canje: cotizacion.envasesVacios,
                            bonificacion_recargas_entregadas: cotizacion.bonificacionesEntregadasAhora,
                            bonificacion_recargas_guardadas: cotizacion.nuevoSaldoBonificacion
                        }
                    }
                },
                include: {
                    cliente: {
                        include: { usuario: true }
                    },
                    direccion_entrega: true,
                    pago: true,
                    intercambio_envases: true,
                    detalle_pedido: {
                        include: { producto: true }
                    }
                }
            });
        }, { maxWait: 10000, timeout: 20000 });

        return this.formatearPedidoParaCliente(nuevoPedido);
    }

    /**
     * Permite al cliente dueño cancelar un pedido mientras permanezca en estado 'Pendiente'
     * y sin pago validado, revirtiendo de forma atómica el saldo de recargas extra.
     */
    async cancelarPedidoCliente(idPedido, idCliente, { motivo } = {}) {
        const pedidoIdNum = Number(idPedido);
        if (!Number.isInteger(pedidoIdNum) || pedidoIdNum <= 0) {
            const error = new Error('ID de pedido inválido');
            error.statusCode = 400;
            throw error;
        }

        if (!idCliente) {
            const error = new Error('Solo clientes B2B registrados pueden cancelar pedidos');
            error.statusCode = 403;
            throw error;
        }

        const motivoLimpio = motivo
            ? motivo.replace(/<[^>]*>?/gm, '').trim().slice(0, 200)
            : '';

        const cancelado = await prisma.$transaction(async (tx) => {
            const filasCliente = await tx.$queryRaw`
                SELECT id_cliente, saldo_recargas_bonificacion
                FROM public.cliente
                WHERE id_cliente = ${idCliente}
                FOR UPDATE
            `;
            if (!Array.isArray(filasCliente) || filasCliente.length === 0) {
                const error = new Error('Cliente no encontrado en el sistema');
                error.statusCode = 404;
                throw error;
            }

            const pedido = await tx.pedido.findUnique({
                where: { id_pedido: pedidoIdNum },
                include: {
                    pago: true,
                    intercambio_envases: true,
                    detalle_pedido: { include: { producto: true } }
                }
            });

            if (!pedido) {
                const error = new Error('Pedido no encontrado');
                error.statusCode = 404;
                throw error;
            }

            if (pedido.id_cliente !== idCliente) {
                const error = new Error('No tienes permiso para cancelar un pedido de otro cliente');
                error.statusCode = 403;
                throw error;
            }

            if (pedido.estado_pedido !== 'Pendiente') {
                const error = new Error(
                    `No se puede cancelar porque el pedido ya está en estado '${pedido.estado_pedido}'`
                );
                error.statusCode = 409;
                throw error;
            }

            if (Array.isArray(pedido.pago) && pedido.pago.some(p => p.estado_pago === 'Validado')) {
                const error = new Error('El pago de este pedido ya fue validado; comunícate con planta para anularlo');
                error.statusCode = 409;
                throw error;
            }

            const notaCancelacion = motivoLimpio
                ? `Cancelado por cliente: ${motivoLimpio}`
                : 'Cancelado por el cliente';
            const obsActualizada = (
                pedido.observaciones ? `${pedido.observaciones} | ${notaCancelacion}` : notaCancelacion
            ).slice(0, 300);

            const actualizado = await tx.pedido.updateMany({
                where: {
                    id_pedido: pedidoIdNum,
                    id_cliente: idCliente,
                    estado_pedido: 'Pendiente'
                },
                data: {
                    estado_pedido: 'Cancelado',
                    observaciones: obsActualizada,
                    fecha_actualizacion: new Date()
                }
            });

            if (actualizado.count !== 1) {
                const error = new Error('El pedido cambió de estado y no pudo cancelarse');
                error.statusCode = 409;
                throw error;
            }

            const detRecarga = (pedido.detalle_pedido || []).find(
                d => String(d.producto?.codigo_producto || '').includes('PUR') || d.producto?.es_retornable
            ) || pedido.detalle_pedido?.[0];
            const cantidadPagada = Number(detRecarga?.cantidad || 0);

            if (cantidadPagada >= 5) {
                const nuevoSaldo = calcularSaldoBonificacionTrasCancelacion({
                    saldoActual: Number(filasCliente[0].saldo_recargas_bonificacion ?? 0),
                    cantidadPagada,
                    bonificacionEntregada: pedido.intercambio_envases?.bonificacion_recargas_entregadas ?? 0
                });

                await tx.cliente.update({
                    where: { id_cliente: idCliente },
                    data: { saldo_recargas_bonificacion: nuevoSaldo }
                });
            }

            return tx.pedido.findUnique({
                where: { id_pedido: pedidoIdNum },
                include: {
                    cliente: { include: { usuario: true } },
                    direccion_entrega: true,
                    pago: true,
                    intercambio_envases: true,
                    detalle_pedido: { include: { producto: true } }
                }
            });
        }, { maxWait: 10000, timeout: 20000 });

        return this.formatearPedidoParaCliente(cancelado);
    }

    /**
     * Permite al cliente registrar el código de operación o comprobante de pago digital
     */
    async registrarComprobante(idPedido, idCliente, { codigoOperacion, voucherUrl }) {
        const pedidoIdNum = Number(idPedido);
        if (!Number.isInteger(pedidoIdNum) || pedidoIdNum <= 0) {
            const error = new Error('ID de pedido inválido');
            error.statusCode = 400;
            throw error;
        }

        const pedido = await prisma.pedido.findUnique({
            where: { id_pedido: pedidoIdNum },
            include: { pago: true }
        });

        if (!pedido) {
            const error = new Error('Pedido no encontrado');
            error.statusCode = 404;
            throw error;
        }

        if (pedido.id_cliente !== idCliente) {
            const error = new Error('No tiene permisos para modificar este pedido');
            error.statusCode = 403;
            throw error;
        }

        if (['Cancelado', 'Entregado', 'En Ruta', 'Aprobado'].includes(pedido.estado_pedido)) {
            const error = new Error(`No se puede modificar el comprobante porque el pedido ya se encuentra en estado '${pedido.estado_pedido}'`);
            error.statusCode = 409;
            throw error;
        }

        if (pedido.pago.length === 0) {
            const error = new Error('No se encontró registro de pago asociado a este pedido');
            error.statusCode = 400;
            throw error;
        }

        const pagoValidado = pedido.pago.find(p => p.estado_pago === 'Validado');
        if (pagoValidado && !pedido.pago.some(p => ['Pendiente', 'Observado', 'Rechazado'].includes(p.estado_pago))) {
            const error = new Error('El pago de este pedido ya fue validado y no puede modificarse');
            error.statusCode = 409;
            throw error;
        }

        const pagoDigitalReenviable = seleccionarPagoDigital(pedido.pago, METODOS_DIGITALES, ['Pendiente', 'Observado', 'Rechazado']);
        if (!pagoDigitalReenviable) {
            const tieneDigital = pedido.pago.some(p => METODOS_DIGITALES.includes(p.metodo_pago));
            const error = new Error(
                tieneDigital
                    ? 'No se identificó un único comprobante digital editable para este pedido'
                    : 'Este pedido no corresponde a un método de pago digital (Yape, Plin o Transferencia)'
            );
            error.statusCode = tieneDigital ? 409 : 400;
            throw error;
        }

        const actualizado = await prisma.pago.updateMany({
            where: {
                id_pago: pagoDigitalReenviable.id_pago,
                estado_pago: { in: ['Pendiente', 'Observado', 'Rechazado'] }
            },
            data: {
                ...(codigoOperacion ? { codigo_operacion: codigoOperacion } : {}),
                ...(voucherUrl ? { voucher_url: voucherUrl } : {}),
                estado_pago: 'Pendiente', // Revertir a Pendiente si estaba Rechazado para re-evaluación
                id_usuario_validador: null,
                id_caja_turno: null,
                fecha_pago: new Date()
            }
        });

        if (actualizado.count !== 1) {
            const error = new Error('El comprobante ya fue validado o procesado y no puede modificarse');
            error.statusCode = 409;
            throw error;
        }

        const pagoActualizado = await prisma.pago.findUnique({
            where: { id_pago: pagoDigitalReenviable.id_pago }
        });

        const urlFirmada = await resolverUrlComprobante(pagoActualizado.voucher_url);
        return {
            success: true,
            message: 'Comprobante registrado exitosamente. La planta validará la transferencia.',
            pago: {
                ...pagoActualizado,
                voucher_url: urlFirmada,
                voucherUrl: urlFirmada,
                codigoOperacion: pagoActualizado.codigo_operacion || ''
            }
        };
    }

    /**
     * Sube una captura comprimida al bucket privado y la enlaza al pago digital del pedido.
     */
    async subirArchivoComprobante(idPedido, idCliente, { buffer, mimeType, codigoOperacion }) {
        const pedidoIdNum = Number(idPedido);
        if (!Number.isInteger(pedidoIdNum) || pedidoIdNum <= 0) {
            const error = new Error('ID de pedido inválido');
            error.statusCode = 400;
            throw error;
        }

        const pedido = await prisma.pedido.findUnique({
            where: { id_pedido: pedidoIdNum },
            include: { pago: true }
        });

        if (!pedido) {
            const error = new Error('Pedido no encontrado');
            error.statusCode = 404;
            throw error;
        }

        if (pedido.id_cliente !== idCliente) {
            const error = new Error('No tienes permiso para modificar un pedido ajeno');
            error.statusCode = 403;
            throw error;
        }

        if (['Cancelado', 'Entregado', 'En Ruta', 'Aprobado'].includes(pedido.estado_pedido)) {
            const error = new Error(`No se puede modificar el comprobante porque el pedido ya se encuentra en estado '${pedido.estado_pedido}'`);
            error.statusCode = 409;
            throw error;
        }

        const pagoValidado = pedido.pago.find(p => p.estado_pago === 'Validado');
        if (pagoValidado && !pedido.pago.some(p => ['Pendiente', 'Observado', 'Rechazado'].includes(p.estado_pago))) {
            const error = new Error('El pago de este pedido ya fue validado y no puede modificarse');
            error.statusCode = 409;
            throw error;
        }

        const pagoDigitalReenviable = seleccionarPagoDigital(pedido.pago, METODOS_DIGITALES, ['Pendiente', 'Observado', 'Rechazado']);
        if (!pagoDigitalReenviable) {
            const error = new Error('No se identificó un comprobante digital editable para este pedido');
            error.statusCode = 409;
            throw error;
        }

        const storagePath = await subirComprobanteStorage({
            idPedido: pedidoIdNum,
            buffer,
            mimeType
        });

        const codigoLimpio = typeof codigoOperacion === 'string'
            ? codigoOperacion.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 50)
            : '';

        const actualizado = await prisma.pago.updateMany({
            where: {
                id_pago: pagoDigitalReenviable.id_pago,
                estado_pago: { in: ['Pendiente', 'Observado', 'Rechazado'] }
            },
            data: {
                voucher_url: storagePath,
                ...(codigoLimpio.length >= 4 ? { codigo_operacion: codigoLimpio } : {}),
                estado_pago: 'Pendiente',
                id_usuario_validador: null,
                id_caja_turno: null,
                fecha_pago: new Date()
            }
        });

        if (actualizado.count !== 1) {
            const error = new Error('El comprobante ya fue validado o procesado y no puede modificarse');
            error.statusCode = 409;
            throw error;
        }

        const pagoActualizado = await prisma.pago.findUnique({
            where: { id_pago: pagoDigitalReenviable.id_pago }
        });

        const urlFirmada = await resolverUrlComprobante(pagoActualizado.voucher_url);
        return {
            success: true,
            message: 'Captura enviada correctamente. Caja verificará tu pago.',
            pago: {
                ...pagoActualizado,
                voucher_url: urlFirmada,
                voucherUrl: urlFirmada,
                codigoOperacion: pagoActualizado.codigo_operacion || ''
            }
        };
    }

    /**
     * Consulta pedidos con pagos digitales pendientes de validación
     * Accesible por personal de planta (CAJERO, ADMINISTRADOR, SUPERVISOR_PLANTA)
     */
    async obtenerPedidosPendientesValidacion() {
        const pedidos = await prisma.pedido.findMany({
            where: {
                estado_pedido: { notIn: ['Cancelado', 'Entregado'] },
                pago: {
                    some: {
                        estado_pago: { in: ESTADOS_POR_VALIDAR },
                        metodo_pago: { in: METODOS_DIGITALES }
                    }
                }
            },
            include: {
                cliente: {
                    include: { usuario: true }
                },
                direccion_entrega: true,
                pago: {
                    include: {
                        usuario: {
                            select: { id_usuario: true, nombre_completo: true }
                        },
                        caja_turno: true
                    }
                },
                intercambio_envases: true,
                detalle_pedido: {
                    include: { producto: true }
                },
                parada_ruta: {
                    where: {
                        hoja_ruta: {
                            estado_ruta: { in: ['Planificada', 'En Despacho', 'Completada'] }
                        }
                    },
                    include: {
                        hoja_ruta: {
                            select: {
                                fecha_despacho: true,
                                turno_despacho: true,
                                estado_ruta: true
                            }
                        }
                    },
                    orderBy: { id_parada: 'desc' },
                    take: 1
                }
            },
            orderBy: { fecha_emision: 'desc' },
            take: 200
        });

        const formateados = await resolverUrlsComprobantesEnPedidos(
            pedidos.map(p => this.formatearPedidoParaCliente(colocarPagoPrimero(p, METODOS_DIGITALES, ESTADOS_POR_VALIDAR)))
        );

        return {
            total: formateados.length,
            pedidos: formateados
        };
    }

    /**
     * Consulta pedidos con pagos digitales aprobados / validados
     * Admite filtros opcionales de fecha, turno o turno de caja específico
     */
    async obtenerPedidosValidados({ fecha, turno, idCajaTurno, limit = 50, offset = 0 } = {}) {
        const whereConditions = {
            pago: {
                some: {
                    estado_pago: 'Validado',
                    metodo_pago: { in: METODOS_DIGITALES }
                }
            }
        };

        // Filtro por fecha de validación/pago en jornada civil de Lima (UTC-5)
        if (fecha) {
            const fechaInicio = new Date(`${fecha}T05:00:00.000Z`);
            const fechaFin = new Date(fechaInicio.getTime() + 86400000);
            whereConditions.pago.some.fecha_pago = {
                gte: fechaInicio,
                lt: fechaFin
            };
        }

        // Filtro por turno de entrega del pedido
        if (turno) {
            whereConditions.turno_entrega = {
                contains: turno,
                mode: 'insensitive'
            };
        }

        // Filtro por id_caja_turno asignado al pago
        if (idCajaTurno) {
            whereConditions.pago.some.id_caja_turno = Number(idCajaTurno);
        }

        const [pedidos, total] = await Promise.all([
            prisma.pedido.findMany({
                where: whereConditions,
                include: {
                    cliente: {
                        include: { usuario: true }
                    },
                    direccion_entrega: true,
                    pago: {
                        include: {
                            usuario: {
                                select: { id_usuario: true, nombre_completo: true }
                            },
                            caja_turno: true
                        }
                    },
                    intercambio_envases: true,
                    detalle_pedido: {
                        include: { producto: true }
                    }
                },
                orderBy: { fecha_emision: 'desc' },
                take: Math.min(Number(limit) || 50, 100),
                skip: Number(offset) || 0
            }),
            prisma.pedido.count({ where: whereConditions })
        ]);

        const formateados = await resolverUrlsComprobantesEnPedidos(
            pedidos.map(p => this.formatearPedidoParaCliente(colocarPagoPrimero(p, METODOS_DIGITALES, ['Validado'])))
        );

        return {
            total,
            pedidos: formateados
        };
    }

    /**
     * Valida el pago desde el módulo de caja / planta y aprueba el pedido
     * Registra validador, OP, turno activo y transiciona el pedido a 'Aprobado' en una transacción Prisma
     */
    async validarPagoPlanta(idPedido, idUsuarioValidador, { codigoOperacion, idCajaTurno, observaciones } = {}) {
        const esNumero = !isNaN(Number(idPedido));
        const whereCond = esNumero
            ? { id_pedido: Number(idPedido) }
            : { codigo_pedido: String(idPedido).trim() };

        const pedido = await prisma.pedido.findFirst({
            where: whereCond,
            include: {
                pago: true,
                cliente: { include: { usuario: true } }
            }
        });

        if (!pedido) {
            const error = new Error(`El pedido ${idPedido} no fue encontrado`);
            error.statusCode = 404;
            throw error;
        }

        // Validación de estado del pedido
        if (['Cancelado', 'Entregado'].includes(pedido.estado_pedido)) {
            const error = new Error(`No se puede validar el pago: El pedido #${pedido.codigo_pedido} ya se encuentra '${pedido.estado_pedido}'`);
            error.statusCode = 400;
            throw error;
        }

        if (!pedido.pago || pedido.pago.length === 0) {
            const error = new Error(`El pedido #${pedido.codigo_pedido} no cuenta con un registro de pago asociado`);
            error.statusCode = 400;
            throw error;
        }

        let pagoPrincipal = seleccionarPagoDigital(pedido.pago, METODOS_DIGITALES, ESTADOS_POR_VALIDAR);
        if (!pagoPrincipal) {
            const pagoValidado = pedido.pago.find(
                p => METODOS_DIGITALES.includes(p.metodo_pago) && p.estado_pago === 'Validado'
            );
            const hayDigitalesPendientes = pedido.pago.some(
                p => METODOS_DIGITALES.includes(p.metodo_pago) && ESTADOS_POR_VALIDAR.includes(p.estado_pago)
            );
            if (pagoValidado && !hayDigitalesPendientes) {
                const error = new Error(`Validación duplicada: El pago del pedido #${pedido.codigo_pedido} ya fue validado previamente (Código OP: #${pagoValidado.codigo_operacion || 'S/N'}, Validador ID: ${pagoValidado.id_usuario_validador || 'N/A'})`);
                error.statusCode = 409;
                throw error;
            }
            const tieneMetodoDigital = pedido.pago.some(p => METODOS_DIGITALES.includes(p.metodo_pago));
            if (!tieneMetodoDigital) {
                const metodoActual = pedido.pago[0]?.metodo_pago || 'Desconocido';
                const error = new Error(`El método de pago es '${metodoActual}'. La validación digital de comprobantes en caja aplica únicamente a pagos por Yape, Plin o Transferencia bancaria`);
                error.statusCode = 400;
                throw error;
            }
            const error = new Error('No se identificó un único pago digital pendiente para este pedido. Actualiza la bandeja o revisa sus comprobantes.');
            error.statusCode = 409;
            throw error;
        }

        // Alineado con uq_una_caja_abierta_global (Caja Única de Planta):
        // cualquier operador autorizado (CAJERO, SUPERVISOR_PLANTA, ADMINISTRADOR) acredita al turno global abierto.
        let turnoActivo = null;
        if (idCajaTurno) {
            turnoActivo = await prisma.caja_turno.findFirst({
                where: {
                    id_caja_turno: Number(idCajaTurno),
                    estado_caja: 'Abierta'
                }
            });
            if (!turnoActivo) {
                const error = new Error('El turno indicado no se encuentra abierto en caja');
                error.statusCode = 403;
                throw error;
            }
        } else {
            turnoActivo = await prisma.caja_turno.findFirst({
                where: { estado_caja: 'Abierta' },
                orderBy: { fecha_apertura: 'desc' }
            });
        }

        const idTurnoAsignado = turnoActivo ? turnoActivo.id_caja_turno : null;
        // Nunca inventar referencias bancarias: la operación debe existir y ser verificable.
        const opFinal = codigoOperacion?.trim() || pagoPrincipal.codigo_operacion?.trim();
        if (!opFinal) {
            const error = new Error('Ingresa el código de operación real del pago antes de validarlo');
            error.statusCode = 400;
            throw error;
        }

        // Transacción atómica en Prisma
        const resultadoTx = await prisma.$transaction(async (tx) => {
            if (typeof tx.pago?.findFirst === 'function') {
                const duplicado = await tx.pago.findFirst({
                    where: {
                        estado_pago: 'Validado',
                        metodo_pago: pagoPrincipal.metodo_pago,
                        id_pago: { not: pagoPrincipal.id_pago },
                        codigo_operacion: { equals: opFinal, mode: 'insensitive' }
                    },
                    select: { id_pago: true }
                });
                if (duplicado) {
                    const error = new Error(`Código de operación duplicado: "${opFinal}" ya fue validado en otro pago vía ${pagoPrincipal.metodo_pago}.`);
                    error.statusCode = 409;
                    throw error;
                }
            }

            // 1. Actualizar el pago a Validado con el validador, OP y turno
            // Escritura condicional: evita duplicar el abono en caja si dos cajeros confirman a la vez.
            const aplicado = await tx.pago.updateMany({
                where: {
                    id_pago: pagoPrincipal.id_pago,
                    estado_pago: { in: ['Pendiente', 'Observado'] }
                },
                data: {
                    estado_pago: 'Validado',
                    id_usuario_validador: idUsuarioValidador,
                    id_caja_turno: idTurnoAsignado,
                    codigo_operacion: opFinal,
                    fecha_pago: new Date()
                }
            });
            if (aplicado.count !== 1) {
                const error = new Error('El comprobante ya fue procesado por otro operador. Actualiza la bandeja.');
                error.statusCode = 409;
                throw error;
            }
            const pagoActualizado = await tx.pago.findUnique({ where: { id_pago: pagoPrincipal.id_pago } });

            // 2. Transicionar el pedido a 'Aprobado' solo si estaba 'Pendiente' (no retroceder 'En Ruta')
            const obsActualizada = observaciones?.trim()
                ? (pedido.observaciones ? `${pedido.observaciones} | ${observaciones.trim()}` : observaciones.trim()).slice(0, 200)
                : pedido.observaciones;

            const nuevoEstadoPedido = pedido.estado_pedido === 'Pendiente' ? 'Aprobado' : pedido.estado_pedido;

            const pedidoAplicado = await tx.pedido.updateMany({
                where: {
                    id_pedido: pedido.id_pedido,
                    estado_pedido: { notIn: ['Cancelado', 'Entregado'] }
                },
                data: {
                    estado_pedido: nuevoEstadoPedido,
                    observaciones: obsActualizada,
                    fecha_actualizacion: new Date()
                }
            });
            if (pedidoAplicado.count !== 1) {
                const error = new Error('El pedido fue cancelado o cerrado antes de completar la validación');
                error.statusCode = 409;
                throw error;
            }

            const pedidoActualizado = await tx.pedido.findUnique({
                where: { id_pedido: pedido.id_pedido },
                include: {
                    cliente: { include: { usuario: true } },
                    direccion_entrega: true,
                    pago: {
                        include: {
                            usuario: { select: { id_usuario: true, nombre_completo: true } },
                            caja_turno: true
                        }
                    },
                    intercambio_envases: true,
                    detalle_pedido: { include: { producto: true } }
                }
            });

            // 3. Si existe un turno abierto, acumular el importe al total_digital_validado usando Decimal exacto
            if (turnoActivo) {
                await tx.caja_turno.update({
                    where: { id_caja_turno: turnoActivo.id_caja_turno },
                    data: {
                        total_digital_validado: {
                            increment: pagoPrincipal.monto_pagado
                        }
                    }
                });
            }

            return {
                pago: pagoActualizado,
                pedido: pedidoActualizado
            };
        }, {
            maxWait: 10000,
            timeout: 25000
        });

        return {
            success: true,
            message: `Pago validado exitosamente con OP #${opFinal}. Pedido #${pedido.codigo_pedido} aprobado para despacho.`,
            data: {
                pago: resultadoTx.pago,
                pedido: this.formatearPedidoParaCliente(resultadoTx.pedido),
                turnoAsignado: turnoActivo ? {
                    id_caja_turno: turnoActivo.id_caja_turno,
                    turno: turnoActivo.turno,
                    id_usuario_cajero: turnoActivo.id_usuario_cajero
                } : null,
                avisoTurno: !turnoActivo
                    ? 'Aviso: No se encontró un turno de caja abierto; el pago fue validado sin asignación a turno de caja.'
                    : null
            }
        };
    }

    /**
     * Rechaza el comprobante de pago digital con motivo obligatorio.
     * No cancela el pedido para permitir que el cliente presente un nuevo voucher/código de operación.
     */
    async rechazarPagoPlanta(idPedido, idUsuarioValidador, { motivo }) {
        if (!motivo || motivo.trim().length < 3) {
            const error = new Error('El motivo del rechazo es obligatorio y debe tener al menos 3 caracteres');
            error.statusCode = 400;
            throw error;
        }

        const esNumero = !isNaN(Number(idPedido));
        const whereCond = esNumero
            ? { id_pedido: Number(idPedido) }
            : { codigo_pedido: String(idPedido).trim() };

        const pedido = await prisma.pedido.findFirst({
            where: whereCond,
            include: {
                pago: true,
                cliente: { include: { usuario: true } }
            }
        });

        if (!pedido) {
            const error = new Error(`El pedido ${idPedido} no fue encontrado`);
            error.statusCode = 404;
            throw error;
        }

        // Validación de estado del pedido
        if (['Cancelado', 'Entregado', 'En Ruta'].includes(pedido.estado_pedido)) {
            const error = new Error(`No se puede rechazar el comprobante: El pedido #${pedido.codigo_pedido} ya se encuentra '${pedido.estado_pedido}'`);
            error.statusCode = 400;
            throw error;
        }

        if (!pedido.pago || pedido.pago.length === 0) {
            const error = new Error(`El pedido #${pedido.codigo_pedido} no cuenta con un registro de pago asociado`);
            error.statusCode = 400;
            throw error;
        }

        const pagoPrincipal = seleccionarPagoDigital(pedido.pago, METODOS_DIGITALES, ESTADOS_POR_VALIDAR);
        if (!pagoPrincipal) {
            const pagoValidado = pedido.pago.find(
                p => METODOS_DIGITALES.includes(p.metodo_pago) && p.estado_pago === 'Validado'
            );
            const hayDigitalesPendientes = pedido.pago.some(
                p => METODOS_DIGITALES.includes(p.metodo_pago) && ESTADOS_POR_VALIDAR.includes(p.estado_pago)
            );
            if (pagoValidado && !hayDigitalesPendientes) {
                const error = new Error(`Operación inválida: El pago del pedido #${pedido.codigo_pedido} ya fue validado y acreditado`);
                error.statusCode = 409;
                throw error;
            }
            const tieneMetodoDigital = pedido.pago.some(p => METODOS_DIGITALES.includes(p.metodo_pago));
            if (!tieneMetodoDigital) {
                const metodoActual = pedido.pago[0]?.metodo_pago || 'Desconocido';
                const error = new Error(`El método de pago es '${metodoActual}'. Solo se pueden rechazar comprobantes digitales (Yape, Plin o Transferencia).`);
                error.statusCode = 400;
                throw error;
            }
            const error = new Error('No se identificó un único pago digital pendiente para este pedido. Actualiza la bandeja o revisa sus comprobantes.');
            error.statusCode = 409;
            throw error;
        }

        // Transacción atómica en Prisma
        const resultadoTx = await prisma.$transaction(async (tx) => {
            // 1. Marcar el pago como Rechazado
            const aplicado = await tx.pago.updateMany({
                where: {
                    id_pago: pagoPrincipal.id_pago,
                    estado_pago: { in: ['Pendiente', 'Observado'] }
                },
                data: {
                    estado_pago: 'Rechazado',
                    id_usuario_validador: idUsuarioValidador
                }
            });
            if (aplicado.count !== 1) {
                const error = new Error('El comprobante ya fue procesado. Actualiza la bandeja.');
                error.statusCode = 409;
                throw error;
            }
            const pagoActualizado = await tx.pago.findUnique({ where: { id_pago: pagoPrincipal.id_pago } });

            // 2. Registrar el motivo en las observaciones del pedido
            // El estado del pedido se mantiene en 'Pendiente' (no se cancela) para permitir reenvío de comprobante
            const notaMotivo = `[Comprobante rechazado: ${motivo.trim()}]`;
            const obsActualizada = pedido.observaciones
                ? `${pedido.observaciones} | ${notaMotivo}`.slice(0, 200)
                : notaMotivo.slice(0, 200);

            const pedidoActualizado = await tx.pedido.update({
                where: { id_pedido: pedido.id_pedido },
                data: {
                    estado_pedido: 'Pendiente',
                    observaciones: obsActualizada,
                    fecha_actualizacion: new Date()
                },
                include: {
                    cliente: { include: { usuario: true } },
                    direccion_entrega: true,
                    pago: true,
                    intercambio_envases: true,
                    detalle_pedido: { include: { producto: true } }
                }
            });

            return {
                pago: pagoActualizado,
                pedido: pedidoActualizado
            };
        }, {
            maxWait: 10000,
            timeout: 25000
        });

        return {
            success: true,
            message: `Comprobante rechazado correctamente: "${motivo.trim()}". El pedido #${pedido.codigo_pedido} se mantiene pendiente para reenvío de comprobante.`,
            data: {
                pago: resultadoTx.pago,
                pedido: this.formatearPedidoParaCliente(resultadoTx.pedido),
                motivoRechazo: motivo.trim()
            }
        };
    }
}

export const pedidosService = new PedidosService();
export default pedidosService;
