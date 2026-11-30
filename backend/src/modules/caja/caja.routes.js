import { Router } from 'express';
import { authenticate, requireRole } from '../../middlewares/auth.middleware.js';
import {
    turnoActivo,
    historialTurnos,
    apertura,
    gasto,
    anularGasto,
    rutasPendientes,
    liquidarRuta,
    conciliarLiquidacion,
    cerrar,
    movimientos,
} from './caja.controller.js';

const router = Router();
const rolCaja = requireRole('CAJERO', 'ADMINISTRADOR', 'SUPERVISOR_PLANTA');
const rolSupervisor = requireRole('ADMINISTRADOR', 'SUPERVISOR_PLANTA');

router.use(authenticate, rolCaja);

router.get('/turno-activo',                     turnoActivo);
router.get('/turnos',                           historialTurnos);
router.post('/apertura',                        apertura);
router.post('/gastos',                          gasto);
router.patch('/gastos/:idGasto/anular',         anularGasto);
router.get('/rutas-pendientes',                 rutasPendientes);
router.post('/rutas/:idHojaRuta/liquidar',      liquidarRuta);
router.post('/liquidaciones/:idLiquidacion/conciliar', rolSupervisor, conciliarLiquidacion);
router.post('/cerrar',                          cerrar);
router.get('/movimientos',                      movimientos);

export default router;
