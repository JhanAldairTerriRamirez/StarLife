import test from 'node:test';
import assert from 'node:assert/strict';

import {
    TIPOS_MOVIMIENTO_INVENTARIO,
    registrarLlenadoSchema,
} from '../inventario.schema.js';
import { InventarioService } from '../inventario.service.js';

function crearMockInventarioDb(seedEstado, { retrasoMs = 5, inyectarErrorPrimero = null } = {}) {
    const waitTick = (ms = retrasoMs) => new Promise((resolve) => setTimeout(resolve, ms));
    const committed = structuredClone(seedEstado);
    const lockTails = new Map();
    const writeTrace = [];
    let attemptCount = 0;

    async function acquireMutex(key) {
        const prev = lockTails.get(key) || Promise.resolve();
        let release;
        const current = new Promise((r) => {
            release = r;
        });
        const nextTail = prev.then(() => current);
        lockTails.set(key, nextTail);
        await prev;
        return () => {
            release();
            if (lockTails.get(key) === nextTail) lockTails.delete(key);
        };
    }

    return {
        writeTrace,
        getAttemptCount: () => attemptCount,
        getCommitted: () => structuredClone(committed),
        inventario_bidon: {
            async findFirst() {
                const sorted = [...committed.inventario_bidon].sort((a, b) => b.id_inventario - a.id_inventario);
                return sorted[0] ? structuredClone(sorted[0]) : null;
            },
        },
        movimiento_inventario: {
            async findMany({ take = 50 } = {}) {
                return [...committed.movimiento_inventario]
                    .sort((a, b) => b.id_movimiento - a.id_movimiento)
                    .slice(0, take)
                    .map((m) => structuredClone(m));
            },
        },
        cuadre_diario_inventario: {
            async findMany({ take = 10 } = {}) {
                return [...(committed.cuadre_diario_inventario || [])]
                    .sort((a, b) => b.id_cuadre_inv - a.id_cuadre_inv)
                    .slice(0, take)
                    .map((c) => structuredClone(c));
            },
        },
        async $transaction(callback) {
            attemptCount += 1;
            const currentAttempt = attemptCount;
            const release = await acquireMutex('inventario_bidon:latest');
            const dirtyBalance = new Map();
            const createdMovimientos = [];

            const getBalance = () => {
                const base = [...committed.inventario_bidon].sort((a, b) => b.id_inventario - a.id_inventario)[0];
                if (!base) return null;
                return dirtyBalance.has(base.id_inventario)
                    ? structuredClone(dirtyBalance.get(base.id_inventario))
                    : structuredClone(base);
            };

            const tx = {
                async $queryRaw() {
                    await waitTick(2);
                    const b = getBalance();
                    return b ? [{ id_inventario: b.id_inventario }] : [];
                },
                inventario_bidon: {
                    async findFirst() {
                        await waitTick();
                        return getBalance();
                    },
                    async update({ where, data }) {
                        await waitTick();
                        const actual = getBalance();
                        if (!actual || actual.id_inventario !== where.id_inventario) {
                            throw new Error('Balance no encontrado');
                        }
                        const actualizado = { ...actual, ...data };
                        writeTrace.push({ tabla: 'inventario_bidon', op: 'update', id: where.id_inventario });
                        dirtyBalance.set(where.id_inventario, actualizado);
                        return structuredClone(actualizado);
                    },
                },
                movimiento_inventario: {
                    async create({ data }) {
                        await waitTick();
                        const nuevo = {
                            id_movimiento: (committed.nextMovId || 1) + createdMovimientos.length,
                            fecha_movimiento: new Date(),
                            ...data,
                        };
                        writeTrace.push({ tabla: 'movimiento_inventario', op: 'create', id: nuevo.id_movimiento });
                        createdMovimientos.push(nuevo);
                        return structuredClone(nuevo);
                    },
                },
            };

            try {
                if (inyectarErrorPrimero && currentAttempt === 1) {
                    const err = new Error('Simulated conflict');
                    err.code = inyectarErrorPrimero;
                    throw err;
                }
                const res = await callback(tx);
                for (const [id, row] of dirtyBalance.entries()) {
                    const idx = committed.inventario_bidon.findIndex((b) => b.id_inventario === id);
                    if (idx >= 0) committed.inventario_bidon[idx] = row;
                }
                for (const m of createdMovimientos) {
                    committed.movimiento_inventario.push(m);
                    committed.nextMovId = (committed.nextMovId || 1) + 1;
                }
                return res;
            } finally {
                release();
            }
        },
    };
}

