import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
    ShieldCheck,
    Truck,
    Droplets,
    PlusCircle,
    ArrowRight,
    Calendar,
    Clock,
    CheckCircle2,
    Eye,
    X,
    Check,
    MessageCircle
} from 'lucide-react';
import { obtenerPedidos, esYapePagado } from '../utilidades/mockPedidos';

export default function PanelCliente() {
    const [pedidos, setPedidos] = useState([]);
    const [pedidoSeleccionado, setPedidoSeleccionado] = useState(null);
    const [usuario, setUsuario] = useState({
        razonSocial: 'Bodega San Martín',
        encargado: 'Carlos Ramírez',
        distrito: 'Chimbote'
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

    // Accesibilidad por teclado: Cerrar modal con Escape
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && pedidoSeleccionado) {
                setPedidoSeleccionado(null);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [pedidoSeleccionado]);

    // Bloqueo de scroll cuando el modal de detalle está abierto
    useEffect(() => {
        if (pedidoSeleccionado) {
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
    }, [pedidoSeleccionado]);

    // Métricas y listas derivadas memoizadas
    const ultimosPedidos = useMemo(() => pedidos.slice(0, 3), [pedidos]);
    const ultimoPedido = ultimosPedidos[0] || null;
    const totalConsumidoMes = useMemo(() => {
        return pedidos.reduce((acc, curr) => acc + (curr.cantidad || 0), 0);
    }, [pedidos]);
    const envasesEnCustodia = 18; // Envases físicos en custodia del cliente B2B

    const getEstadoBadge = (estado) => {
        switch (estado) {
            case 'En Ruta de Reparto':
                return (
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200/80 shadow-2xs">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500"></span>
                        </span>
                        <span>En Ruta</span>
                    </span>
                );
            case 'Entregado':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-2xs">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Entregado</span>
                    </span>
                );
            case 'Pendiente de Validación de Pago':
            case 'Pendiente de Validación':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 shadow-2xs">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        <span>Pago por Verificar</span>
                    </span>
                );
            case 'Cancelado (Sin Pago Yape)':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200/80 shadow-2xs">
                        <X className="w-3.5 h-3.5 text-rose-600" />
                        <span>Cancelado</span>
                    </span>
                );
            case 'Pendiente de Verificación':
            default:
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200/80 shadow-2xs">
                        <Clock className="w-3.5 h-3.5 text-amber-500" />
                        <span>Pendiente</span>
                    </span>
                );
        }
    };

    const getEstadoPagoBadge = (pedido) => {
        if (pedido.metodoPago === 'Yape / Transferencia') {
            if (esYapePagado(pedido)) {
                return (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                        <Check className="w-3 h-3 text-emerald-600 stroke-[3]" /> Pagado · Op: #{pedido.codigoOperacion || 'S/N'}
                    </span>
                );
            }
            if (pedido.estadoPago === 'Rechazado') {
                return (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                        <X className="w-3 h-3 text-rose-600 stroke-[2.5]" /> Cancelado (Sin Voucher)
                    </span>
                );
            }
            return (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                    <Clock className="w-3 h-3 text-amber-600" /> Pago Pendiente · Enviar voucher
                </span>
            );
        }
        return (
            <span className="text-[11px] text-slate-500 font-medium">
                Efectivo contra entrega
            </span>
        );
    };

    return (
        <div className="w-full max-w-7xl mx-auto space-y-8">
            {/* Bienvenida y Botón Principal */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-100/90 border border-sky-300 text-sky-900 text-xs font-bold mb-2 shadow-2xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-600 animate-pulse"></span>
                        <span>Portal de Abastecimiento</span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight">
                        Resumen de Abastecimiento
                    </h1>
                    <p className="text-sm text-slate-500 font-medium mt-1">
                        Bienvenido, <span className="text-slate-800 font-semibold">{usuario.encargado || 'Carlos Ramírez'}</span> · <span className="text-slate-600">{usuario.razonSocial || 'Bodega San Martín'}</span>
                    </p>
                </div>

                <Link
                    to="/cliente/nuevo-pedido"
                    className="relative group inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl font-black text-white bg-gradient-to-r from-sky-600 via-cyan-600 to-blue-600 hover:from-sky-500 hover:via-cyan-500 hover:to-blue-500 shadow-md shadow-sky-600/25 hover:shadow-xl hover:shadow-sky-500/35 transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] cursor-pointer text-sm overflow-hidden"
                >
                    <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 pointer-events-none" />
                    <PlusCircle className="w-5 h-5 transition-transform duration-300 ease-out group-hover:rotate-90 text-white relative z-10" />
                    <span className="relative z-10">Nuevo Pedido</span>
                </Link>
            </div>

            {/* Tarjetas de Métricas Rápidas con Relieve Tridimensional y Micro-animaciones */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Tarjeta 1: Envases en Custodia */}
                <div className="relative group bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 hover:border-sky-400 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] hover:shadow-xl hover:shadow-sky-500/10 transition-all duration-300 hover:-translate-y-1.5 overflow-hidden flex flex-col justify-between">
                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-sky-500 via-cyan-400 to-sky-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    <div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Envases en Custodia
                            </span>
                            <div className="w-11 h-11 rounded-2xl bg-sky-100/80 border border-sky-300 text-sky-700 flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-110 group-hover:bg-gradient-to-tr group-hover:from-sky-600 group-hover:to-cyan-500 group-hover:text-white transition-all duration-300">
                                <ShieldCheck className="w-5 h-5 transition-transform duration-300" />
                            </div>
                        </div>
                        <div className="mt-4">
                            <div className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                                {envasesEnCustodia}{' '}
                                <span className="text-base font-medium text-slate-500">Envases</span>
                            </div>
                        </div>
                    </div>
                    <p className="text-xs text-slate-500 font-normal mt-5 flex items-center gap-2 pt-3 border-t border-slate-100">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 shadow-[0_0_6px_rgba(16,185,129,0.5)]"></span>
                        <span className="truncate">Bidones 20L retornables para canje 1x1</span>
                    </p>
                </div>

                {/* Tarjeta 2: Último Pedido */}
                <div className="relative group bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 hover:border-blue-400 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] hover:shadow-xl hover:shadow-blue-500/10 transition-all duration-300 hover:-translate-y-1.5 overflow-hidden flex flex-col justify-between">
                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-sky-400 to-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    <div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Último Pedido
                            </span>
                            <div className="w-11 h-11 rounded-2xl bg-blue-100/80 border border-blue-300 text-blue-700 flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-110 group-hover:bg-gradient-to-tr group-hover:from-blue-600 group-hover:to-sky-500 group-hover:text-white transition-all duration-300">
                                <Truck className="w-5 h-5 transition-transform duration-300" />
                            </div>
                        </div>
                        <div className="mt-4 flex items-baseline gap-2.5">
                            <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                                {ultimoPedido ? ultimoPedido.codigo : '#SL-0000'}
                            </span>
                            <span className="text-xs font-bold text-sky-900 bg-sky-100 border border-sky-300 px-2.5 py-0.5 rounded-full">
                                {ultimoPedido ? `${ultimoPedido.cantidad} bidones` : '0'}
                            </span>
                        </div>
                    </div>
                    <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500">Estado:</span>
                        {ultimoPedido ? getEstadoBadge(ultimoPedido.estado) : <span className="text-xs text-slate-500 font-semibold">Sin pedidos</span>}
                    </div>
                </div>

                {/* Tarjeta 3: Consumo del Mes */}
                <div className="relative group bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 hover:border-cyan-400 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] hover:shadow-xl hover:shadow-cyan-500/10 transition-all duration-300 hover:-translate-y-1.5 overflow-hidden flex flex-col justify-between">
                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-cyan-500 via-teal-400 to-sky-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    <div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Consumo del Mes
                            </span>
                            <div className="w-11 h-11 rounded-2xl bg-cyan-100/80 border border-cyan-300 text-cyan-700 flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-110 group-hover:bg-gradient-to-tr group-hover:from-cyan-600 group-hover:to-teal-500 group-hover:text-white transition-all duration-300">
                                <Droplets className="w-5 h-5 transition-transform duration-300" />
                            </div>
                        </div>
                        <div className="mt-4">
                            <div className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                                {totalConsumidoMes}{' '}
                                <span className="text-base font-medium text-slate-500">Bidones</span>
                            </div>
                        </div>
                    </div>
                    <p className="text-xs text-slate-500 font-normal mt-5 flex items-center gap-2 pt-3 border-t border-slate-100">
                        <span className="w-2 h-2 rounded-full bg-cyan-500 shrink-0 shadow-[0_0_6px_rgba(6,182,212,0.5)]"></span>
                        <span className="truncate">Agua 100% purificada y ozonizada</span>
                    </p>
                </div>
            </div>

            {/* Banner de Acción Principal — Azul Océano Profundo con Reflejos y Botón Elevado */}
            <div className="relative overflow-hidden bg-gradient-to-r from-slate-950 via-[#0a1e3b] to-sky-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl shadow-sky-950/20 border border-sky-500/30">
                <div className="absolute -top-12 -right-12 w-64 h-64 rounded-full bg-cyan-400/15 blur-3xl pointer-events-none"></div>
                <div className="absolute -bottom-10 -left-10 w-56 h-56 rounded-full bg-blue-500/15 blur-2xl pointer-events-none"></div>

                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                    <div className="max-w-xl">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-400/20 text-sky-200 text-xs font-black uppercase tracking-wider mb-2.5 border border-sky-400/40 shadow-xs">
                            <Droplets className="w-3.5 h-3.5 text-cyan-300" />
                            <span>Reparto en Chimbote y Nuevo Chimbote</span>
                        </div>
                        <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-tight">
                            ¿Necesitas reponer agua purificada?
                        </h2>
                        <p className="text-xs sm:text-sm text-sky-100 font-medium mt-1.5 leading-relaxed">
                            Pedidos comerciales a partir de <strong className="font-black text-white">5 bidones de 20L</strong> con canje multimarca 1x1 sin costo.
                        </p>
                    </div>

                    <div className="shrink-0">
                        <Link
                            to="/cliente/nuevo-pedido"
                            className="relative group/btn inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl font-black text-slate-950 bg-gradient-to-r from-cyan-400 via-sky-300 to-cyan-400 hover:from-cyan-300 hover:via-sky-200 hover:to-cyan-300 shadow-lg shadow-cyan-500/30 hover:shadow-xl hover:shadow-cyan-400/45 border border-cyan-200/60 transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] text-sm cursor-pointer overflow-hidden"
                        >
                            <div className="absolute inset-0 -translate-x-full group-hover/btn:translate-x-full bg-gradient-to-r from-transparent via-white/50 to-transparent transition-transform duration-700 pointer-events-none" />
                            <span className="relative z-10">Pedir Bidones de 20L</span>
                            <ArrowRight className="w-4 h-4 text-slate-950 transition-transform duration-200 group-hover/btn:translate-x-1.5 relative z-10" />
                        </Link>
                    </div>
                </div>
            </div>

            {/* Tabla de Últimos Pedidos Rediseñada */}
            {/* Tabla de Últimos Pedidos Rediseñada */}
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-[0_4px_24px_-4px_rgba(15,23,42,0.06)] overflow-hidden">
                <div className="p-6 sm:p-8 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-3">
                            <h3 className="text-lg font-bold text-slate-900 tracking-tight">Últimos Pedidos Realizados</h3>
                            <span className="text-xs font-bold text-sky-900 bg-sky-100 border border-sky-300 px-2.5 py-0.5 rounded-full">
                                {ultimosPedidos.length} órdenes recientes
                            </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-500 font-normal mt-1">
                            Historial reciente de abastecimiento y estado de reparto en ruta.
                        </p>
                    </div>

                    <Link
                        to="/cliente/historial"
                        className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-sky-700 hover:text-sky-800 hover:bg-sky-50 px-3.5 py-2 rounded-xl transition-all duration-200 group transform hover:-translate-y-0.5"
                    >
                        <span>Ver todo el historial</span>
                        <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </Link>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-slate-700">
                        <thead className="bg-slate-50 text-xs uppercase font-semibold text-slate-500 tracking-wider border-b border-slate-200">
                            <tr>
                                <th className="px-6 py-4">N° Pedido</th>
                                <th className="px-6 py-4">Fecha</th>
                                <th className="px-6 py-4">Cantidad</th>
                                <th className="px-6 py-4">Total</th>
                                <th className="px-6 py-4">Estado</th>
                                <th className="px-6 py-4 text-right">Acción</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {ultimosPedidos.map((pedido) => (
                                <tr key={pedido.id} className="hover:bg-slate-50/70 transition-colors duration-150">
                                    <td className="px-6 py-4">
                                        <span className="font-bold text-slate-900 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg text-xs font-mono shadow-2xs">
                                            {pedido.codigo}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-slate-500 text-xs font-normal">
                                        {pedido.fecha}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="font-bold text-slate-900">
                                            {pedido.cantidad} bidones
                                        </span>
                                        {pedido.envasesComprados > 0 && (
                                            <span className="block text-xs text-amber-800 font-semibold bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md mt-0.5 w-fit">
                                                +{pedido.envasesComprados} envases nuevos
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className={`font-black text-base ${
                                            esYapePagado(pedido) || pedido.estadoPago === 'Cancelado' || pedido.estadoPago === 'Cancelado Contra Entrega'
                                                ? 'text-emerald-600'
                                                : 'text-slate-800'
                                        }`}>
                                            S/. {pedido.total.toFixed(2)}
                                        </div>
                                        <div className="mt-1">
                                            {getEstadoPagoBadge(pedido)}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        {getEstadoBadge(pedido.estado)}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <button
                                            onClick={() => setPedidoSeleccionado(pedido)}
                                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-sky-800 bg-sky-100 hover:bg-sky-600 hover:text-white border border-sky-300 hover:border-transparent shadow-2xs hover:shadow-md transition-all duration-200 cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0 group"
                                        >
                                            <Eye className="w-3.5 h-3.5 text-sky-700 group-hover:text-white transition-colors duration-200 group-hover:scale-110" />
                                            <span>Ver detalles</span>
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>


            {/* Modal de Detalles del Pedido con Glassmorphism */}
            {pedidoSeleccionado && (
                <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-200 relative overflow-hidden">
                        {/* Acento superior de agua */}
                        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-sky-500 via-cyan-400 to-blue-600" />

                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div>
                                <h4 className="text-lg font-bold text-slate-900 tracking-tight">
                                    Detalle del Pedido {pedidoSeleccionado.codigo}
                                </h4>
                                <p className="text-xs text-slate-500 font-medium mt-0.5">{pedidoSeleccionado.fecha}</p>
                            </div>
                            <button
                                onClick={() => setPedidoSeleccionado(null)}
                                className="p-2 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-all duration-150 hover:rotate-90 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="py-6 space-y-4 text-sm">
                            <div className="flex justify-between items-center p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                                <span className="text-slate-500 font-semibold text-xs uppercase tracking-wider">Estado de Entrega:</span>
                                <div>{getEstadoBadge(pedidoSeleccionado.estado)}</div>
                            </div>

                            <div className="space-y-3 border-b border-slate-100 pb-4">
                                <div className="flex justify-between items-center">
                                    <span className="text-slate-500 text-xs sm:text-sm font-medium">Recarga de Bidones 20L:</span>
                                    <span className="font-bold text-slate-900">
                                        {pedidoSeleccionado.cantidad} unidades · S/ {(pedidoSeleccionado.cantidad * 8).toFixed(2)}
                                    </span>
                                </div>
                                {pedidoSeleccionado.envasesComprados > 0 && (
                                    <div className="flex justify-between items-center">
                                        <span className="text-slate-500 text-xs sm:text-sm font-medium">Envases Nuevos Adquiridos:</span>
                                        <span className="font-bold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-lg border border-amber-200 text-xs">
                                            {pedidoSeleccionado.envasesComprados} unidades · S/ {(pedidoSeleccionado.envasesComprados * 25).toFixed(2)}
                                        </span>
                                    </div>
                                )}
                                <div className="flex justify-between items-center">
                                    <span className="text-slate-500 text-xs sm:text-sm font-medium">Método de Pago:</span>
                                    <span className="font-bold text-slate-900">
                                        {pedidoSeleccionado.metodoPago}
                                    </span>
                                </div>

                                {/* Bloque Informativo de Validación de Pago */}
                                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                                    <div className="flex justify-between items-center">
                                        <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Estado del Pago:</span>
                                        {pedidoSeleccionado.metodoPago === 'Yape / Transferencia' ? (
                                            esYapePagado(pedidoSeleccionado) ? (
                                                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-300">
                                                    <Check className="w-3.5 h-3.5 stroke-[3]" /> Cancelado (Pagado)
                                                </span>
                                            ) : pedidoSeleccionado.estadoPago === 'Rechazado' ? (
                                                <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 bg-rose-100 px-2.5 py-0.5 rounded-full border border-rose-300">
                                                    <X className="w-3.5 h-3.5 stroke-[2.5]" /> Cancelado (Sin Voucher)
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-300">
                                                    <Clock className="w-3.5 h-3.5" /> Pendiente de Validación
                                                </span>
                                            )
                                        ) : (
                                            <span className="text-xs font-semibold text-slate-700">
                                                Contra entrega en efectivo
                                            </span>
                                        )}
                                    </div>
                                    {pedidoSeleccionado.metodoPago === 'Yape / Transferencia' && (
                                        esYapePagado(pedidoSeleccionado) ? (
                                            <p className="text-xs text-emerald-800 font-medium leading-relaxed">
                                                ✓ Pago verificado por planta con Código de Operación <strong>#{pedidoSeleccionado.codigoOperacion || 'S/N'}</strong> ({pedidoSeleccionado.fechaValidacionPago || 'Hoy'}). Despacho del camión autorizado.
                                            </p>
                                        ) : pedidoSeleccionado.estadoPago === 'Rechazado' ? (
                                            <p className="text-xs text-rose-800 font-medium leading-relaxed">
                                                ✕ Pedido cancelado: {pedidoSeleccionado.motivoRechazo || 'No se recibió el comprobante de pago de Yape a tiempo'}.
                                            </p>
                                        ) : (
                                            <div className="space-y-2 pt-1 border-t border-amber-200/60">
                                                <p className="text-xs text-amber-900 leading-relaxed font-normal">
                                                    Para que la planta autorice el camión, por favor envía la captura de tu voucher por WhatsApp con el código de este pedido:
                                                </p>
                                                <a
                                                    href={`https://wa.me/51942909367?text=${encodeURIComponent(
                                                        `Hola StarLife, adjunto mi comprobante de pago Yape por S/. ${(pedidoSeleccionado.total || 0).toFixed(2)} para mi pedido ${pedidoSeleccionado.codigo}. Razón Social: ${usuario.razonSocial || 'Cliente'}. Por favor validen con el código de operación para autorizar la entrega.`
                                                    )}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center justify-center gap-2 w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition"
                                                >
                                                    <MessageCircle className="w-3.5 h-3.5" />
                                                    <span>Enviar Comprobante por WhatsApp</span>
                                                </a>
                                            </div>
                                        )
                                    )}
                                </div>

                                <div className="flex justify-between items-center">
                                    <span className="text-slate-500 text-xs sm:text-sm font-medium">Turno de Reparto:</span>
                                    <span className="font-bold text-slate-900">
                                        {pedidoSeleccionado.turno || 'Turno Coordinado'}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-slate-500 text-xs sm:text-sm font-medium">Dirección:</span>
                                    <span className="font-bold text-slate-900 text-right max-w-xs truncate">
                                        {pedidoSeleccionado.direccion || usuario.distrito}
                                    </span>
                                </div>
                                {pedidoSeleccionado.recibe && (
                                    <div className="flex justify-between items-center">
                                        <span className="text-slate-500 text-xs sm:text-sm font-medium">Recibe en local:</span>
                                        <span className="font-bold text-slate-900 text-right max-w-xs truncate">
                                            {pedidoSeleccionado.recibe}
                                        </span>
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-between items-center pt-2">
                                <span className="text-base font-bold text-slate-900">Total a Cancelar:</span>
                                <span className={`text-2xl font-black ${
                                    esYapePagado(pedidoSeleccionado) || pedidoSeleccionado.estadoPago === 'Cancelado'
                                        ? 'text-emerald-600'
                                        : 'text-sky-700'
                                }`}>
                                    S/. {pedidoSeleccionado.total.toFixed(2)}
                                </span>
                            </div>
                        </div>

                        <div className="pt-2">
                            <button
                                onClick={() => setPedidoSeleccionado(null)}
                                className="w-full py-3 px-4 rounded-xl text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-all duration-150 cursor-pointer"
                            >
                                Cerrar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
