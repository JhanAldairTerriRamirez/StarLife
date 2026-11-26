import React from 'react';

/**
 * SkeletonSeccionPlanta: Esqueleto visual geométrico para evitar saltos de layout (CLS = 0)
 * mientras se cargan perezosamente las secciones de Planta.
 */
export default function SkeletonSeccionPlanta({ seccion = "planta" }) {
    return (
        <div className="space-y-5 animate-pulse" aria-busy="true" aria-label={`Cargando sección ${seccion}`}>
            {/* Esqueleto de Franja de Métricas */}
            <div className="w-full h-24 bg-slate-200/80 rounded-lg border border-slate-200" />

            {/* Esqueleto de Barra de Herramientas */}
            <div className="flex items-center justify-between gap-4">
                <div className="w-64 h-9 bg-slate-200/80 rounded-lg" />
                <div className="w-32 h-9 bg-slate-200/80 rounded-lg" />
            </div>

            {/* Esqueleto de Contenedor de Tabla o Panel Principal */}
            <div className="w-full h-[450px] bg-white rounded-lg border border-slate-200 p-4 space-y-3">
                <div className="w-full h-8 bg-slate-100 rounded-md" />
                <div className="w-full h-12 bg-slate-50 rounded-md" />
                <div className="w-full h-12 bg-slate-50 rounded-md" />
                <div className="w-full h-12 bg-slate-50 rounded-md" />
                <div className="w-full h-12 bg-slate-50 rounded-md" />
                <div className="w-full h-12 bg-slate-50 rounded-md" />
            </div>
        </div>
    );
}
