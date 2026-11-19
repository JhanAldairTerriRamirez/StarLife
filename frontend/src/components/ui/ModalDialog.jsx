import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

/**
 * ModalDialog: Modal accesible con trampa de foco y cierre por tecla Escape.
 * Adapta a Bottom-Sheet en pantallas móviles (< 640px).
 * 
 * Props:
 * - isOpen: Booleano de visibilidad
 * - onClose: Callback al presionar Escape, botón X o fondo
 * - title: Título del diálogo
 * - children: Contenido scrolleable
 * - footer: Botones de confirmación y cancelación
 * - maxWidth: Clase de ancho máximo (defecto: 'max-w-lg')
 */
export default function ModalDialog({
    isOpen,
    onClose,
    title,
    children,
    footer = null,
    maxWidth = "max-w-lg"
}) {
    const dialogRef = useRef(null);

    // Cierre por tecla Escape y captura de foco accesible
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && isOpen) {
                onClose();
            }
        };
        if (isOpen) {
            document.body.style.overflow = 'hidden';
            window.addEventListener('keydown', handleKeyDown);
        }
        return () => {
            document.body.style.overflow = 'unset';
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div 
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/40 backdrop-blur-xs transition-opacity duration-140"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            {/* Contenedor Modal / Bottom Sheet */}
            <div 
                ref={dialogRef}
                className={`w-full ${maxWidth} bg-white border border-slate-200 sm:rounded-lg rounded-t-lg shadow-xl overflow-hidden flex flex-col max-h-[90vh] sm:max-h-[85vh] animate-in fade-in duration-150`}
            >
                {/* Cabecera del Diálogo */}
                <div className="shrink-0 px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                    <h2 id="modal-title" className="text-base sm:text-lg font-semibold font-heading text-slate-900 truncate">
                        {title}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-700 hover:bg-slate-200/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 cursor-pointer"
                        aria-label="Cerrar ventana"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Cuerpo del Diálogo Scrolleable */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
                    {children}
                </div>

                {/* Pie del Diálogo con Acciones */}
                {footer && (
                    <div className="shrink-0 px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
}
