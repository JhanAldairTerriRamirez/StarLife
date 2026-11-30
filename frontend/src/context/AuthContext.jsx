import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    loginApi,
    loginWithGoogleApi,
    logoutAllApi,
    logoutApi,
    refreshApi,
    registerApi,
} from '../api/auth.api';
import { setAccessToken, setAuthCallbacks } from '../api/apiClient';

const AuthContext = createContext(null);

const SENSITIVE_STORAGE_KEYS = [
    'starlife_token',
    'starlife_usuario',
    'starlife_recordar_id',
    'starlife_recordarme',
    'starlife_pedidos',
    'starlife_pedidos_ruta',
    'starlife_gastos',
    'starlife_pedido_borrador',
    'starlife_borrador_pedido',
];

const SENSITIVE_STORAGE_PREFIXES = [
    'starlife_pedido_borrador',
    'starlife_borrador',
    'starlife_draft',
];

/**
 * Elimina de localStorage y sessionStorage cualquier rastro sensible de tokens,
 * perfil de sesión o cachés/borradores locales de pedidos y rutas.
 */
export function clearClientSensitiveStorage() {
    if (typeof window === 'undefined') return;

    const storages = [];
    try {
        if (window.localStorage) storages.push(window.localStorage);
    } catch { /* noop */ }
    try {
        if (window.sessionStorage) storages.push(window.sessionStorage);
    } catch { /* noop */ }

    for (const storage of storages) {
        for (const key of SENSITIVE_STORAGE_KEYS) {
            try {
                storage.removeItem(key);
            } catch { /* noop */ }
        }

        try {
            const dynamicKeys = [];
            for (let i = 0; i < storage.length; i += 1) {
                const key = storage.key(i);
                if (key && SENSITIVE_STORAGE_PREFIXES.some((prefix) => key.startsWith(prefix))) {
                    dynamicKeys.push(key);
                }
            }
            for (const key of dynamicKeys) {
                storage.removeItem(key);
            }
        } catch { /* noop */ }
    }
}

export function AuthProvider({ children }) {
    const navigate = useNavigate();
    const location = useLocation();
    const locationRef = useRef(location);
    locationRef.current = location;
    const navigateRef = useRef(navigate);
    navigateRef.current = navigate;

    const [user, setUser] = useState(null);
    const [token, setToken] = useState(null);
    const [loading, setLoading] = useState(true);

    const hasActiveSessionRef = useRef(false);
    const authGenRef = useRef(0);

    const clearInMemorySession = useCallback(() => {
        setAccessToken(null);
        setUser(null);
        setToken(null);
        clearClientSensitiveStorage();
    }, []);

    // Registrar callbacks de auto-refresh y expiración en apiClient e hidratar vía cookie HttpOnly
    useEffect(() => {
        let activo = true;
        const gen = authGenRef.current;

        setAuthCallbacks({
            onTokenRefreshed: ({ token: nuevoToken, usuario }) => {
                if (!activo) return;
                hasActiveSessionRef.current = true;
                setToken(nuevoToken || null);
                if (usuario) {
                    setUser(usuario);
                }
            },
            onSessionExpired: () => {
                if (!activo) return;
                const teniaSesionActiva = hasActiveSessionRef.current;
                hasActiveSessionRef.current = false;
                authGenRef.current += 1;
                clearInMemorySession();

                if (teniaSesionActiva) {
                    const currentPath = locationRef.current?.pathname || '/';
                    if (currentPath !== '/login' && currentPath !== '/registro') {
                        navigateRef.current('/login', {
                            replace: true,
                            state: { from: locationRef.current },
                        });
                    }
                }
            },
        });

        async function hidratarSesion() {
            if (hasActiveSessionRef.current) {
                if (activo) setLoading(false);
                return;
            }
            try {
                const response = await refreshApi();
                if (!activo || gen !== authGenRef.current) return;

                const { token: nuevoToken, usuario } = response?.data || {};
                if (nuevoToken && usuario) {
                    hasActiveSessionRef.current = true;
                    setAccessToken(nuevoToken);
                    setToken(nuevoToken);
                    setUser(usuario);
                } else {
                    hasActiveSessionRef.current = false;
                    clearInMemorySession();
                }
            } catch {
                if (!activo || gen !== authGenRef.current) return;
                hasActiveSessionRef.current = false;
                clearInMemorySession();
            } finally {
                if (activo) {
                    setLoading(false);
                }
            }
        }

        hidratarSesion();

        return () => {
            activo = false;
            setAuthCallbacks({});
        };
    }, [clearInMemorySession]);

    /**
     * Iniciar sesión en el backend manteniendo Access Token solo en memoria.
     * @param {string} identificador Teléfono o correo
     * @param {string} password Contraseña
     * @param {boolean} recordar Preferencia de recordar identificador de acceso
     */
    const login = async (identificador, password) => {
        authGenRef.current += 1;
        const response = await loginApi({ identificador, password });
        const { token: nuevoToken, usuario } = response.data;

        hasActiveSessionRef.current = true;
        setAccessToken(nuevoToken);
        setToken(nuevoToken);
        setUser(usuario);

        if (typeof window !== 'undefined' && window.localStorage) {
            window.localStorage.removeItem('starlife_recordar_id');
            window.localStorage.removeItem('starlife_recordarme');
        }

        return usuario;
    };

    /**
     * Registrar un nuevo cliente B2B y auto-iniciar sesión en memoria
     */
    const register = async (datosCliente) => {
        authGenRef.current += 1;
        const response = await registerApi(datosCliente);
        const { token: nuevoToken, usuario } = response.data;

        hasActiveSessionRef.current = true;
        setAccessToken(nuevoToken);
        setToken(nuevoToken);
        setUser(usuario);

        return usuario;
    };

    /**
     * Iniciar sesión o registrarse con Google OAuth 2.0
     * @param {Object} params { credential, access_token }
     */
    const loginWithGoogle = async ({ credential, access_token }) => {
        authGenRef.current += 1;
        const response = await loginWithGoogleApi({ credential, access_token });
        const { token: nuevoToken, usuario } = response.data;

        hasActiveSessionRef.current = true;
        setAccessToken(nuevoToken);
        setToken(nuevoToken);
        setUser(usuario);

        return usuario;
    };

    /**
     * Cerrar sesión en backend (cookie HttpOnly) y limpiar memoria + cachés sensibles locales
     */
    const logout = async () => {
        authGenRef.current += 1;
        hasActiveSessionRef.current = false;
        try {
            await logoutApi();
        } catch (error) {
            console.warn('[AuthContext] Error cerrando sesión en servidor:', error?.message);
        } finally {
            clearInMemorySession();
        }
    };

    /**
     * Cerrar todas las sesiones activas del usuario y limpiar estado local
     */
    const logoutAll = async () => {
        authGenRef.current += 1;
        hasActiveSessionRef.current = false;
        try {
            await logoutAllApi(token);
        } finally {
            clearInMemorySession();
        }
    };

    const value = {
        user,
        token,
        isAuthenticated: Boolean(user && token),
        loading,
        login,
        register,
        loginWithGoogle,
        logout,
        logoutAll,
        clearClientSensitiveStorage,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

/**
 * Hook para consumir el estado y métodos de autenticación en cualquier componente
 */
export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth debe ser utilizado dentro de un <AuthProvider>');
    }
    return context;
}
