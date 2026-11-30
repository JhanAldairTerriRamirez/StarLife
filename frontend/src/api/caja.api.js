const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

async function cajaRequest(token, path, options = {}) {
    if (!token) throw new Error('Se requiere una sesión activa para operar Caja.');
    const response = await fetch(`${API_BASE}/caja${path}`, {
        ...options,
        cache: 'no-store',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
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

export const getTurnoActivoApi = (token) => cajaRequest(token, '/turno-activo');

export const abrirTurnoApi = (token, data) =>
    cajaRequest(token, '/apertura', { method: 'POST', body: JSON.stringify(data) });

export const registrarGastoApi = (token, data) =>
    cajaRequest(token, '/gastos', { method: 'POST', body: JSON.stringify(data) });

export const anularGastoApi = (token, idGasto, data) =>
    cajaRequest(token, `/gastos/${idGasto}/anular`, { method: 'POST', body: JSON.stringify(data) });

export const getRutasPendientesApi = (token) => cajaRequest(token, '/rutas-pendientes');

export const liquidarRutaApi = (token, idHojaRuta, data) =>
    cajaRequest(token, `/rutas/${idHojaRuta}/liquidar`, { method: 'POST', body: JSON.stringify(data) });

export const getIncidenciasApi = (token, estado) =>
    cajaRequest(token, estado ? `/incidencias?estado=${encodeURIComponent(estado)}` : '/incidencias');

export const resolverIncidenciaApi = (token, idIncidencia, data) =>
    cajaRequest(token, `/incidencias/${idIncidencia}/resolver`, { method: 'POST', body: JSON.stringify(data) });

export const cerrarTurnoApi = (token, data) =>
    cajaRequest(token, '/cerrar', { method: 'POST', body: JSON.stringify(data) });

export const getPagosDigitalesApi = (token) => cajaRequest(token, '/pagos');

export const validarPagoDigitalApi = (token, idPago, data) =>
    cajaRequest(token, `/pagos/${idPago}/validar`, { method: 'POST', body: JSON.stringify(data) });

export const rechazarPagoDigitalApi = (token, idPago, data) =>
    cajaRequest(token, `/pagos/${idPago}/rechazar`, { method: 'POST', body: JSON.stringify(data) });

export const getMovimientosCajaApi = (token) => cajaRequest(token, '/movimientos');
