// Utilidades puras: no consultan la base de datos ni modifican registros.
export const ESTADOS_POR_VALIDAR = ['Pendiente', 'Observado'];

export function seleccionarPagoDigital(pagos, metodosDigitales, estados) {
    if (!Array.isArray(pagos)) return null;
    const candidatos = pagos.filter(p =>
        metodosDigitales.includes(p.metodo_pago) && estados.includes(p.estado_pago)
    );
    // Si hay varios comprobantes candidatos no es seguro elegir el primero arbitrariamente.
    return candidatos.length === 1 ? candidatos[0] : null;
}

export function colocarPagoPrimero(pedido, metodosDigitales, estados) {
    const pagos = Array.isArray(pedido.pago) ? pedido.pago : [];
    const elegido = seleccionarPagoDigital(pagos, metodosDigitales, estados);
    if (!elegido) return pedido;
    return { ...pedido, pago: [elegido, ...pagos.filter(p => p.id_pago !== elegido.id_pago)] };
}
