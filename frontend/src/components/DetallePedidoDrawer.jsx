import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { X, Copy, Check, Upload } from 'lucide-react';
import {
    subirArchivoComprobanteApi,
    registrarComprobanteApi,
    cancelarPedidoApi
} from '../api/pedidos.api';
import { comprimirComprobanteImagen } from '../utils/imagenUtils';
import {
    TARIFAS_STARLIFE,
    clasificarEstadoPago,
    obtenerDesglosePedido
} from '../utils/clienteUtils';
import CapturaModal from './CapturaModal';

const MESES_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

function parsearFecha(fechaRaw) {
    if (!fechaRaw) return null;
    const f = new Date(fechaRaw);
    return Number.isNaN(f.getTime()) ? null : f;
}

function formatearFraseRegistro(fechaRaw) {
    const f = parsearFecha(fechaRaw);
    if (!f) return 'Fecha por confirmar';

    const ahora = new Date();
    const esHoy =
        f.getDate() === ahora.getDate() &&
        f.getMonth() === ahora.getMonth() &&
        f.getFullYear() === ahora.getFullYear();

    const hora = f.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: false });
    if (esHoy) return `Registrado hoy, ${hora}`;

    const ayer = new Date(ahora);
    ayer.setDate(ayer.getDate() - 1);
    const esAyer =
        f.getDate() === ayer.getDate() &&
        f.getMonth() === ayer.getMonth() &&
        f.getFullYear() === ayer.getFullYear();
    if (esAyer) return `Registrado ayer, ${hora}`;

    return `Registrado el ${f.getDate()} ${MESES_ES[f.getMonth()]} ${f.getFullYear()}, ${hora}`;
}

function formatearFechaProgramada(fechaRaw) {
    const f = parsearFecha(fechaRaw);
    if (!f) return '';
    // fecha_programada (@db.Date) llega en UTC 00:00:00Z; leer en UTC evita retroceso de 1 día
    const diaNombre = DIAS_ES[f.getUTCDay()];
    const dia = f.getUTCDate();
    const mes = MESES_ES[f.getUTCMonth()];
    return `${diaNombre}, ${dia} ${mes}`;
}

function esMetodoEfectivo(pedido) {
    return String(pedido?.metodoPago || pedido?.metodo_pago || '').toLowerCase().includes('efectivo');
}

function obtenerEstadoVisualPedido(pedido) {
    if (!pedido) return { texto: '', clase: 'text-slate-600' };
    const estDb = (pedido.estado_pedido_db || '').trim();
    const est = String(pedido.estado || '').toLowerCase();

    if (estDb === 'Entregado' || est === 'entregado') {
        return { texto: 'Entregado', clase: 'text-[var(--entregado)] dark:text-emerald-400 font-semibold' };
    }
    if (estDb === 'Cancelado' || est === 'cancelado') {
        return { texto: 'Cancelado', clase: 'text-slate-500 dark:text-slate-400 font-medium' };
    }
    if (estDb === 'En Ruta' || est === 'en_camino' || est.includes('ruta')) {
        return { texto: 'En camino', clase: 'text-[var(--azul-marca)] dark:text-sky-400 font-semibold' };
    }
    if (estDb === 'Aprobado' || est === 'programada') {
        return { texto: 'Entrega programada', clase: 'text-[var(--azul-marca)] dark:text-sky-400 font-semibold' };
    }
    if (est === 'por_coordinar' || est.includes('coordinar')) {
        return { texto: 'Por coordinar', clase: 'text-[var(--en-curso)] dark:text-amber-300 font-semibold' };
    }
    if (!esMetodoEfectivo(pedido)) {
        if (pedido?.estadoPago === 'Rechazado') {
            return { texto: 'Comprobante rechazado', clase: 'text-rose-700 dark:text-rose-400 font-semibold' };
        }
        if (pedido?.voucherUrl || pedido?.codigoOperacion) {
            return { texto: 'En revisión', clase: 'text-[var(--en-curso)] dark:text-amber-300 font-semibold' };
        }
        return { texto: 'Pago por validar', clase: 'text-[var(--en-curso)] dark:text-amber-300 font-semibold' };
    }
    return { texto: 'Coordinando entrega', clase: 'text-[var(--en-curso)] dark:text-amber-300 font-semibold' };
}

