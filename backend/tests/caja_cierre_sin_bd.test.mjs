import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calcularArqueo,
  validarCierre,
  validarAnulacionGasto,
  validarConciliacionLiquidacion,
} from '../src/modules/caja/caja.validation.js';

test('arqueo cuadrado suma apertura, liquidaciones y resta gastos en centimos', () => {
  assert.deepEqual(calcularArqueo({montoApertura:'150.25',totalEfectivoCaja:'480.10',egresos:'35.35',montoContado:'595.00'}), {
    teoricoCentimos:59500, contadoCentimos:59500,diferenciaCentimos:0
  });
});
test('detecta faltante y sobrante sin errores flotantes', () => {
  assert.equal(calcularArqueo({montoApertura:'0.30',totalEfectivoCaja:'0',egresos:'0',montoContado:'0.20'}).diferenciaCentimos,-10);
  assert.equal(calcularArqueo({montoApertura:'0.30',totalEfectivoCaja:'0',egresos:'0',montoContado:'0.40'}).diferenciaCentimos,10);
});
test('permite cierre en cero pero exige cantidad explícita', () => {
  assert.equal(validarCierre({montoContado:'0'}).montoContado,0);
  assert.equal(validarCierre({montoContado:'10.00',observaciones:'Faltante verificado'}).observaciones,'Faltante verificado');
  assert.throws(()=>validarCierre({}), /indicar/);
});
test('rechaza montos inválidos y observaciones demasiado largas', () => {
  assert.throws(()=>validarCierre({montoContado:'-0.1'}));
  assert.throws(()=>validarCierre({montoContado:'4.999'}));
  assert.throws(()=>validarCierre({montoContado:'4.00',observaciones:'x'.repeat(256)}));
});
test('rechaza saldo teórico negativo antes de cerrar',()=>{
  assert.throws(()=>calcularArqueo({montoApertura:'1',totalEfectivoCaja:'0',egresos:'2',montoContado:'0'}),/inconsistente/);
});
test('validarAnulacionGasto y validarConciliacionLiquidacion exigen motivo auditable', () => {
  assert.throws(() => validarAnulacionGasto({ motivo: 'abc' }));
  assert.deepEqual(validarAnulacionGasto({ motivo: 'Error de digitación en monto' }), { motivo: 'Error de digitación en monto' });
  assert.throws(() => validarConciliacionLiquidacion({ observaciones: 'ok' }));
  assert.deepEqual(validarConciliacionLiquidacion({ observaciones: 'Chofer depositó saldo faltante' }), {
    observaciones: 'Chofer depositó saldo faltante',
    validarPagosObservados: true,
  });
});
