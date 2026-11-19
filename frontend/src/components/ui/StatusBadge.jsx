import React from 'react';

const VARIANTES = {
    // Estados de éxito / finalizados / pagados
    success: "bg-emerald-50 text-emerald-700 border-emerald-200",
    // Estados de alerta / en proceso / en ruta
    warning: "bg-amber-50 text-amber-700 border-amber-200",
    // Estados de error / merma / rechazado
    danger: "bg-rose-50 text-rose-700 border-rose-200",
    // Estados informativos / en custodia
    info: "bg-sky-50 text-sky-700 border-sky-200",
    // Estados neutros / inactivos
    neutral: "bg-slate-100 text-slate-600 border-slate-200",
};

/**
 * StatusBadge: Chip compacto de estado operativo (22px de alto).
 * Cumple WCAG AA y la regla de máximo 3 acentos en pantalla.
 * 
 * Props:
 * - variant: 'success' | 'warning' | 'danger' | 'info' | 'neutral'
 * - children: Texto del estado
 * - icon: Componente Lucide React opcional
 * - className: Clases adicionales opcionales
 */
export default function StatusBadge({ 
    variant = 'neutral', 
    children, 
    icon: Icon = null,
    className = ""
}) {
    const estilo = VARIANTES[variant] || VARIANTES.neutral;

    return (
        <span 
            className={`inline-flex items-center gap-1.5 h-[22px] px-2 py-0.5 text-xs font-semibold rounded-md border ${estilo} whitespace-nowrap leading-none select-none ${className}`}
        >
            {Icon && <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />}
            <span>{children}</span>
        </span>
    );
}
