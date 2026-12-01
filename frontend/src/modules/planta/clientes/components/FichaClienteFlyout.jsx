import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2 } from 'lucide-react';
import { formatearSoles } from '../../../../utils/formatters';
import StatusBadge from '../../../../components/ui/StatusBadge';
import { FIGMA_ICONS } from '../../../../assets/figma';

export default function FichaClienteFlyout({ cliente, onClose }) {
    useEffect(() => {
        if (!cliente) return undefined;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') onClose?.();
        };
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = 'unset';
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [cliente, onClose]);

    if (!cliente) return null;

    const custodia = Number(cliente.envasesCustodia) || 0;
    const bonificaciones = Number(cliente.saldoRecargasBonificacion) || 0;
    const historial = Array.isArray(cliente.historialPedidos) ? cliente.historialPedidos : [];

    const flyout = (
        <div
            className="fixed inset-0 z-[100] overflow-hidden bg-[rgba(15,23,42,0.45)] backdrop-blur-[2px] flex justify-end"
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
                                {cliente.tipoDocumento || 'RUC'}:{' '}
                                <span className="tabular-nums font-sans font-semibold text-[#334155]">
                                    {cliente.ruc || 'Sin documento'}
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
                    {/* Balance real de Envases en Custodia y Bonificaciones */}
                    <div className="p-[16px] bg-white border border-[#dce5ef] rounded-[12px] space-y-[12px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                        <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#0f172a] flex items-center gap-[6px] uppercase tracking-[0.6px] text-[12px]">
                                <img src={FIGMA_ICONS.boxesBlue} alt="" className="size-[16px]" aria-hidden="true" />
                                <span>Custodia y Bonificaciones</span>
                            </span>
                            <StatusBadge
                                variant={custodia > 0 ? 'warning' : 'outline'}
                                icon={custodia === 0 ? CheckCircle2 : null}
                            >
                                {custodia > 0 ? `${custodia} en custodia` : 'Al día'}
                            </StatusBadge>
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-1">
                            <div className="p-3 rounded-[10px] bg-slate-50 border border-slate-200/80">
                                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 block">
                                    Envases en Custodia
                                </span>
                                <span className="font-sans font-bold text-[22px] leading-[28px] text-[#0f172a] tabular-nums">
                                    {custodia}{' '}
                                    <span className="text-[12px] font-normal text-[#64748b]">bid.</span>
                                </span>
                            </div>
                            <div className="p-3 rounded-[10px] bg-sky-50/70 border border-sky-200/80">
                                <span className="text-[11px] font-semibold uppercase tracking-wide text-sky-800 block">
                                    Recargas Bonificación
                                </span>
                                <span className="font-sans font-bold text-[22px] leading-[28px] text-[#0369a1] tabular-nums">
                                    {bonificaciones}{' '}
                                    <span className="text-[12px] font-normal text-sky-700">rec.</span>
                                </span>
                            </div>
                        </div>

                        <p className="text-[#64748b] text-[12px] leading-[16px]">
                            Saldo calculado según el intercambio físico de envases registrado en entregas de pedidos. No existen préstamos ni límites de crédito.
                        </p>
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
                                    {cliente.direccion || 'Sin dirección'}, {cliente.distrito || 'Chimbote'}
                                </span>
                            </div>

                            <div className="flex items-center gap-[8px]">
                                <img src={FIGMA_ICONS.phoneSlate16} alt="" className="size-[16px] shrink-0" aria-hidden="true" />
                                <span className="font-sans font-semibold tabular-nums text-[#0f172a]">
                                    {cliente.telefono || 'Sin teléfono'}
                                </span>
                                <span className="text-[#94a3b8]">· {cliente.encargado || 'Contacto comercial'}</span>
                            </div>

                            <div className="flex justify-between items-center pt-[8px] border-t border-[#f1f5f9]">
                                <span>Total facturado acumulado:</span>
                                <strong className="font-sans font-semibold tabular-nums text-[#0f172a] text-[14px] leading-[20px]">
                                    {formatearSoles(cliente.totalComprado || 0)}
                                </strong>
                            </div>

                            <div className="flex justify-between items-center">
                                <span>Último pedido realizado:</span>
                                <span className="font-medium text-[#334155]">
                                    {cliente.ultimoPedidoFecha || 'Sin pedidos'}
                                    {cliente.totalPedidos > 0 ? ` (${cliente.diasInactivo ?? 0} días)` : ''}
                                </span>
                            </div>
                        </div>

                        {cliente.telefono && (
                            <a
                                href={`https://wa.me/51${cliente.telefono.replace(/\D/g, '')}?text=${encodeURIComponent(
                                    `Hola ${cliente.razonSocial}, te saludamos de StarLife Planta. Nos comunicamos para coordinar tu próximo pedido de agua purificada en bidones de 20L.`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-[12px] w-full h-[36px] px-[12px] rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] hover:bg-slate-100 text-[#1e293b] text-[12px] leading-[16px] font-medium transition-colors flex items-center justify-center gap-[8px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]"
                            >
                                <img src={FIGMA_ICONS.externalLinkDark} alt="" className="size-[14px]" aria-hidden="true" />
                                <span>Contactar vía WhatsApp</span>
                            </a>
                        )}
                    </div>

                    {/* Historial de Pedidos Recientes */}
                    <div className="p-[16px] bg-white border border-[#dce5ef] rounded-[12px] space-y-[12px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                        <span className="font-bold text-[#0f172a] block uppercase tracking-[0.6px] text-[12px] flex items-center gap-[6px]">
                            <img src={FIGMA_ICONS.fileTextSlate16} alt="" className="size-[16px]" aria-hidden="true" />
                            <span>Historial de Pedidos Recientes</span>
                        </span>

                        {historial.length === 0 ? (
                            <p className="text-slate-500 py-2">Este cliente aún no registra pedidos.</p>
                        ) : (
                            <div className="divide-y divide-[#f1f5f9]">
                                {historial.map((ped, idx) => (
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
                        )}
                    </div>
                </div>
            </aside>
        </div>
    );

    if (typeof document !== 'undefined') {
        return createPortal(flyout, document.body);
    }

    return flyout;
}
