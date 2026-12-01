import React from 'react';
import KpiGuilloche from './KpiGuilloche';

/**
 * MetricStrip: Franja de tarjetas KPI informativas de StarLife.
 * - Bordes proporcionales (rounded-[16px]), borde #dce5ef y sombra sutil.
 * - En desktop: 4 columnas (h-[140px]), 5 en Inventario o 3x2 en Reportes (count === 6, h-[128px]).
 * - En tablet y móvil: adapta a 2 o 1 columna sin alterar la vista de computadora.
 */
export default function MetricStrip({ metrics = [], className = '' }) {
    if (!metrics || metrics.length === 0) return null;

    const count = metrics.length;
    const isReportes = count === 6;

    const gridCols = count <= 2
        ? 'grid-cols-1 sm:grid-cols-2'
        : count === 3
        ? 'grid-cols-1 sm:grid-cols-3'
        : isReportes
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        : count === 5
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';

    return (
        <div className={`grid gap-[16px] ${gridCols} ${className}`}>
            {metrics.map((item, idx) => (
                <div
                    key={idx}
                    style={{ containerType: 'inline-size' }}
                    className={`bg-white border border-[#dce5ef] rounded-[16px] shadow-[0px_1px_3px_0px_rgba(15,23,42,0.04)] flex flex-col justify-between overflow-hidden ${
                        isReportes ? 'lg:h-[128px]' : 'lg:h-[140px]'
                    }`}
                >
                    {/* 1. Resumen KPI Superior */}
                    {isReportes ? (
                        <div className="flex items-center justify-between gap-[12px] h-[92px] pl-[20px] pr-[12px] py-[8px] shrink-0 w-full overflow-hidden">
                            <div className="relative z-10 flex flex-col gap-[6px] items-start min-w-0 flex-1 overflow-hidden">
                                <span
                                    className="font-semibold text-[12px] leading-[16px] uppercase text-[#506a91] truncate w-full"
                                    title={item.label}
                                >
                                    {item.label}
                                </span>
                                <div
                                    className="font-bold tracking-[-0.5px] text-[#0b154a] tabular-nums whitespace-nowrap overflow-hidden w-full"
                                    style={{ fontSize: 'clamp(18px, 7cqi, 28px)', lineHeight: '1.25' }}
                                    title={typeof item.value === 'string' ? item.value : undefined}
                                >
                                    {item.value}
                                </div>
                            </div>
                            <KpiGuilloche label={item.label} className="shrink-0" />
                        </div>
                    ) : (
                        <div className="flex items-center justify-between gap-[8px] h-[100px] pl-[18px] pr-[12px] py-[10px] shrink-0 w-full overflow-hidden">
                            <div className="flex flex-col gap-[8px] items-start min-w-0 flex-1 overflow-hidden">
                                <span
                                    className="font-semibold text-[12px] leading-[16px] uppercase text-[#506a91] truncate w-full"
                                    title={item.label}
                                >
                                    {item.label}
                                </span>
                                <div
                                    className="font-bold tracking-[-0.55px] text-[#0b154a] tabular-nums whitespace-nowrap overflow-hidden w-full"
                                    style={{ fontSize: 'clamp(18px, 8cqi, 26px)', lineHeight: '1.25' }}
                                    title={typeof item.value === 'string' ? item.value : undefined}
                                >
                                    {item.value}
                                </div>
                            </div>
                            <KpiGuilloche label={item.label} className="shrink-0" />
                        </div>
                    )}

                    {/* 2. Franja Inferior Informativa */}
                    {item.subtext && (
                        <div
                            className={`bg-[#f4f8fe] border-t border-[#e6effa] flex items-center shrink-0 w-full ${
                                isReportes
                                    ? 'h-[34px] px-[20px] py-[8px]'
                                    : 'h-[38px] px-[18px] py-[10px]'
                            }`}
                        >
                            <span
                                className={`font-semibold text-[11px] leading-[16px] text-[#334b73] truncate ${
                                    isReportes ? 'tracking-[-0.25px]' : ''
                                }`}
                                title={item.subtext}
                            >
                                {item.subtext}
                            </span>
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}
