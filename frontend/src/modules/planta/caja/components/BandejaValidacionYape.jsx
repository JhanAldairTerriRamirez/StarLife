import React, { useState, useRef, useEffect } from 'react';
import {
    Search,
    Check,
    X,
    ExternalLink,
    Paperclip,
    AlertCircle,
    Maximize2,
    ImageOff
} from 'lucide-react';
import { esYapePagado } from '../../../../utils/mockPedidos';

export default function BandejaValidacionYape({
    pedidosPendientes,
    pedidosValidados,
    pedidoSeleccionado,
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

    const inputCodigoRef = useRef(null);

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

    const fotoActual = pedidoSeleccionado
        ? voucherFotoLocal[pedidoSeleccionado.id || pedidoSeleccionado.codigo] || pedidoSeleccionado.voucherUrl || null
        : null;

    useEffect(() => {
        if (pedidoSeleccionado && !esYapePagado(pedidoSeleccionado)) {
            setCodigoOperacionInput(pedidoSeleccionado.codigoOperacion || '');
            inputCodigoRef.current?.focus();
        }
    }, [pedidoSeleccionado]);

    // Atajos de teclado ergonómicos de planta: [A] Aprobar / [R] Rechazar
    useEffect(() => {
        const handleKeyDown = (e) => {
            const tag = document.activeElement?.tagName?.toLowerCase();
            if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
            if (pedidoSeleccionado && !esYapePagado(pedidoSeleccionado)) {
                if (e.key === 'a' || e.key === 'A') {
                    e.preventDefault();
                    handleConfirmar();
                } else if (e.key === 'r' || e.key === 'R') {
                    e.preventDefault();
                    setMostrarRechazoModal(true);
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [pedidoSeleccionado, codigoOperacionInput]);

    const guardarImagenVoucher = (file) => {
        if (!file || !pedidoSeleccionado) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            const base64 = e.target.result;
            setVoucherFotoLocal((prev) => ({
                ...prev,
                [pedidoSeleccionado.id || pedidoSeleccionado.codigo]: base64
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

    const handleConfirmar = (e) => {
        e?.preventDefault();
        if (!pedidoSeleccionado) return;
        const opFinal = codigoOperacionInput.trim() || `OP-${Math.floor(100000 + Math.random() * 900000)}`;
        onValidarPago(pedidoSeleccionado.id || pedidoSeleccionado.codigo, opFinal);
        setCodigoOperacionInput('');
    };

    const handleConfirmarRechazo = () => {
        if (!pedidoSeleccionado) return;
        onRechazarPago(pedidoSeleccionado.id || pedidoSeleccionado.codigo, motivoRechazo);
        setMostrarRechazoModal(false);
    };

    return (
        <div className="border border-slate-200 rounded-lg bg-white overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[560px]">
            {/* PANEL MAESTRO (Lista de pedidos - 5 cols) */}
            <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-slate-200 flex flex-col bg-slate-50">
                {/* Control de filtro y búsqueda */}
                <div className="p-3 border-b border-slate-200 bg-white space-y-2">
                    <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-xs font-medium">
                        <button
                            type="button"
                            onClick={() => setSubTab('pendientes')}
                            className={`flex-1 py-1.5 rounded-md transition-colors text-center cursor-pointer ${
                                subTab === 'pendientes'
                                    ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            Pendientes ({pedidosPendientes.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setSubTab('validados')}
                            className={`flex-1 py-1.5 rounded-md transition-colors text-center cursor-pointer ${
                                subTab === 'validados'
                                    ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            Validados ({pedidosValidados.length})
                        </button>
                    </div>

                    <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            type="text"
                            placeholder="Buscar cliente o código..."
                            value={filtroTexto}
                            onChange={(e) => setFiltroTexto(e.target.value)}
                            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-sky-600 focus:border-sky-600"
                        />
                    </div>
                </div>

                {/* Lista de elementos */}
                <div className="flex-1 overflow-y-auto divide-y divide-slate-200 max-h-[520px]">
                    {listaFiltrada.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-500">
                            {subTab === 'pendientes'
                                ? 'No hay comprobantes pendientes de validación.'
                                : 'No se encontraron comprobantes validados.'}
                        </div>
                    ) : (
                        listaFiltrada.map((item) => {
                            const isSelected =
                                pedidoSeleccionado &&
                                (pedidoSeleccionado.id === item.id || pedidoSeleccionado.codigo === item.codigo);
                            const esPagado = esYapePagado(item);

                            return (
                                <button
                                    key={item.id || item.codigo}
                                    type="button"
                                    onClick={() => onSeleccionarPedido(item.id || item.codigo)}
                                    className={`w-full text-left p-3 transition-colors cursor-pointer block border-l-2 ${
                                        isSelected
                                            ? 'bg-white border-sky-600 shadow-2xs'
                                            : 'border-transparent hover:bg-slate-100/80'
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-1.5">
                                                <span className="font-semibold text-xs text-slate-900">
                                                    {item.codigo}
                                                </span>
                                                <span className="text-xs text-slate-500">
                                                    {item.fecha || 'Hoy'}
                                                </span>
                                            </div>
                                            <p className="text-sm font-medium text-slate-800 truncate mt-0.5">
                                                {item.negocio || item.encargado || 'Cliente'}
                                            </p>
                                        </div>

                                        <div className="text-right shrink-0">
                                            <span className="text-sm font-semibold text-slate-900 tabular-nums block">
                                                S/ {(Number(item.total) || 0).toFixed(2)}
                                            </span>
                                            <span className="text-xs text-slate-500">
                                                {item.cantidad} env.
                                            </span>
                                        </div>
                                    </div>

                                    <div className="mt-1 flex items-center justify-between text-xs">
                                        <span className="text-slate-500 truncate max-w-[170px]">
                                            {item.telefono}
                                        </span>
                                        <span
                                            className={`px-1.5 py-0.5 rounded text-xs font-medium ${
                                                esPagado
                                                    ? 'text-emerald-700 bg-emerald-50'
                                                    : 'text-amber-700 bg-amber-50'
                                            }`}
                                        >
                                            {esPagado ? `Op #${item.codigoOperacion || 'OK'}` : 'Por validar'}
                                        </span>
                                    </div>
                                </button>
                            );
                        })
                    )}
                </div>
            </div>

            {/* PANEL DETALLE (Inspección y acción principal - 7 cols) */}
            <div className="md:col-span-7 flex flex-col justify-between bg-white min-h-[560px]">
                {pedidoSeleccionado ? (
                    <>
                        {/* Cabecera del detalle */}
                        <div className="p-4 border-b border-slate-200 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-bold text-slate-900">
                                            {pedidoSeleccionado.codigo}
                                        </span>
                                        <span className="text-slate-300">·</span>
                                        <span className="text-xs text-slate-600">
                                            Turno: {pedidoSeleccionado.turno || 'Mañana'}
                                        </span>
                                    </div>
                                    <h2 className="text-base font-semibold text-slate-900 mt-0.5 truncate">
                                        {pedidoSeleccionado.negocio || 'Cliente'}
                                    </h2>
                                    <p className="text-[13px] text-slate-500 truncate">
                                        {pedidoSeleccionado.direccion || 'Entrega en planta / ruta'}
                                    </p>
                                </div>

                                <div className="text-right shrink-0">
                                    <span className="text-xs text-slate-500 block">Total a validar</span>
                                    <span className="text-xl font-bold text-slate-900 tabular-nums">
                                        S/ {(Number(pedidoSeleccionado.total) || 0).toFixed(2)}
                                    </span>
                                    <span className="text-xs text-slate-500 block">
                                        {pedidoSeleccionado.cantidad} bidones de 20L
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Cuerpo de inspección: Datos de comprobante y visor */}
                        <div className="p-4 flex-1 space-y-4 overflow-y-auto">
                            {/* Información del cliente y comprobante */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                <div className="border border-slate-200 rounded-lg p-3 space-y-1.5 bg-slate-50">
                                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                                        Receptor
                                    </span>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Contacto:</span>
                                        <span className="font-medium text-slate-800">{pedidoSeleccionado.encargado || 'Titular'}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Teléfono:</span>
                                        <span className="font-medium text-slate-800 tabular-nums">{pedidoSeleccionado.telefono || 'Sin teléfono'}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Canje envases:</span>
                                        <span className="font-medium text-slate-800">1x1 Multimarca</span>
                                    </div>
                                </div>

                                <div className="border border-slate-200 rounded-lg p-3 space-y-1.5 bg-slate-50 flex flex-col justify-between">
                                    <div>
                                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                                            Origen
                                        </span>
                                        <p className="text-slate-600 text-xs mt-1">
                                            Vía WhatsApp / Yape
                                        </p>
                                    </div>
                                    <a
                                        href={`https://wa.me/51${(pedidoSeleccionado.telefono || '942909367').replace(/\D/g, '')}?text=${encodeURIComponent(
                                            `Hola ${pedidoSeleccionado.negocio || 'Cliente'}, te saludamos de Planta StarLife. Para autorizar tu pedido ${pedidoSeleccionado.codigo} por S/ ${(Number(pedidoSeleccionado.total) || 0).toFixed(2)}, confírmanos tu voucher o N° de operación.`
                                        )}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-xs font-medium transition-colors flex items-center justify-center gap-1.5"
                                    >
                                        <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                                        <span>Abrir chat de WhatsApp</span>
                                    </a>
                                </div>
                            </div>

                            {/* Zona de comprobante visual */}
                            <div
                                onPaste={handlePaste}
                                tabIndex={0}
                                className="border border-slate-200 rounded-lg p-3 bg-slate-50 space-y-2 focus:outline-none focus:ring-1 focus:ring-sky-600"
                            >
                                <div className="flex items-center justify-between text-xs">
                                    <span className="font-medium text-slate-700">Comprobante adjunto</span>
                                    <label className="text-sky-700 hover:text-sky-800 font-medium cursor-pointer inline-flex items-center gap-1">
                                        <Paperclip className="w-3 h-3" />
                                        <span>{fotoActual ? 'Cambiar archivo' : 'Adjuntar archivo'}</span>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleFileChange}
                                            className="hidden"
                                        />
                                    </label>
                                </div>

                                {fotoActual ? (
                                    <div className="relative border border-slate-200 rounded-md overflow-hidden bg-white max-h-[180px] flex items-center justify-center">
                                        <img
                                            src={fotoActual}
                                            alt="Comprobante"
                                            className="max-h-[180px] w-auto object-contain"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setModalZoomFoto(fotoActual)}
                                            className="absolute top-2 right-2 h-7 px-2 rounded bg-slate-900/80 hover:bg-slate-900 text-white text-xs font-medium flex items-center gap-1"
                                        >
                                            <Maximize2 className="w-3 h-3" />
                                            <span>Ampliar</span>
                                        </button>
                                    </div>
                                ) : (
                                    <div className="py-4 text-center text-xs text-slate-500">
                                        <p>Sin imagen adjunta. Puedes pegar con <kbd className="px-1.5 py-0.5 border border-slate-300 rounded bg-white text-xs font-semibold">Ctrl+V</kbd> o validar directamente con el N° de operación.</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Pie de acciones principales (Principio UX: Acciones en barra fija) */}
                        <div className="p-3 border-t border-slate-200 bg-slate-50 space-y-2">
                            {!esYapePagado(pedidoSeleccionado) ? (
                                <form onSubmit={handleConfirmar} className="space-y-2">
                                    <div className="flex gap-2">
                                        <div className="flex-1">
                                            <input
                                                ref={inputCodigoRef}
                                                type="text"
                                                placeholder="N° de operación (ej. 849201)"
                                                value={codigoOperacionInput}
                                                onChange={(e) => setCodigoOperacionInput(e.target.value)}
                                                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 font-medium tabular-nums focus:outline-none focus:ring-1 focus:ring-sky-600 focus:border-sky-600"
                                            />
                                        </div>

                                        <button
                                            type="submit"
                                            className="h-10 px-4 rounded-lg bg-sky-700 hover:bg-sky-600 active:bg-sky-800 text-white text-xs sm:text-sm font-semibold transition-all duration-140 flex items-center gap-1.5 cursor-pointer shadow-2xs active:scale-[0.98]"
                                        >
                                            <Check className="w-4 h-4" />
                                            <span>[A] Validar pago</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => setMostrarRechazoModal(true)}
                                            className="h-10 px-3 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300 text-slate-700 text-xs font-semibold transition-all duration-140 cursor-pointer shadow-2xs active:scale-[0.98]"
                                        >
                                            [R] Rechazar
                                        </button>
                                    </div>
                                    <span className="text-xs text-slate-500 block">
                                        Presiona Enter para validar. Si dejas el código en blanco, el sistema asignará uno correlativo.
                                    </span>
                                </form>
                            ) : (
                                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs text-emerald-800">
                                    <span className="font-medium">
                                        Pago validado · N° Operación: <strong className="tabular-nums">#{pedidoSeleccionado.codigoOperacion || 'S/N'}</strong>
                                    </span>
                                    <span className="font-semibold text-emerald-900">Despacho autorizado</span>
                                </div>
                            )}
                        </div>
                    </>
                ) : (
                    <div className="p-12 text-center my-auto text-xs text-slate-500">
                        Selecciona un pedido de la lista para inspeccionar y validar.
                    </div>
                )}
            </div>

            {/* Modal de Rechazo (Principio UX: Toda decisión necesita sus dos salidas con motivo) */}
            {mostrarRechazoModal && (
                <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg border border-slate-200 max-w-sm w-full p-4 space-y-3">
                        <div className="flex items-center gap-2 text-rose-700 font-semibold text-sm">
                            <AlertCircle className="w-4 h-4" />
                            <span>Rechazar comprobante</span>
                        </div>
                        <p className="text-xs text-slate-600">
                            Indica el motivo por el cual no se valida el pago del pedido <strong>{pedidoSeleccionado?.codigo}</strong>:
                        </p>
                        <select
                            value={motivoRechazo}
                            onChange={(e) => setMotivoRechazo(e.target.value)}
                            className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white"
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
                                className="h-8 px-3 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmarRechazo}
                                className="h-8 px-3 rounded-lg bg-rose-700 hover:bg-rose-600 active:bg-rose-800 text-white text-xs font-semibold shadow-2xs active:scale-[0.98] transition-all cursor-pointer"
                            >
                                Confirmar rechazo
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
                        className="bg-white rounded-lg p-3 max-w-xl w-full space-y-2 border border-slate-200"
                    >
                        <div className="flex justify-between items-center text-xs font-semibold text-slate-800">
                            <span>Comprobante {pedidoSeleccionado?.codigo}</span>
                            <button
                                onClick={() => setModalZoomFoto(null)}
                                className="p-1 text-slate-400 hover:text-slate-700"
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
