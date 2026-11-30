import inventarioService from './inventario.service.js';
import {
    registrarLlenadoSchema,
    registrarMermaVacioSchema,
    anularMermaSchema,
    registrarCuadreSchema,
} from './inventario.schema.js';

function handleZodError(error, res) {
    return res.status(400).json({
        success: false,
        message: error.errors?.[0]?.message || 'Datos inválidos en la solicitud de inventario',
        errors: (error.errors || []).map((err) => ({
            campo: err.path.join('.'),
            mensaje: err.message,
        })),
    });
}

class InventarioController {
    async getEstado(req, res, next) {
        try {
            const data = await inventarioService.obtenerEstadoInventario();
            return res.status(200).json({
                success: true,
                data,
            });
        } catch (error) {
            next(error);
        }
    }

    async registrarLlenado(req, res, next) {
        try {
            const parsed = registrarLlenadoSchema.parse(req.body);
            const data = await inventarioService.registrarLlenadoRapido({
                payload: parsed,
                idUsuario: req.user?.id_usuario ?? null,
            });
            return res.status(data.idempotente ? 200 : 201).json({
                success: true,
                message: data.idempotente
                    ? 'Llenado ya registrado previamente (solicitud idempotente)'
                    : `Llenado rápido registrado: +${parsed.cantidad} bidones listos en planta`,
                data,
            });
        } catch (error) {
            if (error.name === 'ZodError') return handleZodError(error, res);
            next(error);
        }
    }

    async registrarMerma(req, res, next) {
        try {
            const parsed = registrarMermaVacioSchema.parse(req.body);
            const data = await inventarioService.registrarMermaVacio({
                payload: parsed,
                idUsuario: req.user?.id_usuario ?? null,
            });
            return res.status(data.idempotente ? 200 : 201).json({
                success: true,
                message: data.idempotente
                    ? 'Merma ya registrada previamente (solicitud idempotente)'
                    : `Merma de envase(s) registrada: ${parsed.cantidad} bidón(es) dado(s) de baja por ${parsed.tipoFallaRotura}`,
                data,
            });
        } catch (error) {
            if (error.name === 'ZodError') return handleZodError(error, res);
            next(error);
        }
    }

    async anularMerma(req, res, next) {
        try {
            const parsed = anularMermaSchema.parse(req.body);
            const data = await inventarioService.anularMerma({
                idMerma: req.params.idMerma,
                payload: parsed,
                idUsuario: req.user?.id_usuario,
            });
            return res.status(200).json({
                success: true,
                message: `Merma #${req.params.idMerma} anulada y devuelta a ${parsed.stockDestino}`,
                data,
            });
        } catch (error) {
            if (error.name === 'ZodError') return handleZodError(error, res);
            next(error);
        }
    }

    async registrarCuadre(req, res, next) {
        try {
            const parsed = registrarCuadreSchema.parse(req.body);
            const data = await inventarioService.registrarCuadreDiario({
                payload: parsed,
                idUsuarioAuditor: req.user?.id_usuario,
            });
            return res.status(201).json({
                success: true,
                message:
                    data.incidencias.length === 0
                        ? 'Cuadre diario conforme registrado en base de datos'
                        : `Cuadre diario registrado con ${data.incidencias.length} incidencia(s) pendiente(s) de autorización`,
                data,
            });
        } catch (error) {
            if (error.name === 'ZodError') return handleZodError(error, res);
            next(error);
        }
    }
}

export const inventarioController = new InventarioController();
export default inventarioController;