test('inventarioSchema respeta CHECK chk_tipo_movimiento y valida cantidad positiva entera', () => {
    assert.deepEqual(TIPOS_MOVIMIENTO_INVENTARIO, [
        'Ingreso por Llenado/Producción',
        'Salida a Ruta de Despacho',
        'Retorno de Vacíos desde Ruta',
        'Baja Definitiva por Merma',
        'Compra y Alta de Bidones Nuevos',
    ]);
    assert.equal(registrarLlenadoSchema.parse({ cantidad: '25' }).cantidad, 25);
    assert.throws(() => registrarLlenadoSchema.parse({ cantidad: 0 }));
    assert.throws(() => registrarLlenadoSchema.parse({ cantidad: -3 }));
    assert.throws(() => registrarLlenadoSchema.parse({ cantidad: 12.5 }));
});

test('obtenerEstadoInventario retorna stock null cuando inventario_bidon está vacío y formatea balance real cuando existe', async () => {
    const dbVacia = crearMockInventarioDb({
        nextMovId: 1,
        inventario_bidon: [],
        movimiento_inventario: [],
        cuadre_diario_inventario: [],
    });
    const svcVacia = new InventarioService(dbVacia);
    const vacio = await svcVacia.obtenerEstadoInventario();
    assert.equal(vacio.stock, null);
    assert.deepEqual(vacio.movimientos, []);

    const dbConDatos = crearMockInventarioDb({
        nextMovId: 2,
        inventario_bidon: [
            {
                id_inventario: 1,
                stock_llenos_planta: 20,
                stock_vacios_planta: 30,
                stock_clientes_custodia: 19,
                stock_mermas_bajas: 0,
                total_parque_empresa: 69,
                fecha_balance: new Date('2026-11-28T10:00:00Z'),
            },
        ],
        movimiento_inventario: [
            {
                id_movimiento: 1,
                id_inventario: 1,
                tipo_movimiento: 'Ingreso por Llenado/Producción',
                cantidad_bidones: 10,
                origen_ubicacion: 'Patio de Vacíos Planta',
                destino_ubicacion: 'Almacén Llenos Planta',
                fecha_movimiento: new Date('2026-11-28T10:00:00Z'),
            },
        ],
        cuadre_diario_inventario: [
            {
                id_cuadre_inv: 1,
                id_usuario_auditor: 2,
                fecha_auditoria: new Date('2026-11-27T18:00:00Z'),
                turno_auditoria: 'Tarde',
                conteo_fisico_total: 69,
                saldo_teorico_esperado: 69,
                diferencia_balance: 0,
                resultado_evaluacion: 'Cuadrado',
                motivo_descuadre: null,
                usuario: { nombre_completo: 'Supervisor Test' },
            },
        ],
    });
    const svcDatos = new InventarioService(dbConDatos);
    const estado = await svcDatos.obtenerEstadoInventario();
    assert.equal(estado.stock.totalParque, 69);
    assert.equal(estado.stock.totalCalculado, 69);
    assert.equal(estado.stock.cuadrado, true);
    assert.equal(estado.movimientos[0].tipoMovimiento, 'Ingreso por Llenado/Producción');
    assert.equal(estado.cuadres[0].auditor, 'Supervisor Test');
});

