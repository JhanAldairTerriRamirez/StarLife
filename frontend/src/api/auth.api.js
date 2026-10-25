/**
 * Cliente HTTP para comunicación con el módulo de Autenticación del Backend
 */

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

/**
 * Iniciar sesión con correo electrónico o número de celular
 * @param {Object} credentials
 * @param {string} credentials.identificador
 * @param {string} credentials.password
 */
export async function loginApi({ identificador, password }) {
    const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ identificador, password })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Error al iniciar sesión en el servidor');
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
    const response = await fetch(`${API_BASE}/auth/google`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ credential, access_token })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Error al autenticar con Google');
    }

    return data;
}

/**
 * Registro de un nuevo Cliente B2B
 * @param {Object} clienteData
 */
export async function registerApi(clienteData) {
    const response = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(clienteData)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Error al procesar el registro comercial');
    }

    return data;
}

/**
 * Obtener perfil del usuario autenticado actual mediante su Token JWT
 * @param {string} token
 */
export async function getMeApi(token) {
    const response = await fetch(`${API_BASE}/auth/me`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Sesión inválida o expirada');
    }

    return data;
}
