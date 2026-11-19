import test from 'node:test';
import assert from 'node:assert/strict';
import { rangoReporte, prepararReporte } from '../src/modules/reportes/reportes.service.js';

test('fecha de Lima: comienzo semanal y fin exclusivo', () => {
 const rango = rangoReporte('semana', new Date('2026-11-18T03:00:00Z'));
 assert.equal(rango.inicio, '2026-11-16');
 assert.equal(rango.fin, '2026-11-18');
 assert.equal(rango.desde.toISOString(), '2026-11-16T05:00:00.000Z');
});
test('periodos inválidos rechazados', () => assert.throws(() => rangoReporte('todo')));
test('ingresos validados no duplican importes y egresos quedan separados', () => {
 const f = '2026-11-18T12:00:00Z';
 const r = prepararReporte({ pagos:[{monto_pagado:'40.20',fecha_pago:f},{monto_pagado:'15.10',fecha_pago:f}], gastos:[{monto_gasto:'5.30',fecha_registro:f}], intercambios:[], pedidos:[], inventario:null }, rangoReporte('hoy',new Date(f)));
 assert.equal(r.indicadores.ingresosValidados,55.3);
 assert.equal(r.indicadores.egresosCaja,5.3);
 assert.equal(r.indicadores.saldoOperativoParcial,50);
});
test('cuenta clientes distintos y bidones intercambiados sin suponer producción', () => {
 const f='2026-11-18T12:00:00Z';
 const r=prepararReporte({ pagos:[], gastos:[], intercambios:[{bidones_entregados_llenos:12,fecha_registro:f}], pedidos:[{id_cliente:1,fecha_emision:f},{id_cliente:1,fecha_emision:f},{id_cliente:2,fecha_emision:f}], inventario:{total_parque_empresa:69,stock_vacios_planta:69,stock_llenos_planta:0} },rangoReporte('hoy',new Date(f)));
 assert.equal(r.indicadores.clientesConPedidos,2);
 assert.equal(r.indicadores.bidonesEntregadosRegistrados,12);
 assert.equal(r.indicadores.parqueBidones,69);
});
