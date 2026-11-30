/**
 * Cliente HTTP para comunicación con el módulo de Autenticación del Backend
 */

import {
    apiRequest,
    getAccessToken,
    refreshAccessToken,
    setAccessToken,
} from './apiClient';

/**
 * Iniciar sesión con correo electrónico o número de celular
 * @param {Object} credentials
 * @param {string} credentials.identificador
 * @param {string} credentials.password
 */
export async function loginApi({ identificador, password }) {
    const data = await apiRequest('/auth/login', {
        method: 'POST',
        auth: false,
        retryOn401: false,
        body: JSON.stringify({ identificador, password }),
        errorMessage: 'Error al iniciar sesión en el servidor',
    });

    if (data?.data?.token) {
        setAccessToken(data.data.token);
    }

    return data;
}

/**
 * Iniciar sesión o registro comercial con Google OAuth 2.0
 * @param {Object} param0
 * @param {string} [param0.credential] Token ID de Google
 * @param {string} [param0.access_token] Token de acceso OAuth
 */
export async function loginWithGoogleApi({ credential, access_token }) {
    const data = await apiRequest('/auth/google', {
        method: 'POST',
        auth: false,
        retryOn401: false,
        body: JSON.stringify({ credential, access_token }),
        errorMessage: 'Error al autenticar con Google',
    });

    if (data?.data?.token) {
        setAccessToken(data.data.token);
    }

    return data;
}

/**
 * Registro de un nuevo Cliente B2B
 * @param {Object} clienteData
 */
export async function registerApi(clienteData) {
    const data = await apiRequest('/auth/register', {
        method: 'POST',
        auth: false,
        retryOn401: false,
        body: JSON.stringify(clienteData),
        errorMessage: 'Error al procesar el registro comercial',
    });

    if (data?.data?.token) {
        setAccessToken(data.data.token);
    }

    return data;
}

/**
 * Obtener perfil del usuario autenticado actual mediante su Token JWT
 * @param {string} [token]
 */
export async function getMeApi(token) {
    return apiRequest('/auth/me', {
        method: 'GET',
        token: token ?? getAccessToken(),
        cache: 'no-store',
        errorMessage: 'Sesión inválida o expirada',
    });
}

/**
 * Renueva el Access Token en memoria usando la cookie HttpOnly (single-flight).
 */
export async function refreshApi() {
    const { raw } = await refreshAccessToken();
    return raw;
}

/**
 * Cierra la sesión actual revocando el Refresh Token y limpiando la cookie HttpOnly.
 */
export async function logoutApi() {
    try {
        return await apiRequest('/auth/logout', {
            method: 'POST',
            auth: false,
            retryOn401: false,
            errorMessage: 'Error al cerrar sesión',
        });
    } finally {
        setAccessToken(null);
    }
}

/**
 * Cierra todas las sesiones activas del usuario autenticado.
 * @param {string} [token]
 */
export async function logoutAllApi(token) {
    const data = await apiRequest('/auth/logout-all', {
        method: 'POST',
        token: token ?? getAccessToken(),
        errorMessage: 'Error al cerrar todas las sesiones',
    });
    setAccessToken(null);
    return data;
}

/**
 * Cambia la contraseña del usuario autenticado y revoca todas sus sesiones activas.
 * @param {string} [token]
 * @param {{ currentPassword: string, newPassword: string }} payload
 */
export async function changePasswordApi(token, payload) {
    const tokenArg = typeof token === 'object' && token !== null ? undefined : token;
    const bodyPayload = typeof token === 'object' && token !== null ? token : payload;

    return apiRequest('/auth/password', {
        method: 'PATCH',
        token: tokenArg ?? getAccessToken(),
        body: JSON.stringify(bodyPayload),
        errorMessage: 'Error al actualizar la contraseña',
    });
}
