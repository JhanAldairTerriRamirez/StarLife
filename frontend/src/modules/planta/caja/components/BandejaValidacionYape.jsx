import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertCircle, Maximize2 } from 'lucide-react';
import { esYapePagado } from '../../../../utils/mockPedidos';
import { formatearSoles } from '../../../../utils/formatters';
import EmptyState from '../../../../components/ui/EmptyState';
import { FIGMA_ICONS, FIGMA_ILLUS } from '../../../../assets/figma';

const estaValidadoDigital = (p) => Boolean(p && (p.estadoPago === 'Validado' || esYapePagado(p)));

export default function BandejaValidacionYape({
    pedidosPendientes,
    pedidosValidados,
    pedidoSeleccionado,
    turnoAbierto = true,
    guardando = false,
    onSeleccionarPedido,
    onValidarPago,
    onRechazarPago
}) {
    const [subTab, setSubTab] = useState('pendientes'); // 'pendientes' | 'validados'
    const [filtroTexto, setFiltroTexto] = useState('');
    const [codigoOperacionInput, setCodigoOperacionInput] = useState('');
    const [voucherFotoLocal, setVoucherFotoLocal] = useState({});
    const [mostrarRechazoModal, setMostrarRechazoModal] = useState(false);
    const [motivoRechazo, setMotivoRechazo] = useState('Comprobante ilegible o no recibido');
    const [modalZoomFoto, setModalZoomFoto] = useState(null);
    const [errorValidacion, setErrorValidacion] = useState('');

    const inputCodigoRef = useRef(null);
    const codigoOperacionInputRef = useRef(codigoOperacionInput);
    codigoOperacionInputRef.current = codigoOperacionInput;

    const listaActiva = subTab === 'pendientes' ? pedidosPendientes : pedidosValidados;

    const pedidoDetalle =
        pedidoSeleccionado &&
        listaActiva.some((p) => p.id === pedidoSeleccionado.id || (p.codigo && p.codigo === pedidoSeleccionado.codigo))
            ? pedidoSeleccionado
            : null;

    const listaFiltrada = listaActiva.filter((p) => {
        if (!filtroTexto.trim()) return true;
        const q = filtroTexto.toLowerCase().trim();
        return (
            (p.codigo && p.codigo.toLowerCase().includes(q)) ||
            (p.negocio && p.negocio.toLowerCase().includes(q)) ||
            (p.encargado && p.encargado.toLowerCase().includes(q)) ||
            (p.telefono && p.telefono.includes(q)) ||
            (p.codigoOperacion && p.codigoOperacion.toLowerCase().includes(q))
        );
    });

    const fotoActual = pedidoDetalle
        ? voucherFotoLocal[pedidoDetalle.id || pedidoDetalle.codigo] || pedidoDetalle.voucherUrl || null
        : null;

    useEffect(() => {
        if (pedidoDetalle && !estaValidadoDigital(pedidoDetalle)) {
            setCodigoOperacionInput(pedidoDetalle.codigoOperacion || '');
            setErrorValidacion('');
            inputCodigoRef.current?.focus({ preventScroll: true });
        } else if (!pedidoDetalle) {
            setCodigoOperacionInput('');
            setErrorValidacion('');
            setMostrarRechazoModal(false);
            setModalZoomFoto(null);
        }
    }, [pedidoDetalle]);

    const guardarImagenVoucher = (file) => {
        if (!file || !pedidoDetalle) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            const base64 = e.target.result;
            setVoucherFotoLocal((prev) => ({
                ...prev,
                [pedidoDetalle.id || pedidoDetalle.codigo]: base64
            }));
        };
        reader.readAsDataURL(file);
    };

    const handlePaste = (e) => {
        const items = e.clipboardData?.items;
        if (!items) return;
        for (const item of items) {
            if (item.type.indexOf('image') !== -1) {
                const file = item.getAsFile();
                guardarImagenVoucher(file);
                break;
            }
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (file) guardarImagenVoucher(file);
    };

    const handleConfirmar = async (e) => {
        e?.preventDefault();
        if (!pedidoDetalle || !turnoAbierto || guardando) return;
        const opFinal = (codigoOperacionInputRef.current || codigoOperacionInput).trim();
        if (!/^[A-Za-z0-9-]{6,}$/.test(opFinal) || ['undefined', 'null', 'nullnull'].includes(opFinal.toLowerCase())) {
            setErrorValidacion('El código de operación debe ser estrictamente alfanumérico y tener al menos 6 caracteres.');
            return;
        }
        setErrorValidacion('');
        try {
            const ok = await onValidarPago(pedidoDetalle.id || pedidoDetalle.codigo, opFinal);
            if (ok !== false) {
                setCodigoOperacionInput('');
            }
        } catch (err) {
            setErrorValidacion(err?.message || 'No se pudo validar el pago.');
        }
    };

    const handleConfirmarRef = useRef(handleConfirmar);
    handleConfirmarRef.current = handleConfirmar;

    // Atajos de teclado de planta: [Ctrl+Enter] Aprobar / [Alt+R] Rechazar
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (pedidoDetalle && !estaValidadoDigital(pedidoDetalle)) {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                    e.preventDefault();
                    handleConfirmarRef.current();
                } else if (e.altKey && (e.key === 'r' || e.key === 'R')) {
                    e.preventDefault();
                    setMostrarRechazoModal(true);
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [pedidoDetalle]);

    const handleConfirmarRechazo = async () => {
        if (!pedidoDetalle || guardando) return;
        await onRechazarPago(pedidoDetalle.id || pedidoDetalle.codigo, motivoRechazo);
        setMostrarRechazoModal(false);
    };

    const opLimpio = codigoOperacionInput.trim();
    const isCodigoValido =
        /^[A-Za-z0-9-]{6,}$/.test(opLimpio) &&
        !['undefined', 'null', 'nullnull'].includes(opLimpio.toLowerCase());

    return (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-[16px] items-stretch">
            {/* PANEL MAESTRO (5 cols) */}
            <div className="md:col-span-5 bg-white border border-[#dce5ef] rounded-[16px] shadow-[0px_1px_3px_0px_rgba(15,23,42,0.04)] flex flex-col min-h-[560px] overflow-hidden">
                {/* Controles superiores: Subtabs + Buscador */}
                <div className="p-[14px] pb-[10px] space-y-[10px]">
                    <div className="flex items-center gap-[4px] bg-[#f1f5f9] p-[4px] rounded-[10px] text-[12px] leading-[16px] border border-[#e2e8f0]/90">
                        <button
                            type="button"
                            onClick={() => {
                                setSubTab('pendientes');
                                onSeleccionarPedido?.(null);
                            }}
                            className={`flex-1 py-[6px] px-[12px] rounded-[7px] transition-all text-center cursor-pointer ${
                                subTab === 'pendientes'
                                    ? 'bg-white text-[#0f172a] font-semibold shadow-[0px_1px_2px_0px_rgba(15,23,42,0.06)] border border-[#e2e8f0]'
                                    : 'text-[#475569] hover:text-[#0f172a] hover:bg-white/60 font-medium border border-transparent'
                            }`}
                        >
                            Pendientes ({pedidosPendientes.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setSubTab('validados');
                                onSeleccionarPedido?.(null);
                            }}
                            className={`flex-1 py-[6px] px-[12px] rounded-[7px] transition-all text-center cursor-pointer ${
                                subTab === 'validados'
                                    ? 'bg-white text-[#0f172a] font-semibold shadow-[0px_1px_2px_0px_rgba(15,23,42,0.06)] border border-[#e2e8f0]'
                                    : 'text-[#475569] hover:text-[#0f172a] hover:bg-white/60 font-medium border border-transparent'
                            }`}
                        >
                            Validados ({pedidosValidados.length})
                        </button>
                    </div>

                    <div className="relative h-[34px]">
                        <img
                            src={FIGMA_ICONS.searchMuted}
                            alt=""
                            className="size-[14px] absolute left-[11px] top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                        />
                        <input
                            type="text"
                            placeholder="Buscar cliente o código..."
                            value={filtroTexto}
                            onChange={(e) => setFiltroTexto(e.target.value)}
                            className="w-full h-[34px] pl-[34px] pr-[12px] rounded-[8px] border border-[#e2e8f0] text-[12px] text-[#0f172a] placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-sky-700/20 focus:border-[#0369a1] bg-[#f8fafc] focus:bg-white transition-all"
                        />
                    </div>
                </div>

                {/* Lista de comprobantes o Estado Vacío */}
                <div className="flex-1 overflow-y-auto max-h-[460px] px-[14px] pb-[14px] space-y-[10px] flex flex-col">
                    {listaFiltrada.length === 0 ? (
                        <EmptyState
                            variant="complete"
                            title={subTab === 'pendientes' ? '¡No hay pagos pendientes por validar!' : 'Sin comprobantes validados'}
                            description={
                                subTab === 'pendientes'
                                    ? 'No hay comprobantes pendientes de validación.'
                                    : 'No se encontraron comprobantes validados.'
                            }
                            className="flex-1 px-[20px] py-[40px]"
                        />
                    ) : (
                        listaFiltrada.map((item) => {
                            const isSelected =
                                pedidoDetalle &&
                                (pedidoDetalle.id === item.id || pedidoDetalle.codigo === item.codigo);
                            const esPagado = estaValidadoDigital(item);
                            const metaSecundaria =
                                (item.telefono && item.telefono.trim()) ||
                                (item.metodoPago ? `Pago por ${item.metodoPago}` : 'Pago digital');

                            return (
                                <button
                                    key={item.id || item.codigo}
                                    type="button"
                                    onClick={() => onSeleccionarPedido(isSelected ? null : (item.id || item.codigo))}
                                    className={`w-full text-left p-[14px] rounded-[12px] border transition-all duration-150 cursor-pointer block space-y-[8px] ${
                                        isSelected
                                            ? 'bg-[#f0f9ff]/90 border-[#0369a1] ring-1 ring-[#0369a1]/20 shadow-[0px_2px_8px_0px_rgba(3,105,161,0.10)]'
                                            : 'bg-white border-[#dce5ef] shadow-[0px_1px_3px_0px_rgba(15,23,42,0.05)] hover:border-[#94a3b8] hover:shadow-[0px_3px_10px_0px_rgba(15,23,42,0.07)]'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-[8px]">
                                        <div className="flex items-center gap-[6px] min-w-0">
                                            <span className="font-bold text-[13px] leading-[18px] text-[#0f172a] tracking-[-0.1px]">
                                                {item.codigo}
                                            </span>
                                            <span className="text-[#cbd5e1] text-[12px]" aria-hidden="true">·</span>
                                            <span className="text-[12px] leading-[16px] text-[#64748b] truncate">
                                                {item.fecha || 'Hoy'}
                                            </span>
                                        </div>

                                        <span className="font-sans font-bold tabular-nums text-[15px] leading-[20px] text-[#0f172a] shrink-0">
                                            {formatearSoles(item.total || 0)}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between gap-[12px]">
                                        <p
                                            className="text-[14px] leading-[20px] font-semibold text-[#1e293b] truncate min-w-0"
                                            title={item.negocio || item.encargado || 'Cliente'}
                                        >
                                            {item.negocio || item.encargado || 'Cliente'}
                                        </p>
                                        <span className="text-[12px] leading-[16px] text-[#64748b] tabular-nums shrink-0">
                                            {item.cantidad} {Number(item.cantidad) === 1 ? 'bidón' : 'bidones'}
                                        </span>
                                    </div>

                                    <div className="pt-[8px] border-t border-[#f1f5f9] flex items-center justify-between gap-[8px] text-[12px] leading-[16px]">
                                        <span className="text-[#64748b] truncate min-w-0 tabular-nums">
                                            {metaSecundaria}
                                        </span>
                                        <span
                                            className={`inline-flex items-center gap-[5px] px-[8px] py-[2px] rounded-[6px] text-[12px] leading-[16px] font-semibold border shrink-0 tabular-nums ${
                                                esPagado
                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                                            }`}
                                        >
                                            <span
                                                className={`size-[6px] rounded-full ${
                                                    esPagado ? 'bg-emerald-500' : 'bg-amber-500'
                                                }`}
                                                aria-hidden="true"
                                            />
                                            <span>{esPagado ? `Op #${item.codigoOperacion || 'OK'}` : 'Por validar'}</span>
                                        </span>
                                    </div>
                                </button>
                            );
                        })
                    )}
                </div>
            </div>

            {/* PANEL DETALLE (7 cols) */}
            <div className="md:col-span-7 bg-white border border-[#dce5ef] rounded-[16px] shadow-[0px_1px_3px_0px_rgba(15,23,42,0.04)] flex flex-col justify-between min-h-[560px] overflow-hidden">
                {pedidoDetalle ? (() => {
                    const estaValidado = estaValidadoDigital(pedidoDetalle);
                    const telefonoLimpio = (pedidoDetalle.telefono || '').trim();
                    const encargadoDistinto =
                        pedidoDetalle.encargado &&
                        pedidoDetalle.encargado.trim() &&
                        pedidoDetalle.encargado.trim().toLowerCase() !== (pedidoDetalle.negocio || '').trim().toLowerCase()
                            ? pedidoDetalle.encargado.trim()
                            : null;
                    const cantBidones = Number(pedidoDetalle.cantidad || 0);

                    return (
                        <>
                            <div className="p-[20px] flex-1 space-y-[18px] overflow-y-auto">
                                {/* Cabecera limpia sin caja envolvente */}
                                <div className="flex items-start justify-between gap-[16px]">
                                    <div className="min-w-0 space-y-[4px]">
                                        <div className="flex items-center gap-[8px] flex-wrap">
                                            <span className="text-[14px] leading-[20px] font-bold text-[#0f172a] tracking-[-0.1px]">
                                                {pedidoDetalle.codigo}
                                            </span>
                                            <span
                                                className={`inline-flex items-center gap-[5px] px-[8px] py-[2px] rounded-[6px] text-[11px] leading-[16px] font-semibold border ${
                                                    estaValidado
                                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                        : 'bg-amber-50 text-amber-800 border-amber-200'
                                                }`}
                                            >
                                                <span
                                                    className={`size-[6px] rounded-full ${
                                                        estaValidado ? 'bg-emerald-500' : 'bg-amber-500'
                                                    }`}
                                                    aria-hidden="true"
                                                />
                                                <span>{estaValidado ? 'Validado' : 'Por validar'}</span>
                                            </span>
                                        </div>

                                        <h2
                                            className="font-heading text-[18px] leading-[24px] tracking-[-0.35px] font-bold text-[#0f172a] break-words"
                                            title={pedidoDetalle.negocio || 'Cliente'}
                                        >
                                            {pedidoDetalle.negocio || 'Cliente'}
                                        </h2>

                                        <p
                                            className="text-[13px] leading-[18px] text-[#64748b] truncate"
                                            title={pedidoDetalle.direccion || 'Entrega en planta / ruta'}
                                        >
                                            {pedidoDetalle.direccion || 'Entrega en planta / ruta'}
                                        </p>
                                    </div>

                                    <div className="text-right shrink-0">
                                        <span className="text-[12px] leading-[16px] font-medium text-[#64748b] block">
                                            {estaValidado ? 'Monto validado' : 'Monto a validar'}
                                        </span>
                                        <span className="font-sans font-bold tabular-nums text-[22px] leading-[28px] tracking-[-0.4px] text-[#0f172a] block mt-[2px]">
                                            {formatearSoles(pedidoDetalle.total || 0)}
                                        </span>
                                        <span className="text-[12px] leading-[16px] text-[#64748b] block tabular-nums">
                                            {cantBidones} {cantBidones === 1 ? 'bidón de 20L' : 'bidones de 20L'}
                                        </span>
                                    </div>
                                </div>

                                {/* Resumen de metadatos en grilla plana (sin tarjetas dentro de tarjetas) */}
                                <div className="py-[14px] border-y border-[#f1f5f9] grid grid-cols-1 sm:grid-cols-3 gap-x-[16px] gap-y-[12px]">
                                    <div className="min-w-0">
                                        <span className="text-[11px] leading-[16px] font-semibold uppercase tracking-[0.4px] text-[#64748b] block">
                                            Método de pago
                                        </span>
                                        <span className="text-[13px] leading-[18px] font-medium text-[#0f172a] block mt-[2px]">
                                            {pedidoDetalle.metodoPago || 'Yape'}
                                        </span>
                                    </div>

                                    <div className="min-w-0">
                                        <span className="text-[11px] leading-[16px] font-semibold uppercase tracking-[0.4px] text-[#64748b] block">
                                            Entrega programada
                                        </span>
                                        <span className="text-[13px] leading-[18px] font-medium text-[#0f172a] block mt-[2px] truncate" title={pedidoDetalle.turno || 'Por confirmar'}>
                                            {pedidoDetalle.turno || 'Por confirmar'}
                                        </span>
                                    </div>

                                    <div className="min-w-0">
                                        <span className="text-[11px] leading-[16px] font-semibold uppercase tracking-[0.4px] text-[#64748b] block">
                                            Contacto
                                        </span>
                                        <div className="mt-[2px] flex items-center gap-[8px] flex-wrap">
                                            <span className="text-[13px] leading-[18px] font-medium text-[#0f172a] tabular-nums truncate">
                                                {telefonoLimpio || encargadoDistinto || 'No registrado'}
                                            </span>
                                            {!estaValidado && telefonoLimpio && (
                                                <a
                                                    href={`https://wa.me/51${telefonoLimpio.replace(/\D/g, '')}?text=${encodeURIComponent(
                                                        `Hola ${pedidoDetalle.negocio || 'Cliente'}, te saludamos de Planta StarLife. Para autorizar tu pedido ${pedidoDetalle.codigo} por S/ ${(Number(pedidoDetalle.total) || 0).toFixed(2)}, confírmanos tu constancia de pago o N° de operación.`
                                                    )}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-[4px] text-[12px] leading-[16px] font-medium text-[#0369a1] hover:text-sky-800 hover:underline shrink-0"
                                                >
                                                    <img src={FIGMA_ICONS.externalLink} alt="" className="size-[12px]" aria-hidden="true" />
                                                    <span>WhatsApp</span>
                                                </a>
                                            )}
                                        </div>
                                        {encargadoDistinto && telefonoLimpio && (
                                            <span className="text-[11px] leading-[16px] text-[#64748b] block truncate">
                                                {encargadoDistinto}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Comprobante de pago (superficie única, sin doble caja anidada) */}
                                <div className="space-y-[8px]">
                                    <div className="flex items-center justify-between text-[13px] leading-[18px]">
                                        <span className="font-semibold text-[#0f172a]">Comprobante de pago</span>
                                        {!estaValidado && (
                                            <label className="text-[#0369a1] hover:text-sky-800 text-[12px] font-medium cursor-pointer inline-flex items-center gap-[5px]">
                                                <img src={FIGMA_ICONS.paperclipBlue} alt="" className="size-[12px]" aria-hidden="true" />
                                                <span>{fotoActual ? 'Cambiar imagen' : 'Adjuntar imagen'}</span>
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={handleFileChange}
                                                    className="hidden"
                                                />
                                            </label>
                                        )}
                                    </div>

                                    {fotoActual ? (
                                        <div className="relative rounded-[12px] border border-[#e2e8f0] bg-[#f8fafc] p-[12px] flex items-center justify-center overflow-hidden">
                                            <img
                                                src={fotoActual}
                                                alt="Comprobante de pago"
                                                className="max-h-[210px] w-auto object-contain rounded-[8px]"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setModalZoomFoto(fotoActual)}
                                                className="absolute top-[10px] right-[10px] h-[28px] px-[10px] rounded-[6px] bg-slate-900/80 hover:bg-slate-900 text-white text-[12px] font-medium flex items-center gap-[5px] cursor-pointer transition-colors"
                                            >
                                                <Maximize2 className="size-[12px]" />
                                                <span>Ampliar</span>
                                            </button>
                                        </div>
                                    ) : estaValidado ? (
                                        <div className="rounded-[12px] border border-[#e2e8f0] bg-[#f8fafc]/60 px-[16px] py-[22px] text-center text-[12px] leading-[18px] text-[#64748b]">
                                            Validado directamente con código de operación (sin imagen adjunta).
                                        </div>
                                    ) : (
                                        <div
                                            onPaste={handlePaste}
                                            tabIndex={0}
                                            className="rounded-[12px] border border-dashed border-[#cbd5e1] bg-[#f8fafc]/70 hover:border-[#94a3b8] p-[18px] flex flex-col items-center text-center gap-[6px] focus:outline-none focus:ring-2 focus:ring-[#0369a1]/25 transition-colors"
                                        >
                                            <div className="relative size-[52px] shrink-0 overflow-hidden">
                                                <div className="absolute inset-[5.11%_2.9%_4.55%_2.9%]">
                                                    <img
                                                        alt=""
                                                        className="block max-w-none size-full"
                                                        src={FIGMA_ILLUS.attachVoucher}
                                                    />
                                                </div>
                                            </div>
                                            <p className="font-semibold text-[13px] leading-[18px] text-[#17356b]">
                                                Sin imagen adjunta
                                            </p>
                                            <p className="text-[12px] leading-[18px] text-[#5c7290] max-w-[340px]">
                                                Pega una captura con <span className="font-semibold text-[#17356b]">Ctrl+V</span>, adjunta un archivo o valida directo con el N° de operación.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Pie de acciones principales (sin doble caja anidada) */}
                            <div className="px-[20px] pb-[20px] pt-[14px] border-t border-[#f1f5f9]">
                                {!estaValidado ? (
                                    <form onSubmit={handleConfirmar} className="space-y-[8px]">
                                        <div className="flex flex-col sm:flex-row gap-[8px]">
                                            <div className="flex-1">
                                                <input
                                                    ref={inputCodigoRef}
                                                    type="text"
                                                    placeholder="N° de operación (mínimo 6 caracteres)"
                                                    value={codigoOperacionInput}
                                                    onChange={(e) => {
                                                        setCodigoOperacionInput(e.target.value);
                                                        if (errorValidacion) setErrorValidacion('');
                                                    }}
                                                    className={`w-full h-[40px] px-[12px] rounded-[8px] border text-[14px] text-[#0f172a] placeholder:text-[#9ca3af] font-medium tabular-nums bg-white focus:outline-none ${
                                                        errorValidacion
                                                            ? 'border-rose-400 focus:ring-2 focus:ring-rose-500'
                                                            : 'border-[#e2e8f0] focus:ring-2 focus:ring-[#0369a1] focus:border-[#0369a1]'
                                                    }`}
                                                />
                                            </div>

                                            <button
                                                type="submit"
                                                disabled={!isCodigoValido || !turnoAbierto || guardando}
                                                className={`h-[40px] px-[16px] rounded-[8px] text-white text-[14px] leading-[20px] font-semibold transition-all duration-140 flex items-center justify-center shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] active:scale-[0.98] shrink-0 ${
                                                    isCodigoValido && turnoAbierto && !guardando
                                                        ? 'bg-[#0369a1] hover:bg-sky-600 active:bg-sky-800 cursor-pointer'
                                                        : 'bg-[#cbd5e1] text-white cursor-not-allowed opacity-60'
                                                }`}
                                            >
                                                <span>{!turnoAbierto ? 'Abre caja para validar' : guardando ? 'Validando...' : 'Validar pago'}</span>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => setMostrarRechazoModal(true)}
                                                className="h-[40px] px-[12px] rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300 text-[#334155] text-[12px] leading-[16px] font-semibold transition-all duration-140 cursor-pointer shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] active:scale-[0.98] shrink-0"
                                            >
                                                Rechazar
                                            </button>
                                        </div>

                                        {errorValidacion ? (
                                            <span className="text-[12px] leading-[16px] text-rose-600 font-medium block">
                                                {errorValidacion}
                                            </span>
                                        ) : (
                                            <span className="text-[12px] leading-[16px] text-[#64748b] block">
                                                Ingresa el código de operación real (mínimo 6 caracteres alfanuméricos). Presiona Enter para validar.
                                            </span>
                                        )}
                                    </form>
                                ) : (
                                    <div className="px-[14px] py-[11px] rounded-[10px] bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-[12px] text-[13px] leading-[18px] text-emerald-900">
                                        <span className="font-medium inline-flex items-center gap-[8px]">
                                            <span className="size-[7px] rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
                                            <span>
                                                Pago validado · N° Operación:{' '}
                                                <strong className="tabular-nums font-bold">
                                                    #{pedidoDetalle.codigoOperacion || 'S/N'}
                                                </strong>
                                            </span>
                                        </span>
                                        <span className="font-semibold text-emerald-800 shrink-0">Despacho autorizado</span>
                                    </div>
                                )}
                            </div>
                        </>
                    );
                })() : (
                    <EmptyState
                        variant="guide"
                        title="Bandeja de Validación de Comprobantes"
                        description="Selecciona un pedido de la lista para inspeccionar y validar."
                        className="flex-1 px-[32px] py-[40px]"
                    />
                )}
            </div>

            {/* Modal de Rechazo */}
            {mostrarRechazoModal &&
                createPortal(
                    <div className="fixed inset-0 z-[100] bg-[rgba(15,23,42,0.45)] backdrop-blur-[2px] flex items-center justify-center p-4">
                        <div className="bg-white rounded-[8px] border border-[#e2e8f0] max-w-sm w-full p-4 space-y-3 shadow-xl">
                            <div className="flex items-center gap-2 text-rose-700 font-semibold text-sm">
                                <AlertCircle className="w-4 h-4" />
                                <span>Rechazar comprobante</span>
                            </div>
                            <p className="text-xs text-slate-600">
                                Indica el motivo por el cual no se valida el pago del pedido{' '}
                                <strong>{pedidoDetalle?.codigo}</strong>:
                            </p>
                            <select
                                value={motivoRechazo}
                                onChange={(e) => setMotivoRechazo(e.target.value)}
                                className="w-full h-9 px-2.5 rounded-[8px] border border-slate-200 text-xs text-slate-900 bg-white"
                            >
                                <option value="Comprobante ilegible o no recibido">Comprobante ilegible o no recibido</option>
                                <option value="Monto del voucher no coincide con el pedido">Monto no coincide con el total</option>
                                <option value="Destinatario del pago incorrecto">Destinatario del pago incorrecto</option>
                                <option value="Código de operación duplicado o falso">Operación duplicada o falsa</option>
                            </select>
                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setMostrarRechazoModal(false)}
                                    className="h-8 px-3 rounded-[8px] border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="button"
                                    onClick={handleConfirmarRechazo}
                                    className="h-8 px-3 rounded-[8px] bg-rose-700 hover:bg-rose-600 active:bg-rose-800 text-white text-xs font-semibold shadow-2xs active:scale-[0.98] transition-all cursor-pointer"
                                >
                                    Confirmar rechazo
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

            {/* Modal de Zoom de Imagen */}
            {modalZoomFoto &&
                createPortal(
                    <div
                        onClick={() => setModalZoomFoto(null)}
                        className="fixed inset-0 z-[100] bg-[rgba(15,23,42,0.55)] backdrop-blur-[2px] flex items-center justify-center p-4"
                    >
                        <div
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white rounded-[8px] p-3 max-w-xl w-full space-y-2 border border-slate-200 shadow-xl"
                        >
                            <div className="flex justify-between items-center text-xs font-semibold text-slate-800">
                                <span>Comprobante {pedidoDetalle?.codigo}</span>
                                <button
                                    onClick={() => setModalZoomFoto(null)}
                                    className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                            <img
                                src={modalZoomFoto}
                                alt="Comprobante ampliado"
                                className="max-h-[70vh] w-auto mx-auto object-contain rounded"
                            />
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
}
