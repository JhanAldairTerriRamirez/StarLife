import React from 'react';

function ShimmerBox({ className = '' }) {
    return <div className={`starlife-skeleton-shimmer ${className}`} aria-hidden="true" />;
}

/**
 * CajaSkeleton: Esqueleto visual con brillo shimmer para la vista de Caja y Finanzas
 * mientras se hidratan los datos del turno, comprobantes digitales, rutas y movimientos.
 */
export default function CajaSkeleton() {
    return (
        <div
            className="w-full space-y-[24px] pb-[48px]"
            role="status"
            aria-busy="true"
            aria-label="Cargando módulo de caja y finanzas"
        >
            {/* 1. Header ejecutivo + estado de turno */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-[8px] border-b border-[#e2e8f0]">
                <div className="space-y-2">
                    <ShimmerBox className="h-[28px] w-[240px] rounded-[8px]" />
                    <ShimmerBox className="h-[14px] w-[320px] max-w-full rounded-[6px]" />
                </div>

                <div className="flex flex-wrap items-center gap-[10px]">
                    <ShimmerBox className="h-[36px] w-[160px] rounded-[999px]" />
                    <ShimmerBox className="h-[36px] w-[136px] rounded-[8px]" />
                    <ShimmerBox className="h-[36px] w-[132px] rounded-[8px]" />
                </div>
            </div>

            {/* 2. Franja de 4 KPI cards (misma geometría que MetricStrip) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[16px]">
                {[0, 1, 2, 3].map((idx) => (
                    <div
                        key={idx}
                        className="bg-white border border-[#dfeafc] rounded-[22px] shadow-[0px_3px_12px_0px_rgba(96,151,227,0.08)] flex flex-col justify-between overflow-hidden h-[140px]"
                    >
                        <div className="flex items-center justify-between gap-[12px] h-[100px] px-[18px] py-[12px]">
                            <div className="flex flex-col gap-[10px] flex-1 min-w-0">
                                <ShimmerBox className="h-[12px] w-[110px] rounded-[6px]" />
                                <ShimmerBox className="h-[28px] w-[130px] rounded-[8px]" />
                            </div>
                            <ShimmerBox className="size-[52px] rounded-[14px] shrink-0" />
                        </div>
                        <div className="h-[40px] px-[18px] border-t border-[#f1f5f9] bg-[#f8fafc]/70 flex items-center">
                            <ShimmerBox className="h-[11px] w-[140px] rounded-[6px]" />
                        </div>
                    </div>
                ))}
            </div>

            {/* 3. Barra de pestañas píldora */}
            <div className="inline-flex h-[36px] items-center rounded-[999px] bg-[#f1f5f9] p-[4px] border border-[rgba(226,232,240,0.8)] gap-[6px]">
                <ShimmerBox className="h-[26px] w-[142px] rounded-[999px]" />
                <ShimmerBox className="h-[26px] w-[164px] rounded-[999px]" />
                <ShimmerBox className="h-[26px] w-[104px] rounded-[999px]" />
                <ShimmerBox className="h-[26px] w-[150px] rounded-[999px]" />
            </div>

            {/* 4. Panel principal 2 columnas (Bandeja + Detalle) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-[20px]">
                <div className="lg:col-span-5 bg-white border border-[#dce5ef] rounded-[12px] p-[16px] space-y-3 shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                    <div className="flex items-center justify-between pb-2 border-b border-[#f1f5f9]">
                        <ShimmerBox className="h-[16px] w-[160px] rounded-[6px]" />
                        <ShimmerBox className="h-[22px] w-[68px] rounded-[999px]" />
                    </div>
                    {[0, 1, 2, 3].map((row) => (
                        <div
                            key={row}
                            className="p-3 rounded-[10px] border border-[#e2e8f0]/80 space-y-2"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <ShimmerBox className="h-[14px] w-[120px] rounded-[6px]" />
                                <ShimmerBox className="h-[14px] w-[64px] rounded-[6px]" />
                            </div>
                            <ShimmerBox className="h-[12px] w-[75%] rounded-[6px]" />
                            <ShimmerBox className="h-[11px] w-[50%] rounded-[6px]" />
                        </div>
                    ))}
                </div>

                <div className="lg:col-span-7 bg-white border border-[#dce5ef] rounded-[12px] p-[20px] space-y-5 shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                    <div className="flex items-center justify-between pb-3 border-b border-[#f1f5f9]">
                        <div className="space-y-2">
                            <ShimmerBox className="h-[18px] w-[180px] rounded-[6px]" />
                            <ShimmerBox className="h-[12px] w-[240px] rounded-[6px]" />
                        </div>
                        <ShimmerBox className="h-[28px] w-[96px] rounded-[999px]" />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <ShimmerBox className="h-[210px] w-full rounded-[12px]" />
                        <div className="space-y-3">
                            <ShimmerBox className="h-[52px] w-full rounded-[10px]" />
                            <ShimmerBox className="h-[52px] w-full rounded-[10px]" />
                            <ShimmerBox className="h-[44px] w-full rounded-[10px]" />
                            <div className="flex gap-2 pt-2">
                                <ShimmerBox className="h-[40px] flex-1 rounded-[8px]" />
                                <ShimmerBox className="h-[40px] w-[110px] rounded-[8px]" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
