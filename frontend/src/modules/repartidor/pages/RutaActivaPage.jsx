import React, { useState, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Search, Banknote, ChevronLeft, ChevronRight } from 'lucide-react';
import MetricStrip from '../../../components/ui/MetricStrip';
import EmptyState from '../../../components/ui/EmptyState';
import Button from '../../../components/ui/Button';
import BannerErrorLogistica from '../components/BannerErrorLogistica';
import BannerModoPreview from '../components/BannerModoPreview';
import CabeceraRutaCard from '../components/CabeceraRutaCard';
import ResumenRutaCompacto from '../components/ResumenRutaCompacto';
import TarjetaParadaRuta from '../components/TarjetaParadaRuta';
import ModalResultadoParada from '../components/ModalResultadoParada';
import { formatearSoles } from '../../../utils/formatters';
import { esMetodoEfectivo } from '../utils/rutaHelpers';

const TABS_ESTADO_PARADA = [
    { id: 'pendientes', label: 'Pendientes' },
    { id: 'atendidas', label: 'Atendidas' },
    { id: 'todas', label: 'Todas' },
];

export default function RutaActivaPage() {
    const {
        rutas,
        rutaActiva,
        seleccionarRuta,
        loading,
        error,
        errorOperacion,
        bloqueoPorIncertidumbre,
        modoLocal,
        motivoLocal,
        reiniciarDemo,
        accionEnCurso,
        recargar,
        consultarEstadoReal,
        reintentarUltimaAccion,
        limpiarErrorOperacion,
        iniciarRuta,
        registrarResultadoParada,
    } = useOutletContext();

    const [filtro, setFiltro] = useState('pendientes');
    const [soloEfectivo, setSoloEfectivo] = useState(false);
    const [busqueda, setBusqueda] = useState('');
    const [paradaModalId, setParadaModalId] = useState(null);

    const paradas = rutaActiva?.paradas || [];
    const paradaModal = useMemo(
        () => paradas.find((p) => p.idParada === paradaModalId) || null,
        [paradas, paradaModalId]
    );

    const conteos = useMemo(() => {
        const baseEstado = paradas.filter((p) => {
            if (filtro === 'pendientes') return p.estadoVisita === 'Pendiente';
            if (filtro === 'atendidas') return p.estadoVisita !== 'Pendiente';
            return true;
        });

        return {
            pendientes: paradas.filter((p) => p.estadoVisita === 'Pendiente').length,
            atendidas: paradas.filter((p) => p.estadoVisita !== 'Pendiente').length,
            todas: paradas.length,
            efectivoEnTab: baseEstado.filter((p) => esMetodoEfectivo(p.pago?.metodoPago)).length,
        };
    }, [paradas, filtro]);

    const paradasFiltradas = useMemo(() => {
        const q = busqueda.trim().toLowerCase();
        return paradas.filter((p) => {
            if (filtro === 'pendientes' && p.estadoVisita !== 'Pendiente') return false;
            if (filtro === 'atendidas' && p.estadoVisita === 'Pendiente') return false;
            if (soloEfectivo && !esMetodoEfectivo(p.pago?.metodoPago)) return false;

            if (!q) return true;
            return (
                p.pedido.codigoPedido.toLowerCase().includes(q) ||
                p.cliente.razonSocial.toLowerCase().includes(q) ||
                p.cliente.contactoEncargado.toLowerCase().includes(q) ||
                p.cliente.numeroDocumento.toLowerCase().includes(q) ||
                p.direccion.direccionTexto.toLowerCase().includes(q) ||
                p.direccion.distrito.toLowerCase().includes(q)
            );
        });
    }, [paradas, filtro, soloEfectivo, busqueda]);

    const metrics = useMemo(() => {
        if (!rutaActiva) return [];
        const r = rutaActiva.resumen || {};
        return [
            {
                label: 'Paradas pendientes',
                value: `${r.paradasPendientes ?? 0} de ${r.totalParadas ?? 0}`,
                subtext: `${r.paradasEntregadas ?? 0} entregas completadas`,
            },
            {
                label: 'Bidones en reparto',
                value: `${r.llenosSobrantes ?? 0} llenos`,
                subtext: `Salida de planta: ${r.bidonesCargadosSalida ?? 0} llenos`,
            },
            {
                label: 'Retorno envases',
                value: `${r.vaciosRecogidos ?? 0} vacíos`,
                subtext:
                    (r.nuevosEntregados ?? 0) > 0
                        ? `Incluye ${r.nuevosEntregados} nuevos vendidos`
                        : 'Canje 1×1 recogido en ruta',
            },
            {
                label: 'Efectivo en ruta',
                value: formatearSoles(r.efectivoRecaudado ?? 0),
                subtext: 'Cobranza física a rendir en Caja',
            },
        ];
    }, [rutaActiva]);

    const handleConfirmarParada = async (idParada, payload) => {
        const actualizada = await registrarResultadoParada(idParada, payload);
        if (actualizada) {
            setParadaModalId(null);
        }
        return actualizada;
    };

    const guardandoModal = Boolean(paradaModal && accionEnCurso === `parada-${paradaModal.idParada}`);

    if (loading && !rutaActiva) {
        return (
            <div className="bg-white border border-[#dfeafc] rounded-[20px] p-10 flex flex-col items-center justify-center gap-3">
                <div className="size-8 rounded-full border-4 border-sky-100 border-t-[#0369a1] animate-spin" />
                <p className="text-sm font-medium text-slate-600">Cargando tu hoja de ruta...</p>
            </div>
        );
    }

    if (error && !rutaActiva) {
        return (
            <div className="bg-white border border-rose-200 rounded-[20px] p-8">
                <EmptyState
                    variant="guide"
                    title="No se pudo conectar con Logística"
                    description={error}
                    action={
                        <Button variant="primary" onClick={recargar}>
                            Reintentar conexión
                        </Button>
                    }
                />
            </div>
        );
    }

    if (!rutaActiva) {
        return (
            <div className="bg-white border border-[#dfeafc] rounded-[20px] p-8 space-y-4">
                {errorOperacion && (
                    <BannerErrorLogistica
                        errorOperacion={errorOperacion}
                        cargando={loading}
                        onConsultarEstadoReal={consultarEstadoReal}
                        onReintentar={reintentarUltimaAccion}
                        onDescartar={limpiarErrorOperacion}
                    />
                )}
                <EmptyState
                    variant="guide"
                    title="No tienes rutas asignadas por ahora"
                    description="Cuando el supervisor de Planta programe tu hoja de ruta y asigne los pedidos del turno, aparecerán aquí automáticamente."
                    action={
                        <Button variant="secondary" onClick={recargar}>
                            Actualizar
                        </Button>
                    }
                />
            </div>
        );
    }

    const puedeOperar = rutaActiva.estadoRuta === 'En Despacho';
    const tieneFiltrosExtra = soloEfectivo || busqueda.trim().length > 0;

    return (
        <div className="space-y-4 sm:space-y-5">
            {modoLocal && (
                <BannerModoPreview motivoLocal={motivoLocal} onReiniciar={reiniciarDemo} />
            )}
            {errorOperacion && (
                <BannerErrorLogistica
                    errorOperacion={errorOperacion}
                    cargando={loading || Boolean(accionEnCurso)}
                    onConsultarEstadoReal={consultarEstadoReal}
                    onReintentar={reintentarUltimaAccion}
                    onDescartar={limpiarErrorOperacion}
                />
            )}

            <CabeceraRutaCard
                rutas={rutas}
                rutaActiva={rutaActiva}
                onSeleccionarRuta={seleccionarRuta}
                onIniciarRuta={iniciarRuta}
                onRecargar={recargar}
                accionEnCurso={accionEnCurso}
                bloqueadoIncertidumbre={bloqueoPorIncertidumbre}
                loading={loading}
            />

            {/* En móvil (<640px) franja 2x2 compacta; desde sm+ tarjetas completas MetricStrip */}
            <ResumenRutaCompacto metrics={metrics} />
            <div className="hidden sm:block">
                <MetricStrip metrics={metrics} />
            </div>

            {/* Filtros, buscador y lista de paradas */}
            <section className="bg-white border border-[#dfeafc] rounded-[18px] p-4 shadow-[0px_2px_8px_rgba(96,151,227,0.06)] space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filtrar paradas por estado">
                            {TABS_ESTADO_PARADA.map((tab) => {
                                const activo = filtro === tab.id;
                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={activo}
                                        onClick={() => setFiltro(tab.id)}
                                        className={`min-h-[36px] px-3 py-1.5 rounded-[8px] text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                                            activo
                                                ? 'bg-[#0369a1] text-white border-[#0369a1]'
                                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                        }`}
                                    >
                                        {tab.label} ({conteos[tab.id]})
                                    </button>
                                );
                            })}
                        </div>

                        <button
                            type="button"
                            aria-pressed={soloEfectivo}
                            onClick={() => setSoloEfectivo((prev) => !prev)}
                            className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-[8px] text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                                soloEfectivo
                                    ? 'bg-sky-50 text-[#0369a1] border-[#0369a1]'
                                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                            }`}
                        >
                            <Banknote className="size-3.5 shrink-0" aria-hidden="true" />
                            <span>Solo efectivo ({conteos.efectivoEnTab})</span>
                        </button>
                    </div>

                    <div className="relative w-full lg:w-72">
                        <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            type="search"
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                            placeholder="Buscar pedido, cliente o dirección..."
                            className="w-full min-h-[40px] pl-9 pr-3 rounded-[10px] border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700"
                        />
                    </div>
                </div>

                {paradasFiltradas.length === 0 ? (
                    <div className="py-8">
                        <EmptyState
                            type={filtro === 'pendientes' && !tieneFiltrosExtra && conteos.pendientes === 0 ? 'document-check' : 'guide'}
                            title={
                                filtro === 'pendientes' && !tieneFiltrosExtra && conteos.pendientes === 0
                                    ? 'Todas las paradas han sido atendidas'
                                    : 'No hay paradas que coincidan con el filtro'
                            }
                            description={
                                filtro === 'pendientes' && !tieneFiltrosExtra && conteos.pendientes === 0
                                    ? 'Pasa a la sección Mi Rendición para verificar tu cuadre de envases y efectivo antes de finalizar la ruta.'
                                    : 'Prueba cambiando el filtro de estado, desactivando Solo efectivo o limpiando la búsqueda.'
                            }
                            action={
                                tieneFiltrosExtra ? (
                                    <Button
                                        variant="secondary"
                                        onClick={() => {
                                            setSoloEfectivo(false);
                                            setBusqueda('');
                                        }}
                                    >
                                        Limpiar filtros
                                    </Button>
                                ) : null
                            }
                        />
                    </div>
                ) : (
                    <>
                        {/* Móvil (<md): carrusel horizontal con snap + hint de deslizamiento */}
                        <div className="md:hidden relative">
                            {/* Gradiente fade en el borde derecho — indica que hay más contenido */}
                            {paradasFiltradas.length > 1 && (
                                <div
                                    className="pointer-events-none absolute right-0 top-0 h-full w-10 z-10"
                                    style={{ background: 'linear-gradient(to left, rgba(248,250,252,0.90) 0%, transparent 100%)' }}
                                    aria-hidden="true"
                                />
                            )}
                            <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 -mx-4 px-4 scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                                {paradasFiltradas.map((parada) => (
                                    <div key={parada.idParada} className="snap-start shrink-0 w-[85vw] max-w-[380px]">
                                        <TarjetaParadaRuta
                                            parada={parada}
                                            estadoRuta={rutaActiva.estadoRuta}
                                            puedeOperar={puedeOperar}
                                            deshabilitado={Boolean(accionEnCurso) || bloqueoPorIncertidumbre}
                                            onAtenderParada={(p) => {
                                                if (!accionEnCurso && !bloqueoPorIncertidumbre) {
                                                    limpiarErrorOperacion();
                                                    setParadaModalId(p.idParada);
                                                }
                                            }}
                                        />
                                    </div>
                                ))}
                            </div>
                            {/* Texto de pista — solo si hay más de una parada */}
                            {paradasFiltradas.length > 1 && (
                                <div
                                    className="flex items-center justify-center gap-1.5 mt-1.5 text-xs text-slate-400 font-medium select-none"
                                    aria-hidden="true"
                                >
                                    <ChevronLeft className="size-3.5" />
                                    <span>Desliza para ver más paradas</span>
                                    <ChevronRight className="size-3.5" />
                                </div>
                            )}
                        </div>

                        {/* Tablet / Desktop (≥md): grilla 2 columnas original */}
                        <div className="hidden md:grid md:grid-cols-2 gap-4">
                            {paradasFiltradas.map((parada) => (
                                <TarjetaParadaRuta
                                    key={parada.idParada}
                                    parada={parada}
                                    estadoRuta={rutaActiva.estadoRuta}
                                    puedeOperar={puedeOperar}
                                    deshabilitado={Boolean(accionEnCurso) || bloqueoPorIncertidumbre}
                                    onAtenderParada={(p) => {
                                        if (!accionEnCurso && !bloqueoPorIncertidumbre) {
                                            limpiarErrorOperacion();
                                            setParadaModalId(p.idParada);
                                        }
                                    }}
                                />
                            ))}
                        </div>
                    </>
                )}
            </section>

            <ModalResultadoParada
                parada={paradaModal}
                isOpen={Boolean(paradaModal)}
                onClose={() => {
                    if (!guardandoModal) {
                        limpiarErrorOperacion();
                        setParadaModalId(null);
                    }
                }}
                onConfirmar={handleConfirmarParada}
                guardando={guardandoModal}
                bloqueadoIncertidumbre={bloqueoPorIncertidumbre}
                errorOperacion={errorOperacion}
                onConsultarEstadoReal={consultarEstadoReal}
                onReintentarError={reintentarUltimaAccion}
                onDescartarError={limpiarErrorOperacion}
                consultandoEstado={loading}
            />
        </div>
    );
}
