import React from 'react';
import { Droplets, RefreshCw, Store, AlertOctagon, ShieldCheck } from 'lucide-react';
import MetricStrip from '../../../../components/ui/MetricStrip';
import { formatearConteo } from '../../../../utils/formatters';

export default function BalanceMetricStrip({ 
    stockLlenos = 0, 
    stockVacios = 0, 
    stockCustodia = 0, 
    stockMermas = 0,
    totalParque = 3000
}) {
    const totalCalculado = stockLlenos + stockVacios + stockCustodia + stockMermas;
    const isCuadrado = totalCalculado === totalParque;

    const metrics = [
        {
            label: "1. Llenos en Planta",
            value: `${formatearConteo(stockLlenos)} un.`,
            subtext: "Listos para despacho",
            icon: Droplets
        },
        {
            label: "2. Vacíos en Patio",
            value: `${formatearConteo(stockVacios)} un.`,
            subtext: "Disponibles para lavado",
            icon: RefreshCw
        },
        {
            label: "3. En Custodia Clientes",
            value: `${formatearConteo(stockCustodia)} un.`,
            subtext: "Préstamo activo en bodegas",
            icon: Store
        },
        {
            label: "4. Mermas Acumuladas",
            value: `${formatearConteo(stockMermas)} un.`,
            subtext: "Envases dañados / baja",
            icon: AlertOctagon
        }
    ];

    return (
        <div className="space-y-2">
            <MetricStrip metrics={metrics} />

            {/* Barra de Ecuación de Conservación Patrimonial */}
            <div className="flex items-center justify-between px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-xs shadow-2xs">
                <div className="flex items-center gap-2">
                    <ShieldCheck className={`w-4 h-4 ${isCuadrado ? 'text-emerald-700' : 'text-amber-700'}`} />
                    <span className="font-semibold text-slate-700">
                        Ecuación de Conservación:
                    </span>
                    <span className="font-sans tabular-nums text-slate-600 hidden sm:inline">
                        Llenos ({stockLlenos}) + Vacíos ({stockVacios}) + Custodia ({stockCustodia}) + Mermas ({stockMermas}) =
                    </span>
                    <strong className="font-sans font-bold tabular-nums text-slate-900">
                        {formatearConteo(totalCalculado)} un.
                    </strong>
                </div>

                <div className="flex items-center gap-2">
                    <span className="text-slate-500 font-medium hidden md:inline">
                        Parque calibrado: <strong className="tabular-nums font-semibold text-slate-800">{formatearConteo(totalParque)} un.</strong>
                    </span>
                    <span className={`px-2 py-0.5 rounded-md font-semibold text-xs border ${
                        isCuadrado 
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>
                        {isCuadrado ? 'Parque Íntegro 100%' : `Discrepancia: ${totalCalculado - totalParque > 0 ? '+' : ''}${totalCalculado - totalParque}`}
                    </span>
                </div>
            </div>
        </div>
    );
}
