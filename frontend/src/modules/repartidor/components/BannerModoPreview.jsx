import React from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import Button from '../../../components/ui/Button';

/**
 * Aviso homologado para modo vista previa local sin sesión CHOFER/ADMINISTRADOR
 * o sin conexión al backend /api/logistica.
 */
export default function BannerModoPreview({ motivoLocal, onReiniciar }) {
    return (
        <div className="bg-amber-50/90 border border-amber-200 rounded-[14px] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-amber-950">
            <div>
                <span className="font-bold">Vista previa local:</span>{' '}
                <span>{motivoLocal} Los cambios se guardan solo en este navegador.</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
                {typeof onReiniciar === 'function' && (
                    <Button variant="secondary" icon={RotateCcw} onClick={onReiniciar} minHeight="min-h-[38px]">
                        Reiniciar demo
                    </Button>
                )}
                <Link
                    to="/login"
                    className="inline-flex items-center justify-center min-h-[38px] px-3 rounded-[8px] bg-[#0369a1] text-white font-semibold hover:bg-sky-600 transition-colors"
                >
                    Ir a Login
                </Link>
            </div>
        </div>
    );
}
