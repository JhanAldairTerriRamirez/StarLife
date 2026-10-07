import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
    WalletCards,
    DollarSign,
    CheckCircle2,
    Clock,
    Truck,
    MessageCircle,
    Check,
    Search,
    Calendar,
    Smartphone,
    Eye,
    X,
    MapPin,
    Lock,
    ShieldCheck
} from 'lucide-react';
import {
    obtenerPedidos,
    validarPagoPedido,
    rechazarPedidoYape,
    esPedidoPagado,
    esYapePagado,
    esPedidoResuelto
} from '../utilidades/mockPedidos';

export default function CajaPlanta() {
    // Pedidos cargados desde el almacenamiento central
    const [pedidos, setPedidos] = useState(() => obtenerPedidos());
    const [codigosInput, setCodigosInput] = useState({});
    const [notificacion, setNotificacion] = useState(null);
    const [filtroTab, setFiltroTab] = useState('pendientes'); // 'pendientes', 'yape', 'efectivo', 'todos'
    const [busqueda, setBusqueda] = useState('');
    const [pedidoSeleccionado, setPedidoSeleccionado] = useState(null);
    const [pedidoParaValidar, setPedidoParaValidar] = useState(null);
    const [codigoModal, setCodigoModal] = useState('');
    const [cierreRealizado, setCierreRealizado] = useState(false);

    // Cuadre del Chofer de la Unidad Única de Reparto
    const [choferes, setChoferes] = useState([
        {
            id: 'ch-1',
            nombre: 'Marcos Benites · Unidad 01 (Camioneta StarLife)',
            ruta: 'Ruta Comercial Chimbote y Nuevo Chimbote',
            pedidosEfectivo: 8,
            efectivoPendiente: 640.0,
            estado: 'En Ruta · Cobrando'
        }
    ]);

    // Escuchar actualizaciones de pedidos en tiempo real
    useEffect(() => {
        const cargar = () => setPedidos(obtenerPedidos());
        window.addEventListener('starlife_pedidos_updated', cargar);
        window.addEventListener('storage', cargar);
        return () => {
            window.removeEventListener('starlife_pedidos_updated', cargar);
            window.removeEventListener('storage', cargar);
        };
    }, []);

    // Ciclo de vida y auto-cierre seguro de notificaciones toast
    useEffect(() => {
        if (!notificacion) return;
        const timer = setTimeout(() => {
            setNotificacion(null);
        }, 5000);
        return () => clearTimeout(timer);
    }, [notificacion]);

    // Accesibilidad por teclado: Cerrar modales con tecla Escape
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                if (pedidoParaValidar) {
                    setPedidoParaValidar(null);
                    setCodigoModal('');
                } else if (pedidoSeleccionado) {
                    setPedidoSeleccionado(null);
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [pedidoParaValidar, pedidoSeleccionado]);

    // Bloqueo de scroll y compensación de ancho de barra cuando hay un modal abierto
    useEffect(() => {
        const hayModalAbierto = Boolean(pedidoParaValidar || pedidoSeleccionado);
        if (hayModalAbierto) {
            const scrollBarWidth = window.innerWidth - document.documentElement.clientWidth;
            document.body.style.overflow = 'hidden';
            if (scrollBarWidth > 0) {
                document.body.style.paddingRight = `${scrollBarWidth}px`;
            }
        } else {
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
        }
        return () => {
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
        };
    }, [pedidoParaValidar, pedidoSeleccionado]);

    // Métricas Financieras dinámicas memoizadas para alto rendimiento
    const pagosYape = useMemo(() => {
        return pedidos.filter((p) => p.metodoPago === 'Yape / Transferencia');
    }, [pedidos]);
    
    const yapeVerificado = useMemo(() => {
        return pagosYape
            .filter(esYapePagado)
            .reduce((acc, p) => acc + (p.total || 0), 0);
    }, [pagosYape]);

    const efectivoRuta = useMemo(() => {
        return pedidos
            .filter((p) => p.metodoPago !== 'Yape / Transferencia')
            .reduce((acc, p) => acc + (p.total || 0), 0);
    }, [pedidos]);

    const totalCobrado = useMemo(() => {
        return yapeVerificado + efectivoRuta;
    }, [yapeVerificado, efectivoRuta]);
    
    const yapePendientes = useMemo(() => {
        return pagosYape.filter((p) => !esPedidoResuelto(p));
    }, [pagosYape]);

    // Filtrar pedidos según pestaña y término de búsqueda memoizado
    const pedidosFiltrados = useMemo(() => {
        return pedidos.filter((p) => {
            // Filtro por pestaña
            if (filtroTab === 'pendientes') {
                const esYape = p.metodoPago === 'Yape / Transferencia';
                const yaResuelto = esPedidoResuelto(p);
                if (!esYape || yaResuelto) return false;
            } else if (filtroTab === 'yape') {
                if (p.metodoPago !== 'Yape / Transferencia') return false;
            } else if (filtroTab === 'efectivo') {
                if (p.metodoPago === 'Yape / Transferencia') return false;
            }

            // Filtro por búsqueda
            if (!busqueda.trim()) return true;
            const query = busqueda.toLowerCase().trim();
            return (
                (p.codigo && p.codigo.toLowerCase().includes(query)) ||
                (p.negocio && p.negocio.toLowerCase().includes(query)) ||
                (p.encargado && p.encargado.toLowerCase().includes(query)) ||
                (p.telefono && p.telefono.includes(query)) ||
                (p.codigoOperacion && p.codigoOperacion.toLowerCase().includes(query))
            );
        });
    }, [pedidos, filtroTab, busqueda]);

    // Acción rápida desde Modal: Confirmar Pago Recibido
    const handleConfirmarPagoModal = (id, codigoOp) => {
        const ped = pedidos.find((p) => p.id === id || p.codigo === id);
        if (!ped) return;

        const opFinal = codigoOp?.trim() || `OP-${Math.floor(100000 + Math.random() * 900000)}`;
        validarPagoPedido(id, opFinal);
        setPedidos(obtenerPedidos());

        setNotificacion({
            tipo: 'exito',
            codigo: ped.codigo,
            operacion: opFinal,
            cliente: ped.negocio || 'Cliente'
        });

        setPedidoParaValidar(null);
        setCodigoModal('');
        if (pedidoSeleccionado && (pedidoSeleccionado.id === id || pedidoSeleccionado.codigo === id)) {
            setPedidoSeleccionado(null);
        }
    };

    // Acción rápida desde Modal: Cancelar/Rechazar Pedido por Falta de Voucher
    const handleRechazarPedidoModal = (id) => {
        const ped = pedidos.find((p) => p.id === id || p.codigo === id);
        if (!ped) return;

        rechazarPedidoYape(id, 'Cliente no envió comprobante de pago Yape');
        setPedidos(obtenerPedidos());

        setNotificacion({
            tipo: 'rechazo',
            codigo: ped.codigo,
            cliente: ped.negocio || 'Cliente'
        });

        setPedidoParaValidar(null);
        setCodigoModal('');
        if (pedidoSeleccionado && (pedidoSeleccionado.id === id || pedidoSeleccionado.codigo === id)) {
            setPedidoSeleccionado(null);
        }
    };


    // Acción de Liquidar Chofer
    const handleLiquidarChofer = (id) => {
        setChoferes((prev) =>
            prev.map((ch) =>
                ch.id === id ? { ...ch, estado: 'Liquidado en Caja' } : ch
            )
        );
    };

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            {/* Header de la Pantalla con balance tipográfico */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                        Caja y Validación de Pagos
                    </h1>
                    <p className="text-sm text-slate-500 font-medium mt-1">
                        Control de cobranzas, confirmación de vouchers Yape y liquidación de efectivo de repartidores.
                    </p>
                </div>

                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-50 border border-sky-200/90 text-sky-800 text-xs font-bold shadow-2xs shrink-0 self-start sm:self-auto">
                    <Calendar className="w-3.5 h-3.5 text-sky-600" />
                    <span>Cierre de Caja del Día</span>
                </div>
            </div>

            {/* 3 Tarjetas de Resumen Financiero */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* Total Cobrado */}
                <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs flex flex-col justify-between hover:shadow-md transition">
                    <div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Total Cobrado del Día
                            </span>
                            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                                <DollarSign className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3">
                            <div className="text-3xl font-black text-emerald-600 tracking-tight flex items-baseline gap-1">
                                S/ {totalCobrado.toFixed(2)}
                            </div>
                        </div>
                    </div>
                    <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 shadow-[0_0_6px_rgba(16,185,129,0.4)]"></span>
                        <span className="text-xs font-medium text-emerald-700">Suma verificada de efectivo y Yape</span>
                    </div>
                </div>

                {/* Efectivo en Ruta */}
                <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs flex flex-col justify-between hover:shadow-md transition">
                    <div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Efectivo en Ruta · Choferes
                            </span>
                            <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                                <Truck className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3">
                            <div className="text-3xl font-black text-amber-700 tracking-tight flex items-baseline gap-1">
                                S/ {efectivoRuta.toFixed(2)}
                            </div>
                        </div>
                    </div>
                    <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0"></span>
                        <span className="text-xs font-medium text-amber-700">Pendiente de liquidación en caja</span>
                    </div>
                </div>

                {/* Yape / Transferencias Verificadas */}
                <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs flex flex-col justify-between hover:shadow-md transition">
                    <div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Yape y Transferencias
                            </span>
                            <div className="w-9 h-9 rounded-xl bg-purple-50 border border-purple-200 text-purple-600 flex items-center justify-center shrink-0">
                                <WalletCards className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3">
                            <div className="text-3xl font-black text-purple-700 tracking-tight flex items-baseline gap-1">
                                S/ {yapeVerificado.toFixed(2)}
                            </div>
                        </div>
                    </div>
                    <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-purple-500 shrink-0"></span>
                        <span className="text-xs font-medium text-purple-700">Ingreso digital validado en cuenta</span>
                    </div>
                </div>
            </div>

            {/* Notificación Toast de Éxito o Cancelación */}
            {notificacion && (
                <div className={`p-4 rounded-2xl flex items-center justify-between shadow-xs animate-in fade-in ${
                    notificacion.tipo === 'rechazo'
                        ? 'bg-rose-50 border border-rose-200 text-rose-950'
                        : 'bg-emerald-50 border border-emerald-200 text-emerald-950'
                }`}>
                    <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                            notificacion.tipo === 'rechazo'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-emerald-100 text-emerald-700'
                        }`}>
                            {notificacion.tipo === 'rechazo' ? <X className="w-5 h-5 stroke-[2.5]" /> : <CheckCircle2 className="w-5 h-5" />}
                        </div>
                        <div className="text-xs sm:text-sm">
                            {notificacion.tipo === 'rechazo' ? (
                                <>
                                    <strong className="font-bold text-slate-900">Pedido Cancelado:</strong> El pedido{' '}
                                    <span className="font-mono font-bold text-slate-900">{notificacion.codigo}</span> de{' '}
                                    <strong className="text-slate-900">{notificacion.cliente}</strong> ha sido cancelado por falta de comprobante Yape.
                                </>
                            ) : (
                                <>
                                    <strong className="font-bold text-slate-900">¡Pago Validado!</strong> El pedido{' '}
                                    <span className="font-mono font-bold text-slate-900">{notificacion.codigo}</span> de{' '}
                                    <strong className="text-slate-900">{notificacion.cliente}</strong> ha sido confirmado como{' '}
                                    <strong className="text-emerald-800">PAGADO</strong> con N° de Operación{' '}
                                    <span className="font-mono font-bold text-emerald-800">#{notificacion.operacion}</span>.
                                    El chofer tiene autorización inmediata para la entrega.
                                </>
                            )}
                        </div>
                    </div>
                    <button
                        onClick={() => setNotificacion(null)}
                        className={`text-xs font-bold px-2 py-1 rounded-lg transition cursor-pointer ${
                            notificacion.tipo === 'rechazo'
                                ? 'text-rose-800 hover:text-rose-950 hover:bg-rose-100/60'
                                : 'text-emerald-800 hover:text-emerald-950 hover:bg-emerald-100/60'
                        }`}
                    >
                        Cerrar
                    </button>
                </div>
            )}

            {/* Sección Principal de Cobranzas y Validación */}
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden space-y-4">
                {/* Header de la Tabla con Pestañas y Búsqueda */}
                <div className="p-6 sm:p-7 border-b border-slate-100 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-lg font-black text-slate-900">
                                    Control de Cobranzas y Validación de Pagos
                                </h3>
                                {yapePendientes.length > 0 && (
                                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                        {yapePendientes.length} por validar
                                    </span>
                                )}
                            </div>
                            <p className="text-xs text-slate-500 font-medium mt-1">
                                Revisa el número de operación recibido por Yape o comprobante WhatsApp y confirma el pago para autorizar la entrega.
                            </p>
                        </div>

                        {/* Barra de Búsqueda Rápida */}
                        <div className="relative w-full sm:w-72">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                placeholder="Buscar cliente, pedido o teléfono..."
                                value={busqueda}
                                onChange={(e) => setBusqueda(e.target.value)}
                                className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition"
                            />
                            {busqueda && (
                                <button
                                    onClick={() => setBusqueda('')}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Filtros por Pestaña */}
                    <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
                        <button
                            onClick={() => setFiltroTab('pendientes')}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                                filtroTab === 'pendientes'
                                    ? 'bg-amber-500 text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                            <Clock className="w-3.5 h-3.5" />
                            <span>Yape por Validar</span>
                            {yapePendientes.length > 0 && (
                                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                                    filtroTab === 'pendientes' ? 'bg-white text-amber-700' : 'bg-amber-200 text-amber-900'
                                }`}>
                                    {yapePendientes.length}
                                </span>
                            )}
                        </button>

                        <button
                            onClick={() => setFiltroTab('yape')}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                                filtroTab === 'yape'
                                    ? 'bg-purple-600 text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                            <WalletCards className="w-3.5 h-3.5" />
                            <span>Todos los Yape ({pagosYape.length})</span>
                        </button>

                        <button
                            onClick={() => setFiltroTab('efectivo')}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                                filtroTab === 'efectivo'
                                    ? 'bg-slate-800 text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                            <Truck className="w-3.5 h-3.5" />
                            <span>Efectivo Contra Entrega</span>
                        </button>

                        <button
                            onClick={() => setFiltroTab('todos')}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                                filtroTab === 'todos'
                                    ? 'bg-sky-600 text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                            <span>Ver Todo ({pedidos.length})</span>
                        </button>
                    </div>
                </div>

                {/* Tabla de Cobranzas */}
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-slate-700">
                        <thead className="bg-slate-50/80 text-xs uppercase font-bold tracking-wider text-slate-500 border-b border-slate-200">
                            <tr>
                                <th className="px-6 py-3.5">N° Pedido</th>
                                <th className="px-6 py-3.5">Cliente / Negocio</th>
                                <th className="px-6 py-3.5">Detalle Pedido</th>
                                <th className="px-6 py-3.5">Monto Total</th>
                                <th className="px-6 py-3.5 text-right">Estado / Cobranza</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {pedidosFiltrados.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-10 text-center text-slate-500 font-medium text-xs">
                                        No se encontraron pedidos con el criterio seleccionado.
                                    </td>
                                </tr>
                            ) : (
                                pedidosFiltrados.map((pedido) => {
                                    const yaCancelado = esPedidoPagado(pedido);
                                    const esRechazado = pedido.estadoPago === 'Rechazado' || pedido.estado === 'Cancelado (Sin Pago Yape)';
                                    const esYape = pedido.metodoPago === 'Yape / Transferencia';
                                    const montoFinal = pedido.total !== undefined ? pedido.total : 0;

                                    return (
                                        <tr key={pedido.id} className="hover:bg-slate-50/70 transition">
                                            {/* N° Pedido */}
                                            <td className="px-6 py-4">
                                                <button
                                                    onClick={() => setPedidoSeleccionado(pedido)}
                                                    className="font-mono bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200/90 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition inline-flex items-center gap-1.5 whitespace-nowrap"
                                                    title="Ver detalle del pedido"
                                                >
                                                    <span>{pedido.codigo}</span>
                                                    <Eye className="w-3.5 h-3.5 text-slate-400" />
                                                </button>
                                                <div className="text-[11px] text-slate-400 font-normal mt-1 whitespace-nowrap">
                                                    {pedido.fecha}
                                                </div>
                                            </td>

                                            {/* Cliente / Negocio */}
                                            <td className="px-6 py-4">
                                                <div className="font-bold text-slate-900 text-sm">
                                                    {pedido.negocio || 'Bodega San Martín'}
                                                </div>
                                                <div className="text-xs text-slate-500 font-medium whitespace-nowrap">
                                                    {pedido.encargado || 'Carlos Ramírez'} · {pedido.telefono || '942 909 367'}
                                                </div>
                                            </td>

                                            {/* Detalle Pedido */}
                                            <td className="px-6 py-4">
                                                <div className="font-semibold text-slate-800 text-xs whitespace-nowrap">
                                                    {pedido.cantidad} {pedido.cantidad === 1 ? 'Bidón 20L' : 'Bidones 20L'}
                                                    {pedido.envasesComprados > 0 && ` + ${pedido.envasesComprados} nuevos`}
                                                </div>
                                                <div className="text-[11px] text-slate-400 font-normal mt-0.5 truncate max-w-[200px]">
                                                    {pedido.turno || 'Sin preferencia'}
                                                </div>
                                            </td>

                                            {/* Monto Total */}
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className={`font-black text-base ${
                                                    yaCancelado
                                                        ? 'text-emerald-600'
                                                        : esRechazado
                                                            ? 'text-slate-400 line-through'
                                                            : esYape
                                                                ? 'text-purple-700'
                                                                : 'text-emerald-600'
                                                }`}>
                                                    S/ {montoFinal.toFixed(2)}
                                                </div>
                                                <div className="text-[11px] font-semibold text-slate-400">
                                                    {esYape ? 'Yape / Transf.' : 'Efectivo'}
                                                </div>
                                            </td>

                                            {/* Estado / Cobranza */}
                                            <td className="px-6 py-4 text-right whitespace-nowrap">
                                                <div className="flex items-center justify-end gap-2">
                                                    {esYape ? (
                                                        esRechazado ? (
                                                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-50 text-rose-800 border border-rose-200">
                                                                <X className="w-3.5 h-3.5 text-rose-600 stroke-[2.5]" />
                                                                <span>Cancelado (Sin pago)</span>
                                                            </span>
                                                        ) : yaCancelado ? (
                                                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 stroke-[2.5]" />
                                                                <span>Pagado · #{pedido.codigoOperacion || 'S/N'}</span>
                                                            </span>
                                                        ) : (
                                                            <button
                                                                onClick={() => {
                                                                    setPedidoParaValidar(pedido);
                                                                    setCodigoModal(pedido.codigoOperacion || '');
                                                                }}
                                                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 shadow-2xs hover:shadow-xs transition cursor-pointer"
                                                                title="Hacer clic para validar o cancelar por falta de captura"
                                                            >
                                                                <Clock className="w-3.5 h-3.5 text-amber-700 animate-pulse" />
                                                                <span>Validar Yape</span>
                                                            </button>
                                                        )
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                                            <Truck className="w-3.5 h-3.5 text-slate-500" />
                                                            <span>Efectivo en Ruta</span>
                                                        </span>
                                                    )}

                                                    {/* Botón WhatsApp directo */}
                                                    <a
                                                        href={`https://wa.me/51${(pedido.telefono || '942909367').replace(/\s+/g, '')}?text=${encodeURIComponent(
                                                            yaCancelado
                                                                ? `Hola ${pedido.negocio || 'Cliente'}, confirmamos la validación de tu pago Yape por S/ ${montoFinal.toFixed(2)}${pedido.codigoOperacion ? ` (Op. #${pedido.codigoOperacion})` : ''}. Tu pedido ${pedido.codigo} figura como PAGADO y está habilitado para entrega en ruta.`
                                                                : `Hola ${pedido.negocio || 'Cliente'}, te saludamos de Planta StarLife. Para autorizar la salida de tu pedido ${pedido.codigo} por S/ ${montoFinal.toFixed(2)}, por favor envíanos la captura de tu voucher o tu código de operación Yape.`
                                                        )}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="p-2 rounded-xl text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 border border-transparent hover:border-emerald-200 transition cursor-pointer"
                                                        title="Contactar al cliente por WhatsApp"
                                                    >
                                                        <MessageCircle className="w-4 h-4 text-emerald-600" />
                                                    </a>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Sección: Liquidación de Reparto y Arqueo de Turno */}
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
                <div className="p-6 sm:p-7 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h3 className="text-lg font-black text-slate-900">
                            Liquidación de Reparto y Arqueo de Turno
                        </h3>
                        <p className="text-xs text-slate-500 font-medium mt-1">
                            Recepción del dinero en efectivo de la unidad de entrega y balance global de caja.
                        </p>
                    </div>
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold self-start sm:self-auto">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        <span>Flujo de Caja StarLife</span>
                    </div>
                </div>

                <div className="p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Panel 1: Unidad 01 - Marcos Benites (Recepción de Efectivo) */}
                    {choferes.map((ch) => (
                        <div
                            key={ch.id}
                            className="bg-slate-50/80 border border-slate-200/90 rounded-2xl p-5 space-y-5 flex flex-col justify-between"
                        >
                            <div className="space-y-4">
                                <div className="flex items-center justify-between pb-3.5 border-b border-slate-200">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
                                            <Truck className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="font-bold text-slate-900 text-sm">
                                                    Unidad 01 · Camioneta StarLife
                                                </span>
                                                <span className="font-mono text-[11px] font-bold bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 border border-slate-200">
                                                    H2B-814
                                                </span>
                                            </div>
                                            <span className="text-xs text-slate-500 font-medium block mt-0.5">
                                                Chofer: <strong className="text-slate-800">Marcos Benites</strong> · {ch.ruta}
                                            </span>
                                        </div>
                                    </div>
                                    <span
                                        className={`text-xs font-bold px-2.5 py-1 rounded-full whitespace-nowrap ${
                                            ch.estado === 'Liquidado en Caja'
                                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                                : 'bg-amber-100 text-amber-800 border border-amber-200'
                                        }`}
                                    >
                                        {ch.estado}
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-4 bg-white rounded-xl p-4 border border-slate-200/80">
                                    <div>
                                        <span className="text-xs text-slate-500 font-medium block">Cobros en Efectivo:</span>
                                        <span className="font-bold text-slate-900 text-base">
                                            {ch.pedidosEfectivo} pedidos
                                        </span>
                                        <span className="text-[11px] text-slate-400 block mt-0.5">Contra entrega en ruta</span>
                                    </div>
                                    <div>
                                        <span className="text-xs text-slate-500 font-medium block">Efectivo en Mano:</span>
                                        <span className="font-black text-amber-700 text-2xl tracking-tight block">
                                            S/ {ch.efectivoPendiente.toFixed(2)}
                                        </span>
                                        <span className="text-[11px] text-slate-400 block mt-0.5">Billetes y monedas</span>
                                    </div>
                                </div>

                                <div className="bg-sky-50/60 rounded-xl p-3 border border-sky-100 text-xs text-sky-900 flex items-center justify-between">
                                    <span>Envases vacíos retornados en camioneta:</span>
                                    <strong className="font-bold text-sky-950">64 bidones</strong>
                                </div>
                            </div>

                            <div className="pt-2">
                                {ch.estado !== 'Liquidado en Caja' ? (
                                    <button
                                        onClick={() => handleLiquidarChofer(ch.id)}
                                        className="w-full py-3 px-4 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                                    >
                                        <Check className="w-4 h-4 stroke-[3]" />
                                        <span>Recibir S/ {ch.efectivoPendiente.toFixed(2)} y Liquidar Chofer</span>
                                    </button>
                                ) : (
                                    <div className="w-full py-3 text-center text-xs font-bold text-emerald-800 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center justify-center gap-2">
                                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                        <span>Efectivo S/ {ch.efectivoPendiente.toFixed(2)} Ingresado a Caja Central</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}

                    {/* Panel 2: Arqueo y Conciliación de Caja (Alineado con el diseño blanco y celeste cristal de StarLife) */}
                    <div className="bg-sky-50/40 border border-sky-100 rounded-2xl p-5 space-y-5 flex flex-col justify-between shadow-2xs">
                        <div className="space-y-4">
                            <div className="flex items-center justify-between pb-3.5 border-b border-sky-100/90">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center font-bold">
                                        <WalletCards className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <span className="font-bold text-slate-900 text-sm block">
                                            Conciliación y Balance de Caja
                                        </span>
                                        <span className="text-xs text-slate-500 font-medium">Control contable de ingresos del turno</span>
                                    </div>
                                </div>
                                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap">
                                    Caja Equilibrada
                                </span>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="bg-white rounded-xl p-3.5 border border-sky-100/90 shadow-2xs">
                                    <span className="text-[11px] uppercase tracking-wider text-slate-500 font-bold block">
                                        Efectivo en Gaveta
                                    </span>
                                    <div className="text-xl font-black text-amber-700 mt-1">
                                        S/ {choferes[0]?.estado === 'Liquidado en Caja' ? choferes[0].efectivoPendiente.toFixed(2) : '0.00'}
                                    </div>
                                    <span className="text-[10px] text-slate-400 block mt-0.5">
                                        {choferes[0]?.estado === 'Liquidado en Caja' ? 'Entregado por chofer' : 'Pendiente de entrega'}
                                    </span>
                                </div>

                                <div className="bg-white rounded-xl p-3.5 border border-sky-100/90 shadow-2xs">
                                    <span className="text-[11px] uppercase tracking-wider text-slate-500 font-bold block">
                                        Yape en Cuenta
                                    </span>
                                    <div className="text-xl font-black text-purple-700 mt-1">
                                        S/ {yapeVerificado.toFixed(2)}
                                    </div>
                                    <span className="text-[10px] text-slate-400 block mt-0.5">
                                        Total digital validado
                                    </span>
                                </div>
                            </div>

                            <div className="bg-white rounded-xl p-3.5 border border-sky-200/70 flex items-center justify-between text-xs shadow-2xs">
                                <span className="text-slate-600 font-semibold">Total Cobrado Consolidado:</span>
                                <span className="text-xl font-black text-emerald-600">
                                    S/ {totalCobrado.toFixed(2)}
                                </span>
                            </div>
                        </div>

                        <div className="pt-2">
                            {!cierreRealizado ? (
                                <button
                                    onClick={() => {
                                        setCierreRealizado(true);
                                        setNotificacion({
                                            tipo: 'exito',
                                            cliente: 'Caja Central',
                                            codigo: 'CIERRE-HOY',
                                            operacion: 'OK',
                                            mensaje: 'Cierre de turno completado correctamente.'
                                        });
                                        setTimeout(() => setNotificacion(null), 5000);
                                    }}
                                    className="w-full py-3 px-4 rounded-xl text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 transition shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <Lock className="w-4 h-4 text-white" />
                                    <span>Realizar Cierre de Turno de Hoy</span>
                                </button>
                            ) : (
                                <div className="w-full py-3 text-center text-xs font-bold text-emerald-800 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center justify-center gap-2">
                                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                                    <span>Cierre Contable Registrado con Éxito</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal: Detalle Completo del Pedido para el Empleado de Caja (con createPortal a document.body) */}
            {typeof document !== 'undefined' && pedidoSeleccionado && createPortal(
                <div className="fixed inset-0 z-[99999] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-200 space-y-6">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="font-mono text-sm font-bold bg-slate-100 text-slate-900 px-2.5 py-1 rounded-lg border border-slate-200">
                                        {pedidoSeleccionado.codigo}
                                    </span>
                                    <span className="text-xs text-slate-500 font-medium">
                                        {pedidoSeleccionado.fecha}
                                    </span>
                                </div>
                                <h3 className="text-lg font-black text-slate-900 mt-1">
                                    Detalle del Pedido para Despacho
                                </h3>
                            </div>
                            <button
                                onClick={() => setPedidoSeleccionado(null)}
                                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Datos del Cliente */}
                        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2">
                            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Datos del Cliente y Entrega
                            </div>
                            <div className="font-bold text-slate-900 text-sm">
                                {pedidoSeleccionado.negocio || 'Bodega San Martín'}
                            </div>
                            <div className="text-xs text-slate-600 font-medium">
                                Encargado: {pedidoSeleccionado.encargado || 'Carlos Ramírez'} · Tel: {pedidoSeleccionado.telefono || '942 909 367'}
                            </div>
                            <div className="text-xs text-slate-600 flex items-start gap-1.5 pt-1">
                                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                                <span>{pedidoSeleccionado.direccion || 'Av. Bolognesi 456, Chimbote'}</span>
                            </div>
                            {pedidoSeleccionado.referencia && (
                                <div className="text-xs text-slate-500 italic pl-5">
                                    Ref: {pedidoSeleccionado.referencia}
                                </div>
                            )}
                            <div className="text-xs text-slate-600 font-medium pt-1">
                                <strong>Horario preferido:</strong> {pedidoSeleccionado.turno || 'Sin preferencia horaria'}
                            </div>
                        </div>

                        {/* Resumen del Contenido */}
                        <div className="space-y-2">
                            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Productos y Cobro
                            </div>
                            <div className="border border-slate-200 rounded-2xl p-4 space-y-2 text-xs">
                                <div className="flex justify-between items-center text-slate-700">
                                    <span>Recarga de {pedidoSeleccionado.cantidad} Bidones 20L</span>
                                    <span className="font-bold text-slate-900">S/ {(pedidoSeleccionado.cantidad * 8).toFixed(2)}</span>
                                </div>
                                {pedidoSeleccionado.envasesComprados > 0 && (
                                    <div className="flex justify-between items-center text-slate-700">
                                        <span>Compra de {pedidoSeleccionado.envasesComprados} envases nuevos</span>
                                        <span className="font-bold text-slate-900">S/ {(pedidoSeleccionado.envasesComprados * 25).toFixed(2)}</span>
                                    </div>
                                )}
                                <div className="border-t border-slate-200 pt-2 flex justify-between items-center font-bold text-sm">
                                    <span className="text-slate-900">Total a Liquidar:</span>
                                    <span className="text-base font-black text-purple-700">
                                        S/ {(pedidoSeleccionado.total || 0).toFixed(2)}
                                    </span>
                                </div>
                                <div className="text-slate-500 text-[11px] font-medium pt-1">
                                    Método de Pago: <strong>{pedidoSeleccionado.metodoPago}</strong>
                                </div>
                            </div>
                        </div>

                        {/* Estado Actual y Validación Rápida */}
                        {pedidoSeleccionado.metodoPago === 'Yape / Transferencia' && (
                            <div className="p-4 rounded-2xl bg-purple-50/60 border border-purple-200 space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold text-purple-900">
                                        Validación de Voucher Yape
                                    </span>
                                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                                        esYapePagado(pedidoSeleccionado)
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : 'bg-amber-100 text-amber-800'
                                    }`}>
                                        {esYapePagado(pedidoSeleccionado) ? 'Pagado' : 'Por Validar'}
                                    </span>
                                </div>

                                {!esYapePagado(pedidoSeleccionado) ? (
                                    <div className="space-y-2">
                                        <label className="block text-xs font-semibold text-slate-700">
                                            Ingresar N° de Operación del Voucher Yape:
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Ej. 849201"
                                            value={
                                                codigosInput[pedidoSeleccionado.id] !== undefined
                                                    ? codigosInput[pedidoSeleccionado.id]
                                                    : (pedidoSeleccionado.codigoOperacion || '')
                                            }
                                            onChange={(e) =>
                                                setCodigosInput((prev) => ({
                                                    ...prev,
                                                    [pedidoSeleccionado.id]: e.target.value
                                                }))
                                            }
                                            className="w-full px-3 py-2 rounded-xl border border-purple-300 bg-white font-mono text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
                                        />
                                        <button
                                            onClick={() => handleConfirmarPagoModal(pedidoSeleccionado.id, codigosInput[pedidoSeleccionado.id] || '')}
                                            className="w-full py-2.5 rounded-xl font-bold text-xs text-white bg-emerald-600 hover:bg-emerald-700 transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                                        >
                                            <Check className="w-4 h-4 stroke-[3]" />
                                            <span>Confirmar Pago Recibido</span>
                                        </button>
                                        <button
                                            onClick={() => handleRechazarPedidoModal(pedidoSeleccionado.id)}
                                            className="w-full py-2 rounded-xl font-bold text-xs text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition flex items-center justify-center gap-2 cursor-pointer"
                                        >
                                            <X className="w-4 h-4 text-rose-600" />
                                            <span>Cancelar Pedido (Sin Comprobante)</span>
                                        </button>
                                    </div>
                                ) : (
                                    <div className="text-xs font-medium text-emerald-800 flex items-center gap-2">
                                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                        <span>Pago validado con código #{pedidoSeleccionado.codigoOperacion || 'S/N'}.</span>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="flex justify-end pt-2">
                            <button
                                type="button"
                                onClick={() => setPedidoSeleccionado(null)}
                                className="px-5 py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
                            >
                                Cerrar Ventana
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* Modal Interactivo: Validar Operación Yape o Cancelar Pedido (con createPortal a document.body) */}
            {typeof document !== 'undefined' && pedidoParaValidar && createPortal(
                <div className="fixed inset-0 z-[99999] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
                    <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-200 space-y-5">
                        {/* Header del Modal */}
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-2.5">
                                <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                                    <Smartphone className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-black text-slate-900">
                                        Validación de Pago Yape
                                    </h3>
                                    <p className="text-xs text-slate-500 font-medium">
                                        Pedido {pedidoParaValidar.codigo}
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => { setPedidoParaValidar(null); setCodigoModal(''); }}
                                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Tarjeta Resumen */}
                        <div className="bg-purple-50/60 border border-purple-100 rounded-2xl p-4 flex items-center justify-between">
                            <div>
                                <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700 block">
                                    Cliente / Negocio
                                </span>
                                <span className="font-bold text-slate-900 text-sm block">
                                    {pedidoParaValidar.negocio || 'Bodega San Martín'}
                                </span>
                                <span className="text-xs text-slate-600">
                                    {pedidoParaValidar.cantidad} {pedidoParaValidar.cantidad === 1 ? 'Bidón 20L' : 'Bidones 20L'}
                                </span>
                            </div>
                            <div className="text-right">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700 block">
                                    Total Yape
                                </span>
                                <span className="text-2xl font-black text-purple-700">
                                    S/ {(pedidoParaValidar.total || 0).toFixed(2)}
                                </span>
                            </div>
                        </div>

                        {/* Input Código de Operación */}
                        <div className="space-y-1.5">
                            <label className="block text-xs font-bold text-slate-700">
                                Número de Operación Yape (6 dígitos):
                            </label>
                            <input
                                type="text"
                                placeholder="Ej. 849201"
                                value={codigoModal}
                                onChange={(e) => setCodigoModal(e.target.value)}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-purple-300 bg-white font-mono text-base font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
                                autoFocus
                            />
                            <p className="text-[11px] text-slate-500">
                                Escribe el código del comprobante recibido. Si lo dejas en blanco, se generará uno automáticamente.
                            </p>
                        </div>

                        {/* Botones de Acción */}
                        <div className="space-y-2 pt-2 border-t border-slate-100">
                            {/* Botón Principal: Confirmar Pago */}
                            <button
                                onClick={() => handleConfirmarPagoModal(pedidoParaValidar.id, codigoModal)}
                                className="w-full py-2.5 px-4 rounded-xl font-bold text-xs text-white bg-emerald-600 hover:bg-emerald-700 transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                            >
                                <Check className="w-4 h-4 stroke-[3]" />
                                <span>Confirmar Pago Recibido</span>
                            </button>

                            <div className="grid grid-cols-2 gap-2 pt-1">
                                {/* Botón WhatsApp */}
                                <a
                                    href={`https://wa.me/51${(pedidoParaValidar.telefono || '942909367').replace(/\s+/g, '')}?text=${encodeURIComponent(
                                        `Hola ${pedidoParaValidar.negocio || 'Cliente'}, te saludamos de Planta StarLife. Para autorizar la salida de tu pedido ${pedidoParaValidar.codigo} por S/ ${(pedidoParaValidar.total || 0).toFixed(2)}, por favor envíanos la captura de tu voucher o tu número de operación Yape.`
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="py-2.5 px-3 rounded-xl font-bold text-xs text-slate-700 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 border border-slate-200 transition flex items-center justify-center gap-1.5"
                                >
                                    <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>Pedir Captura</span>
                                </a>

                                {/* Botón Cancelar/Rechazar Pedido */}
                                <button
                                    onClick={() => handleRechazarPedidoModal(pedidoParaValidar.id)}
                                    className="py-2.5 px-3 rounded-xl font-bold text-xs text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition flex items-center justify-center gap-1.5 cursor-pointer"
                                    title="Cancelar el pedido si el cliente no envió la captura de Yape"
                                >
                                    <X className="w-3.5 h-3.5 text-rose-600 stroke-[2.5]" />
                                    <span>Cancelar Pedido</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}
