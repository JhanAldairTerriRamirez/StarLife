import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ROLES_PLANTA = new Set(['ADMINISTRADOR', 'CAJERO', 'SUPERVISOR_PLANTA']);

export default function RequirePlanta() {
    const { user, token, loading } = useAuth();
    const location = useLocation();
    if (loading) return <div role="status" className="p-8 text-center">Verificando sesión de StarLife...</div>;
    if (!token || !user) return <Navigate to="/login" replace state={{ from: location }} />;
    const rol = user?.rol?.nombre_rol || user?.nombre_rol || user?.rol_nombre;
    if (!ROLES_PLANTA.has(rol)) {
        return <main role="alert" className="p-8 text-center">Acceso restringido al personal de planta. Tu usuario no tiene permisos para operar Caja.</main>;
    }
    return <Outlet />;
}
