import { Router } from 'express';
import inventarioController from './inventario.controller.js';
import { authenticate, requireRole } from '../../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate);

/**
 * @route   GET /api/inventario/estado
 * @desc    Obtiene el balance patrimonial vigente de inventario_bidon, movimientos y cuadres
 */
router.get(
    '/estado',
    requireRole('ADMINISTRADOR', 'SUPERVISOR_PLANTA', 'CAJERO'),
    inventarioController.getEstado
);

router.use(requireRole('ADMINISTRADOR', 'SUPERVISOR_PLANTA', 'CAJERO'));

/**
 * @route   POST /api/inventario/llenado
 * @desc    Registra un lote de Llenado Rápido (Vacíos -> Llenos) en inventario_bidon + movimiento_inventario
 */
router.post('/llenado', inventarioController.registrarLlenado);

/**
 * @route   POST /api/inventario/merma
 * @desc    Registra la merma de bidones vacíos en planta (Vacíos -> Mermas) en inventario_bidon + registro_merma + movimiento_inventario
 */
router.post('/merma', inventarioController.registrarMerma);

/**
 * @route   POST /api/inventario/merma/:idMerma/anular
 * @desc    Anula/corrige una merma activa devolviendo las unidades al stock físico indicado
 */
router.post('/merma/:idMerma/anular', inventarioController.anularMerma);

/**
 * @route   POST /api/inventario/cuadre
 * @desc    Registra un cuadre diario de conteo físico (5 stocks) e incidencias si hay descuadre
 */
router.post('/cuadre', inventarioController.registrarCuadre);

export default router;
