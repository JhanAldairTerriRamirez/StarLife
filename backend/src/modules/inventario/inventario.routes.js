import { Router } from 'express';
import { authenticate, requireRole } from '../../middlewares/auth.middleware.js';
import { obtenerEstado, registrarLlenado, guardarCuadre, guardarAjusteParque } from './inventario.controller.js';

const router = Router();
router.use(authenticate);

// El personal de Caja puede consultar el inventario, pero no modificar existencias.
router.get('/estado', requireRole('ADMINISTRADOR', 'SUPERVISOR_PLANTA', 'CAJERO'), obtenerEstado);
router.post('/llenado', requireRole('ADMINISTRADOR', 'SUPERVISOR_PLANTA'), registrarLlenado);
router.post('/ajustes-parque', requireRole('ADMINISTRADOR', 'SUPERVISOR_PLANTA'), guardarAjusteParque);
router.post('/cuadres', requireRole('ADMINISTRADOR', 'SUPERVISOR_PLANTA'), guardarCuadre);

export default router;
