import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Unlock, DollarSign, User, X, Check } from 'lucide-react';

export default function ModalAperturaTurno({
    isOpen,
    onClose,
    onConfirmarApertura,
    cajeroActual,
    guardando = false
}) {
    const [montoApertura, setMontoApertura] = useState('150.00');
    const [turnoElegido,setTurnoElegido] = useState('Mañana');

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

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        const montoNum = parseFloat(montoApertura);
        if (isNaN(montoNum) || montoNum < 0) return;
        await onConfirmarApertura(montoNum, turnoElegido);
    };

    return createPortal(
        <div
            onClick={onClose}
            className="fixed inset-0 z-[99999] bg-slate-900/60 backdrop-blur-xs flex flex-col justify-end sm:justify-center sm:items-center p-0 sm:p-4 animate-in fade-in duration-150"
            role="dialog"
            aria-modal="true"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-t-2xl sm:rounded-xl max-w-md w-full p-5 sm:p-6 shadow-2xl border-t sm:border border-slate-200 max-h-[90vh] overflow-y-auto animate-in slide-in-from-bottom sm:zoom-in-95 duration-150 space-y-4 sm:space-y-5"
            >
                {/* Drag Handle en Móvil */}
                <div className="w-12 h-1.5 bg-slate-300 rounded-full mx-auto sm:hidden shrink-0" />

                {/* Header */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200/80 flex items-center justify-center shrink-0">
                            <Unlock className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-base font-black text-slate-900 truncate">
                                Apertura de Turno de Caja
                            </h3>
                            <p className="text-xs text-slate-600 font-medium truncate">
                                Iniciar jornada de cobranzas en planta
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer shrink-0"
                        aria-label="Cerrar modal de apertura"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <label className="block text-xs font-bold text-slate-800">Turno
                        <select value={turnoElegido} onChange={e=>setTurnoElegido(e.target.value)} className="block w-full rounded-lg p-3 mt-2 border border-slate-300">
                            <option value="Mañana">Mañana</option><option value="Tarde">Tarde</option>
                        </select>
                    </label>
                    {/* Cajero */}
                    <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800">
                            Cajero Responsable:
                        </label>
                        <div className="relative">
                            <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="text"
                                value={cajeroActual || 'Usuario autenticado'}
                                readOnly
                                className="min-h-[44px] w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
                                required
                            />
                        </div>
                    </div>

                    {/* Monto Inicial */}
                    <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800">
                            Fondo Inicial de Caja (Sencillo en Gaveta):
                        </label>
                        <div className="relative">
                            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-sm text-slate-600">
                                S/
                            </span>
                            <input
                                type="number"
                                step="0.50"
                                min="0"
                                value={montoApertura}
                                onChange={(e) => setMontoApertura(e.target.value)}
                                className="min-h-[48px] w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 font-mono tabular-nums text-lg font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
                                required
                            />
                        </div>

                        {/* Presets de Fondo de Sencillo (Touch Target >= 44px) */}
                        <div className="flex gap-2 pt-1">
                            {['100.00', '150.00', '200.00'].map((val) => (
                                <button
                                    key={val}
                                    type="button"
                                    onClick={() => setMontoApertura(val)}
                                    className="min-h-[44px] flex-1 px-3 py-2 rounded-lg text-xs font-bold font-mono tabular-nums bg-slate-100 hover:bg-slate-200 active:scale-[0.98] text-slate-800 border border-slate-200/80 transition cursor-pointer"
                                >
                                    S/ {val}
                                </button>
                            ))}
                        </div>
                        <p className="text-[11px] text-slate-600 font-medium mt-1">
                            Efectivo físico inicial para realizar cambios y vueltos a minoristas y choferes.
                        </p>
                    </div>

                    {/* Botones de Acción (Thumb-Zone & Touch Targets >= 44px) */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                        <button
                            type="button"
                            onClick={onClose}
                            className="min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-[0.98] transition cursor-pointer"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={guardando}
                            className="min-h-[44px] px-5 py-2.5 rounded-xl font-bold text-xs text-white bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] transition flex items-center gap-2 cursor-pointer shadow-xs"
                        >
                            <Check className="w-4 h-4 stroke-[3]" />
                            <span>Confirmar Apertura</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
}
