import React, { useState } from 'react';
import { Check, AlertCircle, Loader2 } from 'lucide-react';
import { formatearSoles } from '../../../../utils/formatters';
import StatusBadge from '../../../../components/ui/StatusBadge';
import Button from '../../../../components/ui/Button';
import ModalDialog from '../../../../components/ui/ModalDialog';

export default function LiquidacionChoferesTab({
    choferes = [],
    onLiquidarChofer,
    loadingRutas = false,
    errorRutas = null,
    onReintentar,
    loadingLiquidar = false
}) {
    const [choferALiquidar, setChoferALiquidar] = useState(null);
    const [efectivoRecibido, setEfectivoRecibido] = useState('');
    const [vaciosDevueltos, setVaciosDevueltos] = useState('');
    const [mermas, setMermas] = useState('0');
    const [observaciones, setObservaciones] = useState('');

    const abrirModalLiquidacion = (ch) => {
        setChoferALiquidar(ch);
        setEfectivoRecibido(String(Number(ch.efectivoRecaudado ?? 0).toFixed(2)));
        setVaciosDevueltos(String(ch.envasesRecogidos ?? 0));
        setMermas('0');
        setObservaciones('');
    };

    const cerrarModal = () => {
        if (loadingLiquidar) return;
        setChoferALiquidar(null);
    };

    const efecNum = parseFloat(efectivoRecibido) || 0;
    const teoricoNum = Number(choferALiquidar?.efectivoRecaudado || 0);
    const diferenciaEfectivo = Math.round((efecNum - teoricoNum) * 100) / 100;

    const handleConfirmarLiquidacion = async (e) => {
        e.preventDefault();
        if (!choferALiquidar || loadingLiquidar) return;

        const obsFinal = observaciones.trim();
        const ok = await onLiquidarChofer(choferALiquidar.id, efecNum.toFixed(2), obsFinal);
        if (ok !== false) {
            setChoferALiquidar(null);
        }
    };

    return (
        <div className="space-y-4">
            {loadingRutas && (
                <div role="status" className="px-4 py-3 rounded-[10px] border border-sky-200 bg-sky-50/80 text-xs font-semibold text-sky-900 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-sky-700 shrink-0" />
                    <span>Consultando hojas de ruta en tiempo real...</span>
                </div>
            )}

            {errorRutas && (
                <div role="alert" className="p-4 rounded-[10px] border border-rose-300 bg-rose-50 text-xs text-rose-900 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                        <span>No se pudieron cargar las hojas de ruta: {errorRutas}</span>
                    </div>
                    {onReintentar && (
                        <button
                            type="button"
                            onClick={onReintentar}
                            className="font-semibold underline ml-3 text-rose-950 hover:text-rose-800 cursor-pointer"
                        >
                            Reintentar
                        </button>
                    )}
                </div>
            )}

            <div className="border border-[#dce5ef] rounded-[12px] bg-white overflow-hidden shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                <div className="p-[14px] border-b border-[#e2e8f0] bg-[#f8fafc] flex items-center justify-between">
                    <div>
                        <h2 className="text-[14px] leading-[20px] font-bold text-[#0f172a] font-heading tracking-[-0.35px]">
                            Liquidación de Rutas y Envases
                        </h2>
                        <span className="text-[12px] leading-[16px] text-[#64748b] block">
                            Recepción de efectivo en mano y cuadre de envases retornables de 20L.
                        </span>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-[#f8fafc] text-[12px] leading-[16px] font-semibold text-[#64748b] border-b border-[#e2e8f0]">
                            <tr>
                                <th className="px-[16px] py-[10px]">Unidad / Conductor</th>
                                <th className="px-[16px] py-[10px]">Ruta</th>
                                <th className="px-[16px] py-[10px] text-right">Efectivo recaudado</th>
                                <th className="px-[16px] py-[10px] text-center">Envases 20L (Retornados / Entregados)</th>
                                <th className="px-[16px] py-[10px] text-center">Estado</th>
                                <th className="px-[16px] py-[10px] text-right">Acción</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e2e8f0] text-[12px]">
                            {!loadingRutas && !errorRutas && choferes.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="text-center py-8 text-slate-500 font-medium">
                                        <p className="font-semibold text-slate-700">No hay unidades de reparto en ruta</p>
                                        <p className="text-xs text-slate-500 mt-0.5">No se registran choferes pendientes de liquidación en este turno.</p>
                                    </td>
                                </tr>
                            ) : (
                                choferes.map((ch) => {
                                    const isLiquidado = ch.estado === 'LIQUIDADO';
                                    const puedeLiquidar = ch.estadoRutaDb === 'Completada';

                                    return (
                                        <tr key={ch.id} className="hover:bg-slate-50/70 transition-colors">
                                            <td className="px-[16px] py-[12px] min-w-0">
                                                <div className="flex flex-col min-w-0">
                                                    <span className="font-semibold text-[#0f172a] block text-[14px] leading-[20px] truncate">
                                                        {ch.nombre}
                                                    </span>
                                                    <span className="text-[#64748b] text-[12px] leading-[16px] truncate">
                                                        {ch.unidad}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-[16px] py-[12px] text-[#475569] max-w-[200px] truncate text-[12px] leading-[16px]">
                                                {ch.ruta}
                                            </td>
                                            <td className="px-[16px] py-[12px] text-right font-sans font-semibold text-[#0f172a] tabular-nums text-[14px] leading-[20px] whitespace-nowrap">
                                                {formatearSoles(ch.efectivoRecaudado)}
                                            </td>
                                            <td className="px-[16px] py-[12px] text-center tabular-nums text-[12px] leading-[16px]">
                                                <span className="font-sans font-semibold text-[#0f172a]">
                                                    {ch.envasesRecogidos}
                                                </span>
                                                <span className="text-[#94a3b8]"> / {ch.envasesEntregados}</span>
                                                {ch.envasesPendientes > 0 ? (
                                                    <span className="text-[12px] leading-[16px] text-[#b45309] block font-semibold">
                                                        {ch.envasesPendientes} prestados
                                                    </span>
                                                ) : (
                                                    <span className="text-[12px] leading-[16px] text-[#047857] block font-semibold">
                                                        Cuadrado
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-[16px] py-[12px] text-center">
                                                <StatusBadge variant={isLiquidado ? 'success' : 'warning'}>
                                                    {isLiquidado ? 'Liquidado' : (ch.estadoRutaDb || 'En ruta')}
                                                </StatusBadge>
                                            </td>
                                            <td className="px-[16px] py-[12px] text-right">
                                                {isLiquidado ? (
                                                    <span className="text-[#047857] font-medium text-xs inline-flex items-center gap-1">
                                                        <Check className="w-3.5 h-3.5" />
                                                        Ingresado
                                                    </span>
                                                ) : (
                                                    <Button
                                                        variant="primary"
                                                        disabled={loadingLiquidar || !puedeLiquidar}
                                                        onClick={() => abrirModalLiquidacion(ch)}
                                                        title={!puedeLiquidar ? 'Solo se liquidan rutas en estado Completada' : undefined}
                                                        className="text-[12px]"
                                                    >
                                                        Liquidar {formatearSoles(ch.efectivoRecaudado)}
                                                    </Button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {choferALiquidar && (
                <ModalDialog
                    isOpen={Boolean(choferALiquidar)}
                    onClose={cerrarModal}
                    title={`Liquidación: ${choferALiquidar.nombre} (${choferALiquidar.unidad})`}
                    maxWidth="max-w-md"
                    footer={
                        <>
                            <Button variant="secondary" onClick={cerrarModal} disabled={loadingLiquidar}>
                                Cancelar
                            </Button>
                            <Button variant="primary" type="submit" form="form-liquidacion-chofer" disabled={loadingLiquidar}>
                                {loadingLiquidar ? 'Liquidando...' : 'Confirmar liquidación'}
                            </Button>
                        </>
                    }
                >
                    <form id="form-liquidacion-chofer" onSubmit={handleConfirmarLiquidacion} className="space-y-4 text-xs">
                        <div className="p-3 bg-slate-50 border border-slate-200 rounded-[8px] space-y-1.5">
                            <div className="flex justify-between text-slate-600">
                                <span>Ruta asignada:</span>
                                <span className="font-semibold text-slate-800">{choferALiquidar.ruta}</span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                                <span>Cobranza teórica esperada:</span>
                                <span className="font-sans font-semibold text-slate-900 tabular-nums">
                                    {formatearSoles(teoricoNum)}
                                </span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                                <span>Envases teóricos a devolver:</span>
                                <span className="font-sans font-semibold text-slate-900 tabular-nums">
                                    {choferALiquidar.envasesRecogidos} bidones
                                </span>
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label htmlFor="liq-efectivo-recibido" className="font-semibold text-slate-700 block">
                                Efectivo real recibido en mano (Soles)
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-semibold text-sm pointer-events-none">
                                    S/
                                </span>
                                <input
                                    id="liq-efectivo-recibido"
                                    type="number"
                                    step="0.10"
                                    min="0"
                                    value={efectivoRecibido}
                                    onChange={(e) => setEfectivoRecibido(e.target.value)}
                                    disabled={loadingLiquidar}
                                    className="w-full h-10 pl-8 pr-3 rounded-[8px] border border-slate-200 font-sans font-bold tabular-nums text-right text-slate-900 focus:outline-none focus:border-sky-700"
                                    required
                                />
                            </div>
                            {Math.abs(diferenciaEfectivo) >= 0.01 && (
                                <span className={`text-[11px] font-semibold flex items-center gap-1 mt-1 ${
                                    diferenciaEfectivo < 0 ? 'text-rose-700' : 'text-amber-700'
                                }`}>
                                    <AlertCircle className="w-3.5 h-3.5" />
                                    {diferenciaEfectivo < 0
                                        ? `Faltante en liquidación de S/ ${Math.abs(diferenciaEfectivo).toFixed(2)}`
                                        : `Sobrante en liquidación de +S/ ${diferenciaEfectivo.toFixed(2)}`}
                                </span>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <label htmlFor="liq-vacios" className="font-semibold text-slate-700 block">
                                    Vacíos devueltos
                                </label>
                                <input
                                    id="liq-vacios"
                                    type="number"
                                    min="0"
                                    value={vaciosDevueltos}
                                    onChange={(e) => setVaciosDevueltos(e.target.value)}
                                    disabled={loadingLiquidar}
                                    className="w-full h-9 px-2.5 rounded-[8px] border border-slate-200 font-sans font-semibold tabular-nums text-right text-slate-900 focus:outline-none focus:border-sky-700"
                                    required
                                />
                            </div>

                            <div className="space-y-1">
                                <label htmlFor="liq-mermas" className="font-semibold text-slate-700 block">
                                    Mermas / roturas
                                </label>
                                <input
                                    id="liq-mermas"
                                    type="number"
                                    min="0"
                                    value={mermas}
                                    onChange={(e) => setMermas(e.target.value)}
                                    disabled={loadingLiquidar}
                                    className="w-full h-9 px-2.5 rounded-[8px] border border-slate-200 font-sans font-semibold tabular-nums text-right text-rose-700 focus:outline-none focus:border-rose-500"
                                />
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label htmlFor="liq-observaciones" className="font-semibold text-slate-700 block">
                                Observaciones de liquidación (opcional)
                            </label>
                            <input
                                id="liq-observaciones"
                                type="text"
                                maxLength={250}
                                placeholder="Nota o detalle de diferencia..."
                                value={observaciones}
                                onChange={(e) => setObservaciones(e.target.value)}
                                disabled={loadingLiquidar}
                                className="w-full h-9 px-2.5 rounded-[8px] border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-sky-700"
                            />
                        </div>
                    </form>
                </ModalDialog>
            )}
        </div>
    );
}
