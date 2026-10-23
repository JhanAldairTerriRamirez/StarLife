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
    ArrowUpRight
} from 'lucide-react';
import { obtenerPedidos } from '../utilidades/mockPedidos';
import {
    sanitizarUsuario,
    clasificarEstadoPago,
    clasificarEstadoEntrega,
    TARIFAS_STARLIFE
} from '../utilidades/clienteUtils';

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

    return (
        <div className="w-full max-w-7xl mx-auto flex flex-col gap-8 pb-10">
            {/* Cabecera Ejecutiva */}
            <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                        Abastecimiento
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Control de envases retornables en custodia, ventanas de reparto y liquidaciones recientes.
                    </p>
                </div>

                <div className="flex items-center gap-3 self-start sm:self-auto">
                    <Link
                        to="/cliente/nuevo-pedido"
                        state={{ cantidad: vaciosDisponibles }}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[40px] rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 active:scale-[0.98] transition-[transform,background-color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
                    >
                        <RotateCcw className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                        <span>Reponer {vaciosDisponibles} vacíos</span>
                    </Link>

                    <Link
                        to="/cliente/nuevo-pedido"
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 active:scale-[0.98] shadow-sm transition-[transform,background-color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
                    >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                        <span>Nuevo pedido</span>
                    </Link>
                </div>
            </header>

            {/* Malla de Operaciones: Diseño sobrio, sin cajas de colores ni juguetes */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

                {/* MÓDULO A (8 Cols) - CUSTODIA Y CONTROL DE INVENTARIO */}
                <section
                    aria-labelledby="heading-custodia"
                    className="lg:col-span-8 bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs"
                >
                    {/* Encabezado del Módulo */}
                    <div className="px-6 py-4.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/50">
                        <div>
                            <h2 id="heading-custodia" className="text-sm font-semibold text-slate-900">
                                Inventario de envases en custodia
                            </h2>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Asignación activa: {envasesEnCustodia} bidones de 20L · Modalidad canje 1×1
                            </p>
                        </div>
                        <div className="inline-flex items-center gap-1.5 text-xs text-slate-600 self-start sm:self-auto font-medium">
                            <ShieldCheck className="w-4 h-4 text-sky-700 shrink-0" aria-hidden="true" />
                            <span>Comodato sin costo de envase</span>
                        </div>
                    </div>

                    {/* Franja de 3 Métricas Ejecutivas Divididas por Líneas Limpias */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border-b border-slate-200">
                        <div className="p-6">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-medium text-slate-500">
                                    Stock con agua
                                </span>
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-sky-50 text-sky-800 border border-sky-100">
                                    {porcentajeLlenos}% del total
                                </span>
                            </div>
                            <div className="mt-2 flex items-baseline gap-1.5">
                                <span className="text-3xl font-bold text-slate-900 tabular-nums tracking-tight">
                                    {llenosDisponibles}
                                </span>
                                <span className="text-xs text-slate-500 font-medium">bidones listos</span>
                            </div>
                            <p className="text-xs text-slate-500 mt-2">
                                ~4 días de consumo proyectado
                            </p>
                        </div>

                        <div className="p-6">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-medium text-slate-500">
                                    Envases vacíos
                                </span>
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-100">
                                    Para recarga
                                </span>
                            </div>
                            <div className="mt-2 flex items-baseline gap-1.5">
                                <span className="text-3xl font-bold text-slate-900 tabular-nums tracking-tight">
                                    {vaciosDisponibles}
                                </span>
                                <span className="text-xs text-slate-500 font-medium">para canje</span>
                            </div>
                            <p className="text-xs text-slate-500 mt-2">
                                Tarifa: S/ {PRECIO_RECARGA_20L.toFixed(2)} por recarga
                            </p>
                        </div>

                        <div className="p-6">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-medium text-slate-500">
                                    Garantía en custodia
                                </span>
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-100">
                                    100% activo
                                </span>
                            </div>
                            <div className="mt-2 flex items-baseline gap-1">
                                <span className="text-3xl font-bold text-slate-900 tabular-nums tracking-tight">
                                    S/ {valorComodato.toFixed(2)}
                                </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-2">
                                {envasesEnCustodia} envases respaldados StarLife
                            </p>
                        </div>
                    </div>

                    {/* Barra de Capacidad Profesional y Continua (Enterprise Gauge, estilo Stripe / Linear) */}
                    <div className="p-6 flex flex-col gap-3.5">
                        <div className="flex items-center justify-between text-xs text-slate-600">
                            <span className="font-medium text-slate-700">
                                Proporción operativa de flota ({envasesEnCustodia} bidones):
                            </span>
                            <div className="flex items-center gap-4 text-xs font-medium">
                                <span className="flex items-center gap-1.5 text-slate-700">
                                    <span className="w-2.5 h-2.5 rounded-full bg-sky-600" aria-hidden="true" />
                                    <span>{llenosDisponibles} con agua ({porcentajeLlenos}%)</span>
                                </span>
                                <span className="flex items-center gap-1.5 text-slate-500">
                                    <span className="w-2.5 h-2.5 rounded-full bg-slate-300" aria-hidden="true" />
                                    <span>{vaciosDisponibles} vacíos ({porcentajeVacios}%)</span>
                                </span>
                            </div>
                        </div>

                        {/* Barra Continua Calibrada de Alta Precisión */}
                        <div
                            className="w-full h-3 rounded-full bg-slate-100 p-0.5 flex overflow-hidden border border-slate-200"
                            role="progressbar"
                            aria-valuenow={llenosDisponibles}
                            aria-valuemin={0}
                            aria-valuemax={envasesEnCustodia}
                            aria-label="Proporción de bidones llenos vs vacíos"
                        >
                            <div
                                style={{ width: `${porcentajeLlenos}%` }}
                                className="h-full bg-sky-600 rounded-l-full transition-all duration-300"
                                title={`Llenos: ${llenosDisponibles} bidones`}
                            />
                            <div
                                style={{ width: `${porcentajeVacios}%` }}
                                className="h-full bg-slate-300 rounded-r-full transition-all duration-300"
                                title={`Vacíos: ${vaciosDisponibles} bidones`}
                            />
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span>0 bidones</span>
                            <span>Capacidad máxima: {envasesEnCustodia} bidones de 20L</span>
                        </div>
                    </div>

                    {/* Barra de Reordenamiento Sobria y Directa */}
                    <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="text-xs text-slate-600">
                            <span>Dispones de <strong className="font-semibold text-slate-900">{vaciosDisponibles} envases vacíos</strong> para reposición.</span>
                            <span className="block text-slate-500 mt-0.5">
                                Costo total de recarga: <strong className="text-slate-900 font-semibold">S/ {(vaciosDisponibles * PRECIO_RECARGA_20L).toFixed(2)}</strong> (sin costo adicional de envase)
                            </span>
                        </div>

                        <Link
                            to="/cliente/nuevo-pedido"
                            state={{ cantidad: vaciosDisponibles }}
                            className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[38px] rounded-lg text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 active:scale-[0.98] transition-[transform,background-color] duration-150 ease-out shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
                        >
                            <span>Programar canje de {vaciosDisponibles} vacíos</span>
                            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </Link>
                    </div>
                </section>

                {/* MÓDULO B (4 Cols) - VENTANA DE ENTREGA Y HORARIOS B2B */}
                <section
                    aria-labelledby="heading-horarios"
                    className="lg:col-span-4 bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs"
                >
                    <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
                        <div>
                            <h2 id="heading-horarios" className="text-sm font-semibold text-slate-900">
                                Horarios de reparto
                            </h2>
                            <p className="text-xs text-slate-500 mt-0.5">Programación diaria oficial</p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                            <span>En recorrido</span>
                        </span>
                    </div>

                    <div className="p-5 flex flex-col gap-4">
                        <dl className="flex flex-col gap-3 text-xs">
                            <div className="p-3.5 rounded-lg border border-slate-200 flex flex-col gap-1">
                                <div className="flex items-center justify-between">
                                    <dt className="font-semibold text-slate-900 flex items-center gap-1.5">
                                        <Clock className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                                        <span>Turno Mañana</span>
                                    </dt>
                                    <dd className="font-semibold text-slate-800 tabular-nums">08:00 – 13:00</dd>
                                </div>
                                <p className="text-[11px] text-slate-500 pl-5">Cierre de pedidos: 07:30 AM</p>
                            </div>

                            <div className="p-3.5 rounded-lg border border-slate-200 flex flex-col gap-1">
                                <div className="flex items-center justify-between">
                                    <dt className="font-semibold text-slate-900 flex items-center gap-1.5">
                                        <Clock className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                                        <span>Turno Tarde</span>
                                    </dt>
                                    <dd className="font-semibold text-slate-800 tabular-nums">14:00 – 18:00</dd>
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
                                className="inline-flex items-center justify-center gap-1.5 w-full py-2 px-3 min-h-[38px] rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 active:scale-[0.98] transition-[transform,background-color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
                            >
                                <MessageCircle className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                                <span>Coordinar con planta por WhatsApp</span>
                                <ArrowUpRight className="w-3 h-3 text-slate-400" aria-hidden="true" />
                            </a>
                        </div>
                    </div>
                </section>
            </div>

            {/* TABLA DE PEDIDOS RECIENTES */}
            <section
                aria-labelledby="heading-pedidos"
                className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs"
            >
                <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50/50">
                    <div>
                        <h2 id="heading-pedidos" className="text-sm font-semibold text-slate-900">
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
                                                            className="inline-flex items-center justify-center gap-1.5 w-full py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white font-semibold text-xs transition-[transform,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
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
                                    className="px-4 py-2 min-h-[40px] rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 active:scale-[0.98] transition-[transform,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
                                >
                                    Cerrar
                                </button>

                                <Link
                                    to="/cliente/nuevo-pedido"
                                    state={{ cantidad: pedidoSeleccionado.cantidad }}
                                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-4 min-h-[40px] rounded-lg text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 active:scale-[0.98] transition-[transform,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
                                >
                                    <RotateCcw className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" />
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
