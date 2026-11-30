import React from 'react';

/**
 * MasterDetailView: Layout Split-View optimizado para pantallas industriales.
 * Utilizado en Caja (vouchers Yape 360px + visor 1:1) y Clientes (directorio + ficha 420px).
 * 
 * Props:
 * - masterWidth: Clase de ancho para el panel izquierdo (defecto: 'lg:w-[360px]')
 * - masterContent: Nodo React con la cola de trabajo o lista navegable
 * - detailContent: Nodo React con el visor amplio de inspección
 * - bottomActions: Nodo React opcional con la barra inferior fija de acciones primarias
 */
export default function MasterDetailView({
    masterWidth = "lg:w-[360px]",
    masterContent,
    detailContent,
    bottomActions = null,
    className = ""
}) {
    return (
        <div className={`flex flex-col lg:flex-row w-full h-[calc(100vh-10rem)] min-h-[560px] border border-slate-200 rounded-lg overflow-hidden bg-white shadow-2xs ${className}`}>
            {/* Panel Maestro Izquierdo (360px fijo en desktop) */}
            <aside 
                className={`w-full ${masterWidth} shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 bg-white flex flex-col h-full overflow-hidden`}
                aria-label="Panel maestro de navegación"
            >
                <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                    {masterContent}
                </div>
            </aside>

            {/* Panel de Detalle Derecho (Flexible y scrolleable) */}
            <main className="flex-1 bg-slate-50 flex flex-col h-full overflow-hidden">
                {/* Cuerpo del Visor */}
                <div className="flex-1 overflow-y-auto p-4 md:p-6">
                    {detailContent}
                </div>

                {/* Barra Fija Inferior de Acciones de Confirmación */}
                {bottomActions && (
                    <div className="shrink-0 bg-white border-t border-slate-200 px-5 py-3 flex items-center justify-between gap-3">
                        {bottomActions}
                    </div>
                )}
            </main>
        </div>
    );
}
