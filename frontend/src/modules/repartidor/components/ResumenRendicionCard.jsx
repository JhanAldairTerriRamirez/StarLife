import React, { useState } from 'react';
import { Copy, Check, ChevronDown, ChevronUp } from 'lucide-react';
import Button from '../../../components/ui/Button';
import { formatearSoles } from '../../../utils/formatters';
import {
    construirTextoRendicionWhatsApp,
    esMetodoEfectivo,
} from '../utils/rutaHelpers';

export default function ResumenRendicionCard({ rutaActiva }) {
    const [copiado, setCopiado] = useState(false);
    const [cobrosExpandidos, setCobrosExpandidos] = useState(false);

    if (!rutaActiva) return null;

    const r = rutaActiva.resumen || {};
    const llenosSobrantes = r.llenosSobrantes ?? 0;
    const vaciosRecogidos = r.vaciosRecogidos ?? 0;
    const mermasTotal = r.mermasTotal ?? 0;
    const totalRetornoCamion = llenosSobrantes + vaciosRecogidos;

    const paradasEfectivo = (rutaActiva.paradas || []).filter(
        (p) => p.estadoVisita === 'Visitado y Entregado' && esMetodoEfectivo(p.pago?.metodoPago)
    );

    const handleCopiar = async () => {
        const texto = construirTextoRendicionWhatsApp(rutaActiva);
        try {
            await navigator.clipboard.writeText(texto);
            setCopiado(true);
            setTimeout(() => setCopiado(false), 2000);
        } catch {
            // Fallback silente si no hay permisos de portapapeles
        }
    };

    const filasEnvases = [
        { label: 'Llenos sobrantes que retornan al camión', valor: llenosSobrantes, destacar: true },
        { label: 'Vacíos recogidos en canje (retornan a Planta)', valor: vaciosRecogidos, destacar: true },
        { label: 'Llenos cargados al salir de Planta', valor: r.bidonesCargadosSalida ?? 0 },
        { label: 'Llenos entregados en ruta', valor: r.llenosEntregados ?? 0 },
        { label: 'Envases nuevos vendidos (sin canje)', valor: r.nuevosEntregados ?? 0 },
        { label: 'Mermas reportadas en ruta', valor: mermasTotal },
    ];

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Bloque 1: Cuadre físico de envases */}
            <section className="bg-white border border-[#dfeafc] rounded-[18px] p-5 shadow-[0px_3px_12px_0px_rgba(96,151,227,0.06)] space-y-4">
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                        <h3 className="text-base font-bold text-[#0f172a] font-heading">
                            Cuadre Físico de Envases (20L)
                        </h3>
                        <p className="text-xs text-slate-500">
                            Conteo físico que entregas en Planta.
                        </p>
                    </div>
                    <div className="text-right shrink-0">
                        <span className="block text-xs font-semibold text-slate-500">Retornan en camión</span>
                        <span className="text-xl font-bold text-[#0369a1] tabular-nums">
                            {totalRetornoCamion} bidones
                        </span>
                    </div>
                </div>

                {mermasTotal > 0 && (
                    <div className="bg-rose-50/70 border border-rose-200/80 rounded-[10px] px-3 py-2 text-xs text-rose-900 tabular-nums">
                        Incluye aparte <strong>{mermasTotal}</strong> bidón(es) reportado(s) como merma en ruta para revisión en Planta.
                    </div>
                )}

                <dl className="divide-y divide-slate-100 text-sm">
                    {filasEnvases.map((fila) => (
                        <div key={fila.label} className="py-2.5 flex items-center justify-between gap-3">
                            <dt className="text-xs sm:text-sm text-slate-600">{fila.label}</dt>
                            <dd
                                className={`tabular-nums font-bold shrink-0 ${
                                    fila.destacar ? 'text-[#0369a1]' : 'text-[#0f172a]'
                                }`}
                            >
                                {fila.valor} bidones
                            </dd>
                        </div>
                    ))}
                </dl>
            </section>

            {/* Bloque 2: Cuadre de cobranza */}
            <section className="bg-white border border-[#dfeafc] rounded-[18px] p-5 shadow-[0px_3px_12px_0px_rgba(96,151,227,0.06)] flex flex-col justify-between gap-4">
                <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                        <div>
                            <h3 className="text-base font-bold text-[#0f172a] font-heading">
                                Efectivo a Entregar en Caja
                            </h3>
                            <p className="text-xs text-slate-500">
                                Dinero físico recaudado contraentrega.
                            </p>
                        </div>
                        <span className="text-2xl font-bold text-[#0b154a] tabular-nums shrink-0">
                            {formatearSoles(r.efectivoRecaudado)}
                        </span>
                    </div>

                    <div className="bg-slate-50 border border-slate-200/80 rounded-[12px] p-3 text-xs space-y-1.5 tabular-nums">
                        <div className="flex items-center justify-between text-slate-600">
                            <span>Ventas digitales (Yape / Plin / Transferencia):</span>
                            <strong className="text-slate-900">{formatearSoles(r.ventasDigitales)}</strong>
                        </div>
                        {r.ventasCredito > 0 && (
                            <div className="flex items-center justify-between text-slate-600">
                                <span>Ventas a Crédito (sin efectivo en ruta):</span>
                                <strong className="text-slate-900">{formatearSoles(r.ventasCredito)}</strong>
                            </div>
                        )}
                    </div>

                    {paradasEfectivo.length === 0 ? (
                        <p className="text-xs text-slate-500 py-1">
                            No registras cobros en efectivo en esta ruta.
                        </p>
                    ) : (
                        <div className="border border-slate-200/80 rounded-[12px] overflow-hidden">
                            <button
                                type="button"
                                onClick={() => setCobrosExpandidos((prev) => !prev)}
                                aria-expanded={cobrosExpandidos}
                                className="w-full min-h-[40px] px-3.5 py-2 bg-slate-50/70 hover:bg-slate-100/70 flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
                            >
                                <span className="tabular-nums">
                                    Detalle de cobros en efectivo ({paradasEfectivo.length})
                                </span>
                                {cobrosExpandidos ? (
                                    <ChevronUp className="size-4 text-slate-500 shrink-0" aria-hidden="true" />
                                ) : (
                                    <ChevronDown className="size-4 text-slate-500 shrink-0" aria-hidden="true" />
                                )}
                            </button>

                            {cobrosExpandidos && (
                                <div className="px-3.5 py-2 divide-y divide-slate-100 bg-white">
                                    {paradasEfectivo.map((p) => (
                                        <div
                                            key={p.idParada}
                                            className="flex items-center justify-between gap-2 text-xs py-2"
                                        >
                                            <span className="text-slate-700 truncate">
                                                <strong className="tabular-nums">{p.pedido.codigoPedido}</strong> · {p.cliente.razonSocial}
                                            </span>
                                            <span className="font-bold text-slate-900 tabular-nums shrink-0">
                                                {formatearSoles(p.cobranzaRealizada)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <Button
                    variant="secondary"
                    icon={copiado ? Check : Copy}
                    isFullWidth
                    onClick={handleCopiar}
                >
                    {copiado ? 'Resumen copiado al portapapeles' : 'Copiar Resumen para WhatsApp'}
                </Button>
            </section>
        </div>
    );
}
