import React, { useState } from 'react';
import { Ban } from 'lucide-react';
import { CATEGORIAS_GASTOS } from '../../../../utils/mockPedidos';
import IconoCategoria from '../../../../components/ui/IconoCategoria';
import { formatearSoles } from '../../../../utils/formatters';
import { FIGMA_ICONS } from '../../../../assets/figma';

export default function GastosCajaChicaTab({
    gastos = [],
    totalGastosTurno = 0,
    onOpenModalGasto,
    onAnularGasto,
    guardando = false
}) {
    const [gastoAAnular, setGastoAAnular] = useState(null);
    const [motivoAnulacion, setMotivoAnulacion] = useState('');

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
                                {onAnularGasto && <th className="px-[16px] py-[10px] text-right">Acción</th>}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e2e8f0] text-[12px] leading-[16px]">
                            {gastos.length === 0 ? (
                                <tr>
                                    <td colSpan={onAnularGasto ? 6 : 5} className="text-center py-8 text-slate-500 font-medium">
                                        <p className="font-semibold text-slate-700">Sin egresos</p>
                                        <p className="text-xs text-slate-500 mt-0.5">No hay egresos registrados en este turno. Gaveta física intacta.</p>
                                    </td>
                                </tr>
                            ) : (
                                gastos.map((gasto) => {
                                    const cat = CATEGORIAS_GASTOS.find((c) => c.id === gasto.categoriaId);
                                    const enEdicion = gastoAAnular === gasto.id;

                                    return (
                                        <tr key={gasto.id} className="hover:bg-slate-50/70 transition-colors">
                                            <td className="px-[16px] py-[12px] text-[#475569] whitespace-nowrap">
                                                {gasto.fecha || 'Hoy'}
                                            </td>
                                            <td className="px-[16px] py-[12px] text-[#1e293b] font-medium whitespace-nowrap">
                                                <div className="flex items-center gap-[8px]">
                                                    <IconoCategoria categoriaId={gasto.categoriaId} tone="slate" className="size-[14px] shrink-0" />
                                                    <span>{cat?.nombre || 'General'}</span>
                                                </div>
                                            </td>
                                            <td className="px-[16px] py-[12px] text-[#0f172a] font-medium max-w-xs md:max-w-md break-words">
                                                {gasto.descripcion}
                                            </td>
                                            <td className="px-[16px] py-[12px] text-[#475569] text-[12px] whitespace-nowrap">
                                                {gasto.comprobante || 'Vale Interno'}
                                            </td>
                                            <td className="px-[16px] py-[12px] text-right font-sans font-semibold text-[#0f172a] tabular-nums text-[14px] leading-[20px] whitespace-nowrap">
                                                -{formatearSoles(gasto.monto)}
                                            </td>
                                            {onAnularGasto && (
                                                <td className="px-[16px] py-[12px] text-right whitespace-nowrap">
                                                    {enEdicion ? (
                                                        <div className="flex items-center justify-end gap-1.5">
                                                            <input
                                                                type="text"
                                                                placeholder="Motivo (mín. 5 chars)"
                                                                value={motivoAnulacion}
                                                                onChange={(e) => setMotivoAnulacion(e.target.value)}
                                                                className="h-8 w-40 px-2 rounded-[6px] border border-rose-300 text-xs text-slate-900 bg-white focus:outline-none focus:border-rose-500"
                                                            />
                                                            <button
                                                                type="button"
                                                                disabled={guardando || motivoAnulacion.trim().length < 5}
                                                                onClick={async () => {
                                                                    const ok = await onAnularGasto(gasto.id, motivoAnulacion.trim());
                                                                    if (ok) {
                                                                        setGastoAAnular(null);
                                                                        setMotivoAnulacion('');
                                                                    }
                                                                }}
                                                                className="h-8 px-2.5 rounded-[6px] bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                                                            >
                                                                Confirmar
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setGastoAAnular(null);
                                                                    setMotivoAnulacion('');
                                                                }}
                                                                className="h-8 px-2 rounded-[6px] bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
                                                            >
                                                                ×
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            disabled={guardando}
                                                            onClick={() => {
                                                                setGastoAAnular(gasto.id);
                                                                setMotivoAnulacion('');
                                                            }}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] text-xs font-medium text-rose-700 hover:bg-rose-50 transition cursor-pointer disabled:opacity-40"
                                                        >
                                                            <Ban className="w-3.5 h-3.5" />
                                                            <span>Anular</span>
                                                        </button>
                                                    )}
                                                </td>
                                            )}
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
