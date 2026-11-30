/**
 * Cliente HTTP para comunicación con el módulo de Inventario (/api/inventario) del Backend StarLife.
 */

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

async function requestInventario(path, { method = 'GET', token, body } = {}) {
    const response = await fetch(`${API_BASE}/inventario${path}`, {
        method,
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        if (Array.isArray(data.errors) && data.errors.length > 0) {
            throw new Error(data.errors.map((e) => e.mensaje).join(', '));
        }
        throw new Error(data.message || 'Error al comunicarse con el servicio de inventario');
    }

    return data;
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
