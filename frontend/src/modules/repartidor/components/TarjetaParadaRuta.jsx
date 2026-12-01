import React, { useState } from 'react';
import {
    MapPin,
    Navigation,
    Phone,
    MessageCircle,
    Clock,
    PackageCheck,
    AlertCircle,
    ChevronDown,
    ChevronUp,
} from 'lucide-react';
import Button from '../../../components/ui/Button';
import StatusBadge from '../../../components/ui/StatusBadge';
import { formatearSoles, formatearBidones, formatearRangoHorarioAproximado } from '../../../utils/formatters';
import {
    construirUrlMaps,
    construirUrlWaze,
    construirUrlWhatsApp,
    esMetodoEfectivo,
    esMetodoCredito,
} from '../utils/rutaHelpers';
import { obtenerBadgeVisitaConIcono, obtenerBadgePagoConIcono } from '../utils/estadoBadges';

export default function TarjetaParadaRuta({
    parada,
    estadoRuta,
    puedeOperar,
    onAtenderParada,
    deshabilitado = false,
}) {
    const { pedido, cliente, direccion, pago, intercambioEnvases, mermas } = parada;
    const badgeVisita = obtenerBadgeVisitaConIcono(parada.estadoVisita);
    const badgePago = obtenerBadgePagoConIcono(pago);

    const urlMaps = construirUrlMaps(direccion);
    const urlWaze = construirUrlWaze(direccion);
    const urlWhatsApp = construirUrlWhatsApp(parada);

    const esPendiente = parada.estadoVisita === 'Pendiente';
    const esEntregado = parada.estadoVisita === 'Visitado y Entregado';

    // Las paradas atendidas inician compactas y permiten desplegar el detalle completo en 1 toque
    const [detalleExpandido, setDetalleExpandido] = useState(false);
    const mostrarDetalleCompleto = esPendiente || detalleExpandido;

    const totalMermas = (mermas || []).reduce((s, m) => s + Number(m.cantidadDeteriorada || 0), 0);
    const totalRegistrosMerma = Array.isArray(mermas) ? mermas.length : 0;

    return (
        <article
            className={`bg-white border rounded-[18px] p-4 sm:p-5 shadow-[0px_1px_3px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-3.5 transition-colors ${
                esEntregado
                    ? 'border-emerald-200/90 bg-emerald-50/15'
                    : esPendiente
                    ? 'border-[#dce5ef] hover:border-sky-300'
                    : 'border-amber-200/90 bg-amber-50/15'
            }`}
        >
            <div className="space-y-3">
                {/* Fila superior: Orden, Código Pedido, Hora y Estado */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                        <span className="inline-flex items-center justify-center size-7 rounded-[8px] bg-[#0f172a] text-white text-xs font-bold tabular-nums shrink-0">
                            {parada.numeroOrdenVisita}
                        </span>
                        <span className="text-sm font-bold text-[#0f172a] tabular-nums">
                            {pedido.codigoPedido}
                        </span>
                        {(parada.horaVisitaReal || parada.horaEstimadaLlegada) && (
                            <span className="inline-flex items-center gap-1 text-xs text-slate-500 tabular-nums">
                                <Clock className="size-3.5 text-slate-400" aria-hidden="true" />
                                {parada.horaVisitaReal
                                    ? `Atendido ${parada.horaVisitaReal}`
                                    : `Aprox. ${formatearRangoHorarioAproximado(parada.horaEstimadaLlegada)}`}
                            </span>
                        )}
                    </div>
                    <StatusBadge variant={badgeVisita.variant} icon={badgeVisita.icon}>
                        {badgeVisita.label}
                    </StatusBadge>
                </div>

                {/* Identidad del cliente */}
                <div>
                    <h3 className="text-base font-bold text-[#0f172a] leading-snug">
                        {cliente.razonSocial}
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                        {cliente.contactoEncargado ? (
                            <span>Encargado: <strong className="font-semibold text-slate-800">{cliente.contactoEncargado}</strong></span>
                        ) : null}
                        {cliente.contactoEncargado && direccion.distrito ? ' · ' : ''}
                        {!mostrarDetalleCompleto ? direccion.distrito : null}
                        {mostrarDetalleCompleto && (
                            <span className="text-slate-500">
                                {cliente.contactoEncargado ? ' · ' : ''}
                                {cliente.tipoDocumento}:{' '}
                                <span className="font-medium text-slate-700 tabular-nums">
                                    {cliente.numeroDocumento || '—'}
                                </span>
                            </span>
                        )}
                    </p>
                </div>

                {/* Detalle operativo completo (siempre abierto en Pendientes; desplegable en Atendidas) */}
                {mostrarDetalleCompleto && (
                    <>
                        {/* Dirección y botones de navegación / contacto */}
                        <div className="bg-slate-50/80 border border-slate-200/80 rounded-[12px] p-3 space-y-2.5">
                            <div className="flex items-start gap-2">
                                <MapPin className="size-4 text-[#0369a1] shrink-0 mt-0.5" aria-hidden="true" />
                                <div className="min-w-0 text-xs">
                                    <p className="font-semibold text-slate-800 leading-snug">
                                        {direccion.direccionTexto}
                                    </p>
                                    {direccion.referencia && (
                                        <p className="text-slate-500 mt-0.5">Ref: {direccion.referencia}</p>
                                    )}
                                    <p className="text-slate-500 mt-0.5 font-medium">{direccion.distrito}</p>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 pt-1">
                                <a
                                    href={urlMaps}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1.5 rounded-[8px] bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-sky-50 hover:text-[#0369a1] hover:border-sky-200 transition-colors"
                                >
                                    <Navigation className="size-3.5" aria-hidden="true" />
                                    <span>Maps</span>
                                </a>
                                <a
                                    href={urlWaze}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1.5 rounded-[8px] bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-sky-50 hover:text-[#0369a1] hover:border-sky-200 transition-colors"
                                >
                                    <Navigation className="size-3.5" aria-hidden="true" />
                                    <span>Waze</span>
                                </a>
                                {cliente.telefono && (
                                    <a
                                        href={`tel:${cliente.telefono}`}
                                        className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1.5 rounded-[8px] bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                                    >
                                        <Phone className="size-3.5" aria-hidden="true" />
                                        <span className="tabular-nums">{cliente.telefono}</span>
                                    </a>
                                )}
                                {urlWhatsApp && (
                                    <a
                                        href={urlWhatsApp}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1.5 rounded-[8px] bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors"
                                    >
                                        <MessageCircle className="size-3.5" aria-hidden="true" />
                                        <span>WhatsApp</span>
                                    </a>
                                )}
                            </div>
                        </div>

                        {/* Detalle de productos, custodia y cobranza */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div className="border border-slate-200/80 rounded-[12px] p-3 space-y-1.5 bg-white">
                                <p className="font-semibold text-slate-500 uppercase tracking-wide text-xs">
                                    Carga a entregar
                                </p>
                                <div className="space-y-1">
                                    {pedido.items.map((item) => (
                                        <p key={item.idDetalle} className="font-semibold text-slate-900 tabular-nums">
                                            {item.cantidad} × {item.nombreProducto}
                                        </p>
                                    ))}
                                </div>
                                <p className="text-slate-600 pt-0.5 tabular-nums">
                                    Envases prestados cliente:{' '}
                                    <strong className="text-slate-800">
                                        {formatearBidones(cliente.saldoEnvasesCustodia)}
                                    </strong>
                                </p>
                            </div>

                            <div className="border border-slate-200/80 rounded-[12px] p-3 space-y-1.5 bg-white">
                                <p className="font-semibold text-slate-500 uppercase tracking-wide text-xs">
                                    Pago y Cobranza
                                </p>
                                <p className="text-base font-bold text-[#0f172a] tabular-nums">
                                    {formatearSoles(pedido.montoTotal)}
                                </p>
                                <StatusBadge variant={badgePago.variant} icon={badgePago.icon}>
                                    {badgePago.label}
                                </StatusBadge>
                                {!esMetodoEfectivo(pago?.metodoPago) && !esMetodoCredito(pago?.metodoPago) && pago?.codigoOperacion && (
                                    <p className="text-xs text-slate-500 tabular-nums">
                                        Op: {pago.codigoOperacion}
                                    </p>
                                )}
                            </div>
                        </div>

                        {pedido.observaciones && (
                            <div className="flex items-start gap-2 text-xs text-slate-700 bg-sky-50/70 border border-sky-200/80 rounded-[10px] px-3 py-2">
                                <AlertCircle className="size-3.5 text-sky-700 shrink-0 mt-0.5" aria-hidden="true" />
                                <span>
                                    <strong>Nota del pedido:</strong> {pedido.observaciones}
                                </span>
                            </div>
                        )}
                    </>
                )}

                {/* Resumen de resultado registrado */}
                {esEntregado && (
                    <div className="bg-emerald-50/80 border border-emerald-200 rounded-[10px] px-3 py-2 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2 tabular-nums">
                        <span>
                            Canje: <strong>{pedido.llenosRecargas} llenos</strong> ·{' '}
                            <strong>{intercambioEnvases?.bidonesRecibidosVacios ?? 0} vacíos</strong> recogidos
                            {totalMermas > 0 && (
                                <> · <strong className="text-rose-700">{totalMermas} merma(s)</strong></>
                            )}
                        </span>
                        <span className="font-bold">
                            Cobrado en mano: {formatearSoles(parada.cobranzaRealizada)}
                        </span>
                    </div>
                )}

                {!esPendiente && !esEntregado && !mostrarDetalleCompleto && (
                    <div className="bg-amber-50/80 border border-amber-200 rounded-[10px] px-3 py-2 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2 tabular-nums">
                        <span>
                            Pedido ({pedido.llenosRecargas} recargas) · {badgePago.label}
                            {totalMermas > 0 && (
                                <> · <strong className="text-rose-700">{totalMermas} merma(s)</strong></>
                            )}
                        </span>
                        <span className="font-bold">{formatearSoles(pedido.montoTotal)}</span>
                    </div>
                )}

                {totalMermas > 0 && !esEntregado && (esPendiente || mostrarDetalleCompleto) && (
                    <div className="bg-rose-50/75 border border-rose-200 rounded-[10px] px-3 py-2 text-xs text-rose-900 tabular-nums">
                        Mermas registradas:{' '}
                        <strong>
                            {totalRegistrosMerma} registro(s) · {totalMermas} bidón(es)
                        </strong>
                        {totalRegistrosMerma > 1 ? ' (se conservarán en solo lectura)' : ''}
                    </div>
                )}
            </div>

            {/* Pie de acciones */}
            {esPendiente ? (
                puedeOperar ? (
                    <div className="pt-1">
                        <Button
                            variant="primary"
                            icon={PackageCheck}
                            isFullWidth
                            disabled={deshabilitado}
                            onClick={() => onAtenderParada(parada)}
                        >
                            Atender Parada
                        </Button>
                    </div>
                ) : estadoRuta === 'Planificada' ? (
                    <p className="text-xs text-slate-500 text-center pt-1 border-t border-slate-100">
                        Pulsa <strong>Iniciar Ruta</strong> arriba para registrar esta parada.
                    </p>
                ) : null
            ) : (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button
                        variant="secondary"
                        icon={detalleExpandido ? ChevronUp : ChevronDown}
                        onClick={() => setDetalleExpandido((prev) => !prev)}
                        className={puedeOperar ? 'flex-1 sm:flex-none' : 'w-full'}
                    >
                        {detalleExpandido ? 'Ocultar detalle' : 'Ver detalle'}
                    </Button>
                    {puedeOperar && (
                        <Button
                            variant="secondary"
                            icon={PackageCheck}
                            disabled={deshabilitado}
                            onClick={() => onAtenderParada(parada)}
                            className="flex-1"
                        >
                            Corregir Registro
                        </Button>
                    )}
                </div>
            )}
        </article>
    );
}
