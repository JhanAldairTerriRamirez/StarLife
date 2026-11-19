import React from 'react';
import { Check } from 'lucide-react';
import { formatearSoles } from '../../../../utils/formatters';
import StatusBadge from '../../../../components/ui/StatusBadge';
import Button from '../../../../components/ui/Button';

export default function LiquidacionChoferesTab({
    choferes,
    onLiquidarChofer
}) {
    return (
        <div className="space-y-4">
            <div className="border border-slate-200 rounded-lg bg-white overflow-hidden shadow-2xs">
                <div className="p-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                    <div>
                        <h2 className="text-sm font-bold text-slate-900 font-heading">
                            Liquidación de Rutas y Envases
                        </h2>
                        <span className="text-xs text-slate-500">
                            Recepción de efectivo en mano y cuadre de envases retornables de 20L.
                        </span>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-200">
                            <tr>
                                <th className="px-4 py-2.5">Unidad / Conductor</th>
                                <th className="px-4 py-2.5">Ruta</th>
                                <th className="px-4 py-2.5 text-right">Efectivo recaudado</th>
                                <th className="px-4 py-2.5 text-center">Envases 20L (Retornados / Entregados)</th>
                                <th className="px-4 py-2.5 text-center">Estado</th>
                                <th className="px-4 py-2.5 text-right">Acción</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 text-xs">
                            {choferes.map((ch) => {
                                const isLiquidado = ch.estado === 'LIQUIDADO';

                                return (
                                    <tr key={ch.id} className="hover:bg-slate-50/70 transition-colors">
                                        <td className="px-4 py-3">
                                            <span className="font-semibold text-slate-900 block text-sm">
                                                {ch.nombre}
                                            </span>
                                            <span className="text-slate-500 text-xs">
                                                {ch.unidad}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-slate-600 max-w-[200px] truncate text-xs">
                                            {ch.ruta}
                                        </td>
                                        <td className="px-4 py-3 text-right font-sans font-semibold text-slate-900 tabular-nums text-sm">
                                            {formatearSoles(ch.efectivoRecaudado)}
                                        </td>
                                        <td className="px-4 py-3 text-center tabular-nums text-xs">
                                            <span className="font-sans font-semibold text-slate-900">
                                                {ch.envasesRecogidos}
                                            </span>
                                            <span className="text-slate-400"> / {ch.envasesEntregados}</span>
                                            {ch.envasesPendientes > 0 ? (
                                                <span className="text-xs text-amber-700 block font-semibold">
                                                    {ch.envasesPendientes} prestados
                                                </span>
                                            ) : (
                                                <span className="text-xs text-emerald-700 block font-semibold">
                                                    Cuadrado
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <StatusBadge variant={isLiquidado ? 'success' : 'warning'}>
                                                {isLiquidado ? 'Liquidado' : 'En ruta'}
                                            </StatusBadge>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            {isLiquidado ? (
                                                <span className="text-emerald-700 font-medium text-xs inline-flex items-center gap-1">
                                                    <Check className="w-3.5 h-3.5" />
                                                    Ingresado
                                                </span>
                                            ) : (
                                                <Button
                                                    variant="primary"
                                                    onClick={() => onLiquidarChofer(ch.id)}
                                                    className="text-xs"
                                                >
                                                    Liquidar {formatearSoles(ch.efectivoRecaudado)}
                                                </Button>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
