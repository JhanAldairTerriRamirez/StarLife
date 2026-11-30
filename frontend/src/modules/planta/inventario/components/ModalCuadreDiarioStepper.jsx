import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, ArrowLeft } from 'lucide-react';
import ModalDialog from '../../../../components/ui/ModalDialog';
import Button from '../../../../components/ui/Button';
import { FIGMA_ICONS } from '../../../../assets/figma';

export default function ModalCuadreDiarioStepper({
    isOpen,
    onClose,
    stockTeoricoLlenos = 0,
    stockTeoricoVacios = 0,
    onConfirmarCuadre
}) {
    const [paso, setPaso] = useState(1);

    const [plantaLlenos, setPlantaLlenos] = useState(String(stockTeoricoLlenos));
    const [plantaVacios, setPlantaVacios] = useState(String(stockTeoricoVacios));
    const [vehiculosLlenos, setVehiculosLlenos] = useState('0');
    const [vehiculosVacios, setVehiculosVacios] = useState('0');
    const [justificacion, setJustificacion] = useState('');
    const [errorJustificacion, setErrorJustificacion] = useState(null);

    const totalFisicoLlenos = (parseInt(plantaLlenos, 10) || 0) + (parseInt(vehiculosLlenos, 10) || 0);
    const totalFisicoVacios = (parseInt(plantaVacios, 10) || 0) + (parseInt(vehiculosVacios, 10) || 0);

    const deltaLlenos = totalFisicoLlenos - stockTeoricoLlenos;
    const deltaVacios = totalFisicoVacios - stockTeoricoVacios;
    const hayDescuadre = deltaLlenos !== 0 || deltaVacios !== 0;

    const handleFinalizar = (e) => {
        e.preventDefault();
        if (hayDescuadre && !justificacion.trim()) {
            setErrorJustificacion('Debes ingresar una justificación detallada ante el descuadre de inventario.');
            return;
        }

        onConfirmarCuadre({
            totalFisicoLlenos,
            totalFisicoVacios,
            deltaLlenos,
            deltaVacios,
            justificacion: justificacion.trim() || 'Cuadre conforme sin discrepancias físicas'
        });
        onClose();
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
                        <Button variant="secondary" onClick={() => setPaso((p) => p - 1)} icon={ArrowLeft}>
                            Anterior
                        </Button>
                    ) : (
                        <Button variant="secondary" onClick={onClose}>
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
                        <Button variant="primary" onClick={handleFinalizar} icon={CheckCircle2}>
                            Confirmar y cerrar inventario
                        </Button>
                    )}
                </>
            }
        >
            <div className="space-y-[16px] text-[12px] leading-[16px]">
                {/* Indicador de los 3 pasos */}
                <div className="grid grid-cols-3 gap-[8px] pb-[8px] border-b border-[#e2e8f0]">
                    {[
                        { num: 1, label: '1. En Planta' },
                        { num: 2, label: '2. En Vehículos' },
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

                {/* Paso 1 */}
                {paso === 1 && (
                    <div className="space-y-[12px] animate-in fade-in duration-140">
                        <p className="text-[#475569] text-[12px] leading-[16px]">
                            Ingresa el conteo físico verificado en el área de envasado y lavado de planta:
                        </p>

                        <div className="space-y-[4px]">
                            <label htmlFor="planta-llenos" className="font-semibold text-[#334155] block">
                                Bidones Llenos 20L en piso (Teórico: {stockTeoricoLlenos} bidones)
                            </label>
                            <input
                                id="planta-llenos"
                                type="number"
                                min="0"
                                value={plantaLlenos}
                                onChange={(e) => setPlantaLlenos(e.target.value)}
                                className="w-full h-[36px] px-[12px] rounded-[8px] border border-[#e2e8f0] font-sans font-semibold text-[14px] leading-[20px] tabular-nums text-[#0f172a] hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none"
                                required
                                autoFocus
                            />
                        </div>

                        <div className="space-y-[4px]">
                            <label htmlFor="planta-vacios" className="font-semibold text-[#334155] block">
                                Bidones Vacíos 20L en planta (Teórico: {stockTeoricoVacios} bidones)
                            </label>
                            <input
                                id="planta-vacios"
                                type="number"
                                min="0"
                                value={plantaVacios}
                                onChange={(e) => setPlantaVacios(e.target.value)}
                                className="w-full h-[36px] px-[12px] rounded-[8px] border border-[#e2e8f0] font-sans font-semibold text-[14px] leading-[20px] tabular-nums text-[#0f172a] hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none"
                                required
                            />
                        </div>
                    </div>
                )}

                {/* Paso 2 */}
                {paso === 2 && (
                    <div className="space-y-[12px] animate-in fade-in duration-140">
                        <p className="text-[#475569]">
                            Si quedaron bidones cargados en camionetas o furgones al pernoctar, ingrésalos aquí:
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
                                className="w-full h-[36px] px-[12px] rounded-[8px] border border-[#e2e8f0] font-sans font-semibold text-[14px] tabular-nums text-[#0f172a] hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none"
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
                                className="w-full h-[36px] px-[12px] rounded-[8px] border border-[#e2e8f0] font-sans font-semibold text-[14px] tabular-nums text-[#0f172a] hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none"
                                required
                            />
                        </div>
                    </div>
                )}

                {/* Paso 3 */}
                {paso === 3 && (
                    <div className="space-y-[12px] animate-in fade-in duration-140">
                        <div className="p-3 bg-[#f8fafc] border border-[#e2e8f0] rounded-[8px] space-y-2">
                            <span className="font-bold text-[#0f172a] block">
                                Resumen de Conciliación Física vs Teórica
                            </span>

                            <div className="grid grid-cols-2 gap-3 text-xs">
                                <div>
                                    <span className="text-slate-500 block">Llenos (Físico vs Teórico):</span>
                                    <span className="font-sans font-semibold tabular-nums text-slate-900 block text-sm">
                                        {totalFisicoLlenos} vs {stockTeoricoLlenos} bidones
                                    </span>
                                    <span className={`font-semibold tabular-nums ${
                                        deltaLlenos === 0 ? 'text-emerald-700' : 'text-rose-700'
                                    }`}>
                                        Δ {deltaLlenos >= 0 ? `+${deltaLlenos}` : deltaLlenos} bidones
                                    </span>
                                </div>

                                <div>
                                    <span className="text-slate-500 block">Vacíos (Físico vs Teórico):</span>
                                    <span className="font-sans font-semibold tabular-nums text-slate-900 block text-sm">
                                        {totalFisicoVacios} vs {stockTeoricoVacios} bidones
                                    </span>
                                    <span className={`font-semibold tabular-nums ${
                                        deltaVacios === 0 ? 'text-emerald-700' : 'text-rose-700'
                                    }`}>
                                        Δ {deltaVacios >= 0 ? `+${deltaVacios}` : deltaVacios} bidones
                                    </span>
                                </div>
                            </div>
                        </div>

                        {hayDescuadre ? (
                            <div className="p-3 bg-amber-50 border border-amber-200 rounded-[8px] space-y-2">
                                <div className="flex items-center gap-2 text-amber-800 font-bold">
                                    <AlertTriangle className="w-4 h-4 shrink-0" />
                                    <span>Se detectó diferencia entre el conteo y el sistema</span>
                                </div>
                                <div className="space-y-1">
                                    <label htmlFor="justificacion-cuadre" className="font-semibold text-amber-900 block">
                                        Justificación obligatoria de la discrepancia:
                                    </label>
                                    <textarea
                                        id="justificacion-cuadre"
                                        rows={2}
                                        placeholder="Indique motivo: rotura en línea, canje multimarca no registrado, etc."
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
