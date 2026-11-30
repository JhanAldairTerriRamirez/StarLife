import React, { useState, useEffect, useRef } from 'react';
import { AlertOctagon } from 'lucide-react';
import ModalDialog from '../../../../components/ui/ModalDialog';
import Button from '../../../../components/ui/Button';

function generarRequestIdMerma() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    return `merma-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function ModalRegistroMerma({
    isOpen,
    onClose,
    onConfirmarMerma
}) {
    const [cantidad, setCantidad] = useState('1');
    const [tipoOrigen, setTipoOrigen] = useState('Lavado Planta');
    const [stockOrigen, setStockOrigen] = useState('Vacíos');
    const [motivo, setMotivo] = useState('Fisura Cuerpo');
    const [observacion, setObservacion] = useState('');
    const [enviando, setEnviando] = useState(false);
    const requestIdRef = useRef(null);

    useEffect(() => {
        if (!isOpen) {
            requestIdRef.current = null;
            setEnviando(false);
            return;
        }
        requestIdRef.current = generarRequestIdMerma();
    }, [isOpen]);

    if (!isOpen) return null;

    const handleOrigenChange = (nuevoOrigen) => {
        setTipoOrigen(nuevoOrigen);
        if (nuevoOrigen === 'Lavado Planta') {
            setStockOrigen('Vacíos');
        } else if (nuevoOrigen === 'Llenado Producción') {
            setStockOrigen('Llenos');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (enviando) return;
        const cant = parseInt(cantidad, 10) || 1;
        if (!requestIdRef.current) {
            requestIdRef.current = generarRequestIdMerma();
        }
        setEnviando(true);
        try {
            await onConfirmarMerma({
                cantidad: cant,
                tipoOrigen,
                stockOrigen,
                tipoContenido: stockOrigen === 'Llenos' ? 'Lleno' : 'Vacío',
                motivo,
                observacion: observacion.trim() || motivo,
                requestId: requestIdRef.current,
            });
            onClose();
        } finally {
            setEnviando(false);
        }
    };

    return (
        <ModalDialog
            isOpen={isOpen}
            onClose={() => !enviando && onClose()}
            title="Declarar Merma o Baja de Envase 20L"
            maxWidth="max-w-md"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={enviando}>
                        Cancelar
                    </Button>
                    <Button variant="danger" type="submit" form="form-merma" icon={AlertOctagon} disabled={enviando}>
                        {enviando ? 'Registrando...' : 'Declarar merma'}
                    </Button>
                </>
            }
        >
            <form id="form-merma" onSubmit={handleSubmit} className="space-y-3.5 text-xs">
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-900 space-y-1">
                    <span className="font-bold block">
                        Baja Patrimonial Definitiva
                    </span>
                    <p className="text-slate-600">
                        El envase se retira del stock indicado y se suma a la cuenta histórica de mermas de StarLife.
                    </p>
                </div>

                <div className="space-y-1">
                    <label htmlFor="cant-merma" className="font-semibold text-slate-700 block">
                        Cantidad de bidones dañados
                    </label>
                    <input
                        id="cant-merma"
                        type="number"
                        min="1"
                        max="20"
                        value={cantidad}
                        disabled={enviando}
                        onChange={(e) => setCantidad(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 font-sans font-semibold text-sm tabular-nums text-slate-900 hover:border-slate-300 focus:border-rose-700 focus:ring-2 focus:ring-rose-700 focus:outline-none"
                        required
                        autoFocus
                    />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                        <label htmlFor="origen-merma" className="font-semibold text-slate-700 block">
                            Origen del daño
                        </label>
                        <select
                            id="origen-merma"
                            value={tipoOrigen}
                            disabled={enviando}
                            onChange={(e) => handleOrigenChange(e.target.value)}
                            className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-900 bg-white hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                        >
                            <option value="Lavado Planta">Lavado Planta</option>
                            <option value="Llenado Producción">Llenado Producción</option>
                            <option value="Almacén">Almacén</option>
                        </select>
                    </div>

                    <div className="space-y-1">
                        <label htmlFor="stock-origen-merma" className="font-semibold text-slate-700 block">
                            Stock de salida
                        </label>
                        <select
                            id="stock-origen-merma"
                            value={stockOrigen}
                            disabled={enviando || tipoOrigen === 'Lavado Planta'}
                            onChange={(e) => setStockOrigen(e.target.value)}
                            className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-900 bg-white hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none disabled:bg-slate-50"
                        >
                            <option value="Vacíos">Vacíos (Envase vacío)</option>
                            <option value="Llenos">Llenos (Envase lleno)</option>
                        </select>
                    </div>
                </div>

                <div className="space-y-1">
                    <label htmlFor="motivo-merma" className="font-semibold text-slate-700 block">
                        Tipificación del daño
                    </label>
                    <select
                        id="motivo-merma"
                        value={motivo}
                        disabled={enviando}
                        onChange={(e) => setMotivo(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-900 bg-white hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                    >
                        <option value="Fisura Cuerpo">Fisura Cuerpo</option>
                        <option value="Golpe Base">Golpe Base</option>
                        <option value="Rotura Boca/Asa">Rotura Boca/Asa</option>
                        <option value="Contaminación Química/Olor">Contaminación Química/Olor</option>
                        <option value="Desgaste Térmico/Luz">Desgaste Térmico/Luz</option>
                    </select>
                </div>

                <div className="space-y-1">
                    <label htmlFor="obs-merma" className="font-semibold text-slate-700 block">
                        Detalle u observación (mín. 5 caracteres)
                    </label>
                    <input
                        id="obs-merma"
                        type="text"
                        placeholder="Ej. Se cayó al descargar en lavadora"
                        value={observacion}
                        disabled={enviando}
                        onChange={(e) => setObservacion(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                    />
                </div>
            </form>
        </ModalDialog>
    );
}
