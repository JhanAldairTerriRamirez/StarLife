import React from 'react';

/**
 * Vista compacta 2x2 de las 4 métricas operativas para pantallas móviles (<640px).
 * Evita apilar 4 tarjetas altas de MetricStrip antes de mostrar la primera parada.
 */
export default function ResumenRutaCompacto({ metrics = [] }) {
    if (!metrics || metrics.length === 0) return null;

    return (
        <section
            aria-label="Resumen operativo de la ruta"
            className="sm:hidden bg-[#dfeafc] border border-[#dfeafc] rounded-[16px] overflow-hidden shadow-[0px_2px_8px_rgba(96,151,227,0.08)] grid grid-cols-2 gap-px"
        >
            {metrics.map((item) => (
                <div key={item.label} className="bg-white px-3 py-2.5 flex flex-col justify-between gap-0.5 min-w-0">
                    <span className="text-xs font-semibold text-[#506a91] leading-4 truncate" title={item.label}>
                        {item.label}
                    </span>
                    <span className="text-base font-bold text-[#0b154a] tabular-nums leading-6 truncate" title={String(item.value)}>
                        {item.value}
                    </span>
                    {item.subtext && (
                        <span className="text-xs text-[#64748b] leading-4 truncate" title={item.subtext}>
                            {item.subtext}
                        </span>
                    )}
                </div>
            ))}
        </section>
    );
}
