/**
 * Cliente HTTP centralizado para StarLife S.A.C.
 * - Mantiene el Access Token JWT exclusivamente en memoria de módulo (cero almacenamiento en storage).
 * - Envía siempre `credentials: 'include'` para cookies HttpOnly (/api/auth).
 * - Implementa cola única (single-flight lock) para `refreshAccessToken()` ante 401 concurrentes.
 */

export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const AUTH_NO_REFRESH_PATHS = new Set([
    '/auth/login',
    '/auth/register',
    '/auth/google',
    '/auth/refresh',
    '/auth/logout',
]);

let accessToken = null;
let tokenVersion = 0;
let refreshPromise = null;
let authCallbacks = {
    onTokenRefreshed: null,
    onSessionExpired: null,
};

/**
 * Actualiza el Access Token en memoria de módulo.
 * @param {string|null} token
 */
export function setAccessToken(token) {
    tokenVersion += 1;
    accessToken = token || null;
}

/**
 * Obtiene el Access Token vigente desde memoria de módulo.
 * @returns {string|null}
 */
export function getAccessToken() {
    return accessToken;
}

/**
 * Registra los callbacks de ciclo de sesión desde AuthContext.
 * @param {{ onTokenRefreshed?: Function, onSessionExpired?: Function }} callbacks
 */
export function setAuthCallbacks({ onTokenRefreshed, onSessionExpired } = {}) {
    authCallbacks = {
        onTokenRefreshed: typeof onTokenRefreshed === 'function' ? onTokenRefreshed : null,
        onSessionExpired: typeof onSessionExpired === 'function' ? onSessionExpired : null,
    };
}

function normalizeEndpoint(endpoint) {
    const raw = String(endpoint || '');
    const withoutBase = raw.startsWith(API_BASE) ? raw.slice(API_BASE.length) : raw;
    const pathOnly = withoutBase.split('?')[0];
    const withLeadingSlash = pathOnly.startsWith('/') ? pathOnly : `/${pathOnly}`;
    return withLeadingSlash.replace(/\/+$/, '') || '/';
}

function buildApiError(status, data, fallbackMessage) {
    const error = new Error(data?.message || fallbackMessage || `Error HTTP ${status}`);
    error.status = status;
    error.data = data;
    return error;
}

/**
 * Renueva el Access Token usando la cookie HttpOnly mediante POST /api/auth/refresh.
 * Utiliza un lock single-flight para que múltiples 401 concurrentes disparen una única petición.
 */
export async function refreshAccessToken() {
    if (refreshPromise) {
        return refreshPromise;
    }

    const startVersion = tokenVersion;

    refreshPromise = (async () => {
        try {
            const response = await fetch(`${API_BASE}/auth/refresh`, {
                method: 'POST',
                credentials: 'include',
                cache: 'no-store',
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok || !data?.data?.token) {
                throw buildApiError(response.status, data, 'Sesión inválida o expirada');
            }

            const { token, usuario } = data.data;

            // Solo aplicar si la sesión no cambió manualmente mientras el refresh estaba en vuelo
            if (tokenVersion === startVersion) {
                setAccessToken(token);
                authCallbacks.onTokenRefreshed?.({ token, usuario });
            }

            return { token, usuario, raw: data };
        } catch (error) {
            if (tokenVersion === startVersion) {
                setAccessToken(null);
                authCallbacks.onSessionExpired?.(error);
            }
            throw error;
        } finally {
            refreshPromise = null;
        }
    })();

    return refreshPromise;
}

/**
 * Ejecuta una petición HTTP con `credentials: 'include'` y auto-refresh único ante 401.
 *
 * @param {string} endpoint Ruta relativa a API_BASE (ej. '/pedidos/activo')
 * @param {Object} [options]
 * @param {string|null} [options.token] Token JWT explícito (por defecto usa getAccessToken())
 * @param {boolean} [options.auth=true] Si adjunta cabecera Authorization Bearer
 * @param {boolean} [options.retryOn401=true] Si reintenta tras refrescar ante 401
 * @param {string} [options.errorMessage] Mensaje de error por defecto
 */
export async function apiRequest(endpoint, options = {}) {
    const {
        token,
        auth = true,
        retryOn401 = true,
        errorMessage,
        headers: customHeaders = {},
        ...fetchOptions
    } = options;

    const normalizedPath = normalizeEndpoint(endpoint);
    const skipRefresh = !retryOn401 || AUTH_NO_REFRESH_PATHS.has(normalizedPath);
    const url = endpoint.startsWith('http')
        ? endpoint
        : `${API_BASE}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

    const isFormData = typeof FormData !== 'undefined' && fetchOptions.body instanceof FormData;

    const executeFetch = async (bearerToken) => {
        const headers = {
            ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
            ...customHeaders,
        };

        if (auth && bearerToken) {
            headers.Authorization = `Bearer ${bearerToken}`;
        }

        const response = await fetch(url, {
            ...fetchOptions,
            credentials: 'include',
            headers,
        });

        const data = await response.json().catch(() => ({}));
        return { response, data };
    };

    const initialToken = auth ? (token ?? getAccessToken()) : null;
    let { response, data } = await executeFetch(initialToken);

    const isWrongCurrentPassword =
        normalizedPath === '/auth/password' &&
        response.status === 401 &&
        /contraseña actual/i.test(data?.message || '');

    if (response.status === 401 && auth && !skipRefresh && !isWrongCurrentPassword) {
        if (fetchOptions.signal?.aborted) {
            throw buildApiError(response.status, data, errorMessage);
        }

        const refreshed = await refreshAccessToken();
        const retryToken = getAccessToken() || refreshed.token;
        ({ response, data } = await executeFetch(retryToken));
    }

    if (!response.ok) {
        throw buildApiError(response.status, data, errorMessage);
    }

    return data;
}
