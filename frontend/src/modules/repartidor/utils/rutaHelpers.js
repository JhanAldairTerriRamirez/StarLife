import { formatearSoles } from '../../../utils/formatters.js';

export const TIPOS_FALLA_ROTURA = [
    'Fisura Cuerpo',
    'Golpe Base',
    'Rotura Boca/Asa',
    'Contaminación Química/Olor',
    'Desgaste Térmico/Luz',
];

export const ESTADOS_VISITA_OPCIONES = [
    { value: 'Visitado y Entregado', label: 'Entregado' },
    { value: 'Cliente Ausente', label: 'Cliente Ausente' },
    { value: 'Reprogramado', label: 'Reprogramar' },
    { value: 'Cancelado', label: 'Cancelado' },
];

export function obtenerIniciales(nombreCompleto = '') {
    const partes = String(nombreCompleto || '')
        .trim()
        .split(/\s+/)
        .filter(Boolean);
    if (partes.length === 0) return 'CH';
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return `${partes[0][0]}${partes[1][0]}`.toUpperCase();
}

export function calcularDiferenciaCanje({ llenosEntregados = 0, vaciosRecibidos = 0, nuevosComprados = 0 }) {
    return Number(llenosEntregados) - (Number(vaciosRecibidos) + Number(nuevosComprados));
}

export function esMetodoEfectivo(metodoPago = '') {
    return String(metodoPago).trim().toLowerCase() === 'efectivo';
}

export function esMetodoCredito(metodoPago = '') {
    const norm = String(metodoPago).trim().toLowerCase();
    return norm === 'crédito' || norm === 'credito';
}

export function obtenerBadgeEstadoRuta(estadoRuta) {
    switch (estadoRuta) {
        case 'En Despacho':
            return { variant: 'info', label: 'En Despacho' };
        case 'Completada':
            return { variant: 'warning', label: 'Completada (Por Liquidar)' };
        case 'Liquidada':
            return { variant: 'success', label: 'Liquidada' };
        case 'Planificada':
        default:
            return { variant: 'outline', label: estadoRuta || 'Planificada' };
    }
}

export function obtenerBadgeEstadoVisita(estadoVisita) {
    switch (estadoVisita) {
        case 'Visitado y Entregado':
            return { variant: 'success', label: 'Entregado' };
        case 'Cliente Ausente':
            return { variant: 'warning', label: 'Ausente' };
        case 'Reprogramado':
            return { variant: 'info', label: 'Reprogramado' };
        case 'Cancelado':
            return { variant: 'danger', label: 'Cancelado' };
        case 'Pendiente':
        default:
            return { variant: 'outline', label: 'Pendiente' };
    }
}

export function construirUrlMaps(direccion = {}) {
    const gps = (direccion.coordenadasGps || '').trim();
    if (gps) {
        return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(gps)}`;
    }
    const query = [direccion.direccionTexto, direccion.distrito || 'Chimbote', 'Ancash', 'Peru']
        .filter(Boolean)
        .join(', ');
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function construirUrlWaze(direccion = {}) {
    const gps = (direccion.coordenadasGps || '').trim();
    if (/^-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?$/.test(gps)) {
        return `https://waze.com/ul?ll=${encodeURIComponent(gps.replace(/\s+/g, ''))}&navigate=yes`;
    }
    const query = [direccion.direccionTexto, direccion.distrito || 'Chimbote', 'Peru']
        .filter(Boolean)
        .join(', ');
    return `https://waze.com/ul?q=${encodeURIComponent(query)}&navigate=yes`;
}

export function normalizarTelefonoPe(telefono = '') {
    const digits = String(telefono || '').replace(/\D/g, '');
    if (!digits) return '';
    return digits.startsWith('51') ? digits : `51${digits}`;
}

export function construirUrlWhatsApp(parada) {
    const tel = normalizarTelefonoPe(parada?.cliente?.telefono);
    if (!tel) return null;
    const recargas = parada?.pedido?.llenosRecargas || 0;
    const nuevos = parada?.pedido?.envasesNuevosComprados || 0;
    const partesPedido = [];
    if (recargas > 0) partesPedido.push(`${recargas} recarga(s) de 20L`);
    if (nuevos > 0) partesPedido.push(`${nuevos} envase(s) nuevo(s)`);
    const detalle = partesPedido.join(' y ') || 'su pedido StarLife';

    const msg = `Hola ${parada.cliente.contactoEncargado || ''}, le saluda su repartidor de StarLife Agua Purificada. Estoy en camino a su local (${parada.direccion.direccionTexto}) con ${detalle} (${parada.pedido.codigoPedido}).`;
    return `https://wa.me/${tel}?text=${encodeURIComponent(msg)}`;
}

export function construirTextoRendicionWhatsApp(ruta) {
    if (!ruta) return '';
    const r = ruta.resumen || {};
    const nombreChofer = ruta.chofer?.nombreCompleto || 'Chofer StarLife';
    const placa = ruta.vehiculo?.placaRodaje || 'Sin unidad';
    const modelo = ruta.vehiculo?.marcaModelo || '';

    const lineasParadas = (ruta.paradas || []).map((p) => {
        if (p.estadoVisita === 'Visitado y Entregado') {
            const vac = p.intercambioEnvases?.bidonesRecibidosVacios ?? 0;
            const cobro = esMetodoEfectivo(p.pago?.metodoPago)
                ? formatearSoles(p.cobranzaRealizada)
                : p.pago?.metodoPago;
            return `- ${p.pedido.codigoPedido} ${p.cliente.razonSocial}: Entregado (${p.pedido.llenosRecargas} ll / ${vac} vac · ${cobro})`;
        }
        return `- ${p.pedido.codigoPedido} ${p.cliente.razonSocial}: ${p.estadoVisita}`;
    });

    return [
        `*RENDICIÓN DE RUTA — STARLIFE S.A.C.*`,
        `Ruta: ${ruta.codigoRuta} (${ruta.turnoDespacho})`,
        `Fecha: ${ruta.fechaDespacho}`,
        `Unidad: ${placa}${modelo ? ` · ${modelo}` : ''}`,
        `Chofer: ${nombreChofer}`,
        `Estado: ${ruta.estadoRuta}`,
        ``,
        `*BALANCE DE ENVASES (20L):*`,
        `• Llenos cargados en planta: ${r.bidonesCargadosSalida}`,
        `• Llenos entregados: ${r.llenosEntregados}`,
        `• Llenos sobrantes que retornan: ${r.llenosSobrantes}`,
        `• Vacíos recogidos (canje): ${r.vaciosRecogidos}`,
        `• Mermas reportadas en ruta: ${r.mermasTotal}`,
        ``,
        `*COBRANZA:*`,
        `• Efectivo a entregar en Caja: ${formatearSoles(r.efectivoRecaudado)}`,
        `• Ventas digitales (Yape/Plin/Transf.): ${formatearSoles(r.ventasDigitales)}`,
        ...(r.ventasCredito > 0 ? [`• Ventas a Crédito: ${formatearSoles(r.ventasCredito)}`] : []),
        ``,
        `*DETALLE DE PARADAS (${r.totalParadas}):*`,
        ...lineasParadas,
    ].join('\n');
}
