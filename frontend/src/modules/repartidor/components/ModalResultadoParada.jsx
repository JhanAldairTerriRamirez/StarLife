import React, { useState, useEffect, useRef } from 'react';
import { Minus, Plus, AlertTriangle, Calculator, ChevronDown, ChevronUp, ExternalLink, Receipt } from 'lucide-react';
import ModalDialog from '../../../components/ui/ModalDialog';
import Button from '../../../components/ui/Button';
import InputField from '../../../components/ui/InputField';
import BannerErrorLogistica from './BannerErrorLogistica';
import { formatearSoles, formatearBidones } from '../../../utils/formatters';
import {
    ESTADOS_VISITA_OPCIONES,
    TIPOS_FALLA_ROTURA,
    esMetodoEfectivo,
    esMetodoCredito,
} from '../utils/rutaHelpers';

export default function ModalResultadoParada({
    parada,
    isOpen,
    onClose,
    onConfirmar,
    guardando = false,
    bloqueadoIncertidumbre = false,
    errorOperacion = null,
    onConsultarEstadoReal = null,
    onReintentarError = null,
    onDescartarError = null,
    consultandoEstado = false,
}) {
    const [estadoVisita, setEstadoVisita] = useState('Visitado y Entregado');
    const [vaciosInput, setVaciosInput] = useState('0');
    const [cobranzaRealizada, setCobranzaRealizada] = useState('0');
    const [mostrarVuelto, setMostrarVuelto] = useState(false);
    const [efectivoRecibidoCliente, setEfectivoRecibidoCliente] = useState('');
    const [confirmarDigitalPendiente, setConfirmarDigitalPendiente] = useState(false);

    // Subformulario de merma en ruta (campos obligatorios en tabla registro_merma)
    const [tieneMerma, setTieneMerma] = useState(false);
    const [cantidadDeteriorada, setCantidadDeteriorada] = useState('1');
    const [tipoFallaRotura, setTipoFallaRotura] = useState(TIPOS_FALLA_ROTURA[0]);
    const [tipoContenidoMerma, setTipoContenidoMerma] = useState('Vacío');
    const [motivoBaja, setMotivoBaja] = useState('');
    const [errorEnvio, setErrorEnvio] = useState(null);
    const enviandoRef = useRef(false);

    useEffect(() => {
        setErrorEnvio(null);
        if (!isOpen) {
            enviandoRef.current = false;
        }
    }, [isOpen, parada?.idParada]);

    useEffect(() => {
        if (!parada) return;
        const esPendiente = parada.estadoVisita === 'Pendiente';
        setEstadoVisita(esPendiente ? 'Visitado y Entregado' : parada.estadoVisita);

        const defaultVacios = esPendiente
            ? parada.pedido?.llenosRecargas || 0
            : parada.intercambioEnvases?.bidonesRecibidosVacios ?? 0;
        setVaciosInput(String(defaultVacios));

        const metodo = parada.pago?.metodoPago || 'Efectivo';
        const defaultCobro = esMetodoEfectivo(metodo)
            ? esPendiente
                ? parada.pedido?.montoTotal || 0
                : parada.cobranzaRealizada || 0
            : 0;
        setCobranzaRealizada(String(defaultCobro));
        setMostrarVuelto(false);
        setEfectivoRecibidoCliente('');
        setConfirmarDigitalPendiente(false);

        const mermasExistentes = Array.isArray(parada.mermas) ? parada.mermas : [];
        if (mermasExistentes.length === 1) {
            const mermaPrevia = mermasExistentes[0];
            setTieneMerma(true);
            setCantidadDeteriorada(String(mermaPrevia.cantidadDeteriorada));
            setTipoFallaRotura(mermaPrevia.tipoFallaRotura || TIPOS_FALLA_ROTURA[0]);
            setTipoContenidoMerma(mermaPrevia.tipoContenido || 'Vacío');
            setMotivoBaja(mermaPrevia.motivoBaja || '');
        } else {
            // Si hay 0 o más de 1 merma, nunca pre-cargar la primera como si fuera única
            setTieneMerma(false);
            setCantidadDeteriorada('1');
            setTipoFallaRotura(TIPOS_FALLA_ROTURA[0]);
            setTipoContenidoMerma('Vacío');
            setMotivoBaja('');
        }
    }, [
        isOpen,
        parada?.idParada,
        parada?.estadoVisita,
        parada?.intercambioEnvases?.bidonesRecibidosVacios,
        parada?.cobranzaRealizada,
        parada?.mermas?.length,
    ]);

    if (!parada) return null;

    const { pedido, cliente, pago } = parada;
    const metodoPago = pago?.metodoPago || 'Efectivo';
    const esEfectivo = esMetodoEfectivo(metodoPago);
    const esCredito = esMetodoCredito(metodoPago);
    const esDigitalSinValidar = !esEfectivo && !esCredito && pago?.estadoPago !== 'Validado';
    const pagoRechazado = pago?.estadoPago === 'Rechazado';

    const llenosRecargas = pedido?.llenosRecargas || 0;
    const nuevosComprados = pedido?.envasesNuevosComprados || 0;
    const vaciosRecibidos = Math.max(0, Math.min(500, parseInt(vaciosInput, 10) || 0));
    const diferenciaCanje = llenosRecargas - (vaciosRecibidos + nuevosComprados);

    const custodiaPreviaAplicada =
        parada.estadoVisita === 'Visitado y Entregado'
            ? parada.intercambioEnvases?.diferenciaCanje ?? 0
            : 0;
    const saldoBruto = cliente.saldoEnvasesCustodia + (diferenciaCanje - custodiaPreviaAplicada);
    const saldoCustodiaFinal = Math.max(0, saldoBruto);
    const excedenteEnvases = saldoBruto < 0 ? Math.abs(saldoBruto) : 0;
    const custodiaNegativa = false;

    const montoCobrarNum = parseFloat(cobranzaRealizada) || 0;
    const totalPedidoNum = Number(pedido?.montoTotal || 0);
    const difiereTotalPedido = esEfectivo && Math.abs(montoCobrarNum - totalPedidoNum) >= 0.01;
    const recibidoNum = parseFloat(efectivoRecibidoCliente) || 0;
    const vuelto = esEfectivo && recibidoNum > montoCobrarNum ? recibidoNum - montoCobrarNum : 0;

    const mermasExistentes = Array.isArray(parada.mermas) ? parada.mermas : [];
    const cantidadMermasExistentes = mermasExistentes.length;
    const tieneMultiplesMermas = cantidadMermasExistentes > 1;
    const totalBidonesMermasExistentes = mermasExistentes.reduce(
        (sum, m) => sum + Number(m?.cantidadDeteriorada || 0),
        0
    );
    const camposFaltantesMermas = [];
    if (tieneMultiplesMermas) {
        if (mermasExistentes.some((m) => m?.cantidadDeteriorada == null)) camposFaltantesMermas.push('cantidad');
        if (mermasExistentes.some((m) => !m?.tipoFallaRotura)) camposFaltantesMermas.push('tipo de falla');
        if (mermasExistentes.some((m) => !m?.motivoBaja)) camposFaltantesMermas.push('motivo');
        if (mermasExistentes.some((m) => !m?.origenMerma)) camposFaltantesMermas.push('origen');
        if (mermasExistentes.some((m) => !m?.fechaRegistro)) camposFaltantesMermas.push('fecha de registro');
    }

    const mermaInvalida =
        !tieneMultiplesMermas &&
        estadoVisita === 'Visitado y Entregado' &&
        tieneMerma &&
        ((parseInt(cantidadDeteriorada, 10) || 0) < 1 || motivoBaja.trim().length < 3);

    const bloqueoEntrega =
        estadoVisita === 'Visitado y Entregado' &&
        (custodiaNegativa ||
            pagoRechazado ||
            (esDigitalSinValidar && !confirmarDigitalPendiente) ||
            mermaInvalida);

    const handleVaciosChange = (e) => {
        const raw = e.target.value;
        if (raw === '') {
            setVaciosInput('');
            return;
        }
        const parsed = parseInt(raw, 10);
        if (!Number.isNaN(parsed)) {
            setVaciosInput(String(Math.max(0, Math.min(500, parsed))));
        }
    };

    const handleVaciosBlur = () => {
        setVaciosInput(String(vaciosRecibidos));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (bloqueoEntrega || guardando || bloqueadoIncertidumbre || enviandoRef.current) return;

        enviandoRef.current = true;
        setErrorEnvio(null);

        const payload =
            estadoVisita === 'Visitado y Entregado'
                ? {
                      estadoVisita,
                      vaciosRecibidos,
                      cobranzaRealizada: esEfectivo ? montoCobrarNum : 0,
                      confirmarEntregaDigitalPendiente: esDigitalSinValidar ? confirmarDigitalPendiente : false,
                      merma:
                          !tieneMultiplesMermas && tieneMerma
                              ? {
                                    cantidadDeteriorada: parseInt(cantidadDeteriorada, 10) || 1,
                                    tipoFallaRotura,
                                    tipoContenido: tipoContenidoMerma,
                                    motivoBaja: motivoBaja.trim(),
                                }
                              : null,
                  }
                : {
                      estadoVisita,
                      vaciosRecibidos: 0,
                      cobranzaRealizada: 0,
                      merma: null,
                  };

        try {
            await onConfirmar(parada.idParada, payload);
        } catch (err) {
            setErrorEnvio(err?.message || 'No se pudo guardar el resultado de la parada.');
        } finally {
            enviandoRef.current = false;
        }
    };

    const handleSafeClose = () => {
        if (!guardando) onClose();
    };

    const formatearFechaMerma = (fecha) => {
        if (!fecha) return null;
        const d = new Date(fecha);
        if (Number.isNaN(d.getTime())) return null;
        return d.toLocaleString('es-PE', {
            timeZone: 'America/Lima',
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const footer = (
        <>
            <Button variant="secondary" onClick={handleSafeClose} disabled={guardando}>
                Cancelar
            </Button>
            <Button
                variant="primary"
                type="submit"
                form="form-resultado-parada"
                disabled={guardando || bloqueoEntrega || bloqueadoIncertidumbre}
            >
                {guardando ? 'Guardando...' : 'Confirmar Registro'}
            </Button>
        </>
    );

    return (
        <ModalDialog
            isOpen={isOpen}
            onClose={handleSafeClose}
            title={`Parada N° ${parada.numeroOrdenVisita} · ${pedido.codigoPedido}`}
            maxWidth="max-w-xl"
            footer={footer}
        >
            <form id="form-resultado-parada" onSubmit={handleSubmit} className="space-y-4 text-sm">
                {/* Resumen cliente y pedido */}
                <div className="bg-slate-50 border border-slate-200 rounded-[12px] p-3 text-xs space-y-1">
                    <p className="font-bold text-slate-900 text-sm">{cliente.razonSocial}</p>
                    <p className="text-slate-600">
                        Entrega: <strong className="tabular-nums">{llenosRecargas} recargas</strong>
                        {nuevosComprados > 0 && (
                            <> + <strong className="tabular-nums">{nuevosComprados} envases nuevos</strong></>
                        )}
                        {' · '}Total: <strong className="tabular-nums">{formatearSoles(pedido.montoTotal)}</strong> ({metodoPago})
                    </p>
                    {(pedido.fechaProgramada || pedido.turnoEntrega) && (
                        <p className="text-[11px] text-slate-500 tabular-nums">
                            Programado:{' '}
                            {[pedido.fechaProgramada, pedido.turnoEntrega].filter(Boolean).join(' · ')}
                        </p>
                    )}
                </div>

                {/* Visualización de múltiples mermas en modo solo lectura + conservación al guardar */}
                {tieneMultiplesMermas && (
                    <div
                        role="status"
                        className="bg-amber-50/90 border border-amber-200 rounded-[12px] p-3.5 text-xs text-amber-950 space-y-2.5"
                    >
                        <div className="flex items-start gap-2">
                            <AlertTriangle className="size-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
                            <div className="space-y-1">
                                <p className="font-bold">
                                    Mermas existentes en solo lectura ({cantidadMermasExistentes} registros ·{' '}
                                    <span className="tabular-nums">{totalBidonesMermasExistentes} bidón(es)</span>)
                                </p>
                                <p>
                                    Al guardar el resultado (entrega o visita fallida), estas mermas se conservarán
                                    intactas y no se enviará ninguna como única. Para agregar o editar mermas múltiples,
                                    coordina con Planta/Supervisión.
                                </p>
                                {camposFaltantesMermas.length > 0 && (
                                    <p className="text-rose-800 font-semibold">
                                        Nota: faltan datos en el detalle recibido ({camposFaltantesMermas.join(', ')}).
                                    </p>
                                )}
                            </div>
                        </div>

                        <ul className="space-y-2 max-h-44 overflow-y-auto pr-0.5">
                            {mermasExistentes.map((m, idx) => {
                                const fechaFmt = formatearFechaMerma(m?.fechaRegistro);
                                return (
                                    <li
                                        key={m?.idMerma ?? idx}
                                        className="bg-white/95 border border-amber-200/80 rounded-[8px] px-3 py-2 space-y-0.5 text-slate-800"
                                    >
                                        <div className="flex items-center justify-between gap-2 font-semibold text-slate-900">
                                            <span>
                                                #{idx + 1} · {m?.tipoFallaRotura || 'Tipo no especificado'}
                                            </span>
                                            <span className="text-rose-700 tabular-nums shrink-0">
                                                {m?.cantidadDeteriorada ?? '—'} bid.
                                            </span>
                                        </div>
                                        <p className="text-slate-700">
                                            {m?.motivoBaja || 'Motivo no especificado'}
                                        </p>
                                        <p className="text-[11px] text-slate-500">
                                            Origen: {m?.origenMerma || 'Sin dato'}
                                            {fechaFmt ? ` · ${fechaFmt}` : ' · Fecha sin dato'}
                                        </p>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                )}

                {(errorOperacion || errorEnvio) && (
                    <BannerErrorLogistica
                        errorOperacion={
                            errorOperacion || {
                                tipo: 'MUTACION',
                                bloqueoEscritura: false,
                                mensaje: errorEnvio,
                            }
                        }
                        cargando={consultandoEstado || guardando}
                        onConsultarEstadoReal={onConsultarEstadoReal}
                        onReintentar={errorOperacion ? onReintentarError : null}
                        onDescartar={() => {
                            setErrorEnvio(null);
                            onDescartarError?.();
                        }}
                    />
                )}

                {/* Selector de estado oficial de parada_ruta */}
                <div className="space-y-1.5">
                    <span className="block text-xs font-semibold text-slate-700">Resultado de la visita</span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {ESTADOS_VISITA_OPCIONES.map((op) => {
                            const activo = estadoVisita === op.value;
                            return (
                                <button
                                    key={op.value}
                                    type="button"
                                    disabled={guardando}
                                    onClick={() => setEstadoVisita(op.value)}
                                    className={`min-h-[40px] px-2.5 py-2 rounded-[8px] border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                                        activo
                                            ? 'bg-[#0369a1] text-white border-[#0369a1]'
                                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                    }`}
                                >
                                    {op.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {estadoVisita === 'Visitado y Entregado' ? (
                    <>
                        {/* 1. Canje de envases */}
                        <div className="border border-slate-200 rounded-[12px] p-3.5 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <p className="text-xs font-bold text-slate-900">
                                        1. Envases vacíos recogidos en canje
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        El cliente recibe {formatearBidones(llenosRecargas)} en recarga.
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setVaciosInput(String(Math.max(0, vaciosRecibidos - 1)))}
                                        className="size-10 rounded-[8px] border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                                        aria-label="Disminuir vacíos recogidos"
                                    >
                                        <Minus className="size-4" />
                                    </button>
                                    <input
                                        type="number"
                                        inputMode="numeric"
                                        min="0"
                                        max="500"
                                        value={vaciosInput}
                                        onChange={handleVaciosChange}
                                        onBlur={handleVaciosBlur}
                                        aria-label="Cantidad de envases vacíos recogidos"
                                        className="w-16 h-10 rounded-[8px] border border-slate-200 text-center font-bold text-slate-900 tabular-nums"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setVaciosInput(String(Math.min(500, vaciosRecibidos + 1)))}
                                        className="size-10 rounded-[8px] border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                                        aria-label="Aumentar vacíos recogidos"
                                    >
                                        <Plus className="size-4" />
                                    </button>
                                </div>
                            </div>

                            {/* Atajos rápidos de canje */}
                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setVaciosInput(String(llenosRecargas))}
                                    className={`px-2.5 py-1 rounded-[6px] border text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                                        vaciosRecibidos === llenosRecargas
                                            ? 'bg-sky-50 text-[#0369a1] border-sky-300'
                                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                                    }`}
                                >
                                    Canje exacto ({llenosRecargas})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setVaciosInput('0')}
                                    className={`px-2.5 py-1 rounded-[6px] border text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                                        vaciosRecibidos === 0
                                            ? 'bg-sky-50 text-[#0369a1] border-sky-300'
                                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                                    }`}
                                >
                                    Sin vacíos (0)
                                </button>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs tabular-nums">
                                <span className="text-slate-600">
                                    Diferencia de canje:{' '}
                                    <strong className={diferenciaCanje > 0 ? 'text-amber-700' : 'text-emerald-700'}>
                                        {diferenciaCanje > 0 ? `+${diferenciaCanje}` : diferenciaCanje}
                                    </strong>
                                </span>
                                <span className="text-slate-600">
                                    Nueva custodia cliente:{' '}
                                    <strong className={excedenteEnvases > 0 ? 'text-amber-700' : 'text-slate-900'}>
                                        {saldoCustodiaFinal} bidones
                                    </strong>
                                </span>
                            </div>

                            {excedenteEnvases > 0 && (
                                <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-[8px] px-2.5 py-2">
                                    Excedente de cliente: +{excedenteEnvases} envase(s) adicional(es) subirá(n) al vehículo (custodia queda en 0) y generará incidencia para verificación en Planta.
                                </p>
                            )}
                        </div>

                        {/* 2. Cobranza en parada */}
                        <div className="border border-slate-200 rounded-[12px] p-3.5 space-y-3">
                            <p className="text-xs font-bold text-slate-900">2. Cobranza en parada ({metodoPago})</p>

                            {esEfectivo ? (
                                <div className="space-y-2.5">
                                    <InputField
                                        id="cobranza-realizada"
                                        label="Efectivo cobrado"
                                        prefix="S/"
                                        type="number"
                                        inputMode="decimal"
                                        step="0.01"
                                        min="0"
                                        isNumeric
                                        value={cobranzaRealizada}
                                        onChange={(e) => setCobranzaRealizada(e.target.value)}
                                        required
                                    />

                                    {difiereTotalPedido && (
                                        <div className="flex items-start gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-[8px] px-3 py-2 tabular-nums">
                                            <AlertTriangle className="size-3.5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                                            <span>
                                                El monto ingresado difiere del total del pedido ({formatearSoles(totalPedidoNum)}). Verifica si es un cobro parcial.
                                            </span>
                                        </div>
                                    )}

                                    <div>
                                        <button
                                            type="button"
                                            onClick={() => setMostrarVuelto((prev) => !prev)}
                                            aria-expanded={mostrarVuelto}
                                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0369a1] hover:text-sky-600 cursor-pointer"
                                        >
                                            <Calculator className="size-3.5" aria-hidden="true" />
                                            <span>Calcular vuelto (opcional)</span>
                                            {mostrarVuelto ? (
                                                <ChevronUp className="size-3.5" aria-hidden="true" />
                                            ) : (
                                                <ChevronDown className="size-3.5" aria-hidden="true" />
                                            )}
                                        </button>

                                        {mostrarVuelto && (
                                            <div className="mt-2 space-y-2">
                                                <InputField
                                                    id="efectivo-recibido-cliente"
                                                    label="Billete recibido del cliente"
                                                    prefix="S/"
                                                    type="number"
                                                    inputMode="decimal"
                                                    step="0.01"
                                                    min="0"
                                                    isNumeric
                                                    placeholder="Ej. 100.00"
                                                    value={efectivoRecibidoCliente}
                                                    onChange={(e) => setEfectivoRecibidoCliente(e.target.value)}
                                                />
                                                {vuelto > 0 && (
                                                    <p className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-[8px] px-3 py-2 tabular-nums">
                                                        Vuelto a entregar al cliente: {formatearSoles(vuelto)}
                                                    </p>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ) : esCredito ? (
                                <p className="text-xs text-slate-600">
                                    Pedido a <strong>Crédito</strong>. El efectivo en ruta se registra en S/ 0.00.
                                </p>
                            ) : pagoRechazado ? (
                                <div className="flex items-start gap-2 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-[8px] p-2.5">
                                    <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                                    <span>
                                        Pago digital rechazado en Caja. Coordina con Planta antes de entregar la mercadería.
                                    </span>
                                </div>
                            ) : esDigitalSinValidar ? (
                                <div className="space-y-2">
                                    <div className="flex items-start gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-[8px] p-2.5">
                                        <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                                        <span>
                                            Este pago por <strong>{metodoPago}</strong> aún figura{' '}
                                            <strong>{pago?.estadoPago || 'Pendiente'}</strong> en Caja.
                                        </span>
                                    </div>
                                    <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={confirmarDigitalPendiente}
                                            onChange={(e) => setConfirmarDigitalPendiente(e.target.checked)}
                                            className="mt-0.5 rounded border-slate-300 text-[#0369a1]"
                                        />
                                        <span>Confirmo que verifiqué o coordiné la entrega con Planta.</span>
                                    </label>
                                </div>
                            ) : (
                                <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-[8px] px-3 py-2">
                                    Pago por <strong>{metodoPago}</strong> ya validado en Caja. No cobrar efectivo.
                                </p>
                            )}

                            {!esEfectivo && !esCredito && pago?.voucherUrl && (
                                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-[8px] px-3 py-2 text-xs">
                                    <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                                        <Receipt className="size-3.5 text-[#0369a1] shrink-0" aria-hidden="true" />
                                        <span>
                                            Comprobante{pago.codigoOperacion ? ` (${pago.codigoOperacion})` : ''}
                                        </span>
                                    </span>
                                    {/^(https?:\/\/|data:image\/|\/)/i.test(String(pago.voucherUrl).trim()) ? (
                                        <a
                                            href={String(pago.voucherUrl).trim()}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 font-semibold text-[#0369a1] hover:text-sky-600 underline"
                                        >
                                            <span>Ver comprobante</span>
                                            <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
                                        </a>
                                    ) : (
                                        <span className="text-slate-500">Adjunto registrado en pedido</span>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* 3. Registro obligatorio estructurado para tabla registro_merma */}
                        {tieneMultiplesMermas ? (
                            <div className="border border-amber-200 bg-amber-50/50 rounded-[12px] p-3 text-xs text-amber-900">
                                <strong>3. Mermas en ruta:</strong> Se conservarán los{' '}
                                <strong className="tabular-nums">{cantidadMermasExistentes} registros</strong> mostrados
                                arriba en solo lectura sin modificaciones.
                            </div>
                        ) : (
                        <div className="border border-slate-200 rounded-[12px] p-3.5 space-y-3">
                            <label className="flex items-center justify-between gap-2 cursor-pointer">
                                <span className="text-xs font-bold text-slate-900">
                                    3. Reportar bidón dañado o merma en ruta (opcional)
                                </span>
                                <input
                                    type="checkbox"
                                    checked={tieneMerma}
                                    disabled={guardando}
                                    onChange={(e) => setTieneMerma(e.target.checked)}
                                    className="rounded border-slate-300 text-[#0369a1] disabled:opacity-60"
                                />
                            </label>

                            {tieneMerma && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                    <InputField
                                        id="cantidad-merma"
                                        label="Cantidad deteriorada"
                                        type="number"
                                        inputMode="numeric"
                                        min="1"
                                        max="200"
                                        isNumeric
                                        value={cantidadDeteriorada}
                                        disabled={guardando}
                                        onChange={(e) => setCantidadDeteriorada(e.target.value)}
                                        required
                                    />
                                    <div className="space-y-1">
                                        <label htmlFor="tipo-falla-merma" className="block text-xs font-semibold text-slate-700">
                                            Tipo de falla o rotura
                                        </label>
                                        <select
                                            id="tipo-falla-merma"
                                            value={tipoFallaRotura}
                                            disabled={guardando}
                                            onChange={(e) => setTipoFallaRotura(e.target.value)}
                                            className="block w-full min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700 disabled:bg-slate-50 disabled:text-slate-500"
                                        >
                                            {TIPOS_FALLA_ROTURA.map((t) => (
                                                <option key={t} value={t}>
                                                    {t}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="sm:col-span-2 space-y-1">
                                        <label htmlFor="tipo-contenido-merma" className="block text-xs font-semibold text-slate-700">
                                            Estado del envase dañado
                                        </label>
                                        <select
                                            id="tipo-contenido-merma"
                                            value={tipoContenidoMerma}
                                            disabled={guardando}
                                            onChange={(e) => setTipoContenidoMerma(e.target.value)}
                                            className="block w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700 disabled:bg-slate-50 disabled:text-slate-500"
                                        >
                                            <option value="Vacío">Vacío (envase vacío recogido o dañado)</option>
                                            <option value="Lleno">Lleno (bidón lleno dañado con pérdida de agua)</option>
                                        </select>
                                    </div>
                                    <div className="sm:col-span-2">
                                        <InputField
                                            id="motivo-baja-merma"
                                            label="Motivo de baja (obligatorio, máx. 150 caracteres)"
                                            maxLength={150}
                                            placeholder="Ej. Bidón golpeado al bajar de la tolva en rampa"
                                            value={motivoBaja}
                                            disabled={guardando}
                                            onChange={(e) => setMotivoBaja(e.target.value)}
                                            error={
                                                tieneMerma && motivoBaja.trim().length > 0 && motivoBaja.trim().length < 3
                                                    ? 'Ingresa al menos 3 caracteres'
                                                    : null
                                            }
                                            required
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                        )}
                    </>
                ) : (
                    <div className="bg-amber-50 border border-amber-200 rounded-[12px] p-3.5 text-xs text-amber-900 space-y-1">
                        <p className="font-bold">Efecto del estado seleccionado: {estadoVisita}</p>
                        <p>
                            {estadoVisita === 'Cancelado'
                                ? 'La parada quedará cerrada como Cancelada con S/ 0.00 cobrado y el pedido pasará a Cancelado.'
                                : 'No se moverá efectivo ni envases en custodia. El pedido regresará a estado Aprobado para reprogramación en Planta.'}
                        </p>
                    </div>
                )}
            </form>
        </ModalDialog>
    );
}
