import {Router} from 'express';
import {authenticate, requireRole} from '../../middlewares/auth.middleware.js';
import {turnoActivo, apertura, gasto, rutasPendientes, liquidarRuta, cerrar, movimientos} from './caja.controller.js';

const router = Router();
const rolCaja = requireRole('CAJERO', 'ADMINISTRADOR', 'SUPERVISOR_PLANTA');

router.use(authenticate, rolCaja);

router.get('/turno-activo',           turnoActivo);
router.post('/apertura',              apertura);
router.post('/gastos',                gasto);
router.get('/rutas-pendientes',       rutasPendientes);
router.post('/rutas/:idHojaRuta/liquidar', liquidarRuta);
router.post('/cerrar',                cerrar);
router.get('/movimientos',            movimientos);

export default router;
