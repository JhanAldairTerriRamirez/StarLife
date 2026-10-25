import React, { createContext, useContext, useState, useEffect } from 'react';
import { loginApi, registerApi, getMeApi, loginWithGoogleApi } from '../api/auth.api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(() => localStorage.getItem('starlife_token') || sessionStorage.getItem('starlife_token') || null);
    const [loading, setLoading] = useState(true);

    // Al montar la aplicación, si existe un token en localStorage o sessionStorage, validar contra el servidor
    useEffect(() => {
        async function hidratarSesion() {
            const tokenGuardado = localStorage.getItem('starlife_token') || sessionStorage.getItem('starlife_token');
            if (!tokenGuardado) {
                setLoading(false);
                return;
            }

            try {
                const response = await getMeApi(tokenGuardado);
                setUser(response.data);
                setToken(tokenGuardado);
                if (localStorage.getItem('starlife_token')) {
                    localStorage.setItem('starlife_usuario', JSON.stringify(response.data));
                } else {
                    sessionStorage.setItem('starlife_usuario', JSON.stringify(response.data));
                }
            } catch (error) {
                console.warn('[AuthContext] Sesión previa expirada o inválida:', error.message);
                localStorage.removeItem('starlife_token');
                localStorage.removeItem('starlife_usuario');
                sessionStorage.removeItem('starlife_token');
                sessionStorage.removeItem('starlife_usuario');
                setUser(null);
                setToken(null);
            } finally {
                setLoading(false);
            }
        }

        hidratarSesion();
    }, []);

    /**
     * Iniciar sesión en el backend y persistir credenciales según preferencia 'recordarme'
     * @param {string} identificador Teléfono o correo
     * @param {string} password Contraseña
     * @param {boolean} recordar Si es false, almacena la sesión solo en sessionStorage
     */
    const login = async (identificador, password, recordar = true) => {
        const response = await loginApi({ identificador, password });
        const { token: nuevoToken, usuario } = response.data;

        setToken(nuevoToken);
        setUser(usuario);

        if (recordar) {
            localStorage.setItem('starlife_token', nuevoToken);
            localStorage.setItem('starlife_usuario', JSON.stringify(usuario));
            localStorage.setItem('starlife_recordar_id', identificador);
            localStorage.setItem('starlife_recordarme', 'true');
            sessionStorage.removeItem('starlife_token');
            sessionStorage.removeItem('starlife_usuario');
        } else {
            sessionStorage.setItem('starlife_token', nuevoToken);
            sessionStorage.setItem('starlife_usuario', JSON.stringify(usuario));
            localStorage.removeItem('starlife_token');
            localStorage.removeItem('starlife_usuario');
            localStorage.removeItem('starlife_recordar_id');
            localStorage.setItem('starlife_recordarme', 'false');
        }

        return usuario;
    };

    /**
     * Registrar un nuevo cliente B2B y auto-iniciar sesión
     */
    const register = async (datosCliente) => {
        const response = await registerApi(datosCliente);
        const { token: nuevoToken, usuario } = response.data;

        setToken(nuevoToken);
        setUser(usuario);

        localStorage.setItem('starlife_token', nuevoToken);
        localStorage.setItem('starlife_usuario', JSON.stringify(usuario));

        return usuario;
    };

    /**
     * Iniciar sesión o registrarse con Google OAuth 2.0
     * @param {Object} params { credential, access_token }
     */
    const loginWithGoogle = async ({ credential, access_token }) => {
        const response = await loginWithGoogleApi({ credential, access_token });
        const { token: nuevoToken, usuario } = response.data;

        setToken(nuevoToken);
        setUser(usuario);

        localStorage.setItem('starlife_token', nuevoToken);
        localStorage.setItem('starlife_usuario', JSON.stringify(usuario));

        return usuario;
    };

    /**
     * Cerrar sesión y limpiar almacenamiento local y de sesión
     */
    const logout = () => {
        localStorage.removeItem('starlife_token');
        localStorage.removeItem('starlife_usuario');
        sessionStorage.removeItem('starlife_token');
        sessionStorage.removeItem('starlife_usuario');
        setUser(null);
        setToken(null);
    };

    const value = {
        user,
        token,
        isAuthenticated: Boolean(user && token),
        loading,
        login,
        register,
        loginWithGoogle,
        logout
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
