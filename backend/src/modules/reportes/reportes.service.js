import { prisma as defaultPrisma } from '../../config/prisma.js';

const DAY = 86400000;
const limaDay = (date) => new Date(new Date(date).getTime() - 5 * 3600000).toISOString().slice(0, 10);
const limaStart = (day) => new Date(`${day}T05:00:00.000Z`);
const centimos = (value) => Math.round(Number(value || 0) * 100);

export function rangoReporte(periodo = 'mes', ahora = new Date()) {
    const p = String(periodo || 'mes').toLowerCase();
    if (!['hoy', 'semana', 'mes', 'ano', 'todo'].includes(p)) {
        const error = new Error('Periodo de reporte no válido');
        error.statusCode = 400;
        throw error;
    }
    const hoy = limaDay(ahora);
    const utc = new Date(`${hoy}T00:00:00Z`);
    let inicio = null;
    if (p === 'hoy') inicio = hoy;
    else if (p === 'semana') {
        const mondayOffset = (utc.getUTCDay() + 6) % 7;
        inicio = new Date(utc.getTime() - mondayOffset * DAY).toISOString().slice(0, 10);
    } else if (p === 'mes') {
        inicio = hoy.slice(0, 7) + '-01';
    } else if (p === 'ano') {
        inicio = hoy.slice(0, 4) + '-01-01';
    } else {
        inicio = '2020-01-01';
    }
    const fin = new Date(utc.getTime() + DAY).toISOString().slice(0, 10);
    return {
        periodo: p,
        inicio,
        fin,
        desde: inicio === '2020-01-01' ? new Date('2020-01-01T00:00:00.000Z') : limaStart(inicio),
        hasta: limaStart(fin),
    };
}

export function prepararReporte(
    { pagos, gastos, intercambios, pedidos, inventario, liquidaciones = [], turnos = [] },
    rango
) {
    const mapa = new Map();
    const entrada = (dia) => {
        if (!mapa.has(dia)) mapa.set(dia, { fecha: dia, dia, ingresos: 0, gastos: 0, bidones: 0, pedidos: 0 });
        return mapa.get(dia);
    };

    let ingresosCt = 0;
    let gastosCt = 0;
    let bidonesEntregados = 0;
    let vaciosRecibidos = 0;
    let liquidadoCt = 0;

    for (const pago of pagos) {
        const dinero = centimos(pago.monto_pagado);
        ingresosCt += dinero;
        entrada(limaDay(pago.fecha_pago)).ingresos += dinero;
    }

    const gastosDetalle = [];
    for (const gasto of gastos) {
        if (gasto.anulado) continue;
        const dinero = centimos(gasto.monto_gasto);
        gastosCt += dinero;
        entrada(limaDay(gasto.fecha_registro)).gastos += dinero;
        gastosDetalle.push({
            id: gasto.id_gasto,
            categoriaId: gasto.categoria_gasto,
            descripcion: gasto.descripcion_motivo,
            monto: dinero / 100,
            fecha: limaDay(gasto.fecha_registro),
        });
    }

    for (const item of intercambios) {
        const llenos = Number(item.bidones_entregados_llenos || 0);
        const vacios = Number(item.bidones_recibidos_vacios || 0);
        bidonesEntregados += llenos;
        vaciosRecibidos += vacios;
        entrada(limaDay(item.fecha_registro)).bidones += llenos;
    }

    for (const liq of liquidaciones) {
        liquidadoCt += centimos(liq.total_efectivo_rendido);
    }

    const clientesMap = new Map();
    for (const pedido of pedidos) {
        if (pedido.estado_pedido === 'Cancelado') continue;
        entrada(limaDay(pedido.fecha_emision)).pedidos += 1;
        const cliId = pedido.id_cliente;
        const nombre = pedido.cliente?.razon_social || `Cliente #${cliId}`;
        if (!clientesMap.has(cliId)) {
            clientesMap.set(cliId, { idCliente: cliId, nombre, pedidosCount: 0, bidonesTotal: 0, totalFacturado: 0 });
        }
        const entry = clientesMap.get(cliId);
        entry.pedidosCount += 1;
        entry.totalFacturado += Number(pedido.monto_total || 0);
        const recargas = (pedido.detalle_pedido || []).reduce((s, d) => s + Number(d.cantidad || 0), 0);
        entry.bidonesTotal += recargas;
    }

    const topClientes = Array.from(clientesMap.values())
        .sort((a, b) => b.totalFacturado - a.totalFacturado)
        .slice(0, 10);

    const tasaRetorno =
        bidonesEntregados > 0 ? Math.min(100, Math.round((vaciosRecibidos / bidonesEntregados) * 100)) : 100;

    const margenOperativo =
        ingresosCt > 0 ? Math.max(0, Math.round(((ingresosCt - gastosCt) / ingresosCt) * 1000) / 10) : 0;

    const serie = Array.from(mapa.values())
        .sort((a, b) => a.fecha.localeCompare(b.fecha))
        .map((x) => ({
            ...x,
            monto: x.ingresos / 100,
            ingresos: x.ingresos / 100,
            gastos: x.gastos / 100,
        }));

    return {
        periodo: rango.periodo,
        desde: rango.inicio,
        hastaExclusivo: rango.fin,
        indicadores: {
            ingresosValidados: ingresosCt / 100,
            egresosCaja: gastosCt / 100,
            saldoOperativoParcial: (ingresosCt - gastosCt) / 100,
            margenOperativo,
            tasaRetorno,
            bidonesEntregadosRegistrados: bidonesEntregados,
            vaciosRecibidosRegistrados: vaciosRecibidos,
            pedidosEmitidos: pedidos.filter((p) => p.estado_pedido !== 'Cancelado').length,
            clientesConPedidos: clientesMap.size,
            ticketPorPago: pagos.length ? Math.round((ingresosCt / pagos.length)) / 100 : 0,
            totalPagos: pagos.length,
            liquidacionesRegistradas: liquidaciones.length,
            efectivoLiquidadoRutas: liquidadoCt / 100,
            turnosCaja: turnos.length,
            stockActual: inventario
                ? {
                      llenos: Number(inventario.stock_llenos_planta),
                      vacios: Number(inventario.stock_vacios_planta),
                      enRuta: Number(inventario.stock_en_ruta),
                      custodia: Number(inventario.stock_clientes_custodia),
                      mermas: Number(inventario.stock_mermas_bajas),
                      totalParque: Number(inventario.total_parque_empresa),
                  }
                : null,
        },
        serie,
        gastosDetalle,
        topClientes,
        notas: [
            'Ingresos: pagos con estado Validado agrupados por fecha_pago.',
            'Egresos: gastos_operativo vigentes (anulado = false).',
            'Retorno de envases: porcentaje vacíos recibidos vs llenos entregados en pedidos del periodo.',
        ],
    };
}

