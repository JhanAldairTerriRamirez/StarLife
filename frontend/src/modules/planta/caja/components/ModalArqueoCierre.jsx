import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
    Lock,
    Calculator,
    CheckCircle2,
    AlertTriangle,
    X,
    Banknote,
    Coins
} from 'lucide-react';

const DENOMINACIONES_BILLETES = [
    { label: 'S/ 200', valor: 200 },
    { label: 'S/ 100', valor: 100 },
    { label: 'S/ 50', valor: 50 },
    { label: 'S/ 20', valor: 20 },
    { label: 'S/ 10', valor: 10 }
];

const DENOMINACIONES_MONEDAS = [
    { label: 'S/ 5.00', valor: 5 },
    { label: 'S/ 2.00', valor: 2 },
    { label: 'S/ 1.00', valor: 1 },
    { label: 'S/ 0.50', valor: 0.5 },
    { label: 'S/ 0.20', valor: 0.2 },
    { label: 'S/ 0.10', valor: 0.1 }
];

export default function ModalArqueoCierre({
    isOpen,
    onClose,
    efectivoTeorico = 0,
    onConfirmarCierre,
    guardando = false
}) {
    // Conteo por denominación: { 200: 0, 100: 5, ... }
    const [cantidades, setCantidades] = useState({});
    const [observaciones, setObservaciones] = useState('');

    useEffect(() => {
        if (isOpen) { setCantidades({}); setObservaciones(''); }
    }, [isOpen]);

    // Manejo de tecla Escape
    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && !guardando) {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose, guardando]);

    const handleCantidadChange = (valor, strQty) => {
        const parsed = Number(strQty);
        const qty = Number.isSafeInteger(parsed) && parsed >= 0 ? Math.min(parsed, 1000000) : 0;
        setCantidades((prev) => ({
            ...prev,
            [valor]: Math.max(0, qty)
        }));
    };

    // Subtotales
    const totalBilletes = useMemo(() => {
        return DENOMINACIONES_BILLETES.reduce((acc, d) => {
            const cant = cantidades[d.valor] || 0;
            return acc + cant * d.valor;
        }, 0);
    }, [cantidades]);

    const totalMonedas = useMemo(() => {
        return DENOMINACIONES_MONEDAS.reduce((acc, d) => {
            const cant = cantidades[d.valor] || 0;
            return acc + cant * d.valor;
        }, 0);
    }, [cantidades]);

    const totalFisicoContado = useMemo(() => {
        return totalBilletes + totalMonedas;
    }, [totalBilletes, totalMonedas]);

    // Diferencia entre lo que hay físicamente vs lo que el sistema espera
    const diferencia = useMemo(() => {
        return totalFisicoContado - efectivoTeorico;
    }, [totalFisicoContado, efectivoTeorico]);

    const hayDescuadre = Math.round(diferencia * 100) !== 0;
    const observacionValida = observaciones.trim().length >= 5;

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (guardando || (hayDescuadre && !observacionValida)) return;
        onConfirmarCierre({
            totalContado: totalFisicoContado,
            diferencia,
            denominaciones: cantidades,
            observaciones: observaciones.trim()
        });
    };

    return createPortal(
        <div
            onClick={() => { if (!guardando) onClose(); }}
            className="fixed inset-0 z-[99999] bg-slate-900/65 backdrop-blur-xs flex flex-col justify-end sm:justify-center sm:items-center p-0 sm:p-4 overflow-hidden sm:overflow-y-auto animate-in fade-in duration-150"
            role="dialog"
            aria-modal="true"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-t-2xl sm:rounded-xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl border-t sm:border border-slate-200 max-h-[92vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom sm:zoom-in-95 duration-150"
            >
                {/* Drag Handle en Móvil */}
                <div className="w-12 h-1.5 bg-slate-300 rounded-full mx-auto sm:hidden shrink-0 mb-2" />

                {/* Header Fijo */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                            <Calculator className="w-5 h-5 text-emerald-400" />
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-base sm:text-lg font-black text-slate-900 truncate">
                                Arqueo Físico y Cierre de Turno
                            </h3>
                            <p className="text-xs text-slate-600 font-medium truncate">
                                Conteo desglosado de monedas y billetes en gaveta (Soles)
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => { if (!guardando) onClose(); }}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer shrink-0"
                        aria-label="Cerrar modal de arqueo"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Contenido con Scroll Desacoplado */}
                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
                    {/* Resumen Comparativo Superior */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200/90 shrink-0">
                        <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 block">
                                Saldo Teórico Sistema
                            </span>
                            <span className="font-mono tabular-nums text-lg sm:text-xl font-black text-slate-900 block truncate">
                                S/ {efectivoTeorico.toFixed(2)}
                            </span>
                            <span className="text-[10px] text-slate-500 font-medium block mt-0.5">
                                Base + Cobros - Gastos
                            </span>
                        </div>

                        <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 block">
                                Total Contado Físico
                            </span>
                            <span className="font-mono tabular-nums text-lg sm:text-xl font-black text-slate-900 block truncate">
                                S/ {totalFisicoContado.toFixed(2)}
                            </span>
                            <span className="text-[10px] text-slate-500 font-medium block mt-0.5">
                                Suma de la calculadora
                            </span>
                        </div>

                        <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 block">
                                Descuadre (Diferencia)
                            </span>
                            <span
                                className={`font-mono tabular-nums text-lg sm:text-xl font-black block truncate ${
                                    Math.abs(diferencia) < 0.01
                                        ? 'text-emerald-800'
                                        : diferencia < 0
                                        ? 'text-rose-800'
                                        : 'text-amber-800'
                                }`}
                            >
                                {diferencia >= 0 ? '+S/' : '-S/'} {Math.abs(diferencia).toFixed(2)}
                            </span>
                            <span className="text-[10px] font-bold block mt-0.5">
                                {Math.abs(diferencia) < 0.01 ? (
                                    <span className="text-emerald-800 flex items-center gap-1">
                                        <CheckCircle2 className="w-3.5 h-3.5" /> Caja Cuadrada
                                    </span>
                                ) : diferencia < 0 ? (
                                    <span className="text-rose-800 flex items-center gap-1">
                                        <AlertTriangle className="w-3.5 h-3.5" /> Faltante
                                    </span>
                                ) : (
                                    <span className="text-amber-800">Sobrante</span>
                                )}
                            </span>
                        </div>
                    </div>

                    {/* Matriz de Conteo: Billetes a la izquierda, Monedas a la derecha */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {/* Columna Billetes */}
                        <div className="space-y-2.5 bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-2xs">
                            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                    <Banknote className="w-4 h-4 text-emerald-700" />
                                    <span>Billetes</span>
                                </span>
                                <span className="text-xs font-black text-slate-900 font-mono tabular-nums">
                                    S/ {totalBilletes.toFixed(2)}
                                </span>
                            </div>

                            <div className="space-y-1.5">
                                {DENOMINACIONES_BILLETES.map((d) => (
                                    <div key={d.valor} className="flex items-center justify-between gap-2 text-xs">
                                        <span className="font-mono tabular-nums font-bold text-slate-800 w-16">
                                            {d.label}
                                        </span>
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-slate-500 font-bold">×</span>
                                            <input
                                                type="number"
                                                min="0"
                                                placeholder="0"
                                                value={cantidades[d.valor] || ''}
                                                onChange={(e) => handleCantidadChange(d.valor, e.target.value)}
                                                className="min-h-[40px] w-16 px-2 py-1.5 text-center rounded-lg border border-slate-300 font-mono tabular-nums font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
                                            />
                                        </div>
                                        <span className="font-mono tabular-nums font-bold text-slate-700 text-right w-20">
                                            = S/ {((cantidades[d.valor] || 0) * d.valor).toFixed(2)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Columna Monedas */}
                        <div className="space-y-2.5 bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-2xs">
                            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                    <Coins className="w-4 h-4 text-amber-700" />
                                    <span>Monedas</span>
                                </span>
                                <span className="text-xs font-black text-slate-900 font-mono tabular-nums">
                                    S/ {totalMonedas.toFixed(2)}
                                </span>
                            </div>

                            <div className="space-y-1.5">
                                {DENOMINACIONES_MONEDAS.map((d) => (
                                    <div key={d.valor} className="flex items-center justify-between gap-2 text-xs">
                                        <span className="font-mono tabular-nums font-bold text-slate-800 w-16">
                                            {d.label}
                                        </span>
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-slate-500 font-bold">×</span>
                                            <input
                                                type="number"
                                                min="0"
                                                placeholder="0"
                                                value={cantidades[d.valor] || ''}
                                                onChange={(e) => handleCantidadChange(d.valor, e.target.value)}
                                                className="min-h-[40px] w-16 px-2 py-1.5 text-center rounded-lg border border-slate-300 font-mono tabular-nums font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 transition"
                                            />
                                        </div>
                                        <span className="font-mono tabular-nums font-bold text-slate-700 text-right w-20">
                                            = S/ {((cantidades[d.valor] || 0) * d.valor).toFixed(2)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Justificación obligatoria en caso de descuadre */}
                    {hayDescuadre && (
                        <div
                            className={`space-y-1.5 p-3.5 rounded-xl border text-xs ${
                                diferencia < 0
                                    ? 'bg-rose-50 border-rose-300 text-rose-950'
                                    : 'bg-amber-50 border-amber-300 text-amber-950'
                            }`}
                        >
                            <label className="block font-bold">
                                {diferencia < 0
                                    ? 'Justificación Obligatoria de Faltante en Caja (mín. 5 caracteres):'
                                    : 'Justificación Obligatoria de Sobrante en Caja (mín. 5 caracteres):'}
                            </label>
                            <textarea
                                rows={2}
                                maxLength={255}
                                placeholder="Escribe el motivo del descuadre para la auditoría de planta..."
                                value={observaciones}
                                onChange={(e) => setObservaciones(e.target.value)}
                                className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                                required
                            />
                            {!observacionValida && (
                                <p className="text-[11px] font-semibold">
                                    Al cerrar con descuadre el turno quedará registrado como Descuadrada con esta observación auditable.
                                </p>
                            )}
                        </div>
                    )}

                    {/* Botones de Acción (Fijos al final) */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={() => { if (!guardando) onClose(); }}
                            className="min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-[0.98] transition cursor-pointer"
                        >
                            Volver a Operaciones
                        </button>

                        <button
                            type="submit"
                            disabled={guardando || (hayDescuadre && !observacionValida)}
                            className="min-h-[44px] px-5 sm:px-6 py-2.5 rounded-xl font-bold text-xs text-white bg-slate-900 hover:bg-slate-800 active:scale-[0.98] transition flex items-center gap-2 cursor-pointer shadow-xs shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span>
                                {guardando
                                    ? 'Cerrando turno...'
                                    : hayDescuadre
                                        ? 'Confirmar Cierre con Descuadre'
                                        : 'Confirmar Arqueo y Cerrar Turno'}
                            </span>
                        </button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
}
