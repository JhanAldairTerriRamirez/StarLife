import { consultarInventario, llenarBidones, registrarCuadre, ajustarParque } from './inventario.service.js';
export async function obtenerEstado(req, res, next) {
    try { res.json({success:true, data:await consultarInventario()}); } catch (e) {next(e);}
}
export async function registrarLlenado(req, res, next) {
    try {
        const data = await llenarBidones(req.body?.cantidad);
        res.status(201).json({success:true, data});
    } catch(e) {next(e);}
}

export async function guardarCuadre(req, res, next) {
    try {
        const data = await registrarCuadre(req.user.id_usuario, req.body);
        res.status(201).json({success:true,data});
    } catch (e) {next(e);}
}

export async function guardarAjusteParque(req, res, next) {
    try { res.status(201).json({success:true,data:await ajustarParque(req.user.id_usuario, req.body)}); }
    catch (e) {next(e);}
}
