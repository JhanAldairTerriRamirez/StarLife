import React from 'react';

/**
 * Selector unificado de hojas de ruta asignadas en la jornada.
 * Solo se muestra cuando el chofer tiene más de una ruta disponible.
 */
export default function SelectorRutaDia({
    rutas = [],
    idRutaActiva,
    onSeleccionarRuta,
    disabled = false,
}) {
    if (!rutas || rutas.length <= 1) return null;

    return (
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 mr-1">Tus rutas del día:</span>
            {rutas.map((r) => {
                const activa = r.idHojaRuta === idRutaActiva;
                return (
                    <button
                        key={r.idHojaRuta}
                        type="button"
                        disabled={disabled}
                        aria-pressed={activa}
                        onClick={() => {
                            if (!disabled) onSeleccionarRuta(r.idHojaRuta);
                        }}
                        className={`min-h-[36px] px-3 py-1.5 rounded-[8px] text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 disabled:opacity-60 disabled:cursor-not-allowed ${disabled ? '' : 'cursor-pointer'
                            } ${activa
                                ? 'bg-[#0369a1] text-white border-[#0369a1]'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                    >
                        {r.turnoDespacho} · {r.codigoRuta} ({r.estadoRuta})
                    </button>
                );
            })}
        </div>
    );
}
