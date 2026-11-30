import React, { useEffect, useState } from 'react';
import ModalDialog from '../../../../components/ui/ModalDialog';
import Button from '../../../../components/ui/Button';

export default function ModalAperturaTurno({
    isOpen,
    onClose,
    onConfirmarApertura,
    cajeroActual = '',
    guardando = false
}) {
    const [montoApertura, setMontoApertura] = useState('150.00');
    const [nombreCajero, setNombreCajero] = useState(cajeroActual || 'Cajero de Planta');

    useEffect(() => {
        if (cajeroActual) setNombreCajero(cajeroActual);
    }, [cajeroActual]);

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (guardando) return;
        const montoNum = parseFloat(montoApertura);
        if (isNaN(montoNum) || montoNum < 0) return;
        await onConfirmarApertura(montoNum, nombreCajero);
    };

    return (
        <ModalDialog
            isOpen={isOpen}
            onClose={onClose}
            title="Apertura de turno de caja"
            maxWidth="max-w-md"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={guardando}>
                        Cancelar
                    </Button>
                    <Button variant="primary" type="submit" form="form-apertura-turno" disabled={guardando}>
                        {guardando ? 'Abriendo turno...' : 'Abrir turno'}
                    </Button>
                </>
            }
        >
            <form id="form-apertura-turno" onSubmit={handleSubmit} className="space-y-3.5 text-xs">
                <div className="space-y-1">
                    <label htmlFor="nombre-cajero" className="font-semibold text-slate-700 block">
                        Cajero responsable
                    </label>
                    <input
                        id="nombre-cajero"
                        type="text"
                        value={nombreCajero}
                        onChange={(e) => setNombreCajero(e.target.value)}
                        disabled={guardando}
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none disabled:opacity-60"
                        required
                    />
                </div>

                <div className="space-y-1">
                    <label htmlFor="fondo-inicial" className="font-semibold text-slate-700 block">
                        Fondo inicial en gaveta (Sencillo para cambio)
                    </label>
                    <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-semibold text-sm pointer-events-none">
                            S/
                        </span>
                        <input
                            id="fondo-inicial"
                            type="number"
                            step="0.50"
                            min="0"
                            value={montoApertura}
                            onChange={(e) => setMontoApertura(e.target.value)}
                            disabled={guardando}
                            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 font-sans font-semibold text-sm tabular-nums text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none disabled:opacity-60"
                            required
                            autoFocus
                        />
                    </div>
                    <div className="flex gap-1.5 pt-1">
                        {['100.00', '150.00', '200.00'].map((val) => (
                            <button
                                key={val}
                                type="button"
                                onClick={() => setMontoApertura(val)}
                                disabled={guardando}
                                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold font-sans text-slate-700 tabular-nums cursor-pointer transition-colors disabled:opacity-50"
                            >
                                S/ {val}
                            </button>
                        ))}
                    </div>
                </div>
            </form>
        </ModalDialog>
    );
}
