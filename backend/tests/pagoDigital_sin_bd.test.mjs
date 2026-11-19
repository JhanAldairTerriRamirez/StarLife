import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seleccionarPagoDigital, colocarPagoPrimero, ESTADOS_POR_VALIDAR } from '../src/modules/pedidos/pagoDigital.utils.js';
const metodos = ['Yape', 'Plin'];
const pagos = [
  { id_pago: 1, metodo_pago: 'Efectivo', estado_pago: 'Validado' },
  { id_pago: 2, metodo_pago: 'Yape', estado_pago: 'Pendiente' }
];
test('selecciona únicamente un pago digital pendiente y no el primero del arreglo', () => {
  assert.equal(seleccionarPagoDigital(pagos, metodos, ESTADOS_POR_VALIDAR)?.id_pago, 2);
});
test('conserva los pagos originales sin modificarlos', () => {
  const reordenado = colocarPagoPrimero({ pago: pagos }, metodos, ESTADOS_POR_VALIDAR);
  assert.equal(reordenado.pago[0].id_pago, 2);
  assert.equal(pagos[0].id_pago, 1);
});
test('no elige arbitrariamente dos comprobantes pendientes', () => {
  assert.equal(seleccionarPagoDigital([...pagos, { id_pago: 3, metodo_pago: 'Plin', estado_pago: 'Observado' }], metodos, ESTADOS_POR_VALIDAR), null);
});
test('rechaza estados validados y pagos en efectivo', () => {
  assert.equal(seleccionarPagoDigital([{ id_pago: 4, metodo_pago: 'Yape', estado_pago: 'Validado' }], metodos, ESTADOS_POR_VALIDAR), null);
  assert.equal(seleccionarPagoDigital([pagos[0]], metodos, ESTADOS_POR_VALIDAR), null);
});
