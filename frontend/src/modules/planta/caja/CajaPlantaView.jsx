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
import { FIGMA_ICONS } from '../../../assets/figma';

export default function CajaPlantaView() {
    const {
        turno,
        loadingCaja,
        errorCaja,
        guardandoCaja,
        cargarCaja,
        gastos,
        choferes,
        movimientos,
        loadingMovimientos,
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
        registrarNuevoGasto,
        anularGastoExistente,
        cerrarTurnoConArqueo,
        loadingDigitales,
        loadingValidar,
        loadingRechazar,
        errorDigitales,
        loadingRutas,
        errorRutas,
        cargarRutas,
        loadingLiquidar
    } = useCajaPlanta();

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
            badge: 0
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

    const abrirModalGastoConGuard = () => {
        if (!loadingCaja && !errorCaja && turno.estado === 'ABIERTO') {
            setModalGastoOpen(true);
        } else {
            setNotificacion({
                tipo: 'alerta',
                titulo: 'Caja sin turno',
                mensaje: 'Es necesario abrir un turno real de caja antes de registrar un gasto.'
            });
        }
    };

    const abrirModalCierreConGuard = () => {
        if (!loadingCaja && !errorCaja && !guardandoCaja && turno.estado === 'ABIERTO') {
            setModalCierreOpen(true);
        } else {
            setNotificacion({
                tipo: 'alerta',
                titulo: 'Caja sin turno',
                mensaje: 'Abre un turno de caja antes de realizar el arqueo.'
            });
        }
    };

    const abrirModalAperturaConGuard = () => {
        if (!loadingCaja && !errorCaja) {
            setModalAperturaOpen(true);
        }
    };

    return (
        <div className="w-full space-y-[24px] pb-[48px] animate-in fade-in duration-150">
            {loadingCaja && (
                <p role="status" className="text-xs font-medium text-slate-600">
                    Consultando turno y gastos de caja...
                </p>
            )}
            {errorCaja && (
                <div role="alert" className="bg-rose-50 border border-rose-300 p-3 rounded-[8px] text-rose-900 text-xs font-medium flex items-center justify-between gap-3">
                    <span>{errorCaja}</span>
                    <button type="button" onClick={cargarCaja} className="font-semibold underline cursor-pointer shrink-0">
                        Reintentar
                    </button>
                </div>
            )}

            {/* 1. Header ejecutivo con 4 KPI cards y estado del turno */}
            <ResumenFinancieroHeader
                turno={turno}
                efectivoEnGaveta={efectivoEnGaveta}
                digitalVerificadoTotal={digitalVerificadoTotal}
                efectivoEnRuta={efectivoEnRuta}
                totalGastosTurno={totalGastosTurno}
                onOpenModalGasto={abrirModalGastoConGuard}
                onOpenModalCierre={abrirModalCierreConGuard}
                onOpenModalApertura={abrirModalAperturaConGuard}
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
                    onSeleccionarPedido={setPedidoSeleccionadoId}
                    onValidarPago={validarPago}
                    onRechazarPago={rechazarPago}
                    loadingValidar={loadingValidar}
                    loadingRechazar={loadingRechazar}
                    loadingDigitales={loadingDigitales}
                    errorDigitales={errorDigitales}
                />
            )}

            {tabActiva === 'choferes' && (
                <LiquidacionChoferesTab
                    choferes={choferes}
                    onLiquidarChofer={liquidarChofer}
                    loadingRutas={loadingRutas}
                    errorRutas={errorRutas}
                    onReintentar={cargarRutas}
                    loadingLiquidar={loadingLiquidar}
                />
            )}

            {tabActiva === 'gastos' && (
                <GastosCajaChicaTab
                    gastos={gastos}
                    totalGastosTurno={totalGastosTurno}
                    onOpenModalGasto={abrirModalGastoConGuard}
                    onAnularGasto={anularGastoExistente}
                    guardando={guardandoCaja}
                />
            )}

            {tabActiva === 'historial' && (
                <HistorialMovimientosTab
                    movimientos={movimientos}
                    loadingMovimientos={loadingMovimientos}
                />
            )}

            {/* 4. Modales del Ciclo de Vida Financiero */}
            <ModalAperturaTurno
                isOpen={modalAperturaOpen}
                onClose={() => setModalAperturaOpen(false)}
                onConfirmarApertura={abrirNuevoTurno}
                cajeroActual={turno.cajero}
                guardando={guardandoCaja}
            />

            <ModalGastoOperativo
                isOpen={modalGastoOpen}
                onClose={() => setModalGastoOpen(false)}
                onGuardarGasto={registrarNuevoGasto}
                efectivoEnGaveta={efectivoEnGaveta}
                guardando={guardandoCaja}
            />

            <ModalArqueoCierre
                isOpen={modalCierreOpen}
                onClose={() => setModalCierreOpen(false)}
                efectivoTeorico={efectivoEnGaveta}
                onConfirmarCierre={cerrarTurnoConArqueo}
                guardando={guardandoCaja}
            />
        </div>
    );
}
