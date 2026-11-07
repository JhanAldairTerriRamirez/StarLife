import React, { useMemo } from 'react';
import {
    Receipt,
    PlusCircle,
    FileText,
    TrendingUp,
    Inbox
} from 'lucide-react';
import { CATEGORIAS_GASTOS } from '../../../../utils/mockPedidos';

export default function GastosCajaChicaTab({
    gastos = [],
    totalGastosTurno = 0,
    onOpenModalGasto
}) {
    // Cálculo dinámico de la categoría principal (elimina card cableado a fuego)
    const categoriaPredominante = useMemo(() => {
        if (!gastos || gastos.length === 0) return null;

        const totalesPorCat = {};
        gastos.forEach((g) => {
            const catId = g.categoriaId || 'otro';
            totalesPorCat[catId] = (totalesPorCat[catId] || 0) + (Number(g.monto) || 0);
        });

        let catMaxId = null;
        let maxMonto = -1;
        Object.entries(totalesPorCat).forEach(([id, monto]) => {
            if (monto > maxMonto) {
                maxMonto = monto;
                catMaxId = id;
            }
        });

        const catInfo = CATEGORIAS_GASTOS.find((c) => c.id === catMaxId);
        return {
            nombre: catInfo?.nombre || 'Gasto Operativo',
            icono: catInfo?.icono || '📋',
            montoTotal: maxMonto
        };
    }, [gastos]);

    return (
        <div className="space-y-4 sm:space-y-5">
            {/* Header del Tab */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                        Caja Chica y Gastos Operativos (Paid Out)
                    </h2>
                    <p className="text-xs text-slate-600 font-medium">
                        Registro de retiros de efectivo de la gaveta para compras de emergencia, combustible o viáticos.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={onOpenModalGasto}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl font-bold text-xs text-white bg-amber-700 hover:bg-amber-800 active:scale-[0.98] transition flex items-center justify-center gap-2 cursor-pointer shadow-2xs self-start sm:self-auto shrink-0"
                >
                    <PlusCircle className="w-4 h-4 shrink-0" />
                    <span>- Registrar Nuevo Egreso</span>
                </button>
            </div>

            {/* Resumen Dinámico de Egresos (3 Tarjetas Vivas sin Mock Hardcoded) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
                <div className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block">
                        Total Egresos Registrados
                    </span>
                    <span className="font-mono tabular-nums text-2xl sm:text-3xl font-black text-amber-800 block mt-1 truncate">
                        S/ {totalGastosTurno.toFixed(2)}
                    </span>
                    <span className="text-xs text-slate-500 font-medium mt-1 block">
                        Deducido del saldo en gaveta
                    </span>
                </div>

                <div className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block">
                        Número de Operaciones
                    </span>
                    <span className="font-mono tabular-nums text-2xl sm:text-3xl font-black text-slate-900 block mt-1 truncate">
                        {gastos.length} comprobantes
                    </span>
                    <span className="text-xs text-slate-500 font-medium mt-1 block">
                        Soportados con boletas o vales
                    </span>
                </div>

                <div className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block">
                        Mayor Rubro de Egreso
                    </span>
                    <span className="text-lg sm:text-xl font-black text-slate-900 block mt-1 truncate">
                        {categoriaPredominante
                            ? `${categoriaPredominante.icono} ${categoriaPredominante.nombre}`
                            : 'Sin egresos'}
                    </span>
                    <span className="text-xs text-slate-500 font-medium mt-1 block truncate">
                        {categoriaPredominante
                            ? `S/ ${categoriaPredominante.montoTotal.toFixed(2)} acumulados`
                            : 'Gaveta física intacta'}
                    </span>
                </div>
            </div>

            {/* Tabla de Gastos con Empty State y Contención Break-UI */}
            <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm text-slate-800">
                        <thead className="bg-slate-50 text-[11px] uppercase font-bold tracking-wider text-slate-600 border-b border-slate-200">
                            <tr>
                                <th scope="col" className="px-4 sm:px-5 py-3.5 whitespace-nowrap">Fecha</th>
                                <th scope="col" className="px-4 sm:px-5 py-3.5 whitespace-nowrap">Categoría</th>
                                <th scope="col" className="px-4 sm:px-5 py-3.5">Descripción / Concepto</th>
                                <th scope="col" className="px-4 sm:px-5 py-3.5 whitespace-nowrap">Comprobante</th>
                                <th scope="col" className="px-4 sm:px-5 py-3.5 text-right whitespace-nowrap">Monto Retirado</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {gastos.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="text-center py-10 px-4">
                                        <div className="max-w-xs mx-auto space-y-2">
                                            <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                                                <Inbox className="w-5 h-5" />
                                            </div>
                                            <p className="text-xs font-bold text-slate-800">
                                                No hay egresos registrados en este turno
                                            </p>
                                            <p className="text-[11px] text-slate-600 font-medium">
                                                Usa el botón de arriba si necesitas registrar un retiro de caja chica.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                gastos.map((gasto) => {
                                    const cat = CATEGORIAS_GASTOS.find((c) => c.id === gasto.categoriaId);

                                    return (
                                        <tr key={gasto.id} className="hover:bg-slate-50/80 transition-colors">
                                            <td className="px-4 sm:px-5 py-3.5 font-medium text-slate-600 whitespace-nowrap">
                                                {gasto.fecha || 'Hoy'}
                                            </td>
                                            <td className="px-4 sm:px-5 py-3.5 whitespace-nowrap">
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200/60">
                                                    <span>{cat?.icono || '📋'}</span>
                                                    <span>{cat?.nombre || 'Gasto General'}</span>
                                                </span>
                                            </td>
                                            <td className="px-4 sm:px-5 py-3.5 font-semibold text-slate-900 max-w-xs md:max-w-md break-words">
                                                {gasto.descripcion}
                                            </td>
                                            <td className="px-4 sm:px-5 py-3.5 text-xs text-slate-600 font-mono tabular-nums whitespace-nowrap">
                                                {gasto.comprobante || 'Vale Interno'}
                                            </td>
                                            <td className="px-4 sm:px-5 py-3.5 text-right font-mono tabular-nums font-black text-amber-800 text-sm whitespace-nowrap">
                                                -S/ {(Number(gasto.monto) || 0).toFixed(2)}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
