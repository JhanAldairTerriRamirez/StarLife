import React, { useState } from 'react';
import { Loader2, Search } from 'lucide-react';
import { formatearSoles } from '../../../../utils/formatters';

export default function HistorialMovimientosTab({
    movimientos = [],
    loadingMovimientos = false
}) {
    const [filtroTipo, setFiltroTipo] = useState('todos'); // 'todos' | 'digital' | 'efectivo' | 'egreso'
    const [busqueda, setBusqueda] = useState('');

    const filtrados = movimientos.filter((m) => {
        if (filtroTipo !== 'todos' && m.tipo !== filtroTipo) return false;
        if (!busqueda.trim()) return true;
        const q = busqueda.toLowerCase().trim();
        return (
            (m.titulo && m.titulo.toLowerCase().includes(q)) ||
            (m.subtitulo && m.subtitulo.toLowerCase().includes(q))
        );
    });

    return (
        <div className="space-y-3">
            <div className="border border-[#dce5ef] rounded-[12px] bg-white overflow-hidden shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                <div className="p-[14px] border-b border-[#e2e8f0] bg-[#f8fafc] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-[999px] text-xs font-medium border border-slate-200/80 shadow-2xs overflow-x-auto">
                        {['todos', 'digital', 'efectivo', 'egreso'].map((tipo) => (
                            <button
                                key={tipo}
                                type="button"
                                onClick={() => setFiltroTipo(tipo)}
                                className={`px-3 py-1 rounded-[999px] transition-all cursor-pointer capitalize whitespace-nowrap ${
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
                            className="w-full h-8 pl-8 pr-3 rounded-[8px] border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-700/20 focus:border-sky-700 shadow-2xs transition-all bg-white"
                        />
                    </div>
                </div>

                <div className="divide-y divide-[#e2e8f0]">
                    {loadingMovimientos ? (
                        <div className="p-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                            <Loader2 className="w-4 h-4 animate-spin text-sky-700" />
                            <span>Consultando movimientos del turno...</span>
                        </div>
                    ) : filtrados.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-500">
                            No se encontraron transacciones con este criterio. Sin movimientos registrados.
                        </div>
                    ) : (
                        filtrados.map((item) => (
                            <div
                                key={item.id}
                                className="p-[14px] px-[16px] flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                            >
                                <div className="min-w-0">
                                    <h4 className="text-[13px] font-semibold text-[#0f172a] truncate">
                                        {item.titulo}
                                    </h4>
                                    <span className="text-[12px] text-[#64748b] block mt-0.5">
                                        {item.subtitulo} · {item.fecha}
                                    </span>
                                </div>

                                <div className="text-right shrink-0">
                                    <span
                                        className={`text-[14px] font-sans font-semibold tabular-nums block ${
                                            item.esIngreso ? 'text-[#047857]' : 'text-[#b45309]'
                                        }`}
                                    >
                                        {item.esIngreso ? '+' : '-'}{formatearSoles(item.monto)}
                                    </span>
                                    <span className="text-[11px] text-[#64748b] uppercase tracking-wide font-medium">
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
