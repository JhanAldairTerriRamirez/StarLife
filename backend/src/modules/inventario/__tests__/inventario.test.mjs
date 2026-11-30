import test from 'node:test';
import assert from 'node:assert/strict';

import {
    TIPOS_MOVIMIENTO_INVENTARIO,
    registrarLlenadoSchema,
    registrarMermaVacioSchema,
    anularMermaSchema,
    TIPOS_FALLA_ROTURA,
    ORIGENES_MERMA_PLANTA,
} from '../inventario.schema.js';
import { InventarioService } from '../inventario.service.js';

const CAMPOS_PERMITIDOS_REGISTRO_MERMA = new Set([
    'id_parada',
    'id_hoja_ruta',
    'origen_merma',
    'cantidad_deteriorada',
    'tipo_falla_rotura',
    'motivo_baja',
    'fecha_registro',
    'stock_origen',
    'tipo_contenido',
    'estado_merma',
    'id_usuario_responsable',
    'id_movimiento',
    'request_id',
    'id_usuario_anulador',
    'stock_destino_anulacion',
    'id_movimiento_anulacion',
    'motivo_anulacion',
    'fecha_anulacion',
]);

const ORIGENES_VALIDOS_MERMA = new Set([
    'Ruta Reparto',
    'Lavado Planta',
    'Llenado Producción',
    'Almacén',
]);

const FALLAS_VALIDAS_MERMA = new Set([
    'Fisura Cuerpo',
    'Golpe Base',
    'Rotura Boca/Asa',
    'Contaminación Química/Olor',
    'Desgaste Térmico/Luz',
]);

