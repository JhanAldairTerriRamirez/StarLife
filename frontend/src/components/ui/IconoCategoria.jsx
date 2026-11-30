import React from 'react';
import { FIGMA_ICONS } from '../../assets/figma';

/**
 * Mapa Canónico de Categorías a Iconos SVG originales exportados de Figma (Cero emojis).
 */
export const MAPA_ICONOS_SLATE = {
    gasolina: FIGMA_ICONS.catGasolinaSlate,
    luz: FIGMA_ICONS.catLuzSlate,
    sueldos: FIGMA_ICONS.catSueldosSlate,
    insumos: FIGMA_ICONS.catInsumosSlate,
    bidones_nuevos: FIGMA_ICONS.catBidonesSlate,
    mantenimiento: FIGMA_ICONS.catMantenimientoSlate,
    otro: FIGMA_ICONS.catOtroSlate,
};

export const MAPA_ICONOS_DARK = {
    gasolina: FIGMA_ICONS.catGasolinaDark,
    luz: FIGMA_ICONS.catLuzDark,
    sueldos: FIGMA_ICONS.catSueldosDark,
    insumos: FIGMA_ICONS.catInsumosDark,
    bidones_nuevos: FIGMA_ICONS.catBidonesDark,
    mantenimiento: FIGMA_ICONS.catMantenimientoDark,
    otro: FIGMA_ICONS.catOtroDark,
};

/**
 * IconoCategoria: Renderiza el icono SVG original exportado desde Figma para cada categoría de gasto.
 */
export default function IconoCategoria({ categoriaId, tone = 'slate', className = 'w-3.5 h-3.5' }) {
    const mapa = tone === 'dark' ? MAPA_ICONOS_DARK : MAPA_ICONOS_SLATE;
    const src = mapa[categoriaId] || mapa.otro;
    return <img src={src} alt="" className={`shrink-0 ${className}`} aria-hidden="true" />;
}
