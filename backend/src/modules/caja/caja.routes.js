import { Router } from 'express';
import { authenticate, requireRole } from '../../middlewares/auth.middleware.js';
import {
    turnoActivo,
    historialTurnos,
    listarClientes,
    apertura,
    registrarGasto,
    anularGasto,
    rutasPendientes,
    liquidarRuta,
    listarIncidencias,
    resolverIncidencia,
    cerrar,
    listarPagos,
    validarPago,
    rechazarPago,
    movimientos,
} from './caja.controller.js';

const router = Router();
const rolCaja = requireRole('CAJERO', 'ADMINISTRADOR', 'SUPERVISOR_PLANTA');
const rolSupervisor = requireRole('ADMINISTRADOR', 'SUPERVISOR_PLANTA');

router.use(authenticate, rolCaja);

router.get('/turno-activo', turnoActivo);
router.get('/turnos', historialTurnos);
router.get('/clientes', listarClientes);
router.post('/apertura', apertura);
router.post('/cerrar', cerrar);
router.post('/gastos', registrarGasto);
router.post('/gastos/:idGasto/anular', anularGasto);

router.get('/rutas-pendientes', rutasPendientes);
router.post('/rutas/:idHojaRuta/liquidar', liquidarRuta);

router.get('/pagos', listarPagos);
router.post('/pagos/:idPago/validar', validarPago);
router.post('/pagos/:idPago/rechazar', rechazarPago);

router.get('/movimientos', movimientos);

router.get('/incidencias', listarIncidencias);
router.post('/incidencias/:idIncidencia/resolver', rolSupervisor, resolverIncidencia);

export default router;
