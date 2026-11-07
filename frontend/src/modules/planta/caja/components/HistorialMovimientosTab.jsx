import React, { useState } from 'react';
import {
    Search,
    ArrowUpRight,
    ArrowDownLeft,
    Smartphone,
    DollarSign,
    Receipt,
    X,
    Inbox
} from 'lucide-react';

export default function HistorialMovimientosTab({
    pedidos = [],
    gastos = [],
    choferes = []
}) {
    const [filtroTipo, setFiltroTipo] = useState('todos'); // 'todos' | 'digital' | 'efectivo' | 'egreso'
    const [busqueda, setBusqueda] = useState('');

    // Construir lista unificada de movimientos
    const movimientos = [
        // Pagos validados Yape
        ...pedidos
            .filter((p) => p.estadoPago === 'Cancelado' || p.codigoOperacion)
            .map((p) => ({
                id: `mov-ped-${p.id || p.codigo}`,
                tipo: 'digital',
                titulo: `Cobro Digital: ${p.negocio || 'Cliente'}`,
                subtitulo: `Pedido ${p.codigo} · OP #${p.codigoOperacion || 'S/N'}`,
                fecha: p.fechaValidacionPago || p.fecha || 'Hoy',
                monto: Number(p.total) || 0,
                esIngreso: true
            })),
        // Liquidaciones de choferes
        ...choferes
            .filter((ch) => ch.estado === 'LIQUIDADO')
            .map((ch) => ({
                id: `mov-ch-${ch.id}`,
                tipo: 'efectivo',
                titulo: `Liquidación Chofer: ${ch.nombre}`,
                subtitulo: `${ch.unidad} (${ch.pedidosEntregados} entregas en ruta)`,
                fecha: 'Hoy',
                monto: Number(ch.efectivoRecaudado) || 0,
                esIngreso: true
            })),
        // Egresos caja chica
        ...gastos.map((g) => ({
            id: `mov-gas-${g.id}`,
            tipo: 'egreso',
            titulo: `Egreso: ${g.descripcion}`,
            subtitulo: `Comprobante: ${g.comprobante || 'Vale Interno'}`,
            fecha: g.fecha || 'Hoy',
            monto: Number(g.monto) || 0,
            esIngreso: false
        }))
    ];

    const filtrados = movimientos.filter((m) => {
        if (filtroTipo !== 'todos' && m.tipo !== filtroTipo) return false;
        if (!busqueda.trim()) return true;
        const q = busqueda.toLowerCase().trim();
        return (
            m.titulo.toLowerCase().includes(q) ||
            m.subtitulo.toLowerCase().includes(q)
        );
    });

    return (
        <div className="space-y-4 sm:space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                        Historial y Auditoría de Movimientos
                    </h2>
                    <p className="text-xs text-slate-600 font-medium">
                        Libro de caja unificado de todas las entradas y salidas financieras registradas durante el turno.
                    </p>
                </div>

                {/* Buscador Rápido */}
                <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                        type="text"
                        placeholder="Buscar por cliente, OP o motivo..."
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        className="min-h-[44px] w-full pl-9 pr-9 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition"
                    />
                    {busqueda && (
                        <button
                            type="button"
                            onClick={() => setBusqueda('')}
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center absolute right-0 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 transition cursor-pointer"
                            aria-label="Limpiar búsqueda"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>

            {/* Filtros por Categoría (Touch Friendly >= 44px) */}
            <div className="flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    onClick={() => setFiltroTipo('todos')}
                    className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer select-none ${
                        filtroTipo === 'todos'
                            ? 'bg-slate-900 text-white shadow-2xs'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200/60'
                    }`}
                >
                    Todos ({movimientos.length})
                </button>
                <button
                    type="button"
                    onClick={() => setFiltroTipo('digital')}
                    className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 select-none ${
                        filtroTipo === 'digital'
                            ? 'bg-purple-800 text-white shadow-2xs'
                            : 'bg-purple-50 text-purple-900 hover:bg-purple-100 border border-purple-200/80'
                    }`}
                >
                    <Smartphone className="w-4 h-4 shrink-0" />
                    <span>Digitales (Yape/Plin)</span>
                </button>
                <button
                    type="button"
                    onClick={() => setFiltroTipo('efectivo')}
                    className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 select-none ${
                        filtroTipo === 'efectivo'
                            ? 'bg-emerald-800 text-white shadow-2xs'
                            : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 border border-emerald-200/80'
                    }`}
                >
                    <DollarSign className="w-4 h-4 shrink-0" />
                    <span>Efectivo Choferes</span>
                </button>
                <button
                    type="button"
                    onClick={() => setFiltroTipo('egreso')}
                    className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 select-none ${
                        filtroTipo === 'egreso'
                            ? 'bg-amber-800 text-white shadow-2xs'
                            : 'bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200/80'
                    }`}
                >
                    <Receipt className="w-4 h-4 shrink-0" />
                    <span>Egresos Caja Chica</span>
                </button>
            </div>

            {/* Lista de Movimientos con Protección Break-UI */}
            <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
                <div className="divide-y divide-slate-100">
                    {filtrados.length === 0 ? (
                        <div className="p-8 sm:p-12 text-center space-y-3">
                            <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                                <Inbox className="w-5 h-5" />
                            </div>
                            <p className="text-xs font-bold text-slate-800">
                                No se encontraron transacciones con este criterio
                            </p>
                            <p className="text-[11px] text-slate-600 font-medium">
                                Intenta cambiar el filtro de tipo o borrar el término de búsqueda.
                            </p>
                            {(filtroTipo !== 'todos' || busqueda) && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setFiltroTipo('todos');
                                        setBusqueda('');
                                    }}
                                    className="min-h-[44px] px-4 py-2 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
                                >
                                    Restablecer Filtros
                                </button>
                            )}
                        </div>
                    ) : (
                        filtrados.map((item) => (
                            <div
                                key={item.id}
                                className="p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition"
                            >
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <div
                                        className={`w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center shrink-0 ${
                                            item.esIngreso
                                                ? item.tipo === 'digital'
                                                    ? 'bg-purple-100 text-purple-800'
                                                    : 'bg-emerald-100 text-emerald-800'
                                                : 'bg-amber-100 text-amber-800'
                                        }`}
                                    >
                                        {item.esIngreso ? (
                                            item.tipo === 'digital' ? (
                                                <Smartphone className="w-4 h-4 sm:w-5 sm:h-5" />
                                            ) : (
                                                <ArrowDownLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                                            )
                                        ) : (
                                            <ArrowUpRight className="w-4 h-4 sm:w-5 sm:h-5" />
                                        )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <h4 className="text-xs sm:text-sm font-black text-slate-900 truncate">
                                            {item.titulo}
                                        </h4>
                                        <p className="text-[11px] text-slate-600 font-medium mt-0.5 truncate">
                                            {item.subtitulo} • {item.fecha}
                                        </p>
                                    </div>
                                </div>

                                <div className="text-right shrink-0">
                                    <span
                                        className={`font-mono tabular-nums text-xs sm:text-sm font-black block ${
                                            item.esIngreso ? 'text-slate-900' : 'text-amber-800'
                                        }`}
                                    >
                                        {item.esIngreso ? '+S/' : '-S/'} {item.monto.toFixed(2)}
                                    </span>
                                    <span className="text-[10px] text-slate-500 block font-bold tracking-wider">
                                        {item.tipo.toUpperCase()}
                                    </span>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
