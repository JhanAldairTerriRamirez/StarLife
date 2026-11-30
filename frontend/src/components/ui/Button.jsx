import React from 'react';

const VARIANTES_BOTON = {
    primary: 'bg-[#0369a1] hover:bg-sky-600 active:bg-sky-800 text-white border-transparent shadow-xs shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]',
    secondary: 'bg-white hover:bg-slate-50 active:bg-slate-100 text-[#1e293b] border-[rgba(226,232,240,0.9)] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]',
    danger: 'bg-rose-700 hover:bg-rose-600 active:bg-rose-800 text-white border-transparent shadow-xs',
    ghost: 'bg-transparent hover:bg-slate-100 active:bg-slate-200 text-slate-700 border-transparent',
};

/**
 * Button: Botón oficial estilo StarLife / Figma.
 * Esquinas redondeadas de 8px (rounded-[8px]) y altura accesible WCAG min-h-[44px].
 */
export default function Button({
    variant = 'primary',
    children,
    icon: Icon = null,
    iconSrc = null,
    isFullWidth = false,
    minHeight = 'min-h-[44px]',
    disabled = false,
    pill = false,
    className = '',
    type = 'button',
    ...props
}) {
    const estiloVariante = VARIANTES_BOTON[variant] || VARIANTES_BOTON.primary;

    return (
        <button
            type={type}
            disabled={disabled}
            data-pill={pill ? 'true' : undefined}
            className={`inline-flex items-center justify-center gap-[8px] px-[14px] py-[6px] rounded-[8px] border font-medium text-[14px] leading-[20px] transition-all duration-140 select-none cursor-pointer ${minHeight} ${
                disabled
                    ? 'opacity-50 cursor-not-allowed bg-[#f8fafc] text-[#64748b] border-[#e2e8f0] shadow-none'
                    : `${estiloVariante} active:scale-[0.98]`
            } ${isFullWidth ? 'w-full' : 'w-auto'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 focus-visible:ring-offset-2 ${className}`}
            {...props}
        >
            {iconSrc ? (
                <img src={iconSrc} alt="" className="size-[14px] shrink-0" aria-hidden="true" />
            ) : Icon ? (
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : null}
            {children && <span>{children}</span>}
        </button>
    );
}
