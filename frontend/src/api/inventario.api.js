/**
 * Cliente HTTP para comunicación con el módulo de Inventario (/api/inventario) del Backend StarLife.
 */
import { apiRequest } from './apiClient';

async function requestInventario(path, { method = 'GET', token, body } = {}) {
    try {
        return await apiRequest(`/inventario${path}`, {
            method,
            token,
            ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
            errorMessage: 'Error al comunicarse con el servicio de inventario',
        });
    } catch (error) {
        if (Array.isArray(error?.data?.errors) && error.data.errors.length > 0) {
            const err = new Error(error.data.errors.map((e) => e.mensaje).join(', '));
            err.status = error.status;
            err.data = error.data;
            throw err;
        }
        throw error;
    }
}

/**
 * Obtiene el balance patrimonial actual, movimientos recientes y cuadres diarios de Planta.
 */
export function getEstadoInventarioApi(token) {
    return requestInventario('/estado', { token });
}

/**
 * Registra un lote de Llenado Rápido en Planta (Vacíos -> Llenos) en inventario_bidon.
 */
export function registrarLlenadoRapidoApi(token, payload) {
    return requestInventario('/llenado', {
        method: 'POST',
        token,
        body: payload,
    });
}

/**
 * Registra la declaración de merma de vacíos en Planta (Vacíos -> Mermas) en inventario_bidon.
 */
export function registrarMermaApi(token, payload) {
    return requestInventario('/merma', {
        method: 'POST',
        token,
        body: payload,
    });
}

/**
 * Anula o corrige una merma activa devolviendo las unidades al stock físico indicado.
 */
export function anularMermaApi(token, idMerma, payload) {
    return requestInventario(`/merma/${encodeURIComponent(idMerma)}/anular`, {
        method: 'POST',
        token,
        body: payload,
    });
}

/**
 * Registra un cuadre diario de conteo físico (5 stocks).
 */
export function registrarCuadreDiarioApi(token, payload) {
    return requestInventario('/cuadre', {
        method: 'POST',
        token,
        body: payload,
    });
}
