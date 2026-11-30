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

export function prepararReporte({ pagos, gastos, intercambios, pedidos, inventario, liquidaciones = [], turnos = [] }, rango) {
    const mapa = new Map();
    const entrada = (dia) => {
        if (!mapa.has(dia)) mapa.set(dia, { fecha: dia, ingresos: 0, gastos: 0, bidones: 0, pedidos: 0 });
        return mapa.get(dia);
    };
    let ingresosCt = 0, gastosCt = 0, bidones = 0, liquidadoCt = 0;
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
    for (const liq of liquidaciones) {
        liquidadoCt += soles(liq.total_efectivo_rendido);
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
            liquidacionesRegistradas: liquidaciones.length,
            efectivoLiquidadoRutas: liquidadoCt / 100,
            turnosCaja: turnos.length,
            parqueBidones: inventario ? Number(inventario.total_parque_empresa) : null,
            stockVacios: inventario ? Number(inventario.stock_vacios_planta) : null,
            stockLlenos: inventario ? Number(inventario.stock_llenos_planta) : null,
        },
        serie: Array.from(mapa.values()).sort((a, b) => a.fecha.localeCompare(b.fecha)).map(x => ({
            ...x, ingresos: x.ingresos / 100, gastos: x.gastos / 100,
        })),
        notas: [
            'Ingresos: pagos con estado Validado agrupados por fecha_pago; no equivalen a ventas devengadas.',
            'Egresos: gastos_operativo vigentes (no anulados); no incluyen todos los costos empresariales.',
            'Saldo operativo parcial: ingresos validados menos gastos de caja; NO es utilidad neta.',
            'Bidones: intercambios_envases registrados por fecha_registro, no producción total.',
            'Clientes: distintos clientes con pedidos emitidos en el periodo.',
            'Liquidaciones de ruta: efectivo rendido por choferes en liquidacion_ruta (no se suma aparte a ingresos validados para evitar doble contabilización).',
        ],
    };
}

