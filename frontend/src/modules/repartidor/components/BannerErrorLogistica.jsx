import React from 'react';
import { AlertTriangle, RefreshCw, ShieldAlert, CheckCircle2, X } from 'lucide-react';
import Button from '../../../components/ui/Button';

const ESTILOS_POR_TIPO = {
    INCERTIDUMBRE_PENDIENTE: {
        container: 'bg-rose-50 border-rose-300 text-rose-950',
        icon: ShieldAlert,
        iconColor: 'text-rose-700',
        titulo: 'Conexión interrumpida — Estado sin confirmar',
    },
    INCERTIDUMBRE_VERIFICADA: {
        container: 'bg-amber-50 border-amber-300 text-amber-950',
        icon: CheckCircle2,
        iconColor: 'text-amber-700',
        titulo: 'Estado real actualizado desde el servidor',
    },
    MUTACION: {
        container: 'bg-rose-50 border-rose-200 text-rose-900',
        icon: AlertTriangle,
        iconColor: 'text-rose-700',
        titulo: 'No se pudo guardar en el servidor',
    },
    CARGA: {
        container: 'bg-rose-50 border-rose-200 text-rose-900',
        icon: AlertTriangle,
        iconColor: 'text-rose-700',
        titulo: 'Error al consultar el servidor',
    },
};

export default function BannerErrorLogistica({
    errorOperacion,
    cargando = false,
    onConsultarEstadoReal,
    onReintentar,
    onDescartar,
}) {
    if (!errorOperacion) return null;

    const cfg = ESTILOS_POR_TIPO[errorOperacion.tipo] || ESTILOS_POR_TIPO.MUTACION;
    const Icon = cfg.icon;

    return (
        <div
            role={errorOperacion.bloqueoEscritura ? 'alert' : 'status'}
            className={`border rounded-[14px] p-3.5 text-xs space-y-2.5 ${cfg.container}`}
        >
            <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                    <Icon className={`size-4 shrink-0 mt-0.5 ${cfg.iconColor}`} aria-hidden="true" />
                    <div className="space-y-0.5 min-w-0">
                        <p className="font-bold">{cfg.titulo}</p>
                        <p className="leading-relaxed">{errorOperacion.mensaje}</p>
                    </div>
                </div>
                {!errorOperacion.bloqueoEscritura && typeof onDescartar === 'function' && (
                    <button
                        type="button"
                        onClick={onDescartar}
                        aria-label="Cerrar aviso"
                        className="p-1 rounded hover:bg-black/5 shrink-0 cursor-pointer"
                    >
                        <X className="size-3.5" aria-hidden="true" />
                    </button>
                )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
                {errorOperacion.bloqueoEscritura && typeof onConsultarEstadoReal === 'function' && (
                    <Button
                        variant="primary"
                        icon={RefreshCw}
                        onClick={onConsultarEstadoReal}
                        disabled={cargando}
                    >
                        {cargando ? 'Consultando servidor...' : 'Consultar estado real'}
                    </Button>
                )}
                {!errorOperacion.bloqueoEscritura &&
                    (errorOperacion.tipo === 'CARGA' || errorOperacion.tipo === 'MUTACION') &&
                    typeof onReintentar === 'function' && (
                        <Button
                            variant="secondary"
                            icon={RefreshCw}
                            onClick={onReintentar}
                            disabled={cargando}
                        >
                            {cargando ? 'Reintentando...' : 'Reintentar'}
                        </Button>
                    )}
            </div>
        </div>
    );
}