test('registrarLlenadoRapido preserva chk_balance_parque_total y rechaza stock insuficiente sin escrituras', async () => {
    const db = crearMockInventarioDb({
        nextMovId: 10,
        inventario_bidon: [
            {
                id_inventario: 1,
                stock_llenos_planta: 20,
                stock_vacios_planta: 30,
                stock_clientes_custodia: 19,
                stock_mermas_bajas: 0,
                total_parque_empresa: 69,
                fecha_balance: new Date('2026-11-28T10:00:00Z'),
            },
        ],
        movimiento_inventario: [],
    });
    const service = new InventarioService(db);

    const res = await service.registrarLlenadoRapido({ payload: { cantidad: 12 } });
    assert.equal(res.stock.llenos, 32);
    assert.equal(res.stock.vacios, 18);
    assert.equal(res.stock.totalCalculado, 69);
    assert.equal(res.stock.cuadrado, true);
    assert.equal(res.movimiento.tipoMovimiento, 'Ingreso por Llenado/Producción');
    assert.equal(res.movimiento.cantidadBidones, 12);

    const writesAntes = db.writeTrace.length;
    await assert.rejects(
        () => service.registrarLlenadoRapido({ payload: { cantidad: 25 } }),
        (err) => err.statusCode === 409 && /Stock insuficiente/i.test(err.message)
    );
    assert.equal(db.writeTrace.length, writesAntes);
});

test('Concurrencia Llenado Rápido: dos solicitudes paralelas de 15 sobre 20 vacíos serializan con FOR UPDATE', async () => {
    const db = crearMockInventarioDb(
        {
            nextMovId: 1,
            inventario_bidon: [
                {
                    id_inventario: 1,
                    stock_llenos_planta: 20,
                    stock_vacios_planta: 20,
                    stock_clientes_custodia: 29,
                    stock_mermas_bajas: 0,
                    total_parque_empresa: 69,
                    fecha_balance: new Date('2026-11-28T10:00:00Z'),
                },
            ],
            movimiento_inventario: [],
        },
        { retrasoMs: 8 }
    );
    const service = new InventarioService(db);

    const resultados = await Promise.allSettled([
        service.registrarLlenadoRapido({ payload: { cantidad: 15 } }),
        service.registrarLlenadoRapido({ payload: { cantidad: 15 } }),
    ]);

    const ok = resultados.filter((r) => r.status === 'fulfilled');
    const fail = resultados.filter((r) => r.status === 'rejected');
    assert.equal(ok.length, 1);
    assert.equal(fail.length, 1);
    assert.equal(fail[0].reason.statusCode, 409);

    const committed = db.getCommitted();
    const b = committed.inventario_bidon[0];
    assert.equal(b.stock_llenos_planta, 35);
    assert.equal(b.stock_vacios_planta, 5);
    assert.equal(b.stock_llenos_planta + b.stock_vacios_planta + b.stock_clientes_custodia + b.stock_mermas_bajas, 69);
    assert.equal(committed.movimiento_inventario.length, 1);
});

test('Reintento transitorio P2034 y validación defensiva contra parque inconsistente', async () => {
    const dbRetry = crearMockInventarioDb(
        {
            nextMovId: 1,
            inventario_bidon: [
                {
                    id_inventario: 1,
                    stock_llenos_planta: 20,
                    stock_vacios_planta: 30,
                    stock_clientes_custodia: 19,
                    stock_mermas_bajas: 0,
                    total_parque_empresa: 69,
                    fecha_balance: new Date('2026-11-28T10:00:00Z'),
                },
            ],
            movimiento_inventario: [],
        },
        { inyectarErrorPrimero: 'P2034' }
    );
    const svcRetry = new InventarioService(dbRetry);
    const ok = await svcRetry.registrarLlenadoRapido({ payload: { cantidad: 5 } });
    assert.equal(ok.stock.llenos, 25);
    assert.equal(dbRetry.getAttemptCount(), 2);

    const dbDescuadrada = crearMockInventarioDb({
        nextMovId: 1,
        inventario_bidon: [
            {
                id_inventario: 1,
                stock_llenos_planta: 10,
                stock_vacios_planta: 10,
                stock_clientes_custodia: 10,
                stock_mermas_bajas: 0,
                total_parque_empresa: 69,
                fecha_balance: new Date('2026-11-28T10:00:00Z'),
            },
        ],
        movimiento_inventario: [],
    });
    const svcDescuadrada = new InventarioService(dbDescuadrada);
    await assert.rejects(
        () => svcDescuadrada.registrarLlenadoRapido({ payload: { cantidad: 5 } }),
        (err) => err.statusCode === 409 && /total_parque_empresa/i.test(err.message)
    );
    assert.equal(dbDescuadrada.writeTrace.length, 0);
});
