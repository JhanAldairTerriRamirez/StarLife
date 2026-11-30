import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/**
 * Visor modal ligero para inspeccionar capturas de pago sin salir de la página.
 */
export default function CapturaModal({ captura, onClose }) {
    useEffect(() => {
        if (!captura) return;
        const handleKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [captura, onClose]);

    if (!captura?.url || typeof document === 'undefined') return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6 bg-slate-950/70 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-label="Comprobante de pago"
            onClick={onClose}
        >
            <div
                className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            Comprobante {captura.codigo || ''}
                        </p>
                        {captura.codigoOperacion && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                                Operación #{captura.codigoOperacion}
                            </p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Cerrar vista de comprobante"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-slate-950/50 flex items-center justify-center">
                    <img
                        src={captura.url}
                        alt={`Captura de pago ${captura.codigo || ''}`}
                        className="max-h-[72vh] w-auto max-w-full rounded-xl object-contain bg-white border border-slate-200/80 dark:border-slate-800 shadow-xs"
                    />
                </div>
            </div>
        </div>,
        document.body
    );
}
