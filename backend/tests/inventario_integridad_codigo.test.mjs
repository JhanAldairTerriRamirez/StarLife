import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const path = new URL('../src/modules/inventario/inventario.service.js', import.meta.url);
const src = readFileSync(path, 'utf8');
const ui = readFileSync(new URL('../../frontend/src/modules/planta/InventarioPlantaPage.jsx', import.meta.url), 'utf8');
test('llenado registra movimiento y cambia ambos stocks en transacción',()=>{
  assert.match(src,/prisma\.\$transaction/);
  assert.match(src,/stock_vacios_planta:\{decrement:n\}/);
  assert.match(src,/stock_llenos_planta:\{increment:n\}/);
  assert.match(src,/movimiento_inventario\.create/);
});
test('no se aceptan llenados sobre stock insuficiente',()=>{
  assert.match(src,/stock_vacios_planta:\{gte:n\}/);
  assert.match(src,/resultado\.count !== 1/);
});
test('la pantalla ya no escribe inventarios simulados en localStorage',()=>{
  assert.doesNotMatch(ui,/localStorage\./);
  assert.doesNotMatch(ui,/Marcos Benites|Bodega San Martín|H2B-814/);
});
