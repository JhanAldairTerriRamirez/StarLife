import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const RUTAS_INICIO_POR_ROL = {
    ADMINISTRADOR: '/planta',
    SUPERVISOR_PLANTA: '/planta/inventario',
    CAJERO: '/planta/caja',
    CHOFER: '/reparto',
    CLIENTE_B2B: '/cliente',
};

/**
 * RutaProtegida: Guardián RBAC reutilizable que verifica sesión autenticada y rol permitido.
 */
export default function RutaProtegida({ rolesPermitidos = [], children }) {
    const { user, isAuthenticated, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return (
            <div className="min-h-screen w-full bg-[#f4f7fb] flex flex-col items-center justify-center gap-3 p-6 font-sans">
                <div className="size-10 rounded-full border-4 border-sky-100 border-t-[#0369a1] animate-spin" aria-hidden="true" />
                <p className="text-sm font-medium text-slate-600">Verificando sesión...</p>
            </div>
        );
    }

    if (!isAuthenticated || !user) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    const rolUsuario = user?.rol?.nombre_rol || user?.rol || '';

    if (rolesPermitidos.length > 0 && !rolesPermitidos.includes(rolUsuario)) {
        const destino = RUTAS_INICIO_POR_ROL[rolUsuario] || '/login';
        return <Navigate to={destino} replace />;
    }

    return children;
}
