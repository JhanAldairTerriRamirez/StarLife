import { Router } from 'express';
import { authenticate, requireRole } from '../../middlewares/auth.middleware.js';
import { obtenerReporte } from './reportes.service.js';

const router = Router();
router.use(authenticate, requireRole('ADMINISTRADOR', 'SUPERVISOR_PLANTA', 'CAJERO'));
router.get('/resumen', async (req, res, next) => {
    try {
        const data = await obtenerReporte(req.query.periodo || 'mes');
        res.set('Cache-Control', 'no-store');
        res.json({ success: true, data });
    } catch (error) { next(error); }
});
export default router;
