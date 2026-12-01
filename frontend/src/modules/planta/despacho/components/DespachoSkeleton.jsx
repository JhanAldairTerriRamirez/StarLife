import React from 'react';
import {
    ShimmerBox,
    SkeletonMetricStrip,
    SkeletonPageHeader,
} from '../../components/SkeletonPrimitives';

/**
 * DespachoSkeleton: Esqueleto con brillo shimmer para la primera carga
 * del módulo de Despacho y Control de Rutas.
 */
export default function DespachoSkeleton() {
    return (
        <div
            className="w-full space-y-[20px] pb-[48px]"
            role="status"
            aria-busy="true"
            aria-label="Cargando módulo de despacho y rutas"
        >
            <SkeletonPageHeader
                tituloAncho="w-[290px]"
                subtituloAncho="w-[380px]"
                botones={['w-[116px]', 'w-[164px]']}
            />

            <SkeletonMetricStrip count={4} />

            {/* Barra de filtros de estado + fecha */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="inline-flex h-[36px] items-center rounded-[999px] bg-[#f1f5f9] p-[4px] border border-[rgba(226,232,240,0.8)] gap-[6px] self-start">
                    <ShimmerBox className="h-[26px] w-[80px] rounded-[999px]" />
                    <ShimmerBox className="h-[26px] w-[108px] rounded-[999px]" />
                    <ShimmerBox className="h-[26px] w-[112px] rounded-[999px]" />
                    <ShimmerBox className="h-[26px] w-[110px] rounded-[999px]" />
                </div>
                <ShimmerBox className="hidden sm:block h-[28px] w-[148px] rounded-[6px]" />
            </div>

            {/* Tabla de hojas de ruta */}
            <div className="bg-white border border-[#dce5ef] rounded-[12px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] overflow-hidden">
                <div className="px-[16px] py-[12px] border-b border-[#e2e8f0] bg-[#f8fafc] grid grid-cols-5 gap-4">
                    {[0, 1, 2, 3, 4].map((col) => (
                        <ShimmerBox key={col} className="h-[12px] w-[70%] rounded-[6px]" />
                    ))}
                </div>
                <div className="divide-y divide-[#f1f5f9]">
                    {[0, 1, 2, 3].map((row) => (
                        <div key={row} className="px-[16px] py-[16px] grid grid-cols-5 gap-4 items-center">
                            <div className="space-y-1.5">
                                <ShimmerBox className="h-[14px] w-[80%] rounded-[6px]" />
                                <ShimmerBox className="h-[11px] w-[55%] rounded-[6px]" />
                            </div>
                            <ShimmerBox className="h-[14px] w-[72%] rounded-[6px]" />
                            <ShimmerBox className="h-[14px] w-[58%] rounded-[6px]" />
                            <ShimmerBox className="h-[24px] w-[84px] rounded-[999px]" />
                            <ShimmerBox className="h-[32px] w-[96px] rounded-[8px] ml-auto" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