function crearMockInventarioDb(seedEstado, { retrasoMs = 5, inyectarErrorPrimero = null, fallarCrearMovimiento = false } = {}) {
    const waitTick = (ms = retrasoMs) => new Promise((resolve) => setTimeout(resolve, ms));
    const committed = structuredClone({
        registro_merma: [],
        nextMermaId: 1,
        ...seedEstado,
    });
    const lockTails = new Map();
    const writeTrace = [];
    let attemptCount = 0;
    let failMovimiento = fallarCrearMovimiento;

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
        getCreatedMermas: () => structuredClone(committed.registro_merma || []),
        setFallarCrearMovimiento: (val) => {
            failMovimiento = val;
        },
        inventario_bidon: {
            async findFirst() {
                const sorted = [...committed.inventario_bidon].sort((a, b) => b.id_inventario - a.id_inventario);
                return sorted[0] ? structuredClone(sorted[0]) : null;
            },
        },
        registro_merma: {
            async findMany({ take = 50 } = {}) {
                return [...(committed.registro_merma || [])]
                    .sort((a, b) => b.id_merma - a.id_merma)
                    .slice(0, take)
                    .map((rm) => structuredClone(rm));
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
            const dirtyMermas = new Map();
            const createdMovimientos = [];
            const createdMermas = [];
            const createdCuadres = [];
            const createdIncidencias = [];

            const getBalance = () => {
                const base = [...committed.inventario_bidon].sort((a, b) => b.id_inventario - a.id_inventario)[0];
                if (!base) return null;
                return dirtyBalance.has(base.id_inventario)
                    ? structuredClone(dirtyBalance.get(base.id_inventario))
                    : structuredClone(base);
            };

            const getMermasVisibles = () => {
                const base = (committed.registro_merma || []).map((m) =>
                    dirtyMermas.has(m.id_merma) ? dirtyMermas.get(m.id_merma) : m
                );
                return [...base, ...createdMermas];
            };

            const getMovsVisibles = () => [...committed.movimiento_inventario, ...createdMovimientos];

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
                registro_merma: {
                    async findFirst({ where } = {}) {
                        await waitTick();
                        const found = getMermasVisibles().find((m) =>
                            where?.request_id ? m.request_id === where.request_id : true
                        );
                        return found ? structuredClone(found) : null;
                    },
                    async findUnique({ where } = {}) {
                        await waitTick();
                        const found = getMermasVisibles().find((m) => m.id_merma === where?.id_merma);
                        return found ? structuredClone(found) : null;
                    },
                    async update({ where, data }) {
                        await waitTick();
                        const found = getMermasVisibles().find((m) => m.id_merma === where.id_merma);
                        if (!found) throw new Error('Merma no encontrada');
                        const actualizado = { ...found, ...data };
                        dirtyMermas.set(where.id_merma, actualizado);
                        writeTrace.push({ tabla: 'registro_merma', op: 'update', id: where.id_merma });
                        return structuredClone(actualizado);
                    },
                    async create({ data }) {
                        await waitTick();
                        if (!data || typeof data !== 'object') {
                            throw new Error('Payload inválido para registro_merma.create');
                        }

                        // Rechazar campos desconocidos
                        for (const key of Object.keys(data)) {
                            if (!CAMPOS_PERMITIDOS_REGISTRO_MERMA.has(key)) {
                                throw new Error(`Campo desconocido "${key}" no existe en tabla registro_merma`);
                            }
                        }

                        // Validar id_parada
                        if (data.id_parada !== null && typeof data.id_parada !== 'number') {
                            throw new Error('id_parada debe ser un entero o null');
                        }

                        // Validar origen_merma (obligatorio y check chk_origen_merma)
                        if (!data.origen_merma || typeof data.origen_merma !== 'string') {
                            throw new Error('origen_merma es obligatorio en registro_merma');
                        }
                        if (!ORIGENES_VALIDOS_MERMA.has(data.origen_merma)) {
                            throw new Error(`Valor "${data.origen_merma}" viola restricción chk_origen_merma`);
                        }

                        // Validar cantidad_deteriorada (obligatorio y check chk_cantidad_merma > 0)
                        if (typeof data.cantidad_deteriorada !== 'number' || !Number.isInteger(data.cantidad_deteriorada) || data.cantidad_deteriorada <= 0) {
                            throw new Error('cantidad_deteriorada debe ser un entero positivo mayor a cero (chk_cantidad_merma)');
                        }

                        // Validar tipo_falla_rotura (obligatorio y check chk_falla_rotura)
                        if (!data.tipo_falla_rotura || typeof data.tipo_falla_rotura !== 'string') {
                            throw new Error('tipo_falla_rotura es obligatorio en registro_merma');
                        }
                        if (!FALLAS_VALIDAS_MERMA.has(data.tipo_falla_rotura)) {
                            throw new Error(`Valor "${data.tipo_falla_rotura}" viola restricción chk_falla_rotura`);
                        }

                        // Validar motivo_baja (obligatorio, no vacío, max 150)
                        if (!data.motivo_baja || typeof data.motivo_baja !== 'string' || data.motivo_baja.trim().length === 0) {
                            throw new Error('motivo_baja es obligatorio y no puede estar vacío');
                        }
                        if (data.motivo_baja.length > 150) {
                            throw new Error('motivo_baja excede la longitud máxima de 150 caracteres');
                        }

                        const nuevo = {
                            id_merma: (committed.nextMermaId || 1) + createdMermas.length,
                            fecha_registro: data.fecha_registro || new Date(),
                            ...data,
                        };
                        writeTrace.push({ tabla: 'registro_merma', op: 'create', id: nuevo.id_merma });
                        createdMermas.push(nuevo);
                        return structuredClone(nuevo);
                    },
                },
                movimiento_inventario: {
                    async findFirst({ where } = {}) {
                        await waitTick();
                        const found = getMovsVisibles().find((m) => {
                            if (where?.request_id) return m.request_id === where.request_id;
                            if (where?.id_movimiento) return m.id_movimiento === where.id_movimiento;
                            return false;
                        });
                        return found ? structuredClone(found) : null;
                    },
                    async create({ data }) {
                        await waitTick();
                        if (failMovimiento) {
                            throw new Error('Simulated failure during movimiento_inventario.create');
                        }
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
                cuadre_diario_inventario: {
                    async findFirst({ where } = {}) {
                        await waitTick();
                        const all = [...(committed.cuadre_diario_inventario || []), ...createdCuadres];
                        const match = all.find((c) => {
                            if (where?.turno_auditoria && c.turno_auditoria !== where.turno_auditoria) return false;
                            if (where?.fecha_auditoria?.gte && new Date(c.fecha_auditoria) < where.fecha_auditoria.gte) return false;
                            if (where?.fecha_auditoria?.lt && new Date(c.fecha_auditoria) >= where.fecha_auditoria.lt) return false;
                            return true;
                        });
                        return match ? structuredClone(match) : null;
                    },
                    async create({ data }) {
                        await waitTick();
                        const nuevo = {
                            id_cuadre_inv: (committed.cuadre_diario_inventario?.length || 0) + createdCuadres.length + 1,
                            ...data,
                        };
                        createdCuadres.push(nuevo);
                        return structuredClone(nuevo);
                    },
                },
                incidencia_operativa: {
                    async create({ data }) {
                        await waitTick();
                        const nuevo = {
                            id_incidencia: (committed.incidencia_operativa?.length || 0) + createdIncidencias.length + 1,
                            fecha_registro: new Date(),
                            ...data,
                        };
                        createdIncidencias.push(nuevo);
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
                for (const [id, row] of dirtyMermas.entries()) {
                    const idx = committed.registro_merma.findIndex((m) => m.id_merma === id);
                    if (idx >= 0) committed.registro_merma[idx] = row;
                }
                for (const m of createdMovimientos) {
                    committed.movimiento_inventario.push(m);
                    committed.nextMovId = (committed.nextMovId || 1) + 1;
                }
                for (const rm of createdMermas) {
                    committed.registro_merma.push(rm);
                    committed.nextMermaId = (committed.nextMermaId || 1) + 1;
                }
                if (!committed.cuadre_diario_inventario) committed.cuadre_diario_inventario = [];
                committed.cuadre_diario_inventario.push(...createdCuadres);
                if (!committed.incidencia_operativa) committed.incidencia_operativa = [];
                committed.incidencia_operativa.push(...createdIncidencias);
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
        'Devolución de Llenos desde Ruta',
        'Baja Definitiva por Merma',
        'Compra y Alta de Bidones Nuevos',
        'Ajuste por Venta de Envase Nuevo',
        'Corrección/Anulación de Merma',
        'Ingreso por Excedente de Cliente en Ruta',
        'Devolución de Excedente a Cliente',
        'Alta por Sobrante Confirmado',
        'Baja por Pérdida',
        'Ajuste de Custodia Clientes',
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
                stock_en_ruta: 5,
                stock_clientes_custodia: 14,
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
    assert.equal(estado.stock.enRuta, 5);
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
                stock_en_ruta: 5,
                stock_clientes_custodia: 14,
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
    assert.equal(b.stock_llenos_planta + b.stock_vacios_planta + (b.stock_en_ruta || 0) + b.stock_clientes_custodia + b.stock_mermas_bajas, 69);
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

test('registrarMermaVacioSchema valida tipos estrictos, las 5 fallas válidas y rechaza motivo ausente o corto (< 5 caracteres)', () => {
    // 1. Valida las 5 fallas válidas de TIPOS_FALLA_ROTURA
    assert.deepEqual(TIPOS_FALLA_ROTURA, [
        'Fisura Cuerpo',
        'Golpe Base',
        'Rotura Boca/Asa',
        'Contaminación Química/Olor',
        'Desgaste Térmico/Luz',
    ]);

    for (const falla of TIPOS_FALLA_ROTURA) {
        const parsed = registrarMermaVacioSchema.parse({
            cantidad: 2,
            tipoFallaRotura: falla,
            motivoBaja: 'Descarte tras inspección de lavado',
            requestId: 'req-schema-falla-001',
        });
        assert.equal(parsed.tipoFallaRotura, falla);
        assert.equal(parsed.origenMerma, 'Lavado Planta'); // default
    }

    // 2. Acepta origenMerma 'Almacén'
    const conAlmacen = registrarMermaVacioSchema.parse({
        cantidad: 1,
        tipoFallaRotura: 'Golpe Base',
        motivoBaja: 'Caída accidental en almacén',
        origenMerma: 'Almacén',
        requestId: 'req-schema-almacen-001',
    });
    assert.equal(conAlmacen.origenMerma, 'Almacén');

    // 2b. requestId obligatorio en schema
    assert.throws(
        () => registrarMermaVacioSchema.parse({
            cantidad: 1,
            tipoFallaRotura: 'Fisura Cuerpo',
            motivoBaja: 'Fisura detectada sin requestId',
        }),
        (err) => err.name === 'ZodError'
    );

    // 3. Validación estricta: rechaza booleano true (no coerciona a 1)
    assert.throws(
        () => registrarMermaVacioSchema.parse({
            cantidad: true,
            tipoFallaRotura: 'Fisura Cuerpo',
            motivoBaja: 'Fisura detectada',
        }),
        (err) => err.name === 'ZodError'
    );

    // 4. Validación estricta: rechaza cadenas de texto numéricas
    assert.throws(
        () => registrarMermaVacioSchema.parse({
            cantidad: '3',
            tipoFallaRotura: 'Fisura Cuerpo',
            motivoBaja: 'Fisura detectada',
        }),
        (err) => err.name === 'ZodError'
    );

    // 5. Validación estricta: rechaza flotantes / decimales
    assert.throws(
        () => registrarMermaVacioSchema.parse({
            cantidad: 2.5,
            tipoFallaRotura: 'Fisura Cuerpo',
            motivoBaja: 'Fisura detectada',
        }),
        (err) => err.name === 'ZodError'
    );

    // 6. Validación estricta: rechaza 0 y negativos
    assert.throws(() => registrarMermaVacioSchema.parse({
        cantidad: 0,
        tipoFallaRotura: 'Fisura Cuerpo',
        motivoBaja: 'Fisura detectada',
    }));
    assert.throws(() => registrarMermaVacioSchema.parse({
        cantidad: -1,
        tipoFallaRotura: 'Fisura Cuerpo',
        motivoBaja: 'Fisura detectada',
    }));

    // 7. motivoBaja obligatorio: rechaza si está ausente
    assert.throws(
        () => registrarMermaVacioSchema.parse({
            cantidad: 1,
            tipoFallaRotura: 'Fisura Cuerpo',
        }),
        (err) => err.name === 'ZodError'
    );

    // 8. motivoBaja: rechaza si tiene menos de 5 caracteres
    assert.throws(
        () => registrarMermaVacioSchema.parse({
            cantidad: 1,
            tipoFallaRotura: 'Fisura Cuerpo',
            motivoBaja: 'Roto', // 4 caracteres (< 5)
        }),
        (err) => err.name === 'ZodError'
    );

    // 9. motivoBaja: aplica trim y rechaza si tras trim queda corto
    assert.throws(
        () => registrarMermaVacioSchema.parse({
            cantidad: 1,
            tipoFallaRotura: 'Fisura Cuerpo',
            motivoBaja: '   ab   ',
        }),
        (err) => err.name === 'ZodError'
    );

    // 10. Rechaza origen de merma no permitido en planta (ej. 'Ruta Reparto')
    assert.throws(
        () => registrarMermaVacioSchema.parse({
            cantidad: 1,
            tipoFallaRotura: 'Fisura Cuerpo',
            motivoBaja: 'Rotura reportada en ruta',
            origenMerma: 'Ruta Reparto',
        }),
        (err) => err.name === 'ZodError'
    );

    // 11. Rechaza falla no permitida por CHECK
    assert.throws(
        () => registrarMermaVacioSchema.parse({
            cantidad: 1,
            tipoFallaRotura: 'Falla Inventada No Valida',
            motivoBaja: 'Motivo de prueba',
        }),
        (err) => err.name === 'ZodError'
    );

    // Confirma que registrarLlenadoSchema no fue modificado
    assert.equal(registrarLlenadoSchema.parse({ cantidad: '10' }).cantidad, 10);
});

test('registrarMermaVacio comprueba los 5 campos guardados en registro_merma, preserva balance y registra movimiento', async () => {
    const db = crearMockInventarioDb({
        nextMovId: 10,
        nextMermaId: 1,
        inventario_bidon: [
            {
                id_inventario: 1,
                stock_llenos_planta: 20,
                stock_vacios_planta: 30,
                stock_en_ruta: 5,
                stock_clientes_custodia: 14,
                stock_mermas_bajas: 0,
                total_parque_empresa: 69,
                fecha_balance: new Date('2026-11-28T10:00:00Z'),
            },
        ],
        movimiento_inventario: [],
        registro_merma: [],
    });
    const service = new InventarioService(db);

    const res = await service.registrarMermaVacio({
        payload: {
            cantidad: 3,
            tipoFallaRotura: 'Fisura Cuerpo',
            motivoBaja: 'Fisura severa en el cuerpo detectada durante el proceso de lavado',
            origenMerma: 'Lavado Planta',
            requestId: 'req-merma-lavado-001',
        },
    });

    // 1. Comprueba stock y balance patrimonial total
    assert.equal(res.stock.llenos, 20);
    assert.equal(res.stock.vacios, 27);
    assert.equal(res.stock.enRuta, 5);
    assert.equal(res.stock.custodia, 14);
    assert.equal(res.stock.mermas, 3);
    assert.equal(res.stock.totalCalculado, 69);
    assert.equal(res.stock.cuadrado, true);

    // 2. Comprueba formateo retornado de registro_merma (formatearRegistroMerma)
    assert.equal(res.merma.idParada, null);
    assert.equal(res.merma.origenMerma, 'Lavado Planta');
    assert.equal(res.merma.cantidadDeteriorada, 3);
    assert.equal(res.merma.tipoFallaRotura, 'Fisura Cuerpo');
    assert.equal(res.merma.motivoBaja, 'Fisura severa en el cuerpo detectada durante el proceso de lavado');

    // 3. Comprueba exactamente los cinco campos guardados en BD (mock)
    const mermasGuardadas = db.getCreatedMermas();
    assert.equal(mermasGuardadas.length, 1);
    const mGuardada = mermasGuardadas[0];
    assert.equal(mGuardada.id_parada, null, 'Campo 1: id_parada debe ser null');
    assert.equal(mGuardada.origen_merma, 'Lavado Planta', 'Campo 2: origen_merma');
    assert.equal(mGuardada.cantidad_deteriorada, 3, 'Campo 3: cantidad_deteriorada');
    assert.equal(mGuardada.tipo_falla_rotura, 'Fisura Cuerpo', 'Campo 4: tipo_falla_rotura');
    assert.equal(mGuardada.motivo_baja, 'Fisura severa en el cuerpo detectada durante el proceso de lavado', 'Campo 5: motivo_baja');

    // 4. Comprueba datos del movimiento de inventario
    assert.equal(res.movimiento.tipoMovimiento, 'Baja Definitiva por Merma');
    assert.equal(res.movimiento.cantidadBidones, 3);
    assert.equal(res.movimiento.origenUbicacion, 'Patio de Vacíos Planta');
    assert.equal(res.movimiento.destinoUbicacion, 'Almacén Mermas');

    // 5. Rechaza stock insuficiente (409)
    await assert.rejects(
        () => service.registrarMermaVacio({
            payload: {
                cantidad: 35,
                tipoFallaRotura: 'Golpe Base',
                motivoBaja: 'Base rajada por impacto',
                requestId: 'req-merma-insuficiente-001',
            },
        }),
        (err) => err.statusCode === 409 && /Stock insuficiente de vacíos/i.test(err.message)
    );
});

test('registrarMermaVacio retorna 404 si no existe registro inicial en inventario_bidon', async () => {
    const dbVacia = crearMockInventarioDb({
        nextMovId: 1,
        nextMermaId: 1,
        inventario_bidon: [],
        movimiento_inventario: [],
        registro_merma: [],
    });
    const service = new InventarioService(dbVacia);

    await assert.rejects(
        () => service.registrarMermaVacio({
            payload: {
                cantidad: 2,
                tipoFallaRotura: 'Rotura Boca/Asa',
                motivoBaja: 'Asa desprendida al mover lote',
                requestId: 'req-merma-vacia-404',
            },
        }),
        (err) => err.statusCode === 404 && /No existe un registro maestro inicial en inventario_bidon/i.test(err.message)
    );
    assert.equal(dbVacia.writeTrace.length, 0);
    assert.equal(dbVacia.getCreatedMermas().length, 0);
});

test('[SIMULACIÓN] Fallo al crear movimiento descarta todos los cambios (rollback completo en inventario y merma)', async () => {
    const db = crearMockInventarioDb(
        {
            nextMovId: 1,
            nextMermaId: 1,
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
            registro_merma: [],
        },
        { fallarCrearMovimiento: true }
    );
    const service = new InventarioService(db);

    await assert.rejects(
        () => service.registrarMermaVacio({
            payload: {
                cantidad: 5,
                tipoFallaRotura: 'Desgaste Térmico/Luz',
                motivoBaja: 'Plástico cristalizado por exposición solar prolongada',
                requestId: 'req-merma-rollback-001',
            },
        }),
        (err) => /Simulated failure during movimiento_inventario\.create/i.test(err.message)
    );

    // Verificar que NADA se haya persistido en el estado comprometido (rollback completo)
    const committed = db.getCommitted();
    assert.equal(committed.inventario_bidon[0].stock_vacios_planta, 30, 'Los vacíos no debieron descontarse');
    assert.equal(committed.inventario_bidon[0].stock_mermas_bajas, 0, 'Las mermas no debieron incrementarse');
    assert.equal(db.getCreatedMermas().length, 0, 'No debe quedar ningún registro_merma');
    assert.equal(committed.movimiento_inventario.length, 0, 'No debe quedar ningún movimiento_inventario');
});

test('[SIMULACIÓN] Concurrencia de mermas: serialización simulada con mutex en memoria (NOTA: simula el bloqueo y NO prueba FOR UPDATE real de PostgreSQL)', async () => {
    // NOTA EXPLICATIVA: Esta prueba unitaria verifica la lógica de serialización transaccional mediante
    // un mutex en memoria (acquireMutex). No sustituye ni valida la sentencia real SELECT ... FOR UPDATE
    // contra un motor PostgreSQL concurrente (lo cual queda PENDIENTE para pruebas de integración).
    const db = crearMockInventarioDb(
        {
            nextMovId: 1,
            nextMermaId: 1,
            inventario_bidon: [
                {
                    id_inventario: 1,
                    stock_llenos_planta: 20,
                    stock_vacios_planta: 15,
                    stock_clientes_custodia: 34,
                    stock_mermas_bajas: 0,
                    total_parque_empresa: 69,
                    fecha_balance: new Date('2026-11-28T10:00:00Z'),
                },
            ],
            movimiento_inventario: [],
            registro_merma: [],
        },
        { retrasoMs: 8 }
    );
    const service = new InventarioService(db);

    const resultados = await Promise.allSettled([
        service.registrarMermaVacio({
            payload: {
                cantidad: 12,
                tipoFallaRotura: 'Fisura Cuerpo',
                motivoBaja: 'Lote con microfisuras detectadas en lavado',
                requestId: 'req-merma-conc-001',
            },
        }),
        service.registrarMermaVacio({
            payload: {
                cantidad: 12,
                tipoFallaRotura: 'Golpe Base',
                motivoBaja: 'Golpes en base por apilamiento',
                requestId: 'req-merma-conc-002',
            },
        }),
    ]);

    const ok = resultados.filter((r) => r.status === 'fulfilled');
    const fail = resultados.filter((r) => r.status === 'rejected');
    assert.equal(ok.length, 1);
    assert.equal(fail.length, 1);
    assert.equal(fail[0].reason.statusCode, 409);

    const committed = db.getCommitted();
    const b = committed.inventario_bidon[0];
    assert.equal(b.stock_vacios_planta, 3);
    assert.equal(b.stock_mermas_bajas, 12);
    assert.equal(b.stock_llenos_planta + b.stock_vacios_planta + (b.stock_en_ruta || 0) + b.stock_clientes_custodia + b.stock_mermas_bajas, 69);
    assert.equal(db.getCreatedMermas().length, 1);
    assert.equal(committed.movimiento_inventario.length, 1);
});

test('registrarMermaVacio soporta stockOrigen Llenos, deduplicación requestId y anularMerma respeta reglas de En Ruta', async () => {
    const db = crearMockInventarioDb({
        nextMovId: 10,
        nextMermaId: 20,
        inventario_bidon: [
            {
                id_inventario: 1,
                stock_llenos_planta: 15,
                stock_vacios_planta: 25,
                stock_en_ruta: 4,
                stock_clientes_custodia: 20,
                stock_mermas_bajas: 5,
                total_parque_empresa: 69,
                fecha_balance: new Date('2026-11-28T10:00:00Z'),
            },
        ],
        movimiento_inventario: [],
        registro_merma: [
            {
                id_merma: 5,
                id_parada: 10,
                id_hoja_ruta: 99,
                origen_merma: 'Ruta Reparto',
                cantidad_deteriorada: 2,
                tipo_falla_rotura: 'Golpe Base',
                motivo_baja: 'Golpe en parada',
                stock_origen: 'En Ruta',
                tipo_contenido: 'Lleno',
                estado_merma: 'Activa',
                hoja_ruta: { id_hoja_ruta: 99, estado_ruta: 'Liquidada' },
            },
        ],
    });
    const service = new InventarioService(db);

    const r1 = await service.registrarMermaVacio({
        idUsuario: 2,
        payload: {
            cantidad: 2,
            origenMerma: 'Llenado Producción',
            stockOrigen: 'Llenos',
            tipoContenido: 'Lleno',
            tipoFallaRotura: 'Fisura Cuerpo',
            motivoBaja: 'Bidón lleno rajado al sellar',
            requestId: 'req-merma-lleno-001',
        },
    });
    assert.equal(r1.stock.llenos, 13);
    assert.equal(r1.stock.mermas, 7);
    assert.equal(r1.merma.stockOrigen, 'Llenos');
    assert.equal(r1.merma.tipoContenido, 'Lleno');

    // Doble envío idempotente
    const r2 = await service.registrarMermaVacio({
        idUsuario: 2,
        payload: {
            cantidad: 2,
            origenMerma: 'Llenado Producción',
            stockOrigen: 'Llenos',
            tipoContenido: 'Lleno',
            tipoFallaRotura: 'Fisura Cuerpo',
            motivoBaja: 'Bidón lleno rajado al sellar',
            requestId: 'req-merma-lleno-001',
        },
    });
    assert.equal(r2.idempotente, true);
    assert.equal(r2.stock.llenos, 13);
    assert.equal(db.getCreatedMermas().length, 2);

    // Prohibido devolver merma de planta o de ruta Liquidada a En Ruta
    await assert.rejects(
        () =>
            service.anularMerma({
                idMerma: 5,
                idUsuario: 2,
                payload: {
                    stockDestino: 'En Ruta',
                    motivoAnulacion: 'Intento inválido hacia ruta liquidada',
                },
            }),
        (err) => err.statusCode === 409 && /Liquidada/i.test(err.message)
    );

    await assert.rejects(
        () =>
            service.anularMerma({
                idMerma: 20,
                idUsuario: 2,
                payload: {
                    stockDestino: 'En Ruta',
                    motivoAnulacion: 'Intento inválido en merma planta',
                },
            }),
        (err) => err.statusCode === 409 && /merma de planta/i.test(err.message)
    );

    // Anulación válida a Vacíos
    const validAnul = anularMermaSchema.parse({
        stockDestino: 'Vacíos',
        motivoAnulacion: 'Se recuperó tras limpieza profunda',
    });
    const rAnul = await service.anularMerma({ idMerma: 20, idUsuario: 2, payload: validAnul });
    assert.equal(rAnul.stock.vacios, 27);
    assert.equal(rAnul.stock.mermas, 5);
    assert.equal(rAnul.merma.estadoMerma, 'Anulada');
    assert.equal(rAnul.merma.stockDestinoAnulacion, 'Vacíos');

    // Reintento de anulación sobre merma ya anulada falla 409
    await assert.rejects(
        () => service.anularMerma({ idMerma: 20, idUsuario: 2, payload: validAnul }),
        (err) => err.statusCode === 409 && /anulada previamente/i.test(err.message)
    );
});

test('Parte 5 Cuadre Diario: evalúa 5 stocks sin compensar llenos/vacíos, bloquea turno duplicado y crea incidencia', async () => {
    const db = crearMockInventarioDb({
        nextMovId: 1,
        nextMermaId: 1,
        inventario_bidon: [
            {
                id_inventario: 1,
                stock_llenos_planta: 10,
                stock_vacios_planta: 20,
                stock_en_ruta: 5,
                stock_clientes_custodia: 30,
                stock_mermas_bajas: 4,
                total_parque_empresa: 69,
                fecha_balance: new Date('2026-11-30T10:00:00Z'),
            },
        ],
        movimiento_inventario: [],
        registro_merma: [],
    });
    const service = new InventarioService(db);

    // 1. Cuadre exacto Mañana (10 + 20 + 5 = 35)
    const c1 = await service.registrarCuadreDiario({
        idUsuarioAuditor: 2,
        payload: {
            turnoAuditoria: 'Cierre Mañana',
            plantaLlenos: 10,
            plantaVacios: 20,
            vehiculosLlenos: 3,
            vehiculosVacios: 2,
            motivoDescuadre: '',
        },
    });
    assert.equal(c1.cuadre.resultadoEvaluacion, 'Cuadrado Exacto');
    assert.equal(c1.cuadre.estadoCuadre, 'Conforme');
    assert.equal(c1.incidencias.length, 0);

    // 2. Duplicado mismo turno hoy rechazado 409
    await assert.rejects(
        () =>
            service.registrarCuadreDiario({
                idUsuarioAuditor: 2,
                payload: { turnoAuditoria: 'Cierre Mañana', plantaLlenos: 10, plantaVacios: 20, vehiculosLlenos: 5, vehiculosVacios: 0 },
            }),
        (err) => err.statusCode === 409
    );

    // 3. Discrepancia opuesta (+1 lleno, -1 vacío) no compensa: genera 2 incidencias separadas y estado Pendiente
    const c2 = await service.registrarCuadreDiario({
        idUsuarioAuditor: 2,
        payload: {
            turnoAuditoria: 'Cierre Diario/Noche',
            plantaLlenos: 11,
            plantaVacios: 19,
            vehiculosLlenos: 5,
            vehiculosVacios: 0,
            motivoDescuadre: 'Un lleno extra y un vacío menos en patio',
        },
    });
    assert.equal(c2.cuadre.estadoCuadre, 'Pendiente');
    assert.equal(c2.incidencias.length, 2);
});
