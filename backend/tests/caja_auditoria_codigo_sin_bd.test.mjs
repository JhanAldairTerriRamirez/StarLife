import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Guardas estáticas de regresión: nunca conectan a Supabase.
const code = readFileSync(new URL('../src/modules/caja/caja.service.js', import.meta.url), 'utf8');
const liquidar = code.split('export async function liquidarRuta')[1]?.split('export async function cerrarTurno')[0];
const historial = code.split('async function obtenerMovimientosDeTurno')[1];

test('liquidación requiere Prisma Client con ledger disponible', () => {
  assert.match(liquidar, /if \(!prisma\.liquidacion_ruta\)/);
  assert.match(liquidar, /throw errorHTTP\([^;]+503\)/s);
});
test('registro ledger es obligatorio dentro de transacción y no ignora P2021', () => {
  assert.match(liquidar, /await tx\.liquidacion_ruta\.create\(/);
  assert.doesNotMatch(liquidar, /catch\s*\([^)]*\)\s*\{[^}]*P2021/);
});
test('historial atribuye rutas mediante FK id_caja_turno', () => {
  assert.match(historial, /prisma\.liquidacion_ruta\.findMany\(/);
  assert.match(historial, /where: \{ id_caja_turno: idCajaTurno \}/);
  assert.doesNotMatch(historial, /prisma\.hoja_ruta\.findMany\(/);
});
test('historial digital excluye cobros en efectivo', () => {
  assert.match(historial, /metodo_pago: \{ not: 'Efectivo' \}/);
});
