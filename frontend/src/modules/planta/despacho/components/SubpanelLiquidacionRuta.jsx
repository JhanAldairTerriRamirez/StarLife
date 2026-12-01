import React, { useState } from 'react';
import { toast } from 'sonner';
import { Lock, AlertTriangle } from 'lucide-react';
import { formatearSoles, formatearRangoHorarioAproximado } from '../../../../utils/formatters';
import { FIGMA_ICONS } from '../../../../assets/figma';
import { normalizarRutaDespacho } from '../utils/despachoHelpers';

function pluralizarBidones(cantidad) {
    const n = Number(cantidad || 0);
    return `${n} ${n === 1 ? 'bidón' : 'bidones'}`;
}

export default function SubpanelLiquidacionRuta({
    ruta: rutaRaw,
    guardando = false,
    onConfirmarLiquidacion,
}) {
    const ruta = normalizarRutaDespacho(rutaRaw);
    const mermasLlenosRuta = (ruta?.paradas || []).reduce(
        (acc, p) =>
            acc +
            (p.mermas || [])
                .filter((m) => m.tipoContenido === 'Lleno')
                .reduce((s, m) => s + Number(m.cantidadDeteriorada || 0), 0),
        0
    );
    const mermasVaciosRuta = (ruta?.paradas || []).reduce(
        (acc, p) =>
            acc +
            (p.mermas || [])
                .filter((m) => m.tipoContenido !== 'Lleno')
                .reduce((s, m) => s + Number(m.cantidadDeteriorada || 0), 0),
        0
    );
    const llenosEsperadosDefault = Math.max(
        0,
        Number(ruta?.bidonesCargados || 0) - Number(ruta?.bidonesEntregados || 0) - mermasLlenosRuta
    );
    const vaciosEsperadosDefault = Math.max(0, Number(ruta?.vaciosRecogidos || 0) - mermasVaciosRuta);

    const [efectivoRendido, setEfectivoRendido] = useState(
        Number(ruta?.efectivoRecaudado || ruta?.efectivoRecaudar || 0).toFixed(2)
    );
    const [llenosDevueltos, setLlenosDevueltos] = useState(String(llenosEsperadosDefault));
    const [vaciosRecogidos, setVaciosRecogidos] = useState(String(vaciosEsperadosDefault));
    const [mermas, setMermas] = useState('0');
    const [motivoMermaAdic, setMotivoMermaAdic] = useState('');
    const [observacion, setObservacion] = useState('');

    if (!ruta) return null;

    const esModoBackend = Boolean(ruta.esBackend);
    const isLiquidado = ruta.estadoOficial === 'Liquidada';
    const esPlanificada = ruta.estadoOficial === 'Planificada';
    const puedeLiquidarBackend = esModoBackend && ruta.estadoOficial === 'Completada';
    const editable = !isLiquidado && (!esModoBackend || puedeLiquidarBackend);
    const paradas = ruta.paradas || [];
    const completadasCount = paradas.filter((p) => p.completada).length;
    const pendientesCount = paradas.filter((p) => !p.completada).length;
    const tieneParadasPendientes = paradas.length > 0 && pendientesCount > 0;

    const totalBidonesPedidos = paradas.reduce((sum, p) => sum + Number(p.cantidad || 0), 0);
    const bidonesReserva = Math.max(0, Number(ruta.bidonesCargados || 0) - totalBidonesPedidos);
    const efectivoProgramado = paradas
        .filter((p) => String(p.metodoPago || '').toLowerCase().includes('efectivo'))
        .reduce((sum, p) => sum + Number(p.monto || 0), 0);
    const digitalProgramado = paradas
        .filter((p) => !String(p.metodoPago || '').toLowerCase().includes('efectivo'))
        .reduce((sum, p) => sum + Number(p.monto || 0), 0);

    const handleLiquidacion = async (e) => {
        e.preventDefault();
        if (tieneParadasPendientes || guardando) {
            if (tieneParadasPendientes) {
                toast.error('No se puede liquidar la ruta: aún hay paradas pendientes de entrega.');
            }
            return;
        }
        if (esModoBackend) {
            if (!puedeLiquidarBackend) return;
            const efNum = parseFloat(efectivoRendido);
            const llNum = parseInt(llenosDevueltos, 10) || 0;
            const vacNum = parseInt(vaciosRecogidos, 10) || 0;
            const merNum = parseInt(mermas, 10) || 0;
            const hayDif =
                Math.abs((Number.isNaN(efNum) ? 0 : efNum) - Number(ruta.efectivoRecaudado || 0)) >= 0.01 ||
                llNum !== llenosEsperadosDefault ||
                vacNum !== Math.max(0, vaciosEsperadosDefault - merNum);
            if (hayDif && observacion.trim().length < 5) {
                toast.error('Ingresa una observación de al menos 5 caracteres para justificar la diferencia.');
                return;
            }
            if (merNum > 0 && motivoMermaAdic.trim().length < 5) {
                toast.error('Ingresa el motivo del envase dañado de al menos 5 caracteres.');
                return;
            }
            await onConfirmarLiquidacion?.({
                rutaId: ruta.id,
                payload: {
                    efectivoRendido: Number.isNaN(efNum) ? '0.00' : efNum.toFixed(2),
                    llenosDevueltos: llNum,
                    vaciosDevueltos: vacNum,
                    mermasAdicionales: merNum,
                    tipoContenidoMermaAdicional: 'Vacío',
                    tipoFallaMerma: 'Golpe Base',
                    motivoMerma: motivoMermaAdic.trim(),
                    observaciones: observacion.trim(),
                    requestId: `liq-desp-${ruta.id}-${Date.now()}`,
                },
            });
            return;
        }
        onConfirmarLiquidacion?.({
            rutaId: ruta.id,
            efectivoRendido: parseFloat(efectivoRendido) || 0,
            vaciosRecogidos: parseInt(vaciosRecogidos, 10) || 0,
            mermas: parseInt(mermas, 10) || 0,
            observacion: observacion.trim() || 'Cierre de ruta conforme',
        });
    };

    const tituloSubpanel = isLiquidado
        ? `Resumen de cierre · ${ruta.codigo}`
        : puedeLiquidarBackend
          ? `Liquidación de ruta · ${ruta.codigo}`
          : `Detalle de ruta · ${ruta.codigo}`;

    return (
        <div className="bg-[#f8fafc] border-b border-[#e2e8f0] p-[16px] sm:p-[24px] space-y-[24px] animate-in fade-in duration-140">
            {/* Header del Subpanel */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-[12px] border-b border-[#e2e8f0]">
                <div className="flex flex-wrap items-center gap-[8px]">
                    <img src={FIGMA_ICONS.fileTextBlue} alt="" className="size-[16px] shrink-0" aria-hidden="true" />
                    <span className="text-[16px] leading-[24px] font-bold text-[#0f172a] font-heading">
                        {tituloSubpanel}
                    </span>
                    <span className="text-[12px] leading-[16px] text-[#64748b] font-medium">
                        {ruta.chofer} · {ruta.vehiculo}
                    </span>
                </div>
                <div className="text-[12px] leading-[16px] text-[#475569] flex flex-wrap items-center gap-3">
                    {ruta.turnoDespacho && (
                        <span>
                            Turno <strong className="text-[#0f172a]">{ruta.turnoDespacho}</strong>
                        </span>
                    )}
                    <span>
                        Capacidad{' '}
                        <strong className="font-sans font-semibold tabular-nums text-[#0f172a]">
                            {pluralizarBidones(ruta.capacidadMax || 0)}
                        </strong>
                    </span>
                </div>
            </div>

            {/* 3 Columnas de Rendición */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-[16px]">
                {/* Columna A: Cobranza y Efectivo */}
                <div className="bg-white border border-[#dce5ef] rounded-[12px] p-[16px] space-y-[12px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                    <div className="flex items-center gap-[8px] text-[13px] leading-[20px] font-bold text-[#0f172a] uppercase tracking-[0.5px]">
                        <img src={FIGMA_ICONS.dollarGreen} alt="" className="size-[16px] shrink-0" aria-hidden="true" />
                        <span>Cobranza y efectivo</span>
                    </div>

                    <div className="space-y-[8px] text-[14px] leading-[20px]">
                        <div className="flex justify-between text-[#475569]">
                            <span>Por cobrar en efectivo</span>
                            <span className="font-sans font-semibold tabular-nums text-[#0f172a]">
                                {formatearSoles(efectivoProgramado)}
                            </span>
                        </div>
                        <div className="flex justify-between text-[#475569]">
                            <span>Pagos con Yape</span>
                            <span className="font-sans font-semibold tabular-nums text-[#334155]">
                                {formatearSoles(digitalProgramado || ruta.pagosDigitales || 0)}
                            </span>
                        </div>
                        <div className="pt-[8px] border-t border-[#f1f5f9] flex items-center justify-between gap-2">
                            <label htmlFor={`efectivo-${ruta.id}`} className="font-semibold text-[#0f172a]">
                                {editable
                                    ? 'Efectivo entregado en caja'
                                    : isLiquidado
                                      ? 'Efectivo rendido'
                                      : 'Efectivo cobrado en ruta'}
                            </label>
                            {!editable ? (
                                <span className="font-sans font-bold tabular-nums text-[#047857] text-[14px]">
                                    {formatearSoles(
                                        isLiquidado
                                            ? esModoBackend
                                                ? ruta.efectivoRendido
                                                : ruta.efectivoRendido || ruta.efectivoRecaudado
                                            : ruta.efectivoRecaudado || 0
                                    )}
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
                    <div className="flex items-center gap-[8px] text-[13px] leading-[20px] font-bold text-[#0f172a] uppercase tracking-[0.5px]">
                        <img src={FIGMA_ICONS.boxesBlue} alt="" className="size-[16px] shrink-0" aria-hidden="true" />
                        <span>Control de bidones</span>
                    </div>

                    {esPlanificada ? (
                        <div className="space-y-[8px] text-[14px] leading-[20px]">
                            <div className="flex justify-between text-[#475569]">
                                <span>Cargados en unidad</span>
                                <span className="font-sans font-semibold tabular-nums text-[#0f172a]">
                                    {pluralizarBidones(ruta.bidonesCargados)}
                                </span>
                            </div>
                            <div className="flex justify-between text-[#475569]">
                                <span>Asignados a pedidos</span>
                                <span className="font-sans font-semibold tabular-nums text-[#0f172a]">
                                    {pluralizarBidones(totalBidonesPedidos)}
                                </span>
                            </div>
                            <div className="pt-[8px] border-t border-[#f1f5f9] flex justify-between text-[#0f172a]">
                                <span className="font-semibold">Disponibles en reserva</span>
                                <span className="font-sans font-bold tabular-nums">
                                    {pluralizarBidones(bidonesReserva)}
                                </span>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-[8px] text-[14px] leading-[20px]">
                            <div className="flex justify-between text-[#475569]">
                                <span>Cargados al salir</span>
                                <span className="font-sans font-semibold tabular-nums text-[#0f172a]">
                                    {pluralizarBidones(ruta.bidonesCargados)}
                                </span>
                            </div>
                            <div className="flex justify-between text-[#475569]">
                                <span>Entregados a clientes</span>
                                <span className="font-sans font-semibold tabular-nums text-[#0f172a]">
                                    {pluralizarBidones(ruta.bidonesEntregados)}
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <label htmlFor={`llenos-${ruta.id}`} className="font-semibold text-[#0f172a]">
                                    Llenos de retorno
                                </label>
                                {!editable ? (
                                    <span className="font-sans font-bold tabular-nums text-[#0f172a] text-[14px]">
                                        {pluralizarBidones(llenosEsperadosDefault)}
                                    </span>
                                ) : (
                                    <input
                                        id={`llenos-${ruta.id}`}
                                        type="number"
                                        min="0"
                                        value={llenosDevueltos}
                                        onChange={(e) => setLlenosDevueltos(e.target.value)}
                                        className="w-[80px] h-[36px] px-[8px] rounded-[8px] border border-[#e2e8f0] font-sans font-semibold text-[14px] tabular-nums text-right text-[#0f172a] focus:outline-none focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1]/20"
                                    />
                                )}
                            </div>
                            <div className="pt-[8px] border-t border-[#f1f5f9] flex items-center justify-between gap-2">
                                <label htmlFor={`vacios-${ruta.id}`} className="font-semibold text-[#0f172a]">
                                    Vacíos recogidos
                                </label>
                                {!editable ? (
                                    <span className="font-sans font-bold tabular-nums text-[#0f172a] text-[14px]">
                                        {pluralizarBidones(ruta.vaciosRecogidos)}
                                    </span>
                                ) : (
                                    <input
                                        id={`vacios-${ruta.id}`}
                                        type="number"
                                        min="0"
                                        value={vaciosRecogidos}
                                        onChange={(e) => setVaciosRecogidos(e.target.value)}
                                        className="w-[80px] h-[36px] px-[8px] rounded-[8px] border border-[#e2e8f0] font-sans font-semibold text-[14px] tabular-nums text-right text-[#0f172a] focus:outline-none focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1]/20"
                                    />
                                )}
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <label htmlFor={`mermas-${ruta.id}`} className="font-semibold text-[#be123c] flex items-center gap-[4px]">
                                    <img src={FIGMA_ICONS.alertRose} alt="" className="size-[14px] shrink-0" aria-hidden="true" />
                                    <span>Envases dañados</span>
                                </label>
                                {!editable ? (
                                    <span className="font-sans font-bold tabular-nums text-[#be123c] text-[14px]">
                                        {pluralizarBidones(ruta.mermas)}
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
                    )}
                </div>

                {/* Columna C: Estado y Cierre */}
                <div className="bg-white border border-[#dce5ef] rounded-[12px] p-[16px] space-y-[12px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] flex flex-col justify-between">
                    <div>
                        <div className="flex items-center gap-[8px] text-[13px] leading-[20px] font-bold text-[#0f172a] uppercase tracking-[0.5px] mb-[8px]">
                            <img src={FIGMA_ICONS.checkCircleBlue} alt="" className="size-[16px] shrink-0" aria-hidden="true" />
                            <span>Estado y cierre</span>
                        </div>

                        {esModoBackend ? (
                            isLiquidado ? (
                                <p className="text-[13px] leading-[19px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-[8px] p-2.5">
                                    Ruta liquidada. El efectivo y los envases ya ingresaron a Caja e Inventario.
                                </p>
                            ) : puedeLiquidarBackend ? (
                                <p className="text-[13px] leading-[19px] text-sky-900 bg-sky-50 border border-sky-200 rounded-[8px] p-2.5">
                                    El repartidor finalizó el recorrido. Confirma el cierre para ingresar el efectivo en Caja.
                                </p>
                            ) : (
                                <div className="p-[12px] rounded-[10px] bg-[#fff7e8] border border-[#f6cb73] text-[#92400e] text-[12px] leading-[18px] flex items-start gap-[8px]">
                                    <Lock className="size-[15px] shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
                                    <div>
                                        <p className="font-bold text-amber-950">
                                            {esPlanificada ? 'Pendiente de salida' : 'Ruta en curso'}
                                        </p>
                                        <p className="mt-1">
                                            {esPlanificada
                                                ? 'El repartidor debe iniciar y completar el recorrido desde su panel antes de liquidar en planta.'
                                                : 'El repartidor está atendiendo las entregas. Podrás liquidar la ruta al finalizar el recorrido.'}
                                        </p>
                                    </div>
                                </div>
                            )
                        ) : (
                            <p className="text-[14px] leading-[20px] text-[#64748b]">
                                {isLiquidado
                                    ? 'Ruta liquidada en vista previa local.'
                                    : 'Modo vista previa local: al liquidar se simula el cierre sin escribir en base de datos.'}
                            </p>
                        )}
                    </div>

                    {editable && (
                        <div className="space-y-[8px] pt-[8px]">
                            {tieneParadasPendientes && (
                                <div className="p-[12px] rounded-[10px] bg-[#fff7e8] border border-[#f6cb73] text-[#92400e] text-[14px] leading-[20px] flex items-center gap-[8px]">
                                    <img src={FIGMA_ICONS.clockAmber} alt="" className="size-[14px] shrink-0" aria-hidden="true" />
                                    <span>
                                        Faltan {pendientesCount} {pendientesCount === 1 ? 'entrega' : 'entregas'}. Completa las paradas pendientes para liquidar.
                                    </span>
                                </div>
                            )}

                            {esModoBackend && Number(mermas) > 0 && (
                                <input
                                    type="text"
                                    placeholder="Motivo de envases dañados, mínimo 5 caracteres"
                                    value={motivoMermaAdic}
                                    onChange={(e) => setMotivoMermaAdic(e.target.value)}
                                    className="w-full h-[36px] px-[10px] rounded-[8px] border border-rose-200 text-[13px] text-[#0f172a]"
                                />
                            )}

                            <input
                                type="text"
                                placeholder="Observación o nota de cierre"
                                value={observacion}
                                onChange={(e) => setObservacion(e.target.value)}
                                className="w-full h-[36px] px-[10px] rounded-[8px] border border-[#e2e8f0] text-[14px] text-[#0f172a] placeholder:text-[#9ca3af] hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1]/20 focus:outline-none"
                            />

                            <button
                                type="button"
                                onClick={handleLiquidacion}
                                disabled={tieneParadasPendientes || guardando}
                                className={`w-full h-[44px] min-h-[44px] px-[14px] py-[6px] rounded-[8px] border font-medium text-[14px] leading-[20px] flex items-center justify-center gap-[8px] transition-all ${
                                    tieneParadasPendientes
                                        ? 'bg-[#f1f5f9] border-[#e2e8f0] text-[#64748b] opacity-50 cursor-not-allowed'
                                        : 'bg-[#0369a1] hover:bg-sky-600 text-white border-transparent shadow-xs cursor-pointer active:scale-[0.98]'
                                }`}
                            >
                                <img src={FIGMA_ICONS.checkMuted} alt="" className="size-[14px] shrink-0" aria-hidden="true" />
                                <span>Liquidar ruta · {formatearSoles(parseFloat(efectivoRendido) || 0)}</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Entregas de la ruta */}
            <div className="bg-white border border-[#dce5ef] rounded-[12px] p-[16px] space-y-[16px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-[13px] leading-[20px] font-bold text-[#0f172a] uppercase tracking-[0.5px] flex items-center gap-[6px]">
                        <img src={FIGMA_ICONS.mapPinSlate} alt="" className="size-[16px] shrink-0" aria-hidden="true" />
                        <span>
                            Entregas de la ruta · {paradas.length} {paradas.length === 1 ? 'parada' : 'paradas'}
                        </span>
                    </span>
                    <span className="text-[14px] leading-[20px] font-semibold text-[#475569]">
                        {completadasCount} de {paradas.length} atendidas
                    </span>
                </div>

                {paradas.length === 0 ? (
                    <p className="text-xs text-slate-500 py-2">No hay paradas registradas en esta ruta.</p>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-[12px]">
                        {paradas.map((parada, idx) => {
                            const estadoEtiqueta = parada.estadoVisita || (parada.completada ? 'Entregada' : 'Pendiente');
                            const esEntregada = estadoEtiqueta === 'Visitado y Entregado' || estadoEtiqueta === 'Entregada';
                            const esCanceladaOFallida = parada.completada && !esEntregada;
                            const totalMermasParada = Array.isArray(parada.mermas)
                                ? parada.mermas.reduce((sum, m) => sum + Number(m.cantidadDeteriorada || 0), 0)
                                : 0;

                            return (
                                <div
                                    key={parada.id ?? idx}
                                    className={`p-[12px] rounded-[10px] border flex items-center justify-between gap-3 min-h-[88px] ${
                                        esEntregada
                                            ? 'bg-white border-[#e2e8f0]'
                                            : esCanceladaOFallida
                                              ? 'bg-rose-50/50 border-rose-200'
                                              : 'bg-[#fffbeb] border-[#f6cb73]'
                                    }`}
                                >
                                    <div className="flex items-center gap-[10px] min-w-0 flex-1">
                                        <span
                                            className={`size-[20px] rounded-[6px] flex items-center justify-center shrink-0 border ${
                                                esEntregada
                                                    ? 'bg-[#ecfdf5] border-[rgba(167,243,208,0.8)]'
                                                    : esCanceladaOFallida
                                                      ? 'bg-rose-100 border-rose-300'
                                                      : 'bg-[#fef3c7] border-[#f6cb73]'
                                            }`}
                                        >
                                            <img
                                                src={esEntregada ? FIGMA_ICONS.checkBadgeGreen : FIGMA_ICONS.clockBadge}
                                                alt=""
                                                className="size-[12px]"
                                                aria-hidden="true"
                                            />
                                        </span>
                                        <div className="min-w-0 flex-1 space-y-[4px]">
                                            <div className="flex items-center gap-[6px] flex-wrap">
                                                <span className="font-semibold text-[14px] leading-[20px] text-[#0f172a] shrink-0">
                                                    {parada.numeroOrdenVisita ? `Parada ${parada.numeroOrdenVisita} · ` : ''}
                                                    {parada.codigo}
                                                </span>
                                                <span className="text-[#94a3b8] text-[14px] leading-[20px]">·</span>
                                                <span className="font-medium text-[14px] leading-[20px] text-[#1e293b] truncate">
                                                    {parada.negocio}
                                                </span>
                                            </div>
                                            <span className="text-[#64748b] text-[12px] leading-[18px] block truncate">
                                                {parada.direccion}
                                                {parada.horaEstimadaLlegada
                                                    ? ` · Aprox. ${formatearRangoHorarioAproximado(parada.horaEstimadaLlegada)}`
                                                    : ''}
                                            </span>
                                            {totalMermasParada > 0 && (
                                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700">
                                                    <AlertTriangle className="size-3 shrink-0" aria-hidden="true" />
                                                    Envases dañados: {pluralizarBidones(totalMermasParada)}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="text-right shrink-0 flex flex-col items-end gap-[2px]">
                                        <span className="font-sans font-semibold text-[14px] leading-[20px] text-[#0f172a] tabular-nums block">
                                            {formatearSoles(parada.monto)}
                                        </span>
                                        <span className="text-[#64748b] font-sans tabular-nums text-[12px] leading-[18px] block">
                                            {pluralizarBidones(parada.cantidad)} · {parada.metodoPago}
                                        </span>
                                        <span
                                            className={`font-semibold text-[12px] leading-[18px] ${
                                                esEntregada
                                                    ? 'text-[#047857]'
                                                    : esCanceladaOFallida
                                                      ? 'text-[#be123c]'
                                                      : 'text-[#9a4d08]'
                                            }`}
                                        >
                                            {estadoEtiqueta}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
