import React from 'react';

const VARIANTES_BOTON = {
    // Primario: Un solo botón dominante por pantalla
    primary: "bg-sky-700 hover:bg-sky-600 active:bg-sky-800 text-white border-transparent shadow-2xs",
    // Secundario: Acciones de soporte, filtros o cancelación
    secondary: "bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-700 border-slate-200 shadow-2xs",
    // Destructivo: Acciones irreversibles (anulación, rechazo)
    danger: "bg-rose-700 hover:bg-rose-600 active:bg-rose-800 text-white border-transparent shadow-2xs",
    // Fantasma / Plano: Enlaces de icono o cabeceras
    ghost: "bg-transparent hover:bg-slate-100 active:bg-slate-200 text-slate-600 border-transparent",
};

/**
 * Button: Primitiva de botón industrial para planta (Emil Design Eng + WCAG AA).
 * 
 * Props:
 * - variant: 'primary' | 'secondary' | 'danger' | 'ghost'
 * - icon: Componente Lucide React opcional
 * - isFullWidth: Ocupar 100% del ancho
 * - minHeight: Altura mínima táctil (defecto: 'min-h-[36px]')
 * - disabled: Booleano
 */
export default function Button({
    variant = 'primary',
    children,
    icon: Icon = null,
    isFullWidth = false,
    minHeight = "min-h-[36px]",
    disabled = false,
    className = "",
    type = "button",
    ...props
}) {
    const estiloVariante = VARIANTES_BOTON[variant] || VARIANTES_BOTON.primary;

    return (
        <button
            type={type}
            disabled={disabled}
            className={`inline-flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-lg border font-medium text-sm transition-all duration-140 select-none cursor-pointer ${minHeight} ${
                disabled 
                    ? "opacity-50 cursor-not-allowed bg-slate-100 text-slate-400 border-slate-200" 
                    : `${estiloVariante} active:scale-[0.98]`
            } ${isFullWidth ? "w-full" : "w-auto"} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 focus-visible:ring-offset-2 ${className}`}
            {...props}
        >
            {Icon && <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />}
            {children && <span>{children}</span>}
        </button>
    );
}
