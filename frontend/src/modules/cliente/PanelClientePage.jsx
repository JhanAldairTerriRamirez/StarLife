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
    PackageCheck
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
    const envasesEnCustodia = 18;
    const vaciosDisponibles = 5;
    const llenosDisponibles = envasesEnCustodia - vaciosDisponibles;
    const valorComodato = envasesEnCustodia * PRECIO_ENVASE_NUEVO;

    const porcentajeLlenos = Math.round((llenosDisponibles / envasesEnCustodia) * 100);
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
                etiqueta: 'Turno Mañana en curso',
                cierre: 'Cierre de pedidos: 07:30 AM',
                color: 'text-emerald-700 bg-emerald-50 border-emerald-200/70',
                dot: 'bg-emerald-500 animate-pulse'
            };
        } else if (tiempoDecimal >= 14 && tiempoDecimal < 18) {
            return {
                activo: true,
                etiqueta: 'Turno Tarde en curso',
                cierre: 'Cierre de pedidos: 01:30 PM',
                color: 'text-emerald-700 bg-emerald-50 border-emerald-200/70',
                dot: 'bg-emerald-500 animate-pulse'
            };
        } else if (tiempoDecimal >= 13 && tiempoDecimal < 14) {
            return {
                activo: false,
                etiqueta: 'Cambio de turno en planta',
                cierre: 'Turno tarde inicia 02:00 PM',
                color: 'text-amber-700 bg-amber-50 border-amber-200/70',
                dot: 'bg-amber-500'
            };
        } else {
            return {
                activo: false,
                etiqueta: 'Próximo despacho: 08:00 AM',
                cierre: 'Recepción abierta para pedidos de mañana',
                color: 'text-sky-800 bg-sky-50 border-sky-200/70',
                dot: 'bg-sky-500'
            };
        }
    }, []);

    return (
        <div className="w-full max-w-7xl mx-auto flex flex-col gap-8 pb-10">
            {/* Cabecera Ejecutiva con Contexto y Acciones Táctiles */}
            <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200/80 pb-5">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-sky-700 bg-sky-50 border border-sky-100 px-2 py-0.5 rounded-md">
                            <Droplets className="w-3 h-3 text-sky-600" />
                            Gestión de Abastecimiento B2B
                        </span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1.5">
                        Abastecimiento
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Control de envases retornables en custodia, ventanas de reparto y liquidaciones recientes.
                    </p>
                </div>

                <div className="flex items-center gap-3 self-start sm:self-auto">
                    <Link
                        to="/cliente/nuevo-pedido"
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl text-xs font-bold text-white bg-sky-600 hover:bg-sky-500 active:scale-[0.98] shadow-xs hover:shadow-sm transition-[transform,background-color,box-shadow] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
                    >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                        <span>Nuevo pedido</span>
                    </Link>
                </div>
            </header>

            {/* Aviso Operativo de Reposición (Elegante, sin saturación ni clichés de IA) */}
            {vaciosDisponibles > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200/90 border-l-4 border-l-sky-600 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_6px_20px_rgba(15,23,42,0.02)]">
                    <div className="flex items-start sm:items-center gap-3.5">
                        <div className="w-9 h-9 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
                            <RotateCcw className="w-4 h-4 stroke-[2.2]" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                    Canje de Retornables
                                </span>
                                <span className="text-slate-300">·</span>
                                <span className="text-xs text-slate-500 font-medium">Modalidad 1×1</span>
                            </div>
                            <h3 className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">
                                Tienes {vaciosDisponibles} envases vacíos listos para recarga
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Despacho a tu local por <span className="font-semibold text-slate-900">S/ {(vaciosDisponibles * PRECIO_RECARGA_20L).toFixed(2)}</span> (S/ {PRECIO_RECARGA_20L.toFixed(2)} por recarga, sin costo de envase).
                            </p>
                        </div>
                    </div>

                    <Link
                        to="/cliente/nuevo-pedido"
                        state={{ cantidad: vaciosDisponibles }}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-sky-600 hover:bg-sky-500 active:scale-[0.98] shadow-xs transition-all duration-150 shrink-0 self-start md:self-auto cursor-pointer"
                    >
                        <span>Pedir recarga ({vaciosDisponibles} bidones)</span>
                        <ArrowRight className="w-4 h-4" />
                    </Link>
                </div>
            )}

            {/* Malla de Operaciones B2B */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

                {/* MÓDULO A (8 Cols) - CUSTODIA Y CONTROL DE INVENTARIO */}
                <section
                    aria-labelledby="heading-custodia"
                    className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04),0_6px_20px_rgba(15,23,42,0.02)]"
                >
                    {/* Encabezado del Módulo */}
                    <div className="px-6 py-4.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/60">
                        <div>
                            <h2 id="heading-custodia" className="text-sm font-bold text-slate-900">
                                Inventario de envases en custodia
                            </h2>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Asignación activa: {envasesEnCustodia} bidones de 20L · Modalidad canje 1×1
                            </p>
                        </div>
                        <div className="inline-flex items-center gap-1.5 text-xs text-sky-800 bg-sky-50 border border-sky-100/80 px-2.5 py-1 rounded-lg self-start sm:self-auto font-semibold">
                            <ShieldCheck className="w-3.5 h-3.5 text-sky-600 shrink-0" aria-hidden="true" />
                            <span>Comodato sin costo de envase</span>
                        </div>
                    </div>

                    {/* Franja de Métricas de Custodia Limpia y Profesional (Sin cajas ni pastillas de color de plantilla IA) */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 border-b border-slate-100">
                        <div className="p-5 sm:p-6 flex flex-col justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                                Stock con Agua
                            </span>
                            <div className="mt-2 flex items-baseline gap-1.5">
                                <span className="text-3xl font-black text-slate-900 tabular-nums tracking-tight">
                                    {llenosDisponibles}
                                </span>
                                <span className="text-xs font-semibold text-slate-500">de {envasesEnCustodia} bidones</span>
                            </div>
                            <span className="text-[11px] text-slate-400 mt-2 font-medium block">
                                ~4 días de consumo proyectado
                            </span>
                        </div>

                        <div className="p-5 sm:p-6 flex flex-col justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                                Envases Vacíos
                            </span>
                            <div className="mt-2 flex items-baseline gap-1.5">
                                <span className="text-3xl font-black text-slate-900 tabular-nums tracking-tight">
                                    {vaciosDisponibles}
                                </span>
                                <span className="text-xs font-semibold text-slate-500">listos para recarga</span>
                            </div>
                            <span className="text-[11px] text-slate-400 mt-2 font-medium block">
                                Canje 1×1 a S/ {PRECIO_RECARGA_20L.toFixed(2)} c/u
                            </span>
                        </div>

                        <div className="p-5 sm:p-6 flex flex-col justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                                Respaldo de Comodato
                            </span>
                            <div className="mt-2 flex items-baseline gap-1">
                                <span className="text-3xl font-black text-slate-900 tabular-nums tracking-tight">
                                    S/ {valorComodato.toFixed(2)}
                                </span>
                            </div>
                            <span className="text-[11px] text-slate-400 mt-2 font-medium block">
                                {envasesEnCustodia} envases respaldados StarLife
                            </span>
                        </div>
                    </div>

                    {/* Visualizador Táctil de Flota (18 Bidones en Custodia) */}
                    <div className="p-6 flex flex-col gap-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-slate-800">
                                Distribución física de flota en tu local ({envasesEnCustodia} bidones):
                            </span>
                            <div className="flex items-center gap-4 text-xs font-semibold">
                                <span className="flex items-center gap-1.5 text-slate-700">
                                    <span className="w-2.5 h-2.5 rounded-full bg-sky-500" aria-hidden="true" />
                                    <span>{llenosDisponibles} con agua ({porcentajeLlenos}%)</span>
                                </span>
                                <span className="flex items-center gap-1.5 text-slate-500">
                                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" aria-hidden="true" />
                                    <span>{vaciosDisponibles} vacíos ({porcentajeVacios}%)</span>
                                </span>
                            </div>
                        </div>

                        {/* Fila de 18 Bidones Táctiles con Micro-interacción */}
                        <div className="grid grid-cols-6 sm:grid-cols-9 md:grid-cols-18 gap-2 py-1">
                            {Array.from({ length: envasesEnCustodia }).map((_, idx) => {
                                const isLleno = idx < llenosDisponibles;
                                return (
                                    <div
                                        key={idx}
                                        title={isLleno ? `Bidón #${idx + 1}: Lleno con agua mineral pura` : `Bidón #${idx + 1}: Vacío listo para recarga`}
                                        className={`flex flex-col items-center justify-center h-12 rounded-lg text-[10px] font-bold transition-all duration-150 select-none cursor-default ${
                                            isLleno
                                                ? 'bg-sky-50 text-sky-800 border border-sky-200/80 shadow-2xs hover:scale-105 hover:bg-sky-100/90'
                                                : 'bg-amber-50/70 text-amber-800 border border-amber-200/70 border-dashed hover:scale-105 hover:bg-amber-100/80'
                                        }`}
                                    >
                                        <Droplets
                                            className={`w-3.5 h-3.5 ${
                                                isLleno ? 'text-sky-500 fill-sky-300' : 'text-amber-400 opacity-60'
                                            }`}
                                        />
                                        <span className="text-[9px] tabular-nums mt-0.5">{idx + 1}</span>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Barra Continua Calibrada de Alta Precisión */}
                        <div
                            className="w-full h-2.5 rounded-full bg-slate-100 p-0.5 flex overflow-hidden border border-slate-200/80"
                            role="progressbar"
                            aria-valuenow={llenosDisponibles}
                            aria-valuemin={0}
                            aria-valuemax={envasesEnCustodia}
                            aria-label="Proporción de bidones llenos vs vacíos"
                        >
                            <div
                                style={{ width: `${porcentajeLlenos}%` }}
                                className="h-full bg-sky-500 rounded-l-full transition-all duration-300"
                                title={`Llenos: ${llenosDisponibles} bidones`}
                            />
                            <div
                                style={{ width: `${porcentajeVacios}%` }}
                                className="h-full bg-amber-400 rounded-r-full transition-all duration-300"
                                title={`Vacíos: ${vaciosDisponibles} bidones`}
                            />
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
                            <span>0 bidones</span>
                            <span>Capacidad máxima en comodato: {envasesEnCustodia} bidones de 20L</span>
                        </div>
                    </div>

                    {/* Barra de Reordenamiento Sobria y Directa */}
                    <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="text-xs text-slate-600">
                            <span>Dispones de <strong className="font-bold text-slate-900">{vaciosDisponibles} envases vacíos</strong> para reposición.</span>
                            <span className="block text-slate-500 mt-0.5">
                                Costo total de recarga: <strong className="text-slate-900 font-bold">S/ {(vaciosDisponibles * PRECIO_RECARGA_20L).toFixed(2)}</strong> (sin costo adicional de envase)
                            </span>
                        </div>

                        <Link
                            to="/cliente/nuevo-pedido"
                            state={{ cantidad: vaciosDisponibles }}
                            className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[38px] rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200/90 hover:bg-slate-50 shadow-2xs active:scale-[0.98] transition-[transform,background-color,border-color] duration-150 ease-out shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                        >
                            <span>Programar canje</span>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                        </Link>
                    </div>
                </section>

                {/* MÓDULO B (4 Cols) - VENTANA DE ENTREGA Y HORARIOS B2B */}
                <section
                    aria-labelledby="heading-horarios"
                    className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04),0_6px_20px_rgba(15,23,42,0.02)]"
                >
                    <div className="px-5 py-4.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
                        <div>
                            <h2 id="heading-horarios" className="text-sm font-bold text-slate-900">
                                Horarios de reparto
                            </h2>
                            <p className="text-xs text-slate-500 mt-0.5">Programación diaria oficial</p>
                        </div>
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border ${turnoActualInfo.color}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${turnoActualInfo.dot}`} aria-hidden="true" />
                            <span>{turnoActualInfo.etiqueta}</span>
                        </span>
                    </div>

                    <div className="p-5 flex flex-col gap-4">
                        <dl className="flex flex-col gap-3 text-xs">
                            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-100 flex flex-col gap-1">
                                <div className="flex items-center justify-between">
                                    <dt className="font-semibold text-slate-900 flex items-center gap-1.5">
                                        <Clock className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                                        <span>Turno Mañana</span>
                                    </dt>
                                    <dd className="font-bold text-slate-800 tabular-nums">08:00 – 13:00</dd>
                                </div>
                                <p className="text-[11px] text-slate-500 pl-5">Cierre de pedidos: 07:30 AM</p>
                            </div>

                            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-100 flex flex-col gap-1">
                                <div className="flex items-center justify-between">
                                    <dt className="font-semibold text-slate-900 flex items-center gap-1.5">
                                        <Clock className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                                        <span>Turno Tarde</span>
                                    </dt>
                                    <dd className="font-bold text-slate-800 tabular-nums">14:00 – 18:00</dd>
                                </div>
                                <p className="text-[11px] text-slate-500 pl-5">Cierre de pedidos: 01:30 PM</p>
                            </div>

                            <div className="pt-2 flex flex-col gap-3 text-slate-600">
                                <div className="flex items-start gap-2.5">
                                    <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" aria-hidden="true" />
                                    <div>
                                        <dt className="font-semibold text-slate-900">Punto de entrega</dt>
                                        <dd className="text-slate-600 mt-0.5">{usuarioSanitizado.direccion || 'Av. Bolognesi 456, Chimbote'}</dd>
                                    </div>
                                </div>
                                <div className="flex items-start gap-2.5">
                                    <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" aria-hidden="true" />
                                    <div>
                                        <dt className="font-semibold text-slate-900">Frecuencia B2B</dt>
                                        <dd className="text-slate-600 mt-0.5">Lunes a Sábado · Reparto diario</dd>
                                    </div>
                                </div>
                            </div>
                        </dl>

                        <div className="pt-3 border-t border-slate-100">
                            <a
                                href="https://wa.me/51942909367?text=Hola%20StarLife,%20tengo%20una%20consulta%20sobre%20mi%20abastecimiento."
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-3 min-h-[40px] rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200/90 hover:bg-slate-50 shadow-2xs active:scale-[0.98] transition-[transform,background-color,border-color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 group"
                            >
                                <MessageCircle className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                                <span>Coordinar con planta por WhatsApp</span>
                                <ArrowUpRight className="w-3 h-3 text-slate-400 group-hover:text-slate-600 transition-colors" aria-hidden="true" />
                            </a>
                        </div>
                    </div>
                </section>
            </div>

            {/* TABLA DE PEDIDOS RECIENTES */}
            <section
                aria-labelledby="heading-pedidos"
                className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04),0_6px_20px_rgba(15,23,42,0.02)]"
            >
                <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between gap-4 bg-slate-50/60">
                    <div>
                        <h2 id="heading-pedidos" className="text-sm font-bold text-slate-900">
                            Pedidos recientes
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Consulta comprobantes, estado de despacho y liquidaciones contables.
                        </p>
                    </div>

                    <Link
                        to="/cliente/historial"
                        className="text-xs font-semibold text-sky-700 hover:text-sky-900 inline-flex items-center gap-1 transition-colors focus-visible:outline-none focus-visible:underline"
                    >
                        <span>Ver historial completo</span>
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                        <thead>
                            <tr className="border-b border-slate-200 text-slate-500 bg-slate-50/40">
                                <th scope="col" className="py-3 pl-6 pr-4 font-semibold">Código</th>
                                <th scope="col" className="px-4 py-3 font-semibold">Fecha</th>
                                <th scope="col" className="px-4 py-3 font-semibold">Detalle de carga</th>
                                <th scope="col" className="px-4 py-3 font-semibold">Liquidación</th>
                                <th scope="col" className="px-4 py-3 font-semibold">Estado</th>
                                <th scope="col" className="py-3 pl-4 pr-6 text-right font-semibold">
                                    <span className="sr-only">Detalle</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {ultimosTresPedidos.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                                        No hay pedidos registrados en este momento.
                                    </td>
                                </tr>
                            ) : (
                                ultimosTresPedidos.map((pedido) => {
                                    const entregaInfo = clasificarEstadoEntrega(pedido.estado);
                                    const pagoInfo = clasificarEstadoPago(pedido);

                                    return (
                                        <tr
                                            key={pedido.id}
                                            onClick={() => setPedidoSeleccionado(pedido)}
                                            className="group hover:bg-slate-50 active:scale-[0.995] cursor-pointer transition-[transform,background-color] duration-150 ease-out"
                                        >
                                            <td className="py-3.5 pl-6 pr-4 font-mono font-semibold text-slate-900 group-hover:text-sky-700 transition-colors whitespace-nowrap">
                                                {pedido.codigo}
                                            </td>
                                            <td className="px-4 py-3.5 text-slate-500 whitespace-nowrap tabular-nums">
                                                {pedido.fecha}
                                            </td>
                                            <td className="px-4 py-3.5 text-slate-900 whitespace-nowrap">
                                                <span className="font-semibold tabular-nums">
                                                    {pedido.cantidad} {pedido.cantidad === 1 ? 'bidón' : 'bidones'}
                                                </span>
                                                {pedido.envasesComprados > 0 && (
                                                    <span className="text-slate-500 font-normal ml-1.5">
                                                        (+{pedido.envasesComprados} nuevos)
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 whitespace-nowrap">
                                                <span className="font-bold text-slate-900 tabular-nums">
                                                    S/ {pedido.total.toFixed(2)}
                                                </span>
                                                <span className="text-slate-400 mx-1.5" aria-hidden="true">·</span>
                                                <span className="text-slate-500">
                                                    {pedido.metodoPago === 'Yape / Transferencia'
                                                        ? (pagoInfo.tipo === 'pagado' ? 'Yape validado' : 'Por validar')
                                                        : 'Contra entrega'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3.5 whitespace-nowrap">
                                                <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                                                    <span className={`w-1.5 h-1.5 rounded-full ${entregaInfo.dot}`} aria-hidden="true" />
                                                    <span>{entregaInfo.etiqueta}</span>
                                                </span>
                                            </td>
                                            <td className="py-3.5 pl-4 pr-6 text-right whitespace-nowrap">
                                                <span
                                                    className="inline-flex p-1 rounded text-slate-400 group-hover:text-slate-900 transition-colors"
                                                    aria-hidden="true"
                                                >
                                                    <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {pedidos.length > 3 && (
                    <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
                        <span>Mostrando 3 de {pedidos.length} pedidos de tu local</span>
                        <Link
                            to="/cliente/historial"
                            className="font-medium text-slate-900 hover:underline focus-visible:outline-none focus-visible:underline"
                        >
                            Ver todos →
                        </Link>
                    </div>
                )}
            </section>

            {/* SLIDE-OVER DRAWER LATERAL (Con Curva Física Emil Kowalski) */}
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
                            className={`w-screen max-w-md bg-white border-l border-slate-200 shadow-2xl flex flex-col justify-between transition-transform duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] ${drawerMounted ? 'translate-x-0' : 'translate-x-full'
                                }`}
                        >
                            {/* Cabecera Drawer */}
                            <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 id="drawer-titulo" className="text-base font-semibold text-slate-900">
                                            Pedido {pedidoSeleccionado.codigo}
                                        </h3>
                                        {(() => {
                                            const entrega = clasificarEstadoEntrega(pedidoSeleccionado.estado);
                                            return (
                                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-800">
                                                    <span className={`w-1.5 h-1.5 rounded-full ${entrega.dot}`} aria-hidden="true" />
                                                    <span>{entrega.etiqueta}</span>
                                                </span>
                                            );
                                        })()}
                                    </div>
                                    <p className="text-xs text-slate-500 mt-1 tabular-nums">Emitido el {pedidoSeleccionado.fecha}</p>
                                </div>

                                <button
                                    type="button"
                                    onClick={cerrarDrawer}
                                    aria-label="Cerrar panel"
                                    className="p-1.5 -mr-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 active:scale-[0.95] transition-[transform,background-color,color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
                                >
                                    <X className="w-4 h-4" aria-hidden="true" />
                                </button>
                            </div>

                            {/* Recibo Contable */}
                            <div className="p-6 overflow-y-auto flex-1 divide-y divide-slate-200 text-xs">
                                {/* Desglose */}
                                <div className="pb-5">
                                    <h4 className="font-semibold text-slate-900 mb-3">
                                        Desglose del pedido
                                    </h4>
                                    <dl className="flex flex-col gap-2.5">
                                        <div className="flex justify-between">
                                            <dt className="text-slate-600">
                                                Recarga 20L ({pedidoSeleccionado.cantidad} × S/ {PRECIO_RECARGA_20L.toFixed(2)})
                                            </dt>
                                            <dd className="font-semibold text-slate-900 tabular-nums">
                                                S/ {(pedidoSeleccionado.cantidad * PRECIO_RECARGA_20L).toFixed(2)}
                                            </dd>
                                        </div>

                                        {pedidoSeleccionado.envasesComprados > 0 && (
                                            <div className="flex justify-between">
                                                <dt className="text-slate-600">
                                                    Envases nuevos ({pedidoSeleccionado.envasesComprados} × S/ {PRECIO_ENVASE_NUEVO.toFixed(2)})
                                                </dt>
                                                <dd className="font-semibold text-slate-900 tabular-nums">
                                                    S/ {(pedidoSeleccionado.envasesComprados * PRECIO_ENVASE_NUEVO).toFixed(2)}
                                                </dd>
                                            </div>
                                        )}

                                        <div className="flex justify-between pt-3 mt-1 border-t border-slate-100 text-sm">
                                            <dt className="font-bold text-slate-900">Total liquidación</dt>
                                            <dd className="font-bold text-slate-900 tabular-nums text-base">
                                                S/ {pedidoSeleccionado.total.toFixed(2)}
                                            </dd>
                                        </div>
                                    </dl>
                                </div>

                                {/* Pago */}
                                <div className="py-5">
                                    <h4 className="font-semibold text-slate-900 mb-3">
                                        Información de pago
                                    </h4>
                                    {(() => {
                                        const pagoInfo = clasificarEstadoPago(pedidoSeleccionado);
                                        return (
                                            <div className="flex flex-col gap-2.5">
                                                <dl className="flex flex-col gap-2">
                                                    <div className="flex justify-between">
                                                        <dt className="text-slate-600">Método de pago</dt>
                                                        <dd className="font-medium text-slate-900">{pedidoSeleccionado.metodoPago}</dd>
                                                    </div>
                                                    <div className="flex justify-between">
                                                        <dt className="text-slate-600">Estado</dt>
                                                        <dd className="inline-flex items-center gap-1.5 font-medium text-slate-900">
                                                            <span className={`w-1.5 h-1.5 rounded-full ${pagoInfo.dot}`} aria-hidden="true" />
                                                            <span>{pagoInfo.etiqueta}</span>
                                                        </dd>
                                                    </div>
                                                </dl>
                                                <p className="text-slate-500 leading-relaxed mt-0.5">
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
                                                            className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-bold text-xs shadow-xs transition-[transform,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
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
                                    <h4 className="font-semibold text-slate-900 mb-3">
                                        Datos de entrega
                                    </h4>
                                    <dl className="flex flex-col gap-2">
                                        <div className="flex justify-between gap-4">
                                            <dt className="text-slate-600 shrink-0">Dirección</dt>
                                            <dd className="font-medium text-slate-900 text-right">
                                                {pedidoSeleccionado.direccion || usuarioSanitizado.direccion}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-4">
                                            <dt className="text-slate-600 shrink-0">Turno de despacho</dt>
                                            <dd className="font-medium text-slate-900 text-right">
                                                {pedidoSeleccionado.turno || 'Coordinado con planta'}
                                            </dd>
                                        </div>
                                    </dl>
                                </div>
                            </div>

                            {/* Acciones Drawer */}
                            <div className="p-6 border-t border-slate-200 flex items-center gap-3 bg-slate-50/50">
                                <button
                                    type="button"
                                    onClick={cerrarDrawer}
                                    className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200/90 hover:bg-slate-50 shadow-2xs active:scale-[0.98] transition-[transform,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                                >
                                    Cerrar
                                </button>

                                <Link
                                    to="/cliente/nuevo-pedido"
                                    state={{ cantidad: pedidoSeleccionado.cantidad }}
                                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-4 min-h-[40px] rounded-xl text-xs font-bold text-white bg-sky-600 hover:bg-sky-500 active:scale-[0.98] shadow-xs transition-[transform,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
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
