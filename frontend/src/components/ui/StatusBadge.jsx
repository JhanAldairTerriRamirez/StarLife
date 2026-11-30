import React from 'react';

const VARIANTES = {
    outline: 'bg-white text-[#334155] border-[rgba(226,232,240,0.9)] hover:bg-slate-50',
    neutral: 'bg-white text-[#334155] border-[rgba(226,232,240,0.9)] hover:bg-slate-50',
    info: 'bg-white text-[#334155] border-[rgba(226,232,240,0.9)] hover:bg-slate-50',
    warning: 'bg-white text-[#334155] border-[rgba(226,232,240,0.9)] hover:bg-slate-50',
    success: 'bg-white text-[#334155] border-[rgba(226,232,240,0.9)] hover:bg-slate-50',
    danger: 'bg-[rgba(255,241,242,0.8)] text-[#be123c] border-[rgba(254,205,211,0.9)] hover:bg-rose-100/60',
};

const ICON_COLORS = {
    outline: 'text-slate-500',
    neutral: 'text-slate-500',
    info: 'text-sky-600',
    warning: 'text-amber-600',
    success: 'text-emerald-600',
    danger: 'text-rose-600',
};

/**
 * StatusBadge: Badge oficial estilo StarLife / Figma.
 * Geometría rectangular precisa (rounded-[6px]), altura h-[24px], borde fino y soporte para iconSrc SVG de Figma o icono Lucide.
 */
export default function StatusBadge({
    variant = 'outline',
    children,
    icon: Icon = null,
    iconSrc = null,
    className = ''
}) {
    const estilo = VARIANTES[variant] || VARIANTES.outline;
    const defaultIconColor = ICON_COLORS[variant] || 'text-slate-500';

    return (
        <span
            className={`inline-flex items-center gap-[6px] h-[24px] px-[10px] py-[2px] text-[12px] leading-[12px] font-medium rounded-[6px] border ${estilo} whitespace-nowrap select-none shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] transition-colors ${className}`}
        >
            {iconSrc ? (
                <img src={iconSrc} alt="" className="size-[12px] shrink-0" aria-hidden="true" />
            ) : Icon ? (
                <Icon className={`w-3 h-3 shrink-0 ${defaultIconColor}`} aria-hidden="true" />
            ) : null}
            <span>{children}</span>
        </span>
    );
}