function parsearObservacionesPedido(observacionesRaw, estadoDb) {
    const obs = String(observacionesRaw || '').trim();
    if (!obs) return { receptor: '', telefonoReceptor: '', vuelto: '', motivoCancelacion: '' };

    const esCancelado = String(estadoDb || '').trim() === 'Cancelado';
    let motivoCancelacion = '';
    if (esCancelado) {
        motivoCancelacion = obs
            .replace(/^Cancelado por cliente:\s*/i, '')
            .replace(/^Cancelado:\s*/i, '')
            .trim();
    }

    const matchReceptor = obs.match(/Receptor:\s*([^.(]+)/i);
    const matchTel = obs.match(/Tel[eé]fono:\s*([0-9+\s-]{6,15})/i);
    const matchVuelto = obs.match(/vuelto de\s*(S\/\s*\d+(?:\.\d{2})?)/i);

    return {
        receptor: matchReceptor ? matchReceptor[1].trim().replace(/\.$/, '') : '',
        telefonoReceptor: matchTel ? matchTel[1].trim() : '',
        vuelto: matchVuelto ? matchVuelto[1].trim() : '',
        motivoCancelacion
    };
}

/**
 * Cajón lateral unificado de detalle del pedido para Inicio y Mis pedidos.
 */
export default function DetallePedidoDrawer({
    pedido,
    token,
    tarifas = TARIFAS_STARLIFE,
    usuarioFallback = null,
    origenCancelacion = 'panel',
    onClose,
    onPedidoActualizado,
    onRepetir
}) {
    const [drawerMounted, setDrawerMounted] = useState(false);
    const [pedidoLocal, setPedidoLocal] = useState(pedido);
    const [copiadoCodigo, setCopiadoCodigo] = useState(false);
    const [capturaAbierta, setCapturaAbierta] = useState(null);

    const [codigoOp, setCodigoOp] = useState('');
    const [archivoVoucher, setArchivoVoucher] = useState(null);
    const [previewVoucher, setPreviewVoucher] = useState(null);
    const [sizeKbVoucher, setSizeKbVoucher] = useState(0);
    const [subiendoComprobante, setSubiendoComprobante] = useState(false);
    const [errorComprobante, setErrorComprobante] = useState('');
    const [exitoComprobante, setExitoComprobante] = useState('');
    const [mostrarReemplazoComprobante, setMostrarReemplazoComprobante] = useState(false);

    const [confirmandoCancelacion, setConfirmandoCancelacion] = useState(false);
    const [cancelandoPedido, setCancelandoPedido] = useState(false);
    const [errorCancelacion, setErrorCancelacion] = useState('');

    useEffect(() => {
        setPedidoLocal(pedido);
        setCodigoOp('');
        setArchivoVoucher(null);
        setPreviewVoucher(null);
        setSizeKbVoucher(0);
        setErrorComprobante('');
        setExitoComprobante('');
        setMostrarReemplazoComprobante(false);
        setConfirmandoCancelacion(false);
        setErrorCancelacion('');
    }, [pedido]);

    const cerrar = useCallback(() => {
        setDrawerMounted(false);
        setTimeout(() => {
            onClose?.();
        }, 180);
    }, [onClose]);

    useEffect(() => {
        if (!pedido) return;
        const scrollBarWidth = window.innerWidth - document.documentElement.clientWidth;
        document.body.style.overflow = 'hidden';
        if (scrollBarWidth > 0) document.body.style.paddingRight = `${scrollBarWidth}px`;
        const raf = requestAnimationFrame(() => setDrawerMounted(true));

        const handleKey = (e) => {
            if (e.key === 'Escape' && !capturaAbierta) {
                cerrar();
            }
        };
        window.addEventListener('keydown', handleKey);

        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener('keydown', handleKey);
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
        };
    }, [pedido, capturaAbierta, cerrar]);

    if (typeof document === 'undefined' || !pedidoLocal) return null;

    const copiarCodigo = (codigo) => {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
            navigator.clipboard.writeText(codigo);
            setCopiadoCodigo(true);
            setTimeout(() => setCopiadoCodigo(false), 1800);
        }
    };

    const handleSeleccionarVoucher = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setErrorComprobante('');
        setExitoComprobante('');
        try {
            const { blob, previewUrl, sizeKB } = await comprimirComprobanteImagen(file, { maxDimension: 900, quality: 0.75 });
            setArchivoVoucher(blob);
            setPreviewVoucher(previewUrl);
            setSizeKbVoucher(sizeKB);
        } catch (err) {
            setErrorComprobante(err.message || 'No se pudo procesar la imagen.');
        }
    };

    const handleEnviarComprobante = async (e) => {
        e.preventDefault();
        if (!pedidoLocal || !token) return;
        const codigoLimpio = codigoOp.trim();
        if (!archivoVoucher && codigoLimpio.length < 4) {
            setErrorComprobante('Adjunta la captura de pago o ingresa el código de operación (mín. 4 caracteres).');
            return;
        }
        setSubiendoComprobante(true);
        setErrorComprobante('');
        setExitoComprobante('');
        try {
            const idPedido = pedidoLocal.id_pedido || pedidoLocal.id;
            const res = archivoVoucher
                ? await subirArchivoComprobanteApi(token, idPedido, archivoVoucher, codigoLimpio)
                : await registrarComprobanteApi(token, idPedido, { codigoOperacion: codigoLimpio });

            const fueReemplazo = Boolean(pedidoLocal.voucherUrl || pedidoLocal.codigoOperacion);
            setExitoComprobante(
                fueReemplazo
                    ? 'Comprobante reemplazado. No necesitas volver a enviarlo; Caja lo validará a la brevedad.'
                    : 'Comprobante registrado. No necesitas volver a enviarlo; Caja lo validará a la brevedad.'
            );
            setCodigoOp('');
            setArchivoVoucher(null);
            setPreviewVoucher(null);
            setSizeKbVoucher(0);
            setMostrarReemplazoComprobante(false);
            setPedidoLocal((prev) => prev ? {
                ...prev,
                ...(res?.data?.voucherUrl || res?.data?.voucher_url ? { voucherUrl: res.data.voucherUrl || res.data.voucher_url } : {}),
                ...(res?.data?.codigoOperacion || res?.data?.codigo_operacion ? { codigoOperacion: res.data.codigoOperacion || res.data.codigo_operacion } : {}),
                ...(codigoLimpio.length >= 4 ? { codigoOperacion: codigoLimpio } : {}),
                estadoPago: 'Pendiente'
            } : null);
            await onPedidoActualizado?.();
            window.dispatchEvent(new Event('starlife_pedidos_updated'));
        } catch (err) {
            setErrorComprobante(err.message || 'Error al enviar el comprobante.');
        } finally {
            setSubiendoComprobante(false);
        }
    };

    const handleCancelarPedido = async () => {
        if (!pedidoLocal || !token) return;
        setCancelandoPedido(true);
        setErrorCancelacion('');
        try {
            const idPedido = pedidoLocal.id_pedido || pedidoLocal.id;
            const motivo = origenCancelacion === 'historial'
                ? 'Cancelado por el cliente desde su historial'
                : 'Cancelado por el cliente desde su panel';
            await cancelarPedidoApi(token, idPedido, motivo);
            await onPedidoActualizado?.();
            window.dispatchEvent(new Event('starlife_pedidos_updated'));
            cerrar();
        } catch (err) {
            setErrorCancelacion(err.message || 'No se pudo cancelar el pedido.');
            setConfirmandoCancelacion(false);
        } finally {
            setCancelandoPedido(false);
        }
    };

    const estadoVisual = obtenerEstadoVisualPedido(pedidoLocal);
    const desglose = obtenerDesglosePedido(pedidoLocal, tarifas);
    const pagoInfo = clasificarEstadoPago(pedidoLocal);
    const esDigital = !esMetodoEfectivo(pedidoLocal);
    const puedeEditarComprobante = esDigital
        && pedidoLocal.estadoPago !== 'Validado'
        && pedidoLocal.estado_pedido_db === 'Pendiente';
    const yaTieneComprobante = Boolean(pedidoLocal.voucherUrl || pedidoLocal.codigoOperacion);
    const requiereReenvioObligatorio = pedidoLocal.estadoPago === 'Rechazado' || pedidoLocal.estadoPago === 'Observado';
    const mostrarFormularioComprobante = puedeEditarComprobante
        && (!yaTieneComprobante || requiereReenvioObligatorio || mostrarReemplazoComprobante);

    const esCancelado = pedidoLocal.estado_pedido_db === 'Cancelado' || String(pedidoLocal.estado || '').toLowerCase() === 'cancelado';
    const esEntregado = pedidoLocal.estado_pedido_db === 'Entregado' || String(pedidoLocal.estado || '').toLowerCase() === 'entregado';

    const llenosTotales = Number(
        pedidoLocal.totalBidonesEntregar
        ?? (Number(pedidoLocal.cantidad || 0) + Number(pedidoLocal.bonificacionEntregada || 0))
    );
    const envasesNuevos = Number(pedidoLocal.envasesComprados || 0);
    const vaciosCalculados = Math.max(0, llenosTotales - envasesNuevos);
    const vaciosGuardados = pedidoLocal.intercambioEnvases?.vaciosRecibidos;
    const vaciosAEntregar = (vaciosGuardados > 0 || envasesNuevos >= llenosTotales)
        ? Number(vaciosGuardados ?? 0)
        : vaciosCalculados;

    const extras = parsearObservacionesPedido(pedidoLocal.observaciones, pedidoLocal.estado_pedido_db);
    const fechaProgramadaTexto = formatearFechaProgramada(pedidoLocal.fechaProgramada);
    const direccionTexto = pedidoLocal.direccion || usuarioFallback?.direccion || 'Dirección registrada';
    const negocioTexto = pedidoLocal.negocio || usuarioFallback?.razonSocial || '';
    const rucTexto = pedidoLocal.ruc || usuarioFallback?.ruc || '';

    return (
        <>
            {createPortal(
                <div
                    className="fixed inset-0 z-[100] overflow-hidden"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="detalle-pedido-drawer-titulo"
                >
                    <div
                        className={`fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity duration-200 ease-out ${drawerMounted ? 'opacity-100' : 'opacity-0'}`}
                        onClick={cerrar}
                        aria-hidden="true"
                    />

                    <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
                        <div
                            className={`w-screen max-w-md bg-[var(--superficie)] dark:bg-slate-900 border-l border-[var(--linea)] dark:border-slate-800 shadow-xl flex flex-col justify-between transition-transform duration-200 ease-drawer ${drawerMounted ? 'translate-x-0' : 'translate-x-full'}`}
                        >
                            {/* Cabecera */}
                            <div className="px-6 py-5 border-b border-[var(--linea)] dark:border-slate-800 flex items-start justify-between gap-4">
                                <div>
                                    <div className="flex items-center gap-2.5 flex-wrap">
                                        <h2 id="detalle-pedido-drawer-titulo" className="text-[20px] font-semibold text-[var(--texto)] dark:text-white tabular-nums">
                                            {pedidoLocal.codigo}
                                        </h2>
                                        <button
                                            type="button"
                                            onClick={() => copiarCodigo(pedidoLocal.codigo)}
                                            aria-label="Copiar código de pedido"
                                            className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                                        >
                                            {copiadoCodigo ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                                        </button>
                                        <span className={`text-[13px] ${estadoVisual.clase}`}>
                                            {estadoVisual.texto}
                                        </span>
                                    </div>
                                    <p className="text-[14px] text-[var(--texto-secundario)] dark:text-slate-400 mt-1 tabular-nums">
                                        {formatearFraseRegistro(pedidoLocal.fecha)}
                                    </p>
                                    {esCancelado && extras.motivoCancelacion && (
                                        <p className="text-[12.5px] text-rose-700 dark:text-rose-300 mt-1.5">
                                            Motivo: {extras.motivoCancelacion}
                                        </p>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    onClick={cerrar}
                                    aria-label="Cerrar detalle"
                                    className="p-1.5 -mr-1.5 rounded-lg text-[var(--texto-secundario)] hover:text-[var(--texto)] dark:text-slate-400 dark:hover:text-white hover:bg-black/[0.04] transition-colors cursor-pointer min-w-[44px] min-h-[44px] flex items-center justify-center"
                                >
                                    <X className="w-5 h-5" aria-hidden="true" />
                                </button>
                            </div>

                            {/* Cuerpo con divisores planos */}
                            <div className="p-6 overflow-y-auto flex-1 divide-y divide-[var(--linea)] dark:divide-slate-800 text-[14px]">
                                {/* 1. Resumen de compra */}
                                <div className="pb-5">
                                    <h3 className="font-semibold text-[var(--texto)] dark:text-white mb-3 text-[16px]">
                                        Resumen de compra
                                    </h3>
                                    <dl className="flex flex-col gap-2.5">
                                        <div className="flex justify-between">
                                            <dt className="text-[var(--texto-secundario)] dark:text-slate-400">
                                                Recargas 20L ({pedidoLocal.cantidad} × S/ {desglose.precioRecarga.toFixed(2)})
                                            </dt>
                                            <dd className="font-semibold text-[var(--texto)] dark:text-white tabular-nums">
                                                S/ {desglose.subtotalRecargas.toFixed(2)}
                                            </dd>
                                        </div>

                                        {envasesNuevos > 0 && (
                                            <div className="flex justify-between">
                                                <dt className="text-[var(--texto-secundario)] dark:text-slate-400">
                                                    Envases nuevos ({envasesNuevos} × S/ {desglose.precioEnvase.toFixed(2)})
                                                </dt>
                                                <dd className="font-semibold text-[var(--texto)] dark:text-white tabular-nums">
                                                    S/ {desglose.subtotalEnvases.toFixed(2)}
                                                </dd>
                                            </div>
                                        )}

                                        {pedidoLocal.bonificacionEntregada > 0 && (
                                            <div className="flex justify-between">
                                                <dt className="text-emerald-700 dark:text-emerald-400 font-medium">
                                                    Recargas extra entregadas (+{pedidoLocal.bonificacionEntregada})
                                                </dt>
                                                <dd className="font-semibold text-emerald-600 dark:text-emerald-400">
                                                    Gratis
                                                </dd>
                                            </div>
                                        )}

                                        {pedidoLocal.bonificacionGuardada > 0 && (
                                            <div className="flex justify-between">
                                                <dt className="text-sky-700 dark:text-sky-400 font-medium">
                                                    Saldo a favor (+{pedidoLocal.bonificacionGuardada})
                                                </dt>
                                                <dd className="font-semibold text-sky-600 dark:text-sky-400">
                                                    Para próximo pedido
                                                </dd>
                                            </div>
                                        )}

                                        <div className="flex justify-between">
                                            <dt className="text-[var(--texto-secundario)] dark:text-slate-400">Envío a tu local</dt>
                                            <dd className="font-semibold text-emerald-600 dark:text-emerald-400">Gratis</dd>
                                        </div>

                                        <div className="pt-2.5 border-t border-[var(--linea)] dark:border-slate-800 flex justify-between items-baseline">
                                            <dt className="font-semibold text-[var(--texto)] dark:text-white">Total</dt>
                                            <dd className="text-[20px] font-bold text-[var(--texto)] dark:text-white tabular-nums">
                                                S/ {Number(pedidoLocal.total || 0).toFixed(2)}
                                            </dd>
                                        </div>
                                    </dl>
                                </div>

                                {/* 2. Canje físico de bidones (clave en reparto B2B) */}
                                {!esCancelado && (
                                    <div className="py-5">
                                        <h3 className="font-semibold text-[var(--texto)] dark:text-white mb-3 text-[16px]">
                                            Entrega física de bidones
                                        </h3>
                                        <dl className="flex flex-col gap-2">
                                            <div className="flex justify-between gap-4">
                                                <dt className="text-[var(--texto-secundario)] dark:text-slate-400">
                                                    {esEntregado ? 'Bidones recibidos' : 'Bidones llenos a recibir'}
                                                </dt>
                                                <dd className="font-medium text-[var(--texto)] dark:text-white text-right tabular-nums">
                                                    {llenosTotales} {llenosTotales === 1 ? 'bidón' : 'bidones'}
                                                </dd>
                                            </div>
                                            <div className="flex justify-between gap-4">
                                                <dt className="text-[var(--texto-secundario)] dark:text-slate-400">
                                                    {esEntregado ? 'Vacíos entregados' : 'Vacíos a tener listos'}
                                                </dt>
                                                <dd className="font-medium text-[var(--texto)] dark:text-white text-right">
                                                    {vaciosAEntregar > 0
                                                        ? `${vaciosAEntregar} ${vaciosAEntregar === 1 ? 'bidón vacío' : 'bidones vacíos'}`
                                                        : 'Ninguno (envases nuevos)'}
                                                </dd>
                                            </div>
                                        </dl>
                                    </div>
                                )}

                                {/* 3. Forma de pago */}
                                <div className="py-5 space-y-3">
                                    <h3 className="font-semibold text-[var(--texto)] dark:text-white text-[16px]">
                                        Forma de pago
                                    </h3>
                                    <dl className="flex flex-col gap-2">
                                        <div className="flex justify-between">
                                            <dt className="text-[var(--texto-secundario)] dark:text-slate-400">Método</dt>
                                            <dd className="font-medium text-[var(--texto)] dark:text-white">
                                                {pedidoLocal.metodoPago || pedidoLocal.metodo_pago}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between">
                                            <dt className="text-[var(--texto-secundario)] dark:text-slate-400">Estado</dt>
                                            <dd className={`font-medium ${pagoInfo.texto}`}>
                                                {pagoInfo.etiqueta}
                                            </dd>
                                        </div>
                                        {!esDigital && extras.vuelto && !esCancelado && (
                                            <div className="flex justify-between">
                                                <dt className="text-[var(--texto-secundario)] dark:text-slate-400">Vuelto requerido</dt>
                                                <dd className="font-medium text-[var(--texto)] dark:text-white tabular-nums">
                                                    {extras.vuelto}
                                                </dd>
                                            </div>
                                        )}
                                    </dl>

                                    <p className="text-[var(--texto-secundario)] dark:text-slate-400 leading-relaxed">
                                        {pagoInfo.descripcion}
                                    </p>

                                    {(pedidoLocal.codigoOperacion || pedidoLocal.voucherUrl) && (
                                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-[var(--linea)] dark:border-slate-700 flex items-center justify-between gap-3">
                                            <div className="text-[13px]">
                                                <span className="text-[var(--texto-secundario)] dark:text-slate-400">Operación: </span>
                                                <span className="font-semibold text-[var(--texto)] dark:text-white">
                                                    {pedidoLocal.codigoOperacion ? (
                                                        <span className="font-mono tabular-nums">#{pedidoLocal.codigoOperacion}</span>
                                                    ) : (
                                                        'Captura adjunta'
                                                    )}
                                                </span>
                                            </div>
                                            {pedidoLocal.voucherUrl && (
                                                <button
                                                    type="button"
                                                    onClick={() => setCapturaAbierta({
                                                        url: pedidoLocal.voucherUrl,
                                                        codigo: pedidoLocal.codigo,
                                                        codigoOperacion: pedidoLocal.codigoOperacion
                                                    })}
                                                    className="text-[13px] font-semibold text-[var(--azul-marca)] dark:text-sky-400 hover:underline shrink-0 cursor-pointer"
                                                >
                                                    Ver captura
                                                </button>
                                            )}
                                        </div>
                                    )}

                                    {exitoComprobante && !mostrarFormularioComprobante && (
                                        <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400" role="status">
                                            {exitoComprobante}
                                        </p>
                                    )}

                                    {puedeEditarComprobante && yaTieneComprobante && !requiereReenvioObligatorio && !mostrarFormularioComprobante && (
                                        <div className="flex flex-col items-start gap-1.5 pt-0.5">
                                            <p className="text-[12.5px] text-[var(--texto-secundario)] dark:text-slate-400 leading-snug">
                                                Ya recibimos tu comprobante. Si es el correcto, no necesitas enviar otro.
                                            </p>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setErrorComprobante('');
                                                    setExitoComprobante('');
                                                    setMostrarReemplazoComprobante(true);
                                                }}
                                                className="text-[12.5px] font-semibold text-[var(--azul-marca)] dark:text-sky-400 hover:underline cursor-pointer"
                                            >
                                                ¿Te equivocaste? Reemplazar comprobante
                                            </button>
                                        </div>
                                    )}

                                    {mostrarFormularioComprobante && (
                                        <form onSubmit={handleEnviarComprobante} className="p-3.5 rounded-xl border border-[var(--borde)] dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 space-y-2.5">
                                            <div className="flex items-center justify-between gap-2">
                                                <p className="text-[13px] font-semibold text-[var(--texto)] dark:text-white">
                                                    {yaTieneComprobante
                                                        ? 'Reemplazar comprobante'
                                                        : 'Subir captura o código de operación'}
                                                </p>
                                                {yaTieneComprobante && !requiereReenvioObligatorio && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setMostrarReemplazoComprobante(false);
                                                            setErrorComprobante('');
                                                            setArchivoVoucher(null);
                                                            setPreviewVoucher(null);
                                                            setSizeKbVoucher(0);
                                                            setCodigoOp('');
                                                        }}
                                                        disabled={subiendoComprobante}
                                                        className="text-[12px] font-medium text-[var(--texto-secundario)] hover:text-[var(--texto)] dark:text-slate-400 dark:hover:text-white cursor-pointer"
                                                    >
                                                        Cancelar
                                                    </button>
                                                )}
                                            </div>
                                            {yaTieneComprobante && (
                                                <p className="text-[12px] text-[var(--texto-secundario)] dark:text-slate-400 leading-snug">
                                                    La nueva captura o código reemplazará al comprobante anterior.
                                                </p>
                                            )}
                                            <input
                                                type="text"
                                                value={codigoOp}
                                                onChange={(e) => setCodigoOp(e.target.value)}
                                                placeholder={pedidoLocal.codigoOperacion ? `Actual: ${pedidoLocal.codigoOperacion}` : 'Código de operación (ej. 849201)'}
                                                maxLength={50}
                                                disabled={subiendoComprobante}
                                                className="w-full h-10 px-3 rounded-lg border border-[var(--borde)] dark:border-slate-700 bg-white dark:bg-slate-900 text-[13px] text-[var(--texto)] dark:text-white focus:outline-none focus:border-[var(--azul-marca)]"
                                            />
                                            <label className="flex items-center justify-center gap-2 h-10 px-3 rounded-lg border border-dashed border-[var(--borde)] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-[13px] font-medium text-[var(--texto)] dark:text-slate-200 cursor-pointer transition">
                                                <Upload className="w-4 h-4 text-slate-500" aria-hidden="true" />
                                                <span>{archivoVoucher ? `Captura lista (${sizeKbVoucher} KB)` : 'Adjuntar captura (PNG, JPG o WebP)'}</span>
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={handleSeleccionarVoucher}
                                                    disabled={subiendoComprobante}
                                                    className="hidden"
                                                />
                                            </label>
                                            {previewVoucher && (
                                                <img
                                                    src={previewVoucher}
                                                    alt="Vista previa del comprobante"
                                                    className="max-h-28 mx-auto rounded-lg border border-[var(--linea)] object-contain bg-white"
                                                />
                                            )}
                                            {errorComprobante && (
                                                <p className="text-xs font-medium text-rose-600" role="alert">{errorComprobante}</p>
                                            )}
                                            {exitoComprobante && (
                                                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{exitoComprobante}</p>
                                            )}
                                            <button
                                                type="submit"
                                                disabled={subiendoComprobante}
                                                className="w-full h-10 rounded-lg text-[13px] font-semibold text-white bg-[var(--azul-marca)] hover:brightness-105 transition disabled:opacity-60 cursor-pointer"
                                            >
                                                {subiendoComprobante
                                                    ? 'Enviando...'
                                                    : yaTieneComprobante
                                                        ? 'Reemplazar comprobante'
                                                        : 'Enviar comprobante'}
                                            </button>
                                        </form>
                                    )}
                                </div>

                                {/* 4. Lugar y datos de entrega */}
                                <div className="pt-5">
                                    <h3 className="font-semibold text-[var(--texto)] dark:text-white mb-3 text-[16px]">
                                        Lugar y recepción
                                    </h3>
                                    <dl className="flex flex-col gap-2">
                                        <div className="flex justify-between gap-4">
                                            <dt className="text-[var(--texto-secundario)] dark:text-slate-400 shrink-0">Dirección</dt>
                                            <dd className="font-medium text-[var(--texto)] dark:text-white text-right break-words">
                                                {direccionTexto}
                                            </dd>
                                        </div>
                                        {pedidoLocal.referencia && (
                                            <div className="flex justify-between gap-4">
                                                <dt className="text-[var(--texto-secundario)] dark:text-slate-400 shrink-0">Referencia</dt>
                                                <dd className="text-[var(--texto-secundario)] dark:text-slate-300 text-right break-words">
                                                    {pedidoLocal.referencia}
                                                </dd>
                                            </div>
                                        )}
                                        {fechaProgramadaTexto && (
                                            <div className="flex justify-between gap-4">
                                                <dt className="text-[var(--texto-secundario)] dark:text-slate-400 shrink-0">Fecha prevista</dt>
                                                <dd className="font-medium text-[var(--texto)] dark:text-white text-right">
                                                    {fechaProgramadaTexto}
                                                </dd>
                                            </div>
                                        )}
                                        <div className="flex justify-between gap-4">
                                            <dt className="text-[var(--texto-secundario)] dark:text-slate-400 shrink-0">Turno</dt>
                                            <dd className="font-medium text-[var(--texto)] dark:text-white text-right">
                                                {pedidoLocal.turno || 'Por coordinar'}
                                            </dd>
                                        </div>
                                        {(extras.receptor || pedidoLocal.encargado) && (
                                            <div className="flex justify-between gap-4">
                                                <dt className="text-[var(--texto-secundario)] dark:text-slate-400 shrink-0">Recibe</dt>
                                                <dd className="font-medium text-[var(--texto)] dark:text-white text-right">
                                                    {extras.receptor || pedidoLocal.encargado}
                                                    {extras.telefonoReceptor ? ` · ${extras.telefonoReceptor}` : ''}
                                                </dd>
                                            </div>
                                        )}
                                        {(negocioTexto || rucTexto) && (
                                            <div className="flex justify-between gap-4">
                                                <dt className="text-[var(--texto-secundario)] dark:text-slate-400 shrink-0">Cliente</dt>
                                                <dd className="text-[var(--texto-secundario)] dark:text-slate-300 text-right">
                                                    {negocioTexto}
                                                    {rucTexto && !String(rucTexto).startsWith('TMP-') ? ` · ${rucTexto}` : ''}
                                                </dd>
                                            </div>
                                        )}
                                    </dl>
                                </div>
                            </div>

                            {/* Pie de acciones */}
                            <div className="p-6 border-t border-[var(--linea)] dark:border-slate-800 space-y-2.5 bg-black/[0.02] dark:bg-white/[0.02]">
                                {errorCancelacion && (
                                    <p className="text-[13px] font-medium text-rose-600" role="alert">{errorCancelacion}</p>
                                )}

                                <button
                                    type="button"
                                    onClick={() => {
                                        cerrar();
                                        onRepetir?.(pedidoLocal);
                                    }}
                                    style={{
                                        background: 'linear-gradient(100deg, var(--azul-boton-inicio), var(--azul-boton-fin))'
                                    }}
                                    className="w-full h-11 px-5 rounded-xl text-[14px] font-semibold text-white hover:brightness-105 transition cursor-pointer shadow-[0_2px_8px_rgba(10,120,196,0.22)]"
                                >
                                    Volver a pedir
                                </button>

                                {pedidoLocal.estado_pedido_db === 'Pendiente' &&
                                    pedidoLocal.estadoPago !== 'Validado' && (
                                        confirmandoCancelacion ? (
                                            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 flex items-center justify-between gap-2">
                                                <span className="text-[13px] font-medium text-rose-900 dark:text-rose-200">
                                                    ¿Cancelar este pedido pendiente?
                                                </span>
                                                <div className="flex items-center gap-2 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() => setConfirmandoCancelacion(false)}
                                                        disabled={cancelandoPedido}
                                                        className="px-3 py-1.5 rounded-lg text-[12px] font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 cursor-pointer"
                                                    >
                                                        No
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={handleCancelarPedido}
                                                        disabled={cancelandoPedido}
                                                        className="px-3 py-1.5 rounded-lg text-[12px] font-semibold text-white bg-rose-700 hover:bg-rose-800 disabled:opacity-60 cursor-pointer"
                                                    >
                                                        {cancelandoPedido ? 'Cancelando...' : 'Sí, cancelar'}
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => setConfirmandoCancelacion(true)}
                                                className="w-full py-2 rounded-lg text-[13px] font-medium text-rose-600 dark:text-rose-400 hover:text-rose-700 hover:bg-rose-50/70 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                                            >
                                                Cancelar pedido
                                            </button>
                                        )
                                    )}

                                <div className="text-center pt-0.5">
                                    <a
                                        href={`https://wa.me/51942909367?text=${encodeURIComponent(
                                            `Hola StarLife, consulto por mi pedido ${pedidoLocal.codigo}${negocioTexto ? ` (${negocioTexto})` : ''}.`
                                        )}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-[12.5px] font-medium text-[var(--texto-secundario)] dark:text-slate-400 hover:text-[var(--azul-marca)] hover:underline"
                                    >
                                        ¿Necesitas ayuda? Contactar por WhatsApp
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            <CapturaModal captura={capturaAbierta} onClose={() => setCapturaAbierta(null)} />
        </>
    );
}
