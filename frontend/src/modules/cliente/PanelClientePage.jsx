import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
    Plus,
    Clock,
    X,
    MessageCircle,
    MapPin,
    RotateCcw,
    ChevronRight,
    ShieldCheck,
    Calendar,
    ArrowUpRight,
    ArrowRight,
    Droplets,
    Sparkles,
    PackageCheck,
    Building2,
    ShoppingCart,
    Package,
    Truck,
    ListOrdered,
    BarChart3
} from 'lucide-react';
import { obtenerPedidos } from '../../utils/mockPedidos';
import {
    sanitizarUsuario,
    clasificarEstadoPago,
    clasificarEstadoEntrega,
    TARIFAS_STARLIFE
} from '../../utils/clienteUtils';

const PRECIO_RECARGA_20L = TARIFAS_STARLIFE.RECARGA_20L;
const PRECIO_ENVASE_NUEVO = TARIFAS_STARLIFE.ENVASE_NUEVO_20L;

export default function PanelCliente() {
    const [pedidos, setPedidos] = useState([]);
    const [pedidoSeleccionado, setPedidoSeleccionado] = useState(null);
    const [drawerMounted, setDrawerMounted] = useState(false);
    const [usuario, setUsuario] = useState(() => {
        try {
            const stored = localStorage.getItem('starlife_usuario');
            return stored ? JSON.parse(stored) : null;
        } catch (e) {
            console.error(e);
            return null;
        }
    });

    useEffect(() => {
        const storedUser = localStorage.getItem('starlife_usuario');
        if (storedUser) {
            try {
                setUsuario((prev) => ({ ...prev, ...JSON.parse(storedUser) }));
            } catch (e) {
                console.error(e);
            }
        }
        const cargarPedidos = () => setPedidos(obtenerPedidos());
        cargarPedidos();

        window.addEventListener('starlife_pedidos_updated', cargarPedidos);
        window.addEventListener('storage', cargarPedidos);
        return () => {
            window.removeEventListener('starlife_pedidos_updated', cargarPedidos);
            window.removeEventListener('storage', cargarPedidos);
        };
    }, []);

    // Cierre accesible con tecla Escape (WCAG 2.1.1)
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && pedidoSeleccionado) {
                cerrarDrawer();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [pedidoSeleccionado]);

    // Bloqueo de scroll con compensación de barra para evitar saltos de layout
    useEffect(() => {
        if (pedidoSeleccionado) {
            const scrollBarWidth = window.innerWidth - document.documentElement.clientWidth;
            document.body.style.overflow = 'hidden';
            if (scrollBarWidth > 0) {
                document.body.style.paddingRight = `${scrollBarWidth}px`;
            }
            const raf = requestAnimationFrame(() => setDrawerMounted(true));
            return () => cancelAnimationFrame(raf);
        } else {
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
            setDrawerMounted(false);
        }
        return () => {
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
        };
    }, [pedidoSeleccionado]);

    const cerrarDrawer = () => {
        setDrawerMounted(false);
        setTimeout(() => setPedidoSeleccionado(null), 180);
    };

    const usuarioSanitizado = sanitizarUsuario(usuario);
    const ultimosTresPedidos = useMemo(() => pedidos.slice(0, 3), [pedidos]);

    // Inventario físico en comodato
    const envasesEnCustodia = usuarioSanitizado.envasesEnCustodia || 18;
    const vaciosDisponibles = usuarioSanitizado.vaciosDisponibles !== undefined ? usuarioSanitizado.vaciosDisponibles : 5;
    const llenosDisponibles = usuarioSanitizado.llenosDisponibles !== undefined ? usuarioSanitizado.llenosDisponibles : Math.max(0, envasesEnCustodia - vaciosDisponibles);
    const valorComodato = envasesEnCustodia * PRECIO_ENVASE_NUEVO;

    const porcentajeLlenos = Math.round((llenosDisponibles / (envasesEnCustodia || 1)) * 100);
    const porcentajeVacios = 100 - porcentajeLlenos;

    // Cálculo dinámico del turno operativo de planta en tiempo real
    const turnoActualInfo = useMemo(() => {
        const ahora = new Date();
        const hora = ahora.getHours();
        const minutos = ahora.getMinutes();
        const tiempoDecimal = hora + minutos / 60;

        if (tiempoDecimal >= 8 && tiempoDecimal < 13) {
            return {
                activo: true,
                etiqueta: '08:00 - 13:00 Turno Mañana',
                cierre: 'Cierre de pedidos: 07:30 AM',
                color: 'text-emerald-700 bg-emerald-50 border-emerald-200/70',
                dot: 'bg-emerald-500 animate-pulse'
            };
        } else if (tiempoDecimal >= 14 && tiempoDecimal < 18) {
            return {
                activo: true,
                etiqueta: '14:00 - 18:00 Turno Tarde',
                cierre: 'Cierre de pedidos: 01:30 PM',
                color: 'text-emerald-700 bg-emerald-50 border-emerald-200/70',
                dot: 'bg-emerald-500 animate-pulse'
            };
        } else {
            return {
                activo: false,
                etiqueta: '08:00 - 13:00 Turno Mañana',
                cierre: 'Recepción abierta para pedidos de mañana',
                color: 'text-sky-800 bg-sky-50 border-sky-200/70',
                dot: 'bg-sky-500'
            };
        }
    }, []);

    return (
        <div className="w-full max-w-7xl mx-auto flex flex-col gap-6 pb-12">
            {/* 1. CABECERA OPERATIVA B2B (Superficie Arquitectónica Integrada - Estilo Linear/Stripe) */}
            <div className="relative overflow-hidden rounded-2xl p-6 sm:p-7 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl text-slate-900 dark:text-white border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-5 transition-colors duration-200">
                <div className="flex items-center gap-4 relative z-10">
                    <div className="w-12 h-12 rounded-xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200/60 dark:border-sky-800/60 flex items-center justify-center shrink-0 text-sky-600 dark:text-sky-400 shadow-2xs">
                        <Building2 className="w-6 h-6 stroke-[1.75]" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <span className="text-[11px] font-bold tracking-wider uppercase text-sky-600 dark:text-sky-400">
                                Portal B2B StarLife
                            </span>
                            <span className="text-slate-300 dark:text-slate-600 text-xs">·</span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                Planta Central Chimbote
                            </span>
                        </div>
                        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white font-heading">
                            {usuarioSanitizado.razonSocial || 'Bodega San Martín'}
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                            RUC {usuarioSanitizado.ruc || '20601234567'} · Tarifa B2B: <span className="font-semibold text-slate-700 dark:text-slate-200">S/ 8.00</span> / recarga 20L
                        </p>
                    </div>
                </div>

                <div className="relative z-10 flex items-center gap-3 self-start sm:self-auto">
                    <Link
                        to="/cliente/nuevo-pedido"
                        className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-white bg-sky-500 hover:bg-sky-600 active:scale-[0.98] shadow-sm transition-all duration-150 cursor-pointer ring-1 ring-sky-400/40"
                    >
                        <ShoppingCart className="w-4 h-4 stroke-[1.75]" />
                        <span>Nuevo Pedido</span>
                    </Link>
                </div>
            </div>

            {/* 2. FILA DE 3 TARJETAS DE MÉTRICAS OPERATIVAS REALES (Estilo Refero / Mobbin: Sin píldoras saturadas) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* Tarjeta 1: Bidones con agua */}
                <div className="glass-card rounded-2xl p-5 flex flex-col justify-between hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-200">
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-sky-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                                <Droplets className="w-5 h-5" />
                            </div>
                            <div>
                                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
                                    Bidones con agua
                                </span>
                                <div className="flex items-baseline gap-1.5 mt-0.5">
                                    <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight font-mono">
                                        {llenosDisponibles}
                                    </span>
                                    <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 font-mono">
                                        / {envasesEnCustodia}
                                    </span>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs font-bold text-sky-600 dark:text-sky-400 font-mono">
                            <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                            <span>{porcentajeLlenos}%</span>
                        </div>
                    </div>

                    {/* Barra de progreso de nivel de agua */}
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                        <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden mb-2">
                            <div
                                className="bg-sky-500 h-full rounded-full transition-all duration-500"
                                style={{ width: `${porcentajeLlenos}%` }}
                            />
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                            <span>Stock activo en bodega</span>
                            <span className="font-medium text-slate-700 dark:text-slate-300">~3-4 días de autonomía</span>
                        </div>
                    </div>
                </div>

                {/* Tarjeta 2: Envases vacíos */}
                <div className="glass-card rounded-2xl p-5 flex flex-col justify-between hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-200">
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                                <Package className="w-5 h-5" />
                            </div>
                            <div>
                                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
                                    Envases vacíos
                                </span>
                                <div className="flex items-baseline gap-1.5 mt-0.5">
                                    <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight font-mono">
                                        {vaciosDisponibles}
                                    </span>
                                    <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                                        listos para retorno
                                    </span>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400 font-mono">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                            <span>{porcentajeVacios}%</span>
                        </div>
                    </div>

                    {/* Indicador operativo de canje 1x1 */}
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                        <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden mb-2">
                            <div
                                className="bg-amber-500 h-full rounded-full transition-all duration-500"
                                style={{ width: `${porcentajeVacios}%` }}
                            />
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                            <span>Canje 1×1 de envases</span>
                            <span className="font-medium text-amber-600 dark:text-amber-400">Entrega en próx. viaje</span>
                        </div>
                    </div>
                </div>

                {/* Tarjeta 3: Respaldo de comodato */}
                <div className="glass-card rounded-2xl p-5 flex flex-col justify-between hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-200">
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                                <ShieldCheck className="w-5 h-5" />
                            </div>
                            <div>
                                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
                                    Respaldo de comodato
                                </span>
                                <div className="flex items-baseline gap-1.5 mt-0.5">
                                    <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight font-mono">
                                        S/ {valorComodato.toFixed(2)}
                                    </span>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            <span>Activo</span>
                        </div>
                    </div>

                    {/* Información legal y contractual */}
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                        <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden mb-2">
                            <div className="bg-emerald-500 h-full rounded-full w-full" />
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                            <span>{envasesEnCustodia} envases garantizados</span>
                            <span className="font-medium text-emerald-600 dark:text-emerald-400">Sin costo de alquiler</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* 3. SECCIÓN MEDIA: INVENTARIO DE ENVASES (8 cols) + PRÓXIMO DESPACHO & CTA (4 cols) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* 3.A INVENTARIO DE ENVASES (8 Cols) */}
                <section
                    aria-labelledby="heading-inventario"
                    className="lg:col-span-8 glass-card rounded-2xl border border-white/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-[0_4px_24px_rgba(2,132,199,0.06)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.3)] flex flex-col justify-between"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800/80">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-sky-100 dark:bg-sky-950/70 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                                <Package className="w-4 h-4" />
                            </div>
                            <div>
                                <h2 id="heading-inventario" className="text-sm font-bold text-slate-900 dark:text-white">
                                    Inventario de envases
                                </h2>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Estado actual en tu bodega
                                </p>
                            </div>
                        </div>

                        <Link
                            to="/cliente/historial"
                            className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 inline-flex items-center gap-1 transition-colors"
                        >
                            <span>Ver detalle completo</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>

                    {/* Cuerpo: Anillo Donut Animado + Malla Limpia de Bidones */}
                    <div className="py-5 flex flex-col md:flex-row md:items-center justify-between gap-6">
                        {/* Anillo Concéntrico de Precisión (Estilo Linear / Apple / Refero) */}
                        <div className="flex items-center gap-5 shrink-0">
                            <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                                <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 100 100">
                                    <defs>
                                        <linearGradient id="gaugeWaterGrad" x1="0" y1="0" x2="1" y2="1">
                                            <stop offset="0%" stopColor="#0284c7" />
                                            <stop offset="100%" stopColor="#38bdf8" />
                                        </linearGradient>
                                        <filter id="gaugeGlowDot" x="-50%" y="-50%" width="200%" height="200%">
                                            <feDropShadow dx="0" dy="0" stdDeviation="1.5" floodColor="#38bdf8" floodOpacity="0.8" />
                                        </filter>
                                    </defs>
                                    {/* Carril base con bisel sutil */}
                                    <circle
                                        cx="50"
                                        cy="50"
                                        r="38"
                                        className="stroke-slate-100 dark:stroke-slate-800"
                                        strokeWidth="7"
                                        fill="transparent"
                                    />
                                    {/* Arco activo con gradiente de agua y punta redondeada */}
                                    <circle
                                        cx="50"
                                        cy="50"
                                        r="38"
                                        stroke="url(#gaugeWaterGrad)"
                                        strokeWidth="7"
                                        strokeDasharray={2 * Math.PI * 38}
                                        strokeDashoffset={(2 * Math.PI * 38) * (1 - (porcentajeLlenos / 100))}
                                        strokeLinecap="round"
                                        fill="transparent"
                                        className="transition-all duration-1000 ease-out"
                                    />
                                    {/* Punto terminal de luz en la punta del arco */}
                                    {porcentajeLlenos > 5 && (
                                        <circle
                                            cx={50 + 38 * Math.cos(((porcentajeLlenos / 100) * 360 - 90) * (Math.PI / 180))}
                                            cy={50 + 38 * Math.sin(((porcentajeLlenos / 100) * 360 - 90) * (Math.PI / 180))}
                                            r="3.5"
                                            className="fill-white dark:fill-cyan-100"
                                            filter="url(#gaugeGlowDot)"
                                        />
                                    )}
                                </svg>
                                <div className="absolute inset-0 flex flex-col items-center justify-center text-center select-none pointer-events-none">
                                    <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight font-mono leading-none">
                                        {porcentajeLlenos}%
                                    </span>
                                    <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1">
                                        Ocupación
                                    </span>
                                </div>
                            </div>

                            {/* Leyenda limpia sin cilindros de colores */}
                            <div className="space-y-3">
                                <div className="flex items-center gap-2.5">
                                    <span className="w-2.5 h-2.5 rounded-full bg-sky-500 shadow-xs ring-4 ring-sky-100 dark:ring-sky-950/60 shrink-0" />
                                    <div>
                                        <p className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                                            Con agua
                                        </p>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                                            {llenosDisponibles} bidones listos
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2.5">
                                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-xs ring-4 ring-amber-100 dark:ring-amber-950/60 shrink-0" />
                                    <div>
                                        <p className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                                            Vacíos
                                        </p>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                                            {vaciosDisponibles} para canje
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* RACK TÉCNICO DE 18 BIDONES (Refero / Mobbin: Slots limpios con micro-tooltips) */}
                        <div className="flex-1 flex flex-col justify-center">
                            <div className="grid grid-cols-6 sm:grid-cols-9 gap-1.5 p-3 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/60 shadow-inner">
                                {Array.from({ length: envasesEnCustodia }).map((_, idx) => {
                                    const isLleno = idx < llenosDisponibles;
                                    return (
                                        <div
                                            key={idx}
                                            className={`group/slot relative h-12 rounded-xl flex flex-col items-center justify-between p-1 select-none transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm cursor-default ${
                                                isLleno
                                                    ? 'bg-gradient-to-b from-sky-50 to-sky-100/80 dark:from-sky-950/40 dark:to-sky-900/40 border border-sky-200 dark:border-sky-800/60'
                                                    : 'border border-dashed border-amber-300 dark:border-amber-700/60 bg-amber-50/30 dark:bg-amber-950/20'
                                            }`}
                                        >
                                            {/* Micro-tooltip flotante interactivo */}
                                            <div className="absolute -top-7 left-1/2 -translate-x-1/2 opacity-0 group-hover/slot:opacity-100 transition-opacity pointer-events-none bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[10px] font-bold px-2 py-0.5 rounded-md shadow-lg whitespace-nowrap z-20">
                                                {isLleno ? `Bidón #${idx + 1} · Lleno (20L)` : `Envase #${idx + 1} · Vacío para canje`}
                                            </div>

                                            {/* Icono de estado físico */}
                                            <div className="mt-0.5">
                                                {isLleno ? (
                                                    <Droplets className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                                                ) : (
                                                    <RotateCcw className="w-3.5 h-3.5 text-amber-500/80 dark:text-amber-400/80" />
                                                )}
                                            </div>

                                            {/* Identificador del slot */}
                                            <span className={`text-[9px] font-mono font-bold leading-none ${
                                                isLleno ? 'text-sky-700 dark:text-sky-300' : 'text-amber-600 dark:text-amber-400'
                                            }`}>
                                                {isLleno ? `#${idx + 1}` : 'CANJE'}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                            <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center mt-2.5 font-medium">
                                Custodia total activa: <strong className="text-slate-700 dark:text-slate-300 font-mono">{envasesEnCustodia} bidones</strong> · Canje 1×1 garantizado sin costo de envase
                            </p>
                        </div>
                    </div>
                </section>

                {/* 3.B PRÓXIMO DESPACHO & CTA (4 Cols) */}
                <div className="lg:col-span-4 flex flex-col gap-4">
                    {/* Tarjeta de Próximo Despacho */}
                    <div className="glass-card rounded-2xl border border-white/80 dark:border-slate-800/80 p-5 shadow-[0_4px_20px_rgba(2,132,199,0.06)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)]">
                        <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-xs">
                            <Truck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                            <span>Próximo despacho</span>
                        </div>

                        {/* Turno Box */}
                        <div className="mt-3.5 p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <Calendar className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                                <div>
                                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                                        {turnoActualInfo.etiqueta}
                                    </p>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                        {turnoActualInfo.cierre}
                                    </p>
                                </div>
                            </div>
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                        </div>

                        {/* Canal de Despacho Rápido WhatsApp */}
                        <div className="mt-3 p-3 rounded-xl bg-slate-50/50 dark:bg-slate-800/30 border border-slate-200/50 dark:border-slate-700/50 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <MessageCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                <div>
                                    <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                                        Atención Directa Planta
                                    </p>
                                    <p className="text-[10px] text-slate-400">
                                        Lun a Sáb: 7:00 AM - 6:00 PM
                                    </p>
                                </div>
                            </div>
                            <a
                                href="https://wa.me/51942909367?text=Hola%20StarLife,%20solicito%20información%20sobre%20mi%20despacho%20de%20agua."
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 transition-colors"
                            >
                                Escribir
                            </a>
                        </div>

                        {/* Botón CTA Nuevo Pedido */}
                        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                            <Link
                                to="/cliente/nuevo-pedido"
                                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs text-white bg-sky-500 hover:bg-sky-600 active:scale-[0.98] shadow-xs transition-all duration-150 cursor-pointer ring-1 ring-sky-400/40"
                            >
                                <ShoppingCart className="w-4 h-4 stroke-[1.75]" />
                                <span>Solicitar Pedido Ahora</span>
                            </Link>
                        </div>
                    </div>

                    {/* Tarjeta Técnica de Pureza y Calidad B2B (Superficie Integrada) */}
                    <div className="relative overflow-hidden rounded-2xl p-4 bg-sky-50/70 dark:bg-slate-900/90 text-slate-900 dark:text-white border border-sky-100 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-3 transition-colors duration-200">
                        <div className="flex items-center gap-3 relative z-10">
                            <div className="w-9 h-9 rounded-xl bg-white dark:bg-slate-800 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 border border-sky-200/60 dark:border-slate-700 shadow-2xs">
                                <Droplets className="w-4 h-4 text-sky-500 stroke-[1.75]" />
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="text-xs font-bold text-slate-900 dark:text-white tracking-tight">
                                        Agua Purificada StarLife
                                    </h3>
                                    <span className="text-[10px] font-mono text-sky-700 dark:text-sky-300 bg-sky-100/70 dark:bg-sky-950/70 border border-sky-200 dark:border-sky-800 px-1.5 py-0.5 rounded font-semibold tracking-wider uppercase">
                                        pH 7.4
                                    </span>
                                </div>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                    Microfiltración 0.2µ + Ozono activo
                                </p>
                            </div>
                        </div>

                        <Link
                            to="/cliente/nuevo-pedido"
                            className="relative z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-sky-50 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700 text-sky-600 dark:text-sky-400 text-xs font-semibold active:scale-[0.98] transition-all shrink-0 cursor-pointer shadow-2xs"
                        >
                            <span>Solicitar</span>
                            <ArrowRight className="w-3 h-3 stroke-[1.75]" />
                        </Link>
                    </div>
                </div>
            </div>

            {/* FILA INFERIOR: PEDIDOS RECIENTES (8 COLS) + RESUMEN OPERATIVO (4 COLS) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* 1. PEDIDOS RECIENTES (8 cols) */}
                <section
                    aria-labelledby="heading-pedidos-recientes"
                    className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden flex flex-col justify-between"
                >
                    <div>
                        <div className="px-5 py-4 border-b border-slate-100 dark:border-white/5 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400">
                                    <ListOrdered className="w-4 h-4" />
                                </div>
                                <div>
                                    <h2 id="heading-pedidos-recientes" className="text-sm font-bold text-slate-900 dark:text-white">
                                        Pedidos recientes
                                    </h2>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Tus últimas solicitudes y estado actual
                                    </p>
                                </div>
                            </div>

                            <Link
                                to="/cliente/historial"
                                className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 inline-flex items-center gap-1 transition-colors hover:underline"
                            >
                                <span>Ver todos los pedidos</span>
                                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </Link>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                    <tr className="border-b border-slate-100 dark:border-white/5 text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                        <th scope="col" className="py-3.5 pl-5 pr-3">Código</th>
                                        <th scope="col" className="px-3 py-3.5">Fecha</th>
                                        <th scope="col" className="px-3 py-3.5">Cantidad</th>
                                        <th scope="col" className="px-3 py-3.5">Total</th>
                                        <th scope="col" className="px-3 py-3.5">Estado</th>
                                        <th scope="col" className="py-3.5 pl-3 pr-5 text-right">Acciones</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                                    {ultimosTresPedidos.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="px-5 py-8 text-center text-slate-500 dark:text-slate-400">
                                                No hay pedidos registrados en este momento.
                                            </td>
                                        </tr>
                                    ) : (
                                        ultimosTresPedidos.map((pedido) => {
                                            const entregaInfo = clasificarEstadoEntrega(pedido.estado);
                                            const pagoInfo = clasificarEstadoPago(pedido);

                                            let dotClasses = 'bg-slate-400';
                                            let textColor = 'text-slate-600 dark:text-slate-400';
                                            let badgeText = entregaInfo.etiqueta;

                                            if (entregaInfo.etiqueta === 'Entregado') {
                                                dotClasses = 'bg-emerald-500';
                                                textColor = 'text-emerald-700 dark:text-emerald-400';
                                            } else if (entregaInfo.etiqueta === 'En Ruta') {
                                                dotClasses = 'bg-sky-500 animate-pulse';
                                                textColor = 'text-sky-700 dark:text-sky-400';
                                            } else if (pagoInfo.tipo === 'pendiente_voucher' || entregaInfo.etiqueta === 'Por Validar' || entregaInfo.etiqueta === 'Pendiente') {
                                                dotClasses = 'bg-amber-500';
                                                textColor = 'text-amber-700 dark:text-amber-400';
                                                badgeText = 'Por validar';
                                            }

                                            return (
                                                <tr
                                                    key={pedido.id}
                                                    className="group hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                                                >
                                                    <td className="py-3.5 pl-5 pr-3 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                                                        {pedido.codigo}
                                                    </td>
                                                    <td className="px-3 py-3.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                                        {pedido.fecha}
                                                    </td>
                                                    <td className="px-3 py-3.5 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                                        {pedido.cantidad} {pedido.cantidad === 1 ? 'bidón' : 'bidones'}
                                                    </td>
                                                    <td className="px-3 py-3.5 font-bold text-slate-900 dark:text-white whitespace-nowrap font-mono">
                                                        S/ {pedido.total.toFixed(2)}
                                                    </td>
                                                    <td className="px-3 py-3.5 whitespace-nowrap">
                                                        {/* Estado tipográfico limpio estilo Refero / Mobbin: sin píldora inflada */}
                                                        <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${textColor}`}>
                                                            <span className={`w-1.5 h-1.5 rounded-full ${dotClasses}`} aria-hidden="true" />
                                                            <span>{badgeText}</span>
                                                        </span>
                                                    </td>
                                                    <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                                                        <button
                                                            type="button"
                                                            onClick={() => setPedidoSeleccionado(pedido)}
                                                            className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 inline-flex items-center gap-1 hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-500 rounded"
                                                        >
                                                            <span>Ver detalle</span>
                                                            <ArrowRight className="w-3 h-3" />
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>

                {/* 2. RESUMEN OPERATIVO (4 cols) - Estilo Refero / Mobbin con barras esbeltas y guías analíticas */}
                <section
                    aria-labelledby="heading-resumen-operativo"
                    className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between"
                >
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <BarChart3 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                            <h2 id="heading-resumen-operativo" className="text-sm font-bold text-slate-900 dark:text-white">
                                Resumen operativo
                            </h2>
                        </div>
                        <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                            Semana actual
                        </span>
                    </div>

                    {/* GRÁFICO DE BARRAS DE PRECISIÓN */}
                    <div className="relative pt-4 pb-1">
                        {/* Líneas guía sutiles de fondo (Grid analítico) */}
                        <div className="absolute inset-x-0 top-4 bottom-7 flex flex-col justify-between pointer-events-none">
                            <div className="border-b border-dashed border-slate-100 dark:border-slate-800 w-full" />
                            <div className="border-b border-dashed border-slate-100 dark:border-slate-800 w-full" />
                            <div className="border-b border-slate-200/60 dark:border-slate-700/60 w-full" />
                        </div>

                        <div className="relative h-32 flex items-end justify-between gap-1 sm:gap-2 px-1 z-10">
                            {[
                                { dia: 'Lun', altura: '45%', valor: '12 bidones', activo: false },
                                { dia: 'Mar', altura: '60%', valor: '16 bidones', activo: false },
                                { dia: 'Mié', altura: '75%', valor: '20 bidones', activo: false },
                                { dia: 'Jue', altura: '52%', valor: '14 bidones', activo: false },
                                { dia: 'Vie', altura: '90%', valor: '24 bidones', activo: false },
                                { dia: 'Sáb', altura: '98%', valor: '26 bidones', activo: false },
                                { dia: 'Dom', altura: '68%', valor: '18 bidones', activo: true }
                            ].map((col, idx) => (
                                <div key={col.dia} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group/bar relative">
                                    {/* Tooltip flotante */}
                                    <div className="absolute -top-7 opacity-0 group-hover/bar:opacity-100 transition-opacity pointer-events-none bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[10px] font-bold px-2 py-0.5 rounded-md shadow-md whitespace-nowrap z-20">
                                        {col.valor}
                                    </div>

                                    {/* Pista y Barra estilizada */}
                                    <div className="w-5 sm:w-6 bg-slate-100/70 dark:bg-slate-800/40 rounded-t-md h-full flex items-end overflow-hidden p-0.5">
                                        <div
                                            className={`w-full rounded-t-[3px] transition-all duration-300 ${
                                                col.activo
                                                    ? 'bg-sky-500 dark:bg-sky-400 shadow-[0_0_12px_rgba(2,132,199,0.35)]'
                                                    : 'bg-sky-400/60 dark:bg-sky-500/40 hover:bg-sky-500 dark:hover:bg-sky-400'
                                            }`}
                                            style={{
                                                height: col.altura,
                                                animationDelay: `${idx * 60}ms`
                                            }}
                                        />
                                    </div>

                                    {/* Etiqueta del día */}
                                    <div className="flex items-center gap-1">
                                        {col.activo && <span className="w-1 h-1 rounded-full bg-sky-500" />}
                                        <span className={`text-[11px] font-mono ${col.activo ? 'text-sky-600 dark:text-sky-400 font-bold' : 'text-slate-400 dark:text-slate-500 font-medium'}`}>
                                            {col.dia}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>Rotación semanal estimada</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200 font-mono">130 bidones / sem</span>
                    </div>
                </section>
            </div>
            {/* Modal Lateral / Drawer Detalle de Pedido */}
                        {typeof document !== 'undefined' && pedidoSeleccionado && createPortal(
                <div
                    className="fixed inset-0 z-50 overflow-hidden"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="drawer-titulo"
                >
                    <div
                        className={`fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity duration-200 ease-out ${drawerMounted ? 'opacity-100' : 'opacity-0'
                            }`}
                        onClick={cerrarDrawer}
                        aria-hidden="true"
                    />

                    <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
                        <div
                            className={`w-screen max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col justify-between transition-transform duration-200 ease-drawer ${drawerMounted ? 'translate-x-0' : 'translate-x-full'
                                }`}
                        >
                            {/* Cabecera Drawer */}
                            <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 id="drawer-titulo" className="text-base font-semibold text-slate-900 dark:text-white">
                                            Pedido {pedidoSeleccionado.codigo}
                                        </h3>
                                        {(() => {
                                            const entrega = clasificarEstadoEntrega(pedidoSeleccionado.estado);
                                            return (
                                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700/80">
                                                    <span className={`w-1.5 h-1.5 rounded-full ${entrega.dot}`} aria-hidden="true" />
                                                    <span>{entrega.etiqueta}</span>
                                                </span>
                                            );
                                        })()}
                                    </div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">Emitido el {pedidoSeleccionado.fecha}</p>
                                </div>

                                <button
                                    type="button"
                                    onClick={cerrarDrawer}
                                    aria-label="Cerrar panel"
                                    className="p-1.5 -mr-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-[0.98] transition-[transform,background-color,color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-sky-400 cursor-pointer"
                                >
                                    <X className="w-4 h-4" aria-hidden="true" />
                                </button>
                            </div>

                            {/* Recibo Contable */}
                            <div className="p-6 overflow-y-auto flex-1 divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                                {/* Desglose */}
                                <div className="pb-5">
                                    <h4 className="font-semibold text-slate-900 dark:text-white mb-3">
                                        Desglose del pedido
                                    </h4>
                                    <dl className="flex flex-col gap-2.5">
                                        <div className="flex justify-between">
                                            <dt className="text-slate-600 dark:text-slate-400">
                                                Recarga 20L ({pedidoSeleccionado.cantidad} × S/ {PRECIO_RECARGA_20L.toFixed(2)})
                                            </dt>
                                            <dd className="font-semibold text-slate-900 dark:text-white tabular-nums">
                                                S/ {(pedidoSeleccionado.cantidad * PRECIO_RECARGA_20L).toFixed(2)}
                                            </dd>
                                        </div>

                                        {pedidoSeleccionado.envasesComprados > 0 && (
                                            <div className="flex justify-between">
                                                <dt className="text-slate-600 dark:text-slate-400">
                                                    Envases nuevos ({pedidoSeleccionado.envasesComprados} × S/ {PRECIO_ENVASE_NUEVO.toFixed(2)})
                                                </dt>
                                                <dd className="font-semibold text-slate-900 dark:text-white tabular-nums">
                                                    S/ {(pedidoSeleccionado.envasesComprados * PRECIO_ENVASE_NUEVO).toFixed(2)}
                                                </dd>
                                            </div>
                                        )}

                                        <div className="flex justify-between pt-3 mt-1 border-t border-slate-100 dark:border-slate-800 text-sm">
                                            <dt className="font-bold text-slate-900 dark:text-white">Total liquidación</dt>
                                            <dd className="font-bold text-slate-900 dark:text-white tabular-nums text-base font-mono">
                                                S/ {pedidoSeleccionado.total.toFixed(2)}
                                            </dd>
                                        </div>
                                    </dl>
                                </div>

                                {/* Pago */}
                                <div className="py-5">
                                    <h4 className="font-semibold text-slate-900 dark:text-white mb-3">
                                        Información de pago
                                    </h4>
                                    {(() => {
                                        const pagoInfo = clasificarEstadoPago(pedidoSeleccionado);
                                        return (
                                            <div className="flex flex-col gap-2.5">
                                                <dl className="flex flex-col gap-2">
                                                    <div className="flex justify-between">
                                                        <dt className="text-slate-600 dark:text-slate-400">Método de pago</dt>
                                                        <dd className="font-medium text-slate-900 dark:text-white">{pedidoSeleccionado.metodoPago}</dd>
                                                    </div>
                                                    <div className="flex justify-between">
                                                        <dt className="text-slate-600 dark:text-slate-400">Estado</dt>
                                                        <dd className="inline-flex items-center gap-1.5 font-medium text-slate-900 dark:text-white">
                                                            <span className={`w-1.5 h-1.5 rounded-full ${pagoInfo.dot}`} aria-hidden="true" />
                                                            <span>{pagoInfo.etiqueta}</span>
                                                        </dd>
                                                    </div>
                                                </dl>
                                                <p className="text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">
                                                    {pagoInfo.descripcion}
                                                </p>

                                                {pagoInfo.tipo === 'pendiente_voucher' && (
                                                    <div className="pt-2">
                                                        <a
                                                            href={`https://wa.me/51942909367?text=${encodeURIComponent(
                                                                `Hola StarLife, adjunto comprobante de pago Yape por S/. ${(pedidoSeleccionado.total || 0).toFixed(2)} para mi pedido ${pedidoSeleccionado.codigo}. Razón Social: ${usuarioSanitizado.razonSocial || 'Cliente'}.`
                                                            )}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-bold text-xs shadow-xs transition-[transform,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer"
                                                        >
                                                            <span>Enviar comprobante por WhatsApp</span>
                                                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                                                        </a>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })()}
                                </div>

                                {/* Recepción */}
                                <div className="pt-5">
                                    <h4 className="font-semibold text-slate-900 dark:text-white mb-3">
                                        Datos de entrega
                                    </h4>
                                    <dl className="flex flex-col gap-2">
                                        <div className="flex justify-between gap-4">
                                            <dt className="text-slate-600 dark:text-slate-400 shrink-0">Dirección</dt>
                                            <dd className="font-medium text-slate-900 dark:text-white text-right">
                                                {pedidoSeleccionado.direccion || usuarioSanitizado.direccion}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-4">
                                            <dt className="text-slate-600 dark:text-slate-400 shrink-0">Turno de despacho</dt>
                                            <dd className="font-medium text-slate-900 dark:text-white text-right">
                                                {pedidoSeleccionado.turno || 'Coordinado con planta'}
                                            </dd>
                                        </div>
                                    </dl>
                                </div>
                            </div>

                            {/* Acciones Drawer */}
                            <div className="p-6 border-t border-slate-200 dark:border-slate-800 flex items-center gap-3 bg-slate-50/50 dark:bg-slate-900/60">
                                <button
                                    type="button"
                                    onClick={cerrarDrawer}
                                    className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 shadow-2xs active:scale-[0.98] transition-[transform,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 cursor-pointer"
                                >
                                    Cerrar
                                </button>

                                <Link
                                    to="/cliente/nuevo-pedido"
                                    state={{ cantidad: pedidoSeleccionado.cantidad }}
                                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-4 min-h-[40px] rounded-xl text-xs font-bold text-white bg-sky-600 hover:bg-sky-500 active:scale-[0.98] shadow-xs transition-[transform,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 cursor-pointer"
                                >
                                    <RotateCcw className="w-3.5 h-3.5 text-sky-100" aria-hidden="true" />
                                    <span>Repetir pedido ({pedidoSeleccionado.cantidad} bidones)</span>
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}
