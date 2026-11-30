import { apiRequest } from './apiClient';

async function cajaRequest(token, path, options = {}) {
    if (!token) throw new Error('Se requiere una sesión activa para operar Caja.');
    const json = await apiRequest(`/caja${path}`, {
        ...options,
        token,
        cache: 'no-store',
    });
    return json?.data ?? json;
}

export const getTurnoActivoApi = (token) => cajaRequest(token, '/turno-activo');

export const getTurnosHistorialApi = (token, limit = 30) =>
    cajaRequest(token, `/turnos?limit=${encodeURIComponent(limit)}`);

export const getClientesCajaApi = (token) => cajaRequest(token, '/clientes');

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
