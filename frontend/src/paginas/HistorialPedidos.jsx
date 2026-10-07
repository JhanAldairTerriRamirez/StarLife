import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
    PlusCircle,
    Truck,
    Clock,
    CheckCircle2,
    MessageCircle,
    Search,
    Filter,
    Check,
    X
} from 'lucide-react';
import { obtenerPedidos, esYapePagado } from '../utilidades/mockPedidos';

export default function HistorialPedidos() {
    const [pedidos, setPedidos] = useState([]);
    const [filtroActivo, setFiltroActivo] = useState('Todos'); // 'Todos' | 'Pendientes' | 'En Ruta' | 'Entregados'
    const [busqueda, setBusqueda] = useState('');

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

    // Filtrado de pedidos memoizado
    const pedidosFiltrados = useMemo(() => {
        return pedidos.filter((pedido) => {
            const query = busqueda.toLowerCase().trim();
            const coincideBusqueda =
                !query ||
                (pedido.codigo && pedido.codigo.toLowerCase().includes(query)) ||
                (pedido.metodoPago && pedido.metodoPago.toLowerCase().includes(query));

            if (!coincideBusqueda) return false;

            if (filtroActivo === 'Todos') return true;
            if (filtroActivo === 'Pendientes')
                return (
                    pedido.estado === 'Pendiente de Verificación' ||
                    pedido.estado === 'Pendiente de Validación de Pago' ||
                    pedido.estado === 'Pendiente de Validación'
                );
            if (filtroActivo === 'En Ruta') return pedido.estado === 'En Ruta de Reparto';
            if (filtroActivo === 'Entregados') return pedido.estado === 'Entregado';
            return true;
        });
    }, [pedidos, filtroActivo, busqueda]);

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
                        <Check className="w-3 h-3 text-emerald-600 stroke-[3]" /> Cancelado · Op: #{pedido.codigoOperacion || 'S/N'}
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
                    <Clock className="w-3 h-3 text-amber-600" /> Pendiente de Validación
                </span>
            );
        }
        return (
            <span className="text-[11px] text-slate-500 font-medium">
                Efectivo en entrega
            </span>
        );
    };

    const chipsFiltro = [
        { label: 'Todos', valor: 'Todos' },
        { label: 'Pendientes', valor: 'Pendientes' },
        { label: 'En Ruta', valor: 'En Ruta' },
        { label: 'Entregados', valor: 'Entregados' }
    ];

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            {/* Header del Historial */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                        Historial de Pedidos
                    </h1>
                    <p className="text-sm text-slate-500 font-normal mt-1">
                        Consulta el estado de despacho en tiempo real de tus pedidos de bidones 20L.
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

            {/* Barra de Controles: Filtros y Búsqueda */}
            <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] flex flex-col md:flex-row items-center justify-between gap-4">
                {/* Chips de Filtro */}
                <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-1 flex items-center gap-1.5">
                        <Filter className="w-3.5 h-3.5" />
                        Filtrar:
                    </span>
                    {chipsFiltro.map((chip) => (
                        <button
                            key={chip.valor}
                            onClick={() => setFiltroActivo(chip.valor)}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0 ${
                                filtroActivo === chip.valor
                                    ? 'bg-gradient-to-r from-sky-600 to-blue-600 text-white shadow-md shadow-sky-600/25 scale-[1.02]'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900 border border-slate-200'
                            }`}
                        >
                            {chip.label}
                        </button>
                    ))}
                </div>

                {/* Input Búsqueda */}
                <div className="relative w-full md:w-72">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        placeholder="Buscar por código (#SL-XXXX)..."
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 font-normal text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                    />
                </div>
            </div>

            {/* Vista Desktop: Tabla */}
            <div className="hidden md:block bg-white rounded-3xl border border-slate-200/90 shadow-[0_4px_24px_-4px_rgba(15,23,42,0.06)] overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-slate-700">
                        <thead className="bg-slate-50 text-xs uppercase font-semibold tracking-wider text-slate-500 border-b border-slate-200">
                            <tr>
                                <th className="px-6 py-4">N° Pedido</th>
                                <th className="px-6 py-4">Fecha de Solicitud</th>
                                <th className="px-6 py-4">Cantidad</th>
                                <th className="px-6 py-4">Envases Comprados</th>
                                <th className="px-6 py-4">Total (S/.)</th>
                                <th className="px-6 py-4">Método de Pago</th>
                                <th className="px-6 py-4">Estado</th>
                                <th className="px-6 py-4 text-right">Acción</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {pedidosFiltrados.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="px-6 py-12 text-center text-slate-500 text-sm font-normal">
                                        No se encontraron pedidos con los filtros aplicados.
                                    </td>
                                </tr>
                            ) : (
                                pedidosFiltrados.map((pedido) => (
                                    <tr key={pedido.id} className="hover:bg-slate-50/70 transition-colors duration-150">
                                        <td className="px-6 py-4">
                                            <span className="font-bold text-slate-900 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg text-xs font-mono shadow-2xs">
                                                {pedido.codigo}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-slate-500 text-xs font-normal">
                                            {pedido.fecha}
                                        </td>
                                        <td className="px-6 py-4 font-bold text-slate-900">
                                            {pedido.cantidad} bidones
                                        </td>
                                        <td className="px-6 py-4 text-xs">
                                            {pedido.envasesComprados > 0 ? (
                                                <span className="font-semibold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200">
                                                    +{pedido.envasesComprados} nuevos
                                                </span>
                                            ) : (
                                                <span className="text-slate-500 font-medium">Canje 1x1</span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`font-black text-base ${
                                                esYapePagado(pedido) || pedido.estadoPago === 'Cancelado' || pedido.estadoPago === 'Cancelado Contra Entrega'
                                                    ? 'text-emerald-600'
                                                    : 'text-slate-800'
                                            }`}>
                                                S/. {pedido.total.toFixed(2)}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="text-xs font-semibold text-slate-800">
                                                {pedido.metodoPago}
                                            </div>
                                            <div className="mt-1">
                                                {getEstadoPagoBadge(pedido)}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            {getEstadoBadge(pedido.estado)}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <a
                                                href={`https://wa.me/51942909367?text=${encodeURIComponent(
                                                    pedido.metodoPago === 'Yape / Transferencia' && pedido.estadoPago !== 'Cancelado (Pagado)'
                                                        ? `Hola StarLife, adjunto mi comprobante de pago Yape por S/. ${pedido.total.toFixed(2)} para mi pedido ${pedido.codigo}. Razón Social: Bodega San Martín. Por favor validen el pago para marcar como CANCELADO.`
                                                        : `Hola StarLife, deseo información sobre el estado de mi pedido ${pedido.codigo}`
                                                )}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-emerald-800 bg-emerald-100 hover:bg-emerald-600 hover:text-white border border-emerald-300 hover:border-transparent shadow-2xs hover:shadow-md transition-all duration-200 cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0 group"
                                            >
                                                <MessageCircle className="w-3.5 h-3.5 text-emerald-700 group-hover:text-white transition-colors duration-200 group-hover:scale-110" />
                                                <span>
                                                    {pedido.metodoPago === 'Yape / Transferencia' && pedido.estadoPago !== 'Cancelado (Pagado)'
                                                        ? 'Enviar Voucher'
                                                        : 'WhatsApp'}
                                                </span>
                                            </a>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Vista Móvil: Tarjetas individuales (evita scroll horizontal) */}
            <div className="md:hidden space-y-4">
                {pedidosFiltrados.length === 0 ? (
                    <div className="bg-white rounded-3xl p-8 text-center text-slate-500 text-sm border border-slate-200 font-normal">
                        No se encontraron pedidos con los filtros aplicados.
                    </div>
                ) : (
                    pedidosFiltrados.map((pedido) => (
                        <div
                            key={pedido.id}
                            className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] space-y-3 hover:border-sky-400 transition-all duration-200"
                        >
                            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                                <span className="text-base font-bold text-slate-900 font-mono">
                                    {pedido.codigo}
                                </span>
                                <div>{getEstadoBadge(pedido.estado)}</div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-xs text-slate-700">
                                <div>
                                    <span className="text-slate-500 block text-[11px] font-medium uppercase tracking-wider">Fecha:</span>
                                    <span className="font-semibold text-slate-800">{pedido.fecha}</span>
                                </div>
                                <div>
                                    <span className="text-slate-500 block text-[11px] font-medium uppercase tracking-wider">Cantidad:</span>
                                    <span className="font-bold text-slate-900">
                                        {pedido.cantidad} bidones
                                    </span>
                                </div>
                                <div>
                                    <span className="text-slate-500 block text-[11px] font-medium uppercase tracking-wider">Pago:</span>
                                    <span className="font-semibold text-slate-800">{pedido.metodoPago}</span>
                                    <div className="mt-1">{getEstadoPagoBadge(pedido)}</div>
                                </div>
                                <div>
                                    <span className="text-slate-500 block text-[11px] font-medium uppercase tracking-wider">Total:</span>
                                    <span className={`font-black text-base ${
                                        esYapePagado(pedido) || pedido.estadoPago === 'Cancelado' || pedido.estadoPago === 'Cancelado Contra Entrega'
                                            ? 'text-emerald-600'
                                            : 'text-sky-700'
                                    }`}>
                                        S/. {pedido.total.toFixed(2)}
                                    </span>
                                </div>
                            </div>

                            {pedido.envasesComprados > 0 && (
                                <div className="text-xs text-amber-800 bg-amber-50 p-2.5 rounded-xl border border-amber-200 font-medium">
                                    +{pedido.envasesComprados} envases físicos nuevos comprados
                                </div>
                            )}

                            <div className="pt-2">
                                <a
                                    href={`https://wa.me/51942909367?text=${encodeURIComponent(
                                        pedido.metodoPago === 'Yape / Transferencia' && pedido.estadoPago !== 'Cancelado (Pagado)'
                                            ? `Hola StarLife, adjunto mi comprobante de pago Yape por S/. ${pedido.total.toFixed(2)} para mi pedido ${pedido.codigo}. Razón Social: Bodega San Martín. Por favor validen el pago para marcar como CANCELADO.`
                                            : `Hola StarLife, deseo información sobre el estado de mi pedido ${pedido.codigo}`
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-emerald-800 bg-emerald-100 hover:bg-emerald-600 hover:text-white border border-emerald-300 flex items-center justify-center gap-2 transition-all duration-200 shadow-2xs hover:shadow-md transform hover:-translate-y-0.5 active:translate-y-0"
                                >
                                    <MessageCircle className="w-4 h-4" />
                                    <span>
                                        {pedido.metodoPago === 'Yape / Transferencia' && pedido.estadoPago !== 'Cancelado (Pagado)'
                                            ? 'Enviar Comprobante por WhatsApp'
                                            : 'Consultar por WhatsApp'}
                                    </span>
                                </a>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
