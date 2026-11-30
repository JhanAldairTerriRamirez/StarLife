import test from 'node:test';
import assert from 'node:assert/strict';

import {
    validarApertura,
    validarGasto,
    validarAnulacionGasto,
    dineroEnCentimos,
} from '../caja.validation.js';
import { CajaService } from '../caja.service.js';

function crearMockCajaDb(seed = {}) {
    const state = {
        turnos: structuredClone(seed.turnos || []),
        gastos: structuredClone(seed.gastos || []),
        nextTurnoId: seed.nextTurnoId || 1,
        nextGastoId: seed.nextGastoId || 1,
    };

    const makeClient = (working) => ({
        async $queryRaw(strings, ...values) {
            const sql = strings.join('?').toLowerCase();
            if (sql.includes('from caja_turno') && sql.includes("estado_caja = 'abierta'")) {
                return working.turnos.filter((t) => t.estado_caja === 'Abierta').slice(0, 1);
            }
            return [];
        },
        caja_turno: {
            async findFirst({ where } = {}) {
                const match = working.turnos.find((t) => !where?.estado_caja || t.estado_caja === where.estado_caja);
                if (!match) return null;
                return {
                    ...structuredClone(match),
                    usuario: { id_usuario: match.id_usuario_cajero, nombre_completo: match.cajeroNombre || 'Cajero' },
                    gasto_operativo: working.gastos
                        .filter((g) => g.id_caja_turno === match.id_caja_turno)
                        .map((g) => ({ ...structuredClone(g), usuario: null })),
                };
            },
            async create({ data }) {
                if (working.turnos.some((t) => t.estado_caja === 'Abierta')) {
                    const err = new Error('uq_una_caja_abierta_global');
                    err.code = 'P2002';
                    throw err;
                }
                const row = {
                    id_caja_turno: working.nextTurnoId++,
                    fecha_apertura: new Date(),
                    total_efectivo_caja: '0.00',
                    total_digital_validado: '0.00',
                    ...data,
                };
                working.turnos.push(row);
                return { ...structuredClone(row), usuario: { id_usuario: row.id_usuario_cajero, nombre_completo: 'Cajero' }, gasto_operativo: [] };
            },
        },
        gasto_operativo: {
            async findFirst({ where } = {}) {
                const found = working.gastos.find((g) => g.request_id === where?.request_id);
                return found ? structuredClone(found) : null;
            },
            async findUnique({ where } = {}) {
                const found = working.gastos.find((g) => g.id_gasto === where?.id_gasto);
                if (!found) return null;
                const turno = working.turnos.find((t) => t.id_caja_turno === found.id_caja_turno);
                return { ...structuredClone(found), caja_turno: turno ? structuredClone(turno) : null };
            },
            async aggregate({ where } = {}) {
                const sum = working.gastos
                    .filter((g) => g.id_caja_turno === where.id_caja_turno && Boolean(g.anulado) === Boolean(where.anulado))
                    .reduce((acc, g) => acc + Number(g.monto_gasto), 0);
                return { _sum: { monto_gasto: sum.toFixed(2) } };
            },
            async create({ data }) {
                if (data.request_id && working.gastos.some((g) => g.request_id === data.request_id)) {
                    const err = new Error('uq_gasto_request_id');
                    err.code = 'P2002';
                    throw err;
                }
                const row = {
                    id_gasto: working.nextGastoId++,
                    fecha_registro: new Date(),
                    anulado: false,
                    ...data,
                };
                working.gastos.push(row);
                return structuredClone(row);
            },
            async update({ where, data }) {
                const idx = working.gastos.findIndex((g) => g.id_gasto === where.id_gasto);
                if (idx < 0) throw new Error('Gasto no encontrado');
                working.gastos[idx] = { ...working.gastos[idx], ...data };
                return { ...structuredClone(working.gastos[idx]), usuario: { id_usuario: data.id_usuario_anulador, nombre_completo: 'Supervisor' } };
            },
        },
    });

    return {
        ...makeClient(state),
        async $transaction(fn) {
            const working = structuredClone(state);
            const res = await fn(makeClient(working));
            state.turnos = working.turnos;
            state.gastos = working.gastos;
            state.nextTurnoId = working.nextTurnoId;
            state.nextGastoId = working.nextGastoId;
            return res;
        },
    };
}

test('caja.validation valida apertura, gastos, anulación y céntimos exactos', () => {
    assert.equal(dineroEnCentimos('12.50'), 1250);
    assert.throws(() => validarApertura({ turno: 'Noche', montoApertura: '100' }));
    assert.deepEqual(validarApertura({ turno: 'Mañana', montoApertura: '150.00' }), { turno: 'Mañana', monto: 15000 });
    assert.throws(() => validarAnulacionGasto({ motivoAnulacion: 'abc' }));
    assert.equal(validarGasto({ categoriaId: 'gasolina', descripcion: 'Diesel ruta', monto: '45.50', requestId: 'req-gasto-01' }).monto, 4550);
});

test('CajaService garantiza apertura única global, gastos con requestId y anulación que libera saldo', async () => {
    const db = crearMockCajaDb();
    const service = new CajaService(db);

    const inicial = await service.obtenerTurno();
    assert.equal(inicial.turno, null);

    // Sin caja abierta no se puede registrar gasto
    await assert.rejects(
        () => service.registrarGasto(2, { categoriaId: 'gasolina', descripcion: 'Sin caja', monto: '10.00' }),
        (err) => err.statusCode === 403
    );

    const turno = await service.abrirTurno(3, { turno: 'Mañana', montoApertura: '100.00' });
    assert.equal(turno.estado, 'ABIERTO');

    // Segundo usuario no puede abrir caja simultánea globalmente
    await assert.rejects(
        () => service.abrirTurno(5, { turno: 'Mañana', montoApertura: '50.00' }),
        (err) => err.statusCode === 409
    );

    // Registrar gasto + deduplicación por requestId
    const g1 = await service.registrarGasto(3, {
        categoriaId: 'gasolina',
        descripcion: 'Combustible unidad 01',
        comprobante: 'B001-12',
        monto: '60.00',
        requestId: 'gasto-req-001',
    });
    assert.equal(g1.idempotente, false);

    const g1Dup = await service.registrarGasto(3, {
        categoriaId: 'gasolina',
        descripcion: 'Combustible unidad 01',
        comprobante: 'B001-12',
        monto: '60.00',
        requestId: 'gasto-req-001',
    });
    assert.equal(g1Dup.idempotente, true);

    // Gasto mayor a S/ 40 disponible falla 409
    await assert.rejects(
        () => service.registrarGasto(3, { categoriaId: 'otro', descripcion: 'Exceso', monto: '45.00' }),
        (err) => err.statusCode === 409
    );

    // Anular gasto libera saldo y permite gastar hasta 100
    const gAnul = await service.anularGasto(2, g1.gasto.idGasto, { motivoAnulacion: 'Monto digitado errado' });
    assert.equal(gAnul.gasto.anulado, true);

    const g2 = await service.registrarGasto(3, { categoriaId: 'otro', descripcion: 'Compra agua', monto: '90.00' });
    assert.equal(g2.gasto.monto, 90);
});
