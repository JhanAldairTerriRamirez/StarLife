import prisma from '../../config/prisma.js';
import { seleccionarPagoDigital, colocarPagoPrimero, ESTADOS_POR_VALIDAR } from './pagoDigital.utils.js';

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
        // 'pago_por_validar' | 'por_coordinar' | 'programada' | 'en_camino' | 'entregado'
        let estadoNormalizado = 'pago_por_validar';
        const estBD = (p.estado_pedido || '').trim();

        if (estBD === 'Entregado') {
            estadoNormalizado = 'entregado';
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
            total: Number(p.monto_total),
            monto_total: Number(p.monto_total),
            estado: estadoNormalizado,
            estado_pedido_db: p.estado_pedido,
            observaciones: p.observaciones || '',

            // Cantidades
            cantidad: cantidadRecargas,
            envasesComprados: envasesNuevos,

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
                diferenciaCanje: p.intercambio_envases.diferencia_canje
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

        return {
            pedidoActivo: this.formatearPedidoParaCliente(pedidoSeleccionado),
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

        const [pedidos, total] = await Promise.all([
            prisma.pedido.findMany({
                where: {
                    id_cliente: idCliente,
                    estado_pedido: { in: ['Entregado', 'Cancelado'] }
                },
                include: {
                    direccion_entrega: true,
                    pago: true,
                    intercambio_envases: true,
                    detalle_pedido: {
                        include: { producto: true }
                    }
                },
                orderBy: { fecha_emision: 'desc' },
                take: Math.min(Number(limit) || 10, 50),
                skip: Number(offset) || 0
            }),
            prisma.pedido.count({
                where: {
                    id_cliente: idCliente,
                    estado_pedido: { in: ['Entregado', 'Cancelado'] }
                }
            })
        ]);

        return {
            total,
            pedidos: pedidos.map(p => this.formatearPedidoParaCliente(colocarPagoPrimero(p, METODOS_DIGITALES, ESTADOS_POR_VALIDAR)))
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
                    include: { usuario: true }
                },
                direccion_entrega: true,
                pago: true,
                intercambio_envases: true,
                detalle_pedido: {
                    include: { producto: true }
                }
            },
            orderBy: { fecha_emision: 'desc' }
        });

        return pedidos.map(p => this.formatearPedidoParaCliente(p));
    }

    /**
     * Obtiene un pedido por ID o Código garantizando control de acceso (anti-IDOR)
     * @param {string|number} identificador ID o #SL-XXXX
     * @param {number} idCliente ID del cliente que hace la solicitud
     * @param {string} rolUsuario Nombre del rol del usuario
     */
    async obtenerPedidoPorIdentificador(identificador, idCliente, rolUsuario) {
        const esNumero = !isNaN(Number(identificador));
        const whereCondition = esNumero
            ? { id_pedido: Number(identificador) }
            : { codigo_pedido: String(identificador).trim() };

        const pedido = await prisma.pedido.findFirst({
            where: whereCondition,
            include: {
                cliente: true,
                direccion_entrega: true,
                pago: true,
                intercambio_envases: true,
                detalle_pedido: {
                    include: { producto: true }
                }
            }
        });

        if (!pedido) {
            const error = new Error(`El pedido ${identificador} no fue encontrado`);
            error.statusCode = 404;
            throw error;
        }

        // Control de acceso anti-IDOR: los clientes B2B solo pueden ver sus propios pedidos
        if (rolUsuario === 'CLIENTE_B2B' && pedido.id_cliente !== idCliente) {
            const error = new Error('No tiene permisos para acceder a este pedido');
            error.statusCode = 403;
            throw error;
        }

        return this.formatearPedidoParaCliente(pedido);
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

        // Consultar conteo de pedidos entregados auténticos en la base de datos
        const pedidosEntregadosCount = await prisma.pedido.count({
            where: {
                id_cliente: idCliente,
                estado_pedido: 'Entregado'
            }
        });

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
                telefono: cliente.usuario?.telefono || '',
                email: cliente.usuario?.email || '',
                nombre_completo: cliente.usuario?.nombre_completo || ''
            },
            direcciones: cliente.direccion_entrega || [],
            direccionPrincipal,
            tienePedidoEntregado: pedidosEntregadosCount > 0,
            pedidosEntregadosCount,
            ultimoPedido: ultimoPedido ? this.formatearPedidoParaCliente(ultimoPedido) : null,
            tarifas: {
                recarga20L: 8.00,
                envaseNuevo20L: 25.00
            }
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

        // 1. Obtener productos activos
        const prodRecarga = await prisma.producto.findFirst({
            where: { codigo_producto: 'BID-20L-PUR', estado_activo: true }
        });
        const prodEnvase = await prisma.producto.findFirst({
            where: { codigo_producto: 'ENV-20L-VACIO', estado_activo: true }
        });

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

        // 3. Tarifas oficiales de StarLife
        const PRECIO_RECARGA = 8.00; // Tarifa B2B de recarga de 20L
        const PRECIO_ENVASE_NUEVO = 25.00; // Venta de envase físico sin canje

        const subtotalRecargas = cantidad * PRECIO_RECARGA;
        const subtotalEnvases = envasesNuevos * PRECIO_ENVASE_NUEVO;
        const montoTotal = subtotalRecargas + subtotalEnvases;

        // Validación de seguridad para montos y cantidades
        if (isNaN(montoTotal) || montoTotal < 40 || montoTotal > 15000) {
            const error = new Error('El importe total calculado es inválido para el pedido comercial');
            error.statusCode = 400;
            throw error;
        }

        const observacionesLimpias = observaciones
            ? observaciones.replace(/<[^>]*>?/gm, '').trim().slice(0, 300)
            : null;

        // 4. Generación segura y única del código correlativo #SL-XXXX en la base de datos
        const countPedidos = await prisma.pedido.count();
        let correlativoNum = countPedidos + 1001;
        let codigoPedido = `#SL-${String(correlativoNum).padStart(4, '0')}`;
        let existe = await prisma.pedido.findUnique({ where: { codigo_pedido: codigoPedido } });
        while (existe) {
            correlativoNum++;
            codigoPedido = `#SL-${String(correlativoNum).padStart(4, '0')}`;
            existe = await prisma.pedido.findUnique({ where: { codigo_pedido: codigoPedido } });
        }

        // 5. Fecha programada estimada
        const fechaProgramada = new Date(Date.now() + 24 * 3600 * 1000);
        const vaciosDeclarados = envasesVacios !== undefined ? Number(envasesVacios) : Math.max(0, cantidad - envasesNuevos);

        // 6. Creación atómica del pedido con sus relaciones en Prisma
        const nuevoPedido = await prisma.pedido.create({
            data: {
                codigo_pedido: codigoPedido,
                id_cliente: idCliente,
                id_direccion: direccionId,
                fecha_emision: new Date(),
                fecha_programada: fechaProgramada,
                turno_entrega: turnoEntrega,
                monto_total: montoTotal,
                estado_pedido: 'Pendiente',
                observaciones: observacionesLimpias,
                detalle_pedido: {
                    create: [
                        {
                            id_producto: prodRecarga.id_producto,
                            cantidad: cantidad,
                            precio_unitario: PRECIO_RECARGA
                        },
                        ...(envasesNuevos > 0 && prodEnvase ? [{
                            id_producto: prodEnvase.id_producto,
                            cantidad: envasesNuevos,
                            precio_unitario: PRECIO_ENVASE_NUEVO
                        }] : [])
                    ]
                },
                pago: {
                    create: {
                        monto_pagado: montoTotal,
                        metodo_pago: metodoPago,
                        estado_pago: 'Pendiente'
                    }
                },
                intercambio_envases: {
                    create: {
                        bidones_entregados_llenos: cantidad,
                        bidones_recibidos_vacios: 0,
                        bidones_nuevos_comprados: envasesNuevos,
                        diferencia_canje: vaciosDeclarados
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

        return this.formatearPedidoParaCliente(nuevoPedido);
    }

    /**
     * Permite al cliente registrar el código de operación o comprobante de pago digital
     */
    async registrarComprobante(idPedido, idCliente, { codigoOperacion, voucherUrl }) {
        const pedido = await prisma.pedido.findUnique({
            where: { id_pedido: Number(idPedido) },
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

        if (pedido.pago.length === 0) {
            const error = new Error('No se encontró registro de pago asociado a este pedido');
            error.statusCode = 400;
            throw error;
        }

        const idPago = pedido.pago[0].id_pago;
        const pagoActualizado = await prisma.pago.update({
            where: { id_pago: idPago },
            data: {
                ...(codigoOperacion ? { codigo_operacion: codigoOperacion } : {}),
                ...(voucherUrl ? { voucher_url: voucherUrl } : {}),
                estado_pago: 'Pendiente', // Revertir a Pendiente si estaba Rechazado para re-evaluación
                fecha_pago: new Date()
            }
        });

        return {
            success: true,
            message: 'Comprobante registrado exitosamente. La planta validará la transferencia.',
            pago: pagoActualizado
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
                        estado_pago: { in: ['Pendiente', 'Observado'] },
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
                }
            },
            orderBy: { fecha_emision: 'desc' }
        });

        return {
            total: pedidos.length,
            pedidos: pedidos.map(p => this.formatearPedidoParaCliente(colocarPagoPrimero(p, METODOS_DIGITALES, ['Validado'])))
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

        // Filtro por fecha de validación/pago
        if (fecha) {
            const fechaInicio = new Date(`${fecha}T00:00:00.000Z`);
            const fechaFin = new Date(`${fecha}T23:59:59.999Z`);
            whereConditions.pago.some.fecha_pago = {
                gte: fechaInicio,
                lte: fechaFin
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

        return {
            total,
            pedidos: pedidos.map(p => this.formatearPedidoParaCliente(p))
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

        const pagoPrincipal = seleccionarPagoDigital(pedido.pago, METODOS_DIGITALES, ESTADOS_POR_VALIDAR);
        if (!pagoPrincipal) {
            const error = new Error('No se identificó un único pago digital pendiente para este pedido. Actualiza la bandeja o revisa sus comprobantes.');
            error.statusCode = 409;
            throw error;
        }

        // Prevención de validaciones duplicadas
        if (pagoPrincipal.estado_pago === 'Validado') {
            const error = new Error(`Validación duplicada: El pago del pedido #${pedido.codigo_pedido} ya fue validado previamente (Código OP: #${pagoPrincipal.codigo_operacion || 'S/N'}, Validador ID: ${pagoPrincipal.id_usuario_validador || 'N/A'})`);
            error.statusCode = 409;
            throw error;
        }

        // Validación del método de pago digital
        if (!METODOS_DIGITALES.includes(pagoPrincipal.metodo_pago)) {
            const error = new Error(`El método de pago es '${pagoPrincipal.metodo_pago}'. La validación digital de comprobantes en caja aplica únicamente a pagos por Yape, Plin o Transferencia bancaria`);
            error.statusCode = 400;
            throw error;
        }

        // El turno nunca puede atribuirse arbitrariamente a otro cajero.
        // Si no hay turno propio, se valida sin asociarlo y se informa la advertencia.
        let turnoActivo = null;
        if (idCajaTurno) {
            turnoActivo = await prisma.caja_turno.findFirst({
                where: {
                    id_caja_turno: Number(idCajaTurno),
                    id_usuario_cajero: idUsuarioValidador,
                    estado_caja: 'Abierta'
                }
            });
            if (!turnoActivo) {
                const error = new Error('El turno indicado no está abierto o no pertenece al usuario autenticado');
                error.statusCode = 403;
                throw error;
            }
        } else {
            turnoActivo = await prisma.caja_turno.findFirst({
                where: { id_usuario_cajero: idUsuarioValidador, estado_caja: 'Abierta' },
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
        const montoValidado = Number(pagoPrincipal.monto_pagado);

        // Transacción atómica en Prisma
        const resultadoTx = await prisma.$transaction(async (tx) => {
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

            // 2. Transicionar el pedido a 'Aprobado' para autorizar la programación logística
            const obsActualizada = observaciones?.trim()
                ? (pedido.observaciones ? `${pedido.observaciones} | ${observaciones.trim()}` : observaciones.trim()).slice(0, 200)
                : pedido.observaciones;

            const pedidoActualizado = await tx.pedido.update({
                where: { id_pedido: pedido.id_pedido },
                data: {
                    estado_pedido: 'Aprobado',
                    observaciones: obsActualizada,
                    fecha_actualizacion: new Date()
                },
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

            // 3. Si existe un turno abierto, acumular el importe al total_digital_validado
            if (turnoActivo) {
                await tx.caja_turno.update({
                    where: { id_caja_turno: turnoActivo.id_caja_turno },
                    data: {
                        total_digital_validado: {
                            increment: montoValidado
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
        if (['Cancelado', 'Entregado'].includes(pedido.estado_pedido)) {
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
            const error = new Error('No se identificó un único pago digital pendiente para este pedido. Actualiza la bandeja o revisa sus comprobantes.');
            error.statusCode = 409;
            throw error;
        }

        // No se puede rechazar si ya fue validado
        if (pagoPrincipal.estado_pago === 'Validado') {
            const error = new Error(`Operación inválida: El pago del pedido #${pedido.codigo_pedido} ya fue validado y acreditado`);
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
