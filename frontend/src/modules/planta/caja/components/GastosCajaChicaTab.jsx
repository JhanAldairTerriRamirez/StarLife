import React from 'react';
import { CATEGORIAS_GASTOS } from '../../../../utils/mockPedidos';
import IconoCategoria from '../../../../components/ui/IconoCategoria';
import { formatearSoles } from '../../../../utils/formatters';
import { FIGMA_ICONS } from '../../../../assets/figma';

export default function GastosCajaChicaTab({
    gastos,
    totalGastosTurno,
    onOpenModalGasto
}) {
    return (
        <div className="space-y-4">
            <div className="border border-[#dce5ef] rounded-[12px] bg-white overflow-hidden shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                <div className="p-[14px] border-b border-[#e2e8f0] bg-[#f8fafc] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                        <h2 className="text-[14px] leading-[20px] font-bold text-[#0f172a] font-heading tracking-[-0.35px]">
                            Egresos Operativos de Planta (Caja Chica)
                        </h2>
                        <span className="text-[12px] leading-[16px] text-[#64748b] block">
                            Salidas físicas de efectivo bajo comprobante. Total:{' '}
                            <strong className="text-[#0f172a] font-sans font-semibold tabular-nums">
                                {formatearSoles(totalGastosTurno)}
                            </strong>
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={onOpenModalGasto}
                        className="h-[32px] min-h-[32px] px-[12px] rounded-[8px] bg-[#0369a1] hover:bg-sky-600 text-white text-[12px] leading-[16px] font-semibold transition-colors flex items-center gap-[6px] cursor-pointer shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] active:scale-[0.98] shrink-0 self-start sm:self-auto"
                    >
                        <img src={FIGMA_ICONS.plusWhite} alt="" className="size-[14px] shrink-0" aria-hidden="true" />
                        <span>Registrar egreso</span>
                    </button>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-[#f8fafc] text-[12px] leading-[16px] font-semibold text-[#64748b] border-b border-[#e2e8f0]">
                            <tr>
                                <th className="px-[16px] py-[10px]">Fecha</th>
                                <th className="px-[16px] py-[10px]">Categoría</th>
                                <th className="px-[16px] py-[10px]">Concepto</th>
                                <th className="px-[16px] py-[10px]">Comprobante</th>
                                <th className="px-[16px] py-[10px] text-right">Monto</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e2e8f0] text-[12px] leading-[16px]">
                            {gastos.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="text-center py-8 text-slate-500 font-medium">
                                        <p className="font-semibold text-slate-700">Sin egresos</p>
                                        <p className="text-xs text-slate-500 mt-0.5">No hay egresos registrados en este turno. Gaveta física intacta.</p>
                                    </td>
                                </tr>
                            ) : (
                                gastos.map((gasto) => {
                                    const cat = CATEGORIAS_GASTOS.find((c) => c.id === gasto.categoriaId);

                                    return (
                                        <tr key={gasto.id} className="hover:bg-slate-50/70 transition-colors">
                                            <td className="px-[16px] py-[12px] text-[#475569] whitespace-nowrap">
                                                {gasto.fecha || 'Hoy'}
                                            </td>
                                            <td className="px-[16px] py-[12px] text-[#1e293b] font-medium">
                                                <div className="flex items-center gap-[8px]">
                                                    <IconoCategoria categoriaId={gasto.categoriaId} tone="slate" className="size-[14px] shrink-0" />
                                                    <span>{cat?.nombre || 'General'}</span>
                                                </div>
                                            </td>
                                            <td className="px-[16px] py-[12px] text-[#0f172a] font-medium max-w-xs md:max-w-md break-words truncate">
                                                {gasto.descripcion}
                                            </td>
                                            <td className="px-[16px] py-[12px] text-[#475569] text-[12px]">
                                                {gasto.comprobante || 'Vale Interno'}
                                            </td>
                                            <td className="px-[16px] py-[12px] text-right font-sans font-semibold text-[#0f172a] tabular-nums text-[14px] leading-[20px]">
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
