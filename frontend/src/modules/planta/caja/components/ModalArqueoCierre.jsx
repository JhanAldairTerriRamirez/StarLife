import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import useFocusTrap from '../../../../hooks/useFocusTrap';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { FIGMA_ICONS } from '../../../../assets/figma';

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
    const dialogRef = useRef(null);
    useFocusTrap(dialogRef, isOpen);

    const [cantidades, setCantidades] = useState({});
    const [observaciones, setObservaciones] = useState('');
    const [errorJustificacion, setErrorJustificacion] = useState('');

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
        const qty = parseInt(strQty, 10) || 0;
        setCantidades((prev) => ({
            ...prev,
            [valor]: Math.max(0, qty)
        }));
    };

    const totalBilletes = useMemo(() => {
        return DENOMINACIONES_BILLETES.reduce((acc, d) => acc + (cantidades[d.valor] || 0) * d.valor, 0);
    }, [cantidades]);

    const totalMonedas = useMemo(() => {
        return DENOMINACIONES_MONEDAS.reduce((acc, d) => acc + (cantidades[d.valor] || 0) * d.valor, 0);
    }, [cantidades]);

    const totalFisicoContado = useMemo(() => {
        return totalBilletes + totalMonedas;
    }, [totalBilletes, totalMonedas]);

    const diferencia = useMemo(() => {
        return totalFisicoContado - efectivoTeorico;
    }, [totalFisicoContado, efectivoTeorico]);

    const hayDescuadre = Math.round(diferencia * 100) !== 0;
    const observacionValida = observaciones.trim().length >= 5;

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (guardando) return;
        if (hayDescuadre && !observacionValida) {
            setErrorJustificacion('Se requiere una justificación de al menos 5 caracteres para registrar diferencias de caja.');
            return;
        }
        setErrorJustificacion('');
        onConfirmarCierre({
            totalContado: totalFisicoContado,
            diferencia,
            denominaciones: cantidades,
            observaciones: observaciones.trim()
        });
    };

    return createPortal(
        <div
            onClick={() => !guardando && onClose()}
            className="fixed inset-0 z-[99999] bg-[rgba(15,23,42,0.6)] backdrop-blur-[2px] flex flex-col justify-end sm:justify-center sm:items-center p-0 sm:p-4 overflow-hidden sm:overflow-y-auto animate-in fade-in duration-150"
            role="dialog"
            aria-modal="true"
        >
            <div
                ref={dialogRef}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-t-[8px] sm:rounded-[8px] max-w-[672px] w-full p-[16px] sm:p-[24px] border border-[#e2e8f0] max-h-[92vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom sm:zoom-in-95 duration-150"
            >
                <div className="w-12 h-1 bg-slate-300 rounded-full mx-auto sm:hidden shrink-0 mb-3" />

                {/* Header Fijo */}
                <div className="flex items-center justify-between pb-[12px] border-b border-[#e2e8f0] shrink-0">
                    <div className="flex items-center gap-[12px] min-w-0">
                        <div className="size-[36px] rounded-[8px] bg-[#f1f5f9] flex items-center justify-center shrink-0 border border-[#e2e8f0]">
                            <img src={FIGMA_ICONS.calculatorHeading} alt="" className="size-[20px]" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-[16px] leading-[24px] tracking-[-0.4px] font-bold font-heading text-[#0f172a] truncate">
                                Arqueo físico de caja
                            </h3>
                            <p className="text-[12px] leading-[16px] text-[#475569] font-normal truncate">
                                Conteo desglosado de efectivo en gaveta al cierre del turno
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={guardando}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-[8px] text-[#64748b] hover:text-[#0f172a] hover:bg-slate-100 transition cursor-pointer shrink-0 disabled:opacity-40"
                        aria-label="Cerrar modal de arqueo"
                    >
                        <img src={FIGMA_ICONS.close20} alt="" className="size-[20px]" aria-hidden="true" />
                    </button>
                </div>

                {/* Contenido Scrolleable */}
                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto pt-[16px] space-y-[16px]">
                    {/* Resumen Comparativo Superior */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-[12px] p-[12px] bg-[#f8fafc] rounded-[8px] border border-[#e2e8f0] shrink-0">
                        <div>
                            <span className="text-[12px] leading-[16px] font-semibold text-[#475569] block">
                                Saldo teórico
                            </span>
                            <span className="tabular-nums text-[18px] leading-[28px] font-bold text-[#0f172a] block mt-[2px]">
                                S/ {Number(efectivoTeorico || 0).toFixed(2)}
                            </span>
                            <span className="text-[12px] leading-[16px] text-[#64748b] block mt-[2px]">
                                Base + cobros - gastos
                            </span>
                        </div>

                        <div>
                            <span className="text-[12px] leading-[16px] font-semibold text-[#475569] block">
                                Total contado
                            </span>
                            <span className="tabular-nums text-[18px] leading-[28px] font-bold text-[#0f172a] block mt-[2px]">
                                S/ {totalFisicoContado.toFixed(2)}
                            </span>
                            <span className="text-[12px] leading-[16px] text-[#64748b] block mt-[2px]">
                                Suma en calculadora
                            </span>
                        </div>

                        <div>
                            <span className="text-[12px] leading-[16px] font-semibold text-[#475569] block">
                                Diferencia
                            </span>
                            <span
                                className={`tabular-nums text-[18px] leading-[28px] font-bold block mt-[2px] ${
                                    !hayDescuadre
                                        ? 'text-[#047857]'
                                        : diferencia < 0
                                        ? 'text-rose-700'
                                        : 'text-[#b45309]'
                                }`}
                            >
                                {diferencia >= 0 ? '+S/ ' : '-S/ '}
                                {Math.abs(diferencia).toFixed(2)}
                            </span>
                            <span className="text-[12px] leading-[16px] font-medium block mt-[2px]">
                                {!hayDescuadre ? (
                                    <span className="text-[#047857] flex items-center gap-1">
                                        <CheckCircle2 className="w-3.5 h-3.5" /> Caja cuadrada
                                    </span>
                                ) : diferencia < 0 ? (
                                    <span className="text-rose-700 flex items-center gap-1">
                                        <AlertTriangle className="w-3.5 h-3.5" /> Faltante de dinero
                                    </span>
                                ) : (
                                    <span className="text-[#b45309]">Sobrante registrado</span>
                                )}
                            </span>
                        </div>
                    </div>

                    {/* Matriz de Conteo BCRP */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-[12px]">
                        {/* Billetes */}
                        <div className="space-y-[8px] bg-white p-[12px] rounded-[8px] border border-[#e2e8f0]">
                            <div className="flex items-center justify-between pb-[8px] border-b border-[#f1f5f9]">
                                <span className="text-[12px] leading-[16px] font-bold text-[#0f172a] flex items-center gap-[6px]">
                                    <img src={FIGMA_ICONS.billSlate} alt="" className="size-[16px]" aria-hidden="true" />
                                    <span>Billetes</span>
                                </span>
                                <span className="text-[12px] leading-[16px] font-bold text-[#0f172a] tabular-nums">
                                    S/ {totalBilletes.toFixed(2)}
                                </span>
                            </div>

                            <div className="space-y-[6px]">
                                {DENOMINACIONES_BILLETES.map((d) => (
                                    <div key={d.valor} className="flex items-center justify-between gap-2 text-[12px] leading-[16px]">
                                        <span className="tabular-nums font-semibold text-[#334155] w-[64px]">
                                            {d.label}
                                        </span>
                                        <div className="flex items-center gap-[6px]">
                                            <span className="text-[#94a3b8] font-bold">×</span>
                                            <input
                                                type="number"
                                                min="0"
                                                placeholder="0"
                                                value={cantidades[d.valor] || ''}
                                                onChange={(e) => handleCantidadChange(d.valor, e.target.value)}
                                                disabled={guardando}
                                                className="min-h-[38px] h-[38px] w-[64px] px-[8px] py-[4px] text-center rounded-[8px] border border-[#e2e8f0] tabular-nums font-semibold text-[#0f172a] placeholder:text-[#9ca3af] focus:outline-none focus:ring-1 focus:ring-[#0369a1] focus:border-[#0369a1] transition"
                                            />
                                        </div>
                                        <span className="tabular-nums font-semibold text-[#1e293b] text-right w-[80px]">
                                            = S/ {((cantidades[d.valor] || 0) * d.valor).toFixed(2)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Monedas */}
                        <div className="space-y-[8px] bg-white p-[12px] rounded-[8px] border border-[#e2e8f0]">
                            <div className="flex items-center justify-between pb-[8px] border-b border-[#f1f5f9]">
                                <span className="text-[12px] leading-[16px] font-bold text-[#0f172a] flex items-center gap-[6px]">
                                    <img src={FIGMA_ICONS.coinsSlate} alt="" className="size-[16px]" aria-hidden="true" />
                                    <span>Monedas</span>
                                </span>
                                <span className="text-[12px] leading-[16px] font-bold text-[#0f172a] tabular-nums">
                                    S/ {totalMonedas.toFixed(2)}
                                </span>
                            </div>

                            <div className="space-y-[6px]">
                                {DENOMINACIONES_MONEDAS.map((d) => (
                                    <div key={d.valor} className="flex items-center justify-between gap-2 text-[12px] leading-[16px]">
                                        <span className="tabular-nums font-semibold text-[#334155] w-[64px]">
                                            {d.label}
                                        </span>
                                        <div className="flex items-center gap-[6px]">
                                            <span className="text-[#94a3b8] font-bold">×</span>
                                            <input
                                                type="number"
                                                min="0"
                                                placeholder="0"
                                                value={cantidades[d.valor] || ''}
                                                onChange={(e) => handleCantidadChange(d.valor, e.target.value)}
                                                disabled={guardando}
                                                className="min-h-[38px] h-[38px] w-[64px] px-[8px] py-[4px] text-center rounded-[8px] border border-[#e2e8f0] tabular-nums font-semibold text-[#0f172a] placeholder:text-[#9ca3af] focus:outline-none focus:ring-1 focus:ring-[#0369a1] focus:border-[#0369a1] transition"
                                            />
                                        </div>
                                        <span className="tabular-nums font-semibold text-[#1e293b] text-right w-[80px]">
                                            = S/ {((cantidades[d.valor] || 0) * d.valor).toFixed(2)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Justificación obligatoria en descuadre */}
                    {hayDescuadre && (
                        <div
                            className={`space-y-[6px] p-[12px] rounded-[8px] border text-[12px] leading-[16px] ${
                                diferencia < 0
                                    ? 'bg-rose-50 border-rose-200 text-rose-950'
                                    : 'bg-[#fffbeb] border-[#fde68a] text-[#451a03]'
                            }`}
                        >
                            <label className="block font-semibold">
                                {diferencia < 0
                                    ? 'Justificación obligatoria de faltante (mín. 5 caracteres):'
                                    : 'Justificación obligatoria de sobrante (mín. 5 caracteres):'}
                            </label>
                            <textarea
                                rows={2}
                                minLength={5}
                                maxLength={255}
                                placeholder="Indica el motivo del descuadre para la administración..."
                                value={observaciones}
                                onChange={(e) => {
                                    setObservaciones(e.target.value);
                                    if (e.target.value.trim().length >= 5) {
                                        setErrorJustificacion('');
                                    }
                                }}
                                disabled={guardando}
                                className="w-full h-[54px] p-[10px] rounded-[8px] border border-[#e2e8f0] bg-white text-[#0f172a] placeholder:text-[#9ca3af] text-[12px] leading-[16px] focus:outline-none focus:ring-1 focus:ring-[#0369a1] focus:border-[#0369a1] resize-none"
                                required
                            />
                            {errorJustificacion && (
                                <p className="text-rose-600 font-semibold text-xs">
                                    {errorJustificacion}
                                </p>
                            )}
                        </div>
                    )}

                    {/* Acción de cierre */}
                    <div className="p-[10px] bg-[#f8fafc] border border-[#e2e8f0] rounded-[8px] text-[12px] leading-[16px] text-[#475569]">
                        <span className="font-semibold text-[#1e293b] block">Acción de cierre:</span>
                        Se sellará el turno con un total físico contado de{' '}
                        <span className="font-bold text-[#0f172a] tabular-nums">S/ {totalFisicoContado.toFixed(2)}</span>.
                        La sesión quedará bloqueada hasta la apertura del próximo turno.
                    </div>

                    {/* Botones finales */}
                    <div className="pt-[12px] border-t border-[#e2e8f0] flex items-center justify-between gap-[12px] shrink-0">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={guardando}
                            className="min-h-[44px] px-[16px] py-[10px] rounded-[8px] text-[12px] leading-[16px] font-semibold text-[#334155] bg-[#f1f5f9] hover:bg-slate-200 transition cursor-pointer disabled:opacity-40"
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit"
                            disabled={guardando || (hayDescuadre && !observacionValida)}
                            className="min-h-[44px] px-[20px] py-[10px] rounded-[8px] text-[12px] leading-[16px] font-semibold text-white bg-[#0f172a] hover:bg-slate-800 transition flex items-center gap-[8px] cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <img src={FIGMA_ICONS.lockLight} alt="" className="size-[16px] shrink-0" aria-hidden="true" />
                            <span>
                                {guardando
                                    ? 'Cerrando turno...'
                                    : hayDescuadre
                                    ? 'Confirmar cierre con descuadre'
                                    : 'Confirmar arqueo y cerrar turno'}
                            </span>
                        </button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
}
