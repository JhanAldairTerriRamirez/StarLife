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
 * Formatea cantidades enteras de bidones o inventario (ej. 1,250).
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
 * Formatea cantidades completas de bidones para tarjetas, textos y modales.
 * Cumple la regla de UI: Nunca abrevia a "un." y utiliza la palabra completa "bidones" o "bidón".
 * @param {number|string} cantidad
 * @param {boolean} conTexto - Si es true, añade "bidón" o "bidones".
 * @returns {string}
 */
export const formatearBidones = (cantidad, conTexto = true) => {
    const conteo = formatearConteo(cantidad);
    if (!conTexto) return conteo;
    const n = Math.abs(typeof cantidad === 'number' ? cantidad : parseInt(cantidad, 10) || 0);
    return `${conteo} ${n === 1 ? 'bidón' : 'bidones'}`;
};

/**
 * Formatea el impacto de un movimiento de inventario en los balances
 * según la convención contable patrimonial de StarLife:
 * - LLENADO: "Vacíos −50 → Llenos +50"
 * - DESPACHO: "Llenos −40 → Custodia +40"
 * - RETORNO_VACIOS: "Custodia −38 → Vacíos +38"
 * - MERMA: "Vacíos −1 → Mermas +1" (o "Custodia −1 → Mermas +1" si es en ruta)
 * - CUADRE: "Conteo verificado: 450 ✓"
 * @param {object} mov - Objeto de movimiento
 * @returns {{ texto: string, origen?: string, destino?: string, cantidad: string, isCuadre?: boolean }}
 */
export const formatearEfectoMovimiento = (mov) => {
    if (!mov) return { texto: '—', cantidad: '0' };
    const cant = Math.abs(typeof mov.cantidad === 'number' ? mov.cantidad : parseInt(mov.cantidad, 10) || 0);
    const cantFormateada = formatearConteo(cant);

    switch (mov.tipo) {
        case 'LLENADO':
            return {
                texto: `Vacíos −${cantFormateada} → Llenos +${cantFormateada}`,
                origen: 'Vacíos',
                destino: 'Llenos',
                cantidad: cantFormateada
            };
        case 'DESPACHO':
            return {
                texto: `Llenos −${cantFormateada} → Custodia +${cantFormateada}`,
                origen: 'Llenos',
                destino: 'Custodia',
                cantidad: cantFormateada
            };
        case 'RETORNO_VACIOS':
            return {
                texto: `Custodia −${cantFormateada} → Vacíos +${cantFormateada}`,
                origen: 'Custodia',
                destino: 'Vacíos',
                cantidad: cantFormateada
            };
        case 'MERMA': {
            const isRuta = mov.tipoOrigen === 'Ruta Reparto' || mov.tipoOrigen === 'ruta' || 
                           (mov.detalle && mov.detalle.toLowerCase().includes('ruta'));
            const origen = isRuta ? 'Custodia' : 'Vacíos';
            return {
                texto: `${origen} −${cantFormateada} → Mermas +${cantFormateada}`,
                origen,
                destino: 'Mermas',
                cantidad: cantFormateada
            };
        }
        case 'CUADRE':
            return {
                texto: `Conteo verificado: ${cantFormateada} ✓`,
                isCuadre: true,
                cantidad: cantFormateada
            };
        default:
            return {
                texto: cantFormateada,
                cantidad: cantFormateada
            };
    }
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

/**
 * Convierte una hora base HH:mm en un rango horario aproximado (ej. "08:00" -> "08:00 a 10:00").
 * @param {string|null|undefined} horaHHmm
 * @param {number} ventanaHoras
 * @returns {string}
 */
export const formatearRangoHorarioAproximado = (horaHHmm, ventanaHoras = 2) => {
    if (!horaHHmm) return '';
    const match = String(horaHHmm).trim().match(/^(\d{1,2}):(\d{2})/);
    if (!match) return String(horaHHmm);
    const hInicio = Number(match[1]);
    const min = match[2];
    const hFin = Math.min(23, hInicio + ventanaHoras);
    const fmt = (h) => `${String(h).padStart(2, '0')}:${min}`;
    return `${fmt(hInicio)} a ${fmt(hFin)}`;
};
