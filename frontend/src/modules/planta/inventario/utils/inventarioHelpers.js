/**
 * Adaptadores de movimientos y balances para Control de Inventario en Planta.
 */

const TIPO_MOVIMIENTO_BD_A_UI = {
    'Ingreso por Llenado/Producción': 'LLENADO',
    'Salida a Ruta de Despacho': 'DESPACHO',
    'Retorno de Vacíos desde Ruta': 'RETORNO_VACIOS',
    'Baja Definitiva por Merma': 'MERMA',
    'Compra y Alta de Bidones Nuevos': 'ALTA_NUEVOS',
};

export function formatearFechaLimaCorta(fecha) {
    if (!fecha) return '—';
    const d = new Date(fecha);
    if (Number.isNaN(d.getTime())) return String(fecha);
    return d.toLocaleString('es-PE', {
        timeZone: 'America/Lima',
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
    });
}

/**
 * Normaliza un registro de movimiento_inventario para TablaHistorialInventario sin inventar columnas ausentes.
 */
export function normalizarMovimientoInventario(mov) {
    if (!mov) return null;
    if (mov.idMovimiento === undefined) return mov;

    const tipoUi = TIPO_MOVIMIENTO_BD_A_UI[mov.tipoMovimiento] || mov.tipoMovimiento;
    return {
        id: `bd-${mov.idMovimiento}`,
        esBackend: true,
        fecha: formatearFechaLimaCorta(mov.fechaMovimiento),
        tipo: tipoUi,
        tipoOriginal: mov.tipoMovimiento,
        detalle: `${mov.origenUbicacion} → ${mov.destinoUbicacion}`,
        responsable: 'Planta Central (BD)',
        cantidad: Number(mov.cantidadBidones || 0),
        origenUbicacion: mov.origenUbicacion,
        destinoUbicacion: mov.destinoUbicacion,
    };
}
