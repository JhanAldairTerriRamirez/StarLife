import React from 'react';
import {
    ShimmerBox,
    SkeletonMetricStrip,
    SkeletonPageHeader,
} from '../../components/SkeletonPrimitives';

/**
 * ClientesSkeleton: Esqueleto con brillo shimmer para la primera carga
 * del directorio comercial de clientes B2B.
 */
export default function ClientesSkeleton() {
    return (
        <div
            className="w-full space-y-[20px] pb-[48px]"
            role="status"
            aria-busy="true"
            aria-label="Cargando directorio de clientes"
        >
            <SkeletonPageHeader
                tituloAncho="w-[310px]"
                subtituloAncho="w-[390px]"
                botones={['w-[116px]', 'w-[136px]']}
            />

            <SkeletonMetricStrip count={4} />

            {/* Barra de búsqueda y píldoras de filtro */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <ShimmerBox className="h-[36px] w-full sm:w-[500px] rounded-[6px]" />
                <div className="inline-flex h-[36px] items-center rounded-[999px] bg-[#f1f5f9] p-[4px] border border-[rgba(226,232,240,0.8)] gap-[6px] self-start">
                    <ShimmerBox className="h-[26px] w-[88px] rounded-[999px]" />
                    <ShimmerBox className="h-[26px] w-[112px] rounded-[999px]" />
                    <ShimmerBox className="h-[26px] w-[108px] rounded-[999px]" />
                </div>
            </div>

            {/* Tabla de directorio de clientes */}
            <div className="bg-white border border-[#dce5ef] rounded-[12px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] overflow-hidden">
                <div className="px-[16px] py-[12px] border-b border-[#e2e8f0] bg-[#f8fafc] grid grid-cols-5 gap-4">
                    {[0, 1, 2, 3, 4].map((col) => (
                        <ShimmerBox key={col} className="h-[12px] w-[72%] rounded-[6px]" />
                    ))}
                </div>
                <div className="divide-y divide-[#f1f5f9]">
                    {[0, 1, 2, 3, 4].map((row) => (
                        <div key={row} className="px-[16px] py-[14px] grid grid-cols-5 gap-4 items-center">
                            <div className="space-y-1.5">
                                <ShimmerBox className="h-[14px] w-[85%] rounded-[6px]" />
                                <ShimmerBox className="h-[11px] w-[55%] rounded-[6px]" />
                            </div>
                            <ShimmerBox className="h-[14px] w-[70%] rounded-[6px]" />
                            <ShimmerBox className="h-[22px] w-[68px] rounded-[999px]" />
                            <ShimmerBox className="h-[14px] w-[64%] rounded-[6px]" />
                            <ShimmerBox className="h-[30px] w-[90px] rounded-[8px] ml-auto" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
