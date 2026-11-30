import React, { useMemo } from 'react';
import { formatearConteo, formatearSoles } from '../../../../utils/formatters';

export default function TablaTopClientes({ pedidos = [], rankingDirecto = null }) {
    const ranking = useMemo(() => {
        if (Array.isArray(rankingDirecto)) {
            return rankingDirecto.slice(0, 5);
        }
        const rankingMap = {};
        pedidos.forEach((p) => {
            const clienteNombre = p.negocio || p.encargado || 'Cliente';
            if (!rankingMap[clienteNombre]) {
                rankingMap[clienteNombre] = {
                    nombre: clienteNombre,
                    pedidosCount: 0,
                    bidonesTotal: 0,
                    totalFacturado: 0
                };
            }
            rankingMap[clienteNombre].pedidosCount += 1;
            rankingMap[clienteNombre].bidonesTotal += (Number(p.cantidad) || 0);
            rankingMap[clienteNombre].totalFacturado += (Number(p.total) || 0);
        });

        return Object.values(rankingMap)
            .sort((a, b) => b.totalFacturado - a.totalFacturado)
            .slice(0, 5);
    }, [pedidos, rankingDirecto]);

    return (
        <div className="border border-[#dce5ef] rounded-[12px] bg-white overflow-hidden shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
            <div className="p-[14px] border-b border-[#e2e8f0] bg-[#f8fafc] flex items-center justify-between">
                <div>
                    <h2 className="text-[14px] leading-[20px] tracking-[-0.35px] font-bold text-[#0f172a] font-heading">
                        Top Clientes B2B por Volumen y Facturación
                    </h2>
                    <span className="text-[12px] leading-[16px] text-[#64748b] block">
                        Principales cuentas comerciales de distribución mayorista.
                    </span>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-[#f8fafc] text-[12px] leading-[16px] font-bold text-[#64748b] border-b border-[#e2e8f0]">
                        <tr>
                            <th className="px-[16px] py-[10px]">Puesto / Cliente</th>
                            <th className="px-[16px] py-[10px] text-center">Pedidos</th>
                            <th className="px-[16px] py-[10px] text-center">Volumen (bidones)</th>
                            <th className="px-[16px] py-[10px] text-right">Total Facturado</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e2e8f0] text-[12px] leading-[16px]">
                        {ranking.map((item, idx) => (
                            <tr key={`${item.nombre}-${idx}`} className="hover:bg-slate-50/70 transition-colors">
                                <td className="px-[16px] py-[12px] flex items-center gap-[10px]">
                                    <span className="size-[24px] rounded-[6px] bg-[#f1f5f9] border border-[rgba(226,232,240,0.8)] font-sans font-semibold text-[#1e293b] flex items-center justify-center text-[12px] tabular-nums shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                                        #{idx + 1}
                                    </span>
                                    <span className="font-semibold text-[#0f172a] text-[14px] leading-[20px]">
                                        {item.nombre}
                                    </span>
                                </td>
                                <td className="px-[16px] py-[12px] text-center font-sans font-semibold text-[#334155] tabular-nums">
                                    {item.pedidosCount}
                                </td>
                                <td className="px-[16px] py-[12px] text-center font-sans font-semibold text-[#0f172a] tabular-nums">
                                    {formatearConteo(item.bidonesTotal)}
                                </td>
                                <td className="px-[16px] py-[12px] text-right font-sans font-semibold text-[#0f172a] tabular-nums text-[14px] leading-[20px]">
                                    {formatearSoles(item.totalFacturado)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
