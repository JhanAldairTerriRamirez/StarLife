import React from 'react';

/**
 * MetricStrip: Franja horizontal plana de KPIs para resúmenes de planta.
 * Erradica tarjetas pastel con borde superior decorativo.
 * Implementa cuadrícula continua de 1px con fondo bg-slate-200 y celdas bg-white.
 * 
 * Props:
 * - metrics: Array de objetos { label, value, subtext?, icon?: LucideIcon, status?: 'normal'|'success'|'warning'|'danger' }
 */
export default function MetricStrip({ metrics = [] }) {
    if (!metrics || metrics.length === 0) return null;

    return (
        <div className="w-full border border-slate-200 rounded-lg overflow-hidden bg-slate-200 shadow-2xs">
            <div className={`grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-${Math.min(metrics.length, 6)} gap-px`}>
                {metrics.map((item, idx) => {
                    const Icon = item.icon;
                    return (
                        <div key={idx} className="bg-white p-3.5 flex flex-col justify-between">
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 truncate">
                                    {item.label}
                                </span>
                                {Icon && (
                                    <div className="w-6 h-6 rounded-md bg-slate-100 flex items-center justify-center shrink-0">
                                        <Icon className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                                    </div>
                                )}
                            </div>
                            <div className="flex items-baseline justify-between gap-2">
                                <span className="text-2xl font-bold font-sans tabular-nums text-slate-900 tracking-tight">
                                    {item.value}
                                </span>
                            </div>
                            {item.subtext && (
                                <span className="text-xs font-medium text-slate-500 mt-1 truncate">
                                    {item.subtext}
                                </span>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
