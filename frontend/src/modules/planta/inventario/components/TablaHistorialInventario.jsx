import React from 'react';
import { formatearConteo } from '../../../../utils/formatters';
import StatusBadge from '../../../../components/ui/StatusBadge';

export default function TablaHistorialInventario({ movimientos = [] }) {
    return (
        <div className="border border-slate-200 rounded-lg bg-white overflow-hidden shadow-2xs">
            <div className="p-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <div>
                    <h2 className="text-sm font-bold text-slate-900 font-heading">
                        Historial de Movimientos de Inventario
                    </h2>
                    <span className="text-xs text-slate-500">
                        Registro transaccional de transferencias, llenados rápidos, despachos y cuadres.
                    </span>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-200">
                        <tr>
                            <th className="px-4 py-2.5">Fecha / Hora</th>
                            <th className="px-4 py-2.5">Tipo Movimiento</th>
                            <th className="px-4 py-2.5">Concepto / Detalle</th>
                            <th className="px-4 py-2.5">Responsable</th>
                            <th className="px-4 py-2.5 text-right">Cantidad (20L)</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-xs">
                        {movimientos.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="text-center py-6 text-slate-500 font-medium">
                                    No hay movimientos de inventario registrados en esta jornada.
                                </td>
                            </tr>
                        ) : (
                            movimientos.map((mov) => {
                                const isPositivo = mov.signo === '+' || mov.tipo === 'LLENADO' || mov.tipo === 'RETORNO_VACIOS';
                                const isMerma = mov.tipo === 'MERMA';

                                return (
                                    <tr key={mov.id} className="hover:bg-slate-50/70 transition-colors">
                                        <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                                            {mov.fecha}
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge 
                                                variant={
                                                    mov.tipo === 'LLENADO' ? 'info' :
                                                    mov.tipo === 'DESPACHO' ? 'warning' :
                                                    mov.tipo === 'MERMA' ? 'danger' :
                                                    'neutral'
                                                }
                                            >
                                                {mov.tipo}
                                            </StatusBadge>
                                        </td>
                                        <td className="px-4 py-3 text-slate-900 font-medium max-w-[280px] truncate">
                                            {mov.detalle}
                                        </td>
                                        <td className="px-4 py-3 text-slate-600">
                                            {mov.responsable}
                                        </td>
                                        <td className={`px-4 py-3 text-right font-sans font-semibold tabular-nums text-sm ${
                                            isMerma ? 'text-rose-700' : isPositivo ? 'text-slate-900' : 'text-slate-700'
                                        }`}>
                                            {mov.signo}{formatearConteo(mov.cantidad)} un.
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
