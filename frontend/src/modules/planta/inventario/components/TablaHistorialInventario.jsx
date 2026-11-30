import React from 'react';
import { formatearEfectoMovimiento } from '../../../../utils/formatters';
import StatusBadge from '../../../../components/ui/StatusBadge';
import { FIGMA_ICONS } from '../../../../assets/figma';

const CONFIG_MOVIMIENTO = {
    LLENADO: { label: 'Llenado', variant: 'info', iconSrc: FIGMA_ICONS.dropletsBadge },
    DESPACHO: { label: 'Despacho', variant: 'outline', iconSrc: FIGMA_ICONS.truckBadge },
    CUADRE: { label: 'Cuadre', variant: 'outline', iconSrc: FIGMA_ICONS.clipboardBadge },
    MERMA: { label: 'Merma', variant: 'danger', iconSrc: FIGMA_ICONS.mermaBadge },
    RETORNO_VACIOS: { label: 'Retorno vacíos', variant: 'outline', iconSrc: FIGMA_ICONS.rotateDark },
    ALTA_NUEVOS: { label: 'Alta de nuevos', variant: 'success', iconSrc: FIGMA_ICONS.boxesBlue },
};

export default function TablaHistorialInventario({ movimientos = [] }) {
    return (
        <div className="border border-[#dce5ef] rounded-[12px] bg-white overflow-hidden shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
            <div className="p-[14px] border-b border-[#e2e8f0] bg-[#f8fafc] flex items-center justify-between">
                <div>
                    <h2 className="text-[14px] leading-[20px] font-bold text-[#0f172a] font-heading tracking-[-0.35px]">
                        Historial de Movimientos de Inventario
                    </h2>
                    <span className="text-[12px] leading-[16px] text-[#64748b] block">
                        Registro transaccional de transferencias, llenados rápidos, despachos y cuadres.
                    </span>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-[#f8fafc] text-[12px] leading-[16px] font-semibold text-[#64748b] border-b border-[#e2e8f0]">
                        <tr>
                            <th className="px-[16px] py-[10px]">Fecha / Hora</th>
                            <th className="px-[16px] py-[10px]">Tipo Movimiento</th>
                            <th className="px-[16px] py-[10px]">Concepto / Detalle</th>
                            <th className="px-[16px] py-[10px]">Responsable</th>
                            <th className="px-[16px] py-[10px] text-right">Impacto en Balances (bidones)</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e2e8f0] text-[12px] leading-[16px]">
                        {movimientos.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="text-center py-6 text-slate-500 font-medium">
                                    No hay movimientos de inventario registrados en esta jornada.
                                </td>
                            </tr>
                        ) : (
                            movimientos.map((mov) => {
                                const isMerma = mov.tipo === 'MERMA';
                                const config = CONFIG_MOVIMIENTO[mov.tipo] || {
                                    label: mov.tipo ? mov.tipo.charAt(0).toUpperCase() + mov.tipo.slice(1).toLowerCase().replace(/_/g, ' ') : 'Movimiento',
                                    variant: 'outline',
                                    iconSrc: null
                                };
                                const efecto = formatearEfectoMovimiento(mov);

                                return (
                                    <tr key={mov.id} className="hover:bg-slate-50/70 transition-colors">
                                        <td className="px-[16px] py-[12px] text-[#475569] whitespace-nowrap">
                                            {mov.fecha}
                                        </td>
                                        <td className="px-[16px] py-[12px]" title={mov.tipoOriginal || config.label}>
                                            <StatusBadge variant={config.variant} iconSrc={config.iconSrc}>
                                                {config.label}
                                            </StatusBadge>
                                        </td>
                                        <td className="px-[16px] py-[12px] text-[#0f172a] font-medium max-w-[280px] truncate">
                                            {mov.detalle}
                                        </td>
                                        <td className="px-[16px] py-[12px] text-[#475569]">
                                            {mov.responsable}
                                        </td>
                                        <td className="px-[16px] py-[12px] text-right whitespace-nowrap">
                                            {efecto.isCuadre ? (
                                                <span className="font-sans font-medium text-[#334155] text-[12px]">
                                                    Conteo verificado:{' '}
                                                    <strong className="tabular-nums font-semibold text-[#0f172a]">
                                                        {efecto.cantidad}
                                                    </strong>{' '}
                                                    <span className="text-[#059669] font-bold">✓</span>
                                                </span>
                                            ) : efecto.origen && efecto.destino ? (
                                                <span className="font-sans font-medium text-[#334155] text-[12px] inline-flex items-center gap-[6px] justify-end">
                                                    <span className="text-[#475569]">{efecto.origen}</span>
                                                    <span className={`tabular-nums font-semibold ${isMerma ? 'text-[#be123c]' : 'text-[#1e293b]'}`}>
                                                        −{efecto.cantidad}
                                                    </span>
                                                    <span className="text-[#94a3b8]">→</span>
                                                    <span className="text-[#475569]">{efecto.destino}</span>
                                                    <span className={`tabular-nums font-semibold ${isMerma ? 'text-[#be123c]' : 'text-[#0f172a]'}`}>
                                                        +{efecto.cantidad}
                                                    </span>
                                                </span>
                                            ) : (
                                                <span className="font-sans font-semibold tabular-nums text-sm text-slate-900">
                                                    {efecto.texto}
                                                </span>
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
    );
}
