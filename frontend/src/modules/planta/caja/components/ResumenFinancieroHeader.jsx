import React from 'react';
import { Unlock } from 'lucide-react';
import MetricStrip from '../../../../components/ui/MetricStrip';
import { formatearSoles } from '../../../../utils/formatters';
import { FIGMA_ICONS } from '../../../../assets/figma';

export default function ResumenFinancieroHeader({
    turno,
    efectivoEnGaveta,
    digitalVerificadoTotal,
    efectivoEnRuta,
    totalGastosTurno,
    onOpenModalGasto,
    onOpenModalCierre,
    onOpenModalApertura
}) {
    const isAbierto = turno.estado === 'ABIERTO';

    const metrics = [
        {
            label: 'Efectivo en Gaveta',
            value: formatearSoles(efectivoEnGaveta || 0),
            subtext: 'Físico disponible en gaveta',
        },
        {
            label: 'Recaudación Digital',
            value: formatearSoles(digitalVerificadoTotal || 0),
            subtext: 'Yape en espera y verificado',
        },
        {
            label: 'Efectivo en Ruta',
            value: formatearSoles(efectivoEnRuta || 0),
            subtext: 'Ventas del turno en reparto',
        },
        {
            label: 'Egresos del Turno',
            value: formatearSoles(totalGastosTurno || 0),
            subtext: 'Gastos operativos de turno',
        }
    ];

    return (
        <header className="border-b border-[#e2e8f0] pb-[16px] space-y-3">
            {/* Fila 1: Título, Estado del Turno y Acciones */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex flex-col gap-[4px] min-w-0">
                    <div className="flex items-center gap-[12px] flex-wrap">
                        <h1 className="font-heading font-bold text-[24px] sm:text-[26px] leading-[34px] tracking-[-0.45px] text-[#0f172a]">
                            Caja de Planta
                        </h1>
                        <span className="text-[#cbd5e1] text-[16px] leading-[24px] select-none">|</span>
                        <span className="inline-flex items-center gap-[6px] px-[10px] py-[4px] rounded-[6px] text-[12px] leading-[16px] font-medium shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] border border-[rgba(226,232,240,0.9)] bg-white text-[#334155]">
                            <span
                                className={`size-[6px] rounded-full ${
                                    isAbierto ? 'bg-[#10b981]' : 'bg-slate-400'
                                }`}
                            />
                            {isAbierto ? 'Turno abierto' : 'Turno cerrado'}
                        </span>
                    </div>
                    <p className="text-[12px] leading-[16px] text-[#64748b]">
                        Cajero: <span className="font-medium text-[#334155]">{turno.cajero}</span> · Base:{' '}
                        <span className="font-semibold tabular-nums text-[#64748b]">
                            {formatearSoles(turno.montoApertura || 0)}
                        </span>
                    </p>
                </div>

                <div className="flex items-center gap-[8px] flex-wrap shrink-0">
                    {isAbierto ? (
                        <>
                            <button
                                type="button"
                                onClick={onOpenModalGasto}
                                className="h-[36px] min-h-[36px] px-[14px] rounded-[8px] border border-[rgba(226,232,240,0.9)] bg-white text-[14px] leading-[20px] font-medium text-[#334155] hover:bg-slate-50 active:bg-slate-100 transition-all flex items-center gap-[6px] cursor-pointer shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] active:scale-[0.98]"
                            >
                                <img src={FIGMA_ICONS.minusSlate} alt="" className="size-[14px] shrink-0" aria-hidden="true" />
                                <span>Registrar egreso</span>
                            </button>

                            <button
                                type="button"
                                onClick={onOpenModalCierre}
                                className="h-[36px] min-h-[36px] px-[14px] rounded-[8px] border border-[rgba(226,232,240,0.9)] bg-white text-[14px] leading-[20px] font-medium text-[#0f172a] hover:bg-slate-50 active:bg-slate-100 transition-all flex items-center gap-[6px] cursor-pointer shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] active:scale-[0.98]"
                            >
                                <img src={FIGMA_ICONS.lockSlate} alt="" className="size-[14px] shrink-0" aria-hidden="true" />
                                <span>Cerrar turno</span>
                            </button>
                        </>
                    ) : (
                        <button
                            type="button"
                            onClick={onOpenModalApertura}
                            className="h-[44px] px-[14px] rounded-[8px] bg-[#0369a1] hover:bg-sky-600 active:bg-sky-800 text-white text-[14px] font-semibold transition-all duration-140 flex items-center gap-[8px] cursor-pointer shadow-xs active:scale-[0.98]"
                        >
                            <Unlock className="w-3.5 h-3.5" />
                            <span>Abrir turno</span>
                        </button>
                    )}
                </div>
            </div>

            {isAbierto && turno.esDeDiaAnterior && (
                <div role="alert" className="rounded-[8px] border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-950">
                    Tienes un turno abierto de una fecha anterior ({turno.fechaApertura}). Realiza el arqueo y cierre antes de abrir la jornada de hoy.
                </div>
            )}

            {/* Fila 2: Franja KPI */}
            <div className="pt-[12px]">
                <MetricStrip metrics={metrics} />
            </div>
        </header>
    );
}
