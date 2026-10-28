import prisma from '../../config/prisma.js';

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
            pedidos: pedidos.map(p => this.formatearPedidoParaCliente(p))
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
     * Valida el pago desde el módulo de caja / planta
     * Requiere rol ADMINISTRADOR, CAJERO o SUPERVISOR_PLANTA
     */
    async validarPagoPlanta(idPedido, idUsuarioValidador, { codigoOperacion }) {
        const pedido = await prisma.pedido.findUnique({
            where: { id_pedido: Number(idPedido) },
            include: { pago: true }
        });

        if (!pedido || pedido.pago.length === 0) {
            const error = new Error('Pedido o pago no encontrado');
            error.statusCode = 404;
            throw error;
        }

        const pago = pedido.pago[0];

        const pagoValidado = await prisma.pago.update({
            where: { id_pago: pago.id_pago },
            data: {
                estado_pago: 'Validado',
                id_usuario_validador: idUsuarioValidador,
                ...(codigoOperacion ? { codigo_operacion: codigoOperacion } : {})
            }
        });

        return {
            success: true,
            message: 'Pago validado exitosamente en caja',
            pago: pagoValidado
        };
    }
}

export const pedidosService = new PedidosService();
export default pedidosService;
