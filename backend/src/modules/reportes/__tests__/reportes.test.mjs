import test from 'node:test';
import assert from 'node:assert/strict';

import { rangoReporte, prepararReporte, ReportesService } from '../reportes.service.js';

test('rangoReporte valida periodos permitidos y calcula rango UTC Lima', () => {
    assert.throws(() => rangoReporte('invalido'), /no válido/i);
    const rHoy = rangoReporte('hoy', new Date('2026-11-30T15:00:00Z'));
    assert.equal(rHoy.inicio, '2026-11-30');
    assert.equal(rHoy.fin, '2026-12-01');
});

test('prepararReporte excluye gastos anulados, calcula 5 stocks y top clientes', () => {
    const rango = rangoReporte('mes', new Date('2026-11-30T15:00:00Z'));
    const out = prepararReporte(
        {
            pagos: [{ monto_pagado: '100.00', fecha_pago: new Date('2026-11-30T12:00:00Z') }],
            gastos: [
                { id_gasto: 1, categoria_gasto: 'gasolina', descripcion_motivo: 'Diesel', monto_gasto: '25.00', fecha_registro: new Date('2026-11-30T12:00:00Z'), anulado: false },
                { id_gasto: 2, categoria_gasto: 'otro', descripcion_motivo: 'Anulado', monto_gasto: '90.00', fecha_registro: new Date('2026-11-30T12:00:00Z'), anulado: true },
            ],
            intercambios: [{ bidones_entregados_llenos: 10, bidones_recibidos_vacios: 8, fecha_registro: new Date('2026-11-30T12:00:00Z') }],
            pedidos: [
                { id_cliente: 1, estado_pedido: 'Entregado', monto_total: '100.00', fecha_emision: new Date('2026-11-30T12:00:00Z'), cliente: { razon_social: 'Bodega A' }, detalle_pedido: [{ cantidad: 10 }] },
            ],
            inventario: {
                stock_llenos_planta: 7,
                stock_vacios_planta: 44,
                stock_en_ruta: 0,
                stock_clientes_custodia: 15,
                stock_mermas_bajas: 3,
                total_parque_empresa: 69,
            },
            liquidaciones: [{ total_efectivo_rendido: '60.00', fecha_liquidacion: new Date('2026-11-30T14:00:00Z') }],
            turnos: [{ id_caja_turno: 12 }],
        },
        rango
    );

    assert.equal(out.indicadores.ingresosValidados, 100);
    assert.equal(out.indicadores.egresosCaja, 25);
    assert.equal(out.indicadores.saldoOperativoParcial, 75);
    assert.equal(out.indicadores.tasaRetorno, 80);
    assert.equal(out.indicadores.stockActual.totalParque, 69);
    assert.equal(out.indicadores.stockActual.enRuta, 0);
    assert.equal(out.topClientes[0].nombre, 'Bodega A');
});

test('ReportesService lanza 422 si una consulta supera 10 000 registros', async () => {
    const oversized = Array.from({ length: 10001 }, () => ({ monto_pagado: '10.00', fecha_pago: new Date() }));
    const mockDb = {
        pago: { async findMany() { return oversized; } },
        gasto_operativo: { async findMany() { return []; } },
        intercambio_envases: { async findMany() { return []; } },
        pedido: { async findMany() { return []; } },
        inventario_bidon: { async findFirst() { return null; } },
        caja_turno: { async findMany() { return []; } },
        liquidacion_ruta: { async findMany() { return []; } },
    };
    const svc = new ReportesService(mockDb);
    await assert.rejects(() => svc.obtenerReporte('mes'), (err) => err.statusCode === 422);
});
