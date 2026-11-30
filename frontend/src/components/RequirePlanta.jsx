import RequireRole from './RequireRole';

export const ROLES_PLANTA = ['ADMINISTRADOR', 'CAJERO', 'SUPERVISOR_PLANTA'];

export default function RequirePlanta() {
    return (
        <RequireRole
            roles={ROLES_PLANTA}
            mensajeRestringido="Acceso restringido al personal de planta. Tu usuario no tiene permisos para operar Caja."
        />
    );
}
