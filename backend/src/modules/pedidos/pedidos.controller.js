import pedidosService from './pedidos.service.js';
import {
    crearPedidoSchema,
    registrarComprobanteSchema,
    validarPagoSchema,
    rechazarPagoSchema,
    consultarValidadosSchema,
    programarEntregaSchema,
    guardarDireccionSchema,
    cancelarPedidoSchema
} from './pedidos.schema.js';

class PedidosController {

    /**
     * GET /api/pedidos/contexto-cliente
     * Obtiene el contexto comercial completo del cliente para el asistente de pedido
     */
    async getContextoCliente(req, res, next) {
        try {
            const idCliente = req.user?.cliente?.id_cliente;
            const idUsuario = req.user?.id_usuario;

            if (!idCliente) {
                return res.status(403).json({
                    success: false,
                    message: 'El usuario autenticado no tiene un perfil de cliente B2B asignado'
                });
            }

            const contexto = await pedidosService.obtenerContextoCliente(idCliente, idUsuario);

            return res.status(200).json({
                success: true,
                data: contexto
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * PUT /api/pedidos/direccion
     * Guarda o actualiza la dirección de entrega del cliente autenticado
     */
    async guardarDireccionCliente(req, res, next) {
        try {
            const idCliente = req.user?.cliente?.id_cliente;

            if (!idCliente) {
                return res.status(403).json({
                    success: false,
                    message: 'El usuario autenticado no tiene un perfil de cliente B2B asignado'
                });
            }

            const parsedData = guardarDireccionSchema.parse(req.body);
            const direccionGuardada = await pedidosService.guardarDireccion(idCliente, parsedData);

            return res.status(200).json({
                success: true,
                message: 'Dirección actualizada con éxito',
                data: direccionGuardada
            });
        } catch (error) {
            if (error.name === 'ZodError') {
                return res.status(400).json({
                    success: false,
                    message: error.errors[0]?.message || 'Datos de dirección inválidos'
                });
            }
            next(error);
        }
    }

    /* GET /api/pedidos/activo
        Obtiene el pedido en curso del cliente autenticado para el banner y tarjetas
     */
    async getPedidoActivo(req, res, next) {
        try {
            const idCliente = req.user?.cliente?.id_cliente;

            if (!idCliente) {
                return res.status(403).json({
                    success: false,
                    message: 'El usuario autenticado no tiene un perfil de cliente B2B asignado'
                });
            }
            const resultado = await pedidosService.obtenerPedidoActivoCliente(idCliente);
            return res.status(200).json({
                success: true,
                data: resultado
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/pedidos/historial
     * Obtiene los pedidos entregados del cliente (para la tabla de pedidos recientes)
     */
    async getHistorial(req, res, next) {
        try {
            const idCliente = req.user?.cliente?.id_cliente;

            if (!idCliente) {
                return res.status(403).json({
                    success: false,
                    message: 'El usuario autenticado no tiene un perfil de cliente B2B asignado'
                });
            }

            const { limit, offset } = req.query;
            const resultado = await pedidosService.obtenerHistorialCliente(idCliente, { limit, offset });

            return res.status(200).json({
                success: true,
                data: resultado
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/pedidos/resumen-panel
     * Endpoint consolidado para cargar el panel de cliente en una sola petición
     */
    async getResumenPanel(req, res, next) {
        try {
            const idCliente = req.user?.cliente?.id_cliente;

            if (!idCliente) {
                return res.status(403).json({
                    success: false,
                    message: 'El usuario autenticado no tiene un perfil de cliente B2B asignado'
                });
            }

            const { limit } = req.query;
            const resultado = await pedidosService.obtenerResumenPanelCliente(idCliente, {
                limit,
                usuarioCliente: req.user
            });

            return res.status(200).json({
                success: true,
                data: resultado
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/pedidos/mis-pedidos
     * Obtiene la totalidad de pedidos del cliente (activos e históricos)
     */
    async getTodosMisPedidos(req, res, next) {
        try {
            const idCliente = req.user?.cliente?.id_cliente;

            if (!idCliente) {
                return res.status(403).json({
                    success: false,
                    message: 'El usuario autenticado no tiene un perfil de cliente B2B asignado'
                });
            }

            const pedidos = await pedidosService.obtenerTodosPedidosCliente(idCliente);

            return res.status(200).json({
                success: true,
                data: pedidos
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/pedidos/:identificador
     * Obtiene un pedido por ID o Código (#SL-XXXX) con protección IDOR
     */
    async getPedidoById(req, res, next) {
        try {
            const { identificador } = req.params;
            const idCliente = req.user?.cliente?.id_cliente;
            const rolUsuario = req.user?.rol?.nombre_rol;

            const pedido = await pedidosService.obtenerPedidoPorIdentificador(
                identificador,
                idCliente,
                rolUsuario
            );

            return res.status(200).json({
                success: true,
                data: pedido
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /api/pedidos
     * Emite un nuevo pedido o recompra habitual para el cliente autenticado
     */
    async crearPedido(req, res, next) {
        try {
            const idCliente = req.user?.cliente?.id_cliente;

            if (!idCliente) {
                return res.status(403).json({
                    success: false,
                    message: 'Solo clientes B2B registrados pueden emitir pedidos'
                });
            }

            // Validación estricta con Zod
            const parsedData = crearPedidoSchema.parse(req.body);

            const nuevoPedido = await pedidosService.crearPedido({
                idCliente,
                data: parsedData
            });

            return res.status(201).json({
                success: true,
                message: 'Pedido registrado con éxito en StarLife',
                data: nuevoPedido
            });
        } catch (error) {
            if (error.name === 'ZodError') {
                return res.status(400).json({
                    success: false,
                    message: 'Error de validación en los datos del pedido',
                    errors: error.errors.map(err => ({
                        campo: err.path.join('.'),
                        mensaje: err.message
                    }))
                });
            }
            next(error);
        }
    }

    /**
     * PATCH /api/pedidos/:id/comprobante
     * Registra código de operación o comprobante de pago por el cliente
     */
    async registrarComprobante(req, res, next) {
        try {
            const { id } = req.params;
            const idCliente = req.user?.cliente?.id_cliente;

            const parsedData = registrarComprobanteSchema.parse(req.body);

            const resultado = await pedidosService.registrarComprobante(id, idCliente, parsedData);

            return res.status(200).json({
                success: true,
                message: resultado.message,
                data: resultado.pago
            });
        } catch (error) {
            if (error.name === 'ZodError') {
                return res.status(400).json({
                    success: false,
                    message: error.errors[0]?.message || 'Datos de comprobante inválidos'
                });
            }
            next(error);
        }
    }

    /**
     * POST /api/pedidos/:id/comprobante/archivo
     * Sube una imagen comprimida de comprobante (WebP/JPEG/PNG <= 750 KB)
     */
    async subirArchivoComprobante(req, res, next) {
        try {
            const { id } = req.params;
            const idCliente = req.user?.cliente?.id_cliente;

            if (!idCliente) {
                return res.status(403).json({
                    success: false,
                    message: 'El usuario autenticado no tiene un perfil de cliente B2B asignado'
                });
            }

            const resultado = await pedidosService.subirArchivoComprobante(id, idCliente, {
                buffer: req.body,
                mimeType: req.headers['content-type'],
                codigoOperacion: req.headers['x-codigo-operacion']
            });

            return res.status(200).json({
                success: true,
                message: resultado.message,
                data: resultado.pago
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * PATCH /api/pedidos/:id/cancelar
     * Cancela un pedido pendiente del cliente autenticado
     */
    async cancelarPedido(req, res, next) {
        try {
            const { id } = req.params;
            const idCliente = req.user?.cliente?.id_cliente;

            if (!idCliente) {
                return res.status(403).json({
                    success: false,
                    message: 'El usuario autenticado no tiene un perfil de cliente B2B asignado'
                });
            }

            const parsedData = cancelarPedidoSchema.parse(req.body || {});
            const pedidoCancelado = await pedidosService.cancelarPedidoCliente(id, idCliente, parsedData);

            return res.status(200).json({
                success: true,
                message: 'Pedido cancelado correctamente',
                data: pedidoCancelado
            });
        } catch (error) {
            if (error.name === 'ZodError') {
                return res.status(400).json({
                    success: false,
                    message: error.errors[0]?.message || 'Datos de cancelación inválidos'
                });
            }
            next(error);
        }
    }

    /**
     * GET /api/pedidos/pendientes-validacion
     * Obtiene los pedidos con pagos digitales por validar para la bandeja de planta/caja
     */
    async getPendientesValidacion(req, res, next) {
        try {
            const resultado = await pedidosService.obtenerPedidosPendientesValidacion();
            return res.status(200).json({
                success: true,
                data: resultado
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/pedidos/validados
     * Consulta pedidos con pagos digitales aprobados, con filtros opcionales de fecha o turno
     */
    async getValidados(req, res, next) {
        try {
            const queryParams = consultarValidadosSchema.parse(req.query);
            const resultado = await pedidosService.obtenerPedidosValidados(queryParams);
            return res.status(200).json({
                success: true,
                data: resultado
            });
        } catch (error) {
            if (error.name === 'ZodError') {
                return res.status(400).json({
                    success: false,
                    message: error.errors[0]?.message || 'Parámetros de consulta inválidos'
                });
            }
            next(error);
        }
    }

    /**
     * PATCH /api/pedidos/:id/validar-pago
     * Validación por personal de planta / cajero (RBAC: CAJERO, ADMINISTRADOR, SUPERVISOR_PLANTA)
     */
    async validarPago(req, res, next) {
        try {
            const { id } = req.params;
            const idUsuarioValidador = req.user?.id_usuario;

            const parsedData = validarPagoSchema.parse(req.body);

            const resultado = await pedidosService.validarPagoPlanta(id, idUsuarioValidador, parsedData);

            return res.status(200).json({
                success: true,
                message: resultado.message,
                data: resultado.data
            });
        } catch (error) {
            if (error.name === 'ZodError') {
                return res.status(400).json({
                    success: false,
                    message: error.errors[0]?.message || 'Datos de validación inválidos'
                });
            }
            next(error);
        }
    }

    /**
     * PATCH /api/pedidos/:id/rechazar-pago
     * Rechazo de comprobante por el personal de caja con motivo obligatorio
     */
    async rechazarPago(req, res, next) {
        try {
            const { id } = req.params;
            const idUsuarioValidador = req.user?.id_usuario;

            const parsedData = rechazarPagoSchema.parse(req.body);

            const resultado = await pedidosService.rechazarPagoPlanta(id, idUsuarioValidador, parsedData);

            return res.status(200).json({
                success: true,
                message: resultado.message,
                data: resultado.data
            });
        } catch (error) {
            if (error.name === 'ZodError') {
                return res.status(400).json({
                    success: false,
                    message: error.errors[0]?.message || 'Datos de rechazo inválidos'
                });
            }
            next(error);
        }
    }
}

export const pedidosController = new PedidosController();
export default pedidosController;
