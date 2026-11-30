import React, { useState, useEffect } from 'react';
import ModalDialog from '../../../../components/ui/ModalDialog';
import Button from '../../../../components/ui/Button';

export default function ModalAperturaTurno({
    isOpen,
    onClose,
    onConfirmarApertura,
    cajeroNombre = '',
    guardando = false,
}) {
    const turnoDefault = new Date().getHours() < 13 ? 'Mañana' : 'Tarde';
    const [turno, setTurno] = useState(turnoDefault);
    const [montoApertura, setMontoApertura] = useState('150.00');

    useEffect(() => {
        if (isOpen) {
            setTurno(new Date().getHours() < 13 ? 'Mañana' : 'Tarde');
            setMontoApertura('150.00');
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        const montoNum = parseFloat(montoApertura);
        if (isNaN(montoNum) || montoNum < 0 || guardando) return;
        await onConfirmarApertura({ turno, montoApertura: montoNum.toFixed(2) });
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
                        {guardando ? 'Abriendo...' : 'Abrir turno'}
                    </Button>
                </>
            }
        >
            <form id="form-apertura-turno" onSubmit={handleSubmit} className="space-y-3.5 text-xs">
                <div className="space-y-1">
                    <label className="font-semibold text-slate-700 block">
                        Cajero responsable
                    </label>
                    <div className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 flex items-center text-xs font-medium text-slate-800">
                        {cajeroNombre || 'Cajero autenticado'}
                    </div>
                </div>

                <div className="space-y-1">
                    <label htmlFor="turno-apertura" className="font-semibold text-slate-700 block">
                        Turno operativo
                    </label>
                    <select
                        id="turno-apertura"
                        value={turno}
                        onChange={(e) => setTurno(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                    >
                        <option value="Mañana">Mañana</option>
                        <option value="Tarde">Tarde</option>
                    </select>
                </div>

                <div className="space-y-1">
                    <label htmlFor="fondo-inicial" className="font-semibold text-slate-700 block">
                        Fondo inicial de caja (Sencillo de apertura)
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
                            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 font-sans font-semibold text-sm tabular-nums text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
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
                                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold font-sans text-slate-700 tabular-nums cursor-pointer transition-colors"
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
