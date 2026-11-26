import React, { useState } from 'react';
import ModalDialog from '../../../../components/ui/ModalDialog';
import Button from '../../../../components/ui/Button';
import { validarDocumentoIdentidad, validarRucSunat } from '../../../../utils/validacionesSunat';

export default function ModalNuevoCliente({
    isOpen,
    onClose,
    onGuardarCliente
}) {
    const [ruc, setRuc] = useState('');
    const [razonSocial, setRazonSocial] = useState('');
    const [encargado, setEncargado] = useState('');
    const [telefono, setTelefono] = useState('');
    const [direccion, setDireccion] = useState('');
    const [distrito, setDistrito] = useState('Chimbote');
    const [cupoMaximo, setCupoMaximo] = useState('30');
    const [error, setError] = useState(null);

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        const rucLimpio = ruc.trim();
        const validacionDoc = validarDocumentoIdentidad(rucLimpio);
        if (!validacionDoc.valido) {
            setError(validacionDoc.error || 'Número de documento inválido.');
            return;
        }

        onGuardarCliente({
            ruc: rucLimpio,
            razonSocial: razonSocial.trim(),
            encargado: encargado.trim() || 'Titular',
            telefono: telefono.trim(),
            direccion: direccion.trim(),
            distrito,
            cupoMaximo: parseInt(cupoMaximo, 10) || 30
        });

        setError(null);
        onClose();
    };

    return (
        <ModalDialog
            isOpen={isOpen}
            onClose={onClose}
            title="Alta de Nuevo Cliente B2B"
            maxWidth="max-w-md"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>
                        Cancelar
                    </Button>
                    <Button variant="primary" type="submit" form="form-nuevo-cliente">
                        Registrar cliente
                    </Button>
                </>
            }
        >
            <form id="form-nuevo-cliente" onSubmit={handleSubmit} className="space-y-3 text-xs">
                {error && (
                    <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                        {error}
                    </div>
                )}

                <div className="space-y-1">
                    <label htmlFor="cli-ruc" className="font-semibold text-slate-700 block">
                        RUC (11 dígitos) o DNI (8 dígitos)
                    </label>
                    <input
                        id="cli-ruc"
                        type="text"
                        maxLength={11}
                        placeholder="Ej. 20601849201"
                        value={ruc}
                        onChange={(e) => {
                            setRuc(e.target.value.replace(/\D/g, ''));
                            setError(null);
                        }}
                        className="w-full min-h-[44px] px-3 rounded-lg border border-slate-200 font-sans font-semibold text-xs tabular-nums text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                        required
                        autoFocus
                    />
                </div>

                <div className="space-y-1">
                    <label htmlFor="cli-razon" className="font-semibold text-slate-700 block">
                        Razón Social o Nombre Comercial
                    </label>
                    <input
                        id="cli-razon"
                        type="text"
                        placeholder="Ej. Bodega Santa Rosa E.I.R.L."
                        value={razonSocial}
                        onChange={(e) => setRazonSocial(e.target.value)}
                        className="w-full min-h-[44px] px-3 rounded-lg border border-slate-200 text-xs text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                        required
                    />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                        <label htmlFor="cli-encargado" className="font-semibold text-slate-700 block">
                            Contacto encargado
                        </label>
                        <input
                            id="cli-encargado"
                            type="text"
                            placeholder="Ej. Rosa García"
                            value={encargado}
                            onChange={(e) => setEncargado(e.target.value)}
                            className="w-full min-h-[44px] px-3 rounded-lg border border-slate-200 text-xs text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                            required
                        />
                    </div>

                    <div className="space-y-1">
                        <label htmlFor="cli-tel" className="font-semibold text-slate-700 block">
                            Teléfono celular
                        </label>
                        <input
                            id="cli-tel"
                            type="text"
                            maxLength={9}
                            placeholder="Ej. 942 909 367"
                            value={telefono}
                            onChange={(e) => setTelefono(e.target.value.replace(/\D/g, ''))}
                            className="w-full min-h-[44px] px-3 rounded-lg border border-slate-200 font-sans font-semibold text-xs tabular-nums text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                            required
                        />
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                    <div className="col-span-2 space-y-1">
                        <label htmlFor="cli-dir" className="font-semibold text-slate-700 block">
                            Dirección comercial
                        </label>
                        <input
                            id="cli-dir"
                            type="text"
                            placeholder="Ej. Av. José Pardo 1240"
                            value={direccion}
                            onChange={(e) => setDireccion(e.target.value)}
                            className="w-full min-h-[44px] px-3 rounded-lg border border-slate-200 text-xs text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                            required
                        />
                    </div>

                    <div className="space-y-1">
                        <label htmlFor="cli-distrito" className="font-semibold text-slate-700 block">
                            Distrito
                        </label>
                        <select
                            id="cli-distrito"
                            value={distrito}
                            onChange={(e) => setDistrito(e.target.value)}
                            className="w-full min-h-[44px] px-2 rounded-lg border border-slate-200 text-xs text-slate-900 bg-white hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                        >
                            <option value="Chimbote">Chimbote</option>
                            <option value="Nuevo Chimbote">Nvo Chimbote</option>
                            <option value="Coishco">Coishco</option>
                            <option value="Santa">Santa</option>
                        </select>
                    </div>
                </div>

                <div className="space-y-1">
                    <label htmlFor="cli-cupo" className="font-semibold text-slate-700 block">
                        Cupo máximo asignado de envases en custodia (20L)
                    </label>
                    <input
                        id="cli-cupo"
                        type="number"
                        min="5"
                        max="200"
                        value={cupoMaximo}
                        onChange={(e) => setCupoMaximo(e.target.value)}
                        className="w-full min-h-[44px] px-3 rounded-lg border border-slate-200 font-sans font-semibold text-xs tabular-nums text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                        required
                    />
                    <p className="text-slate-500 text-xs">
                        Límite de bidones que el cliente puede adeudar sin necesidad de depositar fianza en garantía.
                    </p>
                </div>
            </form>
        </ModalDialog>
    );
}
