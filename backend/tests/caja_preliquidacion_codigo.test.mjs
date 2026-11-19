import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const servicio = readFileSync(new URL('../src/modules/caja/caja.service.js', import.meta.url), 'utf8');
const ui = readFileSync(new URL('../../frontend/src/modules/planta/caja/components/LiquidacionChoferesTab.jsx', import.meta.url), 'utf8');
const liquidar = servicio.split('export async function liquidarRuta')[1]?.split('export async function cerrarTurno')[0] ?? '';
const pendientes = servicio.split('export async function obtenerRutasPendientes')[1]?.split('export async function liquidarRuta')[0] ?? '';

test('backend sólo permite liquidar hojas de ruta Completadas', () => {
  assert.match(liquidar, /ruta\.estado_ruta !== 'Completada'/);
  assert.match(liquidar, /throw errorHTTP\([^;]*409\)/s);
});
test('la bandeja no presenta rutas planificadas o en despacho como listas para cobro', () => {
  assert.match(pendientes, /where: \{ estado_ruta: 'Completada' \}/);
});
test('la interfaz requiere estado Completada para habilitar Liquidar', () => {
  assert.match(ui, /const puedeLiquidar/);
  assert.match(ui, /disabled=\{loadingLiquidar \|\| !puedeLiquidar\}/);
});
test('no se puede liquidar sin guardar el comprobante en la misma transacción', () => {
  assert.match(liquidar, /await tx\.liquidacion_ruta\.create\(/);
  assert.doesNotMatch(liquidar, /catch\s*\([^)]*\)\s*\{[^}]*P2021/);
});
