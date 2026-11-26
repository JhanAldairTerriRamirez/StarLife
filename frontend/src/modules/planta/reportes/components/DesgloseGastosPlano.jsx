import React, { useMemo } from 'react';
import { CATEGORIAS_GASTOS } from '../../../../utils/mockPedidos';
import IconoCategoria from '../../../../components/ui/IconoCategoria';
import { formatearSoles } from '../../../../utils/formatters';

export default function DesgloseGastosPlano({ gastos = [] }) {
    const total = useMemo(() => {
        return gastos.reduce((acc, g) => acc + (Number(g.monto) || 0), 0);
    }, [gastos]);

    const porCategoria = useMemo(() => {
        return CATEGORIAS_GASTOS.map((cat) => {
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
    }, [gastos, total]);

    return (
        <div className="border border-[#dce5ef] rounded-[12px] bg-white p-[20px] space-y-[12px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between pb-[8px] border-b border-[#f1f5f9]">
                <div>
                    <h2 className="text-[14px] leading-[20px] tracking-[-0.35px] font-bold text-[#0f172a] font-heading">
                        Distribución de Egresos por Categoría
                    </h2>
                    <p className="text-[12px] leading-[16px] text-[#64748b] font-normal">
                        Costos operativos con iconos vectoriales Lucide React (Total: {formatearSoles(total)}).
                    </p>
                </div>
            </div>

            <div className="divide-y divide-transparent space-y-[10px] text-[12px] leading-[16px]">
                {porCategoria.map((cat) => (
                    <div key={cat.id} className="space-y-[4px]">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-[8px] text-[#1e293b] font-medium">
                                <div className="size-[28px] rounded-[6px] bg-[#f1f5f9] border border-[rgba(226,232,240,0.6)] flex items-center justify-center shrink-0 shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                                    <IconoCategoria categoriaId={cat.id} tone="dark" className="size-[14px]" />
                                </div>
                                <span>{cat.nombre}</span>
                            </div>

                            <div className="flex items-center gap-[8px]">
                                <span className="font-sans font-semibold tabular-nums text-[#0f172a]">
                                    {formatearSoles(cat.monto)}
                                </span>
                                <span className="font-sans font-semibold text-[#64748b] tabular-nums w-[36px] text-right">
                                    {cat.porcentaje}%
                                </span>
                            </div>
                        </div>

                        <div className="w-full bg-[#f1f5f9] h-[6px] rounded-[9999px] overflow-hidden">
                            <div
                                className="bg-[#0369a1] h-full transition-all duration-140"
                                style={{ width: `${cat.porcentaje}%` }}
                            />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
