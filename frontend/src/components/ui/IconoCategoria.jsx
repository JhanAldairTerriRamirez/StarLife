import React from 'react';
import { 
    Fuel, 
    Lightbulb, 
    Users, 
    FlaskConical, 
    Package, 
    Wrench, 
    FileText 
} from 'lucide-react';

/**
 * Mapa Canónico de Categorías a Iconos Lucide React (Erradicación total de emojis).
 * Según docs/04-ui-tokens-y-componentes.md §5.
 */
export const MAPA_ICONOS_CATEGORIAS = {
    gasolina: Fuel,
    luz: Lightbulb,
    sueldos: Users,
    insumos: FlaskConical,
    bidones_nuevos: Package,
    mantenimiento: Wrench,
    otro: FileText,
};

/**
 * IconoCategoria: Renderiza el icono vectorial Lucide correspondiente a una categoría de gasto.
 * @param {string} categoriaId - ID de la categoría (ej: 'gasolina', 'luz')
 * @param {string} className - Clases Tailwind (por defecto 'w-4 h-4 text-slate-600')
 */
export default function IconoCategoria({ categoriaId, className = "w-4 h-4 text-slate-600" }) {
    const IconoComponente = MAPA_ICONOS_CATEGORIAS[categoriaId] || FileText;
    return <IconoComponente className={className} aria-hidden="true" />;
}
