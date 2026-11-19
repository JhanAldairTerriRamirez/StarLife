/**
 * Utilitarios canónicos de formateo para el Portal de Planta de StarLife S.A.C.
 * Estricto cumplimiento de docs/04-ui-tokens-y-componentes.md:
 * - Sin fuentes monoespaciadas: las cifras usan tabular-nums.
 * - Formato de moneda peruana (PEN -> S/).
 * - Formato de conteos enteros con separador de miles.
 */

/**
 * Formatea un monto numérico en formato monetario peruano estándar (ej. S/ 1,480.00).
 * Siempre genera 2 decimales y separador de miles por coma.
 * @param {number|string} monto
 * @returns {string}
 */
export const formatearSoles = (monto) => {
    const numero = typeof monto === 'number' ? monto : parseFloat(monto) || 0;
    return new Intl.NumberFormat('es-PE', {
        style: 'currency',
        currency: 'PEN',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(numero).replace('PEN', 'S/');
};

/**
 * Formatea cantidades enteras de bidones o inventario (ej. 1,250 un.).
 * Separador de miles por coma, sin decimales.
 * @param {number|string} cantidad
 * @returns {string}
 */
export const formatearConteo = (cantidad) => {
    const numero = typeof cantidad === 'number' ? cantidad : parseInt(cantidad, 10) || 0;
    return new Intl.NumberFormat('es-PE', {
        maximumFractionDigits: 0,
    }).format(numero);
};

/**
 * Formatea una fecha en formato corto estándar de planta (ej. 19 nov 2026).
 * @param {Date|string|number} fecha
 * @returns {string}
 */
export const formatearFechaCorta = (fecha) => {
    if (!fecha) return '—';
    const d = new Date(fecha);
    if (isNaN(d.getTime())) return String(fecha);
    return d.toLocaleDateString('es-PE', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
};

/**
 * Formatea la hora en formato 24h estándar (ej. 15:30).
 * @param {Date|string|number} fecha
 * @returns {string}
 */
export const formatearHora = (fecha) => {
    if (!fecha) return '—';
    const d = new Date(fecha);
    if (isNaN(d.getTime())) return String(fecha);
    return d.toLocaleTimeString('es-PE', {
        hour: '2-digit',
        minute: '2-digit'
    });
};
