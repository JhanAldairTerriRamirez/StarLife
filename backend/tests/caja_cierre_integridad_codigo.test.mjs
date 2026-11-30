import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/modules/caja/caja.service.js', import.meta.url), 'utf8');
const cierre = source.split('export async function cerrarTurno')[1].split('// ─── FASE D:')[0];
const apertura = source.split('export async function abrirTurno')[1].split('// ─── Registro')[0];
const gasto = source.split('export async function registrarGasto')[1].split('export async function anularGasto')[0];

test('cierre bloquea fila del turno antes de actualizar', () => assert.match(cierre, /FOR UPDATE/));
test('cierre comparte el cerrojo por usuario de gastos y apertura', () => {
    const lockRegex = /pg_advisory_xact_lock\(202601,\s*\$\{idUsuario\}::integer\)/;
    assert.match(apertura, lockRegex);
    assert.match(gasto, lockRegex);
    assert.match(cierre, lockRegex);
});
test('cierre evita dobles transiciones de estado', () => assert.match(cierre, /updateMany\([\s\S]*estado_caja: 'Abierta'/));
test('cierre exige observación ante descuadre y audita diferencia_cierre y observaciones_cierre', () => {
    assert.match(cierre, /hayDescuadre && \(!datos\.observaciones \|\| datos\.observaciones\.length < 5\)[\s\S]*throw errorHTTP/);
    assert.match(cierre, /diferencia_cierre:/);
    assert.match(cierre, /observaciones_cierre:/);
});
