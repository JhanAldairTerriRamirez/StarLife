import React, { useState } from 'react';
import { toast } from 'sonner';
import { formatearSoles } from '../../../../utils/formatters';
import { FIGMA_ICONS } from '../../../../assets/figma';

export default function SubpanelLiquidacionRuta({
    ruta,
    onConfirmarLiquidacion
}) {
    const [efectivoRendido, setEfectivoRendido] = useState(String(ruta.efectivoRecaudado || ruta.efectivoRecaudar || 0));
    const [vaciosRecogidos, setVaciosRecogidos] = useState(String(ruta.vaciosRecogidos || ruta.bidonesCargados || 0));
    const [mermas, setMermas] = useState(String(ruta.mermas || 0));
    const [observacion, setObservacion] = useState('');

    const isLiquidado = ruta.estado === 'LIQUIDADO';
    const paradas = ruta.paradas || [];
    const completadasCount = paradas.filter((p) => p.completada).length;
    const pendientesCount = paradas.filter((p) => !p.completada).length;
    const tieneParadasPendientes = paradas.length > 0 && pendientesCount > 0;

    const handleLiquidacion = (e) => {
        e.preventDefault();
        if (tieneParadasPendientes) {
            toast.error('No se puede liquidar la ruta: existen paradas pendientes de entrega.');
            return;
        }
        onConfirmarLiquidacion({
            rutaId: ruta.id,
            efectivoRendido: parseFloat(efectivoRendido) || 0,
            vaciosRecogidos: parseInt(vaciosRecogidos, 10) || 0,
            mermas: parseInt(mermas, 10) || 0,
            observacion: observacion.trim() || 'Liquidación conforme de chofer'
        });
    };

    return (
        <div className="bg-[#f8fafc] border-b border-[#e2e8f0] p-[16px] sm:p-[24px] space-y-[24px] animate-in fade-in duration-140">
            {/* Header del Subpanel */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-[12px] border-b border-[#e2e8f0]">
                <div className="flex flex-wrap items-center gap-[8px]">
                    <img src={FIGMA_ICONS.fileTextBlue} alt="" className="size-[16px] shrink-0" aria-hidden="true" />
                    <span className="text-[16px] leading-[24px] font-bold text-[#0f172a] font-heading">
                        Rendición Integral de Cuentas · {ruta.codigo}
                    </span>
                    <span className="text-[12px] leading-[16px] text-[#64748b] font-medium">
                        ({ruta.chofer} · {ruta.vehiculo})
                    </span>
                </div>
                <div className="text-[12px] leading-[16px] text-[#475569]">
                    Capacidad máxima:{' '}
                    <strong className="font-sans font-semibold tabular-nums text-[#0f172a]">
                        {ruta.capacidadMax || 120} bidones
                    </strong>
                </div>
            </div>

            {/* 3 Columnas de Rendición */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-[16px]">
                {/* Columna A: Efectivo en Mano */}
                <div className="bg-white border border-[#dce5ef] rounded-[12px] p-[16px] space-y-[12px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                    <div className="flex items-center gap-[8px] text-[14px] leading-[20px] font-bold text-[#0f172a] uppercase tracking-[0.6px]">
                        <img src={FIGMA_ICONS.dollarGreen} alt="" className="size-[16px] shrink-0" aria-hidden="true" />
                        <span>Efectivo en Mano</span>
                    </div>

                    <div className="space-y-[8px] text-[14px] leading-[20px]">
                        <div className="flex justify-between text-[#475569]">
                            <span>Cobranza teórica:</span>
                            <span className="font-sans font-semibold tabular-nums text-[#0f172a]">
                                {formatearSoles(ruta.efectivoRecaudar || 0)}
                            </span>
                        </div>
                        <div className="flex justify-between text-[#475569]">
                            <span>Pagos digitales Yape:</span>
                            <span className="font-sans font-semibold tabular-nums text-[#334155]">
                                {formatearSoles(ruta.pagosDigitales || 0)}
                            </span>
                        </div>
                        <div className="pt-[8px] border-t border-[#f1f5f9] flex items-center justify-between gap-2">
                            <label htmlFor={`efectivo-${ruta.id}`} className="font-semibold text-[#0f172a]">
                                Efectivo entregado:
                            </label>
                            {isLiquidado ? (
                                <span className="font-sans font-bold tabular-nums text-[#047857] text-[14px]">
                                    {formatearSoles(ruta.efectivoRendido || ruta.efectivoRecaudado)}
                                </span>
                            ) : (
                                <div className="relative w-[112px]">
                                    <span className="absolute left-[10px] top-1/2 -translate-y-1/2 text-[#64748b] font-semibold text-[14px] pointer-events-none">
                                        S/
                                    </span>
                                    <input
                                        id={`efectivo-${ruta.id}`}
                                        type="number"
                                        step="0.50"
                                        min="0"
                                        value={efectivoRendido}
                                        onChange={(e) => setEfectivoRendido(e.target.value)}
                                        className="w-full h-[36px] pl-[28px] pr-[8px] rounded-[8px] border border-[#e2e8f0] font-sans font-semibold text-[14px] tabular-nums text-right text-[#0f172a] focus:outline-none focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1]/20"
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Columna B: Balance de Envases */}
                <div className="bg-white border border-[#dce5ef] rounded-[12px] p-[16px] space-y-[12px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                    <div className="flex items-center gap-[8px] text-[14px] leading-[20px] font-bold text-[#0f172a] uppercase tracking-[0.6px]">
                        <img src={FIGMA_ICONS.boxesBlue} alt="" className="size-[16px] shrink-0" aria-hidden="true" />
                        <span>Balance de Envases 20L</span>
                    </div>

                    <div className="space-y-[8px] text-[14px] leading-[20px]">
                        <div className="flex justify-between text-[#475569]">
                            <span>Llenos cargados salida:</span>
                            <span className="font-sans font-semibold tabular-nums text-[#0f172a]">
                                {ruta.bidonesCargados || 0} bidones
                            </span>
                        </div>
                        <div className="flex justify-between text-[#475569]">
                            <span>Llenos entregados:</span>
                            <span className="font-sans font-semibold tabular-nums text-[#0f172a]">
                                {ruta.bidonesEntregados || 0} bidones
                            </span>
                        </div>
                        <div className="pt-[8px] border-t border-[#f1f5f9] flex items-center justify-between gap-2">
                            <label htmlFor={`vacios-${ruta.id}`} className="font-semibold text-[#0f172a]">
                                Vacíos retornados:
                            </label>
                            {isLiquidado ? (
                                <span className="font-sans font-bold tabular-nums text-[#0f172a] text-[14px]">
                                    {ruta.vaciosRecogidos || 0} bidones
                                </span>
                            ) : (
                                <input
                                    id={`vacios-${ruta.id}`}
                                    type="number"
                                    min="0"
                                    max={ruta.bidonesCargados || 150}
                                    value={vaciosRecogidos}
                                    onChange={(e) => setVaciosRecogidos(e.target.value)}
                                    className="w-[80px] h-[36px] px-[8px] rounded-[8px] border border-[#e2e8f0] font-sans font-semibold text-[14px] tabular-nums text-right text-[#0f172a] focus:outline-none focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1]/20"
                                />
                            )}
                        </div>
                        <div className="flex items-center justify-between gap-2">
                            <label htmlFor={`mermas-${ruta.id}`} className="font-semibold text-[#be123c] flex items-center gap-[4px]">
                                <img src={FIGMA_ICONS.alertRose} alt="" className="size-[14px] shrink-0" aria-hidden="true" />
                                <span>Mermas / roturas:</span>
                            </label>
                            {isLiquidado ? (
                                <span className="font-sans font-bold tabular-nums text-[#be123c] text-[14px]">
                                    {ruta.mermas || 0} bidones
                                </span>
                            ) : (
                                <input
                                    id={`mermas-${ruta.id}`}
                                    type="number"
                                    min="0"
                                    value={mermas}
                                    onChange={(e) => setMermas(e.target.value)}
                                    className="w-[80px] h-[36px] px-[8px] rounded-[8px] border border-[#e2e8f0] font-sans font-semibold text-[14px] tabular-nums text-right text-[#be123c] focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
                                />
                            )}
                        </div>
                    </div>
                </div>

                {/* Columna C: Conformidad y Cierre */}
                <div className="bg-white border border-[#dce5ef] rounded-[12px] p-[16px] space-y-[12px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] flex flex-col justify-between">
                    <div>
                        <div className="flex items-center gap-[8px] text-[14px] leading-[20px] font-bold text-[#0f172a] uppercase tracking-[0.6px] mb-[8px]">
                            <img src={FIGMA_ICONS.checkCircleBlue} alt="" className="size-[16px] shrink-0" aria-hidden="true" />
                            <span>Conformidad y Cierre</span>
                        </div>
                        <p className="text-[14px] leading-[20px] text-[#64748b]">
                            {isLiquidado
                                ? 'Ruta formalmente liquidada. Los fondos ingresaron a gaveta de caja y los envases vacíos a planta.'
                                : 'Al liquidar, el efectivo ingresa automáticamente a caja y los envases vacíos se suman al stock disponible de lavado.'}
                        </p>
                    </div>

                    {!isLiquidado && (
                        <div className="space-y-[8px] pt-[8px]">
                            {tieneParadasPendientes && (
                                <div className="p-[12px] rounded-[10px] bg-[#fff7e8] border border-[#f6cb73] text-[#92400e] text-[14px] leading-[20px] flex items-center gap-[8px]">
                                    <img src={FIGMA_ICONS.clockAmber} alt="" className="size-[14px] shrink-0" aria-hidden="true" />
                                    <span>
                                        Faltan {pendientesCount} {pendientesCount === 1 ? 'entrega' : 'entregas'}. Completa las paradas pendientes para liquidar.
                                    </span>
                                </div>
                            )}

                            <input
                                type="text"
                                placeholder="Observación o nota de retorno..."
                                value={observacion}
                                onChange={(e) => setObservacion(e.target.value)}
                                className="w-full h-[36px] px-[10px] rounded-[8px] border border-[#e2e8f0] text-[14px] text-[#0f172a] placeholder:text-[#9ca3af] hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1]/20 focus:outline-none"
                            />

                            <button
                                type="button"
                                onClick={handleLiquidacion}
                                disabled={tieneParadasPendientes}
                                className={`w-full h-[44px] min-h-[44px] px-[14px] py-[6px] rounded-[8px] border font-medium text-[14px] leading-[20px] flex items-center justify-center gap-[8px] transition-all ${
                                    tieneParadasPendientes
                                        ? 'bg-[#f1f5f9] border-[#e2e8f0] text-[#64748b] opacity-50 cursor-not-allowed'
                                        : 'bg-[#0369a1] hover:bg-sky-600 text-white border-transparent shadow-xs cursor-pointer active:scale-[0.98]'
                                }`}
                            >
                                <img src={FIGMA_ICONS.checkMuted} alt="" className="size-[14px] shrink-0" aria-hidden="true" />
                                <span>Liquidar ruta ({formatearSoles(parseFloat(efectivoRendido) || 0)})</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Entregas de la ruta - Cuadrícula 2x3 */}
            <div className="bg-white border border-[#dce5ef] rounded-[12px] p-[16px] space-y-[16px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-[14px] leading-[20px] font-bold text-[#0f172a] uppercase tracking-[0.6px] flex items-center gap-[6px]">
                        <img src={FIGMA_ICONS.mapPinSlate} alt="" className="size-[16px] shrink-0" aria-hidden="true" />
                        <span>Entregas de la ruta · {paradas.length} paradas</span>
                    </span>
                    <span className="text-[14px] leading-[20px] font-semibold text-[#475569]">
                        {completadasCount} de {paradas.length} completadas
                    </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-[12px]">
                    {paradas.map((parada, idx) => (
                        <div
                            key={idx}
                            className={`p-[12px] rounded-[10px] border flex items-center justify-between gap-3 min-h-[88px] ${
                                parada.completada
                                    ? 'bg-white border-[#e2e8f0]'
                                    : 'bg-[#fffbeb] border-[#f6cb73]'
                            }`}
                        >
                            <div className="flex items-center gap-[10px] min-w-0 flex-1">
                                <span
                                    className={`size-[20px] rounded-[6px] flex items-center justify-center shrink-0 border ${
                                        parada.completada
                                            ? 'bg-[#ecfdf5] border-[rgba(167,243,208,0.8)]'
                                            : 'bg-[#fef3c7] border-[#f6cb73]'
                                    }`}
                                >
                                    <img
                                        src={parada.completada ? FIGMA_ICONS.checkBadgeGreen : FIGMA_ICONS.clockBadge}
                                        alt=""
                                        className="size-[12px]"
                                        aria-hidden="true"
                                    />
                                </span>
                                <div className="min-w-0 flex-1 space-y-[4px]">
                                    <div className="flex items-center gap-[6px]">
                                        <span className="font-semibold text-[14px] leading-[20px] text-[#0f172a] shrink-0">
                                            {parada.codigo}
                                        </span>
                                        <span className="text-[#94a3b8] text-[14px] leading-[20px]">·</span>
                                        <span className="font-medium text-[14px] leading-[20px] text-[#1e293b] truncate">
                                            {parada.negocio}
                                        </span>
                                    </div>
                                    <span className="text-[#64748b] text-[12px] leading-[18px] block truncate">
                                        {parada.direccion}
                                    </span>
                                </div>
                            </div>

                            <div className="text-right shrink-0 flex flex-col items-end gap-[2px]">
                                <span className="font-sans font-semibold text-[14px] leading-[20px] text-[#0f172a] tabular-nums block">
                                    {formatearSoles(parada.monto)}
                                </span>
                                <span className="text-[#64748b] font-sans tabular-nums text-[12px] leading-[18px] block">
                                    {parada.cantidad} bidones ({parada.metodoPago})
                                </span>
                                <span
                                    className={`font-semibold text-[12px] leading-[18px] ${
                                        parada.completada ? 'text-[#047857]' : 'text-[#9a4d08]'
                                    }`}
                                >
                                    {parada.completada ? 'Entregada' : 'Pendiente'}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
