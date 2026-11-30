/**
 * Cliente HTTP para comunicación con el módulo de Logística (Hoja de Ruta Móvil y Despacho) del Backend StarLife.
 */

const API_BASE = import.meta.env?.VITE_API_URL || 'http://localhost:3000/api';
const DEFAULT_TIMEOUT_MS = 15000;

export class ErrorLogisticaApi extends Error {
    constructor(message, { status = null, codigo = 'ERROR_HTTP', estadoIncierto = false, esMutacion = false } = {}) {
        super(message);
        this.name = 'ErrorLogisticaApi';
        this.status = status;
        this.codigo = codigo;
        this.estadoIncierto = estadoIncierto;
        this.esMutacion = esMutacion;
    }
}

async function requestLogistica(path, { method = 'GET', token, body, timeoutMs = DEFAULT_TIMEOUT_MS, fetchImpl = fetch, _reintentado = false } = {}) {
    const esMutacion = method !== 'GET' && method !== 'HEAD';
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

    let response;
    try {
        response = await fetchImpl(`${API_BASE}/logistica${path}`, {
            method,
            ...(typeof window !== 'undefined' ? { credentials: 'include' } : {}),
            headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
            ...(controller ? { signal: controller.signal } : {}),
        });
    } catch (err) {
        if (timer) clearTimeout(timer);
        const esTimeout = err?.name === 'AbortError';
        if (esMutacion) {
            throw new ErrorLogisticaApi(
                esTimeout
                    ? 'Se agotó el tiempo de espera tras enviar el cambio. No es seguro si el servidor alcanzó a guardarlo.'
                    : 'Se cortó la conexión con el servidor tras enviar el cambio. No es seguro si alcanzó a guardarse.',
                {
                    status: null,
                    codigo: esTimeout ? 'TIMEOUT' : 'RED_O_CORTE',
                    estadoIncierto: true,
                    esMutacion: true,
                }
            );
        }
        throw new ErrorLogisticaApi(
            esTimeout
                ? 'El servidor tardó demasiado en responder al consultar logística.'
                : 'No se pudo conectar con el servidor de logística. Verifica tu conexión.',
            {
                status: null,
                codigo: esTimeout ? 'TIMEOUT' : 'RED_O_CORTE',
                estadoIncierto: false,
                esMutacion: false,
            }
        );
    } finally {
        if (timer) clearTimeout(timer);
    }

    if (response.status === 401 && !_reintentado && typeof window !== 'undefined') {
        try {
            const { refreshAccessToken } = await import('./apiClient.js');
            const refreshed = await refreshAccessToken();
            if (refreshed?.token) {
                return requestLogistica(path, {
                    method,
                    token: refreshed.token,
                    body,
                    timeoutMs,
                    fetchImpl,
                    _reintentado: true,
                });
            }
        } catch {
            // Si el refresh falla, continuar con el flujo normal 401 hacia el UI
        }
    }

    let rawText = '';
    try {
        rawText = await response.text();
    } catch {
        throw new ErrorLogisticaApi(
            esMutacion
                ? 'Se interrumpió la lectura de respuesta del servidor tras el envío. No es seguro si se guardó.'
                : 'Se interrumpió la respuesta del servidor al consultar logística.',
            {
                status: response.status,
                codigo: 'RESPUESTA_INTERRUMPIDA',
                estadoIncierto: esMutacion,
                esMutacion,
            }
        );
    }

    let data = null;
    try {
        data = rawText ? JSON.parse(rawText) : {};
    } catch {
        throw new ErrorLogisticaApi(
            esMutacion
                ? 'El servidor devolvió una respuesta ilegible tras el envío. No es seguro si se guardó.'
                : 'El servidor devolvió una respuesta inválida al consultar logística.',
            {
                status: response.status,
                codigo: 'RESPUESTA_INVALIDA',
                estadoIncierto: esMutacion,
                esMutacion,
            }
        );
    }

    if (!response.ok) {
        const esErrorServidor5xx = response.status >= 500;
        const detalle = Array.isArray(data?.errors) && data.errors.length > 0
            ? data.errors.map((e) => e.mensaje).join(', ')
            : data?.message || 'Error al comunicarse con el servicio de logística';

        if (esMutacion && esErrorServidor5xx) {
            throw new ErrorLogisticaApi(
                `El servidor respondió con error interno (${response.status}) y no se puede confirmar si alcanzó a guardar.`,
                {
                    status: response.status,
                    codigo: 'SERVIDOR_5XX',
                    estadoIncierto: true,
                    esMutacion: true,
                }
            );
        }

        throw new ErrorLogisticaApi(detalle, {
            status: response.status,
            codigo: esErrorServidor5xx ? 'SERVIDOR_5XX' : 'HTTP_4XX',
            estadoIncierto: false,
            esMutacion,
        });
    }

    return data;
}

/**
 * Obtiene flota, choferes activos, pedidos elegibles y hojas de ruta para Despacho en Planta.
 */
export function getDespachoContextoApi(token) {
    return requestLogistica('/despacho/contexto', { token });
}

/**
 * Crea una nueva hoja de ruta Planificada en Planta.
 */
export function crearRutaDespachoApi(token, payload) {
    return requestLogistica('/despacho/rutas', {
        method: 'POST',
        token,
        body: payload,
    });
}

/**
 * Obtiene las hojas de ruta asignadas al chofer autenticado.
 * @param {string} token
 * @param {{ fecha?: string, choferId?: number }} [params]
 */
export function getMiRutaApi(token, params = {}) {
    const qs = new URLSearchParams();
    if (params.fecha) qs.set('fecha', params.fecha);
    if (params.choferId) qs.set('choferId', String(params.choferId));
    const query = qs.toString();
    return requestLogistica(`/mi-ruta${query ? `?${query}` : ''}`, { token });
}

/**
 * Inicia la salida de planta de una hoja de ruta ('Planificada' -> 'En Despacho').
 */
export function iniciarRutaApi(token, idHojaRuta) {
    return requestLogistica(`/mi-ruta/${encodeURIComponent(idHojaRuta)}/iniciar`, {
        method: 'PATCH',
        token,
    });
}

/**
 * Registra el resultado de una parada de entrega o incidencia en ruta.
 */
export function registrarResultadoParadaApi(token, idParada, payload) {
    return requestLogistica(`/paradas/${encodeURIComponent(idParada)}/resultado`, {
        method: 'PATCH',
        token,
        body: payload,
    });
}

/**
 * Cierra la ejecución de paradas en campo ('En Despacho' -> 'Completada').
 */
export function completarRutaApi(token, idHojaRuta) {
    return requestLogistica(`/mi-ruta/${encodeURIComponent(idHojaRuta)}/completar`, {
        method: 'PATCH',
        token,
    });
}
