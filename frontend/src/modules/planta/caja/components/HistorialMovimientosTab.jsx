import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { formatearSoles } from '../../../../utils/formatters';

export default function HistorialMovimientosTab({
    movimientosBackend = null,
    pedidos = [],
    gastos = [],
    choferes = []
}) {
    const [filtroTipo, setFiltroTipo] = useState('todos'); // 'todos' | 'digital' | 'efectivo' | 'egreso'
    const [busqueda, setBusqueda] = useState('');

    const movimientos = Array.isArray(movimientosBackend)
        ? movimientosBackend
        : [
        ...pedidos
            .filter((p) => p.estadoPago === 'Cancelado' || p.codigoOperacion)
            .map((p) => ({
                id: `mov-ped-${p.id || p.codigo}`,
                tipo: 'digital',
                titulo: `Cobro Yape: ${p.negocio || p.encargado || 'Cliente'}`,
                subtitulo: `Pedido ${p.codigo} · Op #${p.codigoOperacion || 'S/N'}`,
                fecha: p.fechaValidacionPago || p.fecha || 'Hoy',
                monto: Number(p.total) || 0,
                esIngreso: true
            })),
        ...choferes
            .filter((ch) => ch.estado === 'LIQUIDADO')
            .map((ch) => ({
                id: `mov-ch-${ch.id}`,
                tipo: 'efectivo',
                titulo: `Liquidación: ${ch.nombre}`,
                subtitulo: `${ch.unidad} (${ch.pedidosEntregados} entregas)`,
                fecha: 'Hoy (Tarde)',
                monto: Number(ch.efectivoRecaudado) || 0,
                esIngreso: true
            })),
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
        <div className="space-y-3">
            <div className="border border-slate-200 rounded-lg bg-white overflow-hidden">
                <div className="p-3 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-medium border border-slate-200/80 shadow-2xs">
                        {['todos', 'digital', 'efectivo', 'egreso'].map((tipo) => (
                            <button
                                key={tipo}
                                type="button"
                                onClick={() => setFiltroTipo(tipo)}
                                className={`px-3 py-1 rounded-md transition-all cursor-pointer capitalize ${
                                    filtroTipo === tipo
                                        ? 'bg-white text-slate-900 font-semibold shadow-xs border border-slate-200/80'
                                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                                }`}
                            >
                                {tipo}
                            </button>
                        ))}
                    </div>

                    <div className="relative w-full sm:w-64">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            type="text"
                            placeholder="Buscar movimiento..."
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                            className="w-full pl-8 pr-3 py-1.5 rounded-md border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-700/20 focus:border-sky-700 shadow-2xs transition-all bg-white"
                        />
                    </div>
                </div>

                <div className="divide-y divide-slate-200">
                    {filtrados.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-500">
                            No se encontraron transacciones con este criterio. Sin movimientos registrados.
                        </div>
                    ) : (
                        filtrados.map((item) => (
                            <div
                                key={item.id}
                                className="p-3 flex items-center justify-between gap-3 hover:bg-slate-50/70"
                            >
                                <div className="min-w-0">
                                    <h4 className="text-sm font-semibold text-slate-900 truncate">
                                        {item.titulo}
                                    </h4>
                                    <span className="text-xs text-slate-500 block mt-0.5">
                                        {item.subtitulo} · {item.fecha}
                                    </span>
                                </div>

                                <div className="text-right shrink-0">
                                    <span
                                        className={`text-sm font-sans font-semibold tabular-nums block ${
                                            item.esIngreso ? 'text-slate-900' : 'text-slate-700'
                                        }`}
                                    >
                                        {item.esIngreso ? '+' : '-'}{formatearSoles(item.monto)}
                                    </span>
                                    <span className="text-xs text-slate-500 uppercase tracking-wide font-medium">
                                        {item.tipo}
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
