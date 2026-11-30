import { Router } from 'express';
import { authenticate, requireRole } from '../../middlewares/auth.middleware.js';
import { turnoActivo, apertura, registrarGasto, anularGasto } from './caja.controller.js';

const router = Router();
const rolCaja = requireRole('CAJERO', 'ADMINISTRADOR', 'SUPERVISOR_PLANTA');

router.use(authenticate, rolCaja);

router.get('/turno-activo', turnoActivo);
router.post('/apertura', apertura);
router.post('/gastos', registrarGasto);
router.post('/gastos/:idGasto/anular', anularGasto);

export default router;
