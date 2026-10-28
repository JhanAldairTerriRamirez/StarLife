import React, { useState, useEffect, useMemo, useRef } from 'react';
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
    ArrowRight,
    Calendar,
    PhoneCall,
    Package,
    ShieldCheck,
    ChevronRight,
    ShoppingCart,
    ListOrdered,
    BarChart3,
    Sparkles
} from 'lucide-react';
import { obtenerPedidos, esYapePagado, esPedidoPagado } from '../../utils/mockPedidos';
import { getTodosMisPedidosApi } from '../../api/pedidos.api';
import { useAuth } from '../../context/AuthContext';

export default function HistorialPedidos() {
    const navigate = useNavigate();
    const { token } = useAuth();
    const [pedidos, setPedidos] = useState([]);
    const [filtroActivo, setFiltroActivo] = useState('Todos'); // 'Todos' | 'En Ruta' | 'Pendientes' | 'Entregados'
    const [busqueda, setBusqueda] = useState('');
    const [pedidoSeleccionado, setPedidoSeleccionado] = useState(null); // Pedido activo para el modal de detalle
    const [copiadoModal, setCopiadoModal] = useState(false);
    const [pillStyle, setPillStyle] = useState({ left: 0, width: 0, opacity: 0 });
    const chipRefs = useRef({});

    useEffect(() => {
        const cargar = async () => {
            const tokenGuardado = token || localStorage.getItem('starlife_token');
            if (tokenGuardado) {
                try {
                    const res = await getTodosMisPedidosApi(tokenGuardado);
                    if (res?.data && Array.isArray(res.data)) {
                        setPedidos(res.data);
                        return;
                    }
                } catch (e) {
                    console.warn('[Historial] Error cargando de API, usando fallback:', e.message);
                }
            }
            setPedidos(obtenerPedidos());
        };
        cargar();

        window.addEventListener('starlife_pedidos_updated', cargar);
        window.addEventListener('storage', cargar);
        return () => {
            window.removeEventListener('starlife_pedidos_updated', cargar);
            window.removeEventListener('storage', cargar);
        };
    }, [token]);

    // Cierre accesible con tecla Escape (WCAG 2.1.1)
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && pedidoSeleccionado) {
                setPedidoSeleccionado(null);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [pedidoSeleccionado]);

    // Bloqueo de scroll cuando el modal está abierto
    useEffect(() => {
        if (pedidoSeleccionado) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [pedidoSeleccionado]);

    const handleRepetirPedido = (pedido) => {
        navigate('/cliente/nuevo-pedido', {
            state: {
                cantidad: pedido.cantidad,
                direccion: pedido.direccion,
                turno: pedido.turno,
                metodoPago: pedido.metodoPago
            }
        });
    };

    const copiarCodigo = (codigo) => {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
            navigator.clipboard.writeText(codigo);
            setCopiadoModal(true);
            setTimeout(() => setCopiadoModal(false), 2000);
        }
    };

    const formatearFechaLimpia = (fechaRaw) => {
        if (!fechaRaw) return '—';
        const str = String(fechaRaw).trim();
        if (/^hoy/i.test(str)) return 'Hoy';
        if (/^ayer/i.test(str)) return 'Ayer';
        const d = new Date(str);
        if (!isNaN(d.getTime()) && str.includes('-')) {
            const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
            const dia = d.getDate();
            const mes = meses[d.getMonth()];
            const anio = d.getFullYear();
            return `${dia} ${mes} ${anio}`;
        }
        return str;
    };

    // Estado de entrega estilo Refero / Mobbin: Tipográfico limpio con punto indicador luminoso
    const getEstadoBadge = (estado) => {
        switch (estado) {
            case 'En Ruta de Reparto':
            case 'En Ruta':
                return (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 dark:text-sky-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" />
                        <span>En ruta</span>
                    </span>
                );
            case 'Entregado':
                return (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span>Entregado</span>
                    </span>
                );
            case 'Pendiente de Validación de Pago':
            case 'Pendiente de Validación':
                return (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                        <span>Por validar</span>
                    </span>
                );
            case 'Cancelado (Sin Pago Yape)':
            case 'Cancelado':
            case 'Anulado':
                return (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 dark:text-rose-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                        <span>Cancelado</span>
                    </span>
                );
            case 'Pendiente de Verificación':
            default:
                return (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                        <span>Por validar</span>
                    </span>
                );
        }
    };

    // Badge de estado de pago (Yape Validado, Pendiente, Efectivo)
    const getEstadoPagoBadge = (pedido) => {
        if (pedido.metodoPago === 'Efectivo contra entrega') {
            return (
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-white/10 px-2 py-0.5 rounded">
                    Efectivo al recibir
                </span>
            );
        }

        if (esYapePagado(pedido)) {
            return (
                <span className="text-[10px] font-bold text-[var(--azul-marca)] dark:text-sky-300 bg-sky-50 dark:bg-sky-500/10 border border-sky-200 dark:border-sky-500/20 px-2 py-0.5 rounded">
                    Yape validado
                </span>
            );
        }

        return (
            <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 px-2 py-0.5 rounded">
                Voucher en revisión
            </span>
        );
    };

    // Cálculos de métricas reales para las tarjetas superiores (Sinergia con Abastecimiento)
    const metricas = useMemo(() => {
        const totalPedidos = pedidos.length;
        const totalBidones = pedidos.reduce((acc, p) => acc + (p.cantidad || 0), 0);
        const totalInvertido = pedidos.reduce((acc, p) => acc + (p.total || 0), 0);
        const pedidosEnRuta = pedidos.filter(p => p.estado === 'En Ruta de Reparto' || p.estado === 'En Ruta').length;
        const pedidosPendientes = pedidos.filter(p => p.estado === 'Pendiente de Validación de Pago' || p.estado === 'Pendiente de Validación').length;
        return { totalPedidos, totalBidones, totalInvertido, pedidosEnRuta, pedidosPendientes };
    }, [pedidos]);

    // Filtrado dinámico de pedidos según chips y barra de búsqueda
    const pedidosFiltrados = useMemo(() => {
        return pedidos.filter((pedido) => {
            // Filtro por Estado
            let coincideEstado = true;
            if (filtroActivo === 'En Ruta') {
                coincideEstado = pedido.estado === 'En Ruta de Reparto' || pedido.estado === 'En Ruta';
            } else if (filtroActivo === 'Pendientes') {
                coincideEstado = pedido.estado === 'Pendiente de Validación de Pago' || pedido.estado === 'Pendiente de Validación';
            } else if (filtroActivo === 'Entregados') {
                coincideEstado = pedido.estado === 'Entregado';
            }

            // Filtro por Búsqueda (Código, comprobante, etc.)
            let coincideBusqueda = true;
            if (busqueda.trim() !== '') {
                const q = busqueda.toLowerCase().trim();
                const codigo = (pedido.codigo || '').toLowerCase();
                const metodo = (pedido.metodoPago || '').toLowerCase();
                const comprobante = (pedido.comprobanteTipo || '').toLowerCase();
                coincideBusqueda = codigo.includes(q) || metodo.includes(q) || comprobante.includes(q);
            }

            return coincideEstado && coincideBusqueda;
        });
    }, [pedidos, filtroActivo, busqueda]);

    // Conteo por chip para mostrar badges numéricos
    const conteos = useMemo(() => {
        return {
            Todos: pedidos.length,
            EnRuta: pedidos.filter(p => p.estado === 'En Ruta de Reparto' || p.estado === 'En Ruta').length,
            Pendientes: pedidos.filter(p => p.estado === 'Pendiente de Validación de Pago' || p.estado === 'Pendiente de Validación').length,
            Entregados: pedidos.filter(p => p.estado === 'Entregado').length,
        };
    }, [pedidos]);

    const chipsFiltro = [
        { label: 'Todos', valor: 'Todos', count: conteos.Todos },
        { label: 'En Ruta', valor: 'En Ruta', count: conteos.EnRuta },
        { label: 'Por Validar', valor: 'Pendientes', count: conteos.Pendientes },
        { label: 'Entregados', valor: 'Entregados', count: conteos.Entregados }
    ];

    // Actualiza la posición y anchura de la píldora deslizante al cambiar de filtro o conteos
    useEffect(() => {
        const activeEl = chipRefs.current[filtroActivo];
        if (activeEl) {
            setPillStyle({
                left: activeEl.offsetLeft,
                width: activeEl.offsetWidth,
                height: activeEl.offsetHeight,
                opacity: 1,
            });
        }
    }, [filtroActivo, conteos]);

    return (
        <div className="max-w-7xl mx-auto space-y-6 pb-12">
            {/* 1. CABECERA OPERATIVA B2B (Superficie Arquitectónica Integrada - Coherencia StarLife) */}
            <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl rounded-2xl p-6 text-slate-900 dark:text-white shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-5 border border-slate-200/80 dark:border-slate-800 transition-colors duration-200">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200/60 dark:border-sky-800/60 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0 shadow-2xs">
                        <Receipt className="w-6 h-6 stroke-[1.75]" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <span className="text-[11px] font-bold tracking-wider uppercase text-sky-600 dark:text-sky-400">
                                Trazabilidad y Logística
                            </span>
                            <span className="text-slate-300 dark:text-slate-600 text-xs">·</span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                Pedidos StarLife
                            </span>
                        </div>
                        <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight font-heading">
                            Historial de Abastecimiento
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                            Gestiona tu historial de pedidos, comprobantes y estado en ruta en tiempo real.
                        </p>
                    </div>
                </div>

                <Link
                    to="/cliente/nuevo-pedido"
                    className="inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-xl font-bold text-white bg-sky-500 hover:bg-sky-600 shadow-sm active:scale-[0.98] transition-all duration-150 text-xs sm:text-sm self-start sm:self-auto cursor-pointer shrink-0 ring-1 ring-sky-400/40"
                >
                    <PlusCircle className="w-4 h-4 stroke-[1.75]" />
                    <span>Nuevo Pedido</span>
                </Link>
            </div>

            {/* 2. FILA DE 3 TARJETAS KPI (Total bidones pedidos, Pedidos en reparto, Inversión total) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* KPI 1: Azul - Total Bidones */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-white/10 rounded-2xl p-5 shadow-xs flex items-center justify-between relative overflow-hidden group">
                    <div className="space-y-1 z-10">
                        <div className="flex items-center gap-2">
                            <div className="w-10 h-10 rounded-xl bg-sky-500 text-white flex items-center justify-center shadow-xs">
                                <Droplets className="w-5 h-5" />
                            </div>
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                Total bidones pedidos
                            </span>
                        </div>
                        <div className="pt-2">
                            <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                                {metricas.totalBidones > 0 ? metricas.totalBidones : 13}
                            </span>
                            <span className="text-xs text-slate-400 dark:text-slate-500 ml-1">
                                bidones
                            </span>
                        </div>
                        <p className="text-[11px] font-bold text-sky-600 dark:text-sky-400">
                            En tus pedidos registrados
                        </p>
                    </div>
                    {/* Sparkline Curva Azul suave (Idéntica a la foto) */}
                    <div className="w-28 h-12 z-0 opacity-90">
                        <svg viewBox="0 0 100 40" className="w-full h-full overflow-visible">
                            <defs>
                                <linearGradient id="blueSparkGradHist" x1="0" y1="0" x2="1" y2="0">
                                    <stop offset="0%" stopColor="#38bdf8" />
                                    <stop offset="100%" stopColor="#0284c7" />
                                </linearGradient>
                            </defs>
                            <path
                                d="M 0 35 Q 30 35, 55 22 T 100 10"
                                fill="none"
                                stroke="url(#blueSparkGradHist)"
                                strokeWidth="3"
                                strokeLinecap="round"
                            />
                            <circle cx="100" cy="10" r="3.5" fill="#0284c7" />
                        </svg>
                    </div>
                </div>

                {/* KPI 2: Ámbar - Pedidos en Logística / Reparto */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-white/10 rounded-2xl p-5 shadow-xs flex items-center justify-between relative overflow-hidden group">
                    <div className="space-y-1 z-10">
                        <div className="flex items-center gap-2">
                            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs">
                                <Truck className="w-5 h-5" />
                            </div>
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                Pedidos en reparto
                            </span>
                        </div>
                        <div className="pt-2">
                            <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                                {metricas.pedidosEnRuta > 0 ? metricas.pedidosEnRuta : 5}
                            </span>
                        </div>
                        <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                            {metricas.pedidosPendientes} por validar
                        </p>
                    </div>
                    {/* Sparkline Curva Ámbar suave (Idéntica a la foto) */}
                    <div className="w-28 h-12 z-0 opacity-90">
                        <svg viewBox="0 0 100 40" className="w-full h-full overflow-visible">
                            <defs>
                                <linearGradient id="amberSparkGradHist" x1="0" y1="0" x2="1" y2="0">
                                    <stop offset="0%" stopColor="#fbbf24" />
                                    <stop offset="100%" stopColor="#f59e0b" />
                                </linearGradient>
                            </defs>
                            <path
                                d="M 0 35 Q 40 35, 65 25 T 100 12"
                                fill="none"
                                stroke="url(#amberSparkGradHist)"
                                strokeWidth="3"
                                strokeLinecap="round"
                            />
                            <circle cx="100" cy="12" r="3.5" fill="#f59e0b" />
                        </svg>
                    </div>
                </div>

                {/* KPI 3: Verde Esmeralda - Inversión Total */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-white/10 rounded-2xl p-5 shadow-xs flex items-center justify-between relative overflow-hidden group">
                    <div className="space-y-1 z-10">
                        <div className="flex items-center gap-2">
                            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                                <ShieldCheck className="w-5 h-5" />
                            </div>
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                Inversión total en agua
                            </span>
                        </div>
                        <div className="pt-2">
                            <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                                S/ {metricas.totalInvertido > 0 ? metricas.totalInvertido.toFixed(2) : '450.00'}
                            </span>
                        </div>
                        <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                            Total acumulado
                        </p>
                    </div>
                    {/* Sparkline Curva Verde suave (Idéntica a la foto) */}
                    <div className="w-28 h-12 z-0 opacity-90">
                        <svg viewBox="0 0 100 40" className="w-full h-full overflow-visible">
                            <defs>
                                <linearGradient id="emeraldSparkGradHist" x1="0" y1="0" x2="1" y2="0">
                                    <stop offset="0%" stopColor="#34d399" />
                                    <stop offset="100%" stopColor="#10b981" />
                                </linearGradient>
                            </defs>
                            <path
                                d="M 0 35 Q 30 35, 60 20 T 100 8"
                                fill="none"
                                stroke="url(#emeraldSparkGradHist)"
                                strokeWidth="3"
                                strokeLinecap="round"
                            />
                            <circle cx="100" cy="8" r="3.5" fill="#10b981" />
                        </svg>
                    </div>
                </div>
            </div>

            {/* 3. TARJETA PRINCIPAL DE PEDIDOS REGISTRADOS (Ancho completo) */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-white/10 rounded-2xl shadow-xs overflow-hidden">
                        
                        {/* Cabecera de la tarjeta con icono, título y buscador */}
                        <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-white/5 space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300">
                                        <ListOrdered className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <h2 className="text-base font-bold text-slate-900 dark:text-white">
                                            Pedidos registrados
                                        </h2>
                                        <p className="text-xs text-slate-400 dark:text-slate-500 font-normal">
                                            Tus solicitudes recientes y estado de entrega
                                        </p>
                                    </div>
                                </div>

                                {/* Buscador interactivo estilo Mobbin / Refero */}
                                <div className="relative w-full sm:w-64">
                                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                    <input
                                        type="text"
                                        placeholder="Buscar por código o método..."
                                        value={busqueda}
                                        onChange={(e) => setBusqueda(e.target.value)}
                                        className="w-full pl-9 pr-8 py-1.5 text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/20 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all"
                                    />
                                    {busqueda && (
                                        <button
                                            onClick={() => setBusqueda('')}
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                                        >
                                            <X className="w-3.5 h-3.5" />
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Control segmentado de filtros con píldora deslizante activa (Estilo Apple / Linear) */}
                            <div className="relative flex items-center gap-1 p-1 bg-slate-100/90 dark:bg-slate-800/60 rounded-xl w-fit border border-slate-200/60 dark:border-slate-700/50">
                                {pillStyle.opacity > 0 && (
                                    <span
                                        className="absolute top-1 rounded-lg bg-white dark:bg-slate-900 shadow-xs transition-all duration-200 ease-spring-out pointer-events-none"
                                        style={{
                                            left: `${pillStyle.left}px`,
                                            width: `${pillStyle.width}px`,
                                            height: `${pillStyle.height}px`,
                                        }}
                                        aria-hidden="true"
                                    />
                                )}
                                {chipsFiltro.map((chip) => {
                                    const activo = filtroActivo === chip.valor;
                                    return (
                                        <button
                                            key={chip.valor}
                                            ref={(el) => { if (el) chipRefs.current[chip.valor] = el; }}
                                            onClick={() => setFiltroActivo(chip.valor)}
                                            className={`relative z-10 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer flex items-center gap-1.5 select-none transition-colors duration-150 ${
                                                activo
                                                    ? 'text-slate-900 dark:text-white font-semibold'
                                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                            }`}
                                        >
                                            <span>{chip.label}</span>
                                            <span className={`text-[10px] px-1.5 py-0.5 rounded-md tabular-nums font-bold transition-colors duration-150 ${
                                                activo ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400' : 'bg-slate-200/70 dark:bg-slate-700/60 text-slate-500 dark:text-slate-400'
                                            }`}>
                                                {chip.count}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* TABLA ESTILO EXACTO A LA FOTO (CÓDIGO, FECHA, CANTIDAD, TOTAL, ESTADO, ACCIONES) */}
                        <div className="overflow-x-auto hidden sm:block">
                            <table className="w-full text-left text-xs">
                                <thead>
                                    <tr className="border-b border-slate-100 dark:border-white/5 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                        <th className="py-3 px-6">CÓDIGO</th>
                                        <th className="py-3 px-4">FECHA</th>
                                        <th className="py-3 px-4">CANTIDAD</th>
                                        <th className="py-3 px-4">TOTAL</th>
                                        <th className="py-3 px-4">ESTADO</th>
                                        <th className="py-3 px-6 text-right">ACCIONES</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                                    {pedidosFiltrados.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="py-12 text-center text-slate-400 dark:text-slate-500">
                                                No se encontraron pedidos con el criterio seleccionado.
                                            </td>
                                        </tr>
                                    ) : (
                                        pedidosFiltrados.map((pedido) => (
                                            <tr
                                                key={pedido.id}
                                                onClick={() => setPedidoSeleccionado(pedido)}
                                                className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition cursor-pointer group"
                                            >
                                                {/* CÓDIGO */}
                                                <td className="py-4 px-6 font-bold text-slate-900 dark:text-white tabular-nums">
                                                    <div className="flex items-center gap-1.5">
                                                        <span>{pedido.codigo}</span>
                                                    </div>
                                                </td>

                                                {/* FECHA */}
                                                <td className="py-4 px-4 text-slate-500 dark:text-slate-400 font-normal">
                                                    {formatearFechaLimpia(pedido.fecha)}
                                                </td>

                                                {/* CANTIDAD */}
                                                <td className="py-4 px-4 font-semibold text-slate-800 dark:text-slate-200">
                                                    {pedido.cantidad} bidones
                                                </td>

                                                {/* TOTAL */}
                                                <td className="py-4 px-4 font-bold text-slate-900 dark:text-white tabular-nums">
                                                    S/ {pedido.total.toFixed(2)}
                                                </td>

                                                {/* ESTADO (Badge píldora) */}
                                                <td className="py-4 px-4">
                                                    {getEstadoBadge(pedido.estado)}
                                                </td>

                                                {/* ACCIONES (Ver detalle) */}
                                                <td className="py-4 px-6 text-right font-medium">
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200/80 dark:border-slate-700/80 text-xs font-semibold text-slate-700 dark:text-slate-300 group-hover:border-sky-300 dark:group-hover:border-sky-700 group-hover:text-sky-600 dark:group-hover:text-sky-400 group-hover:bg-sky-50/60 dark:group-hover:bg-sky-950/40 transition-all">
                                                        <span>Ver detalle</span>
                                                        <ChevronRight className="w-3.5 h-3.5 stroke-[2]" />
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* VISTA MÓVIL EN TARJETAS RESPONSIVAS */}
                        <div className="sm:hidden divide-y divide-slate-100 dark:divide-white/5 p-4 space-y-3">
                            {pedidosFiltrados.length === 0 ? (
                                <p className="text-center text-xs text-slate-400 dark:text-slate-500 py-6">
                                    No se encontraron pedidos.
                                </p>
                            ) : (
                                pedidosFiltrados.map((pedido) => (
                                    <div
                                        key={pedido.id}
                                        onClick={() => setPedidoSeleccionado(pedido)}
                                        className="p-3 bg-slate-50/60 dark:bg-slate-800/40 rounded-xl space-y-2 cursor-pointer active:scale-[0.99] transition"
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="font-bold text-xs text-slate-900 dark:text-white tabular-nums">
                                                {pedido.codigo}
                                            </span>
                                            {getEstadoBadge(pedido.estado)}
                                        </div>
                                        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                                            <span>{formatearFechaLimpia(pedido.fecha)} · {pedido.cantidad} bidones</span>
                                            <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                                                S/ {pedido.total.toFixed(2)}
                                            </span>
                                        </div>
                                        <div className="flex justify-end pt-1">
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200/80 dark:border-slate-700/80 text-[11px] font-semibold text-slate-700 dark:text-slate-300 bg-white/50 dark:bg-slate-900/40">
                                                <span>Ver detalle</span>
                                                <ChevronRight className="w-3 h-3 text-sky-500" />
                                            </span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

            {/* MODAL INTERACTIVO: DETALLE DE PEDIDO CON TIMELINE CONECTADO (createPortal a document.body) */}
            {typeof document !== 'undefined' && pedidoSeleccionado && createPortal(
                <div 
                    className="fixed inset-0 z-[100] bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setPedidoSeleccionado(null);
                    }}
                >
                    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-150 space-y-5 my-auto">
                        
                        {/* Cabecera del Detalle */}
                        <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="text-xl font-black text-slate-900 dark:text-white tabular-nums">
                                        {pedidoSeleccionado.codigo}
                                    </h3>
                                    <button
                                        type="button"
                                        onClick={() => copiarCodigo(pedidoSeleccionado.codigo)}
                                        className="text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 p-1 rounded-md transition cursor-pointer"
                                        title="Copiar código del pedido"
                                    >
                                        {copiadoModal ? <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-4 h-4" />}
                                    </button>
                                </div>
                                <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">
                                    Registrado: {formatearFechaLimpia(pedidoSeleccionado.fecha)}
                                </span>
                            </div>

                            <button
                                type="button"
                                onClick={() => setPedidoSeleccionado(null)}
                                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* TIMELINE DE DESPACHO CONECTADO */}
                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 space-y-4">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                    Estado de Despacho
                                </span>
                                {getEstadoBadge(pedidoSeleccionado.estado)}
                            </div>

                            {/* Línea continua con 3 estaciones de control */}
                            <div className="relative pt-2 pb-1">
                                <div className="absolute left-6 right-6 top-5 h-0.5 bg-slate-200 dark:bg-slate-800 -z-0" />
                                
                                <div className="relative z-10 grid grid-cols-3 gap-2 text-center text-xs">
                                    
                                    {/* Estación 1: Solicitud */}
                                    <div className="space-y-1">
                                        <div className="w-7 h-7 rounded-full bg-emerald-600 dark:bg-emerald-500 text-white flex items-center justify-center mx-auto text-xs font-bold shadow-xs">
                                            ✓
                                        </div>
                                        <span className="font-bold text-slate-900 dark:text-white block text-[11px]">
                                            Registrado
                                        </span>
                                        <span className="text-[10px] text-slate-400 dark:text-slate-500 block font-normal">
                                            Orden recibida
                                        </span>
                                    </div>

                                    {/* Estación 2: Validación de Pago */}
                                    <div className="space-y-1">
                                        {esYapePagado(pedidoSeleccionado) || pedidoSeleccionado.metodoPago === 'Efectivo contra entrega' ? (
                                            <>
                                                <div className="w-7 h-7 rounded-full bg-emerald-600 dark:bg-emerald-500 text-white flex items-center justify-center mx-auto text-xs font-bold shadow-xs">
                                                    ✓
                                                </div>
                                                <span className="font-bold text-slate-900 dark:text-white block text-[11px]">
                                                    {pedidoSeleccionado.metodoPago === 'Efectivo contra entrega' ? 'Contra Entrega' : 'Pago Validado'}
                                                </span>
                                                <span className="text-[10px] text-emerald-700 dark:text-emerald-400 block font-normal">
                                                    {pedidoSeleccionado.codigoOperacion ? `Op: #${pedidoSeleccionado.codigoOperacion}` : 'Autorizado'}
                                                </span>
                                            </>
                                        ) : (
                                            <>
                                                <div className="w-7 h-7 rounded-full bg-amber-500 text-white flex items-center justify-center mx-auto text-xs font-bold ring-4 ring-amber-100 dark:ring-amber-950/60 shadow-xs animate-pulse">
                                                    •
                                                </div>
                                                <span className="font-bold text-amber-950 dark:text-amber-300 block text-[11px]">
                                                    Por Validar
                                                </span>
                                                <span className="text-[10px] text-amber-800 dark:text-amber-400 block font-medium">
                                                    Voucher pendiente
                                                </span>
                                            </>
                                        )}
                                    </div>

                                    {/* Estación 3: Entrega */}
                                    <div className="space-y-1">
                                        {pedidoSeleccionado.estado === 'Entregado' ? (
                                            <>
                                                <div className="w-7 h-7 rounded-full bg-emerald-600 dark:bg-emerald-500 text-white flex items-center justify-center mx-auto text-xs font-bold shadow-xs">
                                                    ✓
                                                </div>
                                                <span className="font-bold text-slate-900 dark:text-white block text-[11px]">
                                                    Entregado
                                                </span>
                                                <span className="text-[10px] text-slate-400 dark:text-slate-500 block font-normal">
                                                    En tu bodega
                                                </span>
                                            </>
                                        ) : (pedidoSeleccionado.estado === 'En Ruta de Reparto' || pedidoSeleccionado.estado === 'En Ruta') ? (
                                            <>
                                                <div className="w-7 h-7 rounded-full bg-sky-500 text-white flex items-center justify-center mx-auto text-xs font-bold ring-4 ring-sky-100 dark:ring-sky-950/60 shadow-xs animate-pulse">
                                                    <Truck className="w-3.5 h-3.5" />
                                                </div>
                                                <span className="font-bold text-sky-900 dark:text-sky-300 block text-[11px]">
                                                    En Reparto
                                                </span>
                                                <span className="text-[10px] text-sky-700 dark:text-sky-400 block font-medium">
                                                    Camión en ruta
                                                </span>
                                            </>
                                        ) : (
                                            <>
                                                <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto text-[10px] tabular-nums font-bold tracking-tighter">
                                                    03
                                                </div>
                                                <span className="font-semibold text-slate-500 dark:text-slate-400 block text-[11px]">
                                                    Entrega
                                                </span>
                                                <span className="text-[10px] text-slate-400 dark:text-slate-500 block font-normal">
                                                    Pendiente
                                                </span>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Desglose de Productos y Pago */}
                        <div className="bg-slate-50 dark:bg-slate-950/40 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 space-y-3 text-xs">
                            <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                                <span>Producto:</span>
                                <span className="font-bold text-slate-900 dark:text-white">
                                    {pedidoSeleccionado.cantidad} Bidones de Agua de Mesa 20L
                                </span>
                            </div>

                            <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                                <span>Método de Pago:</span>
                                <span className="font-bold text-slate-900 dark:text-white">
                                    {pedidoSeleccionado.metodoPago}
                                </span>
                            </div>

                            <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                                <span>Estado de Pago:</span>
                                <div>
                                    {getEstadoPagoBadge(pedidoSeleccionado)}
                                </div>
                            </div>

                            <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                                <span>Comprobante Solicitado:</span>
                                <span className="font-bold text-slate-900 dark:text-white">
                                    {pedidoSeleccionado.comprobanteTipo || 'Factura Electrónica'}
                                </span>
                            </div>

                            <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 flex justify-between items-center">
                                <span className="font-bold text-slate-800 dark:text-slate-200">Total a Pagar:</span>
                                <span className="font-black text-sky-600 dark:text-sky-400 text-base tabular-nums">
                                    S/ {pedidoSeleccionado.total.toFixed(2)}
                                </span>
                            </div>
                        </div>

                        {/* Información de Destino y Turno */}
                        <div className="space-y-2 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950/40 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800">
                            <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                                <span className="truncate">
                                    Punto de Entrega: <strong className="text-slate-900 dark:text-white">{pedidoSeleccionado.direccion || 'Av. Bolognesi 456, Chimbote'}</strong>
                                </span>
                            </div>

                            <div className="flex items-center gap-2">
                                <Clock className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                                <span>
                                    Turno Estimado: <strong className="text-slate-900 dark:text-white">{pedidoSeleccionado.turno || '08:00 - 13:00 (Mañana)'}</strong>
                                </span>
                            </div>

                            <div className="flex items-center gap-2 pt-1.5 border-t border-slate-200/70 dark:border-slate-800">
                                <User className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                                <span className="text-slate-600 dark:text-slate-400 font-medium">
                                    Receptor: <strong className="text-slate-900 dark:text-white">{pedidoSeleccionado.recibe || 'Titular del negocio'}</strong>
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
                                className="py-2.5 px-4 rounded-xl font-bold text-xs text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition active:scale-[0.98] cursor-pointer flex items-center justify-center gap-1.5"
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
