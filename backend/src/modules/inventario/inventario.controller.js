import inventarioService from './inventario.service.js';
import {
    registrarLlenadoSchema,
    registrarMermaVacioSchema,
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
            const data = await inventarioService.registrarLlenadoRapido({ payload: parsed });
            return res.status(201).json({
                success: true,
                message: `Llenado rápido registrado: +${parsed.cantidad} bidones listos en planta`,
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
            });
            return res.status(201).json({
                success: true,
                message: `Merma de envase(s) registrada: ${parsed.cantidad} bidón(es) dado(s) de baja por ${parsed.tipoFallaRotura}`,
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
