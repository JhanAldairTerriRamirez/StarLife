import * as caja from './caja.service.js';

export async function turnoActivo(req, res, next) {
    try { res.json({ success: true, data: await caja.obtenerTurno(req.user.id_usuario) }); }
    catch (e) { next(e); }
}
export async function historialTurnos(req, res, next) {
    try { res.json({ success: true, data: await caja.obtenerHistorialTurnos(req.user.id_usuario, req.user.rol?.nombre_rol) }); }
    catch (e) { next(e); }
}
export async function apertura(req, res, next) {
    try { res.status(201).json({ success: true, data: { turno: await caja.abrirTurno(req.user.id_usuario, req.body) } }); }
    catch (e) { next(e); }
}
export async function gasto(req, res, next) {
    try { res.status(201).json({ success: true, data: { gasto: await caja.registrarGasto(req.user.id_usuario, req.body) } }); }
    catch (e) { next(e); }
}
export async function anularGasto(req, res, next) {
    try {
        const data = await caja.anularGasto(req.user.id_usuario, req.params.idGasto, req.body);
        res.json({ success: true, message: 'Gasto anulado correctamente.', data: { gasto: data } });
    } catch (e) { next(e); }
}
export async function rutasPendientes(req, res, next) {
    try { res.json({ success: true, data: await caja.obtenerRutasPendientes(req.user.id_usuario) }); }
    catch (e) { next(e); }
}
export async function liquidarRuta(req, res, next) {
    try {
        const data = await caja.liquidarRuta(req.user.id_usuario, req.params.idHojaRuta, req.body);
        res.json({ success: true, message: 'Ruta liquidada y efectivo registrado en caja.', data });
    } catch (e) { next(e); }
}
export async function conciliarLiquidacion(req, res, next) {
    try {
        const data = await caja.conciliarLiquidacion(req.user.id_usuario, req.params.idLiquidacion, req.body);
        res.json({ success: true, message: 'Liquidación conciliada correctamente.', data });
    } catch (e) { next(e); }
}
export async function cerrar(req, res, next) {
    try {
        const data = await caja.cerrarTurno(req.user.id_usuario, req.body);
        res.json({ success: true, message: 'Turno de caja cerrado correctamente.', data });
    } catch (e) { next(e); }
}
export async function movimientos(req, res, next) {
    try { res.json({ success: true, data: await caja.obtenerMovimientos(req.user.id_usuario) }); }
    catch (e) { next(e); }
}
