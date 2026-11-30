import React, { useState } from 'react';
import { AlertOctagon } from 'lucide-react';
import ModalDialog from '../../../../components/ui/ModalDialog';
import Button from '../../../../components/ui/Button';

export default function ModalRegistroMerma({
    isOpen,
    onClose,
    onConfirmarMerma
}) {
    const [cantidad, setCantidad] = useState('1');
    const [tipoOrigen, setTipoOrigen] = useState('Lavado Planta'); // Alineado con chk_origen_merma de PostgreSQL
    const [motivo, setMotivo] = useState('Fisura Cuerpo'); // Alineado con chk_falla_rotura de PostgreSQL
    const [observacion, setObservacion] = useState('');

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        const cant = parseInt(cantidad, 10) || 1;
        onConfirmarMerma({
            cantidad: cant,
            tipoOrigen,
            motivo,
            observacion: observacion.trim() || motivo
        });
        onClose();
    };

    return (
        <ModalDialog
            isOpen={isOpen}
            onClose={onClose}
            title="Declarar Merma o Baja de Envase 20L"
            maxWidth="max-w-md"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>
                        Cancelar
                    </Button>
                    <Button variant="danger" type="submit" form="form-merma" icon={AlertOctagon}>
                        Declarar merma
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
                        El envase se retira de la circulación activa y se suma a la cuenta histórica de mermas de StarLife.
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
                        onChange={(e) => setCantidad(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 font-sans font-semibold text-sm tabular-nums text-slate-900 hover:border-slate-300 focus:border-rose-700 focus:ring-2 focus:ring-rose-700 focus:outline-none"
                        required
                        autoFocus
                    />
                </div>

                <div className="space-y-1">
                    <label htmlFor="origen-merma" className="font-semibold text-slate-700 block">
                        Origen del daño
                    </label>
                    <select
                        id="origen-merma"
                        value={tipoOrigen}
                        onChange={(e) => setTipoOrigen(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-900 bg-white hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                    >
                        <option value="Lavado Planta">Lavado Planta (descuenta de stock de vacíos)</option>
                        <option value="Llenado Producción">Llenado Producción (descuenta de stock de vacíos)</option>
                        <option value="Ruta Reparto">Ruta Reparto (en reparto / retorno chofer)</option>
                        <option value="Almacén">Almacén (descuenta de stock de vacíos)</option>
                    </select>
                </div>

                <div className="space-y-1">
                    <label htmlFor="motivo-merma" className="font-semibold text-slate-700 block">
                        Tipificación del daño
                    </label>
                    <select
                        id="motivo-merma"
                        value={motivo}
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
                        Detalle u observación
                    </label>
                    <input
                        id="obs-merma"
                        type="text"
                        placeholder="Ej. Se cayó al descargar en lavadora"
                        value={observacion}
                        onChange={(e) => setObservacion(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                    />
                </div>
            </form>
        </ModalDialog>
    );
}
