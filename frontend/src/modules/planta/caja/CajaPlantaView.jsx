import React from 'react';
import {
    Smartphone,
    Truck,
    Receipt,
    History,
    CheckCircle2,
    X,
    AlertCircle
} from 'lucide-react';
import { useCajaPlanta } from './hooks/useCajaPlanta';
import ResumenFinancieroHeader from './components/ResumenFinancieroHeader';
import BandejaValidacionYape from './components/BandejaValidacionYape';
import LiquidacionChoferesTab from './components/LiquidacionChoferesTab';
import GastosCajaChicaTab from './components/GastosCajaChicaTab';
import HistorialMovimientosTab from './components/HistorialMovimientosTab';
import ModalAperturaTurno from './components/ModalAperturaTurno';
import ModalGastoOperativo from './components/ModalGastoOperativo';
import ModalArqueoCierre from './components/ModalArqueoCierre';

export default function CajaPlantaView() {
    const {
        turno,
        loadingCaja, errorCaja, guardandoCaja, cargarCaja,
        pedidos,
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
        cargarDigitales,
        loadingRutas,
        errorRutas,
        cargarRutas,
        loadingLiquidar,
    } = useCajaPlanta();

    return (
        <div className="max-w-7xl mx-auto space-y-5 sm:space-y-6 pb-12 animate-in fade-in duration-150">
            <div role="note" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-950">
                Turnos, validación digital, caja chica y liquidación de choferes consultan y registran directamente en PostgreSQL.
            </div>
            {loadingCaja && <p role="status" className="text-sm text-slate-600">Consultando turno y gastos de caja...</p>}
            {errorCaja && <div role="alert" className="bg-rose-50 border border-rose-300 p-3 rounded-lg text-rose-900 text-sm">{errorCaja} <button type="button" onClick={cargarCaja} className="underline ml-3">Reintentar</button></div>}
            {/* 1. Header ejecutivo con métricas de 3 números y estado del turno */}
            <ResumenFinancieroHeader
                turno={turno}
                efectivoEnGaveta={efectivoEnGaveta}
                digitalVerificadoTotal={digitalVerificadoTotal}
                efectivoEnRuta={efectivoEnRuta}
                totalGastosTurno={totalGastosTurno}
                onOpenModalGasto={() => {if (!loadingCaja && !errorCaja && turno.estado === 'ABIERTO') setModalGastoOpen(true); else setNotificacion({tipo:'alerta',titulo:'Caja sin turno',mensaje:'Es necesario abrir un turno real de caja antes de registrar un gasto.'});}}
                onOpenModalCierre={() => { if (!loadingCaja && !errorCaja && !guardandoCaja && turno.estado === 'ABIERTO') setModalCierreOpen(true); else setNotificacion({tipo:'alerta',titulo:'Caja sin turno',mensaje:'Abre un turno de caja antes de realizar el arqueo.'}); }}
                onOpenModalApertura={() => {if (!loadingCaja && !errorCaja) setModalAperturaOpen(true);}}
            />

            {/* Banner de Notificaciones Operativas Flotantes */}
            {notificacion && (
                <div
                    role="alert"
                    aria-live="polite"
                    className={`p-3.5 sm:p-4 rounded-xl flex items-center justify-between shadow-2xs border transition-all ${
                        notificacion.tipo === 'error'
                            ? 'bg-rose-50 border-rose-200/90 text-rose-950'
                            : notificacion.tipo === 'alerta'
                            ? 'bg-amber-50 border-amber-200/90 text-amber-950'
                            : 'bg-emerald-50 border-emerald-200/90 text-emerald-950'
                    }`}
                >
                    <div className="flex items-center gap-3 min-w-0">
                        <div
                            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                                notificacion.tipo === 'error'
                                    ? 'bg-rose-100 text-rose-800'
                                    : notificacion.tipo === 'alerta'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-100 text-emerald-800'
                            }`}
                        >
                            {notificacion.tipo === 'error' ? (
                                <X className="w-5 h-5 stroke-[2.5]" />
                            ) : notificacion.tipo === 'alerta' ? (
                                <AlertCircle className="w-5 h-5" />
                            ) : (
                                <CheckCircle2 className="w-5 h-5" />
                            )}
                        </div>
                        <div className="min-w-0">
                            <strong className="text-xs sm:text-sm font-black block truncate">
                                {notificacion.titulo}
                            </strong>
                            <p className="text-xs text-slate-700 font-medium mt-0.5 break-words">
                                {notificacion.mensaje}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setNotificacion(null)}
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-xs font-bold px-3 py-2 rounded-lg text-slate-700 hover:bg-black/5 active:scale-95 transition cursor-pointer shrink-0 ml-2"
                        aria-label="Cerrar notificación"
                    >
                        Cerrar
                    </button>
                </div>
            )}

            {/* 2. Pestañas de Trabajo con Scroll Horizontal Táctil (Segmented Control Anti-Wrap) */}
            <div className="relative">
                <nav
                    className="flex items-center gap-1.5 p-1.5 bg-slate-100/90 rounded-xl border border-slate-200/80 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory"
                    aria-label="Pestañas de operaciones de caja"
                >
                    {/* Tab 1: Digitales */}
                    <button
                        type="button"
                        onClick={() => setTabActiva('digitales')}
                        className={`min-h-[44px] px-3.5 sm:px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 snap-start select-none ${
                            tabActiva === 'digitales'
                                ? 'bg-white text-slate-900 shadow-2xs border border-slate-200/70'
                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                        }`}
                    >
                        <Smartphone className="w-4 h-4 text-purple-700 shrink-0" />
                        <span className="whitespace-nowrap">Validación Digital (Yape / Bancos)</span>
                        {yapePendientes.length > 0 && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black font-mono tabular-nums bg-purple-700 text-white">
                                {yapePendientes.length}
                            </span>
                        )}
                    </button>

                    {/* Tab 2: Choferes */}
                    <button
                        type="button"
                        onClick={() => setTabActiva('choferes')}
                        className={`min-h-[44px] px-3.5 sm:px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 snap-start select-none ${
                            tabActiva === 'choferes'
                                ? 'bg-white text-slate-900 shadow-2xs border border-slate-200/70'
                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                        }`}
                    >
                        <Truck className="w-4 h-4 text-amber-700 shrink-0" />
                        <span className="whitespace-nowrap">Liquidación de Choferes (Rutas)</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono tabular-nums bg-slate-200 text-slate-700">
                            {choferes.length} u.
                        </span>
                    </button>

                    {/* Tab 3: Gastos */}
                    <button
                        type="button"
                        onClick={() => setTabActiva('gastos')}
                        className={`min-h-[44px] px-3.5 sm:px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 snap-start select-none ${
                            tabActiva === 'gastos'
                                ? 'bg-white text-slate-900 shadow-2xs border border-slate-200/70'
                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                        }`}
                    >
                        <Receipt className="w-4 h-4 text-amber-700 shrink-0" />
                        <span className="whitespace-nowrap">Caja Chica (Gastos)</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono tabular-nums bg-slate-200 text-slate-700">
                            S/ {totalGastosTurno.toFixed(2)}
                        </span>
                    </button>

                    {/* Tab 4: Historial */}
                    <button
                        type="button"
                        onClick={() => setTabActiva('historial')}
                        className={`min-h-[44px] px-3.5 sm:px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 snap-start select-none ${
                            tabActiva === 'historial'
                                ? 'bg-white text-slate-900 shadow-2xs border border-slate-200/70'
                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                        }`}
                    >
                        <History className="w-4 h-4 text-slate-700 shrink-0" />
                        <span className="whitespace-nowrap">Historial y Auditoría</span>
                    </button>
                </nav>
            </div>

            {/* 3. Contenido Activo según Pestaña */}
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
                    onOpenModalGasto={() => {if (!loadingCaja && !errorCaja && turno.estado === 'ABIERTO') setModalGastoOpen(true); else setNotificacion({tipo:'alerta',titulo:'Caja sin turno',mensaje:'Es necesario abrir un turno real de caja antes de registrar un gasto.'});}}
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
