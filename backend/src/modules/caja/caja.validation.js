// Reglas puras de validación y aritmética exacta en céntimos para Caja de Planta.

export const CATEGORIAS_GASTO = new Set([
    'gasolina',
    'luz',
    'sueldos',
    'insumos',
    'bidones_nuevos',
    'mantenimiento',
    'otro',
]);

export function dineroEnCentimos(valor, { permitirCero = false } = {}) {
    const texto = String(valor ?? '').trim();
    if (!/^(?:0|[1-9]\d{0,6})(?:\.\d{1,2})?$/.test(texto)) {
        throw Object.assign(new Error('Monto inválido: usa soles con hasta dos decimales.'), { statusCode: 400 });
    }
    const [entero, decimal = ''] = texto.split('.');
    const cent = Number(entero) * 100 + Number(decimal.padEnd(2, '0'));
    if ((!permitirCero && cent === 0) || cent > 99999999) {
        throw Object.assign(new Error('El monto debe estar dentro del rango permitido.'), { statusCode: 400 });
    }
    return cent;
}

export function validarRequestId(raw) {
    if (raw === undefined || raw === null || String(raw).trim() === '') return null;
    const val = String(raw).trim();
    if (val.length < 8 || val.length > 64) {
        throw Object.assign(new Error('requestId inválido (debe tener entre 8 y 64 caracteres).'), { statusCode: 400 });
    }
    return val;
}

export function validarApertura(body = {}) {
    const turno = body?.turno;
    if (!['Mañana', 'Tarde'].includes(turno)) {
        throw Object.assign(new Error('El turno debe ser Mañana o Tarde.'), { statusCode: 400 });
    }
    return {
        turno,
        monto: dineroEnCentimos(body?.montoApertura, { permitirCero: true }),
    };
}

export function validarGasto(body = {}) {
    const categoria = String(body?.categoriaId || '');
    const descripcion = String(body?.descripcion || '').trim();
    const comprobante = String(body?.comprobante || '').trim();
    if (!CATEGORIAS_GASTO.has(categoria)) {
        throw Object.assign(new Error('Categoría de gasto no admitida.'), { statusCode: 400 });
    }
    if (descripcion.length < 3 || descripcion.length > 160) {
        throw Object.assign(new Error('El concepto requiere entre 3 y 160 caracteres.'), { statusCode: 400 });
    }
    if (comprobante.length > 35 || /[\n\r|]/.test(comprobante)) {
        throw Object.assign(new Error('Referencia de comprobante inválida.'), { statusCode: 400 });
    }
    const descripcionBD = comprobante ? `${descripcion} | Ref: ${comprobante}` : descripcion;
    if (descripcionBD.length > 200) {
        throw Object.assign(new Error('Concepto demasiado largo.'), { statusCode: 400 });
    }
    return {
        categoria,
        descripcionBD,
        monto: dineroEnCentimos(body?.monto),
        requestId: validarRequestId(body?.requestId),
    };
}

export function validarAnulacionGasto(body = {}) {
    const motivo = String(body?.motivoAnulacion || '').trim();
    if (motivo.length < 5 || motivo.length > 200) {
        throw Object.assign(new Error('El motivo de anulación debe tener entre 5 y 200 caracteres.'), { statusCode: 400 });
    }
    return { motivoAnulacion: motivo };
}

export function calcularArqueo({ montoApertura, totalEfectivoCaja, egresos, montoContado }) {
    const teorico =
        dineroEnCentimos(montoApertura, { permitirCero: true }) +
        dineroEnCentimos(totalEfectivoCaja, { permitirCero: true }) -
        dineroEnCentimos(egresos, { permitirCero: true });
    if (teorico < 0) {
        throw Object.assign(new Error('Saldo de caja inconsistente: los egresos superan el efectivo.'), { statusCode: 409 });
    }
    const contado = dineroEnCentimos(montoContado, { permitirCero: true });
    return {
        teoricoCentimos: teorico,
        contadoCentimos: contado,
        diferenciaCentimos: contado - teorico,
    };
}

export function centimos(decimal) {
    return Math.round(Number(decimal ?? 0) * 100);
}

export function formatoDinero(cent) {
    return (cent / 100).toFixed(2);
}

export function descomponerDescripcion(texto = '') {
    const marca = ' | Ref: ';
    const pos = texto.lastIndexOf(marca);
    return pos < 0
        ? { descripcion: texto, comprobante: '' }
        : { descripcion: texto.slice(0, pos), comprobante: texto.slice(pos + marca.length) };
}
