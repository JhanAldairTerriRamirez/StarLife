import { apiRequest, getAccessToken } from './apiClient';

async function cajaRequest(token, path, options = {}) {
    const activeToken = token ?? getAccessToken();
    if (!activeToken) throw new Error('Se requiere una sesión de cajero.');
    const json = await apiRequest(`/caja${path}`, {
        ...options,
        token: activeToken,
        cache: 'no-store',
    });
    return json.data;
}

export const getTurnoActivoApi = token => cajaRequest(token, '/turno-activo');
export const getHistorialTurnosApi = token => cajaRequest(token, '/turnos');
export const abrirTurnoApi = (token, data) => cajaRequest(token, '/apertura', { method: 'POST', body: JSON.stringify(data) });
export const registrarGastoApi = (token, data) => cajaRequest(token, '/gastos', { method: 'POST', body: JSON.stringify(data) });
export const anularGastoApi = (token, idGasto, data) =>
    cajaRequest(token, `/gastos/${idGasto}/anular`, { method: 'PATCH', body: JSON.stringify(data) });

/**
 * Obtiene las hojas de ruta listas para liquidarse
 * GET /api/caja/rutas-pendientes
 * @returns {{ turnoId: number|null, rutas: Array }}
 */
export const getRutasPendientesApi = token => cajaRequest(token, '/rutas-pendientes');

/**
 * Liquida una hoja de ruta e ingresa el efectivo al turno de caja activo
 * POST /api/caja/rutas/:idHojaRuta/liquidar
 * @param {number|string} idHojaRuta
 * @param {{ efectivoRendido?: string, observaciones?: string }} data
 */
export const liquidarRutaApi = (token, idHojaRuta, data = {}) =>
    cajaRequest(token, `/rutas/${idHojaRuta}/liquidar`, { method: 'POST', body: JSON.stringify(data) });

/**
 * Cierra el turno de caja con el monto físicamente contado y observación si hay descuadre
 * POST /api/caja/cerrar
 * @param {{ montoContado: string, observaciones?: string }} data
 */
export const cerrarTurnoApi = (token, data) =>
    cajaRequest(token, '/cerrar', { method: 'POST', body: JSON.stringify(data) });

/**
 * Obtiene todos los movimientos del turno activo (pagos digitales, liquidaciones de choferes, gastos)
 * GET /api/caja/movimientos
 */
export const getMovimientosApi = token => cajaRequest(token, '/movimientos');
