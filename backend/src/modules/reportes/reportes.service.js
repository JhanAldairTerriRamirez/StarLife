import { prisma } from '../../config/prisma.js';

// Fechas por jornada de Lima (UTC-05 todo el año), sin modificar datos de negocio.
const DAY = 86400000;
const limaDay = (date) => new Date(new Date(date).getTime() - 5 * 3600000).toISOString().slice(0, 10);
const limaStart = (day) => new Date(`${day}T05:00:00.000Z`);
const soles = (value) => Math.round(Number(value || 0) * 100);

export function rangoReporte(periodo = 'mes', ahora = new Date()) {
    if (!['hoy', 'semana', 'mes', 'ano'].includes(periodo)) {
        const error = new Error('Periodo no válido'); error.statusCode = 400; throw error;
    }
    const hoy = limaDay(ahora);
    const utc = new Date(`${hoy}T00:00:00Z`);
    let inicio;
    if (periodo === 'hoy') inicio = hoy;
    else if (periodo === 'semana') {
        const mondayOffset = (utc.getUTCDay() + 6) % 7;
        inicio = new Date(utc.getTime() - mondayOffset * DAY).toISOString().slice(0, 10);
    } else if (periodo === 'mes') inicio = hoy.slice(0, 7) + '-01';
    else inicio = hoy.slice(0, 4) + '-01-01';
    const fin = new Date(utc.getTime() + DAY).toISOString().slice(0, 10);
    return { periodo, inicio, fin, desde: limaStart(inicio), hasta: limaStart(fin) };
}

export function prepararReporte({ pagos, gastos, intercambios, pedidos, inventario }, rango) {
    const mapa = new Map();
    const entrada = (dia) => {
        if (!mapa.has(dia)) mapa.set(dia, { fecha: dia, ingresos: 0, gastos: 0, bidones: 0, pedidos: 0 });
        return mapa.get(dia);
    };
    let ingresosCt = 0, gastosCt = 0, bidones = 0;
    for (const pago of pagos) {
        const dinero = soles(pago.monto_pagado); ingresosCt += dinero;
        entrada(limaDay(pago.fecha_pago)).ingresos += dinero;
    }
    for (const gasto of gastos) {
        const dinero = soles(gasto.monto_gasto); gastosCt += dinero;
        entrada(limaDay(gasto.fecha_registro)).gastos += dinero;
    }
    for (const item of intercambios) {
        const cantidad = Number(item.bidones_entregados_llenos || 0); bidones += cantidad;
        entrada(limaDay(item.fecha_registro)).bidones += cantidad;
    }
    const clientes = new Set();
    for (const pedido of pedidos) {
        clientes.add(pedido.id_cliente);
        entrada(limaDay(pedido.fecha_emision)).pedidos += 1;
    }
    return {
        periodo: rango.periodo,
        desde: rango.inicio,
        hastaExclusivo: rango.fin,
        indicadores: {
            ingresosValidados: ingresosCt / 100,
            egresosCaja: gastosCt / 100,
            saldoOperativoParcial: (ingresosCt - gastosCt) / 100,
            bidonesEntregadosRegistrados: bidones,
            pedidosEmitidos: pedidos.length,
            clientesConPedidos: clientes.size,
            ticketPorPago: pagos.length ? ingresosCt / 100 / pagos.length : 0,
            totalPagos: pagos.length,
            parqueBidones: inventario ? Number(inventario.total_parque_empresa) : null,
            stockVacios: inventario ? Number(inventario.stock_vacios_planta) : null,
            stockLlenos: inventario ? Number(inventario.stock_llenos_planta) : null,
        },
        serie: Array.from(mapa.values()).sort((a, b) => a.fecha.localeCompare(b.fecha)).map(x => ({
            ...x, ingresos: x.ingresos / 100, gastos: x.gastos / 100,
        })),
        notas: [
            'Ingresos: pagos con estado Validado agrupados por fecha_pago; no equivalen a ventas devengadas.',
            'Egresos: gastos_operativo registrados; no incluyen todos los costos empresariales.',
            'Saldo operativo parcial: ingresos validados menos gastos de caja; NO es utilidad neta.',
            'Bidones: intercambios_envases registrados por fecha_registro, no producción total.',
            'Clientes: distintos clientes con pedidos emitidos en el periodo.',
        ],
    };
}

// Guardas de volumen: no mostrar indicadores incompletos si se excede el límite.
async function listado(modelo, where, select, orderBy) {
    const registros = await modelo.findMany({ where, select, orderBy, take: 10001 });
    if (registros.length > 10000) {
        const e = new Error('El periodo supera 10 000 registros por categoría; reduzca el periodo para obtener un reporte íntegro.');
        e.statusCode = 422; throw e;
    }
    return registros;
}

export async function obtenerReporte(periodo) {
    const rango = rangoReporte(periodo);
    const fechasPago = { gte: rango.desde, lt: rango.hasta };
    const fechasGasto = { gte: rango.desde, lt: rango.hasta };
    const fechasIntercambio = { gte: rango.desde, lt: rango.hasta };
    const fechasPedido = { gte: rango.desde, lt: rango.hasta };
    const [pagos, gastos, intercambios, pedidos, inventario] = await Promise.all([
        listado(prisma.pago, { estado_pago: 'Validado', fecha_pago: fechasPago }, { monto_pagado: true, fecha_pago: true }, { fecha_pago: 'asc' }),
        listado(prisma.gasto_operativo, { fecha_registro: fechasGasto }, { monto_gasto: true, fecha_registro: true }, { fecha_registro: 'asc' }),
        listado(prisma.intercambio_envases, { fecha_registro: fechasIntercambio }, { bidones_entregados_llenos: true, fecha_registro: true }, { fecha_registro: 'asc' }),
        listado(prisma.pedido, { fecha_emision: fechasPedido }, { id_cliente: true, fecha_emision: true }, { fecha_emision: 'asc' }),
        prisma.inventario_bidon.findFirst({ orderBy: { fecha_balance: 'desc' }, select: { total_parque_empresa: true, stock_vacios_planta: true, stock_llenos_planta: true } }),
    ]);
    return prepararReporte({ pagos, gastos, intercambios, pedidos, inventario }, rango);
}
