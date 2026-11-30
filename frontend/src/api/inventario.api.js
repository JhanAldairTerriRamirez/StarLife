import { apiRequest, getAccessToken } from './apiClient';

async function call(token, endpoint, options = {}) {
    const json = await apiRequest(`/inventario${endpoint}`, {
        ...options,
        token: token ?? getAccessToken(),
        cache: 'no-store',
    });
    return json.data;
}

export const obtenerInventarioApi = token => call(token, '/estado');
export const registrarLlenadoApi = (token, cantidad) => call(token, '/llenado', { method: 'POST', body: JSON.stringify({ cantidad }) });
export const registrarCuadreApi = (token, datos) => call(token, '/cuadres', { method: 'POST', body: JSON.stringify(datos) });
export const registrarAjusteParqueApi = (token, datos) => call(token, '/ajustes-parque', { method: 'POST', body: JSON.stringify(datos) });
