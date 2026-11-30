import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function RequireRole({
    roles = [],
    mensajeRestringido = 'Acceso restringido. Tu usuario no tiene permisos para ingresar a este módulo.',
    children,
}) {
    const { user, token, isAuthenticated, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return (
            <div
                role="status"
                aria-live="polite"
                aria-label="Cargando"
                className="min-h-screen w-full bg-slate-50/80 flex flex-col items-center justify-center px-6"
            >
                <div className="flex flex-col items-center gap-4">
                    <img
                        src="/starlife-logo.webp"
                        alt="StarLife"
                        width="120"
                        height="40"
                        className="h-9 w-auto object-contain select-none"
                    />
                    <div className="w-44 h-1 rounded-full bg-slate-200/90 overflow-hidden">
                        <div className="starlife-loading-bar" />
                    </div>
                    <p className="text-xs font-medium text-slate-500 tracking-wide">
                        Cargando...
                    </p>
                </div>
            </div>
        );
    }

    if (!isAuthenticated || !token || !user) {
        return <Navigate to="/login" replace state={{ from: location }} />;
    }

    const rol = user?.rol?.nombre_rol || user?.nombre_rol || user?.rol_nombre;
    const rolesPermitidos = Array.isArray(roles) ? roles : [roles];

    if (!rol || !rolesPermitidos.includes(rol)) {
        return (
            <main role="alert" className="min-h-[60vh] flex items-center justify-center p-6">
                <div className="max-w-md w-full bg-white border border-rose-200 rounded-2xl p-6 text-center shadow-xs space-y-4">
                    <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center mx-auto">
                        <ShieldAlert className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <div className="space-y-1.5">
                        <h1 className="text-lg font-bold text-slate-900">
                            Acceso restringido
                        </h1>
                        <p className="text-sm text-slate-600 leading-relaxed">
                            {mensajeRestringido}
                        </p>
                    </div>
                    <div className="flex items-center justify-center gap-3 pt-1">
                        <Link
                            to="/"
                            className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                        >
                            Ir al inicio
                        </Link>
                        <Link
                            to="/login"
                            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white transition-colors"
                        >
                            Cambiar de cuenta
                        </Link>
                    </div>
                </div>
            </main>
        );
    }

    return children ?? <Outlet />;
}
