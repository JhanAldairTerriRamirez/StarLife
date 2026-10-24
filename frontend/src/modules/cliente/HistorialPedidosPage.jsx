import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import {
    PlusCircle,
    Truck,
    Clock,
    CheckCircle2,
    MessageCircle,
    Search,
    Check,
    X,
    RotateCcw,
    Eye,
    Droplets,
    Receipt,
    MapPin,
    User,
    Copy,
    ArrowUpRight,
    Calendar,
    PhoneCall
} from 'lucide-react';
import { obtenerPedidos, esYapePagado, esPedidoPagado } from '../../utils/mockPedidos';

export default function HistorialPedidos() {
    const navigate = useNavigate();
    const [pedidos, setPedidos] = useState([]);
    const [filtroActivo, setFiltroActivo] = useState('Todos'); // 'Todos' | 'En Ruta' | 'Pendientes' | 'Entregados'
    const [busqueda, setBusqueda] = useState('');
    const [pedidoSeleccionado, setPedidoSeleccionado] = useState(null); // Pedido activo para el modal de detalle
    const [copiadoModal, setCopiadoModal] = useState(false);

    useEffect(() => {
        const cargar = () => setPedidos(obtenerPedidos());
        cargar();

        window.addEventListener('starlife_pedidos_updated', cargar);
        window.addEventListener('storage', cargar);
        return () => {
            window.removeEventListener('starlife_pedidos_updated', cargar);
            window.removeEventListener('storage', cargar);
        };
    }, []);

    // Métricas del Historial para el cliente (sin cajas de colores de plantilla IA)
    const metricas = useMemo(() => {
        const totalBidones = pedidos.reduce((acc, p) => acc + (Number(p.cantidad) || 0), 0);
        const pedidosEnRuta = pedidos.filter(p => p.estado === 'En Ruta de Reparto').length;
        const pedidosPendientes = pedidos.filter(p => 
            p.estado === 'Pendiente de Verificación' || 
            p.estado === 'Pendiente de Validación de Pago' ||
            p.estado === 'Pendiente de Validación'
        ).length;
        const totalInvertido = pedidos
            .filter(p => esPedidoPagado(p))
            .reduce((acc, p) => acc + (Number(p.total) || 0), 0);

        return {
            totalBidones,
            pedidosEnRuta,
            pedidosPendientes,
            totalInvertido,
            totalPedidos: pedidos.length
        };
    }, [pedidos]);

    // Filtrado de pedidos memoizado
    const pedidosFiltrados = useMemo(() => {
        return pedidos.filter((pedido) => {
            const query = busqueda.toLowerCase().trim();
            const coincideBusqueda =
                !query ||
                (pedido.codigo && pedido.codigo.toLowerCase().includes(query)) ||
                (pedido.metodoPago && pedido.metodoPago.toLowerCase().includes(query)) ||
                (pedido.turno && pedido.turno.toLowerCase().includes(query)) ||
                (pedido.direccion && pedido.direccion.toLowerCase().includes(query));

            if (!coincideBusqueda) return false;

            if (filtroActivo === 'Todos') return true;
            if (filtroActivo === 'En Ruta') return pedido.estado === 'En Ruta de Reparto';
            if (filtroActivo === 'Pendientes')
                return (
                    pedido.estado === 'Pendiente de Verificación' ||
                    pedido.estado === 'Pendiente de Validación de Pago' ||
                    pedido.estado === 'Pendiente de Validación'
                );
            if (filtroActivo === 'Entregados') return pedido.estado === 'Entregado';
            return true;
        });
    }, [pedidos, filtroActivo, busqueda]);

    // Badge sobrio de estado de entrega: indicador limpio con micro-punto, sin fondos pasteles saturados
    const getEstadoBadge = (estado) => {
        switch (estado) {
            case 'En Ruta de Reparto':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold text-sky-800 bg-sky-50 border border-sky-200/70">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-600 animate-pulse" />
                        <span>En Ruta</span>
                    </span>
                );
            case 'Entregado':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/70">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                        <span>Entregado</span>
                    </span>
                );
            case 'Pendiente de Validación de Pago':
            case 'Pendiente de Validación':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold text-amber-900 bg-amber-50 border border-amber-200/80">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                        <span>Por Validar</span>
                    </span>
                );
            case 'Cancelado (Sin Pago Yape)':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold text-rose-800 bg-rose-50 border border-rose-200/70">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                        <span>Cancelado</span>
                    </span>
                );
            case 'Pendiente de Verificación':
            default:
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold text-slate-700 bg-slate-100 border border-slate-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                        <span>Pendiente</span>
                    </span>
                );
        }
    };

    // Badge sobrio de estado de pago
    const getEstadoPagoBadge = (pedido) => {
        if (pedido.metodoPago === 'Yape / Transferencia') {
            if (esYapePagado(pedido)) {
                return (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800">
                        <Check className="w-3 h-3 text-emerald-600 stroke-[3]" />
                        <span>Pagado {pedido.codigoOperacion ? `(#${pedido.codigoOperacion})` : ''}</span>
                    </span>
                );
            }
            if (pedido.estadoPago === 'Rechazado') {
                return (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700">
                        <X className="w-3 h-3 text-rose-600 stroke-[2.5]" />
                        <span>Voucher rechazado</span>
                    </span>
                );
            }
            return (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800">
                    <Clock className="w-3 h-3 text-amber-600" />
                    <span>Voucher pendiente</span>
                </span>
            );
        }
        return (
            <span className="text-[11px] text-slate-500 font-medium">
                Efectivo contra entrega
            </span>
        );
    };

    // Copiar código del pedido
    const copiarCodigo = (codigo) => {
        navigator.clipboard.writeText(codigo);
        setCopiadoModal(true);
        setTimeout(() => setCopiadoModal(false), 2000);
    };

    // 1-Tap Reorder (Repetir Pedido hacia Formulario)
    const handleRepetirPedido = (pedido) => {
        navigate('/cliente/nuevo-pedido', {
            state: { cantidad: pedido.cantidad }
        });
    };

    // Conteos para los filtros
    const conteos = {
        Todos: pedidos.length,
        'En Ruta': pedidos.filter(p => p.estado === 'En Ruta de Reparto').length,
        Pendientes: pedidos.filter(p => 
            p.estado === 'Pendiente de Verificación' || 
            p.estado === 'Pendiente de Validación de Pago' ||
            p.estado === 'Pendiente de Validación'
        ).length,
        Entregados: pedidos.filter(p => p.estado === 'Entregado').length
    };

    const chipsFiltro = [
        { label: 'Todos', valor: 'Todos', count: conteos.Todos },
        { label: 'En Ruta', valor: 'En Ruta', count: conteos['En Ruta'] },
        { label: 'Por Validar', valor: 'Pendientes', count: conteos.Pendientes },
        { label: 'Entregados', valor: 'Entregados', count: conteos.Entregados }
    ];

    return (
        <div className="max-w-7xl mx-auto space-y-6 sm:space-y-7 pb-12">
            
            {/* Cabecera Limpia y Profesional */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                        Historial de Pedidos
                    </h1>
                    <p className="text-sm text-slate-500 font-normal mt-0.5">
                        Trazabilidad completa de tus solicitudes, comprobantes de pago y estado de ruta en Chimbote.
                    </p>
                </div>

                <Link
                    to="/cliente/nuevo-pedido"
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-white bg-sky-600 hover:bg-sky-500 shadow-xs active:scale-[0.98] transition-all duration-150 text-xs sm:text-sm self-start sm:self-auto cursor-pointer"
                >
                    <PlusCircle className="w-4 h-4 text-white" />
                    <span>Nuevo Pedido</span>
                </Link>
            </div>

            {/* BANDA DE RENDIMIENTO DE ABASTECIMIENTO (Sin cajitas de colores de plantilla IA) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_6px_20px_rgba(15,23,42,0.02)] divide-y sm:divide-y-0 sm:divide-x divide-slate-100 grid grid-cols-2 lg:grid-cols-4">
                
                {/* Métrica 1: Volumen total */}
                <div className="p-5 sm:p-6">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                        Volumen Abastecido
                    </span>
                    <div className="mt-1.5 flex items-baseline gap-1.5">
                        <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight tabular-nums">
                            {metricas.totalBidones}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">bidones 20L</span>
                    </div>
                    <span className="text-[11px] text-slate-400 block mt-1 font-medium">
                        {metricas.totalPedidos} pedidos acumulados
                    </span>
                </div>

                {/* Métrica 2: Camiones en ruta */}
                <div className="p-5 sm:p-6">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                        Camiones en Ruta
                    </span>
                    <div className="mt-1.5 flex items-baseline gap-2">
                        <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight tabular-nums">
                            {metricas.pedidosEnRuta}
                        </span>
                        {metricas.pedidosEnRuta > 0 ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-100">
                                <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" />
                                Despachando hoy
                            </span>
                        ) : (
                            <span className="text-xs text-slate-400 font-medium">Sin entregas activas</span>
                        )}
                    </div>
                    <span className="text-[11px] text-slate-400 block mt-1 font-medium">
                        Reparto coordinado en planta
                    </span>
                </div>

                {/* Métrica 3: Pedidos por validar */}
                <div className="p-5 sm:p-6">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                        Por Validar
                    </span>
                    <div className="mt-1.5 flex items-baseline gap-2">
                        <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight tabular-nums">
                            {metricas.pedidosPendientes}
                        </span>
                        {metricas.pedidosPendientes > 0 ? (
                            <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/80">
                                Voucher pendiente
                            </span>
                        ) : (
                            <span className="text-xs text-slate-400 font-medium">Al día</span>
                        )}
                    </div>
                    <span className="text-[11px] text-slate-400 block mt-1 font-medium">
                        Revisión de caja en planta
                    </span>
                </div>

                {/* Métrica 4: Total despachado */}
                <div className="p-5 sm:p-6">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                        Total Liquidado
                    </span>
                    <div className="mt-1.5 flex items-baseline gap-1">
                        <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight tabular-nums">
                            S/ {metricas.totalInvertido.toFixed(2)}
                        </span>
                    </div>
                    <span className="text-[11px] text-slate-400 block mt-1 font-medium">
                        Facturación cancelada
                    </span>
                </div>
            </div>

            {/* Barra de Controles: Segmented Filter Tabs & Instant Search */}
            <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
                {/* Segmented Control de Filtros */}
                <div className="flex items-center bg-slate-100/90 p-1 rounded-xl w-full md:w-auto">
                    {chipsFiltro.map((chip) => {
                        const activo = filtroActivo === chip.valor;
                        return (
                            <button
                                key={chip.valor}
                                onClick={() => setFiltroActivo(chip.valor)}
                                className={`flex-1 md:flex-none px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 cursor-pointer flex items-center justify-center gap-1.5 ${
                                    activo
                                        ? 'bg-white text-slate-900 shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                <span>{chip.label}</span>
                                <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                                    activo ? 'bg-slate-100 text-slate-700 font-bold' : 'text-slate-400'
                                }`}>
                                    {chip.count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Input Búsqueda Instantánea */}
                <div className="relative w-full md:w-72">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                        type="text"
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        placeholder="Buscar #SL-XXXX o método..."
                        className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 font-normal text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                    />
                    {busqueda && (
                        <button
                            type="button"
                            onClick={() => setBusqueda('')}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded-md"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>
            </div>

            {/* Vista Desktop: Tabla Limpia */}
            <div className="hidden md:block bg-white rounded-2xl border border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_6px_20px_rgba(15,23,42,0.02)] overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-slate-700">
                        <thead className="bg-slate-50/80 text-[11px] uppercase font-bold tracking-wider text-slate-500 border-b border-slate-200/80">
                            <tr>
                                <th className="px-6 py-3.5">Código</th>
                                <th className="px-6 py-3.5">Fecha y Turno</th>
                                <th className="px-6 py-3.5">Cantidad</th>
                                <th className="px-6 py-3.5">Envases</th>
                                <th className="px-6 py-3.5">Total</th>
                                <th className="px-6 py-3.5">Estado</th>
                                <th className="px-6 py-3.5 text-right">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {pedidosFiltrados.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-14 text-center">
                                        <div className="max-w-sm mx-auto space-y-2">
                                            <p className="font-bold text-slate-900 text-sm">
                                                No se encontraron pedidos
                                            </p>
                                            <p className="text-xs text-slate-400 font-normal">
                                                Prueba cambiando el filtro de búsqueda o el estado seleccionado.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                pedidosFiltrados.map((pedido) => (
                                    <tr
                                        key={pedido.id}
                                        className="hover:bg-sky-50/40 transition-colors duration-150 cursor-pointer group"
                                        onClick={() => setPedidoSeleccionado(pedido)}
                                    >
                                        {/* Código */}
                                        <td className="px-6 py-4">
                                            <span className="font-mono font-bold text-slate-900 text-xs bg-slate-100 border border-slate-200/80 px-2 py-0.5 rounded-md group-hover:border-sky-300 transition-colors">
                                                {pedido.codigo}
                                            </span>
                                        </td>

                                        {/* Fecha y Turno */}
                                        <td className="px-6 py-4">
                                            <span className="text-xs font-bold text-slate-900 block">
                                                {pedido.fecha}
                                            </span>
                                            <span className="text-[11px] text-slate-400 font-normal block truncate max-w-[210px]" title={pedido.turno}>
                                                {pedido.turno || 'Horario regular'}
                                            </span>
                                        </td>

                                        {/* Cantidad */}
                                        <td className="px-6 py-4">
                                            <span className="font-bold text-slate-900 text-sm">
                                                {pedido.cantidad} bidones
                                            </span>
                                        </td>

                                        {/* Envases */}
                                        <td className="px-6 py-4 text-xs">
                                            {pedido.envasesComprados > 0 ? (
                                                <span className="font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                                                    +{pedido.envasesComprados} nuevos
                                                </span>
                                            ) : (
                                                <span className="text-slate-500 font-medium">Canje 1×1</span>
                                            )}
                                        </td>

                                        {/* Total & Pago */}
                                        <td className="px-6 py-4">
                                            <div className="font-black text-sm text-slate-900">
                                                S/ {pedido.total.toFixed(2)}
                                            </div>
                                            <div className="mt-0.5">
                                                {getEstadoPagoBadge(pedido)}
                                            </div>
                                        </td>

                                        {/* Estado */}
                                        <td className="px-6 py-4">
                                            {getEstadoBadge(pedido.estado)}
                                        </td>

                                        {/* Acciones */}
                                        <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setPedidoSeleccionado(pedido)}
                                                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                                                >
                                                    Ver Detalle
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => handleRepetirPedido(pedido)}
                                                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-sky-700 hover:bg-sky-50 transition cursor-pointer flex items-center gap-1"
                                                    title={`Repetir pedido de ${pedido.cantidad} bidones`}
                                                >
                                                    <RotateCcw className="w-3.5 h-3.5" />
                                                    <span>Repetir</span>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Vista Móvil: Tarjetas Táctiles */}
            <div className="md:hidden space-y-3">
                {pedidosFiltrados.length === 0 ? (
                    <div className="bg-white rounded-2xl p-6 text-center text-slate-400 text-sm border border-slate-200 font-normal">
                        No se encontraron pedidos.
                    </div>
                ) : (
                    pedidosFiltrados.map((pedido) => (
                        <div
                            key={pedido.id}
                            className="bg-white rounded-2xl p-4.5 border border-slate-200/80 shadow-xs space-y-3"
                        >
                            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                                <div className="flex items-center gap-2">
                                    <span className="font-mono font-bold text-slate-900 text-sm bg-slate-100 px-2 py-0.5 rounded border border-slate-200/80">
                                        {pedido.codigo}
                                    </span>
                                    <span className="text-xs text-slate-400 font-medium">{pedido.fecha}</span>
                                </div>
                                <div>{getEstadoBadge(pedido.estado)}</div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-xs">
                                <div>
                                    <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider">Cantidad:</span>
                                    <span className="font-bold text-slate-900 text-sm">{pedido.cantidad} bidones</span>
                                </div>
                                <div>
                                    <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider">Total:</span>
                                    <span className="font-black text-slate-900 text-base">S/ {pedido.total.toFixed(2)}</span>
                                </div>
                                <div className="col-span-2 pt-1 border-t border-slate-100 flex items-center justify-between">
                                    <span className="text-slate-500 font-medium">{pedido.metodoPago}</span>
                                    <div>{getEstadoPagoBadge(pedido)}</div>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 pt-1">
                                <button
                                    type="button"
                                    onClick={() => setPedidoSeleccionado(pedido)}
                                    className="flex-1 py-2 px-3 rounded-xl text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition active:scale-[0.98]"
                                >
                                    Ver Detalle
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleRepetirPedido(pedido)}
                                    className="py-2 px-3 rounded-xl text-xs font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 transition active:scale-[0.98] flex items-center gap-1"
                                >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    <span>Repetir</span>
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* MODAL INTERACTIVO: DETALLE DE PEDIDO CON TIMELINE CONECTADO (createPortal a document.body) */}
            {typeof document !== 'undefined' && pedidoSeleccionado && createPortal(
                <div 
                    className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setPedidoSeleccionado(null);
                    }}
                >
                    <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 space-y-5 my-auto">
                        
                        {/* Cabecera del Detalle */}
                        <div className="flex items-start justify-between pb-4 border-b border-slate-100">
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="text-xl font-black text-slate-900 font-mono">
                                        {pedidoSeleccionado.codigo}
                                    </h3>
                                    <button
                                        type="button"
                                        onClick={() => copiarCodigo(pedidoSeleccionado.codigo)}
                                        className="text-slate-400 hover:text-slate-700 p-1 rounded-md transition cursor-pointer"
                                        title="Copiar código del pedido"
                                    >
                                        {copiadoModal ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                                    </button>
                                </div>
                                <span className="text-xs text-slate-500 font-normal">
                                    Registrado: {pedidoSeleccionado.fecha}
                                </span>
                            </div>

                            <button
                                type="button"
                                onClick={() => setPedidoSeleccionado(null)}
                                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* TIMELINE DE DESPACHO CONECTADO (Corrige el error de "Pago Validado" prematuro) */}
                        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-4">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                    Estado de Despacho
                                </span>
                                {getEstadoBadge(pedidoSeleccionado.estado)}
                            </div>

                            {/* Línea continua con 3 estaciones de control */}
                            <div className="relative pt-2 pb-1">
                                {/* Barra base continua */}
                                <div className="absolute left-6 right-6 top-5 h-0.5 bg-slate-200 -z-0" />
                                
                                <div className="relative z-10 grid grid-cols-3 gap-2 text-center text-xs">
                                    
                                    {/* Estación 1: Solicitud */}
                                    <div className="space-y-1">
                                        <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto text-xs font-bold shadow-xs">
                                            ✓
                                        </div>
                                        <span className="font-bold text-slate-900 block text-[11px]">
                                            Registrado
                                        </span>
                                        <span className="text-[10px] text-slate-400 block font-normal">
                                            Orden recibida
                                        </span>
                                    </div>

                                    {/* Estación 2: Validación de Pago (Distingue según estado real) */}
                                    <div className="space-y-1">
                                        {esYapePagado(pedidoSeleccionado) || pedidoSeleccionado.metodoPago === 'Efectivo contra entrega' ? (
                                            <>
                                                <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto text-xs font-bold shadow-xs">
                                                    ✓
                                                </div>
                                                <span className="font-bold text-slate-900 block text-[11px]">
                                                    {pedidoSeleccionado.metodoPago === 'Efectivo contra entrega' ? 'Contra Entrega' : 'Pago Validado'}
                                                </span>
                                                <span className="text-[10px] text-emerald-700 block font-normal">
                                                    {pedidoSeleccionado.codigoOperacion ? `Op: #${pedidoSeleccionado.codigoOperacion}` : 'Autorizado'}
                                                </span>
                                            </>
                                        ) : (
                                            <>
                                                <div className="w-7 h-7 rounded-full bg-amber-500 text-white flex items-center justify-center mx-auto text-xs font-bold ring-4 ring-amber-100 shadow-xs animate-pulse">
                                                    •
                                                </div>
                                                <span className="font-bold text-amber-950 block text-[11px]">
                                                    Por Validar
                                                </span>
                                                <span className="text-[10px] text-amber-800 block font-medium">
                                                    Voucher pendiente
                                                </span>
                                            </>
                                        )}
                                    </div>

                                    {/* Estación 3: Entrega */}
                                    <div className="space-y-1">
                                        {pedidoSeleccionado.estado === 'Entregado' ? (
                                            <>
                                                <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto text-xs font-bold shadow-xs">
                                                    ✓
                                                </div>
                                                <span className="font-bold text-slate-900 block text-[11px]">
                                                    Entregado
                                                </span>
                                                <span className="text-[10px] text-slate-400 block font-normal">
                                                    En tu negocio
                                                </span>
                                            </>
                                        ) : pedidoSeleccionado.estado === 'En Ruta de Reparto' ? (
                                            <>
                                                <div className="w-7 h-7 rounded-full bg-sky-600 text-white flex items-center justify-center mx-auto text-xs font-bold ring-4 ring-sky-100 shadow-xs animate-pulse">
                                                    •
                                                </div>
                                                <span className="font-bold text-sky-950 block text-[11px]">
                                                    En Ruta
                                                </span>
                                                <span className="text-[10px] text-sky-700 block font-medium">
                                                    Camión en camino
                                                </span>
                                            </>
                                        ) : (
                                            <>
                                                <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-400 flex items-center justify-center mx-auto text-xs font-bold">
                                                    •
                                                </div>
                                                <span className="font-medium text-slate-400 block text-[11px]">
                                                    En Local
                                                </span>
                                                <span className="text-[10px] text-slate-400 block font-normal">
                                                    Programado
                                                </span>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Desglose Económico (Corrige término: "Total a Pagar" vs "Total Liquidado") */}
                        <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2.5 text-xs">
                            <span className="font-bold uppercase tracking-wider text-slate-400 text-[10px] block">
                                Desglose del Pedido
                            </span>

                            <div className="flex justify-between items-center text-slate-700">
                                <span>Recarga de Agua 20L ({pedidoSeleccionado.cantidad} bidones):</span>
                                <strong className="text-slate-900 font-bold">
                                    S/ {(pedidoSeleccionado.cantidad * 8.00).toFixed(2)}
                                </strong>
                            </div>

                            {pedidoSeleccionado.envasesComprados > 0 ? (
                                <div className="flex justify-between items-center text-slate-700">
                                    <span>Compra de {pedidoSeleccionado.envasesComprados} envases nuevos:</span>
                                    <strong className="text-slate-900 font-bold">
                                        + S/ {(pedidoSeleccionado.envasesComprados * 25.00).toFixed(2)}
                                    </strong>
                                </div>
                            ) : (
                                <div className="flex justify-between items-center text-slate-700">
                                    <span>Canje de envases vacíos (1×1):</span>
                                    <strong className="text-slate-900 font-bold">Sin costo extra</strong>
                                </div>
                            )}

                            <div className="flex justify-between items-center text-slate-700">
                                <span>Envío y reparto en Chimbote:</span>
                                <strong className="text-slate-900 font-bold">GRATIS</strong>
                            </div>

                            <div className="flex justify-between items-center pt-2.5 border-t border-slate-100 text-sm">
                                <span className="font-bold text-slate-900">
                                    {esPedidoPagado(pedidoSeleccionado) ? 'Total Abonado:' : 'Total a Pagar:'}
                                </span>
                                <span className="font-black text-slate-900 text-base">
                                    S/ {pedidoSeleccionado.total.toFixed(2)}
                                </span>
                            </div>
                        </div>

                        {/* Datos de Entrega */}
                        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                            <div className="flex items-start gap-2">
                                <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                                <div>
                                    <span className="text-slate-500 font-medium">Destino: </span>
                                    <span className="font-bold text-slate-900">{pedidoSeleccionado.direccion || 'Av. Bolognesi 456, Chimbote'}</span>
                                    {pedidoSeleccionado.referencia && (
                                        <span className="block text-[11px] text-slate-400 mt-0.5">Ref: {pedidoSeleccionado.referencia}</span>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center gap-2 pt-1.5 border-t border-slate-200/70">
                                <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                                <span className="text-slate-600 font-medium">
                                    Ventana: <strong className="text-slate-900">{pedidoSeleccionado.turno || 'Horario regular'}</strong>
                                </span>
                            </div>

                            <div className="flex items-center gap-2 pt-1.5 border-t border-slate-200/70">
                                <User className="w-4 h-4 text-slate-400 shrink-0" />
                                <span className="text-slate-600 font-medium">
                                    Receptor: <strong className="text-slate-900">{pedidoSeleccionado.recibe || 'Titular del negocio'}</strong>
                                </span>
                            </div>
                        </div>

                        {/* Botones de Acción Contextuales */}
                        <div className="grid grid-cols-2 gap-2.5 pt-1">
                            <button
                                type="button"
                                onClick={() => {
                                    setPedidoSeleccionado(null);
                                    handleRepetirPedido(pedidoSeleccionado);
                                }}
                                className="py-2.5 px-4 rounded-xl font-bold text-xs text-slate-800 bg-slate-100 hover:bg-slate-200 transition active:scale-[0.98] cursor-pointer flex items-center justify-center gap-1.5"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Repetir Pedido</span>
                            </button>

                            <a
                                href={`https://wa.me/51942909367?text=${encodeURIComponent(
                                    pedidoSeleccionado.metodoPago === 'Yape / Transferencia' && !esYapePagado(pedidoSeleccionado)
                                        ? `Hola StarLife, adjunto comprobante de pago de S/. ${pedidoSeleccionado.total.toFixed(2)} para mi pedido ${pedidoSeleccionado.codigo}. Razón Social: Bodega San Martín. Por favor validen el pago para autorizar el despacho.`
                                        : `Hola StarLife, deseo consultar el estado de despacho de mi pedido ${pedidoSeleccionado.codigo}.`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="py-2.5 px-4 rounded-xl font-bold text-xs text-white bg-sky-600 hover:bg-sky-500 transition active:scale-[0.98] cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
                            >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>
                                    {pedidoSeleccionado.metodoPago === 'Yape / Transferencia' && !esYapePagado(pedidoSeleccionado)
                                        ? 'Enviar Voucher'
                                        : 'Contactar Planta'}
                                </span>
                            </a>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}
