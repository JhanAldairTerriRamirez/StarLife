import React from 'react';
import { CheckCircle2, X, AlertCircle } from 'lucide-react';
import { useCajaPlanta } from './hooks/useCajaPlanta';
import ResumenFinancieroHeader from './components/ResumenFinancieroHeader';
import BandejaValidacionYape from './components/BandejaValidacionYape';
import LiquidacionChoferesTab from './components/LiquidacionChoferesTab';
import GastosCajaChicaTab from './components/GastosCajaChicaTab';
import HistorialMovimientosTab from './components/HistorialMovimientosTab';
import ModalAperturaTurno from './components/ModalAperturaTurno';
import ModalGastoOperativo from './components/ModalGastoOperativo';
import ModalArqueoCierre from './components/ModalArqueoCierre';
import CajaSkeleton from './components/CajaSkeleton';
import { FIGMA_ICONS } from '../../../assets/figma';

export default function CajaPlantaView() {
    const {
        cajeroNombre,
        puedeResolverIncidencias,
        turno,
        pedidos,
        gastos,
        choferes,
        incidencias,
        movimientos,
        cargandoInicial,
        guardando,
        tabActiva,
        setTabActiva,
        notificacion,
        setNotificacion,
        efectivoEnGaveta,
        digitalVerificadoTotal,
        efectivoEnRuta,
        totalGastosTurno,
        yapePendientes,
        yapeValidados,
        pedidoSeleccionado,
        setPedidoSeleccionadoId,
        modalAperturaOpen,
        setModalAperturaOpen,
        modalGastoOpen,
        setModalGastoOpen,
        modalCierreOpen,
        setModalCierreOpen,
        abrirNuevoTurno,
        validarPago,
        rechazarPago,
        liquidarChofer,
        resolverIncidencia,
        registrarNuevoGasto,
        anularGasto,
        cerrarTurnoConArqueo
    } = useCajaPlanta();

    if (cargandoInicial) {
        return <CajaSkeleton />;
    }

    const rutasPorLiquidarCount = choferes.filter((c) => c.puedeLiquidar).length;
    const tabs = [
        {
            id: 'digitales',
            label: 'Validación digital',
            iconSrc: FIGMA_ICONS.tabDigital,
            badge: yapePendientes.length
        },
        {
            id: 'choferes',
            label: 'Liquidación de choferes',
            iconSrc: FIGMA_ICONS.tabChoferes,
            badge: rutasPorLiquidarCount
        },
        {
            id: 'gastos',
            label: 'Caja chica',
            iconSrc: FIGMA_ICONS.tabCajaChica,
            badge: 0
        },
        {
            id: 'historial',
            label: 'Historial y auditoría',
            iconSrc: FIGMA_ICONS.tabHistorial,
            badge: 0
        }
    ];

    return (
        <div className="w-full space-y-[24px] pb-[48px] animate-in fade-in duration-150">
            {/* 1. Header ejecutivo con 4 KPI cards y estado del turno */}
            <ResumenFinancieroHeader
                turno={turno}
                efectivoEnGaveta={efectivoEnGaveta}
                digitalVerificadoTotal={digitalVerificadoTotal}
                efectivoEnRuta={efectivoEnRuta}
                totalGastosTurno={totalGastosTurno}
                onOpenModalGasto={() => setModalGastoOpen(true)}
                onOpenModalCierre={() => setModalCierreOpen(true)}
                onOpenModalApertura={() => setModalAperturaOpen(true)}
            />

            {/* Banner de Notificaciones Operativas */}
            {notificacion && (
                <div
                    role="alert"
                    aria-live="polite"
                    className={`p-3 rounded-[8px] flex items-center justify-between border transition-all ${
                        notificacion.tipo === 'error'
                            ? 'bg-rose-50 border-rose-200 text-rose-950'
                            : notificacion.tipo === 'alerta'
                            ? 'bg-amber-50 border-amber-200 text-amber-950'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    }`}
                >
                    <div className="flex items-center gap-3 min-w-0">
                        <div
                            className={`w-8 h-8 rounded-[8px] flex items-center justify-center shrink-0 ${
                                notificacion.tipo === 'error'
                                    ? 'bg-rose-100 text-rose-800'
                                    : notificacion.tipo === 'alerta'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-100 text-emerald-800'
                            }`}
                        >
                            {notificacion.tipo === 'error' ? (
                                <X className="w-4 h-4 stroke-[2.5]" />
                            ) : notificacion.tipo === 'alerta' ? (
                                <AlertCircle className="w-4 h-4" />
                            ) : (
                                <CheckCircle2 className="w-4 h-4" />
                            )}
                        </div>
                        <div className="min-w-0">
                            <strong className="text-xs font-bold block truncate">
                                {notificacion.titulo}
                            </strong>
                            <p className="text-xs text-slate-700 font-normal mt-0.5">
                                {notificacion.mensaje}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setNotificacion(null)}
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-xs font-semibold px-3 py-1.5 rounded-[6px] text-slate-700 hover:bg-black/5 transition cursor-pointer shrink-0 ml-2 border border-slate-200/60 shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]"
                        aria-label="Cerrar notificación"
                    >
                        Cerrar
                    </button>
                </div>
            )}

            {/* 2. Pestañas estilo píldora Figma */}
            <div className="relative">
                <div
                    className="inline-flex h-[36px] items-center justify-start rounded-[999px] bg-[#f1f5f9] p-[4px] border border-[rgba(226,232,240,0.8)] overflow-x-auto max-w-full shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] gap-[4px]"
                    role="tablist"
                    aria-label="Pestañas de operaciones de caja"
                >
                    {tabs.map((t) => {
                        const isActive = tabActiva === t.id;
                        return (
                            <button
                                key={t.id}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                onClick={() => setTabActiva(t.id)}
                                className={`inline-flex items-center justify-center whitespace-nowrap rounded-[999px] px-[12px] py-[4px] text-[12px] leading-[16px] transition-all duration-150 cursor-pointer select-none gap-[8px] ${
                                    isActive
                                        ? 'bg-white text-[#020617] font-semibold shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] border border-[rgba(226,232,240,0.8)]'
                                        : 'text-[#475569] hover:text-[#0f172a] hover:bg-white/60 font-medium border border-transparent'
                                }`}
                            >
                                <img src={t.iconSrc} alt="" className="size-[14px] shrink-0" aria-hidden="true" />
                                <span>{t.label}</span>
                                {t.badge > 0 && (
                                    <span className="px-[6px] rounded-[6px] text-[11px] leading-[16.5px] font-semibold tabular-nums bg-[#f59e0b] text-white shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                                        {t.badge}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* 3. Contenido Activo */}
            {tabActiva === 'digitales' && (
                <BandejaValidacionYape
                    pedidosPendientes={yapePendientes}
                    pedidosValidados={yapeValidados}
                    pedidoSeleccionado={pedidoSeleccionado}
                    turnoAbierto={turno.estado === 'ABIERTO'}
                    guardando={guardando}
                    onSeleccionarPedido={setPedidoSeleccionadoId}
                    onValidarPago={validarPago}
                    onRechazarPago={rechazarPago}
                />
            )}

            {tabActiva === 'choferes' && (
                <LiquidacionChoferesTab
                    choferes={choferes}
                    incidencias={incidencias}
                    turnoAbierto={turno.estado === 'ABIERTO'}
                    puedeResolverIncidencias={puedeResolverIncidencias}
                    onLiquidarChofer={liquidarChofer}
                    onResolverIncidencia={resolverIncidencia}
                    guardando={guardando}
                />
            )}

            {tabActiva === 'gastos' && (
                <GastosCajaChicaTab
                    gastos={gastos}
                    totalGastosTurno={totalGastosTurno}
                    turnoAbierto={turno.estado === 'ABIERTO'}
                    onOpenModalGasto={() => setModalGastoOpen(true)}
                    onAnularGasto={anularGasto}
                    guardando={guardando}
                />
            )}

            {tabActiva === 'historial' && (
                <HistorialMovimientosTab
                    movimientosBackend={movimientos}
                    pedidos={pedidos}
                    gastos={gastos}
                    choferes={choferes}
                />
            )}

            {/* 4. Modales del Ciclo de Vida Financiero */}
            <ModalAperturaTurno
                isOpen={modalAperturaOpen}
                onClose={() => setModalAperturaOpen(false)}
                onConfirmarApertura={abrirNuevoTurno}
                cajeroNombre={cajeroNombre}
                guardando={guardando}
            />

            <ModalGastoOperativo
                isOpen={modalGastoOpen}
                onClose={() => setModalGastoOpen(false)}
                onGuardarGasto={registrarNuevoGasto}
                efectivoEnGaveta={efectivoEnGaveta}
                guardando={guardando}
            />

            <ModalArqueoCierre
                isOpen={modalCierreOpen}
                onClose={() => setModalCierreOpen(false)}
                efectivoTeorico={efectivoEnGaveta}
                onConfirmarCierre={cerrarTurnoConArqueo}
            />
        </div>
    );
}