export class ReportesService {
    constructor(db = defaultPrisma) {
        this.db = db;
    }

    async _listadoSeguro(modelo, args) {
        const registros = await modelo.findMany({ ...args, take: 10001 });
        if (registros.length > 10000) {
            const e = new Error('El periodo supera 10 000 registros; reduce el rango para obtener un reporte íntegro.');
            e.statusCode = 422;
            throw e;
        }
        return registros;
    }

    async obtenerReporte(periodo = 'mes') {
        const rango = rangoReporte(periodo);
        const [pagos, gastos, intercambios, pedidos, inventario, turnos, liquidaciones] = await Promise.all([
            this._listadoSeguro(this.db.pago, {
                where: { estado_pago: 'Validado', fecha_pago: { gte: rango.desde, lt: rango.hasta } },
                select: { monto_pagado: true, fecha_pago: true },
                orderBy: { fecha_pago: 'asc' },
            }),
            this._listadoSeguro(this.db.gasto_operativo, {
                where: { anulado: false, fecha_registro: { gte: rango.desde, lt: rango.hasta } },
                select: { id_gasto: true, categoria_gasto: true, descripcion_motivo: true, monto_gasto: true, fecha_registro: true, anulado: true },
                orderBy: { fecha_registro: 'asc' },
            }),
            this._listadoSeguro(this.db.intercambio_envases, {
                where: { fecha_registro: { gte: rango.desde, lt: rango.hasta } },
                select: { bidones_entregados_llenos: true, bidones_recibidos_vacios: true, fecha_registro: true },
                orderBy: { fecha_registro: 'asc' },
            }),
            this._listadoSeguro(this.db.pedido, {
                where: { fecha_emision: { gte: rango.desde, lt: rango.hasta } },
                include: {
                    cliente: { select: { razon_social: true } },
                    detalle_pedido: { select: { cantidad: true } },
                },
                orderBy: { fecha_emision: 'asc' },
            }),
            this.db.inventario_bidon.findFirst({ orderBy: { id_inventario: 'desc' } }),
            this._listadoSeguro(this.db.caja_turno, {
                where: { fecha_apertura: { gte: rango.desde, lt: rango.hasta } },
                select: { id_caja_turno: true },
                orderBy: { fecha_apertura: 'asc' },
            }),
            this._listadoSeguro(this.db.liquidacion_ruta, {
                where: { fecha_liquidacion: { gte: rango.desde, lt: rango.hasta } },
                select: { total_efectivo_rendido: true, fecha_liquidacion: true },
                orderBy: { fecha_liquidacion: 'asc' },
            }),
        ]);

        return prepararReporte({ pagos, gastos, intercambios, pedidos, inventario, liquidaciones, turnos }, rango);
    }
}

export const reportesService = new ReportesService();
export default reportesService;
