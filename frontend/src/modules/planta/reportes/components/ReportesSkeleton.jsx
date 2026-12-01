import React from 'react';
import {
    ShimmerBox,
    SkeletonMetricStrip,
    SkeletonPageHeader,
} from '../../components/SkeletonPrimitives';

/**
 * ReportesSkeleton: Esqueleto con brillo shimmer para la primera carga
 * de Métricas y Reportes de Rendimiento de Planta.
 */
export default function ReportesSkeleton() {
    return (
        <div
            className="w-full space-y-[20px] pb-[48px]"
            role="status"
            aria-busy="true"
            aria-label="Cargando métricas y reportes"
        >
            <SkeletonPageHeader
                tituloAncho="w-[340px]"
                subtituloAncho="w-[410px]"
                botones={['w-[116px]', 'w-[168px]']}
            />

            {/* Barra de periodos + fecha */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="inline-flex h-[36px] items-center rounded-[999px] bg-[#f1f5f9] p-[4px] border border-[rgba(226,232,240,0.8)] gap-[6px] self-start">
                    <ShimmerBox className="h-[26px] w-[62px] rounded-[999px]" />
                    <ShimmerBox className="h-[26px] w-[108px] rounded-[999px]" />
                    <ShimmerBox className="h-[26px] w-[88px] rounded-[999px]" />
                    <ShimmerBox className="h-[26px] w-[126px] rounded-[999px]" />
                </div>
                <ShimmerBox className="hidden sm:block h-[28px] w-[166px] rounded-[6px]" />
            </div>

            <SkeletonMetricStrip count={4} />

            {/* Gráficos comparativos (2 columnas) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-[20px]">
                <div className="bg-white border border-[#dce5ef] rounded-[12px] p-[20px] space-y-4 shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                    <div className="space-y-1.5">
                        <ShimmerBox className="h-[18px] w-[220px] rounded-[6px]" />
                        <ShimmerBox className="h-[12px] w-[290px] max-w-full rounded-[6px]" />
                    </div>
                    <ShimmerBox className="h-[220px] w-full rounded-[10px]" />
                </div>

                <div className="bg-white border border-[#dce5ef] rounded-[12px] p-[20px] space-y-4 shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                    <div className="space-y-1.5">
                        <ShimmerBox className="h-[18px] w-[200px] rounded-[6px]" />
                        <ShimmerBox className="h-[12px] w-[260px] max-w-full rounded-[6px]" />
                    </div>
                    {[0, 1, 2, 3].map((row) => (
                        <div key={row} className="space-y-1.5">
                            <div className="flex justify-between">
                                <ShimmerBox className="h-[12px] w-[140px] rounded-[6px]" />
                                <ShimmerBox className="h-[12px] w-[64px] rounded-[6px]" />
                            </div>
                            <ShimmerBox className="h-[10px] w-full rounded-full" />
                        </div>
                    ))}
                </div>
            </div>

            {/* Top clientes */}
            <div className="bg-white border border-[#dce5ef] rounded-[12px] p-[20px] space-y-3 shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                <ShimmerBox className="h-[18px] w-[210px] rounded-[6px]" />
                {[0, 1, 2].map((row) => (
                    <div key={row} className="flex items-center justify-between py-2 border-t border-[#f1f5f9]">
                        <ShimmerBox className="h-[14px] w-[220px] rounded-[6px]" />
                        <ShimmerBox className="h-[14px] w-[90px] rounded-[6px]" />
                    </div>
                ))}
            </div>
        </div>
    );
}
