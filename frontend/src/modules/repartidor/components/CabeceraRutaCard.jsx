import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Truck, Play, RefreshCw, ArrowRight, CheckCircle2, Info } from 'lucide-react';
import Button from '../../../components/ui/Button';
import StatusBadge from '../../../components/ui/StatusBadge';
import SelectorRutaDia from './SelectorRutaDia';
import { obtenerBadgeRutaConIcono } from '../utils/estadoBadges';

export default function CabeceraRutaCard({
    rutas = [],
    rutaActiva,
    onSeleccionarRuta,
    onIniciarRuta,
    onRecargar,
    accionEnCurso,
    bloqueadoIncertidumbre = false,
    loading,
}) {
    const navigate = useNavigate();

    if (!rutaActiva) return null;

    const badge = obtenerBadgeRutaConIcono(rutaActiva.estadoRuta);
    const { vehiculo, resumen } = rutaActiva;
    const capacidad = vehiculo?.capacidadBidones || 0;
    const ocupacionPct =
        capacidad > 0 ? Math.min(100, Math.round((rutaActiva.bidonesCargadosSalida / capacidad) * 100)) : 0;

    return (
        <section className="bg-white border border-[#dfeafc] rounded-[20px] p-4 sm:p-5 shadow-[0px_3px_12px_0px_rgba(96,151,227,0.08)] space-y-3.5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] bg-[#f0f9ff] border border-[#bae6fd] text-xs font-bold text-[#0369a1]">
                            <Truck className="size-3.5" aria-hidden="true" />
                            <span>{rutaActiva.codigoRuta}</span>
                        </span>
                        <StatusBadge variant={badge.variant} icon={badge.icon}>
                            {badge.label}
                        </StatusBadge>
                        <span className="text-xs font-semibold text-slate-500">
                            Turno {rutaActiva.turnoDespacho} · {rutaActiva.fechaDespacho}
                        </span>
                    </div>

                    <h2 className="text-lg sm:text-xl font-bold text-[#0f172a] font-heading tracking-tight">
                        {rutaActiva.zonaDistritos}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                        <span>
                            Unidad:{' '}
                            <strong className="font-semibold text-slate-900">
                                {vehiculo?.placaRodaje || 'Sin placa'}
                            </strong>
                            {vehiculo?.marcaModelo ? ` (${vehiculo.marcaModelo})` : ''}
                        </span>
                        <span className="tabular-nums">
                            Carga asignada:{' '}
                            <strong className="font-semibold text-slate-900">
                                {rutaActiva.bidonesCargadosSalida}
                            </strong>
                            {capacidad > 0 ? ` / ${capacidad} bidones (${ocupacionPct}%)` : ' bidones'}
                        </span>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <Button
                        variant="secondary"
                        icon={RefreshCw}
                        onClick={onRecargar}
                        disabled={loading || Boolean(accionEnCurso)}
                    >
                        Actualizar
                    </Button>

                    {rutaActiva.estadoRuta === 'Planificada' && (
                        <Button
                            variant="primary"
                            icon={Play}
                            onClick={() => onIniciarRuta(rutaActiva.idHojaRuta)}
                            disabled={Boolean(accionEnCurso) || bloqueadoIncertidumbre}
                        >
                            {accionEnCurso === 'iniciar' ? 'Iniciando...' : 'Iniciar Ruta'}
                        </Button>
                    )}

                    {rutaActiva.estadoRuta === 'En Despacho' && resumen?.paradasPendientes === 0 && (
                        <Button
                            variant="primary"
                            icon={ArrowRight}
                            onClick={() => navigate('/reparto/rendicion')}
                            disabled={Boolean(accionEnCurso)}
                        >
                            Ir a Mi Rendición
                        </Button>
                    )}

                    {(rutaActiva.estadoRuta === 'Completada' || rutaActiva.estadoRuta === 'Liquidada') && (
                        <Button
                            variant="secondary"
                            icon={CheckCircle2}
                            onClick={() => navigate('/reparto/rendicion')}
                            disabled={Boolean(accionEnCurso)}
                        >
                            Ver Rendición
                        </Button>
                    )}
                </div>
            </div>

            {rutaActiva.estadoRuta === 'Planificada' && (
                <div className="bg-sky-50/90 border border-sky-200 rounded-[12px] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-sky-950">
                    <Info className="size-4 text-[#0369a1] shrink-0 mt-0.5" aria-hidden="true" />
                    <p>
                        <strong>Tu ruta está planificada y lista en Planta.</strong> Verifica tus{' '}
                        <strong className="tabular-nums">{rutaActiva.bidonesCargadosSalida}</strong> bidones cargados y
                        pulsa <strong>Iniciar Ruta</strong> al salir para habilitar el registro de paradas.
                    </p>
                </div>
            )}

            <SelectorRutaDia
                rutas={rutas}
                idRutaActiva={rutaActiva.idHojaRuta}
                onSeleccionarRuta={onSeleccionarRuta}
                disabled={Boolean(accionEnCurso) || bloqueadoIncertidumbre}
            />
        </section>
    );
}
