import React, { useState } from 'react';
import ModalDialog from '../../../../components/ui/ModalDialog';
import Button from '../../../../components/ui/Button';

export default function ModalNuevaRuta({
    isOpen,
    onClose,
    onCrearRuta
}) {
    const [chofer, setChofer] = useState('Carlos Mendoza');
    const [vehiculo, setVehiculo] = useState('Camioneta H2B-814 (Cap: 120 un.)');
    const [zona, setZona] = useState('Chimbote Centro y Malecón');
    const [bidonesCargados, setBidonesCargados] = useState('60');

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        const cant = parseInt(bidonesCargados, 10) || 40;
        onCrearRuta({
            chofer,
            vehiculo,
            zona,
            bidonesCargados: cant
        });
        onClose();
    };

    return (
        <ModalDialog
            isOpen={isOpen}
            onClose={onClose}
            title="Asignar y aperturar nueva hoja de ruta"
            maxWidth="max-w-md"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>
                        Cancelar
                    </Button>
                    <Button variant="primary" type="submit" form="form-nueva-ruta">
                        Aperturar ruta
                    </Button>
                </>
            }
        >
            <form id="form-nueva-ruta" onSubmit={handleSubmit} className="space-y-3.5 text-xs">
                <div className="space-y-1">
                    <label htmlFor="chofer-select" className="font-semibold text-slate-700 block">
                        Conductor asignado
                    </label>
                    <select
                        id="chofer-select"
                        value={chofer}
                        onChange={(e) => setChofer(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-900 bg-white hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                    >
                        <option value="Carlos Mendoza">Carlos Mendoza (Lic. A-IIb · Cel: 943 120 934)</option>
                        <option value="Raúl Silva">Raúl Silva (Lic. A-IIb · Cel: 942 811 502)</option>
                        <option value="Jorge Zavaleta">Jorge Zavaleta (Lic. B-IIc · Moto Furgón)</option>
                    </select>
                </div>

                <div className="space-y-1">
                    <label htmlFor="vehiculo-select" className="font-semibold text-slate-700 block">
                        Unidad vehicular y capacidad
                    </label>
                    <select
                        id="vehiculo-select"
                        value={vehiculo}
                        onChange={(e) => setVehiculo(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-900 bg-white hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                    >
                        <option value="Camioneta H2B-814 (Cap: 120 un.)">Camioneta Toyota Hilux H2B-814 (Cap: 120 un.)</option>
                        <option value="Furgón T4K-921 (Cap: 120 un.)">Furgón Hyundai H-100 T4K-921 (Cap: 120 un.)</option>
                        <option value="Moto Furgón M-01 (Cap: 20 un.)">Moto Furgón Wanxin M-01 (Cap: 20 un.)</option>
                    </select>
                </div>

                <div className="space-y-1">
                    <label htmlFor="zona-ruta" className="font-semibold text-slate-700 block">
                        Zona o cuadrante de distribución
                    </label>
                    <input
                        id="zona-ruta"
                        type="text"
                        value={zona}
                        onChange={(e) => setZona(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                        required
                    />
                </div>

                <div className="space-y-1">
                    <label htmlFor="bidones-cargados" className="font-semibold text-slate-700 block">
                        Cantidad de bidones 20L cargados para salida
                    </label>
                    <input
                        id="bidones-cargados"
                        type="number"
                        min="1"
                        max="120"
                        value={bidonesCargados}
                        onChange={(e) => setBidonesCargados(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 font-sans font-semibold text-xs tabular-nums text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                        required
                    />
                    <p className="text-slate-500 text-xs">
                        Esta cantidad se descontará del stock de bidones llenos en planta.
                    </p>
                </div>
            </form>
        </ModalDialog>
    );
}
