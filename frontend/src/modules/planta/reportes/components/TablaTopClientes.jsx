import React from 'react';
import { Store } from 'lucide-react';
import { formatearConteo, formatearSoles } from '../../../../utils/formatters';

export default function TablaTopClientes({ pedidos = [] }) {
    // Agrupar pedidos entregados por cliente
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

    const ranking = Object.values(rankingMap)
        .sort((a, b) => b.totalFacturado - a.totalFacturado)
        .slice(0, 5);

    return (
        <div className="border border-slate-200 rounded-lg bg-white overflow-hidden shadow-2xs">
            <div className="p-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <div>
                    <h2 className="text-sm font-bold text-slate-900 font-heading">
                        Top Clientes B2B por Volumen y Facturación
                    </h2>
                    <span className="text-xs text-slate-500">
                        Principales cuentas comerciales de distribución mayorista.
                    </span>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-200">
                        <tr>
                            <th className="px-4 py-2.5">Puesto / Cliente</th>
                            <th className="px-4 py-2.5 text-center">Pedidos</th>
                            <th className="px-4 py-2.5 text-center">Bidones 20L</th>
                            <th className="px-4 py-2.5 text-right">Total Facturado</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-xs">
                        {ranking.map((item, idx) => (
                            <tr key={item.nombre} className="hover:bg-slate-50/70 transition-colors">
                                <td className="px-4 py-3 flex items-center gap-2.5">
                                    <span className="w-5 h-5 rounded-md bg-slate-100 font-sans font-bold text-slate-700 flex items-center justify-center text-xs tabular-nums">
                                        #{idx + 1}
                                    </span>
                                    <span className="font-semibold text-slate-900 text-sm">
                                        {item.nombre}
                                    </span>
                                </td>
                                <td className="px-4 py-3 text-center font-sans font-semibold text-slate-700 tabular-nums">
                                    {item.pedidosCount}
                                </td>
                                <td className="px-4 py-3 text-center font-sans font-semibold text-slate-900 tabular-nums">
                                    {formatearConteo(item.bidonesTotal)} un.
                                </td>
                                <td className="px-4 py-3 text-right font-sans font-semibold text-slate-900 tabular-nums text-sm">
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
