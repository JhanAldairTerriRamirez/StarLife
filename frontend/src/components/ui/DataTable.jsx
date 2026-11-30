import React from 'react';

/**
 * DataTable: Componente de tabla densa optimizado para operaciones de planta.
 * 
 * Props:
 * - columns: Array de { key, header, align?: 'left'|'center'|'right', isNumeric?: boolean, render?: (row) => node }
 * - data: Array de objetos
 * - selectedId: ID de la fila actualmente seleccionada (activa)
 * - onRowClick: Callback al hacer click en una fila
 * - emptyMessage: Texto a mostrar si data.length === 0
 * - rowIdKey: Propiedad clave única de cada fila (defecto: 'id')
 */
export default function DataTable({
    columns = [],
    data = [],
    selectedId = null,
    onRowClick = null,
    emptyMessage = "No hay registros disponibles.",
    rowIdKey = "id",
    className = ""
}) {
    return (
        <div className={`w-full overflow-hidden border border-slate-200 rounded-lg bg-white shadow-2xs ${className}`}>
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50 border-b border-slate-200">
                            {columns.map((col) => {
                                const isRight = col.align === 'right' || col.isNumeric;
                                const isCenter = col.align === 'center';
                                return (
                                    <th
                                        key={col.key}
                                        scope="col"
                                        className={`px-3.5 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-600 ${
                                            isRight ? 'text-right' : isCenter ? 'text-center' : 'text-left'
                                        }`}
                                    >
                                        {col.header}
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-sm">
                        {data.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={columns.length}
                                    className="px-4 py-8 text-center text-slate-500 font-medium text-xs sm:text-sm"
                                >
                                    {emptyMessage}
                                </td>
                            </tr>
                        ) : (
                            data.map((row) => {
                                const rowId = row[rowIdKey] || row.id || row.codigo;
                                const isSelected = selectedId && rowId === selectedId;
                                return (
                                    <tr
                                        key={rowId}
                                        onClick={() => onRowClick && onRowClick(row)}
                                        className={`transition-colors duration-140 ${
                                            isSelected
                                                ? 'bg-sky-50 text-slate-900 font-medium'
                                                : 'hover:bg-slate-50/80 text-slate-700'
                                        } ${onRowClick ? 'cursor-pointer' : ''}`}
                                    >
                                        {columns.map((col) => {
                                            const isRight = col.align === 'right' || col.isNumeric;
                                            const isCenter = col.align === 'center';
                                            const cellValue = col.render ? col.render(row) : row[col.key];

                                            return (
                                                <td
                                                    key={col.key}
                                                    className={`px-3.5 py-2.5 whitespace-nowrap text-sm ${
                                                        col.isNumeric ? 'font-sans font-semibold tabular-nums text-right' : ''
                                                    } ${isRight && !col.isNumeric ? 'text-right' : isCenter ? 'text-center' : 'text-left'}`}
                                                >
                                                    {cellValue}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
