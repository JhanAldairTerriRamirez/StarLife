import React, { useState } from 'react';
import { CheckCircle2, AlertOctagon } from 'lucide-react';
import { formatearSoles } from '../../../../utils/formatters';
import Button from '../../../../components/ui/Button';
import StatusBadge from '../../../../components/ui/StatusBadge';
import { FIGMA_ICONS } from '../../../../assets/figma';

export default function FichaClienteFlyout({
    cliente,
    onClose,
    onRegistrarDevolucion
}) {
    const [cantDevolucion, setCantDevolucion] = useState('5');
    const [mostrarDevolucionForm, setMostrarDevolucionForm] = useState(false);

    if (!cliente) return null;

    const cupoMax = cliente.cupoMaximo || 30;
    const custodia = cliente.envasesCustodia || 0;
    const porcentaje = Math.min(100, Math.round((custodia / cupoMax) * 100));

    const handleConfirmarDevolucion = (e) => {
        e.preventDefault();
        const cant = parseInt(cantDevolucion, 10) || 0;
        if (cant <= 0) return;
        onRegistrarDevolucion(cliente.id, cant);
        setMostrarDevolucionForm(false);
    };

    return (
        <div
            className="fixed inset-0 z-50 overflow-hidden bg-[rgba(15,23,42,0.4)] backdrop-blur-[2px] flex justify-end"
            onClick={onClose}
        >
            <aside
                onClick={(e) => e.stopPropagation()}
                className="w-full sm:w-[420px] bg-white h-full shadow-[0px_20px_25px_-5px_rgba(0,0,0,0.1),0px_8px_10px_-6px_rgba(0,0,0,0.1)] flex flex-col border-l border-[#e2e8f0] animate-in slide-in-from-right duration-140 overflow-hidden"
                role="dialog"
                aria-modal="true"
                aria-labelledby="flyout-title"
            >
                {/* Cabecera del Flyout */}
                <div className="p-[16px] sm:p-[20px] border-b border-[#e2e8f0] bg-[#f8fafc] flex items-start justify-between gap-[12px] shrink-0">
                    <div className="flex items-center gap-[12px] min-w-0">
                        <div className="size-[40px] rounded-[8px] bg-[#e0f2fe] flex items-center justify-center shrink-0 border border-[#bae6fd]">
                            <img src={FIGMA_ICONS.storeHeader} alt="" className="size-[20px]" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                            <h2 id="flyout-title" className="text-[16px] leading-[24px] tracking-[-0.4px] font-bold text-[#0f172a] truncate font-heading">
                                {cliente.razonSocial}
                            </h2>
                            <p className="text-[12px] leading-[16px] text-[#64748b] font-medium">
                                RUC:{' '}
                                <span className="tabular-nums font-sans font-semibold text-[#334155]">
                                    {cliente.ruc || '20601234567'}
                                </span>
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="size-[32px] rounded-[6px] flex items-center justify-center text-[#64748b] hover:text-[#0f172a] hover:bg-slate-200/60 transition-colors cursor-pointer shrink-0 border border-[rgba(226,232,240,0.6)]"
                        aria-label="Cerrar ficha de cliente"
                    >
                        <img src={FIGMA_ICONS.closeDark} alt="" className="size-[16px]" aria-hidden="true" />
                    </button>
                </div>

                {/* Cuerpo Scrolleable */}
                <div className="flex-1 overflow-y-auto p-[16px] sm:p-[20px] space-y-[20px] text-[12px] leading-[16px]">
                    {/* Semáforo de Envases en Custodia */}
                    <div className="p-[16px] bg-white border border-[#dce5ef] rounded-[12px] space-y-[10px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                        <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#0f172a] flex items-center gap-[6px] uppercase tracking-[0.6px] text-[12px]">
                                <img src={FIGMA_ICONS.boxesBlue} alt="" className="size-[16px]" aria-hidden="true" />
                                <span>Custodia de Envases 20L</span>
                            </span>
                            <StatusBadge
                                variant={porcentaje >= 100 ? 'danger' : porcentaje > 80 ? 'warning' : 'outline'}
                                iconSrc={porcentaje > 80 && porcentaje < 100 ? FIGMA_ICONS.alertAmberBadge : null}
                                icon={porcentaje >= 100 ? AlertOctagon : porcentaje <= 80 ? CheckCircle2 : null}
                            >
                                {porcentaje >= 100 ? 'Límite excedido' : porcentaje > 80 ? 'Alerta de límite' : 'Normal'}
                            </StatusBadge>
                        </div>

                        <div className="flex items-baseline justify-between">
                            <span className="font-sans font-bold text-[24px] leading-[32px] text-[#0f172a] tabular-nums">
                                {custodia}{' '}
                                <span className="text-[14px] leading-[20px] font-normal text-[#64748b]">
                                    de {cupoMax} bidones
                                </span>
                            </span>
                            <span className="font-sans font-semibold text-[#475569] tabular-nums text-[12px]">
                                {porcentaje}% del límite
                            </span>
                        </div>

                        {/* Barra de progreso */}
                        <div className="w-full bg-[#e2e8f0] h-[8px] rounded-[9999px] overflow-hidden">
                            <div
                                className={`h-full transition-all duration-140 ${
                                    porcentaje >= 100
                                        ? 'bg-rose-600'
                                        : porcentaje > 80
                                        ? 'bg-[#d97706]'
                                        : 'bg-emerald-600'
                                }`}
                                style={{ width: `${Math.min(100, porcentaje)}%` }}
                            />
                        </div>

                        <p className="text-[#64748b] text-[12px] leading-[16px] pt-[4px]">
                            {porcentaje >= 100
                                ? 'El cliente alcanzó su límite de envases prestados. Requiere garantía para nuevos despachos.'
                                : `Tiene disponible un margen de ${cupoMax - custodia} envases para nuevos pedidos.`}
                        </p>

                        {/* Botón y Formulario de Devolución */}
                        <div className="pt-[8px] border-t border-[#f1f5f9]">
                            {mostrarDevolucionForm ? (
                                <form onSubmit={handleConfirmarDevolucion} className="space-y-2 pt-1">
                                    <label htmlFor="cant-dev" className="font-semibold text-slate-800 block">
                                        Cantidad de vacíos devueltos a planta:
                                    </label>
                                    <div className="flex gap-2">
                                        <input
                                            id="cant-dev"
                                            type="number"
                                            min="1"
                                            max={custodia}
                                            value={cantDevolucion}
                                            onChange={(e) => setCantDevolucion(e.target.value)}
                                            className="w-24 h-8 px-2.5 rounded-[8px] border border-slate-200 font-sans font-semibold text-xs tabular-nums text-slate-900 focus:outline-none focus:border-sky-700"
                                            autoFocus
                                            required
                                        />
                                        <Button variant="primary" type="submit" minHeight="min-h-[32px]" className="text-xs h-8">
                                            Acreditar
                                        </Button>
                                        <Button variant="secondary" onClick={() => setMostrarDevolucionForm(false)} minHeight="min-h-[32px]" className="text-xs h-8">
                                            Cancelar
                                        </Button>
                                    </div>
                                </form>
                            ) : (
                                <Button
                                    variant="secondary"
                                    isFullWidth
                                    onClick={() => setMostrarDevolucionForm(true)}
                                    iconSrc={FIGMA_ICONS.rotateDark}
                                >
                                    Registrar devolución de vacíos
                                </Button>
                            )}
                        </div>
                    </div>

                    {/* Datos de Contacto y Dirección */}
                    <div className="p-[16px] bg-white border border-[#dce5ef] rounded-[12px] space-y-[10px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                        <span className="font-bold text-[#0f172a] block uppercase tracking-[0.6px] text-[12px]">
                            Información Comercial y Entrega
                        </span>

                        <div className="space-y-[8px] text-[#475569]">
                            <div className="flex items-center gap-[8px]">
                                <img src={FIGMA_ICONS.pinSlate16} alt="" className="size-[16px] shrink-0" aria-hidden="true" />
                                <span className="text-[#0f172a]">
                                    {cliente.direccion || 'Av. Bolognesi 456'}, {cliente.distrito || 'Chimbote'}
                                </span>
                            </div>

                            <div className="flex items-center gap-[8px]">
                                <img src={FIGMA_ICONS.phoneSlate16} alt="" className="size-[16px] shrink-0" aria-hidden="true" />
                                <span className="font-sans font-semibold tabular-nums text-[#0f172a]">
                                    {cliente.telefono || '942 909 367'}
                                </span>
                                <span className="text-[#94a3b8]">· {cliente.encargado || 'Contacto comercial'}</span>
                            </div>

                            <div className="flex justify-between items-center pt-[8px] border-t border-[#f1f5f9]">
                                <span>Saldo deudor en cuenta:</span>
                                <strong className="font-sans font-semibold tabular-nums text-[#0f172a] text-[14px] leading-[20px]">
                                    {formatearSoles(cliente.saldoDeudor || 0)}
                                </strong>
                            </div>

                            <div className="flex justify-between items-center">
                                <span>Último pedido realizado:</span>
                                <span className="font-medium text-[#334155]">
                                    {cliente.ultimoPedidoFecha || 'Hoy 10:55'} ({cliente.diasInactivo ?? 4} días)
                                </span>
                            </div>
                        </div>

                        <a
                            href={`https://wa.me/51${(cliente.telefono || '942909367').replace(/\D/g, '')}?text=${encodeURIComponent(
                                `Hola ${cliente.razonSocial}, te saludamos de StarLife Planta. Nos comunicamos para coordinar tu abastecimiento semanal de agua purificada en bidones de 20L.`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-[12px] w-full h-[36px] px-[12px] rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] hover:bg-slate-100 text-[#1e293b] text-[12px] leading-[16px] font-medium transition-colors flex items-center justify-center gap-[8px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]"
                        >
                            <img src={FIGMA_ICONS.externalLinkDark} alt="" className="size-[14px]" aria-hidden="true" />
                            <span>Contactar vía WhatsApp</span>
                        </a>
                    </div>

                    {/* Historial de Pedidos Recientes */}
                    <div className="p-[16px] bg-white border border-[#dce5ef] rounded-[12px] space-y-[12px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                        <span className="font-bold text-[#0f172a] block uppercase tracking-[0.6px] text-[12px] flex items-center gap-[6px]">
                            <img src={FIGMA_ICONS.fileTextSlate16} alt="" className="size-[16px]" aria-hidden="true" />
                            <span>Historial de Pedidos Recientes</span>
                        </span>

                        <div className="divide-y divide-[#f1f5f9]">
                            {(cliente.historialPedidos || [
                                { codigo: '#SL-7010', fecha: 'Hoy 10:55', cantidad: 5, total: 60.00, estado: 'Entregado' },
                                { codigo: '#SL-4407', fecha: '19 sep 2026', cantidad: 8, total: 96.00, estado: 'Entregado' },
                                { codigo: '#SL-1048', fecha: '12 sep 2026', cantidad: 15, total: 180.00, estado: 'Entregado' }
                            ]).map((ped, idx) => (
                                <div key={idx} className="py-[8px] flex items-center justify-between">
                                    <div>
                                        <div className="flex items-center gap-[6px]">
                                            <span className="font-semibold text-[#0f172a]">{ped.codigo}</span>
                                            <span className="text-[#94a3b8]">·</span>
                                            <span className="text-[#64748b]">{ped.fecha}</span>
                                        </div>
                                        <span className="text-[#64748b] font-sans tabular-nums">
                                            {ped.cantidad} bidones
                                        </span>
                                    </div>
                                    <div className="text-right">
                                        <span className="font-sans font-semibold tabular-nums text-[#0f172a] block">
                                            {formatearSoles(ped.total)}
                                        </span>
                                        <span className="text-[#047857] font-medium text-[12px] flex items-center gap-[4px] justify-end">
                                            <img src={FIGMA_ICONS.checkTextGreen} alt="" className="size-[12px]" aria-hidden="true" />
                                            {ped.estado}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </aside>
        </div>
    );
}
