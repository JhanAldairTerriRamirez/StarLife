import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
    Search,
    CheckCircle2,
    Clock,
    X,
    MessageCircle,
    Smartphone,
    Eye,
    ShieldCheck,
    AlertCircle,
    Copy,
    Check,
    MapPin,
    Upload,
    Maximize2,
    Trash2,
    Paperclip,
    ChevronRight,
    ImageOff,
    Loader2
} from 'lucide-react';

// Helper local: un pedido de la API está "ya validado" si su estadoPago es 'Validado'
function esDigitalValidado(pedido) {
    if (!pedido) return false;
    return pedido.estadoPago === 'Validado';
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
    const [copiado, setCopiado] = useState(false);
    const [voucherFotoLocal, setVoucherFotoLocal] = useState({});
    const [modalZoomFoto, setModalZoomFoto] = useState(null);
    const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
    const [imgErrorMap, setImgErrorMap] = useState({});

    // ─── Estado para el flujo de rechazo con motivo ───────────────────────────
    const [mostrarFormRechazo, setMostrarFormRechazo] = useState(false);
    const [motivoRechazo, setMotivoRechazo] = useState('');

    const inputOpRef = useRef(null);
    const inputOpMobileRef = useRef(null);

    // Lista activa según sub-tab
    const listaActiva = subTab === 'pendientes' ? pedidosPendientes : pedidosValidados;

    // Foto actual del pedido seleccionado (o la que se haya pegado/subido)
    const pedidoKey = pedidoSeleccionado ? (pedidoSeleccionado.id || pedidoSeleccionado.codigo) : null;
    const fotoActual = pedidoKey
        ? voucherFotoLocal[pedidoKey] || pedidoSeleccionado.voucherUrl || null
        : null;

    // Manejar subida o pegado de imagen (Ctrl + V)
    const guardarImagenVoucher = (file) => {
        if (!file || !pedidoKey) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            const base64 = e.target.result;
            setVoucherFotoLocal((prev) => ({
                ...prev,
                [pedidoKey]: base64
            }));
            // Limpiar error de imagen si lo hubiera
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
        if (file) {
            guardarImagenVoucher(file);
        }
    };

    // Filtrado por búsqueda rápida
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

    // Nunca mantener la referencia de un pedido anterior en el siguiente.
    useEffect(() => {
        setCodigoOperacionInput('');
        setMostrarFormRechazo(false);
        setMotivoRechazo('');
    }, [pedidoKey]);

    // Auto-focus en input al cambiar pedido seleccionado
    useEffect(() => {
        if (pedidoSeleccionado && !esDigitalValidado(pedidoSeleccionado)) {
            // Intentar enfocar el input en desktop
            const timer = setTimeout(() => {
                inputOpRef.current?.focus();
            }, 50);
            return () => clearTimeout(timer);
        }
    }, [pedidoKey, pedidoSeleccionado]);

    // Listener global de teclado (Escape para cerrar modales / drawer, flechas para navegar lista)
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                if (modalZoomFoto) {
                    setModalZoomFoto(null);
                } else if (mobileDrawerOpen) {
                    setMobileDrawerOpen(false);
                }
            } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                // Solo si el foco no está en un input o textarea
                const tagName = document.activeElement?.tagName?.toLowerCase();
                if (tagName === 'input' || tagName === 'textarea') return;

                if (listaFiltrada.length === 0) return;
                const currentIndex = listaFiltrada.findIndex(
                    (item) => (item.id || item.codigo) === pedidoKey
                );

                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    const nextIndex = currentIndex < listaFiltrada.length - 1 ? currentIndex + 1 : 0;
                    const nextPedido = listaFiltrada[nextIndex];
                    if (nextPedido) {
                        onSeleccionarPedido(nextPedido.id || nextPedido.codigo);
                    }
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    const prevIndex = currentIndex > 0 ? currentIndex - 1 : listaFiltrada.length - 1;
                    const prevPedido = listaFiltrada[prevIndex];
                    if (prevPedido) {
                        onSeleccionarPedido(prevPedido.id || prevPedido.codigo);
                    }
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [modalZoomFoto, mobileDrawerOpen, listaFiltrada, pedidoKey, onSeleccionarPedido]);

    const handleConfirmar = async (e) => {
        e?.preventDefault();
        if (!pedidoSeleccionado || loadingValidar || loadingRechazar) return;
        const idEnviado = pedidoSeleccionado.id || pedidoSeleccionado.codigo;
        const opFinal = codigoOperacionInput.trim() || undefined;
        const correcto = await onValidarPago(idEnviado, opFinal);
        // No perder el código escrito ni cerrar el panel si la API falla.
        if (correcto) {
            setCodigoOperacionInput('');
            setMobileDrawerOpen(false);
        }
    };

    const handleCopiarTelefono = (telefono) => {
        if (!telefono) return;
        navigator.clipboard?.writeText(telefono);
        setCopiado(true);
        setTimeout(() => setCopiado(false), 2000);
    };

    const handleSelectPedido = (pedido) => {
        const id = pedido.id || pedido.codigo;
        onSeleccionarPedido(id);
        // En pantallas móviles (< 768px), abrir el Bottom Sheet
        if (typeof window !== 'undefined' && window.innerWidth < 768) {
            setMobileDrawerOpen(true);
        }
    };

    // Formatear teléfono para enlace de WhatsApp seguro (sanitizar caracteres no numéricos)
    const telefonoSanitizado = (pedidoSeleccionado?.telefono || '').replace(/\D/g, '');
    const whatsAppUrl = pedidoSeleccionado && telefonoSanitizado.length === 9
        ? `https://wa.me/51${telefonoSanitizado}?text=${encodeURIComponent(
              `Hola ${pedidoSeleccionado.negocio || 'Cliente'}, te saludamos de Planta StarLife. Para autorizar la salida de tu pedido ${pedidoSeleccionado.codigo} por S/ ${(Number(pedidoSeleccionado.total) || 0).toFixed(2)}, por favor envíanos la captura de tu voucher o tu número de operación Yape.`
          )}`
        : '#';

    // =========================================================================
    // SUB-COMPONENTE: VOUCHER PANEL (Compartido entre Desktop y Mobile Drawer)
    // =========================================================================
    const renderVoucherDetailContent = (isMobileSheet = false) => {
        if (!pedidoSeleccionado) {
            return (
                <div className="p-8 sm:p-12 text-center my-auto space-y-3">
                    <div className="w-14 h-14 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center mx-auto border border-purple-100">
                        <Smartphone className="w-7 h-7" />
                    </div>
                    <h4 className="text-base font-bold text-slate-900">
                        Bandeja de Validación de Comprobantes
                    </h4>
                    <p className="text-xs text-slate-600 max-w-sm mx-auto font-medium">
                        Selecciona un pedido de la lista para inspeccionar el voucher WhatsApp, validar el importe y autorizar la salida del camión repartidor.
                    </p>
                </div>
            );
        }

        const isPagado = esDigitalValidado(pedidoSeleccionado);
        const hasImgError = pedidoKey && imgErrorMap[pedidoKey];

        return (
            <div className={`flex flex-col justify-between h-full ${isMobileSheet ? 'space-y-4' : 'space-y-5 p-5 sm:p-6'}`}>
                {/* Cabecera del Detalle */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3.5 border-b border-slate-100 gap-3">
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-md text-xs font-mono font-bold bg-slate-900 text-white shrink-0">
                                {pedidoSeleccionado.codigo}
                            </span>
                            <span className="text-xs text-slate-600 font-medium truncate">
                                Turno: <strong className="text-slate-800">{pedidoSeleccionado.turno || 'Mañana'}</strong>
                            </span>
                        </div>
                        <h3 className="text-base sm:text-lg font-black text-slate-900 mt-1 truncate break-words">
                            {pedidoSeleccionado.negocio || 'Bodega / Negocio General'}
                        </h3>
                        <p className="text-xs text-slate-600 font-medium flex items-center gap-1.5 mt-0.5 truncate">
                            <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            <span className="truncate">{pedidoSeleccionado.direccion || 'Chimbote / Nuevo Chimbote'}</span>
                        </p>
                    </div>

                    <div className="text-left sm:text-right bg-slate-50 sm:bg-transparent p-3 sm:p-0 rounded-xl shrink-0 border border-slate-200/60 sm:border-0">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block">
                            Monto a Acreditar
                        </span>
                        <span className="font-mono tabular-nums text-2xl sm:text-3xl font-black text-purple-900 block">
                            S/ {(Number(pedidoSeleccionado.total) || 0).toFixed(2)}
                        </span>
                        <span className="text-xs text-slate-600 block font-semibold">
                            {pedidoSeleccionado.cantidad} {pedidoSeleccionado.cantidad === 1 ? 'Bidón 20L' : 'Bidones 20L'}
                        </span>
                    </div>
                </div>

                {/* Zona de Validación WhatsApp-First */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                    {/* Panel Izquierdo: Captura de WhatsApp o Dropzone para Pegar */}
                    <div
                        onPaste={handlePaste}
                        tabIndex={0}
                        className="rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 p-3.5 sm:p-4 transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 min-h-[220px] flex flex-col justify-between"
                        aria-label="Zona de comprobante WhatsApp"
                    >
                        <div className="flex items-center justify-between pb-2 border-b border-emerald-200/70">
                            <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-md bg-emerald-700 text-white flex items-center justify-center shrink-0">
                                    <MessageCircle className="w-3.5 h-3.5" />
                                </div>
                                <span className="font-bold text-xs text-emerald-950">
                                    Comprobante WhatsApp
                                </span>
                            </div>
                            <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                    fotoActual && !hasImgError
                                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300/80'
                                        : 'bg-amber-100 text-amber-900 border border-amber-300/80'
                                }`}
                            >
                                {fotoActual && !hasImgError ? 'Captura Adjunta' : 'Esperando en Chat'}
                            </span>
                        </div>

                        {fotoActual && !hasImgError ? (
                            <div className="py-2 space-y-2">
                                <div className="relative group rounded-lg overflow-hidden border border-emerald-200 bg-white max-h-[160px] flex items-center justify-center">
                                    <img
                                        src={fotoActual}
                                        alt={`Voucher del pedido ${pedidoSeleccionado.codigo}`}
                                        className="w-full h-auto max-h-[160px] object-contain cursor-pointer"
                                        onClick={() => setModalZoomFoto(fotoActual)}
                                        onError={() => {
                                            if (pedidoKey) {
                                                setImgErrorMap((prev) => ({ ...prev, [pedidoKey]: true }));
                                            }
                                        }}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setModalZoomFoto(fotoActual)}
                                        className="min-h-[44px] absolute inset-0 bg-slate-900/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-1.5 text-white text-xs font-bold"
                                        aria-label="Ver comprobante en pantalla completa"
                                    >
                                        <Maximize2 className="w-4 h-4" />
                                        <span>Ampliar comprobante</span>
                                    </button>
                                </div>

                                <div className="flex justify-between items-center text-xs pt-1">
                                    <button
                                        type="button"
                                        onClick={() => setModalZoomFoto(fotoActual)}
                                        className="min-h-[36px] px-2 text-emerald-800 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                                    >
                                        <Eye className="w-3.5 h-3.5" />
                                        <span>Ampliar imagen</span>
                                    </button>

                                    {voucherFotoLocal[pedidoKey] ? (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setVoucherFotoLocal((prev) => ({
                                                    ...prev,
                                                    [pedidoKey]: null
                                                }))
                                            }
                                            className="min-h-[36px] px-2 text-rose-700 hover:text-rose-900 font-bold flex items-center gap-1 cursor-pointer"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                            <span>Quitar</span>
                                        </button>
                                    ) : (
                                        <a
                                            href={fotoActual}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="min-h-[36px] px-2 text-slate-700 hover:text-slate-900 font-bold flex items-center gap-1"
                                        >
                                            <span>Abrir enlace</span>
                                        </a>
                                    )}
                                </div>
                            </div>
                        ) : hasImgError ? (
                            /* Fallback de error al cargar comprobante */
                            <div className="text-center py-4 space-y-2">
                                <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center mx-auto">
                                    <ImageOff className="w-5 h-5" />
                                </div>
                                <p className="text-xs font-bold text-slate-800">
                                    No se pudo cargar la imagen del comprobante
                                </p>
                                <p className="text-[11px] text-slate-600">
                                    La imagen no existe o expiró. Sube una nueva captura o digita el N° de operación.
                                </p>
                                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-800 text-xs font-bold cursor-pointer hover:bg-slate-50 transition min-h-[44px]">
                                    <Upload className="w-4 h-4 text-slate-600" />
                                    <span>Subir nueva imagen</span>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleFileChange}
                                        className="hidden"
                                    />
                                </label>
                            </div>
                        ) : (
                            /* Dropzone / Upload state */
                            <div className="text-center py-3 sm:py-4 space-y-2">
                                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto">
                                    <Upload className="w-5 h-5 stroke-[2.2]" />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-slate-900">
                                        ¿Recibiste la captura en WhatsApp?
                                    </p>
                                    <p className="text-[11px] text-slate-600 max-w-[240px] mx-auto mt-0.5 font-medium">
                                        Pega con <kbd className="px-1.5 py-0.5 bg-slate-200 rounded text-slate-800 font-mono font-bold text-[10px]">Ctrl + V</kbd> o sube la imagen desde tu dispositivo.
                                    </p>
                                </div>

                                <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-emerald-50 active:scale-98 border border-emerald-300 text-emerald-900 text-xs font-bold transition cursor-pointer shadow-2xs min-h-[44px]">
                                    <Paperclip className="w-3.5 h-3.5 text-emerald-700" />
                                    <span>Adjuntar comprobante</span>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleFileChange}
                                        className="hidden"
                                    />
                                </label>
                            </div>
                        )}

                        <p className="text-[10px] text-slate-500 font-medium text-center border-t border-emerald-100 pt-1.5">
                            {pedidoSeleccionado.voucherUrl && !voucherFotoLocal[pedidoKey]
                                ? 'Comprobante adjuntado por el cliente desde la web (enlace temporal seguro).'
                                : 'Vista previa local: la imagen pegada NO se guarda en el servidor. Usa únicamente el comprobante ya registrado por el cliente para validar el pago.'}
                        </p>
                    </div>

                    {/* Panel Derecho: Datos y Enlace Directo a WhatsApp */}
                    <div className="space-y-3">
                        <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-3.5 space-y-2 text-xs">
                            <span className="font-bold text-slate-800 uppercase text-[10px] tracking-wider block">
                                Datos del Cliente Receptor
                            </span>
                            <div className="flex justify-between items-center gap-2">
                                <span className="text-slate-600 font-medium">Encargado:</span>
                                <span className="font-bold text-slate-900 truncate max-w-[170px]" title={pedidoSeleccionado.encargado}>
                                    {pedidoSeleccionado.encargado || 'Titular General'}
                                </span>
                            </div>
                            <div className="flex justify-between items-center gap-2">
                                <span className="text-slate-600 font-medium">WhatsApp:</span>
                                <div className="flex items-center gap-1 font-bold font-mono tabular-nums text-slate-900">
                                    <span>{pedidoSeleccionado.telefono || 'No registrado'}</span>
                                    <button
                                        type="button"
                                        onClick={() => handleCopiarTelefono(pedidoSeleccionado.telefono || 'No registrado')}
                                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition cursor-pointer"
                                        title="Copiar número"
                                        aria-label="Copiar número telefónico"
                                    >
                                        {copiado ? (
                                            <Check className="w-4 h-4 text-emerald-700" />
                                        ) : (
                                            <Copy className="w-4 h-4" />
                                        )}
                                    </button>
                                </div>
                            </div>
                            <div className="flex justify-between items-center gap-2">
                                <span className="text-slate-600 font-medium">Política Envases:</span>
                                <span className="font-bold text-slate-900">Canje 1×1 Multimarca</span>
                            </div>
                        </div>

                        {/* Enlace directo para abrir WhatsApp con el cliente */}
                        <a
                            href={whatsAppUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => { if (whatsAppUrl === '#') e.preventDefault(); }}
                            aria-disabled={whatsAppUrl === '#'}
                            className="min-h-[44px] w-full px-4 py-2.5 rounded-xl font-bold text-xs text-white bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] transition flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
                        >
                            <MessageCircle className="w-4 h-4 shrink-0" />
                            <span className="truncate">Abrir Chat en WhatsApp</span>
                        </a>

                        <div className="p-2.5 bg-amber-50 rounded-lg border border-amber-200/80 text-[11px] text-amber-900 leading-snug">
                            <strong>💡 Operación rápida:</strong> Puedes escribir los 6 dígitos del N° de Operación abajo y presionar <kbd className="px-1 py-0.2 bg-amber-200/70 rounded font-mono font-bold">Enter</kbd> para liberar el pedido en &lt; 5 segundos.
                        </div>
                    </div>
                </div>

                {/* Formulario de Validación o Estado Verificado */}
                <div className="pt-3 border-t border-slate-100">
                    {!isPagado ? (
                        <form onSubmit={handleConfirmar} className="space-y-3">
                            <div className="space-y-1.5">
                                <label
                                    htmlFor={isMobileSheet ? 'op-code-mobile' : 'op-code-desktop'}
                                    className="block text-xs font-bold text-slate-800"
                                >
                                    Número de Operación Bancaria / Yape (6 a 10 dígitos):
                                </label>
                                <div className="flex flex-col sm:flex-row gap-2">
                                    <input
                                        id={isMobileSheet ? 'op-code-mobile' : 'op-code-desktop'}
                                        ref={isMobileSheet ? inputOpMobileRef : inputOpRef}
                                        type="text"
                                        placeholder="Ej. 849201"
                                        value={codigoOperacionInput}
                                        onChange={(e) => setCodigoOperacionInput(e.target.value)}
                                        disabled={loadingValidar || loadingRechazar}
                                        className="min-h-[44px] flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-mono tabular-nums text-sm font-bold text-slate-900 placeholder:text-slate-500 placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
                                    />
                                    <button
                                        type="submit"
                                        disabled={loadingValidar || loadingRechazar}
                                        className="min-h-[44px] px-5 py-2.5 rounded-xl font-bold text-xs text-white bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] transition flex items-center justify-center gap-2 cursor-pointer shadow-xs shrink-0 disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
                                    >
                                        {loadingValidar ? (
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                        ) : (
                                            <Check className="w-4 h-4 stroke-[3]" />
                                        )}
                                        <span>{loadingValidar ? 'Validando...' : 'Validar y Liberar Pedido'}</span>
                                    </button>
                                </div>
                                <p className="text-[11px] text-slate-600 font-medium">
                                    Ingresa el código real de la operación o comprueba que el pedido ya tenga uno registrado. No se generan referencias bancarias ficticias.
                                </p>
                            </div>

                            {/* Sección de Rechazo con Motivo */}
                            <div className="flex justify-end pt-1">
                                {!mostrarFormRechazo ? (
                                    <button
                                        type="button"
                                        onClick={() => { setMostrarFormRechazo(true); setMotivoRechazo(''); }}
                                        disabled={loadingValidar || loadingRechazar}
                                        className="min-h-[44px] inline-flex items-center gap-1.5 px-3 text-xs font-bold text-rose-700 hover:text-rose-900 hover:bg-rose-50 rounded-lg transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                        <X className="w-4 h-4 stroke-[2.5]" />
                                        <span>Rechazar Comprobante</span>
                                    </button>
                                ) : (
                                    <div className="w-full space-y-2 p-3 bg-rose-50 rounded-xl border border-rose-200">
                                        <p className="text-xs font-bold text-rose-900">
                                            Motivo del rechazo <span className="font-normal text-rose-700">(mín. 3 caracteres — el pedido queda pendiente para reenvío)</span>
                                        </p>
                                        <textarea
                                            value={motivoRechazo}
                                            onChange={(e) => setMotivoRechazo(e.target.value)}
                                            placeholder="Ej: Voucher ilegible, número de operación no coincide, monto incorrecto..."
                                            rows={2}
                                            maxLength={200}
                                            disabled={loadingRechazar}
                                            className="w-full px-3 py-2 rounded-lg border border-rose-300 bg-white text-xs font-medium text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-600 transition resize-none disabled:opacity-50"
                                        />
                                        <div className="flex justify-between items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => { setMostrarFormRechazo(false); setMotivoRechazo(''); }}
                                                disabled={loadingRechazar}
                                                className="min-h-[36px] px-3 text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                                            >
                                                Cancelar
                                            </button>
                                            <button
                                                type="button"
                                                disabled={motivoRechazo.trim().length < 3 || loadingRechazar || loadingValidar}
                                                onClick={() => {
                                                    if (motivoRechazo.trim().length < 3) return;
                                                    // Se conserva el motivo para corregir/reintentar ante un error HTTP.
                                                    void (async () => {
                                                        const correcto = await onRechazarPago(pedidoKey, motivoRechazo.trim());
                                                        if (correcto) {
                                                            setMostrarFormRechazo(false);
                                                            setMotivoRechazo('');
                                                            setMobileDrawerOpen(false);
                                                        }
                                                    })();
                                                }}
                                                className="min-h-[36px] px-4 py-2 rounded-lg font-bold text-xs text-white bg-rose-700 hover:bg-rose-800 active:scale-[0.98] transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100"
                                            >
                                                {loadingRechazar ? (
                                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                ) : (
                                                    <X className="w-3.5 h-3.5 stroke-[2.5]" />
                                                )}
                                                <span>{loadingRechazar ? 'Rechazando...' : 'Confirmar Rechazo'}</span>
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </form>
                    ) : (
                        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2 text-emerald-900 font-medium">
                                <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0" />
                                <span>
                                    Comprobante acreditado. N° Operación:{' '}
                                    <strong className="font-mono tabular-nums text-emerald-950 font-bold">
                                        #{pedidoSeleccionado.codigoOperacion || 'S/N'}
                                    </strong>
                                </span>
                            </div>
                            <span className="px-2.5 py-1 rounded-md bg-emerald-700 text-white font-bold text-[10px] self-start sm:self-auto shrink-0">
                                LIBERADO PARA REPARTO
                            </span>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col md:grid md:grid-cols-12 md:h-[calc(100vh-14rem)] md:min-h-[580px] md:max-h-[860px]">
            {/* ========================================================
                COLUMNA IZQUIERDA: MASTER LIST (Cola de Comprobantes)
               ======================================================== */}
            <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-slate-200/90 flex flex-col bg-slate-50/60 md:h-full md:overflow-hidden">
                {/* Header de la lista y Tabs de estado */}
                <div className="p-3.5 sm:p-4 border-b border-slate-200/80 bg-white space-y-2.5 shrink-0">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0">
                            <Smartphone className="w-4 h-4 text-purple-700 shrink-0" />
                            <h2 className="text-sm font-black text-slate-900 truncate">
                                Cola de Comprobantes
                            </h2>
                        </div>
                        {pedidosPendientes.length > 0 && (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-black font-mono tabular-nums bg-purple-700 text-white shrink-0">
                                {pedidosPendientes.length} por validar
                            </span>
                        )}
                    </div>

                    {/* Selector de Pestaña Pendientes / Validados (Touch Friendly >= 44px) */}
                    <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg text-xs font-bold text-slate-600 gap-1">
                        <button
                            type="button"
                            onClick={() => setSubTab('pendientes')}
                            className={`min-h-[44px] py-2 px-3 rounded-md transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                subTab === 'pendientes'
                                    ? 'bg-white text-slate-900 shadow-2xs border border-slate-200/60'
                                    : 'hover:text-slate-900 hover:bg-slate-200/50'
                            }`}
                        >
                            <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span>Pendientes</span>
                            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono tabular-nums bg-amber-100 text-amber-900 font-bold">
                                {pedidosPendientes.length}
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setSubTab('validados')}
                            className={`min-h-[44px] py-2 px-3 rounded-md transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                subTab === 'validados'
                                    ? 'bg-white text-slate-900 shadow-2xs border border-slate-200/60'
                                    : 'hover:text-slate-900 hover:bg-slate-200/50'
                            }`}
                        >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                            <span>Validados</span>
                            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono tabular-nums bg-slate-200 text-slate-700 font-bold">
                                {pedidosValidados.length}
                            </span>
                        </button>
                    </div>

                    {/* Buscador Rápido con Contraste Accesible */}
                    <div className="relative">
                        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            type="text"
                            placeholder="Buscar cliente, código o teléfono..."
                            value={filtroTexto}
                            onChange={(e) => setFiltroTexto(e.target.value)}
                            className="min-h-[44px] w-full pl-9 pr-10 py-2 rounded-lg border border-slate-300 bg-slate-50 text-xs font-medium text-slate-900 placeholder:text-slate-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600 transition"
                        />
                        {filtroTexto && (
                            <button
                                type="button"
                                onClick={() => setFiltroTexto('')}
                                className="min-h-[44px] min-w-[44px] flex items-center justify-center absolute right-0 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 transition cursor-pointer"
                                aria-label="Limpiar búsqueda"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </div>

                {loadingDigitales && <div role="status" className="px-4 py-2 text-xs text-indigo-800 bg-indigo-50">Consultando pagos en StarLife...</div>}
                {errorDigitales && <div role="alert" className="px-4 py-3 text-xs text-rose-900 bg-rose-50 border-t border-rose-200">No se pudieron cargar los pagos: {errorDigitales}</div>}
                {/* Lista de Pedidos con scroll vertical independiente */}
                <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2 space-y-1.5 max-h-[520px] md:max-h-none">
                    {!loadingDigitales && !errorDigitales && listaFiltrada.length === 0 ? (
                        <div className="p-8 text-center space-y-2">
                            <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                            </div>
                            <p className="text-xs font-bold text-slate-800">
                                {subTab === 'pendientes'
                                    ? '¡No hay pagos pendientes por validar!'
                                    : 'No se encontraron comprobantes validados.'}
                            </p>
                            <p className="text-[11px] text-slate-600 font-medium">
                                {subTab === 'pendientes'
                                    ? 'Los nuevos pedidos con Yape aparecerán aquí automáticamente.'
                                    : 'Ajusta tu búsqueda o revisa los filtros.'}
                            </p>
                        </div>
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
                                    onClick={() => handleSelectPedido(item)}
                                    className={`w-full text-left p-3 rounded-xl transition-all cursor-pointer relative flex flex-col justify-between gap-1.5 select-none ${
                                        isSelected
                                            ? 'bg-purple-50/90 border border-purple-300 shadow-2xs ring-1 ring-purple-500/20'
                                            : 'bg-white hover:bg-slate-100/80 border border-slate-200/70'
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-1.5">
                                                <span className="font-mono text-xs font-bold text-slate-900">
                                                    {item.codigo}
                                                </span>
                                                <span className="text-[10px] text-slate-500 font-medium">
                                                    {item.fecha || 'Hoy'}
                                                </span>
                                            </div>
                                            <p className="text-xs font-extrabold text-slate-900 truncate mt-0.5 break-words">
                                                {item.negocio || 'Cliente General'}
                                            </p>
                                        </div>

                                        <div className="text-right shrink-0">
                                            <span className="font-mono tabular-nums text-sm font-black text-slate-900 block">
                                                S/ {(Number(item.total) || 0).toFixed(2)}
                                            </span>
                                            <span className="text-[10px] font-bold text-purple-800 bg-purple-100/80 px-1.5 py-0.2 rounded-md">
                                                {item.cantidad} {item.cantidad === 1 ? 'Bidón' : 'Bidones'}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100">
                                        <span className="text-slate-600 truncate max-w-[170px] font-medium">
                                            {item.encargado || item.telefono}
                                        </span>
                                        <div className="flex items-center gap-1">
                                            {esPagado ? (
                                                <span className="text-emerald-800 font-bold flex items-center gap-1 text-[10px]">
                                                    <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                                                    <span className="font-mono tabular-nums">#{item.codigoOperacion || 'S/N'}</span>
                                                </span>
                                            ) : (
                                                <span className="text-amber-800 font-bold flex items-center gap-1 text-[10px]">
                                                    <Clock className="w-3 h-3 text-amber-600" />
                                                    <span>
                                                        {item.voucherUrl
                                                            ? 'Con captura'
                                                            : item.codigoOperacion
                                                                ? `#${item.codigoOperacion}`
                                                                : 'Por Validar'}
                                                    </span>
                                                </span>
                                            )}
                                            {/* Indicador táctil en móvil */}
                                            <ChevronRight className="w-3.5 h-3.5 text-slate-500 md:hidden" />
                                        </div>
                                    </div>
                                </button>
                            );
                        })
                    )}
                </div>
            </div>

            {/* ========================================================
                COLUMNA DERECHA: DETAIL & AUDIT PREVIEW (Desktop Split-View)
               ======================================================== */}
            <div className="hidden md:flex md:col-span-7 flex-col bg-white md:h-full md:overflow-y-auto">
                {renderVoucherDetailContent(false)}
            </div>

            {/* ========================================================
                MÓVIL (< 768px): BOTTOM SHEET / DRAWER ANTI-STACKING
               ======================================================== */}
            {mobileDrawerOpen && pedidoSeleccionado && typeof document !== 'undefined' && createPortal(
                <div
                    onClick={() => setMobileDrawerOpen(false)}
                    className="fixed inset-0 z-[99990] bg-slate-900/60 backdrop-blur-xs flex flex-col justify-end md:hidden animate-in fade-in duration-150"
                    aria-modal="true"
                    role="dialog"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white w-full rounded-t-2xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl animate-in slide-in-from-bottom duration-200 border-t border-slate-200"
                    >
                        {/* Drag Handle & Mobile Header */}
                        <div className="pt-2 px-4 pb-2 border-b border-slate-100 flex items-center justify-between shrink-0">
                            <div className="w-12 h-1.5 bg-slate-300 rounded-full mx-auto absolute left-1/2 -translate-x-1/2 top-2" />
                            <div className="flex items-center gap-2 pt-2">
                                <span className="font-mono font-bold text-xs bg-slate-900 text-white px-2 py-0.5 rounded">
                                    {pedidoSeleccionado.codigo}
                                </span>
                                <span className="font-mono font-black text-sm text-purple-900">
                                    S/ {(Number(pedidoSeleccionado.total) || 0).toFixed(2)}
                                </span>
                            </div>

                            <button
                                type="button"
                                onClick={() => setMobileDrawerOpen(false)}
                                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
                                aria-label="Cerrar panel de validación"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Scrollable Drawer Content */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            {renderVoucherDetailContent(true)}
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* Modal de Zoom para ver la Captura en Pantalla Completa (Portal) */}
            {modalZoomFoto && typeof document !== 'undefined' && createPortal(
                <div
                    onClick={() => setModalZoomFoto(null)}
                    className="fixed inset-0 z-[99999] bg-slate-950/80 backdrop-blur-xs flex flex-col justify-end sm:justify-center sm:items-center p-0 sm:p-4 animate-in fade-in duration-150"
                    role="dialog"
                    aria-modal="true"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-t-2xl sm:rounded-xl p-4 max-w-2xl w-full max-h-[90vh] flex flex-col items-center shadow-2xl relative animate-in zoom-in-95 duration-150"
                    >
                        <div className="flex items-center justify-between w-full pb-2 border-b border-slate-100">
                            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5 truncate">
                                <MessageCircle className="w-4 h-4 text-emerald-700 shrink-0" />
                                <span className="truncate">Captura de Comprobante WhatsApp ({pedidoSeleccionado?.codigo})</span>
                            </span>
                            <button
                                type="button"
                                onClick={() => setModalZoomFoto(null)}
                                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
                                aria-label="Cerrar visor de imagen"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="py-3 max-h-[72vh] overflow-auto flex items-center justify-center w-full">
                            <img
                                src={modalZoomFoto}
                                alt="Voucher WhatsApp Zoom"
                                className="max-w-full max-h-[68vh] object-contain rounded-lg"
                            />
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}
