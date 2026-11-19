import React, { useState, useMemo } from 'react';
import { CheckCircle2, AlertTriangle, ArrowRight, ArrowLeft } from 'lucide-react';
import ModalDialog from '../../../../components/ui/ModalDialog';
import Button from '../../../../components/ui/Button';
import { formatearConteo } from '../../../../utils/formatters';

export default function ModalCuadreDiarioStepper({
    isOpen,
    onClose,
    stockTeoricoLlenos = 0,
    stockTeoricoVacios = 0,
    onConfirmarCuadre
}) {
    const [paso, setPaso] = useState(1);

    // Paso 1: Conteo en Planta
    const [plantaLlenos, setPlantaLlenos] = useState(String(stockTeoricoLlenos));
    const [plantaVacios, setPlantaVacios] = useState(String(stockTeoricoVacios));

    // Paso 2: Conteo en Vehículos
    const [vehiculosLlenos, setVehiculosLlenos] = useState('0');
    const [vehiculosVacios, setVehiculosVacios] = useState('0');

    // Paso 3: Justificación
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
            maxWidth="max-w-lg"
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
                            Siguiente paso <ArrowRight className="w-4 h-4 ml-1 inline" />
                        </Button>
                    ) : (
                        <Button variant="primary" onClick={handleFinalizar} icon={CheckCircle2}>
                            Confirmar y cerrar inventario
                        </Button>
                    )}
                </>
            }
        >
            <div className="space-y-4 text-xs">
                {/* Indicador visual de los 3 pasos */}
                <div className="grid grid-cols-3 gap-2 pb-2 border-b border-slate-200">
                    {[
                        { num: 1, label: "1. En Planta" },
                        { num: 2, label: "2. En Vehículos" },
                        { num: 3, label: "3. Conciliación" }
                    ].map((step) => (
                        <div 
                            key={step.num}
                            className={`text-center py-1.5 rounded-md font-semibold ${
                                paso === step.num 
                                    ? 'bg-sky-700 text-white shadow-2xs' 
                                    : paso > step.num 
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
                                    : 'bg-slate-100 text-slate-500'
                            }`}
                        >
                            {step.label}
                        </div>
                    ))}
                </div>

                {/* Paso 1: Conteo en Planta */}
                {paso === 1 && (
                    <div className="space-y-3 animate-in fade-in duration-140">
                        <p className="text-slate-600">
                            Ingresa el conteo físico verificado en el piso de producción y patio de lavado:
                        </p>

                        <div className="space-y-1">
                            <label htmlFor="planta-llenos" className="font-semibold text-slate-700 block">
                                Bidones Llenos 20L en piso (Teórico: {stockTeoricoLlenos} un.)
                            </label>
                            <input
                                id="planta-llenos"
                                type="number"
                                min="0"
                                value={plantaLlenos}
                                onChange={(e) => setPlantaLlenos(e.target.value)}
                                className="w-full h-9 px-3 rounded-lg border border-slate-200 font-sans font-semibold text-sm tabular-nums text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                                required
                                autoFocus
                            />
                        </div>

                        <div className="space-y-1">
                            <label htmlFor="planta-vacios" className="font-semibold text-slate-700 block">
                                Bidones Vacíos 20L en patio (Teórico: {stockTeoricoVacios} un.)
                            </label>
                            <input
                                id="planta-vacios"
                                type="number"
                                min="0"
                                value={plantaVacios}
                                onChange={(e) => setPlantaVacios(e.target.value)}
                                className="w-full h-9 px-3 rounded-lg border border-slate-200 font-sans font-semibold text-sm tabular-nums text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                                required
                            />
                        </div>
                    </div>
                )}

                {/* Paso 2: Conteo en Vehículos */}
                {paso === 2 && (
                    <div className="space-y-3 animate-in fade-in duration-140">
                        <p className="text-slate-600">
                            Si quedaron bidones cargados en camionetas o furgones al pernoctar, ingrésalos aquí:
                        </p>

                        <div className="space-y-1">
                            <label htmlFor="vehiculos-llenos" className="font-semibold text-slate-700 block">
                                Bidones Llenos 20L a bordo de unidades
                            </label>
                            <input
                                id="vehiculos-llenos"
                                type="number"
                                min="0"
                                value={vehiculosLlenos}
                                onChange={(e) => setVehiculosLlenos(e.target.value)}
                                className="w-full h-9 px-3 rounded-lg border border-slate-200 font-sans font-semibold text-sm tabular-nums text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                                required
                                autoFocus
                            />
                        </div>

                        <div className="space-y-1">
                            <label htmlFor="vehiculos-vacios" className="font-semibold text-slate-700 block">
                                Bidones Vacíos 20L a bordo de unidades
                            </label>
                            <input
                                id="vehiculos-vacios"
                                type="number"
                                min="0"
                                value={vehiculosVacios}
                                onChange={(e) => setVehiculosVacios(e.target.value)}
                                className="w-full h-9 px-3 rounded-lg border border-slate-200 font-sans font-semibold text-sm tabular-nums text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                                required
                            />
                        </div>
                    </div>
                )}

                {/* Paso 3: Conciliación Matemática y Justificación */}
                {paso === 3 && (
                    <div className="space-y-3 animate-in fade-in duration-140">
                        <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                            <span className="font-bold text-slate-900 block">
                                Resumen de Conciliación Física vs Teórica
                            </span>

                            <div className="grid grid-cols-2 gap-3 text-xs">
                                <div>
                                    <span className="text-slate-500 block">Llenos (Físico vs Teórico):</span>
                                    <span className="font-sans font-semibold tabular-nums text-slate-900 block text-sm">
                                        {totalFisicoLlenos} vs {stockTeoricoLlenos} un.
                                    </span>
                                    <span className={`font-semibold tabular-nums ${
                                        deltaLlenos === 0 ? 'text-emerald-700' : 'text-rose-700'
                                    }`}>
                                        Δ {deltaLlenos >= 0 ? `+${deltaLlenos}` : deltaLlenos} un.
                                    </span>
                                </div>

                                <div>
                                    <span className="text-slate-500 block">Vacíos (Físico vs Teórico):</span>
                                    <span className="font-sans font-semibold tabular-nums text-slate-900 block text-sm">
                                        {totalFisicoVacios} vs {stockTeoricoVacios} un.
                                    </span>
                                    <span className={`font-semibold tabular-nums ${
                                        deltaVacios === 0 ? 'text-emerald-700' : 'text-rose-700'
                                    }`}>
                                        Δ {deltaVacios >= 0 ? `+${deltaVacios}` : deltaVacios} un.
                                    </span>
                                </div>
                            </div>
                        </div>

                        {hayDescuadre ? (
                            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg space-y-2">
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
                                        className="w-full p-2 rounded-lg border border-amber-300 text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                                        required
                                    />
                                    {errorJustificacion && (
                                        <p className="text-xs text-rose-600 font-medium">{errorJustificacion}</p>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2 text-emerald-800">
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