// Agregaciones en PostgreSQL (sin límite en memoria) manteniendo exactamente el contrato de salida.
export async function obtenerReporte(periodo) {
    const rango = rangoReporte(periodo);
    const { desde, hasta } = rango;

    const [
        pagosDias,
        gastosDias,
        intercambiosDias,
        pedidosDias,
        pedidosResumen,
        liquidacionesAgg,
        turnosCount,
        inventario,
    ] = await Promise.all([
        prisma.$queryRaw`
            SELECT to_char((fecha_pago AT TIME ZONE 'America/Lima')::date, 'YYYY-MM-DD') AS dia,
                   COALESCE(SUM(monto_pagado), 0)::text AS total_monto,
                   COUNT(*)::int AS total_reg
            FROM pago
            WHERE estado_pago = 'Validado' AND fecha_pago >= ${desde} AND fecha_pago < ${hasta}
            GROUP BY 1
            ORDER BY 1 ASC
        `,
        prisma.$queryRaw`
            SELECT to_char((fecha_registro AT TIME ZONE 'America/Lima')::date, 'YYYY-MM-DD') AS dia,
                   COALESCE(SUM(monto_gasto), 0)::text AS total_monto
            FROM gasto_operativo
            WHERE anulado = FALSE AND fecha_registro >= ${desde} AND fecha_registro < ${hasta}
            GROUP BY 1
            ORDER BY 1 ASC
        `,
        prisma.$queryRaw`
            SELECT to_char((fecha_registro AT TIME ZONE 'America/Lima')::date, 'YYYY-MM-DD') AS dia,
                   COALESCE(SUM(bidones_entregados_llenos), 0)::int AS total_bidones
            FROM intercambio_envases
            WHERE fecha_registro >= ${desde} AND fecha_registro < ${hasta}
            GROUP BY 1
            ORDER BY 1 ASC
        `,
        prisma.$queryRaw`
            SELECT to_char((fecha_emision AT TIME ZONE 'America/Lima')::date, 'YYYY-MM-DD') AS dia,
                   COUNT(*)::int AS total_pedidos
            FROM pedido
            WHERE fecha_emision >= ${desde} AND fecha_emision < ${hasta}
            GROUP BY 1
            ORDER BY 1 ASC
        `,
        prisma.$queryRaw`
            SELECT COUNT(*)::int AS total_pedidos,
                   COUNT(DISTINCT id_cliente)::int AS clientes_distintos
            FROM pedido
            WHERE fecha_emision >= ${desde} AND fecha_emision < ${hasta}
        `,
        prisma.$queryRaw`
            SELECT COUNT(*)::int AS total_reg,
                   COALESCE(SUM(total_efectivo_rendido), 0)::text AS total_monto
            FROM liquidacion_ruta
            WHERE fecha_liquidacion >= ${desde} AND fecha_liquidacion < ${hasta}
        `.catch((err) => {
            if (err?.code === 'P2010' || err?.meta?.code === '42P01') return [{ total_reg: 0, total_monto: '0' }];
            throw err;
        }),
        prisma.caja_turno.count({
            where: { fecha_apertura: { gte: desde, lt: hasta } },
        }),
        prisma.inventario_bidon.findFirst({
            orderBy: { fecha_balance: 'desc' },
            select: { total_parque_empresa: true, stock_vacios_planta: true, stock_llenos_planta: true },
        }),
    ]);

    const mapa = new Map();
    const entrada = (dia) => {
        if (!mapa.has(dia)) mapa.set(dia, { fecha: dia, ingresos: 0, gastos: 0, bidones: 0, pedidos: 0 });
        return mapa.get(dia);
    };

    let ingresosCt = 0;
    let totalPagos = 0;
    for (const row of pagosDias) {
        const ct = soles(row.total_monto);
        ingresosCt += ct;
        totalPagos += Number(row.total_reg || 0);
        entrada(row.dia).ingresos += ct;
    }

    let gastosCt = 0;
    for (const row of gastosDias) {
        const ct = soles(row.total_monto);
        gastosCt += ct;
        entrada(row.dia).gastos += ct;
    }

    let bidones = 0;
    for (const row of intercambiosDias) {
        const qty = Number(row.total_bidones || 0);
        bidones += qty;
        entrada(row.dia).bidones += qty;
    }

    for (const row of pedidosDias) {
        entrada(row.dia).pedidos += Number(row.total_pedidos || 0);
    }

    const totalPedidos = Number(pedidosResumen[0]?.total_pedidos || 0);
    const clientesDistintos = Number(pedidosResumen[0]?.clientes_distintos || 0);
    const liquidacionesRegistradas = Number(liquidacionesAgg[0]?.total_reg || 0);
    const liquidadoCt = soles(liquidacionesAgg[0]?.total_monto || 0);

    return {
        periodo: rango.periodo,
        desde: rango.inicio,
        hastaExclusivo: rango.fin,
        indicadores: {
            ingresosValidados: ingresosCt / 100,
            egresosCaja: gastosCt / 100,
            saldoOperativoParcial: (ingresosCt - gastosCt) / 100,
            bidonesEntregadosRegistrados: bidones,
            pedidosEmitidos: totalPedidos,
            clientesConPedidos: clientesDistintos,
            ticketPorPago: totalPagos ? ingresosCt / 100 / totalPagos : 0,
            totalPagos,
            liquidacionesRegistradas,
            efectivoLiquidadoRutas: liquidadoCt / 100,
            turnosCaja: turnosCount,
            parqueBidones: inventario ? Number(inventario.total_parque_empresa) : null,
            stockVacios: inventario ? Number(inventario.stock_vacios_planta) : null,
            stockLlenos: inventario ? Number(inventario.stock_llenos_planta) : null,
        },
        serie: Array.from(mapa.values()).sort((a, b) => a.fecha.localeCompare(b.fecha)).map(x => ({
            ...x, ingresos: x.ingresos / 100, gastos: x.gastos / 100,
        })),
        notas: [
            'Ingresos: pagos con estado Validado agrupados por fecha_pago; no equivalen a ventas devengadas.',
            'Egresos: gastos_operativo vigentes (no anulados); no incluyen todos los costos empresariales.',
            'Saldo operativo parcial: ingresos validados menos gastos de caja; NO es utilidad neta.',
            'Bidones: intercambios_envases registrados por fecha_registro, no producción total.',
            'Clientes: distintos clientes con pedidos emitidos en el periodo.',
            'Liquidaciones de ruta: efectivo rendido por choferes en liquidacion_ruta (no se suma aparte a ingresos validados para evitar doble contabilización).',
        ],
    };
}
