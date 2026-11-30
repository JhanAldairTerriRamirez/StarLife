import { Router } from 'express';
import inventarioController from './inventario.controller.js';
import { authenticate, requireRole } from '../../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate);
router.use(requireRole('ADMINISTRADOR', 'SUPERVISOR_PLANTA'));

/**
 * @route   GET /api/inventario/estado
 * @desc    Obtiene el balance patrimonial vigente de inventario_bidon, movimientos y cuadres
 */
router.get('/estado', inventarioController.getEstado);

/**
 * @route   POST /api/inventario/llenado
 * @desc    Registra un lote de Llenado Rápido (Vacíos -> Llenos) en inventario_bidon + movimiento_inventario
 */
router.post('/llenado', inventarioController.registrarLlenado);

export default router;
