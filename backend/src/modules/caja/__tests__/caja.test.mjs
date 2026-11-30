import test from 'node:test';
import assert from 'node:assert/strict';

import {
    validarApertura,
    validarGasto,
    validarAnulacionGasto,
    validarLiquidacion,
    validarResolucionIncidencia,
    validarCierre,
    validarCodigoOperacion,
    validarRechazoPago,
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

test('Parte 3 Liquidación y Resumen: separa esperados de llenos/vacíos, evita doble conteo de mermas y valida resoluciones', () => {
    assert.throws(() => validarLiquidacion({ mermasAdicionales: 1, motivoMerma: 'abc' }));
    assert.throws(() => validarResolucionIncidencia({ accionResolucion: 'Inventada', motivoResolucion: 'Valido' }));
    assert.equal(
        validarResolucionIncidencia({ accionResolucion: 'Baja por Pérdida', motivoResolucion: 'Envase perdido en ruta' }).accionResolucion,
        'Baja por Pérdida'
    );

    const svc = new CajaService({});
    const resumen = svc._resumirHojaRutaParaLiquidacion({
        id_hoja_ruta: 10,
        codigo_ruta: 'HR-TEST-10',
        turno_despacho: 'Mañana',
        fecha_despacho: new Date('2026-11-30T00:00:00.000Z'),
        estado_ruta: 'Completada',
        bidones_cargados_salida: 12,
        usuario: { nombre_completo: 'Chofer Test' },
        vehiculo: { placa_rodaje: 'H1-111', marca_modelo: 'Camioneta' },
        registro_merma: [
            { id_merma: 50, cantidad_deteriorada: 1, tipo_contenido: 'Lleno', estado_merma: 'Activa' },
        ],
        parada_ruta: [
            {
                id_parada: 101,
                estado_visita: 'Visitado y Entregado',
                cobranza_realizada: '80.00',
                registro_merma: [
                    { id_merma: 50, cantidad_deteriorada: 1, tipo_contenido: 'Lleno', estado_merma: 'Activa' },
                    { id_merma: 51, cantidad_deteriorada: 2, tipo_contenido: 'Vacío', estado_merma: 'Activa' },
                    { id_merma: 52, cantidad_deteriorada: 3, tipo_contenido: 'Vacío', estado_merma: 'Anulada' },
                ],
                pedido: {
                    detalle_pedido: [{ cantidad: 8, producto: { codigo_producto: 'BID-20L-PUR', es_retornable: true } }],
                    intercambio_envases: { bidones_entregados_llenos: 8, bidones_recibidos_vacios: 6 },
                },
            },
        ],
    });

    assert.equal(resumen.mermasRutaLlenos, 1);
    assert.equal(resumen.mermasRutaVacios, 2);
    assert.equal(resumen.mermasRutaRegistradas, 3);
    // 12 cargados - 8 entregados - 1 merma lleno = 3 llenos esperados
    assert.equal(resumen.llenosDevueltosEsperados, 3);
    // 6 vacíos recogidos - 2 merma vacía = 4 vacíos esperados
    assert.equal(resumen.vaciosEsperados, 4);
    assert.equal(resumen.efectivoRecaudado, 80);
});

test('Parte 4 Validaciones Cierre y Yape: exige código válido, observaciones de rechazo y monto contado', () => {
    assert.throws(() => validarCodigoOperacion('123'));
    assert.throws(() => validarCodigoOperacion('undefined'));
    assert.equal(validarCodigoOperacion(' YAPE-998811 '), 'YAPE-998811');
    assert.throws(() => validarRechazoPago({ motivo: 'mal' }));
    assert.equal(validarCierre({ montoContado: '150.00', observaciones: '' }).montoContadoCent, 15000);
    assert.throws(() => validarCierre({}));
});

test('Parte 5 Integración Cliente/Caja: incluye bonificaciones en liquidación y bloquea rechazo sobre pedidos cancelados', async () => {
    const svc = new CajaService({
        $transaction: async (fn) =>
            fn({
                $queryRaw: async () => [],
                pago: {
                    findUnique: async () => ({
                        id_pago: 90,
                        id_pedido: 10,
                        estado_pago: 'Pendiente',
                        pedido: { estado_pedido: 'Cancelado' },
                    }),
                },
            }),
    });

    const resumenBonif = svc._resumirHojaRutaParaLiquidacion({
        id_hoja_ruta: 77,
        codigo_ruta: 'HR-BONIF-01',
        fecha_despacho: new Date('2026-11-30T05:00:00Z'),
        turno_despacho: 'Mañana',
        estado_ruta: 'Completada',
        bidones_cargados_salida: 15,
        parada_ruta: [
            {
                id_parada: 1,
                estado_visita: 'Visitado y Entregado',
                cobranza_realizada: '40.00',
                registro_merma: [],
                pedido: {
                    detalle_pedido: [{ cantidad: 10, producto: { codigo_producto: 'BID-20L-PUR', es_retornable: true } }],
                    intercambio_envases: {
                        bidones_entregados_llenos: 11,
                        bonificacion_recargas_entregadas: 1,
                        bidones_recibidos_vacios: 10,
                    },
                },
            },
        ],
    });
    assert.equal(resumenBonif.llenosEntregados, 11);
    assert.equal(resumenBonif.llenosDevueltosEsperados, 4);

    await assert.rejects(
        () => svc.rechazarPagoDigital(1, 90, { motivo: 'Comprobante ilegible' }),
        (err) => err?.statusCode === 409 && /Cancelado/i.test(err.message)
    );
});

test('Parte 6 Caja: excluye pedidos cancelados de pagos pendientes, reconcilia efectivo y expone historial/clientes', async () => {
    const queries = [];
    const pagosActualizados = [];
    let obsTurnoActualizadas = '';

    const svc = new CajaService({
        pago: {
            findMany: async (args) => {
                queries.push(args?.where);
                if (args?.where?.estado_pago?.in) {
                    return [
                        {
                            id_pago: 1,
                            id_pedido: 101,
                            metodo_pago: 'Yape',
                            estado_pago: 'Pendiente',
                            monto_pagado: '40.00',
                            fecha_pago: new Date('2026-11-30T15:00:00Z'),
                            pedido: { codigo_pedido: '#SL-0101', estado_pedido: 'Pendiente', cliente: { razon_social: 'Bodega Sol' } },
                        },
                        {
                            id_pago: 2,
                            id_pedido: 102,
                            metodo_pago: 'Yape',
                            estado_pago: 'Pendiente',
                            monto_pagado: '40.00',
                            fecha_pago: new Date('2026-11-30T15:05:00Z'),
                            pedido: { codigo_pedido: '#SL-0102', estado_pedido: 'Cancelado', cliente: { razon_social: 'Bodega Cancelada' } },
                        },
                    ];
                }
                return [];
            },
        },
        caja_turno: {
            findMany: async () => [
                {
                    id_caja_turno: 3,
                    id_usuario_cajero: 1,
                    fecha_apertura: new Date('2026-11-30T13:00:00Z'),
                    fecha_cierre: new Date('2026-11-30T22:00:00Z'),
                    turno: 'Mañana',
                    monto_apertura: '100.00',
                    total_efectivo_caja: '240.00',
                    total_digital_validado: '80.00',
                    monto_cierre_real: '340.00',
                    diferencia_cierre: '0.00',
                    estado_caja: 'Cuadrada',
                    usuario: { nombre_completo: 'Cajero Test' },
                    gasto_operativo: [],
                    _count: { liquidacion_ruta: 2, pago: 3 },
                },
            ],
        },
        cliente: {
            findMany: async () => [
                {
                    id_cliente: 1,
                    tipo_documento: 'RUC',
                    numero_documento: '20601234567',
                    razon_social: 'Bodega Real S.A.C.',
                    contacto_encargado: 'Ana Torres',
                    saldo_envases_custodia: 2,
                    saldo_recargas_bonificacion: 1,
                    usuario: { telefono: '943000111', email: 'ana@real.pe', estado_activo: true },
                    direccion_entrega: [{ direccion_texto: 'Av. Pardo 500', distrito: 'Chimbote' }],
                    pedido: [
                        {
                            codigo_pedido: '#SL-0001',
                            fecha_emision: new Date(),
                            monto_total: '40.00',
                            estado_pedido: 'Entregado',
                            detalle_pedido: [{ cantidad: 10 }],
                        },
                    ],
                },
            ],
        },
        $transaction: async (fn) =>
            fn({
                $queryRaw: async () => [],
                incidencia_operativa: {
                    findUnique: async () => ({
                        id_incidencia: 15,
                        origen: 'Liquidación Ruta',
                        id_liquidacion: 8,
                        id_caja_turno: 3,
                        tipo_diferencia: 'Dinero',
                        valor_diferencia: '-10.00',
                        estado: 'Pendiente',
                    }),
                    count: async () => 0,
                    update: async ({ data }) => ({
                        id_incidencia: 15,
                        estado: data.estado,
                        accion_resolucion: data.accion_resolucion,
                        id_movimiento: null,
                        usuario: { nombre_completo: 'Supervisor' },
                    }),
                },
                liquidacion_ruta: {
                    findUnique: async () => ({
                        id_liquidacion: 8,
                        id_caja_turno: 3,
                        hoja_ruta: {
                            parada_ruta: [
                                {
                                    estado_visita: 'Visitado y Entregado',
                                    pedido: {
                                        pago: [
                                            { id_pago: 30, metodo_pago: 'Efectivo', estado_pago: 'Pendiente' },
                                        ],
                                    },
                                },
                            ],
                        },
                    }),
                    update: async () => ({}),
                },
                pago: {
                    update: async (args) => {
                        pagosActualizados.push(args);
                        return {};
                    },
                },
                caja_turno: {
                    findUnique: async () => ({ id_caja_turno: 3, observaciones_cierre: 'Faltante menor' }),
                    update: async ({ data }) => {
                        obsTurnoActualizadas = data.observaciones_cierre;
                        return {};
                    },
                },
            }),
    });

    const pagosRes = await svc.obtenerPagosDigitales();
    assert.equal(pagosRes.pendientes.length, 1);
    assert.equal(pagosRes.pendientes[0].codigo, '#SL-0101');
    assert.deepEqual(queries[0].pedido, { estado_pedido: { not: 'Cancelado' } });

    const turnosRes = await svc.obtenerHistorialTurnos();
    assert.equal(turnosRes.turnos.length, 1);
    assert.equal(turnosRes.turnos[0].liquidacionesCount, 2);

    const cliRes = await svc.obtenerClientesPlanta();
    assert.equal(cliRes.clientes.length, 1);
    assert.equal(cliRes.clientes[0].envasesCustodia, 2);
    assert.equal(cliRes.clientes[0].saldoRecargasBonificacion, 1);
    assert.equal('saldoDeudor' in cliRes.clientes[0], false);
    assert.equal('cupoMaximo' in cliRes.clientes[0], false);

    await svc.resolverIncidencia(2, 15, {
        accionResolucion: 'Ajuste Dinero',
        motivoResolucion: 'Chofer depositó saldo en caja',
        estado: 'Aprobada',
    });
    assert.equal(pagosActualizados.length, 1);
    assert.equal(pagosActualizados[0].where.id_pago, 30);
    assert.equal(pagosActualizados[0].data.estado_pago, 'Validado');
    assert.ok(pagosActualizados[0].data.fecha_pago instanceof Date);
    assert.match(obsTurnoActualizadas, /Aprobada \(Ajuste Dinero\)/);
});
