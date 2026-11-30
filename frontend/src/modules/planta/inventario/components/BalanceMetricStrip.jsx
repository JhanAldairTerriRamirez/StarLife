import React from 'react';
import MetricStrip from '../../../../components/ui/MetricStrip';
import StatusBadge from '../../../../components/ui/StatusBadge';
import { formatearBidones } from '../../../../utils/formatters';
import { FIGMA_ICONS } from '../../../../assets/figma';

export default function BalanceMetricStrip({
    stockLlenos = 0,
    stockVacios = 0,
    stockEnRuta = 0,
    stockCustodia = 0,
    stockMermas = 0,
    totalParque = 3000
}) {
    const totalCalculado = stockLlenos + stockVacios + stockEnRuta + stockCustodia + stockMermas;
    const isCuadrado = totalCalculado === totalParque;

    const metrics = [
        {
            label: '1. Llenos en Planta',
            value: formatearBidones(stockLlenos),
            subtext: 'Listos para despacho',
        },
        {
            label: '2. Vacíos en Planta',
            value: formatearBidones(stockVacios),
            subtext: 'Listos para lavado',
        },
        {
            label: '3. En Ruta / Camión',
            value: formatearBidones(stockEnRuta),
            subtext: 'Bidones en unidades en reparto',
        },
        {
            label: '4. Envases en Clientes',
            value: formatearBidones(stockCustodia),
            subtext: 'Bidones prestados en bodegas',
        },
        {
            label: '5. Envases de Baja / Rotos',
            value: formatearBidones(stockMermas),
            subtext: 'Envases dañados / rotos',
        }
    ];

    return (
        <div className="space-y-[8px]">
            <MetricStrip metrics={metrics} />

            {/* Barra de Ecuación de Conservación Patrimonial */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-[14px] py-[8px] bg-white border border-[#dce5ef] rounded-[10px] text-[12px] leading-[16px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                <div className="flex items-center gap-[8px] flex-wrap">
                    <img
                        src={FIGMA_ICONS.shieldGreen}
                        alt=""
                        className="size-[16px] shrink-0"
                        aria-hidden="true"
                    />
                    <span className="font-semibold text-[#334155]">
                        Ecuación de Conservación:
                    </span>
                    <span className="font-sans tabular-nums text-[#475569] hidden sm:inline">
                        Llenos ({stockLlenos}) + Vacíos ({stockVacios}) + En Ruta ({stockEnRuta}) + Custodia ({stockCustodia}) + Mermas ({stockMermas}) =
                    </span>
                    <strong className="font-sans font-bold tabular-nums text-[#0f172a]">
                        {formatearBidones(totalCalculado)}
                    </strong>
                </div>

                <div className="flex items-center gap-[8px]">
                    <span className="text-[#64748b] font-medium hidden md:inline">
                        Parque calibrado:{' '}
                        <strong className="tabular-nums font-semibold text-[#1e293b]">
                            {formatearBidones(totalParque)}
                        </strong>
                    </span>
                    <StatusBadge
                        variant={isCuadrado ? 'outline' : 'danger'}
                        iconSrc={isCuadrado ? FIGMA_ICONS.checkStatus : FIGMA_ICONS.mermaBadge}
                    >
                        {isCuadrado
                            ? 'Parque íntegro 100%'
                            : `Discrepancia: ${totalCalculado - totalParque > 0 ? '+' : ''}${totalCalculado - totalParque}`}
                    </StatusBadge>
                </div>
            </div>
        </div>
    );
}
