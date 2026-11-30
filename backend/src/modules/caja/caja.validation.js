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

export const TIPOS_FALLA_ROTURA = new Set([
    'Fisura Cuerpo',
    'Golpe Base',
    'Rotura Boca/Asa',
    'Contaminación Química/Olor',
    'Desgaste Térmico/Luz',
]);

export function validarEnteroNoNegativo(valor, nombreCampo, max = 5000) {
    if (valor === undefined || valor === null || String(valor).trim() === '') return null;
    const n = Number(valor);
    if (!Number.isInteger(n) || n < 0 || n > max) {
        throw Object.assign(new Error(`${nombreCampo} debe ser un entero entre 0 y ${max}.`), { statusCode: 400 });
    }
    return n;
}

export function validarLiquidacion(body = {}) {
    const seguro = body || {};
    const efectivoRendidoCent =
        seguro.efectivoRendido !== undefined &&
        seguro.efectivoRendido !== null &&
        String(seguro.efectivoRendido).trim() !== ''
            ? dineroEnCentimos(seguro.efectivoRendido, { permitirCero: true })
            : null;

    const llenosDevueltos = validarEnteroNoNegativo(seguro.llenosDevueltos, 'Llenos devueltos');
    const vaciosDevueltos = validarEnteroNoNegativo(seguro.vaciosDevueltos, 'Vacíos devueltos');
    const mermasAdicionales = validarEnteroNoNegativo(seguro.mermasAdicionales ?? 0, 'Mermas adicionales') ?? 0;

    const tipoContenidoMermaAdicional = seguro.tipoContenidoMermaAdicional || 'Vacío';
    if (!['Lleno', 'Vacío'].includes(tipoContenidoMermaAdicional)) {
        throw Object.assign(new Error('tipoContenidoMermaAdicional debe ser Lleno o Vacío.'), { statusCode: 400 });
    }

    let tipoFallaMerma = seguro.tipoFallaMerma || 'Golpe Base';
    let motivoMerma = String(seguro.motivoMerma || '').trim();
    if (mermasAdicionales > 0) {
        if (!TIPOS_FALLA_ROTURA.has(tipoFallaMerma)) {
            throw Object.assign(new Error('Selecciona un tipo de falla válido para las mermas adicionales.'), { statusCode: 400 });
        }
        if (motivoMerma.length < 5 || motivoMerma.length > 150) {
            throw Object.assign(
                new Error('Ingresa el motivo de las mermas adicionales detectadas en descarga (5 a 150 caracteres).'),
                { statusCode: 400 }
            );
        }
    } else {
        motivoMerma = '';
    }

    const observaciones = seguro.observaciones != null ? String(seguro.observaciones).trim() : '';
    if (observaciones.length > 255) {
        throw Object.assign(new Error('Las observaciones no pueden exceder 255 caracteres.'), { statusCode: 400 });
    }

    return {
        efectivoRendidoCent,
        llenosDevueltos,
        vaciosDevueltos,
        mermasAdicionales,
        tipoContenidoMermaAdicional,
        tipoFallaMerma,
        motivoMerma,
        observaciones,
        requestId: validarRequestId(seguro.requestId),
    };
}

export const ACCIONES_RESOLUCION_INCIDENCIA = new Set([
    'Recuperado a Llenos',
    'Recuperado a Vacíos',
    'Baja por Pérdida',
    'Alta a Vacíos',
    'Alta a Llenos',
    'Devolución a Cliente',
    'Conciliado sin Ajuste Stock',
    'Ajuste Dinero',
]);

export function validarResolucionIncidencia(body = {}) {
    const accionResolucion = String(body?.accionResolucion || '').trim();
    const motivoResolucion = String(body?.motivoResolucion || '').trim();
    if (!ACCIONES_RESOLUCION_INCIDENCIA.has(accionResolucion)) {
        throw Object.assign(new Error('Acción de resolución no válida para incidencia operativa.'), { statusCode: 400 });
    }
    if (motivoResolucion.length < 5 || motivoResolucion.length > 255) {
        throw Object.assign(new Error('El motivo de resolución debe tener entre 5 y 255 caracteres.'), { statusCode: 400 });
    }
    const estadoFinal = body?.estado === 'Rechazada' ? 'Rechazada' : 'Aprobada';
    return { accionResolucion, motivoResolucion, estadoFinal };
}

export function validarCierre(body = {}) {
    if (
        body == null ||
        body.montoContado === undefined ||
        body.montoContado === null ||
        String(body.montoContado).trim() === ''
    ) {
        throw Object.assign(new Error('Debes indicar el efectivo físico contado para cerrar caja.'), { statusCode: 400 });
    }
    const montoContadoCent = dineroEnCentimos(body.montoContado, { permitirCero: true });
    const observaciones = String(body.observaciones ?? '').trim();
    if (observaciones.length > 255) {
        throw Object.assign(new Error('La observación de cierre no puede superar 255 caracteres.'), { statusCode: 400 });
    }
    return { montoContadoCent, observaciones };
}

export function validarCodigoOperacion(raw) {
    const op = String(raw ?? '').trim();
    if (!/^[A-Za-z0-9-]{6,50}$/.test(op) || ['undefined', 'null', 'nullnull'].includes(op.toLowerCase())) {
        throw Object.assign(
            new Error('El código de operación debe ser alfanumérico de al menos 6 caracteres.'),
            { statusCode: 400 }
        );
    }
    return op;
}

export function validarRechazoPago(body = {}) {
    const motivo = String(body?.motivo ?? '').trim();
    if (motivo.length < 5 || motivo.length > 200) {
        throw Object.assign(new Error('El motivo de rechazo debe tener entre 5 y 200 caracteres.'), { statusCode: 400 });
    }
    return { motivo };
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
