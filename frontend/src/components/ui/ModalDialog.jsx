import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import useFocusTrap from '../../hooks/useFocusTrap';
import { FIGMA_ICONS } from '../../assets/figma';

/**
 * ModalDialog: Modal accesible con trampa de foco y cierre por tecla Escape.
 * Adapta a Bottom-Sheet en pantallas móviles (< 640px).
 */
export default function ModalDialog({
    isOpen,
    onClose,
    title,
    children,
    footer = null,
    maxWidth = 'max-w-lg',
    roundedClass = 'sm:rounded-[8px] rounded-t-[8px]',
    headerClassName = 'px-[20px] py-[14px]',
    bodyClassName = 'p-[20px]',
    footerClassName = 'px-[20px] py-[14px]',
}) {
    const dialogRef = useRef(null);

    // Trampa de foco accesible (WCAG 2.1.2 y 2.4.3)
    useFocusTrap(dialogRef, isOpen);

    // Cierre por tecla Escape y bloqueo de scroll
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

    const modalContent = (
        <div
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[rgba(15,23,42,0.45)] backdrop-blur-[2px] transition-opacity duration-140"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div
                ref={dialogRef}
                className={`w-full ${maxWidth} bg-white border border-[#e2e8f0] ${roundedClass} shadow-[0px_20px_25px_-5px_rgba(0,0,0,0.1),0px_8px_10px_-6px_rgba(0,0,0,0.1)] overflow-hidden flex flex-col max-h-[90vh] sm:max-h-[85vh] animate-in fade-in duration-150`}
            >
                {/* Cabecera del Diálogo */}
                <div className={`shrink-0 ${headerClassName} border-b border-[#e2e8f0] flex items-center justify-between bg-[#f8fafc]`}>
                    <h2 id="modal-title" className="text-[16px] sm:text-[18px] leading-[28px] font-semibold font-heading tracking-[-0.4px] text-[#0f172a] truncate">
                        {title}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="size-[32px] rounded-[8px] flex items-center justify-center text-[#64748b] hover:text-[#0f172a] hover:bg-slate-200/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 cursor-pointer shrink-0"
                        aria-label="Cerrar ventana"
                    >
                        <img src={FIGMA_ICONS.closeDark} alt="" className="size-[16px]" aria-hidden="true" />
                    </button>
                </div>

                {/* Cuerpo del Diálogo Scrolleable */}
                <div className={`flex-1 overflow-y-auto ${bodyClassName} space-y-[16px]`}>
                    {children}
                </div>

                {/* Pie del Diálogo con Acciones */}
                {footer && (
                    <div className={`shrink-0 ${footerClassName} bg-[#f8fafc] border-t border-[#e2e8f0] flex items-center justify-end gap-[10px]`}>
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );

    if (typeof document !== 'undefined') {
        return createPortal(modalContent, document.body);
    }

    return modalContent;
}
