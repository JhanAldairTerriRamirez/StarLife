import React from 'react';

export function ShimmerBox({ className = '' }) {
    return <div className={`starlife-skeleton-shimmer ${className}`} aria-hidden="true" />;
}

export function SkeletonPageHeader({
    tituloAncho = 'w-[280px]',
    subtituloAncho = 'w-[340px]',
    botones = ['w-[116px]', 'w-[144px]'],
}) {
    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-[8px] border-b border-[#e2e8f0]">
            <div className="space-y-2 min-w-0">
                <ShimmerBox className={`h-[28px] ${tituloAncho} max-w-full rounded-[8px]`} />
                <ShimmerBox className={`h-[14px] ${subtituloAncho} max-w-full rounded-[6px]`} />
            </div>
            <div className="flex items-center gap-[8px] shrink-0">
                {botones.map((ancho, idx) => (
                    <ShimmerBox key={idx} className={`h-[36px] ${ancho} rounded-[8px]`} />
                ))}
            </div>
        </div>
    );
}

export function SkeletonMetricStrip({ count = 4 }) {
    const gridCols =
        count === 5
            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5'
            : count === 6
            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';

    return (
        <div className={`grid ${gridCols} gap-[16px]`}>
            {Array.from({ length: count }).map((_, idx) => (
                <div
                    key={idx}
                    className="bg-white border border-[#dfeafc] rounded-[22px] shadow-[0px_3px_12px_0px_rgba(96,151,227,0.08)] flex flex-col justify-between overflow-hidden h-[140px]"
                >
                    <div className="flex items-center justify-between gap-[12px] h-[100px] px-[18px] py-[12px]">
                        <div className="flex flex-col gap-[10px] flex-1 min-w-0">
                            <ShimmerBox className="h-[12px] w-[110px] rounded-[6px]" />
                            <ShimmerBox className="h-[28px] w-[124px] rounded-[8px]" />
                        </div>
                        <ShimmerBox className="size-[52px] rounded-[14px] shrink-0" />
                    </div>
                    <div className="h-[40px] px-[18px] border-t border-[#f1f5f9] bg-[#f8fafc]/70 flex items-center">
                        <ShimmerBox className="h-[11px] w-[138px] rounded-[6px]" />
                    </div>
                </div>
            ))}
        </div>
    );
}
