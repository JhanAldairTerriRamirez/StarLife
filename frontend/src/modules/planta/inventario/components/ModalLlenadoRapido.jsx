import React, { useState, useEffect, useRef } from 'react';
import { Droplets } from 'lucide-react';
import ModalDialog from '../../../../components/ui/ModalDialog';
import Button from '../../../../components/ui/Button';

export default function ModalLlenadoRapido({
    isOpen,
    onClose,
    stockVaciosDisponibles = 0,
    onConfirmarLlenado,
    modoBackend = false,
    operadorNombre = '',
    guardando = false,
}) {
    const [cantidad, setCantidad] = useState('50');
    const [responsable, setResponsable] = useState('Operador de Planta');
    const [error, setError] = useState(null);
    const enviandoRef = useRef(false);
    const requestIdRef = useRef(null);

    useEffect(() => {
        if (!isOpen) {
            enviandoRef.current = false;
            requestIdRef.current = null;
            setError(null);
            return;
        }
        requestIdRef.current = typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `llenado-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        setError(null);
        if (modoBackend) {
            setCantidad(
                stockVaciosDisponibles > 0 ? String(Math.min(50, stockVaciosDisponibles)) : '1'
            );
        }
    }, [isOpen, modoBackend, stockVaciosDisponibles]);

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (guardando || enviandoRef.current) return;

        const cant = parseInt(cantidad, 10);
        if (isNaN(cant) || cant <= 0) {
            setError('Ingresa una cantidad válida mayor a 0.');
            return;
        }
        if (cant > stockVaciosDisponibles) {
            setError(`No puedes llenar ${cant} bidones: solo hay ${stockVaciosDisponibles} vacíos disponibles.`);
            return;
        }

        setError(null);
        enviandoRef.current = true;
        try {
            await onConfirmarLlenado({
                cantidad: cant,
                responsable: modoBackend ? operadorNombre : responsable,
                requestId: requestIdRef.current,
            });
            onClose();
        } catch (err) {
            setError(err?.message || 'No se pudo registrar el llenado rápido.');
        } finally {
            enviandoRef.current = false;
        }
    };

    const handleSafeClose = () => {
        if (!guardando) onClose();
    };

    const cantPreview = parseInt(cantidad, 10);
    const mostrarResumenRestante =
        Number.isInteger(cantPreview) && cantPreview > 0 && cantPreview <= stockVaciosDisponibles;
    const vaciosRestantes = mostrarResumenRestante ? stockVaciosDisponibles - cantPreview : stockVaciosDisponibles;

    return (
        <ModalDialog
            isOpen={isOpen}
            onClose={handleSafeClose}
            title="Registrar llenado de bidones"
            maxWidth="max-w-md"
            footer={
                <>
                    <Button variant="secondary" onClick={handleSafeClose} disabled={guardando}>
                        Cancelar
                    </Button>
                    <Button variant="primary" type="submit" form="form-llenado-rapido" icon={Droplets} disabled={guardando || stockVaciosDisponibles <= 0}>
                        {guardando ? 'Registrando...' : 'Registrar llenado'}
                    </Button>
                </>
            }
        >
            <form id="form-llenado-rapido" onSubmit={handleSubmit} className="space-y-4">
                <p className="text-[13px] leading-[19px] text-slate-600">
                    Convierte bidones vacíos disponibles en stock lleno listo para despacho.
                </p>

                <div className="space-y-2">
                    <label htmlFor="cantidad-llenado" className="text-[13px] font-semibold text-slate-700 block">
                        Cantidad de bidones a llenar
                    </label>
                    <input
                        id="cantidad-llenado"
                        type="number"
                        min="1"
                        max={Math.max(1, stockVaciosDisponibles)}
                        placeholder="Ej. 25"
                        value={cantidad}
                        disabled={guardando}
                        onChange={(e) => {
                            setCantidad(e.target.value);
                            setError(null);
                        }}
                        className="w-full h-10 px-3 rounded-[10px] border border-slate-200 font-sans font-semibold text-[15px] tabular-nums text-slate-900 hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1]/20 focus:outline-none disabled:bg-slate-50 transition-all"
                        required
                        autoFocus
                    />
                    <div className="flex flex-wrap justify-between items-center gap-2 text-[12px] text-slate-500 pt-0.5">
                        <span>
                            Vacíos disponibles:{' '}
                            <strong className="tabular-nums font-semibold text-slate-900">
                                {stockVaciosDisponibles} {stockVaciosDisponibles === 1 ? 'bidón' : 'bidones'}
                            </strong>
                        </span>
                        <div className="flex items-center gap-1.5">
                            {['25', '50', '100'].map((btnVal) => {
                                const disabledPreset = guardando || Number(btnVal) > stockVaciosDisponibles;
                                const activePreset = String(cantidad).trim() === btnVal;
                                return (
                                    <button
                                        key={btnVal}
                                        type="button"
                                        disabled={disabledPreset}
                                        onClick={() => {
                                            setCantidad(btnVal);
                                            setError(null);
                                        }}
                                        className={`px-2.5 py-1 rounded-[7px] border text-[12px] font-semibold tabular-nums transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                            activePreset
                                                ? 'bg-[#f0f7ff] border-[#93c5fd] text-[#0369a1]'
                                                : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                                        }`}
                                    >
                                        {btnVal}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                    {error && (
                        <p role="alert" className="text-[12px] text-rose-600 font-medium pt-0.5">{error}</p>
                    )}
                </div>

                {!modoBackend ? (
                    <div className="space-y-1.5">
                        <label htmlFor="operador-responsable" className="text-[13px] font-semibold text-slate-700 block">
                            Responsable del registro
                        </label>
                        <input
                            id="operador-responsable"
                            type="text"
                            value={responsable}
                            onChange={(e) => setResponsable(e.target.value)}
                            className="w-full h-10 px-3 rounded-[10px] border border-slate-200 text-[13px] text-slate-900 hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1]/20 focus:outline-none transition-all"
                            required
                        />
                    </div>
                ) : (
                    mostrarResumenRestante && (
                        <p className="text-[12px] leading-[18px] text-slate-500 pt-1 border-t border-slate-100">
                            Al confirmar quedarán{' '}
                            <strong className="font-semibold text-slate-800 tabular-nums">
                                {vaciosRestantes} {vaciosRestantes === 1 ? 'bidón vacío' : 'bidones vacíos'}
                            </strong>{' '}
                            en planta.
                        </p>
                    )
                )}
            </form>
        </ModalDialog>
    );
}
