import React, { useState } from 'react';
import { Ban } from 'lucide-react';
import { CATEGORIAS_GASTOS } from '../../../../utils/mockPedidos';
import IconoCategoria from '../../../../components/ui/IconoCategoria';
import ModalDialog from '../../../../components/ui/ModalDialog';
import Button from '../../../../components/ui/Button';
import { formatearSoles } from '../../../../utils/formatters';
import { FIGMA_ICONS } from '../../../../assets/figma';

export default function GastosCajaChicaTab({
    gastos,
    totalGastosTurno,
    turnoAbierto = true,
    onOpenModalGasto,
    onAnularGasto,
    guardando = false,
}) {
    const [gastoAnular, setGastoAnular] = useState(null);
    const [motivoAnulacion, setMotivoAnulacion] = useState('');

    const abrirAnulacion = (gasto) => {
        setGastoAnular(gasto);
        setMotivoAnulacion('');
    };

    const confirmarAnulacion = async (e) => {
        e.preventDefault();
        if (!gastoAnular || motivoAnulacion.trim().length < 5 || !onAnularGasto) return;
        const ok = await onAnularGasto(gastoAnular.id, motivoAnulacion.trim());
        if (ok !== false) {
            setGastoAnular(null);
            setMotivoAnulacion('');
        }
    };

    return (
        <div className="space-y-4">
            <div className="border border-[#dce5ef] rounded-[12px] bg-white overflow-hidden shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                <div className="p-[14px] border-b border-[#e2e8f0] bg-[#f8fafc] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                        <h2 className="text-[14px] leading-[20px] font-bold text-[#0f172a] font-heading tracking-[-0.35px]">
                            Gastos Operativos de Planta (Caja Chica)
                        </h2>
                        <span className="text-[12px] leading-[16px] text-[#64748b] block">
                            Salidas físicas de efectivo bajo comprobante. Total activo:{' '}
                            <strong className="text-[#0f172a] font-sans font-semibold tabular-nums">
                                {formatearSoles(totalGastosTurno)}
                            </strong>
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={onOpenModalGasto}
                        disabled={!turnoAbierto}
                        className="h-[32px] min-h-[32px] px-[12px] rounded-[8px] bg-[#0369a1] hover:bg-sky-600 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-[12px] leading-[16px] font-semibold transition-colors flex items-center gap-[6px] cursor-pointer shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] active:scale-[0.98] shrink-0 self-start sm:self-auto"
                    >
                        <img src={FIGMA_ICONS.plusWhite} alt="" className="size-[14px] shrink-0" aria-hidden="true" />
                        <span>Registrar gasto</span>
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
                                <th className="px-[16px] py-[10px] text-right">Acción</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e2e8f0] text-[12px] leading-[16px]">
                            {gastos.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="text-center py-8 text-slate-500 font-medium">
                                        <p className="font-semibold text-slate-700">Sin gastos</p>
                                        <p className="text-xs text-slate-500 mt-0.5">No hay gastos registrados en este turno. Caja chica sin salidas.</p>
                                    </td>
                                </tr>
                            ) : (
                                gastos.map((gasto) => {
                                    const cat = CATEGORIAS_GASTOS.find((c) => c.id === gasto.categoriaId);
                                    const esAnulado = Boolean(gasto.anulado);

                                    return (
                                        <tr
                                            key={gasto.id}
                                            className={esAnulado ? 'bg-slate-50/70 opacity-75' : 'hover:bg-slate-50/70 transition-colors'}
                                        >
                                            <td className="px-[16px] py-[12px] text-[#475569] whitespace-nowrap">
                                                {gasto.fecha || 'Hoy'}
                                            </td>
                                            <td className="px-[16px] py-[12px] text-[#1e293b] font-medium">
                                                <div className="flex items-center gap-[8px]">
                                                    <IconoCategoria categoriaId={gasto.categoriaId} tone="slate" className="size-[14px] shrink-0" />
                                                    <span>{cat?.nombre || 'General'}</span>
                                                </div>
                                            </td>
                                            <td className="px-[16px] py-[12px] text-[#0f172a] font-medium max-w-xs md:max-w-md break-words">
                                                <span className={esAnulado ? 'line-through text-slate-500' : ''}>
                                                    {gasto.descripcion}
                                                </span>
                                                {esAnulado && gasto.motivoAnulacion && (
                                                    <span className="block text-[11px] text-rose-700 font-normal mt-0.5">
                                                        Anulado: {gasto.motivoAnulacion}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-[16px] py-[12px] text-[#475569] text-[12px]">
                                                {gasto.comprobante || 'Vale Interno'}
                                            </td>
                                            <td className={`px-[16px] py-[12px] text-right font-sans font-semibold tabular-nums text-[14px] leading-[20px] ${esAnulado ? 'line-through text-slate-400' : 'text-[#0f172a]'}`}>
                                                -{formatearSoles(gasto.monto)}
                                            </td>
                                            <td className="px-[16px] py-[12px] text-right whitespace-nowrap">
                                                {esAnulado ? (
                                                    <span className="inline-flex items-center px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-semibold">
                                                        Anulado
                                                    </span>
                                                ) : turnoAbierto && onAnularGasto ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => abrirAnulacion(gasto)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-rose-200 text-rose-700 hover:bg-rose-50 text-[11px] font-semibold cursor-pointer transition-colors"
                                                    >
                                                        <Ban className="w-3 h-3" />
                                                        Anular
                                                    </button>
                                                ) : null}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <ModalDialog
                isOpen={Boolean(gastoAnular)}
                onClose={() => setGastoAnular(null)}
                title="Anular gasto operativo"
                maxWidth="max-w-md"
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setGastoAnular(null)} disabled={guardando}>
                            Cancelar
                        </Button>
                        <Button
                            variant="danger"
                            type="submit"
                            form="form-anular-gasto"
                            disabled={guardando || motivoAnulacion.trim().length < 5}
                        >
                            {guardando ? 'Anulando...' : 'Confirmar anulación'}
                        </Button>
                    </>
                }
            >
                {gastoAnular && (
                    <form id="form-anular-gasto" onSubmit={confirmarAnulacion} className="space-y-3 text-xs">
                        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700">
                            Se revertirá del saldo de caja el egreso de{' '}
                            <strong className="text-slate-900">{formatearSoles(gastoAnular.monto)}</strong>:{' '}
                            <span className="font-medium">{gastoAnular.descripcion}</span>.
                        </div>
                        <div className="space-y-1">
                            <label htmlFor="motivo-anulacion-gasto" className="font-semibold text-slate-700 block">
                                Motivo de anulación (mínimo 5 caracteres)
                            </label>
                            <textarea
                                id="motivo-anulacion-gasto"
                                rows={3}
                                value={motivoAnulacion}
                                onChange={(e) => setMotivoAnulacion(e.target.value)}
                                placeholder="Ej. Error en monto digitado o comprobante duplicado"
                                minLength={5}
                                maxLength={200}
                                required
                                autoFocus
                                className="w-full p-2.5 rounded-lg border border-slate-200 text-xs text-slate-900 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                            />
                        </div>
                    </form>
                )}
            </ModalDialog>
        </div>
    );
}
