import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const routes = readFileSync(new URL('../src/modules/inventario/inventario.routes.js', import.meta.url), 'utf8');
const ui = readFileSync(new URL('../../frontend/src/modules/planta/InventarioPlantaPage.jsx', import.meta.url), 'utf8');
test('CAJERO consulta inventario pero no puede realizar llenado', () => {
  assert.match(routes, /router\.get\('\/estado',\s*requireRole\('ADMINISTRADOR',\s*'SUPERVISOR_PLANTA',\s*'CAJERO'\)/);
  assert.match(routes, /router\.post\('\/llenado',\s*requireRole\('ADMINISTRADOR',\s*'SUPERVISOR_PLANTA'\)/);
});
test('la UI bloquea llenado sin rol autorizado', () => {
  assert.match(ui, /disabled=\{!puedeModificarInventario\s*\|\|/);
  assert.match(ui, /if \(!puedeModificarInventario\s*\|\|/);
});
test('balance coherente no se muestra si la consulta falla', () => {
  assert.match(ui, /\{!cargando && !errorInventario && inventarioDisponible && <div/);
  assert.match(ui, /setInventarioDisponible\(false\);/);
});
