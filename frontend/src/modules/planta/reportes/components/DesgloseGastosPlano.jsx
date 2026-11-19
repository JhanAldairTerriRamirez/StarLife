import React from 'react';
import { CATEGORIAS_GASTOS } from '../../../../utils/mockPedidos';
import IconoCategoria from '../../../../components/ui/IconoCategoria';
import { formatearSoles } from '../../../../utils/formatters';

export default function DesgloseGastosPlano({ gastos = [] }) {
    const total = gastos.reduce((acc, g) => acc + (Number(g.monto) || 0), 0);

    // Agrupar gastos por categoría
    const porCategoria = CATEGORIAS_GASTOS.map((cat) => {
        const montoCat = gastos
            .filter((g) => g.categoriaId === cat.id)
            .reduce((acc, g) => acc + (Number(g.monto) || 0), 0);
        const porcentaje = total > 0 ? (montoCat / total) * 100 : 0;
        return {
            ...cat,
            monto: montoCat,
            porcentaje: Math.round(porcentaje)
        };
    }).sort((a, b) => b.monto - a.monto);

    return (
        <div className="border border-slate-200 rounded-lg bg-white p-4 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div>
                    <h2 className="text-sm font-bold text-slate-900 font-heading">
                        Distribución de Egresos por Categoría
                    </h2>
                    <p className="text-xs text-slate-500 font-normal">
                        Costos operativos con iconos vectoriales Lucide React (Total: {formatearSoles(total)}).
                    </p>
                </div>
            </div>

            <div className="space-y-3 text-xs">
                {porCategoria.map((cat) => (
                    <div key={cat.id} className="space-y-1">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-slate-800 font-medium">
                                <div className="w-6 h-6 rounded-md bg-slate-100 flex items-center justify-center shrink-0">
                                    <IconoCategoria categoriaId={cat.id} className="w-3.5 h-3.5 text-slate-600" />
                                </div>
                                <span>{cat.nombre}</span>
                            </div>

                            <div className="flex items-center gap-2">
                                <span className="font-sans font-semibold tabular-nums text-slate-900">
                                    {formatearSoles(cat.monto)}
                                </span>
                                <span className="font-sans font-semibold text-slate-500 tabular-nums w-9 text-right">
                                    {cat.porcentaje}%
                                </span>
                            </div>
                        </div>

                        {/* Barra plana de porcentaje */}
                        <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                            <div 
                                className="bg-sky-700 h-full transition-all duration-140"
                                style={{ width: `${cat.porcentaje}%` }}
                            />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
