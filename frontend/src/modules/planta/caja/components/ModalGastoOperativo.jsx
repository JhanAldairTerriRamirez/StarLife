import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Receipt, X, Check, DollarSign } from 'lucide-react';
import { CATEGORIAS_GASTOS } from '../../../../utils/mockPedidos';

export default function ModalGastoOperativo({
    isOpen,
    onClose,
    onGuardarGasto,
    guardando = false
}) {
    const [categoriaId, setCategoriaId] = useState('gasolina');
    const [monto, setMonto] = useState('');
    const [descripcion, setDescripcion] = useState('');
    const [comprobante, setComprobante] = useState('');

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
        const montoNum = parseFloat(monto);
        const descLimpia = descripcion.trim();
        const compLimpio = comprobante.trim();
        if (isNaN(montoNum) || montoNum <= 0 || descLimpia.length < 3) return;

        const ok = await onGuardarGasto({
            categoriaId,
            monto: montoNum.toFixed(2),
            descripcion: descLimpia.slice(0, 160),
            comprobante: compLimpio ? compLimpio.slice(0, 35) : 'Vale Interno'
        });

        if (!ok) return;
        // Reset
        setMonto('');
        setDescripcion('');
        setComprobante('');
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
                        <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-800 border border-amber-200/80 flex items-center justify-center shrink-0">
                            <Receipt className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-base font-black text-slate-900 truncate">
                                Registrar Egreso (Caja Chica)
                            </h3>
                            <p className="text-xs text-slate-600 font-medium truncate">
                                Salida física de dinero de la gaveta de planta
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer shrink-0"
                        aria-label="Cerrar modal de gasto"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Categoría */}
                    <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800">
                            Categoría del Gasto:
                        </label>
                        <select
                            value={categoriaId}
                            onChange={(e) => setCategoriaId(e.target.value)}
                            className="min-h-[44px] w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 transition"
                        >
                            {CATEGORIAS_GASTOS.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                    {cat.icono} {cat.nombre}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Monto */}
                    <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800">
                            Monto a Retirar (Soles):
                        </label>
                        <div className="relative">
                            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-sm text-slate-600">
                                S/
                            </span>
                            <input
                                type="number"
                                step="0.10"
                                min="0.10"
                                placeholder="0.00"
                                value={monto}
                                onChange={(e) => setMonto(e.target.value)}
                                className="min-h-[48px] w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 font-mono tabular-nums text-lg font-black text-amber-900 placeholder:text-slate-500 placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 transition"
                                autoFocus
                                required
                            />
                        </div>
                    </div>

                    {/* Descripción / Concepto */}
                    <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800">
                            Concepto / Motivo:
                        </label>
                        <input
                            type="text"
                            placeholder="Ej. Combustible 5 galones para camioneta H2B-814"
                            value={descripcion}
                            onChange={(e) => setDescripcion(e.target.value)}
                            className="min-h-[44px] w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 transition"
                            required
                        />
                    </div>

                    {/* N° Comprobante */}
                    <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800">
                            N° de Boleta, Factura o Vale:
                        </label>
                        <input
                            type="text"
                            placeholder="Ej. B001-4921 o Vale firmado por chofer"
                            value={comprobante}
                            onChange={(e) => setComprobante(e.target.value)}
                            className="min-h-[44px] w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-mono tabular-nums text-slate-900 placeholder:text-slate-500 placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 transition"
                        />
                    </div>

                    {/* Botones de Acción */}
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
                            className="min-h-[44px] px-5 py-2.5 rounded-xl font-bold text-xs text-white bg-amber-700 hover:bg-amber-800 active:scale-[0.98] transition flex items-center gap-2 cursor-pointer shadow-xs"
                        >
                            <Check className="w-4 h-4 stroke-[3]" />
                            <span>Registrar y Descontar</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
}
