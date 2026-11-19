import React from 'react';
import { Plus } from 'lucide-react';
import { CATEGORIAS_GASTOS } from '../../../../utils/mockPedidos';
import IconoCategoria from '../../../../components/ui/IconoCategoria';
import { formatearSoles } from '../../../../utils/formatters';

export default function GastosCajaChicaTab({
    gastos,
    totalGastosTurno,
    onOpenModalGasto
}) {
    return (
        <div className="space-y-4">
            <div className="border border-slate-200 rounded-lg bg-white overflow-hidden shadow-2xs">
                <div className="p-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                    <div>
                        <h2 className="text-sm font-bold text-slate-900 font-heading">
                            Egresos Operativos de Planta (Caja Chica)
                        </h2>
                        <span className="text-xs text-slate-500">
                            Salidas físicas de efectivo bajo comprobante. Total: <strong className="text-slate-900 font-sans font-semibold tabular-nums">{formatearSoles(totalGastosTurno)}</strong>
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={onOpenModalGasto}
                        className="h-8 px-3 rounded-lg bg-sky-700 hover:bg-sky-600 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs active:scale-[0.98]"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Registrar egreso</span>
                    </button>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-200">
                            <tr>
                                <th className="px-4 py-2.5">Fecha</th>
                                <th className="px-4 py-2.5">Categoría</th>
                                <th className="px-4 py-2.5">Concepto</th>
                                <th className="px-4 py-2.5">Comprobante</th>
                                <th className="px-4 py-2.5 text-right">Monto</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 text-xs">
                            {gastos.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="text-center py-6 text-slate-500 font-medium">
                                        No hay egresos registrados en este turno.
                                    </td>
                                </tr>
                            ) : (
                                gastos.map((gasto) => {
                                    const cat = CATEGORIAS_GASTOS.find((c) => c.id === gasto.categoriaId);

                                    return (
                                        <tr key={gasto.id} className="hover:bg-slate-50/70 transition-colors">
                                            <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                                                {gasto.fecha || 'Hoy'}
                                            </td>
                                            <td className="px-4 py-3 text-slate-800 font-medium">
                                                <div className="flex items-center gap-2">
                                                    <IconoCategoria categoriaId={gasto.categoriaId} className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                                    <span>{cat?.nombre || 'General'}</span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-slate-900 font-medium max-w-[280px] truncate">
                                                {gasto.descripcion}
                                            </td>
                                            <td className="px-4 py-3 text-slate-600 text-xs">
                                                {gasto.comprobante || 'Vale Interno'}
                                            </td>
                                            <td className="px-4 py-3 text-right font-sans font-semibold text-slate-900 tabular-nums text-sm">
                                                -{formatearSoles(gasto.monto)}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
