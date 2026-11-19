export function validarAjusteParque(body) {
    const tipo = body?.tipo;
    const cantidad = body?.cantidad;
    const motivo = typeof body?.motivo === 'string' ? body.motivo.trim() : '';
    if (!['Alta', 'Baja'].includes(tipo)) {
        const e = new Error('Seleccione Alta o Baja.'); e.statusCode = 400; throw e;
    }
    if (!Number.isSafeInteger(cantidad) || cantidad < 1 || cantidad > 100000) {
        const e = new Error('La cantidad debe ser un entero positivo de hasta 100000.'); e.statusCode = 400; throw e;
    }
    if (motivo.length < 10 || motivo.length > 250) {
        const e = new Error('El motivo debe tener entre 10 y 250 caracteres.'); e.statusCode = 400; throw e;
    }
    return {tipo, cantidad, motivo};
}
