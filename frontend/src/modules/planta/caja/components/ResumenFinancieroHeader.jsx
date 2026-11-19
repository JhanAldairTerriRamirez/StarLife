import React from 'react';
import { Lock, Unlock, Minus } from 'lucide-react';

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

    return (
        <header className="border-b border-slate-200 pb-4 space-y-3">
            {/* Fila 1: Título, Estado del Turno y Acciones Primarias/Secundarias */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-3">
                    <h1 className="text-lg font-bold text-slate-900 tracking-tight">
                        Caja de Planta
                    </h1>
                    <span className="text-slate-300">|</span>
                    <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium ${
                            isAbierto
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                    >
                        <span
                            className={`w-1.5 h-1.5 rounded-full ${
                                isAbierto ? 'bg-emerald-600' : 'bg-slate-400'
                            }`}
                        />
                        {isAbierto ? 'Turno abierto' : 'Turno cerrado'}
                    </span>
                    <span className="text-[13px] text-slate-500 hidden md:inline">
                        Cajero: <strong className="font-medium text-slate-700">{turno.cajero}</strong> · Base: S/ {(Number(turno.montoApertura) || 0).toFixed(2)}
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    {isAbierto ? (
                        <>
                            <button
                                type="button"
                                onClick={onOpenModalGasto}
                                className="h-9 px-3 rounded-lg border border-slate-300 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-1.5 cursor-pointer"
                            >
                                <Minus className="w-3.5 h-3.5 text-slate-500" />
                                <span>Registrar egreso</span>
                            </button>

                            <button
                                type="button"
                                onClick={onOpenModalCierre}
                                className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-[13px] font-medium text-slate-900 hover:bg-slate-50 transition-colors flex items-center gap-1.5 cursor-pointer"
                            >
                                <Lock className="w-3.5 h-3.5 text-slate-600" />
                                <span>Cerrar turno</span>
                            </button>
                        </>
                    ) : (
                        <button
                            type="button"
                            onClick={onOpenModalApertura}
                            className="h-9 px-3.5 rounded-lg bg-sky-700 hover:bg-sky-600 active:bg-sky-800 text-white text-[13px] font-semibold transition-all duration-140 flex items-center gap-1.5 cursor-pointer shadow-2xs active:scale-[0.98]"
                        >
                            <Unlock className="w-3.5 h-3.5" />
                            <span>Abrir turno</span>
                        </button>
                    )}
                </div>
            </div>

            {/* Fila 2: Franja Compacta de Métricas (Principio UX: Tarea sobre resumen) */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-slate-200 border border-slate-200 rounded-lg overflow-hidden text-sm">
                <div className="bg-white p-3">
                    <span className="text-xs text-slate-500 block">Efectivo en gaveta</span>
                    <span className="text-base font-semibold text-slate-900 tabular-nums">
                        S/ {efectivoEnGaveta.toFixed(2)}
                    </span>
                </div>

                <div className="bg-white p-3">
                    <span className="text-xs text-slate-500 block">Recaudación digital</span>
                    <span className="text-base font-semibold text-slate-900 tabular-nums">
                        S/ {digitalVerificadoTotal.toFixed(2)}
                    </span>
                </div>

                <div className="bg-white p-3">
                    <span className="text-xs text-slate-500 block">Efectivo en ruta</span>
                    <span className="text-base font-semibold text-slate-900 tabular-nums">
                        S/ {efectivoEnRuta.toFixed(2)}
                    </span>
                </div>

                <div className="bg-white p-3">
                    <span className="text-xs text-slate-500 block">Egresos de turno</span>
                    <span className="text-base font-semibold text-slate-900 tabular-nums">
                        S/ {totalGastosTurno.toFixed(2)}
                    </span>
                </div>
            </div>
        </header>
    );
}
