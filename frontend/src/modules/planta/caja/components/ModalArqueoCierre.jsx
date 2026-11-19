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
    onConfirmarCierre
}) {
    // Conteo por denominación: { 200: 0, 100: 5, ... }
    const [cantidades, setCantidades] = useState({});
    const [observaciones, setObservaciones] = useState('');

    // Manejo de tecla Escape
    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    const handleCantidadChange = (valor, strQty) => {
        const qty = parseInt(strQty, 10) || 0;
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

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        onConfirmarCierre({
            totalContado: totalFisicoContado,
            diferencia,
            denominaciones: cantidades,
            observaciones
        });
    };

    return createPortal(
        <div
            onClick={onClose}
            className="fixed inset-0 z-[99999] bg-slate-900/60 backdrop-blur-xs flex flex-col justify-end sm:justify-center sm:items-center p-0 sm:p-4 overflow-hidden sm:overflow-y-auto animate-in fade-in duration-150"
            role="dialog"
            aria-modal="true"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-t-lg sm:rounded-lg max-w-2xl w-full p-4 sm:p-6 border border-slate-200 max-h-[92vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom sm:zoom-in-95 duration-150"
            >
                {/* Drag Handle en Móvil */}
                <div className="w-12 h-1 bg-slate-300 rounded-full mx-auto sm:hidden shrink-0 mb-3" />

                {/* Header Fijo */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 border border-slate-200">
                            <Calculator className="w-5 h-5 text-slate-700" />
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-base font-bold text-slate-900 truncate">
                                Arqueo físico de caja
                            </h3>
                            <p className="text-xs text-slate-600 font-normal truncate">
                                Conteo desglosado de efectivo en gaveta al cierre del turno
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer shrink-0"
                        aria-label="Cerrar modal de arqueo"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Contenido con Scroll Desacoplado */}
                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
                    {/* Resumen Comparativo Superior */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200 shrink-0">
                        <div>
                            <span className="text-xs font-semibold text-slate-600 block">
                                Saldo teórico
                            </span>
                            <span className="tabular-nums text-lg font-bold text-slate-900 block mt-0.5">
                                S/ {efectivoTeorico.toFixed(2)}
                            </span>
                            <span className="text-xs text-slate-500 block mt-0.5">
                                Base + cobros - gastos
                            </span>
                        </div>

                        <div>
                            <span className="text-xs font-semibold text-slate-600 block">
                                Total contado
                            </span>
                            <span className="tabular-nums text-lg font-bold text-slate-900 block mt-0.5">
                                S/ {totalFisicoContado.toFixed(2)}
                            </span>
                            <span className="text-xs text-slate-500 block mt-0.5">
                                Suma en calculadora
                            </span>
                        </div>

                        <div>
                            <span className="text-xs font-semibold text-slate-600 block">
                                Diferencia
                            </span>
                            <span
                                className={`tabular-nums text-lg font-bold block mt-0.5 ${
                                    Math.abs(diferencia) < 0.01
                                        ? 'text-emerald-700'
                                        : diferencia < 0
                                        ? 'text-rose-700'
                                        : 'text-amber-700'
                                }`}
                            >
                                {diferencia >= 0 ? '+S/ ' : '-S/ '}{Math.abs(diferencia).toFixed(2)}
                            </span>
                            <span className="text-xs font-medium block mt-0.5">
                                {Math.abs(diferencia) < 0.01 ? (
                                    <span className="text-emerald-700 flex items-center gap-1">
                                        <CheckCircle2 className="w-3.5 h-3.5" /> Caja cuadrada
                                    </span>
                                ) : diferencia < 0 ? (
                                    <span className="text-rose-700 flex items-center gap-1">
                                        <AlertTriangle className="w-3.5 h-3.5" /> Faltante de dinero
                                    </span>
                                ) : (
                                    <span className="text-amber-700">Sobrante registrado</span>
                                )}
                            </span>
                        </div>
                    </div>

                    {/* Matriz de Conteo: Billetes a la izquierda, Monedas a la derecha */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {/* Columna Billetes */}
                        <div className="space-y-2 bg-white p-3 rounded-lg border border-slate-200">
                            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                                    <Banknote className="w-4 h-4 text-slate-600" />
                                    <span>Billetes</span>
                                </span>
                                <span className="text-xs font-bold text-slate-900 tabular-nums">
                                    S/ {totalBilletes.toFixed(2)}
                                </span>
                            </div>

                            <div className="space-y-1.5">
                                {DENOMINACIONES_BILLETES.map((d) => (
                                    <div key={d.valor} className="flex items-center justify-between gap-2 text-xs">
                                        <span className="tabular-nums font-semibold text-slate-700 w-16">
                                            {d.label}
                                        </span>
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-slate-400 font-bold">×</span>
                                            <input
                                                type="number"
                                                min="0"
                                                placeholder="0"
                                                value={cantidades[d.valor] || ''}
                                                onChange={(e) => handleCantidadChange(d.valor, e.target.value)}
                                                className="min-h-[38px] w-16 px-2 py-1 text-center rounded-lg border border-slate-300 tabular-nums font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-sky-600 focus:border-sky-600 transition"
                                            />
                                        </div>
                                        <span className="tabular-nums font-semibold text-slate-800 text-right w-20">
                                            = S/ {((cantidades[d.valor] || 0) * d.valor).toFixed(2)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Columna Monedas */}
                        <div className="space-y-2 bg-white p-3 rounded-lg border border-slate-200">
                            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                                    <Coins className="w-4 h-4 text-slate-600" />
                                    <span>Monedas</span>
                                </span>
                                <span className="text-xs font-bold text-slate-900 tabular-nums">
                                    S/ {totalMonedas.toFixed(2)}
                                </span>
                            </div>

                            <div className="space-y-1.5">
                                {DENOMINACIONES_MONEDAS.map((d) => (
                                    <div key={d.valor} className="flex items-center justify-between gap-2 text-xs">
                                        <span className="tabular-nums font-semibold text-slate-700 w-16">
                                            {d.label}
                                        </span>
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-slate-400 font-bold">×</span>
                                            <input
                                                type="number"
                                                min="0"
                                                placeholder="0"
                                                value={cantidades[d.valor] || ''}
                                                onChange={(e) => handleCantidadChange(d.valor, e.target.value)}
                                                className="min-h-[38px] w-16 px-2 py-1 text-center rounded-lg border border-slate-300 tabular-nums font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-sky-600 focus:border-sky-600 transition"
                                            />
                                        </div>
                                        <span className="tabular-nums font-semibold text-slate-800 text-right w-20">
                                            = S/ {((cantidades[d.valor] || 0) * d.valor).toFixed(2)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Justificación obligatoria en caso de descuadre */}
                    {Math.abs(diferencia) >= 0.01 && (
                        <div
                            className={`space-y-1.5 p-3 rounded-lg border text-xs ${
                                diferencia < 0
                                    ? 'bg-rose-50 border-rose-200 text-rose-950'
                                    : 'bg-amber-50 border-amber-200 text-amber-950'
                            }`}
                        >
                            <label className="block font-semibold">
                                {diferencia < 0
                                    ? 'Justificación obligatoria de faltante:'
                                    : 'Aclaración de sobrante:'}
                            </label>
                            <textarea
                                rows={2}
                                placeholder="Indica el motivo del descuadre para la administración..."
                                value={observaciones}
                                onChange={(e) => setObservaciones(e.target.value)}
                                className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs focus:outline-none focus:ring-1 focus:ring-sky-600 focus:border-sky-600"
                                required={diferencia < 0}
                            />
                        </div>
                    )}

                    {/* Resumen de acción destructiva/irreversible */}
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600">
                        <span className="font-semibold text-slate-800 block">Acción de cierre:</span>
                        Se sellará el turno con un total físico contado de <span className="font-bold text-slate-900 tabular-nums">S/ {totalFisicoContado.toFixed(2)}</span>. La sesión quedará bloqueada hasta la apertura del próximo turno.
                    </div>

                    {/* Botones de Acción (Fijos al final) */}
                    <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
                        <button
                            type="button"
                            onClick={onClose}
                            className="min-h-[44px] px-4 py-2.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit"
                            className="min-h-[44px] px-5 py-2.5 rounded-lg text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 transition flex items-center gap-2 cursor-pointer shrink-0"
                        >
                            <Lock className="w-4 h-4 text-slate-300 shrink-0" />
                            <span>Confirmar arqueo y cerrar turno</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
}
