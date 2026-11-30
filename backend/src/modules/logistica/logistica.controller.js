import logisticaService from './logistica.service.js';
import {
    crearHojaRutaDespachoSchema,
    emptyStrictSchema,
    miRutaQuerySchema,
    registrarResultadoParadaSchema,
} from './logistica.schema.js';

function handleZodError(error, res) {
    return res.status(400).json({
        success: false,
        message: error.errors?.[0]?.message || 'Datos inválidos en la solicitud logística',
        errors: (error.errors || []).map((err) => ({
            campo: err.path.join('.'),
            mensaje: err.message,
        })),
    });
}

class LogisticaController {
    async getDespachoContexto(req, res, next) {
        try {
            emptyStrictSchema.parse(req.query || {});
            const data = await logisticaService.obtenerContextoDespacho();
            return res.status(200).json({
                success: true,
                data,
            });
        } catch (error) {
            if (error.name === 'ZodError') return handleZodError(error, res);
            next(error);
        }
    }

    async crearRutaDespacho(req, res, next) {
        try {
            emptyStrictSchema.parse(req.query || {});
            const parsed = crearHojaRutaDespachoSchema.parse(req.body);
            const ruta = await logisticaService.crearHojaRutaDespacho({ payload: parsed });
            return res.status(201).json({
                success: true,
                message: `Hoja de ruta ${ruta.codigoRuta} planificada correctamente`,
                data: ruta,
            });
        } catch (error) {
            if (error.name === 'ZodError') return handleZodError(error, res);
            next(error);
        }
    }

    async getMiRuta(req, res, next) {
        try {
            const parsed = miRutaQuerySchema.parse(req.query || {});
            const data = await logisticaService.obtenerMisRutas({
                idUsuario: req.user.id_usuario,
                rolUsuario: req.user.rol?.nombre_rol,
                fecha: parsed.fecha,
                choferId: parsed.choferId,
            });

            return res.status(200).json({
                success: true,
                data,
            });
        } catch (error) {
            if (error.name === 'ZodError') return handleZodError(error, res);
            next(error);
        }
    }

    async iniciarRuta(req, res, next) {
        try {
            emptyStrictSchema.parse(req.query || {});
            emptyStrictSchema.parse(req.body ?? {});
            const ruta = await logisticaService.iniciarRuta({
                idHojaRuta: req.params.idHojaRuta,
                idUsuario: req.user.id_usuario,
                rolUsuario: req.user.rol?.nombre_rol,
            });

            return res.status(200).json({
                success: true,
                message: `Ruta ${ruta.codigoRuta} iniciada en despacho`,
                data: ruta,
            });
        } catch (error) {
            if (error.name === 'ZodError') return handleZodError(error, res);
            next(error);
        }
    }

    async registrarResultadoParada(req, res, next) {
        try {
            emptyStrictSchema.parse(req.query || {});
            const parsed = registrarResultadoParadaSchema.parse(req.body);
            const ruta = await logisticaService.registrarResultadoParada({
                idParada: req.params.idParada,
                idUsuario: req.user.id_usuario,
                rolUsuario: req.user.rol?.nombre_rol,
                payload: parsed,
            });

            return res.status(200).json({
                success: true,
                message: 'Resultado de parada registrado correctamente',
                data: ruta,
            });
        } catch (error) {
            if (error.name === 'ZodError') return handleZodError(error, res);
            next(error);
        }
    }

    async completarRuta(req, res, next) {
        try {
            emptyStrictSchema.parse(req.query || {});
            emptyStrictSchema.parse(req.body ?? {});
            const ruta = await logisticaService.completarRuta({
                idHojaRuta: req.params.idHojaRuta,
                idUsuario: req.user.id_usuario,
                rolUsuario: req.user.rol?.nombre_rol,
            });

            return res.status(200).json({
                success: true,
                message: `Ruta ${ruta.codigoRuta} finalizada y lista para liquidación en Planta`,
                data: ruta,
            });
        } catch (error) {
            if (error.name === 'ZodError') return handleZodError(error, res);
            next(error);
        }
    }
}

export const logisticaController = new LogisticaController();
export default logisticaController;
