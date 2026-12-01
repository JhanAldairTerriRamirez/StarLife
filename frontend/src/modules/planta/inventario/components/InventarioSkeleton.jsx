import React from 'react';
import {
    ShimmerBox,
    SkeletonMetricStrip,
    SkeletonPageHeader,
} from '../../components/SkeletonPrimitives';

/**
 * InventarioSkeleton: Esqueleto con brillo shimmer para la primera carga
 * del módulo de Control de Inventario (5 balances, ecuación patrimonial y tabla).
 */
export default function InventarioSkeleton() {
    return (
        <div
            className="w-full space-y-[18px] pb-[48px]"
            role="status"
            aria-busy="true"
            aria-label="Cargando control de inventario"
        >
            <SkeletonPageHeader
                tituloAncho="w-[260px]"
                subtituloAncho="w-[340px]"
                botones={['w-[108px]', 'w-[140px]', 'w-[132px]', 'w-[138px]']}
            />

            <div className="space-y-[8px]">
                <SkeletonMetricStrip count={5} />

                {/* Barra de Ecuación de Conservación Patrimonial */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-[14px] py-[10px] bg-white border border-[#dce5ef] rounded-[10px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                    <ShimmerBox className="h-[14px] w-[360px] max-w-full rounded-[6px]" />
                    <ShimmerBox className="h-[22px] w-[148px] rounded-[999px]" />
                </div>
            </div>

            {/* Tabla Historial de Movimientos */}
            <div className="bg-white border border-[#dce5ef] rounded-[12px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] overflow-hidden">
                <div className="px-[16px] py-[14px] border-b border-[#e2e8f0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1.5">
                        <ShimmerBox className="h-[16px] w-[220px] rounded-[6px]" />
                        <ShimmerBox className="h-[12px] w-[290px] rounded-[6px]" />
                    </div>
                    <ShimmerBox className="h-[34px] w-[210px] rounded-[8px]" />
                </div>
                <div className="px-[16px] py-[12px] border-b border-[#e2e8f0] bg-[#f8fafc] grid grid-cols-5 gap-4">
                    {[0, 1, 2, 3, 4].map((col) => (
                        <ShimmerBox key={col} className="h-[12px] w-[72%] rounded-[6px]" />
                    ))}
                </div>
                <div className="divide-y divide-[#f1f5f9]">
                    {[0, 1, 2, 3, 4].map((row) => (
                        <div key={row} className="px-[16px] py-[14px] grid grid-cols-5 gap-4 items-center">
                            <ShimmerBox className="h-[14px] w-[78%] rounded-[6px]" />
                            <ShimmerBox className="h-[22px] w-[96px] rounded-[999px]" />
                            <ShimmerBox className="h-[14px] w-[88%] rounded-[6px]" />
                            <ShimmerBox className="h-[14px] w-[64%] rounded-[6px]" />
                            <ShimmerBox className="h-[14px] w-[52px] rounded-[6px] ml-auto" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
