import React, { useState, useEffect, useRef } from 'react';
import { CATEGORIAS_GASTOS } from '../../../../utils/mockPedidos';
import ModalDialog from '../../../../components/ui/ModalDialog';
import Button from '../../../../components/ui/Button';

function generarRequestId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return `gasto-${crypto.randomUUID()}`;
    }
    return `gasto-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function ModalGastoOperativo({
    isOpen,
    onClose,
    onGuardarGasto,
    efectivoEnGaveta,
    guardando = false,
}) {
    const [categoriaId, setCategoriaId] = useState('gasolina');
    const [monto, setMonto] = useState('');
    const [descripcion, setDescripcion] = useState('');
    const [comprobante, setComprobante] = useState('');
    const requestIdRef = useRef(generarRequestId());

    useEffect(() => {
        if (isOpen) {
            requestIdRef.current = generarRequestId();
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const montoNum = parseFloat(monto) || 0;
    const esExcedido = typeof efectivoEnGaveta === 'number' && montoNum > efectivoEnGaveta;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isNaN(montoNum) || montoNum <= 0 || esExcedido || guardando) return;

        await onGuardarGasto({
            categoriaId,
            monto: montoNum.toFixed(2),
            descripcion: descripcion.trim() || 'Gasto operativo de planta',
            comprobante: comprobante.trim(),
            requestId: requestIdRef.current,
        });

        setMonto('');
        setDescripcion('');
        setComprobante('');
    };

    return (
        <ModalDialog
            isOpen={isOpen}
            onClose={onClose}
            title="Registrar gasto de caja chica"
            maxWidth="max-w-md"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={guardando}>
                        Cancelar
                    </Button>
                    <Button
                        variant="primary"
                        type="submit"
                        form="form-gasto-operativo"
                        disabled={esExcedido || montoNum <= 0 || guardando}
                    >
                        {guardando ? 'Guardando...' : 'Guardar gasto'}
                    </Button>
                </>
            }
        >
            <form id="form-gasto-operativo" onSubmit={handleSubmit} className="space-y-3.5 text-xs">
                {esExcedido && (
                    <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                        Saldo insuficiente en caja. Saldo disponible: S/ {Number(efectivoEnGaveta).toFixed(2)}.
                    </div>
                )}
                <div className="space-y-1">
                    <label htmlFor="cat-gasto" className="font-semibold text-slate-700 block">
                        Categoría
                    </label>
                    <select
                        id="cat-gasto"
                        value={categoriaId}
                        onChange={(e) => setCategoriaId(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-900 bg-white hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                    >
                        {CATEGORIAS_GASTOS.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                                {cat.nombre}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="space-y-1">
                    <label htmlFor="monto-gasto" className="font-semibold text-slate-700 block">
                        Monto a retirar (Soles)
                    </label>
                    <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-semibold text-sm pointer-events-none">
                            S/
                        </span>
                        <input
                            id="monto-gasto"
                            type="number"
                            step="0.10"
                            min="0.10"
                            placeholder="0.00"
                            value={monto}
                            onChange={(e) => setMonto(e.target.value)}
                            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 font-sans font-semibold text-sm tabular-nums text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                            autoFocus
                            required
                        />
                    </div>
                </div>

                <div className="space-y-1">
                    <label htmlFor="desc-gasto" className="font-semibold text-slate-700 block">
                        Concepto o justificación
                    </label>
                    <input
                        id="desc-gasto"
                        type="text"
                        placeholder="Ej. Combustible camioneta H2B-814"
                        value={descripcion}
                        onChange={(e) => setDescripcion(e.target.value)}
                        minLength={3}
                        maxLength={160}
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                        required
                    />
                </div>

                <div className="space-y-1">
                    <label htmlFor="comp-gasto" className="font-semibold text-slate-700 block">
                        N° Comprobante o vale
                    </label>
                    <input
                        id="comp-gasto"
                        type="text"
                        placeholder="Ej. B001-4921 o Vale de chofer"
                        value={comprobante}
                        onChange={(e) => setComprobante(e.target.value)}
                        maxLength={35}
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                    />
                </div>
            </form>
        </ModalDialog>
    );
}
