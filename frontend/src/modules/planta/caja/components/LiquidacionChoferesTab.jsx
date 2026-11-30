import React, { useState } from 'react';
import {
    Truck,
    CheckCircle2,
    DollarSign,
    AlertCircle,
    MapPin,
    Loader2
} from 'lucide-react';

export default function LiquidacionChoferesTab({
    choferes = [],
    onLiquidarChofer,
    loadingRutas = false,
    errorRutas = null,
    onReintentar,
    loadingLiquidar = false,
}) {
    const [montosPorRuta, setMontosPorRuta] = useState({});
    const [obsPorRuta, setObsPorRuta] = useState({});

    const obtenerMontoInput = (ch) => {
        if (montosPorRuta[ch.id] !== undefined) return montosPorRuta[ch.id];
        return (Number(ch.efectivoRecaudado) || 0).toFixed(2);
    };

    return (
        <div className="space-y-4 sm:space-y-5">
            {/* Cabecera del Tab */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                        Liquidación de Choferes y Retorno de Rutas
                    </h2>
                    <p className="text-xs text-slate-600 font-medium">
                        Conciliación dual de fin de jornada: recepción física del efectivo cobrado en mano y balance de envases de 20L (1×1 multimarca).
                    </p>
                </div>
            </div>

            {/* Estado de Carga */}
            {loadingRutas && (
                <div role="status" className="px-4 py-3 rounded-xl border border-indigo-200 bg-indigo-50/70 text-xs font-semibold text-indigo-900 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-indigo-600 shrink-0" />
                    <span>Consultando hojas de ruta en tiempo real...</span>
                </div>
            )}

            {/* Estado de Error */}
            {errorRutas && (
                <div role="alert" className="p-4 rounded-xl border border-rose-300 bg-rose-50 text-xs text-rose-900 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                        <span>No se pudieron cargar las hojas de ruta: {errorRutas}</span>
                    </div>
                    {onReintentar && (
                        <button
                            type="button"
                            onClick={onReintentar}
                            className="font-bold underline ml-3 text-rose-950 hover:text-rose-800 cursor-pointer"
                        >
                            Reintentar
                        </button>
                    )}
                </div>
            )}

            {/* Estado Vacío */}
            {!loadingRutas && !errorRutas && choferes.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200/90 p-8 sm:p-12 text-center space-y-3 shadow-2xs">
                    <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center mx-auto border border-slate-200">
                        <Truck className="w-6 h-6" />
                    </div>
                    <div className="max-w-sm mx-auto space-y-1">
                        <h3 className="text-sm font-bold text-slate-900">
                            No hay unidades de reparto en ruta
                        </h3>
                        <p className="text-xs text-slate-600 font-medium">
                            No se registran choferes pendientes de liquidación para el turno actual de planta.
                        </p>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                    {choferes.map((ch) => {
                        const isLiquidado = ch.estado === 'LIQUIDADO' || ch.liquidado;
                        const puedeLiquidar = ch.puedeLiquidar === true || ch.estadoRuta === 'Completada';
                        const esperado = Number(ch.efectivoRecaudado) || 0;
                        const montoStr = obtenerMontoInput(ch);
                        const montoNum = Number(montoStr);
                        const hayDiferencia = Number.isFinite(montoNum) && Math.round((montoNum - esperado) * 100) !== 0;
                        const obsStr = obsPorRuta[ch.id] ?? '';

                        return (
                            <div
                                key={ch.id}
                                className={`rounded-xl border p-4 sm:p-5 transition-all shadow-2xs flex flex-col justify-between space-y-4 ${
                                    isLiquidado
                                        ? 'bg-slate-50/80 border-slate-200'
                                        : 'bg-white border-amber-300 ring-1 ring-amber-500/10'
                                }`}
                            >
                                {/* Header de la Tarjeta del Chofer */}
                                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div
                                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                                isLiquidado
                                                    ? 'bg-emerald-100 text-emerald-800'
                                                    : 'bg-amber-100 text-amber-800'
                                            }`}
                                        >
                                            <Truck className="w-5 h-5" />
                                        </div>
                                        <div className="min-w-0">
                                            <h3 className="text-sm font-black text-slate-900 truncate">
                                                {ch.nombre}
                                            </h3>
                                            <p className="text-xs font-semibold text-slate-600 truncate">
                                                {ch.unidad}
                                            </p>
                                        </div>
                                    </div>

                                    <span
                                        className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shrink-0 ${
                                            isLiquidado
                                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                                                : 'bg-amber-50 text-amber-900 border border-amber-300'
                                        }`}
                                    >
                                        {isLiquidado ? 'Liquidado en Caja' : puedeLiquidar ? 'Ruta completada' : 'Pendiente de completar'}
                                    </span>
                                </div>

                                {/* Información de Ruta */}
                                <div className="text-xs flex items-center gap-1.5 text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-200/60 min-w-0">
                                    <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
                                    <span className="truncate font-medium">{ch.ruta} {ch.fecha ? `· ${ch.fecha}` : ''}</span>
                                </div>

                                {/* Matriz Dual */}
                                <div className="grid grid-cols-2 gap-3 text-xs">
                                    <div className="bg-slate-50/90 rounded-lg p-3 border border-slate-200/70 space-y-1">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 block">
                                            Efectivo Esperado
                                        </span>
                                        <span className="font-mono tabular-nums text-lg sm:text-xl font-black text-slate-900 block truncate">
                                            S/ {esperado.toFixed(2)}
                                        </span>
                                        <span className="text-[11px] text-slate-600 font-medium block truncate">
                                            {ch.pedidosEfectivoEntregados ?? ch.pedidosEntregados} entregas en efectivo
                                        </span>
                                    </div>

                                    <div className="bg-slate-50/90 rounded-lg p-3 border border-slate-200/70 space-y-1">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 block">
                                            Balance Envases 20L
                                        </span>
                                        <div className="flex items-baseline gap-1">
                                            <span className="font-mono tabular-nums text-lg sm:text-xl font-black text-slate-900">
                                                {ch.envasesRecogidos}
                                            </span>
                                            <span className="font-mono tabular-nums text-xs text-slate-600 font-bold">
                                                / {ch.envasesEntregados}
                                            </span>
                                        </div>
                                        {ch.envasesPendientes > 0 ? (
                                            <span className="text-[10px] font-bold text-amber-900 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200/70 inline-block truncate max-w-full">
                                                {ch.envasesPendientes} prestados a clientes
                                            </span>
                                        ) : (
                                            <span className="text-[10px] font-bold text-emerald-800 inline-block">
                                                ✓ Canje 100% cuadrado
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {!isLiquidado && puedeLiquidar && (
                                    <div className="space-y-2.5 bg-slate-50/80 p-3 rounded-xl border border-slate-200/80 text-xs">
                                        <div className="space-y-1">
                                            <label className="block font-bold text-slate-800">
                                                Efectivo físico entregado por el chofer (S/):
                                            </label>
                                            <input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                value={montoStr}
                                                onChange={(e) => setMontosPorRuta(prev => ({ ...prev, [ch.id]: e.target.value }))}
                                                className="min-h-[40px] w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono tabular-nums font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                                            />
                                        </div>

                                        {hayDiferencia && (
                                            <div className="space-y-1">
                                                <label className="block font-bold text-amber-900">
                                                    Observación obligatoria de diferencia (mín. 5 caracteres):
                                                </label>
                                                <input
                                                    type="text"
                                                    maxLength={255}
                                                    placeholder="Ej. Faltante de S/ 10 por vuelto pendiente del cliente"
                                                    value={obsStr}
                                                    onChange={(e) => setObsPorRuta(prev => ({ ...prev, [ch.id]: e.target.value }))}
                                                    className="min-h-[40px] w-full px-3 py-2 rounded-lg border border-amber-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                                                />
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Botón de Acción para el Cajero */}
                                <div className="pt-1">
                                    {isLiquidado ? (
                                        <div className="min-h-[44px] p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs text-emerald-900 font-bold">
                                            <div className="flex items-center gap-2">
                                                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                                                <span>Dinero ingresado a gaveta de planta</span>
                                            </div>
                                            <span className="font-mono tabular-nums text-emerald-950">
                                                S/ {esperado.toFixed(2)}
                                            </span>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            disabled={loadingLiquidar || !puedeLiquidar}
                                            onClick={() => onLiquidarChofer(ch.id, montoStr, obsStr)}
                                            className="min-h-[48px] w-full py-3 px-4 rounded-xl font-bold text-xs text-white bg-slate-900 hover:bg-slate-800 active:scale-[0.98] transition flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {loadingLiquidar ? (
                                                <Loader2 className="w-4 h-4 animate-spin text-emerald-400 shrink-0" />
                                            ) : (
                                                <DollarSign className="w-4 h-4 text-emerald-400 stroke-[3] shrink-0" />
                                            )}
                                            <span className="truncate">
                                                {loadingLiquidar
                                                    ? 'Registrando en Caja...'
                                                    : !puedeLiquidar
                                                        ? 'La ruta debe estar completada'
                                                        : `Recibir Efectivo y Liquidar Chofer (S/ ${(Number.isFinite(montoNum) ? montoNum : esperado).toFixed(2)})`}
                                            </span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
