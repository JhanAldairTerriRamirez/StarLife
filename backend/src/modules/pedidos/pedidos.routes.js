import express, { Router } from 'express';
import pedidosController from './pedidos.controller.js';
import { authenticate, requireRole } from '../../middlewares/auth.middleware.js';

const router = Router();

// Todas las rutas de pedidos exigen sesión autenticada con JWT
router.use(authenticate);

/**
 * @route   GET /api/pedidos/activo
 * @desc    Obtiene el pedido activo en curso del cliente logueado (prioridad: En Ruta > Aprobado > Pendiente)
 * @access  Privado (Cliente B2B)
 */
router.get('/activo', pedidosController.getPedidoActivo);

/**
 * @route   GET /api/pedidos/historial
 * @desc    Obtiene los pedidos entregados del cliente para la tabla de pedidos recientes
 * @access  Privado (Cliente B2B)
 */
router.get('/historial', pedidosController.getHistorial);

/**
 * @route   GET /api/pedidos/mis-pedidos
 * @desc    Obtiene todos los pedidos del cliente
 * @access  Privado (Cliente B2B)
 */
router.get('/mis-pedidos', pedidosController.getTodosMisPedidos);

/**
 * @route   GET /api/pedidos/resumen-panel
 * @desc    Obtiene pedido activo, historial reciente, saldo de bonificaciones y tarifas en una sola consulta
 * @access  Privado (Cliente B2B)
 */
router.get('/resumen-panel', pedidosController.getResumenPanel);

/**
 * @route   GET /api/pedidos/contexto-cliente
 * @desc    Obtiene el contexto comercial completo del cliente B2B para solicitar pedido
 * @access  Privado (Cliente B2B)
 */
router.get('/contexto-cliente', pedidosController.getContextoCliente);

/**
 * @route   PUT /api/pedidos/direccion
 * @desc    Guarda o actualiza la dirección de entrega del cliente B2B
 * @access  Privado (Cliente B2B)
 */
router.put('/direccion', pedidosController.guardarDireccionCliente);

/**
 * @route   GET /api/pedidos/pendientes-validacion
 * @desc    Obtiene los pedidos con pagos digitales por validar para la bandeja de planta/caja
 * @access  Privado (ADMINISTRADOR, CAJERO, SUPERVISOR_PLANTA)
 */
router.get(
    '/pendientes-validacion',
    requireRole('ADMINISTRADOR', 'CAJERO', 'SUPERVISOR_PLANTA'),
    pedidosController.getPendientesValidacion
);

/**
 * @route   GET /api/pedidos/validados
 * @desc    Consulta pedidos con pagos digitales aprobados, con filtros opcionales de fecha o turno
 * @access  Privado (ADMINISTRADOR, CAJERO, SUPERVISOR_PLANTA)
 */
router.get(
    '/validados',
    requireRole('ADMINISTRADOR', 'CAJERO', 'SUPERVISOR_PLANTA'),
    pedidosController.getValidados
);

/**
 * @route   GET /api/pedidos/:identificador
 * @desc    Obtiene detalle de un pedido por ID o código #SL-XXXX (protegido contra IDOR)
 * @access  Privado
 */
router.get('/:identificador', pedidosController.getPedidoById);

/**
 * @route   POST /api/pedidos
 * @desc    Registra un nuevo pedido o recompra (mínimo 5 recargas, cálculo automático)
 * @access  Privado (Cliente B2B, Administrador)
 */
router.post('/', pedidosController.crearPedido);

/**
 * @route   PATCH /api/pedidos/:id/comprobante
 * @desc    El cliente registra su comprobante o código de operación de Yape/Transferencia
 * @access  Privado (Dueño del pedido)
 */
router.patch('/:id/comprobante', pedidosController.registrarComprobante);

/**
 * @route   POST /api/pedidos/:id/comprobante/archivo
 * @desc    El cliente sube la captura comprimida (WebP/JPEG/PNG <= 750 KB) a Supabase Storage
 * @access  Privado (Dueño del pedido)
 */
router.post(
    '/:id/comprobante/archivo',
    express.raw({ type: ['image/webp', 'image/jpeg', 'image/png'], limit: '750kb' }),
    pedidosController.subirArchivoComprobante
);

/**
 * @route   PATCH /api/pedidos/:id/cancelar
 * @desc    El cliente cancela un pedido propio que sigue en estado Pendiente y sin pago validado
 * @access  Privado (Dueño del pedido)
 */
router.patch('/:id/cancelar', pedidosController.cancelarPedido);

/**
 * @route   PATCH /api/pedidos/:id/validar-pago
 * @desc    El cajero o personal de planta valida el pago del pedido y lo aprueba
 * @access  Privado (ADMINISTRADOR, CAJERO, SUPERVISOR_PLANTA)
 */
router.patch(
    '/:id/validar-pago',
    requireRole('ADMINISTRADOR', 'CAJERO', 'SUPERVISOR_PLANTA'),
    pedidosController.validarPago
);

/**
 * @route   PATCH /api/pedidos/:id/rechazar-pago
 * @desc    El cajero rechaza el comprobante con motivo obligatorio sin cancelar el pedido
 * @access  Privado (ADMINISTRADOR, CAJERO, SUPERVISOR_PLANTA)
 */
router.patch(
    '/:id/rechazar-pago',
    requireRole('ADMINISTRADOR', 'CAJERO', 'SUPERVISOR_PLANTA'),
    pedidosController.rechazarPago
);

export default router;
