import React, { useState } from 'react';
import { 
    DollarSign, 
    Boxes, 
    AlertOctagon, 
    CheckCircle2, 
    Clock, 
    MapPin, 
    FileText,
    Check
} from 'lucide-react';
import { formatearSoles } from '../../../../utils/formatters';
import Button from '../../../../components/ui/Button';

export default function SubpanelLiquidacionRuta({
    ruta,
    onConfirmarLiquidacion
}) {
    const [efectivoRendido, setEfectivoRendido] = useState(String(ruta.efectivoRecaudado || ruta.efectivoRecaudar || 0));
    const [vaciosRecogidos, setVaciosRecogidos] = useState(String(ruta.vaciosRecogidos || ruta.bidonesCargados || 0));
    const [mermas, setMermas] = useState(String(ruta.mermas || 0));
    const [observacion, setObservacion] = useState('');

    const isLiquidado = ruta.estado === 'LIQUIDADO';

    const handleLiquidacion = (e) => {
        e.preventDefault();
        onConfirmarLiquidacion({
            rutaId: ruta.id,
            efectivoRendido: parseFloat(efectivoRendido) || 0,
            vaciosRecogidos: parseInt(vaciosRecogidos, 10) || 0,
            mermas: parseInt(mermas, 10) || 0,
            observacion: observacion.trim() || 'Liquidación conforme de chofer'
        });
    };

    return (
        <div className="bg-slate-50 border-t border-b border-slate-200 p-4 sm:p-6 space-y-5 animate-in fade-in duration-140">
            {/* Header del Subpanel */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-sky-700" />
                    <span className="text-sm font-bold text-slate-900 font-heading">
                        Rendición Integral de Cuentas · {ruta.codigo}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                        ({ruta.chofer} · {ruta.vehiculo})
                    </span>
                </div>
                <div className="text-xs text-slate-600">
                    Capacidad máxima: <strong className="font-sans font-semibold tabular-nums text-slate-900">{ruta.capacidadMax || 120} bidones</strong>
                </div>
            </div>

            {/* 3 Columnas de Rendición */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Columna A: Efectivo Recaudado */}
                <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 shadow-2xs">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900 uppercase tracking-wider">
                        <DollarSign className="w-4 h-4 text-emerald-700" />
                        <span>Efectivo en Mano</span>
                    </div>

                    <div className="space-y-2 text-xs">
                        <div className="flex justify-between text-slate-600">
                            <span>Cobranza teórica:</span>
                            <span className="font-sans font-semibold tabular-nums text-slate-900">
                                {formatearSoles(ruta.efectivoRecaudar || 0)}
                            </span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                            <span>Pagos digitales Yape:</span>
                            <span className="font-sans font-semibold tabular-nums text-slate-700">
                                {formatearSoles(ruta.pagosDigitales || 0)}
                            </span>
                        </div>
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                            <label htmlFor={`efectivo-${ruta.id}`} className="font-semibold text-slate-900">
                                Efectivo entregado:
                            </label>
                            {isLiquidado ? (
                                <span className="font-sans font-bold tabular-nums text-emerald-700 text-sm">
                                    {formatearSoles(ruta.efectivoRendido || ruta.efectivoRecaudado)}
                                </span>
                            ) : (
                                <div className="relative w-28">
                                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-500 font-semibold text-xs pointer-events-none">
                                        S/
                                    </span>
                                    <input
                                        id={`efectivo-${ruta.id}`}
                                        type="number"
                                        step="0.50"
                                        min="0"
                                        value={efectivoRendido}
                                        onChange={(e) => setEfectivoRendido(e.target.value)}
                                        className="w-full h-8 pl-7 pr-2 rounded-lg border border-slate-200 font-sans font-semibold text-xs tabular-nums text-right text-slate-900 focus:outline-none focus:border-sky-700 focus:ring-2 focus:ring-sky-700"
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Columna B: Balance de Envases */}
                <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 shadow-2xs">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900 uppercase tracking-wider">
                        <Boxes className="w-4 h-4 text-sky-700" />
                        <span>Balance de Envases 20L</span>
                    </div>

                    <div className="space-y-2 text-xs">
                        <div className="flex justify-between text-slate-600">
                            <span>Llenos cargados salida:</span>
                            <span className="font-sans font-semibold tabular-nums text-slate-900">
                                {ruta.bidonesCargados || 0} un.
                            </span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                            <span>Llenos entregados:</span>
                            <span className="font-sans font-semibold tabular-nums text-slate-900">
                                {ruta.bidonesEntregados || 0} un.
                            </span>
                        </div>
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                            <label htmlFor={`vacios-${ruta.id}`} className="font-semibold text-slate-900">
                                Vacíos retornados:
                            </label>
                            {isLiquidado ? (
                                <span className="font-sans font-bold tabular-nums text-slate-900 text-sm">
                                    {ruta.vaciosRecogidos || 0} un.
                                </span>
                            ) : (
                                <input
                                    id={`vacios-${ruta.id}`}
                                    type="number"
                                    min="0"
                                    max={ruta.bidonesCargados || 150}
                                    value={vaciosRecogidos}
                                    onChange={(e) => setVaciosRecogidos(e.target.value)}
                                    className="w-20 h-8 px-2 rounded-lg border border-slate-200 font-sans font-semibold text-xs tabular-nums text-right text-slate-900 focus:outline-none focus:border-sky-700 focus:ring-2 focus:ring-sky-700"
                                />
                            )}
                        </div>
                        <div className="flex items-center justify-between">
                            <label htmlFor={`mermas-${ruta.id}`} className="font-semibold text-rose-700 flex items-center gap-1">
                                <AlertOctagon className="w-3.5 h-3.5" />
                                <span>Mermas / roturas:</span>
                            </label>
                            {isLiquidado ? (
                                <span className="font-sans font-bold tabular-nums text-rose-700 text-sm">
                                    {ruta.mermas || 0} un.
                                </span>
                            ) : (
                                <input
                                    id={`mermas-${ruta.id}`}
                                    type="number"
                                    min="0"
                                    value={mermas}
                                    onChange={(e) => setMermas(e.target.value)}
                                    className="w-20 h-8 px-2 rounded-lg border border-slate-200 font-sans font-semibold text-xs tabular-nums text-right text-rose-700 focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500"
                                />
                            )}
                        </div>
                    </div>
                </div>

                {/* Columna C: Conformidad y Firma */}
                <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 shadow-2xs flex flex-col justify-between">
                    <div>
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                            <CheckCircle2 className="w-4 h-4 text-sky-700" />
                            <span>Conformidad y Cierre</span>
                        </div>
                        <p className="text-xs text-slate-500">
                            {isLiquidado 
                                ? "Ruta formalmente liquidada. Los fondos ingresaron a gaveta de caja y los envases vacíos a planta."
                                : "Al liquidar, el efectivo ingresa automáticamente a caja y los envases vacíos se suman al stock disponible de lavado."
                            }
                        </p>
                    </div>

                    {!isLiquidado && (
                        <div className="space-y-2 pt-2">
                            <input
                                type="text"
                                placeholder="Observación o nota de retorno..."
                                value={observacion}
                                onChange={(e) => setObservacion(e.target.value)}
                                className="w-full h-8 px-2.5 rounded-lg border border-slate-200 text-xs text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                            />
                            <Button
                                variant="primary"
                                isFullWidth
                                onClick={handleLiquidacion}
                                icon={Check}
                            >
                                Liquidar ruta ({formatearSoles(parseFloat(efectivoRendido) || 0)})
                            </Button>
                        </div>
                    )}
                </div>
            </div>

            {/* Timeline Cronológico de Paradas de Entrega */}
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 shadow-2xs">
                <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-slate-600" />
                        <span>Timeline Cronológico de Entregas ({ruta.paradas?.length || 0} paradas)</span>
                    </span>
                    <span className="text-xs font-semibold text-slate-600">
                        {ruta.paradas?.filter((p) => p.completada).length || 0} de {ruta.paradas?.length || 0} completadas
                    </span>
                </div>

                <div className="divide-y divide-slate-100 text-xs">
                    {(ruta.paradas || []).map((parada, idx) => (
                        <div key={idx} className="py-2.5 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <span className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                                    parada.completada ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                }`}>
                                    {parada.completada ? <Check className="w-3 h-3 stroke-[2.5]" /> : <Clock className="w-3 h-3" />}
                                </span>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                        <span className="font-semibold text-slate-900">{parada.codigo}</span>
                                        <span className="text-slate-400">·</span>
                                        <span className="font-medium text-slate-800 truncate">{parada.negocio}</span>
                                    </div>
                                    <span className="text-slate-500 block truncate">{parada.direccion}</span>
                                </div>
                            </div>

                            <div className="text-right shrink-0">
                                <span className="font-sans font-semibold text-slate-900 tabular-nums block">
                                    {formatearSoles(parada.monto)}
                                </span>
                                <span className="text-slate-500 font-sans tabular-nums text-xs">
                                    {parada.cantidad} bid. ({parada.metodoPago})
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
