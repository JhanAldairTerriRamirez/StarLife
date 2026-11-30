import React from 'react';
import { FIGMA_ILLUS } from '../../assets/figma';

/**
 * EmptyState: Componente universal de estados vacíos e informativos para StarLife S.A.C.
 * Usa las ilustraciones SVG originales exportadas desde Figma.
 * Props:
 * - type: 'document-check' | 'search' | 'inbox' (default: 'document-check')
 * - variant: 'complete' | 'guide' (optional explicit illustration selector for 01B)
 * - title?: string
 * - description?: string
 * - action?: React.ReactNode
 * - className?: string
 */
export default function EmptyState({
    type = 'document-check',
    variant = null,
    title = '',
    description = '',
    action = null,
    className = ''
}) {
    const useGuide = variant === 'guide' || type === 'inbox' || type === 'guide';

    return (
        <div className={`flex flex-col items-center justify-center text-center select-none ${className}`}>
            <div className="mb-[12px] flex items-center justify-center">
                {useGuide ? (
                    <div className="relative w-[96px] h-[88px] overflow-hidden shrink-0">
                        <div className="absolute inset-[4.55%_5.11%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.chooseReceipt} />
                        </div>
                    </div>
                ) : (
                    <div className="relative size-[88px] overflow-hidden shrink-0">
                        <div className="absolute inset-[7.86%_4.55%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.paymentsComplete} />
                        </div>
                    </div>
                )}
            </div>

            {title && (
                <h3
                    className={`tracking-tight mb-[8px] ${
                        useGuide
                            ? 'font-heading font-bold text-[18px] leading-[26px] text-[#15346b]'
                            : 'font-semibold text-[16px] leading-[24px] text-[#15346b]'
                    }`}
                >
                    {title}
                </h3>
            )}

            {description && (
                <p className="text-[14px] leading-[22px] text-[#536885] max-w-[360px] sm:max-w-[500px]">
                    {description}
                </p>
            )}

            {action && <div className="mt-4">{action}</div>}
        </div>
    );
}
