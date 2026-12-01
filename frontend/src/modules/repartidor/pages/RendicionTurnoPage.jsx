import React, { useState, useMemo } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { CheckCircle2, AlertTriangle, ArrowLeft, Truck } from 'lucide-react';
import Button from '../../../components/ui/Button';
import StatusBadge from '../../../components/ui/StatusBadge';
import EmptyState from '../../../components/ui/EmptyState';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import BannerErrorLogistica from '../components/BannerErrorLogistica';
import BannerModoPreview from '../components/BannerModoPreview';
import SelectorRutaDia from '../components/SelectorRutaDia';
import ResumenRendicionCard from '../components/ResumenRendicionCard';
import { formatearFechaCorta } from '../../../utils/formatters';
import { obtenerBadgeRutaConIcono, obtenerBadgeVisitaConIcono } from '../utils/estadoBadges';

export default function RendicionTurnoPage() {
    const navigate = useNavigate();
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
        completarRuta,
    } = useOutletContext();

    const [confirmarCierreOpen, setConfirmarCierreOpen] = useState(false);

    const incidencias = useMemo(() => {
        if (!rutaActiva) return [];
        return (rutaActiva.paradas || []).filter(
            (p) => p.estadoVisita !== 'Pendiente' && p.estadoVisita !== 'Visitado y Entregado'
        );
    }, [rutaActiva]);

    const mermasLista = useMemo(() => {
        if (!rutaActiva) return [];
        const items = [];
        for (const p of rutaActiva.paradas || []) {
            for (const m of p.mermas || []) {
                items.push({
                    ...m,
                    codigoPedido: p.pedido.codigoPedido,
                    razonSocial: p.cliente.razonSocial,
                });
            }
        }
        return items;
    }, [rutaActiva]);

    const totalMermasBidones = useMemo(
        () => mermasLista.reduce((acc, m) => acc + Number(m.cantidadDeteriorada || 0), 0),
        [mermasLista]
    );

    if (loading && !rutaActiva) {
        return (
            <div className="bg-white border border-[#dfeafc] rounded-[20px] p-10 flex flex-col items-center justify-center gap-3">
                <div className="size-8 rounded-full border-4 border-sky-100 border-t-[#0369a1] animate-spin" />
                <p className="text-sm font-medium text-slate-600">Cargando resumen de rendición...</p>
            </div>
        );
    }

    if (error && !rutaActiva) {
        return (
            <div className="bg-white border border-rose-200 rounded-[20px] p-8">
                <EmptyState
                    variant="guide"
                    title="No se pudo obtener tu rendición"
                    description={error}
                    action={
                        <Button variant="primary" onClick={recargar}>
                            Reintentar
                        </Button>
                    }
                />
            </div>
        );
    }

    if (!rutaActiva) {
        return (
            <div className="bg-white border border-[#dfeafc] rounded-[20px] p-8">
                <EmptyState
                    variant="guide"
                    title="Sin ruta activa para rendir"
                    description="No tienes hojas de ruta registradas en este momento."
                    action={
                        <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate('/reparto')}>
                            Volver a Ruta del Turno
                        </Button>
                    }
                />
            </div>
        );
    }

    const badge = obtenerBadgeRutaConIcono(rutaActiva.estadoRuta);
    const pendientes = rutaActiva.resumen?.paradasPendientes || 0;
    const totalIncidenciasYMermas = incidencias.length + mermasLista.length;

    const handleConfirmarCompletar = async () => {
        if (accionEnCurso || bloqueoPorIncertidumbre) return;
        setConfirmarCierreOpen(false);
        try {
            await completarRuta(rutaActiva.idHojaRuta);
        } catch {
            // El estado de error/incertidumbre se renderiza en BannerErrorLogistica
        }
    };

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

            {/* Cabecera de Pre-liquidación + Estado/Acción de Cierre integrados arriba */}
            <section className="bg-white border border-[#dfeafc] rounded-[20px] p-4 sm:p-5 shadow-[0px_3px_12px_0px_rgba(96,151,227,0.08)] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] bg-[#f0f9ff] border border-[#bae6fd] text-xs font-bold text-[#0369a1]">
                                <Truck className="size-3.5" aria-hidden="true" />
                                <span>{rutaActiva.codigoRuta}</span>
                            </span>
                            <StatusBadge variant={badge.variant} icon={badge.icon}>
                                {badge.label}
                            </StatusBadge>
                            <span className="text-xs font-semibold text-slate-500">
                                Turno {rutaActiva.turnoDespacho} ·{' '}
                                {/^\d{4}-\d{2}-\d{2}$/.test(String(rutaActiva.fechaDespacho || ''))
                                    ? formatearFechaCorta(`${rutaActiva.fechaDespacho}T12:00:00`)
                                    : rutaActiva.fechaDespacho}
                            </span>
                        </div>
                        <h2 className="text-lg sm:text-xl font-bold text-[#0f172a] font-heading">
                            Resumen y cierre de ruta
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-600">
                            Unidad <strong className="text-slate-900">{rutaActiva.vehiculo?.placaRodaje || 'Sin placa'}</strong> · Control de entregas, bidones y efectivo para entregar en planta.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Button
                            variant="secondary"
                            icon={ArrowLeft}
                            onClick={() => navigate('/reparto')}
                            disabled={Boolean(accionEnCurso)}
                        >
                            Volver a la ruta
                        </Button>
                    </div>
                </div>

                {/* Cierre de Jornada en Campo (visible inmediatamente sin bajar al fondo) */}
                {rutaActiva.estadoRuta === 'Planificada' && (
                    <div className="bg-slate-50 border border-slate-200 rounded-[14px] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <p className="text-xs sm:text-sm text-slate-600">
                            Esta ruta está pendiente de salida. Inicia el recorrido para comenzar a registrar tus entregas.
                        </p>
                        <Button variant="primary" onClick={() => navigate('/reparto')} className="shrink-0">
                            Ir a iniciar ruta
                        </Button>
                    </div>
                )}

                {rutaActiva.estadoRuta === 'En Despacho' && (
                    <div
                        className={`rounded-[14px] p-3.5 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            pendientes > 0
                                ? 'bg-amber-50/80 border-amber-200'
                                : 'bg-sky-50/80 border-sky-200'
                        }`}
                    >
                        <div className="space-y-0.5 min-w-0">
                            <h3 className="text-sm sm:text-base font-bold text-[#0f172a] font-heading">
                                Cierre de ruta en campo
                            </h3>
                            {pendientes > 0 ? (
                                <p className="text-xs sm:text-sm text-amber-900 flex items-center gap-1.5">
                                    <AlertTriangle className="size-4 shrink-0 text-amber-700" aria-hidden="true" />
                                    <span>
                                        {pendientes === 1 ? 'Queda' : 'Quedan'} <strong className="tabular-nums">{pendientes}</strong> {pendientes === 1 ? 'parada pendiente' : 'paradas pendientes'} por atender antes de finalizar la ruta.
                                    </span>
                                </p>
                            ) : (
                                <p className="text-xs sm:text-sm text-slate-700">
                                    Todas las entregas fueron atendidas. Confirma el cierre al llegar a planta para liquidar en Caja.
                                </p>
                            )}
                        </div>

                        {pendientes > 0 ? (
                            <Button
                                variant="secondary"
                                onClick={() => navigate('/reparto')}
                                disabled={Boolean(accionEnCurso)}
                                className="shrink-0"
                            >
                                Completar paradas pendientes
                            </Button>
                        ) : (
                            <Button
                                variant="primary"
                                icon={CheckCircle2}
                                onClick={() => {
                                    if (!accionEnCurso && !bloqueoPorIncertidumbre) setConfirmarCierreOpen(true);
                                }}
                                disabled={Boolean(accionEnCurso) || bloqueoPorIncertidumbre}
                                className="shrink-0"
                            >
                                {accionEnCurso === 'completar' ? 'Finalizando...' : 'Finalizar reparto'}
                            </Button>
                        )}
                    </div>
                )}

                {rutaActiva.estadoRuta === 'Completada' && (
                    <div className="flex items-start gap-3 text-sm text-amber-950 bg-amber-50 border border-amber-200 rounded-[12px] p-3.5">
                        <CheckCircle2 className="size-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                            <p className="font-bold">Ruta completada</p>
                            <p className="text-xs text-amber-900 mt-0.5">
                                Entrega el efectivo recaudado en Caja y los envases en planta para completar la liquidación.
                            </p>
                        </div>
                    </div>
                )}

                {rutaActiva.estadoRuta === 'Liquidada' && (
                    <div className="flex items-start gap-3 text-sm text-emerald-950 bg-emerald-50 border border-emerald-200 rounded-[12px] p-3.5">
                        <CheckCircle2 className="size-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                            <p className="font-bold">Ruta liquidada</p>
                            <p className="text-xs text-emerald-900 mt-0.5">
                                Tu cierre de ruta ya fue validado e ingresado en Caja.
                            </p>
                        </div>
                    </div>
                )}

                <SelectorRutaDia
                    rutas={rutas}
                    idRutaActiva={rutaActiva.idHojaRuta}
                    onSeleccionarRuta={seleccionarRuta}
                    disabled={Boolean(accionEnCurso) || bloqueoPorIncertidumbre}
                />
            </section>

            {/* Resumen Cuadre Físico y Efectivo */}
            <ResumenRendicionCard rutaActiva={rutaActiva} />

            {/* Incidencias y Mermas Reportadas */}
            {totalIncidenciasYMermas === 0 ? (
                <section className="bg-white border border-[#dfeafc] rounded-[14px] px-4 py-3 shadow-[0px_2px_8px_rgba(96,151,227,0.05)] flex items-center gap-2.5 text-xs sm:text-sm text-slate-600">
                    <CheckCircle2 className="size-4 text-emerald-600 shrink-0" aria-hidden="true" />
                    <span>
                        <strong className="text-slate-800">Novedades de la ruta:</strong> No se registraron entregas fallidas ni envases dañados.
                    </span>
                </section>
            ) : (
                <section className="bg-white border border-[#dfeafc] rounded-[18px] p-5 shadow-[0px_3px_12px_0px_rgba(96,151,227,0.06)] space-y-4">
                    <h3 className="text-base font-bold text-[#0f172a] font-heading">
                        Novedades de la ruta · {totalIncidenciasYMermas}
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {incidencias.length > 0 && (
                            <div className="border border-slate-200 rounded-[12px] p-3.5 space-y-2.5">
                                <p className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                                    Paradas no entregadas · {incidencias.length}
                                </p>
                                <ul className="space-y-2 text-xs">
                                    {incidencias.map((p) => {
                                        const b = obtenerBadgeVisitaConIcono(p.estadoVisita);
                                        return (
                                            <li
                                                key={p.idParada}
                                                className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 last:border-b-0 last:pb-0"
                                            >
                                                <span className="text-slate-800 truncate">
                                                    <strong>{p.pedido.codigoPedido}</strong> · {p.cliente.razonSocial}
                                                </span>
                                                <StatusBadge variant={b.variant} icon={b.icon}>
                                                    {b.label}
                                                </StatusBadge>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        )}

                        {mermasLista.length > 0 && (
                            <div className="border border-rose-200/80 bg-rose-50/30 rounded-[12px] p-3.5 space-y-2.5">
                                <p className="text-xs font-bold text-rose-800 uppercase tracking-wide tabular-nums">
                                    Envases dañados · {totalMermasBidones} {totalMermasBidones === 1 ? 'bidón' : 'bidones'}
                                </p>
                                <ul className="space-y-2 text-xs">
                                    {mermasLista.map((m, idx) => (
                                        <li
                                            key={m.idMerma ?? `${m.codigoPedido}-${idx}`}
                                            className="pb-2 border-b border-rose-100 last:border-b-0 last:pb-0 space-y-0.5"
                                        >
                                            <div className="flex items-center justify-between gap-2 font-semibold text-slate-900">
                                                <span>
                                                    {m.codigoPedido} · {m.tipoFallaRotura}
                                                </span>
                                                <span className="text-rose-700 tabular-nums">
                                                    {m.cantidadDeteriorada} {Number(m.cantidadDeteriorada) === 1 ? 'bidón' : 'bidones'}
                                                </span>
                                            </div>
                                            <p className="text-slate-600">{m.motivoBaja}</p>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                </section>
            )}

            <ConfirmDialog
                isOpen={confirmarCierreOpen && !accionEnCurso && !bloqueoPorIncertidumbre}
                onClose={() => {
                    if (!accionEnCurso) setConfirmarCierreOpen(false);
                }}
                onConfirm={handleConfirmarCompletar}
                title="Finalizar reparto en campo"
                message={`Se cerrarán las modificaciones de paradas para la ruta ${rutaActiva.codigoRuta} y pasará a estado "Completada" para su liquidación oficial en Planta. ¿Confirmas el cierre?`}
                confirmLabel="Sí, Finalizar Reparto"
                cancelLabel="Revisar"
            />
        </div>
    );
}
