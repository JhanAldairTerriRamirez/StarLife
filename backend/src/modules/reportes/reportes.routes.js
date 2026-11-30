import { Router } from 'express';
import { authenticate, requireRole } from '../../middlewares/auth.middleware.js';
import { reportesService } from './reportes.service.js';

const router = Router();
router.use(authenticate, requireRole('ADMINISTRADOR', 'SUPERVISOR_PLANTA', 'CAJERO'));

router.get('/resumen', async (req, res, next) => {
    try {
        const data = await reportesService.obtenerReporte(req.query.periodo || 'mes');
        res.json({ success: true, data });
    } catch (err) {
        next(err);
    }
});

export default router;
