import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, X, Package } from 'lucide-react';
import { getTodosMisPedidosApi } from '../../api/pedidos.api';
import { TARIFAS_STARLIFE, clasificarEstadoPago } from '../../utils/clienteUtils';
import { useAuth } from '../../context/AuthContext';
import { useClienteData } from '../../context/ClienteDataContext';
import DetallePedidoDrawer from '../../components/DetallePedidoDrawer';

const MESES_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function parsearFecha(fechaRaw) {
    if (!fechaRaw) return null;
    if (fechaRaw instanceof Date && !isNaN(fechaRaw.getTime())) return fechaRaw;
    const str = String(fechaRaw).trim();
    if (!str) return null;
    if (/^hoy/i.test(str)) return new Date();
    if (/^ayer/i.test(str)) {
        const d = new Date();
        d.setDate(d.getDate() - 1);
        return d;
    }
    const iso = new Date(str);
    if (!isNaN(iso.getTime()) && str.includes('-')) return iso;
    return null;
}

function formatearFechaTabla(fechaRaw) {
    if (!fechaRaw) return '—';
    const d = parsearFecha(fechaRaw);
    if (!d) return String(fechaRaw);

    const hoy = new Date();
    if (d.toDateString() === hoy.toDateString()) return 'Hoy';
    const ayer = new Date();
    ayer.setDate(hoy.getDate() - 1);
    if (d.toDateString() === ayer.toDateString()) return 'Ayer';

    const dia = d.getDate();
    const mes = MESES_ES[d.getMonth()];
    const anio = d.getFullYear();
    return anio === hoy.getFullYear() ? `${dia} ${mes}` : `${dia} ${mes} ${anio}`;
}

function esMetodoEfectivo(pedido) {
    return String(pedido?.metodo_pago || pedido?.metodoPago || '').toLowerCase().includes('efectivo');
}

function normalizarCategoriaEstado(pedido) {
    const db = String(pedido?.estado_pedido_db || '').trim();
    const est = String(pedido?.estado || '').toLowerCase().trim();
    if (db === 'Cancelado' || est.includes('cancelad') || est.includes('anulad')) return 'cancelado';
    if (db === 'Entregado' || est === 'entregado' || est.includes('entregad')) return 'entregado';
    return 'en_curso';
}

function obtenerTextoEstado(pedido) {
    const db = String(pedido?.estado_pedido_db || '').trim();
    const est = String(pedido?.estado || '').toLowerCase().trim();

    if (db === 'Cancelado' || est.includes('cancelad') || est.includes('anulad')) {
        return { texto: 'Cancelado', clase: 'text-[var(--texto-secundario)] dark:text-slate-400 font-normal' };
    }
    if (db === 'Entregado' || est === 'entregado' || est.includes('entregad')) {
        return { texto: 'Entregado', clase: 'text-[var(--entregado)] dark:text-emerald-400 font-normal' };
    }
    if (db === 'En Ruta' || est === 'en_camino' || est.includes('ruta') || est.includes('camino')) {
        return { texto: 'En camino', clase: 'text-[var(--azul-marca)] dark:text-sky-400 font-semibold' };
    }
    if (db === 'Aprobado' || est === 'programada' || est.includes('programad')) {
        return { texto: 'Entrega programada', clase: 'text-[var(--en-curso)] dark:text-amber-300 font-semibold' };
    }
    if (est === 'por_coordinar' || est.includes('coordinar')) {
        return { texto: 'Por coordinar', clase: 'text-[var(--en-curso)] dark:text-amber-300 font-semibold' };
    }
    if (!esMetodoEfectivo(pedido)) {
        if (pedido?.estadoPago === 'Rechazado') {
            return { texto: 'Comprobante rechazado', clase: 'text-rose-700 dark:text-rose-400 font-semibold' };
        }
        if (pedido?.voucherUrl || pedido?.codigoOperacion) {
            return { texto: 'En revisión', clase: 'text-[var(--en-curso)] dark:text-amber-300 font-semibold' };
        }
        return { texto: 'Pago por validar', clase: 'text-[var(--en-curso)] dark:text-amber-300 font-semibold' };
    }
    return { texto: 'Coordinando entrega', clase: 'text-[var(--en-curso)] dark:text-amber-300 font-semibold' };
}

