import React, { useState, useRef, useEffect } from 'react';
import { X, AlertCircle, Maximize2, Loader2 } from 'lucide-react';
import { formatearSoles } from '../../../../utils/formatters';
import EmptyState from '../../../../components/ui/EmptyState';
import { FIGMA_ICONS, FIGMA_ILLUS } from '../../../../assets/figma';

function esDigitalValidado(pedido) {
    return pedido?.estadoPago === 'Validado';
}

export default function BandejaValidacionYape({
    pedidosPendientes = [],
    pedidosValidados = [],
    pedidoSeleccionado,
    onSeleccionarPedido,
    onValidarPago,
    onRechazarPago,
    loadingValidar = false,
    loadingRechazar = false,
    loadingDigitales = false,
    errorDigitales = null
}) {
    const [subTab, setSubTab] = useState('pendientes'); // 'pendientes' | 'validados'
    const [filtroTexto, setFiltroTexto] = useState('');
    const [codigoOperacionInput, setCodigoOperacionInput] = useState('');
    const [voucherFotoLocal, setVoucherFotoLocal] = useState({});
    const [imgErrorMap, setImgErrorMap] = useState({});
    const [mostrarRechazoModal, setMostrarRechazoModal] = useState(false);
    const [motivoRechazo, setMotivoRechazo] = useState('Comprobante ilegible o no recibido');
    const [modalZoomFoto, setModalZoomFoto] = useState(null);
    const [errorValidacion, setErrorValidacion] = useState('');

    const inputCodigoRef = useRef(null);
    const codigoOperacionInputRef = useRef(codigoOperacionInput);
    codigoOperacionInputRef.current = codigoOperacionInput;

    const listaActiva = subTab === 'pendientes' ? pedidosPendientes : pedidosValidados;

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

    const pedidoKey = pedidoSeleccionado ? (pedidoSeleccionado.id || pedidoSeleccionado.codigo) : null;
    const fotoActual = pedidoSeleccionado
        ? voucherFotoLocal[pedidoKey] || (!imgErrorMap[pedidoKey] ? pedidoSeleccionado.voucherUrl : null) || null
        : null;

    useEffect(() => {
        if (pedidoSeleccionado && !esDigitalValidado(pedidoSeleccionado)) {
            setCodigoOperacionInput(pedidoSeleccionado.codigoOperacion || '');
            setErrorValidacion('');
            setMostrarRechazoModal(false);
            const timer = setTimeout(() => {
                inputCodigoRef.current?.focus({ preventScroll: true });
            }, 40);
            return () => clearTimeout(timer);
        }
    }, [pedidoKey, pedidoSeleccionado]);

    const guardarImagenVoucher = (file) => {
        if (!file || !pedidoSeleccionado) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            const base64 = e.target.result;
            setVoucherFotoLocal((prev) => ({
                ...prev,
                [pedidoKey]: base64
            }));
            setImgErrorMap((prev) => ({ ...prev, [pedidoKey]: false }));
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

    const opLimpio = codigoOperacionInput.trim();
    const tieneCapturaCliente = Boolean(pedidoSeleccionado?.voucherUrl);
    const codigoValidoSiExiste =
        /^[A-Za-z0-9]{4,}$/.test(opLimpio) &&
        !['undefined', 'null', 'nullnull'].includes(opLimpio.toLowerCase());
    const puedeValidar = (opLimpio.length === 0 && tieneCapturaCliente) || codigoValidoSiExiste;

    const handleConfirmar = async (e) => {
        e?.preventDefault();
        if (!pedidoSeleccionado || loadingValidar || loadingRechazar) return;
        const opFinal = (codigoOperacionInputRef.current || codigoOperacionInput).trim();
        if (opFinal.length > 0 && (!/^[A-Za-z0-9]{4,}$/.test(opFinal) || ['undefined', 'null', 'nullnull'].includes(opFinal.toLowerCase()))) {
            setErrorValidacion('El código de operación debe ser alfanumérico y tener al menos 4 caracteres.');
            return;
        }
        if (opFinal.length === 0 && !tieneCapturaCliente) {
            setErrorValidacion('Ingresa el N° de operación (mínimo 4 caracteres) si el pedido no adjuntó captura.');
            return;
        }
        setErrorValidacion('');
        await onValidarPago(pedidoSeleccionado.id || pedidoSeleccionado.codigo, opFinal);
        setCodigoOperacionInput('');
    };

    const handleConfirmarRef = useRef(handleConfirmar);
    handleConfirmarRef.current = handleConfirmar;

    // Atajos de teclado de planta: [Ctrl+Enter] Aprobar / [Alt+R] Rechazar
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (pedidoSeleccionado && !esDigitalValidado(pedidoSeleccionado)) {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                    e.preventDefault();
                    handleConfirmarRef.current();
                } else if (e.altKey && (e.key === 'r' || e.key === 'R')) {
                    e.preventDefault();
                    setMostrarRechazoModal(true);
                } else if (e.key === 'Escape') {
                    setMostrarRechazoModal(false);
                    setModalZoomFoto(null);
                }
            } else if (e.key === 'Escape') {
                setModalZoomFoto(null);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [pedidoSeleccionado]);

    const handleConfirmarRechazo = async () => {
        if (!pedidoSeleccionado || loadingRechazar || loadingValidar) return;
        await onRechazarPago(pedidoSeleccionado.id || pedidoSeleccionado.codigo, motivoRechazo);
        setMostrarRechazoModal(false);
    };

    return (
        <div className="border border-[#dce5ef] rounded-[12px] bg-white overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[560px]">
            {/* PANEL MAESTRO (5 cols) */}
            <div
                className={`md:col-span-5 border-b md:border-b-0 md:border-r border-[#e2e8f0] flex flex-col ${
                    listaFiltrada.length === 0 ? 'bg-white' : 'bg-[#f8fafc]'
                }`}
            >
                {/* Controles superiores: Subtabs + Buscador */}
                <div className="p-[12px] border-b border-[#e2e8f0] bg-white space-y-[8px]">
                    <div className="flex items-center gap-[4px] bg-[#f1f5f9] p-[4px] rounded-[999px] text-[12px] leading-[16px] border border-[rgba(226,232,240,0.8)] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                        <button
                            type="button"
                            onClick={() => setSubTab('pendientes')}
                            className={`flex-1 py-[6px] px-[12px] rounded-[999px] transition-all text-center cursor-pointer ${
                                subTab === 'pendientes'
                                    ? 'bg-white text-[#0f172a] font-semibold shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] border border-[rgba(226,232,240,0.8)]'
                                    : 'text-[#475569] hover:text-[#0f172a] hover:bg-white/60 font-medium border border-transparent'
                            }`}
                        >
                            Pendientes ({pedidosPendientes.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setSubTab('validados')}
                            className={`flex-1 py-[6px] px-[12px] rounded-[999px] transition-all text-center cursor-pointer ${
                                subTab === 'validados'
                                    ? 'bg-white text-[#0f172a] font-semibold shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] border border-[rgba(226,232,240,0.8)]'
                                    : 'text-[#475569] hover:text-[#0f172a] hover:bg-white/60 font-medium border border-transparent'
                            }`}
                        >
                            Validados ({pedidosValidados.length})
                        </button>
                    </div>

                    <div className="relative h-[30px]">
                        <img
                            src={FIGMA_ICONS.searchMuted}
                            alt=""
                            className="size-[14px] absolute left-[10px] top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                        />
                        <input
                            type="text"
                            placeholder="Buscar cliente o código..."
                            value={filtroTexto}
                            onChange={(e) => setFiltroTexto(e.target.value)}
                            className="w-full h-[30px] pl-[32px] pr-[12px] rounded-[6px] border border-[#e2e8f0] text-[12px] text-[#0f172a] placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-sky-700/20 focus:border-[#0369a1] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] transition-all bg-white"
                        />
                    </div>
                </div>

                {loadingDigitales && (
                    <div role="status" className="px-4 py-2 text-xs text-sky-900 bg-sky-50 border-b border-sky-100 flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-700" />
                        <span>Consultando pagos en StarLife...</span>
                    </div>
                )}

                {errorDigitales && (
                    <div role="alert" className="px-4 py-3 text-xs text-rose-900 bg-rose-50 border-b border-rose-200">
                        No se pudieron cargar los pagos: {errorDigitales}
                    </div>
                )}

                {/* Lista de comprobantes o Estado Vacío */}
                <div className="flex-1 overflow-y-auto divide-y divide-[#e2e8f0] max-h-[520px] flex flex-col">
                    {!loadingDigitales && !errorDigitales && listaFiltrada.length === 0 ? (
                        <EmptyState
                            variant="complete"
                            title={subTab === 'pendientes' ? '¡No hay pagos pendientes por validar!' : 'Sin comprobantes validados'}
                            description={
                                subTab === 'pendientes'
                                    ? 'No hay comprobantes pendientes de validación.'
                                    : 'No se encontraron comprobantes validados.'
                            }
                            className="pt-[40px] pb-[24px] px-[24px] flex-1"
                        />
                    ) : (
                        listaFiltrada.map((item) => {
                            const isSelected =
                                pedidoSeleccionado &&
                                (pedidoSeleccionado.id === item.id || pedidoSeleccionado.codigo === item.codigo);
                            const esPagado = esDigitalValidado(item);

                            return (
                                <button
                                    key={item.id || item.codigo}
                                    type="button"
                                    onClick={() => onSeleccionarPedido(item.id || item.codigo)}
                                    className={`w-full text-left p-[12px] transition-colors cursor-pointer block border-l-2 ${
                                        isSelected
                                            ? 'bg-white border-l-[#0369a1] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]'
                                            : 'border-l-transparent hover:bg-slate-100/80'
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-[8px]">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-[6px]">
                                                <span className="font-semibold text-[12px] leading-[16px] text-[#0f172a]">
                                                    {item.codigo}
                                                </span>
                                                <span className="text-[12px] leading-[16px] text-[#64748b]">
                                                    {item.fecha ? 'Hoy' : 'Reciente'}
                                                </span>
                                            </div>
                                            <p
                                                className="text-[14px] leading-[20px] font-medium text-[#1e293b] truncate mt-[2px]"
                                                title={item.negocio || item.encargado || 'Cliente'}
                                            >
                                                {item.negocio || item.encargado || 'Cliente'}
                                            </p>
                                        </div>

                                        <div className="text-right shrink-0">
                                            <span className="font-sans font-semibold tabular-nums text-right text-[14px] leading-[20px] text-[#0f172a] block">
                                                {formatearSoles(item.total || 0)}
                                            </span>
                                            <span className="text-[12px] leading-[16px] text-[#64748b] block">
                                                {item.cantidad} env.
                                            </span>
                                        </div>
                                    </div>

                                    <div className="mt-[4px] flex items-center justify-between text-[12px] leading-[16px]">
                                        <span className="text-[#64748b] truncate max-w-[170px]">
                                            {item.telefono}
                                        </span>
                                        <span
                                            className={`px-[8px] py-[2px] rounded-[6px] text-[12px] leading-[16px] font-medium border shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] ${
                                                esPagado
                                                    ? 'bg-white text-[#334155] border-[#e2e8f0]'
                                                    : 'bg-white text-[#92400e] border-[rgba(253,230,138,0.8)]'
                                            }`}
                                        >
                                            {esPagado
                                                ? `Op #${item.codigoOperacion || 'OK'}`
                                                : item.voucherUrl
                                                ? 'Con captura'
                                                : item.codigoOperacion
                                                ? `Op #${item.codigoOperacion}`
                                                : 'Por validar'}
                                        </span>
                                    </div>
                                </button>
                            );
                        })
                    )}
                </div>
            </div>

            {/* PANEL DETALLE (7 cols) */}
            <div className="md:col-span-7 flex flex-col justify-between bg-white min-h-[560px]">
                {pedidoSeleccionado ? (
                    <>
                        {/* Cabecera del detalle */}
                        <div className="p-[16px] border-b border-[#e2e8f0]">
                            <div className="flex items-start justify-between gap-[12px]">
                                <div className="min-w-0">
                                    <div className="flex items-center gap-[8px]">
                                        <span className="text-[14px] leading-[20px] font-bold text-[#0f172a]">
                                            {pedidoSeleccionado.codigo}
                                        </span>
                                        <span className="text-[#cbd5e1] text-[16px] leading-[24px]">·</span>
                                        <span className="text-[12px] leading-[16px] text-[#475569]">
                                            Turno: {pedidoSeleccionado.turno || 'Mañana'}
                                        </span>
                                    </div>
                                    <h2
                                        className="font-heading text-[16px] leading-[24px] tracking-[-0.4px] font-semibold text-[#0f172a] mt-[2px] break-words"
                                        title={pedidoSeleccionado.negocio || 'Cliente'}
                                    >
                                        {pedidoSeleccionado.negocio || 'Cliente'}
                                    </h2>
                                    <p
                                        className="text-[14px] leading-[20px] text-[#64748b] truncate"
                                        title={pedidoSeleccionado.direccion || 'Entrega en planta / ruta'}
                                    >
                                        {pedidoSeleccionado.direccion || 'Entrega en planta / ruta'}
                                    </p>
                                </div>

                                <div className="text-right shrink-0">
                                    <span className="text-[12px] leading-[16px] text-[#64748b] block">Total a validar</span>
                                    <span className="font-sans font-bold tabular-nums text-right text-[20px] leading-[28px] text-[#0f172a] block">
                                        {formatearSoles(pedidoSeleccionado.total || 0)}
                                    </span>
                                    <span className="text-[12px] leading-[16px] text-[#64748b] block">
                                        {pedidoSeleccionado.cantidad} bidones de 20L
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Cuerpo: Tarjetas Receptor / Origen + Comprobante Adjunto */}
                        <div className="p-[16px] flex-1 space-y-[16px] overflow-y-auto">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-[12px] text-[12px] leading-[16px]">
                                <div className="border border-[#e2e8f0] rounded-[8px] p-[12px] space-y-[6px] bg-[#f8fafc]">
                                    <span className="text-[12px] font-semibold text-[#64748b] uppercase tracking-[0.6px] block">
                                        Receptor
                                    </span>
                                    <div className="flex justify-between pt-[2px]">
                                        <span className="text-[#64748b]">Contacto:</span>
                                        <span className="font-medium text-[#1e293b]">
                                            {pedidoSeleccionado.encargado || 'Titular'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-[#64748b]">Teléfono:</span>
                                        <span className="font-medium text-[#1e293b] tabular-nums">
                                            {pedidoSeleccionado.telefono || 'Sin teléfono'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-[#64748b]">Canje envases:</span>
                                        <span className="font-medium text-[#1e293b]">1x1 Multimarca</span>
                                    </div>
                                </div>

                                <div className="border border-[#e2e8f0] rounded-[8px] p-[12px] space-y-[10px] bg-[#f8fafc] flex flex-col justify-between">
                                    <div>
                                        <span className="text-[12px] font-semibold text-[#64748b] uppercase tracking-[0.6px] block">
                                            Origen
                                        </span>
                                        <p className="text-[#475569] text-[12px] mt-[6px] flex items-center gap-[6px] flex-wrap">
                                            <span>{pedidoSeleccionado.metodoPago || 'Yape / Transferencia'}</span>
                                            <span className="inline-block px-[6px] py-[2px] rounded-[4px] text-[12px] leading-[16px] font-medium bg-[#fffbeb] text-[#b45309]">
                                                {tieneCapturaCliente ? 'Captura enviada' : 'Por validar'}
                                            </span>
                                        </p>
                                    </div>
                                    <a
                                        href={`https://wa.me/51${(pedidoSeleccionado.telefono || '942909367').replace(/\D/g, '')}?text=${encodeURIComponent(
                                            `Hola ${pedidoSeleccionado.negocio || 'Cliente'}, te saludamos de Planta StarLife. Para autorizar tu pedido ${pedidoSeleccionado.codigo} por S/ ${(Number(pedidoSeleccionado.total) || 0).toFixed(2)}, confírmanos tu voucher o N° de operación.`
                                        )}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="h-[32px] px-[10px] rounded-[8px] border border-[#e2e8f0] bg-white text-[#334155] hover:bg-slate-100 text-[12px] font-medium transition-colors flex items-center justify-center gap-[6px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]"
                                    >
                                        <img src={FIGMA_ICONS.externalLink} alt="" className="size-[14px]" aria-hidden="true" />
                                        <span>Abrir chat de WhatsApp</span>
                                    </a>
                                </div>
                            </div>

                            {/* Zona Comprobante Adjunto */}
                            <div
                                onPaste={handlePaste}
                                tabIndex={0}
                                className="border border-[#e1eafe] rounded-[12px] p-[14px] bg-[#f7faff] space-y-[12px] focus:outline-none focus:ring-1 focus:ring-[#0369a1]"
                            >
                                <div className="flex items-center justify-between text-[12px] leading-[16px]">
                                    <span className="font-medium text-[#334155]">Comprobante adjunto</span>
                                    <label className="text-[#0369a1] hover:text-sky-800 font-medium cursor-pointer inline-flex items-center gap-[4px]">
                                        <img src={FIGMA_ICONS.paperclipBlue} alt="" className="size-[12px]" aria-hidden="true" />
                                        <span>{fotoActual ? 'Cambiar vista local' : 'Adjuntar vista local'}</span>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleFileChange}
                                            className="hidden"
                                        />
                                    </label>
                                </div>

                                {fotoActual ? (
                                    <div className="relative border border-[#dce5ef] rounded-[8px] overflow-hidden bg-white max-h-[180px] flex items-center justify-center">
                                        <img
                                            src={fotoActual}
                                            alt="Comprobante"
                                            onError={() => setImgErrorMap((prev) => ({ ...prev, [pedidoKey]: true }))}
                                            className="max-h-[180px] w-auto object-contain"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setModalZoomFoto(fotoActual)}
                                            className="absolute top-2 right-2 h-7 px-2 rounded bg-slate-900/80 hover:bg-slate-900 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
                                        >
                                            <Maximize2 className="w-3 h-3" />
                                            <span>Ampliar</span>
                                        </button>
                                    </div>
                                ) : (
                                    <div className="py-[12px] flex flex-col items-center text-center gap-[6px]">
                                        <div className="relative size-[64px] shrink-0 overflow-hidden">
                                            <div className="absolute inset-[5.11%_2.9%_4.55%_2.9%]">
                                                <img
                                                    alt=""
                                                    className="block max-w-none size-full"
                                                    src={FIGMA_ILLUS.attachVoucher}
                                                />
                                            </div>
                                        </div>
                                        <p className="font-semibold text-[13px] leading-[20px] text-[#17356b]">
                                            {imgErrorMap[pedidoKey] ? 'No se pudo cargar la captura' : 'Sin imagen adjunta'}
                                        </p>
                                        <p className="text-[12px] leading-[18px] text-[#5c7290]">
                                            Puedes pegar con{' '}
                                            <span className="font-semibold text-[#17356b]">Ctrl+V</span>{' '}
                                            o validar directamente con el N° de operación.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Pie de acciones principales */}
                        <div className="p-[12px] border-t border-[#e2e8f0] bg-[#f8fafc] space-y-[8px]">
                            {!esDigitalValidado(pedidoSeleccionado) ? (
                                <form onSubmit={handleConfirmar} className="space-y-[8px]">
                                    <div className="flex flex-col sm:flex-row gap-[8px]">
                                        <div className="flex-1">
                                            <input
                                                ref={inputCodigoRef}
                                                type="text"
                                                placeholder={tieneCapturaCliente ? 'N° de operación (opcional si ya tiene captura)' : 'N° de operación (mínimo 4 caracteres)'}
                                                value={codigoOperacionInput}
                                                onChange={(e) => {
                                                    setCodigoOperacionInput(e.target.value);
                                                    if (errorValidacion) setErrorValidacion('');
                                                }}
                                                disabled={loadingValidar || loadingRechazar}
                                                className={`w-full h-[40px] px-[12px] rounded-[8px] border text-[14px] text-[#0f172a] placeholder:text-[#9ca3af] font-medium tabular-nums bg-white focus:outline-none disabled:opacity-50 ${
                                                    errorValidacion
                                                        ? 'border-rose-400 focus:ring-2 focus:ring-rose-500'
                                                        : 'border-[#e2e8f0] focus:ring-2 focus:ring-[#0369a1] focus:border-[#0369a1]'
                                                }`}
                                            />
                                        </div>

                                        <button
                                            type="submit"
                                            disabled={!puedeValidar || loadingValidar || loadingRechazar}
                                            className={`h-[40px] px-[16px] rounded-[8px] text-white text-[14px] leading-[20px] font-semibold transition-all duration-140 flex items-center justify-center gap-[6px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] active:scale-[0.98] shrink-0 ${
                                                puedeValidar && !loadingValidar && !loadingRechazar
                                                    ? 'bg-[#0369a1] hover:bg-sky-600 active:bg-sky-800 cursor-pointer'
                                                    : 'bg-[#cbd5e1] text-white cursor-not-allowed opacity-60'
                                            }`}
                                        >
                                            {loadingValidar ? (
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                            ) : (
                                                <img src={FIGMA_ICONS.checkLight} alt="" className="size-[16px] shrink-0" aria-hidden="true" />
                                            )}
                                            <span>{loadingValidar ? 'Validando...' : '[Ctrl+Enter] Validar pago'}</span>
                                        </button>

                                        <button
                                            type="button"
                                            disabled={loadingValidar || loadingRechazar}
                                            onClick={() => setMostrarRechazoModal(true)}
                                            className="h-[40px] px-[12px] rounded-[8px] border border-[#e2e8f0] bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300 text-[#334155] text-[12px] leading-[16px] font-semibold transition-all duration-140 cursor-pointer shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] active:scale-[0.98] shrink-0 disabled:opacity-40"
                                        >
                                            [Alt+R] Rechazar
                                        </button>
                                    </div>

                                    {errorValidacion ? (
                                        <span className="text-[12px] leading-[16px] text-rose-600 font-medium block">
                                            {errorValidacion}
                                        </span>
                                    ) : (
                                        <span className="text-[12px] leading-[16px] text-[#64748b] block">
                                            {tieneCapturaCliente
                                                ? 'Verifica la captura adjunta o registra el código de operación. Presiona Enter para validar.'
                                                : 'Ingresa el código de operación real (mínimo 4 caracteres alfanuméricos). Presiona Enter para validar.'}
                                        </span>
                                    )}
                                </form>
                            ) : (
                                <div className="p-2.5 rounded-[8px] bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs text-emerald-800">
                                    <span className="font-medium">
                                        Pago validado · N° Operación:{' '}
                                        <strong className="tabular-nums">
                                            #{pedidoSeleccionado.codigoOperacion || 'S/N'}
                                        </strong>
                                    </span>
                                    <span className="font-semibold text-emerald-900">Despacho autorizado</span>
                                </div>
                            )}
                        </div>
                    </>
                ) : (
                    <EmptyState
                        variant="guide"
                        title="Bandeja de Validación de Comprobantes"
                        description="Selecciona un pedido de la lista para inspeccionar y validar."
                        className="pt-[131px] pb-[24px] px-[32px] flex-1"
                    />
                )}
            </div>

            {/* Modal de Rechazo */}
            {mostrarRechazoModal && (
                <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-[8px] border border-[#e2e8f0] max-w-sm w-full p-4 space-y-3">
                        <div className="flex items-center gap-2 text-rose-700 font-semibold text-sm">
                            <AlertCircle className="w-4 h-4" />
                            <span>Rechazar comprobante</span>
                        </div>
                        <p className="text-xs text-slate-600">
                            Indica el motivo por el cual no se valida el pago del pedido{' '}
                            <strong>{pedidoSeleccionado?.codigo}</strong>:
                        </p>
                        <select
                            value={motivoRechazo}
                            onChange={(e) => setMotivoRechazo(e.target.value)}
                            disabled={loadingRechazar}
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
                                disabled={loadingRechazar}
                                onClick={() => setMostrarRechazoModal(false)}
                                className="h-8 px-3 rounded-[8px] border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                disabled={loadingRechazar || loadingValidar}
                                onClick={handleConfirmarRechazo}
                                className="h-8 px-3 rounded-[8px] bg-rose-700 hover:bg-rose-600 active:bg-rose-800 text-white text-xs font-semibold shadow-2xs active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                            >
                                {loadingRechazar ? 'Rechazando...' : 'Confirmar rechazo'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de Zoom de Imagen */}
            {modalZoomFoto && (
                <div
                    onClick={() => setModalZoomFoto(null)}
                    className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-[8px] p-3 max-w-xl w-full space-y-2 border border-slate-200"
                    >
                        <div className="flex justify-between items-center text-xs font-semibold text-slate-800">
                            <span>Comprobante {pedidoSeleccionado?.codigo}</span>
                            <button
                                type="button"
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
                </div>
            )}
        </div>
    );
}
