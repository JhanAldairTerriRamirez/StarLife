import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertTriangle, ArrowLeft } from 'lucide-react';
import ModalDialog from '../../../../components/ui/ModalDialog';
import Button from '../../../../components/ui/Button';
import { FIGMA_ICONS } from '../../../../assets/figma';

export default function ModalCuadreDiarioStepper({
    isOpen,
    onClose,
    stockTeoricoLlenos = 0,
    stockTeoricoVacios = 0,
    stockTeoricoEnRuta = 0,
    guardando = false,
    onConfirmarCuadre
}) {
    const [paso, setPaso] = useState(1);
    const [turnoAuditoria, setTurnoAuditoria] = useState('Cierre Diario/Noche');
    const [plantaLlenos, setPlantaLlenos] = useState(String(stockTeoricoLlenos));
    const [plantaVacios, setPlantaVacios] = useState(String(stockTeoricoVacios));
    const [vehiculosLlenos, setVehiculosLlenos] = useState('0');
    const [vehiculosVacios, setVehiculosVacios] = useState('0');
    const [justificacion, setJustificacion] = useState('');
    const [errorJustificacion, setErrorJustificacion] = useState(null);

    useEffect(() => {
        if (isOpen) {
            setPaso(1);
            setTurnoAuditoria(new Date().getHours() < 14 ? 'Cierre Mañana' : 'Cierre Diario/Noche');
            setPlantaLlenos(String(stockTeoricoLlenos));
            setPlantaVacios(String(stockTeoricoVacios));
            setVehiculosLlenos(String(stockTeoricoEnRuta || 0));
            setVehiculosVacios('0');
            setJustificacion('');
            setErrorJustificacion(null);
        }
    }, [isOpen, stockTeoricoLlenos, stockTeoricoVacios, stockTeoricoEnRuta]);

    const plLlenos = parseInt(plantaLlenos, 10) || 0;
    const plVacios = parseInt(plantaVacios, 10) || 0;
    const vhLlenos = parseInt(vehiculosLlenos, 10) || 0;
    const vhVacios = parseInt(vehiculosVacios, 10) || 0;

    const totalFisicoLlenos = plLlenos + vhLlenos;
    const totalFisicoVacios = plVacios + vhVacios;
    const totalFisico = totalFisicoLlenos + totalFisicoVacios;
    const totalTeorico = stockTeoricoLlenos + stockTeoricoVacios + stockTeoricoEnRuta;

    const deltaLlenos = plLlenos - stockTeoricoLlenos;
    const deltaVacios = plVacios - stockTeoricoVacios;
    const deltaEnRuta = vhLlenos + vhVacios - stockTeoricoEnRuta;
    const deltaTotal = totalFisico - totalTeorico;
    const hayDescuadre = deltaLlenos !== 0 || deltaVacios !== 0 || deltaEnRuta !== 0;

    const handleFinalizar = async (e) => {
        e.preventDefault();
        if (guardando) return;
        const motivoLimpio = justificacion.trim();
        if (hayDescuadre && motivoLimpio.length < 5) {
            setErrorJustificacion('Ingresa una justificación de al menos 5 caracteres (máx. 100) ante la discrepancia.');
            return;
        }

        const ok = await onConfirmarCuadre({
            turnoAuditoria,
            plantaLlenos: plLlenos,
            plantaVacios: plVacios,
            vehiculosLlenos: vhLlenos,
            vehiculosVacios: vhVacios,
            motivoDescuadre: motivoLimpio,
            totalFisicoLlenos,
            totalFisicoVacios,
            deltaLlenos,
            deltaVacios,
            justificacion: motivoLimpio || 'Cuadre conforme sin discrepancias físicas'
        });
        if (ok !== false) {
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <ModalDialog
            isOpen={isOpen}
            onClose={onClose}
            title={`Protocolo de Conteo Físico y Cuadre Diario (Paso ${paso} de 3)`}
            maxWidth="max-w-[512px]"
            roundedClass="sm:rounded-[8px] rounded-t-[8px]"
            footer={
                <>
                    {paso > 1 ? (
                        <Button variant="secondary" onClick={() => setPaso((p) => p - 1)} icon={ArrowLeft} disabled={guardando}>
                            Anterior
                        </Button>
                    ) : (
                        <Button variant="secondary" onClick={onClose} disabled={guardando}>
                            Cancelar
                        </Button>
                    )}

                    {paso < 3 ? (
                        <Button variant="primary" onClick={() => setPaso((p) => p + 1)}>
                            <span className="inline-flex items-center gap-[8px]">
                                <span>Siguiente paso</span>
                                <img src={FIGMA_ICONS.arrowRightWhite} alt="" className="size-[16px]" aria-hidden="true" />
                            </span>
                        </Button>
                    ) : (
                        <Button variant="primary" onClick={handleFinalizar} icon={CheckCircle2} disabled={guardando}>
                            {guardando ? 'Registrando...' : 'Confirmar y cerrar inventario'}
                        </Button>
                    )}
                </>
            }
        >
            <div className="space-y-[16px] text-[12px] leading-[16px]">
                <div className="grid grid-cols-3 gap-[8px] pb-[8px] border-b border-[#e2e8f0]">
                    {[
                        { num: 1, label: '1. En Planta' },
                        { num: 2, label: '2. En Ruta / Vehíc.' },
                        { num: 3, label: '3. Conciliación' }
                    ].map((step) => (
                        <div
                            key={step.num}
                            className={`text-center py-[6px] rounded-[6px] font-semibold text-[12px] leading-[16px] ${
                                paso === step.num
                                    ? 'bg-[#0369a1] text-white shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]'
                                    : paso > step.num
                                    ? 'bg-[#ecfdf5] text-[#047857] border border-[#a7f3d0]'
                                    : 'bg-[#f1f5f9] text-[#64748b]'
                            }`}
                        >
                            {step.label}
                        </div>
                    ))}
                </div>

                {paso === 1 && (
                    <div className="space-y-[12px] animate-in fade-in duration-140">
                        <div className="space-y-[4px]">
                            <label htmlFor="turno-cuadre" className="font-semibold text-[#334155] block">
                                Turno de auditoría
                            </label>
                            <select
                                id="turno-cuadre"
                                value={turnoAuditoria}
                                onChange={(e) => setTurnoAuditoria(e.target.value)}
                                className="w-full h-[36px] px-[10px] rounded-[8px] border border-[#e2e8f0] bg-white text-[#0f172a] text-[12px] font-semibold"
                            >
                                <option value="Cierre Mañana">Cierre Mañana</option>
                                <option value="Cierre Diario/Noche">Cierre Diario/Noche</option>
                            </select>
                        </div>

                        <div className="space-y-[4px]">
                            <label htmlFor="planta-llenos" className="font-semibold text-[#334155] block">
                                Bidones Llenos 20L en piso (Teórico: {stockTeoricoLlenos})
                            </label>
                            <input
                                id="planta-llenos"
                                type="number"
                                min="0"
                                value={plantaLlenos}
                                onChange={(e) => setPlantaLlenos(e.target.value)}
                                className="w-full h-[36px] px-[12px] rounded-[8px] border border-[#e2e8f0] font-sans font-semibold text-[14px] leading-[20px] tabular-nums text-[#0f172a]"
                                required
                                autoFocus
                            />
                        </div>

                        <div className="space-y-[4px]">
                            <label htmlFor="planta-vacios" className="font-semibold text-[#334155] block">
                                Bidones Vacíos 20L en planta (Teórico: {stockTeoricoVacios})
                            </label>
                            <input
                                id="planta-vacios"
                                type="number"
                                min="0"
                                value={plantaVacios}
                                onChange={(e) => setPlantaVacios(e.target.value)}
                                className="w-full h-[36px] px-[12px] rounded-[8px] border border-[#e2e8f0] font-sans font-semibold text-[14px] leading-[20px] tabular-nums text-[#0f172a]"
                                required
                            />
                        </div>
                    </div>
                )}

                {paso === 2 && (
                    <div className="space-y-[12px] animate-in fade-in duration-140">
                        <p className="text-[#475569]">
                            Bidones en unidades / reparto al momento del corte (Teórico en ruta:{' '}
                            <strong className="text-[#0f172a]">{stockTeoricoEnRuta}</strong>):
                        </p>

                        <div className="space-y-[4px]">
                            <label htmlFor="vehiculos-llenos" className="font-semibold text-[#334155] block">
                                Bidones Llenos 20L a bordo de unidades
                            </label>
                            <input
                                id="vehiculos-llenos"
                                type="number"
                                min="0"
                                value={vehiculosLlenos}
                                onChange={(e) => setVehiculosLlenos(e.target.value)}
                                className="w-full h-[36px] px-[12px] rounded-[8px] border border-[#e2e8f0] font-sans font-semibold text-[14px] tabular-nums text-[#0f172a]"
                                required
                                autoFocus
                            />
                        </div>

                        <div className="space-y-[4px]">
                            <label htmlFor="vehiculos-vacios" className="font-semibold text-[#334155] block">
                                Bidones Vacíos 20L a bordo de unidades
                            </label>
                            <input
                                id="vehiculos-vacios"
                                type="number"
                                min="0"
                                value={vehiculosVacios}
                                onChange={(e) => setVehiculosVacios(e.target.value)}
                                className="w-full h-[36px] px-[12px] rounded-[8px] border border-[#e2e8f0] font-sans font-semibold text-[14px] tabular-nums text-[#0f172a]"
                                required
                            />
                        </div>
                    </div>
                )}

                {paso === 3 && (
                    <div className="space-y-[12px] animate-in fade-in duration-140">
                        <div className="p-3 bg-[#f8fafc] border border-[#e2e8f0] rounded-[8px] space-y-2">
                            <span className="font-bold text-[#0f172a] block">
                                Conciliación ({turnoAuditoria}) · Teórico Planta + Ruta: {totalTeorico} vs Físico: {totalFisico} (Δ {deltaTotal >= 0 ? `+${deltaTotal}` : deltaTotal})
                            </span>

                            <div className="grid grid-cols-3 gap-2 text-xs">
                                <div>
                                    <span className="text-slate-500 block">Llenos Planta:</span>
                                    <span className="font-sans font-semibold tabular-nums text-slate-900 block">
                                        {plLlenos} / {stockTeoricoLlenos}
                                    </span>
                                    <span className={`font-semibold tabular-nums ${deltaLlenos === 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                                        Δ {deltaLlenos >= 0 ? `+${deltaLlenos}` : deltaLlenos}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-slate-500 block">Vacíos Planta:</span>
                                    <span className="font-sans font-semibold tabular-nums text-slate-900 block">
                                        {plVacios} / {stockTeoricoVacios}
                                    </span>
                                    <span className={`font-semibold tabular-nums ${deltaVacios === 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                                        Δ {deltaVacios >= 0 ? `+${deltaVacios}` : deltaVacios}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-slate-500 block">En Ruta:</span>
                                    <span className="font-sans font-semibold tabular-nums text-slate-900 block">
                                        {vhLlenos + vhVacios} / {stockTeoricoEnRuta}
                                    </span>
                                    <span className={`font-semibold tabular-nums ${deltaEnRuta === 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                                        Δ {deltaEnRuta >= 0 ? `+${deltaEnRuta}` : deltaEnRuta}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {hayDescuadre ? (
                            <div className="p-3 bg-amber-50 border border-amber-200 rounded-[8px] space-y-2">
                                <div className="flex items-center gap-2 text-amber-800 font-bold">
                                    <AlertTriangle className="w-4 h-4 shrink-0" />
                                    <span>Discrepancia detectada (se registrará incidencia operativa sin compensación)</span>
                                </div>
                                <div className="space-y-1">
                                    <label htmlFor="justificacion-cuadre" className="font-semibold text-amber-900 block">
                                        Motivo obligatorio de descuadre (5 a 100 caracteres):
                                    </label>
                                    <textarea
                                        id="justificacion-cuadre"
                                        rows={2}
                                        maxLength={100}
                                        placeholder="Indique motivo: envase roto no reportado, extravío en patio, etc."
                                        value={justificacion}
                                        onChange={(e) => {
                                            setJustificacion(e.target.value);
                                            setErrorJustificacion(null);
                                        }}
                                        className="w-full p-2 rounded-[8px] border border-amber-300 text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                                        required
                                    />
                                    {errorJustificacion && (
                                        <p className="text-xs text-rose-600 font-medium">{errorJustificacion}</p>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-[8px] flex items-center gap-2 text-emerald-800">
                                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                                <div>
                                    <strong className="block">¡Inventario Cuadrado al 100%!</strong>
                                    <span className="text-emerald-700">El conteo físico coincide exactamente con el saldo teórico del sistema.</span>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </ModalDialog>
    );
}