export default function HistorialPedidos() {
    const navigate = useNavigate();
    const { token, user } = useAuth();
    const clienteData = useClienteData();
    const cargarTodosPedidosCtx = clienteData?.cargarTodosPedidos;

    const [fallbackPedidos, setFallbackPedidos] = useState([]);
    const [fallbackCargando, setFallbackCargando] = useState(false);
    const [fallbackError, setFallbackError] = useState('');

    const [filtroActivo, setFiltroActivo] = useState('Todos'); // 'Todos' | 'En curso' | 'Entregados' | 'Cancelados'
    const [busqueda, setBusqueda] = useState('');
    const [pedidoSeleccionado, setPedidoSeleccionado] = useState(null);

    const cargar = useCallback(async ({ force = false } = {}) => {
        if (!token) return;
        if (cargarTodosPedidosCtx) {
            await cargarTodosPedidosCtx({ force });
            return;
        }
        setFallbackError('');
        setFallbackCargando(true);
        try {
            const res = await getTodosMisPedidosApi(token);
            setFallbackPedidos(Array.isArray(res?.data) ? res.data : []);
        } catch (e) {
            setFallbackError(e.message || 'No se pudo cargar tu historial de pedidos.');
        } finally {
            setFallbackCargando(false);
        }
    }, [token, cargarTodosPedidosCtx]);

    useEffect(() => {
        cargar();
        if (cargarTodosPedidosCtx) return undefined;
        const onUpdated = () => cargar({ force: true });
        window.addEventListener('starlife_pedidos_updated', onUpdated);
        return () => window.removeEventListener('starlife_pedidos_updated', onUpdated);
    }, [cargar, cargarTodosPedidosCtx]);

    const pedidos = clienteData ? (clienteData.todosPedidos ?? []) : fallbackPedidos;
    const cargando = clienteData ? (clienteData.cargandoHistorial && clienteData.todosPedidos === null) : fallbackCargando;
    const errorCarga = clienteData ? clienteData.errorHistorial : fallbackError;

    const handleRepetirPedido = (pedido) => {
        navigate('/cliente/nuevo-pedido', {
            state: { cantidad: pedido.cantidad || 5 }
        });
    };

    const conteos = useMemo(() => {
        let enCurso = 0;
        let entregados = 0;
        let cancelados = 0;
        let totalBidones = 0;

        for (const p of pedidos) {
            const cat = normalizarCategoriaEstado(p);
            if (cat === 'en_curso') enCurso++;
            else if (cat === 'entregado') entregados++;
            else if (cat === 'cancelado') cancelados++;
            if (cat !== 'cancelado') totalBidones += Number(p.cantidad || 0);
        }
        return {
            Todos: pedidos.length,
            EnCurso: enCurso,
            Entregados: entregados,
            Cancelados: cancelados,
            totalBidones
        };
    }, [pedidos]);

    const pedidosFiltrados = useMemo(() => {
        const q = busqueda.toLowerCase().trim();
        return pedidos.filter((pedido) => {
            const cat = normalizarCategoriaEstado(pedido);
            if (filtroActivo === 'En curso' && cat !== 'en_curso') return false;
            if (filtroActivo === 'Entregados' && cat !== 'entregado') return false;
            if (filtroActivo === 'Cancelados' && cat !== 'cancelado') return false;

            if (!q) return true;
            const codigo = String(pedido.codigo || '').toLowerCase();
            const direccion = String(pedido.direccion || '').toLowerCase();
            const metodo = String(pedido.metodoPago || pedido.metodo_pago || '').toLowerCase();
            return codigo.includes(q) || direccion.includes(q) || metodo.includes(q);
        });
    }, [pedidos, filtroActivo, busqueda]);

    const filtros = [
        { label: 'Todos', count: conteos.Todos },
        { label: 'En curso', count: conteos.EnCurso },
        { label: 'Entregados', count: conteos.Entregados },
        { label: 'Cancelados', count: conteos.Cancelados }
    ];

    return (
        <div className="w-full space-y-6 pb-10">
            {/* Cabecera limpia sobre el fondo de página (sin tarjeta contenedora ni íconos decorativos) */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-[28px] font-bold text-[var(--texto)] dark:text-white tracking-tight">
                        Mis pedidos
                    </h1>
                    <p className="text-sm text-[var(--texto-secundario)] dark:text-slate-400 mt-1">
                        {cargando
                            ? 'Cargando tu historial de pedidos...'
                            : `${conteos.Todos} ${conteos.Todos === 1 ? 'pedido registrado' : 'pedidos registrados'}${conteos.totalBidones > 0 ? ` · ${conteos.totalBidones} bidones en total` : ''}`}
                    </p>
                </div>

                <Link
                    to="/cliente/nuevo-pedido"
                    onMouseEnter={() => clienteData?.prefetchPorRuta?.('/cliente/nuevo-pedido')}
                    onFocus={() => clienteData?.prefetchPorRuta?.('/cliente/nuevo-pedido')}
                    className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl font-semibold text-sm text-white bg-[var(--azul-marca)] hover:brightness-105 active:scale-[0.99] transition self-start sm:self-auto shrink-0 shadow-xs"
                >
                    <Plus className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
                    <span>Nuevo pedido</span>
                </Link>
            </div>

            {errorCarga && (
                <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-center justify-between gap-3">
                    <span>{errorCarga}</span>
                    <button
                        type="button"
                        onClick={() => cargar({ force: true })}
                        className="font-semibold underline cursor-pointer shrink-0"
                    >
                        Reintentar
                    </button>
                </div>
            )}

            {/* Superficie única del historial (sin tarjetas apiladas dentro) */}
            <div className="bg-[var(--superficie)] dark:bg-slate-900 border border-[var(--borde)] dark:border-slate-800 rounded-[14px] shadow-[var(--sombra-tarjeta)] overflow-hidden">
                {/* Barra de filtros y búsqueda */}
                <div className="px-5 sm:px-6 py-4 border-b border-[var(--linea-fila)] dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Filtrar pedidos por estado">
                        {filtros.map((f) => {
                            const activo = filtroActivo === f.label;
                            return (
                                <button
                                    key={f.label}
                                    type="button"
                                    role="tab"
                                    aria-selected={activo}
                                    onClick={() => setFiltroActivo(f.label)}
                                    className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[12.5px] sm:text-[13px] whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${activo
                                        ? 'bg-sky-50 dark:bg-sky-950/60 text-[var(--azul-marca)] dark:text-sky-300 font-semibold'
                                        : 'text-[var(--texto-secundario)] dark:text-slate-400 hover:text-[var(--texto)] dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800 font-medium'
                                        }`}
                                >
                                    <span>{f.label}</span>
                                    <span className={`text-[11px] tabular-nums ${activo ? 'text-[var(--azul-marca)] dark:text-sky-300 font-semibold' : 'text-slate-400 dark:text-slate-500'}`}>
                                        {cargando ? '–' : f.count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="relative w-full md:w-80">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
                        <input
                            type="text"
                            placeholder="Buscar código, dirección o pago"
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                            aria-label="Buscar pedidos"
                            className="w-full h-9 pl-9 pr-8 text-[13px] bg-slate-50/70 dark:bg-slate-800/60 border border-[var(--borde)] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[var(--azul-marca)] text-[var(--texto)] dark:text-white placeholder:text-slate-400"
                        />
                        {busqueda && (
                            <button
                                type="button"
                                onClick={() => setBusqueda('')}
                                aria-label="Limpiar búsqueda"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Tabla Escritorio (>= 768 px) */}
                <div className="hidden md:block w-full overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-[var(--superficie-tenue)] dark:bg-slate-800/40 border-b border-[var(--borde)] dark:border-slate-800 text-[13px] font-semibold text-[var(--texto-secundario)] dark:text-slate-400">
                                <th scope="col" className="py-3 pl-6 pr-3">Pedido</th>
                                <th scope="col" className="py-3 px-3">Fecha</th>
                                <th scope="col" className="py-3 px-3">Detalle</th>
                                <th scope="col" className="py-3 px-3">Pago</th>
                                <th scope="col" className="py-3 px-3">Estado</th>
                                <th scope="col" className="py-3 px-3 text-right">Total</th>
                                <th scope="col" className="py-3 pl-3 pr-6 text-right">
                                    <span className="sr-only">Acciones</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--linea-fila)] dark:divide-slate-800 text-[14px]">
                            {cargando ? (
                                [0, 1, 2, 3].map((idx) => (
                                    <tr key={idx} className="h-[64px]">
                                        <td className="pl-6 pr-3"><div className="h-4 w-20 rounded-full starlife-shimmer" /></td>
                                        <td className="px-3"><div className="h-4 w-16 rounded-full starlife-shimmer" /></td>
                                        <td className="px-3"><div className="h-4 w-32 rounded-full starlife-shimmer" /></td>
                                        <td className="px-3"><div className="h-4 w-28 rounded-full starlife-shimmer" /></td>
                                        <td className="px-3"><div className="h-4 w-24 rounded-full starlife-shimmer" /></td>
                                        <td className="px-3 text-right"><div className="h-4 w-16 ml-auto rounded-full starlife-shimmer" /></td>
                                        <td className="pl-3 pr-6 text-right"><div className="h-7 w-16 ml-auto rounded-lg starlife-shimmer" /></td>
                                    </tr>
                                ))
                            ) : pedidosFiltrados.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="py-14 px-6 text-center">
                                        <Package className="w-7 h-7 mx-auto mb-2.5 text-slate-400" aria-hidden="true" />
                                        <p className="text-[15px] font-semibold text-[var(--texto)] dark:text-white">
                                            {pedidos.length === 0 ? 'Aún no tienes pedidos registrados' : 'No hay pedidos que coincidan'}
                                        </p>
                                        <p className="text-[13px] text-[var(--texto-secundario)] dark:text-slate-400 mt-1">
                                            {pedidos.length === 0
                                                ? 'Haz tu primer pedido para empezar a gestionar tus entregas aquí.'
                                                : 'Prueba cambiando el filtro o limpiando la búsqueda.'}
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                pedidosFiltrados.map((pedido) => {
                                    const estadoVisual = obtenerTextoEstado(pedido);
                                    const pagoInfo = clasificarEstadoPago(pedido);
                                    return (
                                        <tr
                                            key={pedido.id_pedido || pedido.id}
                                            className="h-[64px] hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors"
                                        >
                                            <td className="pl-6 pr-3 font-medium text-[var(--texto)] dark:text-white tabular-nums whitespace-nowrap">
                                                {pedido.codigo}
                                            </td>
                                            <td className="px-3 text-[var(--texto-secundario)] dark:text-slate-400 tabular-nums whitespace-nowrap">
                                                {formatearFechaTabla(pedido.fecha)}
                                            </td>
                                            <td className="px-3 text-[var(--texto)] dark:text-slate-200 whitespace-nowrap">
                                                {pedido.cantidad} {pedido.cantidad === 1 ? 'bidón' : 'bidones'}
                                                {pedido.envasesComprados > 0 && ` + ${pedido.envasesComprados} env.`}
                                                {pedido.bonificacionEntregada > 0 && ` (+${pedido.bonificacionEntregada} extra)`}
                                            </td>
                                            <td className="px-3 text-[13px] text-[var(--texto-secundario)] dark:text-slate-400 whitespace-nowrap">
                                                <span>{pedido.metodoPago || pedido.metodo_pago}</span>
                                                <span className="mx-1.5 text-slate-300 dark:text-slate-600">·</span>
                                                <span className={pagoInfo.texto}>{pagoInfo.etiqueta}</span>
                                            </td>
                                            <td className="px-3 whitespace-nowrap">
                                                <span className={`text-[13.5px] ${estadoVisual.clase}`}>
                                                    {estadoVisual.texto}
                                                </span>
                                            </td>
                                            <td className="px-3 text-right font-semibold text-[var(--texto)] dark:text-white tabular-nums whitespace-nowrap">
                                                S/ {Number(pedido.total || 0).toFixed(2)}
                                            </td>
                                            <td className="pl-3 pr-6 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center justify-end gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setPedidoSeleccionado(pedido)}
                                                        className="inline-flex items-center justify-center px-2.5 py-1.5 rounded-lg text-[13px] font-medium text-[var(--texto-secundario)] dark:text-slate-300 hover:text-[var(--texto)] dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800 transition-colors cursor-pointer select-none"
                                                    >
                                                        Ver detalle
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRepetirPedido(pedido)}
                                                        className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-sky-50 dark:hover:bg-sky-950/50 hover:border-sky-200 font-semibold text-[13px] text-[var(--azul-marca)] dark:text-sky-400 transition-colors cursor-pointer select-none"
                                                    >
                                                        Repetir
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Lista Móvil (< 768 px): filas planas con divisores 1px (cero tarjetas anidadas) */}
                <div className="md:hidden divide-y divide-[var(--linea-fila)] dark:divide-slate-800">
                    {cargando ? (
                        [0, 1, 2].map((idx) => (
                            <div key={idx} className="p-4 space-y-2.5">
                                <div className="flex justify-between">
                                    <div className="h-4 w-28 rounded-full starlife-shimmer" />
                                    <div className="h-4 w-20 rounded-full starlife-shimmer" />
                                </div>
                                <div className="flex justify-between">
                                    <div className="h-4 w-36 rounded-full starlife-shimmer" />
                                    <div className="h-4 w-16 rounded-full starlife-shimmer" />
                                </div>
                            </div>
                        ))
                    ) : pedidosFiltrados.length === 0 ? (
                        <div className="py-10 px-5 text-center">
                            <Package className="w-7 h-7 mx-auto mb-2 text-slate-400" aria-hidden="true" />
                            <p className="text-sm font-semibold text-[var(--texto)] dark:text-white">
                                {pedidos.length === 0 ? 'Aún no tienes pedidos registrados' : 'No hay pedidos que coincidan'}
                            </p>
                        </div>
                    ) : (
                        pedidosFiltrados.map((pedido) => {
                            const estadoVisual = obtenerTextoEstado(pedido);
                            const pagoInfo = clasificarEstadoPago(pedido);
                            return (
                                <div
                                    key={pedido.id_pedido || pedido.id}
                                    className="p-4 flex flex-col gap-2.5"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2 text-[14px]">
                                            <span className="font-semibold text-[var(--texto)] dark:text-white tabular-nums">
                                                {pedido.codigo}
                                            </span>
                                            <span className="text-slate-300 dark:text-slate-600">·</span>
                                            <span className="text-[var(--texto-secundario)] dark:text-slate-400 tabular-nums">
                                                {formatearFechaTabla(pedido.fecha)}
                                            </span>
                                        </div>
                                        <span className={`text-[13px] ${estadoVisual.clase}`}>
                                            {estadoVisual.texto}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between gap-2">
                                        <div className="text-[13px] text-[var(--texto-secundario)] dark:text-slate-400 min-w-0">
                                            <span className="text-[var(--texto)] dark:text-slate-200 font-medium">
                                                {pedido.cantidad} {pedido.cantidad === 1 ? 'bidón' : 'bidones'}
                                                {pedido.envasesComprados > 0 && ` + ${pedido.envasesComprados} env.`}
                                            </span>
                                            <span className="mx-1.5">·</span>
                                            <span>
                                                {pedido.metodoPago || pedido.metodo_pago}
                                                {pagoInfo.etiqueta !== estadoVisual.texto ? ` · ${pagoInfo.etiqueta}` : ''}
                                            </span>
                                        </div>

                                        <span className="text-[14px] font-semibold text-[var(--texto)] dark:text-white tabular-nums shrink-0">
                                            S/ {Number(pedido.total || 0).toFixed(2)}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-end gap-2 pt-0.5">
                                        <button
                                            type="button"
                                            onClick={() => setPedidoSeleccionado(pedido)}
                                            className="inline-flex items-center justify-center px-2.5 py-1.5 rounded-lg text-[12.5px] font-medium text-[var(--texto-secundario)] dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800 cursor-pointer"
                                        >
                                            Ver detalle
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleRepetirPedido(pedido)}
                                            className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-sky-50 font-semibold text-[12.5px] text-[var(--azul-marca)] dark:text-sky-400 cursor-pointer"
                                        >
                                            Repetir
                                        </button>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>

            {/* DRAWER LATERAL DE DETALLE UNIFICADO */}
            <DetallePedidoDrawer
                pedido={pedidoSeleccionado}
                token={token}
                tarifas={TARIFAS_STARLIFE}
                usuarioFallback={user?.cliente ? {
                    razonSocial: user.cliente.razon_social,
                    ruc: user.cliente.numero_documento
                } : null}
                origenCancelacion="historial"
                onClose={() => setPedidoSeleccionado(null)}
                onPedidoActualizado={cargar}
                onRepetir={handleRepetirPedido}
            />
        </div>
    );
}
