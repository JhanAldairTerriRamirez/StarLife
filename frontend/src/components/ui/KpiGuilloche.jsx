import React from 'react';
import { FIGMA_ILLUS } from '../../assets/figma';

/**
 * KpiGuilloche: Ilustraciones vectoriales originales exportadas desde Figma para tarjetas KPI.
 * Conserva exactamente los tamaños, transformaciones e insets de Figma sin sustituir ni redibujar gráficos.
 */
export default function KpiGuilloche({ label = '', className = '' }) {
    const l = (label || '').toLowerCase();

    let type = 'caja_gaveta';

    if (l.includes('gaveta') || l.includes('físico') || l.includes('fisico')) {
        type = 'caja_gaveta';
    } else if (l.includes('digital') || l.includes('yape') || l.includes('plin') || l.includes('transfer')) {
        type = 'caja_digital';
    } else if (l.includes('efectivo en ruta') || l.includes('cobranza en ruta')) {
        type = 'caja_ruta';
    } else if (l.includes('egresos del turno')) {
        type = 'caja_egresos';
    } else if (l.includes('unidades en ruta') || l.includes('flota')) {
        type = 'despacho_unidades';
    } else if (l.includes('bidones en reparto') || l.includes('cargados en')) {
        type = 'despacho_bidones';
    } else if (l.includes('por rendir') || l.includes('por liquidar')) {
        type = 'despacho_cobranza';
    } else if (l.includes('liquidadas') || l.includes('completadas')) {
        type = 'despacho_liquidadas';
    } else if (l.includes('1. llenos') || l.includes('llenos en planta')) {
        type = 'inv_llenos';
    } else if (l.includes('2. vacíos') || l.includes('2. vacios') || l.includes('vacíos en patio') || l.includes('vacíos en planta')) {
        type = 'inv_vacios';
    } else if (l.includes('en ruta') || l.includes('camión')) {
        type = 'despacho_unidades';
    } else if (l.includes('3. en custodia') || l.includes('envases en clientes') || (l.includes('custodia') && l.includes('clientes'))) {
        type = 'inv_custodia';
    } else if (l.includes('merma') || l.includes('de baja')) {
        type = 'inv_mermas';
    } else if (l.includes('cartera')) {
        type = 'cli_cartera';
    } else if (l.includes('envases en custodia')) {
        type = 'cli_custodia';
    } else if (l.includes('crédito') || l.includes('credito') || l.includes('deuda')) {
        type = 'cli_credito';
    } else if (l.includes('inactiv')) {
        type = 'cli_inactivos';
    } else if (l.includes('facturación') || l.includes('facturacion')) {
        type = 'rep_facturacion';
    } else if (l.includes('egresos de planta')) {
        type = 'rep_egresos';
    } else if (l.includes('margen')) {
        type = 'rep_margen';
    } else if (l.includes('retorno')) {
        type = 'rep_retorno';
    } else if (l.includes('despacho total')) {
        type = 'rep_despacho';
    } else if (l.includes('ticket')) {
        type = 'rep_ticket';
    }

    return (
        <div
            className={`relative shrink-0 pointer-events-none select-none ${className}`}
            aria-hidden="true"
            data-testid="kpi-illustration"
        >
            {type === 'caja_gaveta' && (
                <div className="h-[80px] relative w-[99px]">
                    <div
                        className="absolute flex inset-[4.59%_-5.84%_20.42%_1.01%] items-center justify-center"
                        style={{ containerType: 'size' }}
                    >
                        <div className="flex-none h-[47.9px] w-[96.2px] rotate-[-7.15deg] skew-x-[1.79deg]">
                            <div className="relative size-full">
                                <div className="absolute inset-[-31.45%_-18.81%_-43.82%_-18.81%]">
                                    <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.cashNote} />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {type === 'caja_digital' && (
                <div className="h-[80px] relative w-[122px]">
                    <div className="absolute inset-[1.25%_18.61%]">
                        <div className="absolute inset-[-19.7%_-23.95%_-27.4%_-23.98%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.digitalPayment} />
                        </div>
                    </div>
                </div>
            )}

            {type === 'caja_ruta' && (
                <div className="h-[80px] relative w-[126px]">
                    <div className="absolute inset-[1.25%_7.36%]">
                        <div className="absolute inset-[-19.57%_-16.97%_-27.31%_-17.03%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.routePouch} />
                        </div>
                    </div>
                </div>
            )}

            {type === 'caja_egresos' && (
                <div className="h-[80px] relative w-[113px]">
                    <div className="absolute inset-[1.25%_10.82%]">
                        <div className="absolute inset-[-19.73%_-20.68%_-27.35%_-20.71%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.expenseReceipt} />
                        </div>
                    </div>
                </div>
            )}

            {type === 'despacho_unidades' && (
                <div className="h-[80px] relative w-[126px]">
                    <div className="absolute inset-[12.7%_0.79%]">
                        <div className="absolute inset-[-25.48%_-14.68%_-35.53%_-14.68%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.activeTruck} />
                        </div>
                    </div>
                </div>
            )}

            {type === 'despacho_bidones' && (
                <div className="h-[80px] relative w-[121px]">
                    <div className="absolute inset-[1.25%_15.33%]">
                        <div className="absolute inset-[-19.62%_-21.82%_-27.31%_-21.82%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.deliveryTrolley} />
                        </div>
                    </div>
                </div>
            )}

            {type === 'despacho_cobranza' && (
                <div className="h-[80px] relative w-[126px]">
                    <div className="absolute inset-[14.71%_0.79%]">
                        <div className="absolute inset-[-26.93%_-14.68%_-37.56%_-14.68%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.settlementCashbox} />
                        </div>
                    </div>
                </div>
            )}

            {type === 'despacho_liquidadas' && (
                <div className="h-[80px] relative w-[83px]">
                    <div className="absolute inset-[20.48%_1.2%]">
                        <div className="absolute inset-[-32.2%_-22.48%_-44.9%_-22.48%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.completedRoute} />
                        </div>
                    </div>
                </div>
            )}

            {type === 'inv_llenos' && (
                <div className="h-[80px] relative w-[106px]">
                    <div className="absolute inset-[1.25%_25.3%]">
                        <div className="absolute inset-[-19.65%_-35.01%_-27.35%_-35.01%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.fullPlantJug} />
                        </div>
                    </div>
                </div>
            )}

            {type === 'inv_vacios' && (
                <div className="h-[80px] relative w-[107px]">
                    <div className="absolute inset-[43.12%_0.93%_16.25%_0.93%]">
                        <div className="absolute inset-[-0.79%_-0.24%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.rackRear} />
                        </div>
                    </div>
                    <div className="absolute inset-[7.5%_57.01%_24.06%_11.21%]">
                        <div className="absolute inset-[-0.47%_-0.75%_-0.39%_-0.75%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.emptyJug} />
                        </div>
                    </div>
                    <div className="absolute inset-[5.63%_12.62%_25.94%_55.61%]">
                        <div className="absolute inset-[-0.47%_-0.75%_-0.39%_-0.75%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.emptyJug} />
                        </div>
                    </div>
                    <div className="absolute inset-[57.5%_0.93%_5.62%_0.93%]">
                        <div className="absolute inset-[-0.86%_-0.24%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.rackFront} />
                        </div>
                    </div>
                </div>
            )}

            {type === 'inv_custodia' && (
                <div className="h-[80px] relative w-[89px]">
                    <div className="absolute inset-[10.45%_3.1%]">
                        <div className="absolute inset-[-0.43%_-0.27%_-0.36%_-0.27%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.shopStructure} />
                        </div>
                    </div>
                    <div className="absolute inset-[16.5%_1.12%_60.29%_1.12%]">
                        <div className="absolute inset-[-1.45%_-0.31%_-1.23%_-0.31%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.stripedAwning} />
                        </div>
                    </div>
                    <div className="absolute inset-[63.18%_21.37%_11%_45.06%]">
                        <div className="absolute inset-[-1.1%_-0.76%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.doorstepJugs} />
                        </div>
                    </div>
                </div>
            )}

            {type === 'inv_mermas' && (
                <div className="h-[80px] relative w-[107px]">
                    <div className="absolute inset-[10.87%_15.55%_20.35%_0.93%]">
                        <div className="absolute inset-[-0.49%_0_-0.49%_-0.3%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.brokenBottle} />
                        </div>
                    </div>
                    <div className="absolute inset-[54.72%_0.93%_24.34%_81.7%]">
                        <div className="absolute inset-[0_-1.33%_-1.48%_0]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.fallenCap} />
                        </div>
                    </div>
                    <div className="absolute inset-[75.66%_22.36%_10.87%_48.64%]">
                        <div className="absolute inset-[-2.11%_-0.73%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.lostWater} />
                        </div>
                    </div>
                </div>
            )}

            {type === 'cli_cartera' && (
                <div className="h-[80px] relative w-[120px]">
                    <div className="absolute inset-[11.85%_0.83%]">
                        <div className="absolute inset-[-24.9%_-15.4%_-34.76%_-15.42%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.clientAddressBook} />
                        </div>
                    </div>
                </div>
            )}

            {type === 'cli_custodia' && (
                <div className="h-[80px] relative w-[110px]">
                    <div className="absolute inset-[8.94%_0.91%]">
                        <div className="absolute inset-[-23.13%_-16.87%_-32.3%_-16.87%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.protectedJugs} />
                        </div>
                    </div>
                </div>
            )}

            {type === 'cli_credito' && (
                <div className="h-[80px] relative w-[126px]">
                    <div className="absolute inset-[1.25%_5.93%]">
                        <div className="absolute inset-[-19.56%_-16.39%_-27.2%_-16.42%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.pendingInvoice} />
                        </div>
                    </div>
                </div>
            )}

            {type === 'cli_inactivos' && (
                <div className="h-[80px] relative w-[126px]">
                    <div className="absolute inset-[1.25%_2.29%]">
                        <div className="absolute inset-[-19.61%_-15.17%_-27.22%_-15.15%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.inactiveCalendar} />
                        </div>
                    </div>
                </div>
            )}

            {type === 'rep_facturacion' && (
                <div className="h-[76px] relative w-[160px]">
                    <div className="absolute inset-[1.32%_2.85%]">
                        <div className="absolute inset-[-20.62%_-12.11%_-28.76%_-12.11%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.netBillingLedger} />
                        </div>
                    </div>
                </div>
            )}

            {type === 'rep_egresos' && (
                <div className="h-[76px] relative w-[160px]">
                    <div className="absolute inset-[1.32%_11.97%]">
                        <div className="absolute inset-[-0.37%_-0.22%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.utilityBills} />
                        </div>
                    </div>
                    <div className="absolute inset-[2.04%_24.61%_9.25%_32.15%]">
                        <div className="absolute inset-[-0.44%_-0.43%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.calculatorBody} />
                        </div>
                    </div>
                </div>
            )}

            {type === 'rep_margen' && (
                <div className="h-[76px] relative w-[160px]">
                    <div className="absolute inset-[1.32%_12.77%]">
                        <div className="absolute inset-[-20.66%_-15.35%_-28.77%_-15.35%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.operatingBalance} />
                        </div>
                    </div>
                </div>
            )}

            {type === 'rep_retorno' && (
                <div className="h-[76px] relative w-[160px]">
                    <div className="absolute inset-[1.32%_25.79%]">
                        <div className="absolute inset-[-0.38%_-0.37%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.returnArrows} />
                        </div>
                    </div>
                    <div className="absolute inset-[8.12%_34.52%_14.25%_35.08%]">
                        <div className="absolute inset-[-0.39%_-0.64%_-0.53%_-0.64%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.returnJug} />
                        </div>
                    </div>
                </div>
            )}

            {type === 'rep_despacho' && (
                <div className="h-[76px] relative w-[160px]">
                    <div className="absolute inset-[1.32%_33.11%_4.77%_12.11%]">
                        <div className="absolute inset-[-0.36%_-0.3%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.warehouse} />
                        </div>
                    </div>
                    <div className="absolute inset-[33.77%_17.36%_1.32%_49.18%]">
                        <div className="absolute inset-[-0.48%_-0.44%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.sealedJugCrates} />
                        </div>
                    </div>
                    <div className="absolute inset-[35.84%_12.11%_39.3%_70.83%]">
                        <div className="absolute inset-[-1.5%_-1.04%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.dispatchArrow} />
                        </div>
                    </div>
                </div>
            )}

            {type === 'rep_ticket' && (
                <div className="h-[76px] relative w-[160px]">
                    <div className="absolute inset-[1.32%_34.16%_76.31%_31.12%]">
                        <div className="absolute inset-[-1.77%_-0.49%_-1.77%_-0.54%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.printerPaperRoll} />
                        </div>
                    </div>
                    <div className="absolute inset-[16.33%_22.85%_1.32%_22.85%]">
                        <div className="absolute inset-[-0.52%_-0.38%_-0.53%_-0.38%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.printerHousing} />
                        </div>
                    </div>
                    <div className="absolute inset-[7.1%_37.24%_18.62%_34.26%]">
                        <div className="absolute inset-[-0.53%_-0.66%]">
                            <img alt="" className="block max-w-none size-full" src={FIGMA_ILLUS.emergingReceipt} />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
