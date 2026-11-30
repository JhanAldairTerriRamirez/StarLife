import { cajaService } from './caja.service.js';

export async function turnoActivo(req, res, next) {
    try {
        const data = await cajaService.obtenerTurno();
        res.json({ success: true, data });
    } catch (e) {
        next(e);
    }
}

export async function historialTurnos(req, res, next) {
    try {
        const data = await cajaService.obtenerHistorialTurnos(req.query?.limit);
        res.json({ success: true, data });
    } catch (e) {
        next(e);
    }
}

export async function listarClientes(req, res, next) {
    try {
        const data = await cajaService.obtenerClientesPlanta();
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

export async function rutasPendientes(req, res, next) {
    try {
        const data = await cajaService.obtenerRutasPendientes();
        res.json({ success: true, data });
    } catch (e) {
        next(e);
    }
}

export async function liquidarRuta(req, res, next) {
    try {
        const data = await cajaService.liquidarRuta(req.user.id_usuario, req.params.idHojaRuta, req.body);
        res.status(data.idempotente ? 200 : 201).json({
            success: true,
            message: data.idempotente
                ? 'Liquidación ya registrada previamente (idempotente).'
                : 'Ruta liquidada correctamente en Caja e Inventario.',
            data,
        });
    } catch (e) {
        next(e);
    }
}

export async function listarIncidencias(req, res, next) {
    try {
        const data = await cajaService.listarIncidencias({ estado: req.query.estado });
        res.json({ success: true, data });
    } catch (e) {
        next(e);
    }
}

export async function resolverIncidencia(req, res, next) {
    try {
        const data = await cajaService.resolverIncidencia(req.user.id_usuario, req.params.idIncidencia, req.body);
        res.json({
            success: true,
            message: 'Incidencia operativa resuelta y auditada.',
            data,
        });
    } catch (e) {
        next(e);
    }
}

export async function cerrar(req, res, next) {
    try {
        const data = await cajaService.cerrarTurno(req.user.id_usuario, req.body);
        res.json({
            success: true,
            message: 'Turno de caja cerrado correctamente.',
            data,
        });
    } catch (e) {
        next(e);
    }
}

export async function listarPagos(req, res, next) {
    try {
        const data = await cajaService.obtenerPagosDigitales();
        res.json({ success: true, data });
    } catch (e) {
        next(e);
    }
}

export async function validarPago(req, res, next) {
    try {
        const data = await cajaService.validarPagoDigital(req.user.id_usuario, req.params.idPago, req.body);
        res.json({
            success: true,
            message: 'Pago digital validado e ingresado a la recaudación del turno.',
            data,
        });
    } catch (e) {
        next(e);
    }
}

export async function rechazarPago(req, res, next) {
    try {
        const data = await cajaService.rechazarPagoDigital(req.user.id_usuario, req.params.idPago, req.body);
        res.json({
            success: true,
            message: 'Comprobante digital rechazado.',
            data,
        });
    } catch (e) {
        next(e);
    }
}

export async function movimientos(req, res, next) {
    try {
        const data = await cajaService.obtenerMovimientos();
        res.json({ success: true, data });
    } catch (e) {
        next(e);
    }
}
