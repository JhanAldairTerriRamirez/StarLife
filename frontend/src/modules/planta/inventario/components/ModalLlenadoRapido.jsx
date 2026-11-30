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
    const [responsable, setResponsable] = useState('Juan Paredes (Operador de Envasado)');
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

    return (
        <ModalDialog
            isOpen={isOpen}
            onClose={handleSafeClose}
            title="Llenado Rápido de Bidones 20L"
            maxWidth="max-w-md"
            footer={
                <>
                    <Button variant="secondary" onClick={handleSafeClose} disabled={guardando}>
                        Cancelar
                    </Button>
                    <Button variant="primary" type="submit" form="form-llenado-rapido" icon={Droplets} disabled={guardando || stockVaciosDisponibles <= 0}>
                        {guardando ? 'Registrando...' : 'Registrar lote envasado'}
                    </Button>
                </>
            }
        >
            <form id="form-llenado-rapido" onSubmit={handleSubmit} className="space-y-4 text-xs">
                {/* Explicación de Transferencia Atómica */}
                <div className="p-3 bg-sky-50 border border-sky-200 rounded-lg text-sky-900 space-y-1">
                    <span className="font-bold block">
                        Transferencia Inmediata de Stock
                    </span>
                    <p className="text-slate-600">
                        Los bidones se descuentan de <strong>Vacíos en Planta</strong> y se acreditan a <strong>Llenos en Planta</strong> listos para despacho.
                    </p>
                </div>

                <div className="space-y-1">
                    <label htmlFor="cantidad-llenado" className="font-semibold text-slate-700 block">
                        Cantidad de bidones envasados
                    </label>
                    <input
                        id="cantidad-llenado"
                        type="number"
                        min="1"
                        max={Math.max(1, stockVaciosDisponibles)}
                        value={cantidad}
                        disabled={guardando}
                        onChange={(e) => {
                            setCantidad(e.target.value);
                            setError(null);
                        }}
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 font-sans font-semibold text-sm tabular-nums text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none disabled:bg-slate-50"
                        required
                        autoFocus
                    />
                    <div className="flex justify-between items-center text-xs text-slate-500 pt-0.5">
                        <span>Vacíos disponibles: <strong className="tabular-nums font-semibold text-slate-800">{stockVaciosDisponibles} bidones</strong></span>
                        <div className="flex gap-1">
                            {['25', '50', '100'].map((btnVal) => (
                                <button
                                    key={btnVal}
                                    type="button"
                                    disabled={guardando}
                                    onClick={() => {
                                        setCantidad(btnVal);
                                        setError(null);
                                    }}
                                    className="px-2 py-0.5 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold tabular-nums text-slate-700 cursor-pointer disabled:opacity-50"
                                >
                                    +{btnVal}
                                </button>
                            ))}
                        </div>
                    </div>
                    {error && (
                        <p role="alert" className="text-xs text-rose-600 font-medium mt-1">{error}</p>
                    )}
                </div>

                {modoBackend ? (
                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 space-y-0.5">
                        <p>
                            <strong className="text-slate-800">Operador conectado:</strong> {operadorNombre || 'Planta'}
                        </p>
                        <p>
                            <strong className="text-slate-800">Movimiento BD:</strong> Ingreso por Llenado/Producción (Área de Vacíos Planta → Almacén Llenos Planta)
                        </p>
                    </div>
                ) : (
                    <div className="space-y-1">
                        <label htmlFor="operador-responsable" className="font-semibold text-slate-700 block">
                            Operador de línea de llenado (vista previa local)
                        </label>
                        <input
                            id="operador-responsable"
                            type="text"
                            value={responsable}
                            onChange={(e) => setResponsable(e.target.value)}
                            className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                            required
                        />
                    </div>
                )}
            </form>
        </ModalDialog>
    );
}
