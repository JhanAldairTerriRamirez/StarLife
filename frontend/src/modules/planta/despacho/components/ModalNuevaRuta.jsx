import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import ModalDialog from '../../../../components/ui/ModalDialog';
import Button from '../../../../components/ui/Button';
import { FIGMA_ICONS } from '../../../../assets/figma';

export default function ModalNuevaRuta({
    isOpen,
    onClose,
    onCrearRuta
}) {
    const [chofer, setChofer] = useState('Carlos Mendoza');
    const [vehiculo, setVehiculo] = useState('Camioneta H2B-814 (Cap: 120 bidones)');
    const [zona, setZona] = useState('Chimbote Centro y Malecón');
    const [bidonesCargados, setBidonesCargados] = useState('60');
    const [errorCapacidad, setErrorCapacidad] = useState('');

    if (!isOpen) return null;

    const capacidadMax = (vehiculo.toLowerCase().includes('moto') || vehiculo.toLowerCase().includes('wanxin') || /Cap:\s*20\b/.test(vehiculo)) ? 20 : 120;

    const handleVehiculoChange = (e) => {
        const nuevoVehiculo = e.target.value;
        setVehiculo(nuevoVehiculo);
        const nuevaCap = (nuevoVehiculo.toLowerCase().includes('moto') || nuevoVehiculo.toLowerCase().includes('wanxin') || /Cap:\s*20\b/.test(nuevoVehiculo)) ? 20 : 120;
        if (parseInt(bidonesCargados, 10) > nuevaCap) {
            setBidonesCargados(String(nuevaCap));
        }
        setErrorCapacidad('');
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const cant = parseInt(bidonesCargados, 10) || 0;
        if (cant <= 0) {
            setErrorCapacidad('La cantidad de bidones debe ser mayor a 0.');
            return;
        }
        if (cant > capacidadMax) {
            setErrorCapacidad(`La cantidad ingresada (${cant}) supera la capacidad física máxima del vehículo seleccionado (${capacidadMax} unidades).`);
            return;
        }
        setErrorCapacidad('');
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
            maxWidth="max-w-[512px]"
            roundedClass="sm:rounded-[16px] rounded-t-[16px]"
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
            <form id="form-nueva-ruta" onSubmit={handleSubmit} className="space-y-[16px] text-[14px] leading-[20px]">
                <div className="space-y-[6px]">
                    <label htmlFor="chofer-select" className="font-semibold text-[#334155] block">
                        Conductor asignado
                    </label>
                    <div className="relative">
                        <select
                            id="chofer-select"
                            value={chofer}
                            onChange={(e) => setChofer(e.target.value)}
                            className="appearance-none w-full h-[40px] pl-[12px] pr-[36px] rounded-[8px] border border-[#e2e8f0] text-[14px] leading-[20px] text-[#0f172a] bg-white hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none cursor-pointer"
                        >
                            <option value="Carlos Mendoza">Carlos Mendoza (Lic. A-IIb · Cel: 943 120 934)</option>
                            <option value="Raúl Silva">Raúl Silva (Lic. A-IIb · Cel: 942 811 502)</option>
                            <option value="Jorge Zavaleta">Jorge Zavaleta (Lic. B-IIc · Moto Furgón)</option>
                        </select>
                        <img
                            src={FIGMA_ICONS.selectChevron}
                            alt=""
                            className="w-[10px] h-[6px] absolute right-[13px] top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                        />
                    </div>
                </div>

                <div className="space-y-[6px]">
                    <label htmlFor="vehiculo-select" className="font-semibold text-[#334155] block">
                        Unidad vehicular y capacidad
                    </label>
                    <div className="relative">
                        <select
                            id="vehiculo-select"
                            value={vehiculo}
                            onChange={handleVehiculoChange}
                            className="appearance-none w-full h-[40px] pl-[12px] pr-[36px] rounded-[8px] border border-[#e2e8f0] text-[14px] leading-[20px] text-[#0f172a] bg-white hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none cursor-pointer"
                        >
                            <option value="Camioneta H2B-814 (Cap: 120 bidones)">Camioneta Toyota Hilux H2B-814 (Cap: 120 bidones)</option>
                            <option value="Furgón T4K-921 (Cap: 120 bidones)">Furgón Hyundai H-100 T4K-921 (Cap: 120 bidones)</option>
                            <option value="Moto Furgón M-01 (Cap: 20 bidones)">Moto Furgón Wanxin M-01 (Cap: 20 bidones)</option>
                        </select>
                        <img
                            src={FIGMA_ICONS.selectChevron}
                            alt=""
                            className="w-[10px] h-[6px] absolute right-[13px] top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                        />
                    </div>
                </div>

                <div className="space-y-[6px]">
                    <label htmlFor="zona-ruta" className="font-semibold text-[#334155] block">
                        Zona o cuadrante de distribución
                    </label>
                    <input
                        id="zona-ruta"
                        type="text"
                        value={zona}
                        onChange={(e) => setZona(e.target.value)}
                        className="w-full h-[40px] px-[12px] rounded-[8px] border border-[#e2e8f0] text-[14px] leading-[20px] text-[#0f172a] hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none"
                        required
                    />
                </div>

                <div className="space-y-[6px]">
                    <div className="flex items-center justify-between gap-2">
                        <label htmlFor="bidones-cargados" className="font-semibold text-[#334155] block">
                            Cantidad de bidones 20L cargados para salida
                        </label>
                        <span className="text-[11px] leading-[16.5px] text-[#64748b] font-medium shrink-0">
                            Máx: {capacidadMax} bidones
                        </span>
                    </div>
                    <input
                        id="bidones-cargados"
                        type="number"
                        min="1"
                        max={capacidadMax}
                        value={bidonesCargados}
                        onChange={(e) => {
                            setBidonesCargados(e.target.value);
                            if (errorCapacidad) setErrorCapacidad('');
                        }}
                        className={`w-full h-[40px] px-[12px] rounded-[8px] border font-sans font-semibold text-[14px] leading-[20px] tabular-nums text-[#0f172a] hover:border-slate-300 focus:ring-2 focus:outline-none ${
                            errorCapacidad
                                ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500'
                                : 'border-[#e2e8f0] focus:border-[#0369a1] focus:ring-[#0369a1]'
                        }`}
                        required
                    />
                    {errorCapacidad ? (
                        <div className="p-2 rounded-[8px] bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                            <span>{errorCapacidad}</span>
                        </div>
                    ) : (
                        <p className="text-[#64748b] text-[12px] leading-[16px]">
                            Capacidad máxima del vehículo: {capacidadMax} bidones. Esta cantidad se descontará del stock de bidones llenos en planta.
                        </p>
                    )}
                </div>
            </form>
        </ModalDialog>
    );
}
