const TURNOS_MAP = {
    'Cierre Mañana': 'Cierre Mañana',
    'Cierre Diario/Noche': 'Cierre Diario/Noche',
    Manana: 'Cierre Mañana',
    Tarde: 'Cierre Mañana',
    Noche: 'Cierre Diario/Noche',
};
const MOTIVOS_CUADRE = new Set(['canje_pendiente', 'extraviado', 'merma', 'compra_nueva', 'otro']);

export function validarCuadre(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        const e = new Error('Debe indicar las cantidades contadas.'); e.statusCode = 400; throw e;
    }
    const categorias = ['llenos', 'vacios', 'enCustodia', 'mermas'];
    const cantidades = {};
    for (const categoria of categorias) {
        const v = body[categoria];
        if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0 || v > 1000000) {
            const e = new Error(`Conteo inválido en ${categoria}.`); e.statusCode = 400; throw e;
        }
        cantidades[categoria] = v;
    }
    const turnoBD = TURNOS_MAP[body.turno];
    if (!turnoBD) {
        const e = new Error('Turno de auditoría no válido.'); e.statusCode = 400; throw e;
    }
    const motivo = typeof body.motivo === 'string' ? body.motivo.trim() : '';
    const observacion = typeof body.observacion === 'string' ? body.observacion.trim() : '';
    if (observacion.length > 75 || (motivo && !MOTIVOS_CUADRE.has(motivo))) {
        const e = new Error('Motivo u observación inválidos.'); e.statusCode = 400; throw e;
    }
    return { ...cantidades, turno:turnoBD, motivo, observacion,
        total: cantidades.llenos + cantidades.vacios + cantidades.enCustodia + cantidades.mermas };
}

// Ventana civil de Perú (UTC-5, sin horario de verano): protege una auditoría por turno y fecha.
export function ventanaDiaPeru(instante = new Date()) {
    const dia = new Date(instante.getTime() - 5 * 3600000).toISOString().slice(0, 10);
    const inicio = new Date(`${dia}T05:00:00.000Z`);
    return { inicio, fin:new Date(inicio.getTime() + 86400000) };
}
