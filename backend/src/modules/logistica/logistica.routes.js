import { Router } from 'express';
import logisticaController from './logistica.controller.js';
import { authenticate, requireRole } from '../../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate);

/**
 * @route   GET /api/logistica/despacho/contexto
 * @desc    Lista flota, choferes activos, pedidos elegibles sin ruta activa y hojas de ruta de Planta
 */
router.get(
    '/despacho/contexto',
    requireRole('ADMINISTRADOR', 'SUPERVISOR_PLANTA', 'CAJERO'),
    logisticaController.getDespachoContexto
);

/**
 * @route   POST /api/logistica/despacho/rutas
 * @desc    Crea una nueva hoja de ruta Planificada con paradas ordenadas
 */
router.post(
    '/despacho/rutas',
    requireRole('ADMINISTRADOR', 'SUPERVISOR_PLANTA', 'CAJERO'),
    logisticaController.crearRutaDespacho
);

/**
 * @route   GET /api/logistica/mi-ruta
 * @desc    Obtiene las hojas de ruta asignadas al chofer autenticado (activas o del día)
 */
router.get('/mi-ruta', requireRole('CHOFER', 'ADMINISTRADOR'), logisticaController.getMiRuta);

/**
 * @route   PATCH /api/logistica/mi-ruta/:idHojaRuta/iniciar
 * @desc    Confirma la salida de planta (Planificada -> En Despacho)
 */
router.patch('/mi-ruta/:idHojaRuta/iniciar', requireRole('CHOFER', 'ADMINISTRADOR'), logisticaController.iniciarRuta);

/**
 * @route   PATCH /api/logistica/paradas/:idParada/resultado
 * @desc    Registra resultado de entrega, canje, cobranza, ausencia o merma de una parada
 */
router.patch(
    '/paradas/:idParada/resultado',
    requireRole('CHOFER', 'ADMINISTRADOR'),
    logisticaController.registrarResultadoParada
);

/**
 * @route   PATCH /api/logistica/mi-ruta/:idHojaRuta/completar
 * @desc    Finaliza la ejecución en campo (En Despacho -> Completada) para rendir en Planta
 */
router.patch('/mi-ruta/:idHojaRuta/completar', requireRole('CHOFER', 'ADMINISTRADOR'), logisticaController.completarRuta);

export default router;
