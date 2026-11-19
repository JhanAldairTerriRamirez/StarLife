const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

async function cajaRequest(token, path, options = {}) {
    if (!token) throw new Error('Se requiere una sesión de cajero.');
    const response = await fetch(`${API_BASE}/caja${path}`, {
        ...options,
        cache: 'no-store',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
            ...options.headers,
        },
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
        const error = new Error(json.message || `Error HTTP ${response.status}`);
        error.status = response.status;
        throw error;
    }
    return json.data;
}

export const getTurnoActivoApi = token => cajaRequest(token, '/turno-activo');
export const abrirTurnoApi = (token, data) => cajaRequest(token, '/apertura', { method: 'POST', body: JSON.stringify(data) });
export const registrarGastoApi = (token, data) => cajaRequest(token, '/gastos', { method: 'POST', body: JSON.stringify(data) });

/**
 * Obtiene las hojas de ruta del día que aún no han sido liquidadas
 * GET /api/caja/rutas-pendientes
 * @returns {{ turnoId: number|null, rutas: Array }}
 */
export const getRutasPendientesApi = token => cajaRequest(token, '/rutas-pendientes');

/**
 * Liquida una hoja de ruta e ingresa el efectivo al turno de caja activo
 * POST /api/caja/rutas/:idHojaRuta/liquidar
 * @param {number|string} idHojaRuta
 * @param {{ efectivoRendido?: string }} data - monto en soles (string para evitar problemas de precisión)
 */
export const liquidarRutaApi = (token, idHojaRuta, data = {}) =>
    cajaRequest(token, `/rutas/${idHojaRuta}/liquidar`, { method: 'POST', body: JSON.stringify(data) });

/**
 * Cierra el turno de caja con el monto físicamente contado
 * POST /api/caja/cerrar
 * @param {{ montoContado: string }} data - monto contado en soles
 */
export const cerrarTurnoApi = (token, data) =>
    cajaRequest(token, '/cerrar', { method: 'POST', body: JSON.stringify(data) });

/**
 * Obtiene todos los movimientos del turno activo (pagos digitales, liquidaciones de choferes, gastos)
 * GET /api/caja/movimientos
 */
export const getMovimientosApi = token => cajaRequest(token, '/movimientos');
