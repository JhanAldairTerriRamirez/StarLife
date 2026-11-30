import { cajaService } from './caja.service.js';

export async function turnoActivo(req, res, next) {
    try {
        const data = await cajaService.obtenerTurno();
        res.json({ success: true, data });
    } catch (e) {
        next(e);
    }
}

export async function apertura(req, res, next) {
    try {
        const turno = await cajaService.abrirTurno(req.user.id_usuario, req.body);
        res.status(201).json({
            success: true,
            message: 'Turno de caja abierto correctamente.',
            data: { turno },
        });
    } catch (e) {
        next(e);
    }
}

export async function registrarGasto(req, res, next) {
    try {
        const result = await cajaService.registrarGasto(req.user.id_usuario, req.body);
        res.status(result.idempotente ? 200 : 201).json({
            success: true,
            message: result.idempotente
                ? 'Gasto ya registrado previamente (solicitud idempotente).'
                : 'Gasto operativo registrado en caja chica.',
            data: result,
        });
    } catch (e) {
        next(e);
    }
}

export async function anularGasto(req, res, next) {
    try {
        const result = await cajaService.anularGasto(req.user.id_usuario, req.params.idGasto, req.body);
        res.json({
            success: true,
            message: 'Gasto operativo anulado correctamente.',
            data: result,
        });
    } catch (e) {
        next(e);
    }
}
