import React from 'react';
import KpiGuilloche from './KpiGuilloche';
import { FIGMA_ICONS } from '../../assets/figma';

/**
 * MetricStrip: Franja de tarjetas KPI StarLife idéntica a Figma.
 * - Bordes suaves (rounded-[22px]), borde #dfeafc y sombra ambiental azulada.
 * - En desktop: 4 columnas (h-[140px]) o 3x2 en Reportes (count === 6, h-[128px]).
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
                    className={`group bg-white border border-[#dfeafc] rounded-[22px] shadow-[0px_3px_12px_0px_rgba(96,151,227,0.08)] flex flex-col justify-between overflow-hidden transition-all duration-150 hover:border-sky-300 ${
                        isReportes ? 'lg:h-[128px]' : 'lg:h-[140px]'
                    }`}
                >
                    {/* 1. Resumen KPI Superior */}
                    {isReportes ? (
                        <div className="flex items-center justify-between gap-[12px] h-[92px] pl-[20px] pr-[12px] py-[8px] overflow-hidden shrink-0 w-full">
                            <div className="relative z-10 flex flex-col gap-[6px] items-start min-w-0 flex-1 whitespace-nowrap">
                                <span
                                    className="font-semibold text-[12px] leading-[16px] uppercase text-[#506a91]"
                                    title={item.label}
                                >
                                    {item.label}
                                </span>
                                <div
                                    className="font-bold text-[22px] sm:text-[24px] xl:text-[28px] leading-[34px] tracking-[-0.5px] text-[#0b154a] tabular-nums whitespace-nowrap"
                                    title={typeof item.value === 'string' ? item.value : undefined}
                                >
                                    {item.value}
                                </div>
                            </div>
                            <KpiGuilloche label={item.label} className="transition-transform duration-200 group-hover:scale-[1.03]" />
                        </div>
                    ) : (
                        <div className="flex items-center justify-between gap-[8px] h-[100px] pl-[18px] pr-[12px] py-[10px] overflow-hidden shrink-0 w-full">
                            <div className="flex flex-col gap-[8px] items-start min-w-0 flex-1 overflow-hidden whitespace-nowrap">
                                <span
                                    className="font-semibold text-[12px] leading-[16px] uppercase text-[#506a91]"
                                    title={item.label}
                                >
                                    {item.label}
                                </span>
                                <div
                                    className="font-bold text-[22px] sm:text-[24px] lg:text-[26px] leading-[32px] tracking-[-0.55px] text-[#0b154a] tabular-nums whitespace-nowrap"
                                    title={typeof item.value === 'string' ? item.value : undefined}
                                >
                                    {item.value}
                                </div>
                            </div>
                            <KpiGuilloche label={item.label} className="transition-transform duration-200 group-hover:scale-[1.03]" />
                        </div>
                    )}

                    {/* 2. Franja Inferior Tintada #eef5ff con bordes superiores redondeados 22px */}
                    {item.subtext && (
                        <div
                            className={`bg-[#eef5ff] flex items-center justify-between rounded-tl-[22px] rounded-tr-[22px] shrink-0 w-full ${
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
                            <div className="pl-[4px] shrink-0 flex items-center">
                                <img
                                    src={FIGMA_ICONS.kpiArrowBlue}
                                    alt=""
                                    className="size-[12px] block transition-transform duration-150 group-hover:translate-x-0.5"
                                    aria-hidden="true"
                                />
                            </div>
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}
