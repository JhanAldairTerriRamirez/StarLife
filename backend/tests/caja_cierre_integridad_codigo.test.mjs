import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('../src/modules/caja/caja.service.js', import.meta.url), 'utf8');
const cierre = source.split('export async function cerrarTurno')[1].split('// ─── FASE D:')[0];
test('cierre bloquea fila del turno antes de actualizar', () => assert.match(cierre, /FOR UPDATE/));
test('cierre comparte el cerrojo de gastos y apertura', () => assert.match(cierre, /pg_advisory_xact_lock\(2026, 1701\)/));
test('cierre evita dobles transiciones de estado', () => assert.match(cierre, /updateMany\([\s\S]*estado_caja: 'Abierta'/));
test('cierre no pierde observaciones de descuadre', () => assert.match(cierre, /arqueo\.diferenciaCentimos !== 0[\s\S]*throw errorHTTP/));
