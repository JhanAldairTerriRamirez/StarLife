import React from 'react';
import {
    DollarSign,
    Smartphone,
    Truck,
    Clock,
    Lock,
    Unlock,
    Receipt,
    CheckCircle2
} from 'lucide-react';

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
        <header className="space-y-4 sm:space-y-5">
            {/* Barra de Estado del Turno y Botones Principales */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white rounded-xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wide ${
                                isAbierto
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                            }`}
                        >
                            <span
                                className={`w-2 h-2 rounded-full ${
                                    isAbierto ? 'bg-emerald-600 animate-pulse' : 'bg-rose-600'
                                }`}
                            />
                            {isAbierto ? 'TURNO ACTIVO EN PLANTA' : 'CAJA CERRADA'}
                        </span>
                        <span className="text-xs font-medium text-slate-600">
                            ID: <strong className="font-mono text-slate-800">{turno.id}</strong>
                        </span>
                    </div>

                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1 truncate">
                        Caja de Planta y Tesorería
                    </h1>

                    <div className="text-xs sm:text-sm text-slate-600 font-medium mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span>
                            Cajero: <strong className="text-slate-800">{turno.cajero}</strong>
                        </span>
                        <span className="text-slate-500 font-bold">•</span>
                        <span className="inline-flex items-center gap-1 text-slate-600">
                            <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            Apertura: {turno.horaApertura} ({turno.fechaApertura})
                        </span>
                        <span className="text-slate-500 font-bold">•</span>
                        <span>
                            Fondo Base:{' '}
                            <strong className="font-mono tabular-nums text-slate-800">
                                S/ {(Number(turno.montoApertura) || 0).toFixed(2)}
                            </strong>
                        </span>
                    </div>
                </div>

                {/* Acciones Rápidas del Cajero (Thumb-Zone & Desktop Density) */}
                <div className="flex flex-wrap items-center gap-2.5 self-start md:self-center shrink-0">
                    {isAbierto ? (
                        <>
                            <button
                                type="button"
                                onClick={onOpenModalGasto}
                                className="min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold text-amber-900 bg-amber-50 hover:bg-amber-100/90 active:scale-[0.98] border border-amber-300 transition-all flex items-center gap-2 cursor-pointer shadow-2xs"
                                title="Registrar un retiro de efectivo para combustible, peajes o compras de planta"
                            >
                                <Receipt className="w-4 h-4 text-amber-800 shrink-0" />
                                <span>- Egreso / Caja Chica</span>
                            </button>

                            <button
                                type="button"
                                onClick={onOpenModalCierre}
                                className="min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 active:scale-[0.98] transition-all flex items-center gap-2 cursor-pointer shadow-2xs"
                                title="Realizar arqueo físico y cierre del turno de caja"
                            >
                                <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
                                <span>Arqueo y Cierre</span>
                            </button>
                        </>
                    ) : (
                        <button
                            type="button"
                            onClick={onOpenModalApertura}
                            className="min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] transition-all flex items-center gap-2 cursor-pointer shadow-2xs"
                        >
                            <Unlock className="w-4 h-4 shrink-0" />
                            <span>Abrir Nuevo Turno de Caja</span>
                        </button>
                    )}
                </div>
            </div>

            {isAbierto && turno.esDeDiaAnterior && (
                <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-950">
                    Tienes un turno abierto de una fecha anterior ({turno.fechaApertura}). Realiza el arqueo y cierre antes de abrir la jornada de hoy.
                </div>
            )}

            {/* Las 3 Métricas Rectoras (The 3-Number Rule) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                {/* 1. Efectivo Físico en Gaveta */}
                <div className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs flex flex-col justify-between relative overflow-hidden group">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-600" />
                    <div>
                        <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
                            <div className="min-w-0">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block truncate">
                                    Efectivo en Gaveta (Planta)
                                </span>
                                <span className="text-xs text-slate-500 font-medium block truncate">
                                    Dinero físico disponible bajo llave
                                </span>
                            </div>
                            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200/80 flex items-center justify-center shrink-0">
                                <DollarSign className="w-5 h-5 stroke-[2.5]" />
                            </div>
                        </div>

                        <div className="mt-3">
                            <div className="font-mono tabular-nums tracking-tight text-2xl sm:text-3xl xl:text-4xl font-black text-slate-900 truncate">
                                S/ {efectivoEnGaveta.toFixed(2)}
                            </div>
                        </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-medium text-slate-600">
                        <span>
                            Base:{' '}
                            <strong className="font-mono tabular-nums text-slate-800">
                                S/ {(Number(turno.montoApertura) || 0).toFixed(2)}
                            </strong>
                        </span>
                        {totalGastosTurno > 0 && (
                            <span className="text-amber-800 font-bold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/70 font-mono tabular-nums">
                                Egresos: -S/ {totalGastosTurno.toFixed(2)}
                            </span>
                        )}
                    </div>
                </div>

                {/* 2. Recaudación Digital Acreditada */}
                <div className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs flex flex-col justify-between relative overflow-hidden group">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-purple-600" />
                    <div>
                        <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
                            <div className="min-w-0">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block truncate">
                                    Recaudación Digital
                                </span>
                                <span className="text-xs text-slate-500 font-medium block truncate">
                                    Yape, Plin y Bancos verificados
                                </span>
                            </div>
                            <div className="w-9 h-9 rounded-lg bg-purple-50 text-purple-800 border border-purple-200/80 flex items-center justify-center shrink-0">
                                <Smartphone className="w-5 h-5" />
                            </div>
                        </div>

                        <div className="mt-3">
                            <div className="font-mono tabular-nums tracking-tight text-2xl sm:text-3xl xl:text-4xl font-black text-purple-900 truncate">
                                S/ {digitalVerificadoTotal.toFixed(2)}
                            </div>
                        </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                        <span className="flex items-center gap-1.5 text-emerald-800 font-semibold truncate">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-700" />
                            Acreditado en cuentas BCP / Interbank
                        </span>
                    </div>
                </div>

                {/* 3. Efectivo en Tránsito (Rutas) */}
                <div className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs flex flex-col justify-between relative overflow-hidden group sm:col-span-2 lg:col-span-1">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-amber-600" />
                    <div>
                        <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
                            <div className="min-w-0">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block truncate">
                                    En Ruta · Choferes
                                </span>
                                <span className="text-xs text-slate-500 font-medium block truncate">
                                    Pendiente de liquidación física
                                </span>
                            </div>
                            <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-800 border border-amber-200/80 flex items-center justify-center shrink-0">
                                <Truck className="w-5 h-5" />
                            </div>
                        </div>

                        <div className="mt-3">
                            <div className="font-mono tabular-nums tracking-tight text-2xl sm:text-3xl xl:text-4xl font-black text-slate-900 truncate">
                                S/ {efectivoEnRuta.toFixed(2)}
                            </div>
                        </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-100 text-xs text-slate-600 font-medium">
                        <span className="truncate block">Ingresa a gaveta al retornar las unidades a planta.</span>
                    </div>
                </div>
            </div>
        </header>
    );
}
