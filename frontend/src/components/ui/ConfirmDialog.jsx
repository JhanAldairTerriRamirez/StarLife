import React from 'react';
import { AlertTriangle, AlertCircle, HelpCircle } from 'lucide-react';
import ModalDialog from './ModalDialog';
import Button from './Button';

/**
 * ConfirmDialog: Diálogo modal accesible que sustituye a window.confirm() (WCAG 2.1).
 *
 * Props:
 * - isOpen: Booleano de visibilidad
 * - onClose: Callback al cancelar o cerrar
 * - onConfirm: Callback al confirmar la acción
 * - onCancel: Callback opcional específico de cancelación
 * - title: Título del diálogo (defecto: 'Confirmar acción')
 * - message: Descripción o mensaje de advertencia
 * - confirmLabel: Texto del botón de confirmación (defecto: 'Confirmar')
 * - cancelLabel: Texto del botón de cancelación (defecto: 'Cancelar')
 * - variant: 'primary' | 'danger' | 'warning' (defecto: 'primary')
 * - maxWidth: Ancho máximo modal (defecto: 'max-w-md')
 */
export default function ConfirmDialog({
    isOpen,
    onClose,
    onConfirm,
    onCancel,
    title = 'Confirmar acción',
    message,
    confirmLabel = 'Confirmar',
    cancelLabel = 'Cancelar',
    variant = 'primary',
    maxWidth = 'max-w-md'
}) {
    if (!isOpen) return null;

    const handleCancel = () => {
        if (onCancel) onCancel();
        else if (onClose) onClose();
    };

    const handleConfirm = () => {
        if (onConfirm) onConfirm();
    };

    const getIcon = () => {
        switch (variant) {
            case 'danger':
                return <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />;
            case 'warning':
                return <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />;
            default:
                return <HelpCircle className="w-5 h-5 text-sky-700 shrink-0" />;
        }
    };

    const footer = (
        <div className="flex items-center justify-end gap-2.5 w-full">
            <Button
                variant="secondary"
                onClick={handleCancel}
                className="cursor-pointer"
            >
                {cancelLabel}
            </Button>
            <Button
                variant={variant === 'danger' ? 'danger' : 'primary'}
                onClick={handleConfirm}
                autoFocus
                className="cursor-pointer"
            >
                {confirmLabel}
            </Button>
        </div>
    );

    return (
        <ModalDialog
            isOpen={isOpen}
            onClose={handleCancel}
            title={title}
            maxWidth={maxWidth}
            footer={footer}
        >
            <div className="flex items-start gap-3 py-1">
                <div className="p-2 rounded-lg bg-slate-100 border border-slate-200">
                    {getIcon()}
                </div>
                <div className="space-y-1 text-sm text-slate-700">
                    {typeof message === 'string' ? (
                        <p className="leading-relaxed">{message}</p>
                    ) : (
                        message
                    )}
                </div>
            </div>
        </ModalDialog>
    );
}

export { ConfirmDialog };
