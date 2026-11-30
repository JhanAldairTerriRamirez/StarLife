import test from 'node:test';
import assert from 'node:assert/strict';

import {
    ESTADOS_VISITA_FINALES,
    TIPOS_FALLA_ROTURA,
    TURNO_DESPACHO,
    crearHojaRutaDespachoSchema,
    miRutaQuerySchema,
    registrarResultadoParadaSchema,
} from '../logistica.schema.js';
import {
    LogisticaService,
    calcularDiferenciaCanje,
    extraerResumenProductos,
    construirResumenRuta,
    formatearHojaRuta,
    formatearHoraTime,
    horaLimaParaTime,
    parsearHoraTime,
} from '../logistica.service.js';

test('Schemas Zod respetan exactamente los enums CHECK de database.sql', () => {
    assert.deepEqual(ESTADOS_VISITA_FINALES, [
        'Visitado y Entregado',
        'Cliente Ausente',
        'Reprogramado',
        'Cancelado',
    ]);
    assert.deepEqual(TIPOS_FALLA_ROTURA, [
        'Fisura Cuerpo',
        'Golpe Base',
        'Rotura Boca/Asa',
        'Contaminación Química/Olor',
        'Desgaste Térmico/Luz',
    ]);

    const okQuery = miRutaQuerySchema.parse({ fecha: '2026-11-25' });
    assert.equal(okQuery.fecha, '2026-11-25');
    assert.throws(() => miRutaQuerySchema.parse({ fecha: '25-11-2026' }));
});

test('registrarResultadoParadaSchema bloquea cobranza o vacíos en paradas no entregadas', () => {
    assert.throws(
        () =>
            registrarResultadoParadaSchema.parse({
                estadoVisita: 'Cliente Ausente',
                vaciosRecibidos: 5,
                cobranzaRealizada: 0,
            }),
        /vacíos/i
    );

    assert.throws(
        () =>
            registrarResultadoParadaSchema.parse({
                estadoVisita: 'Reprogramado',
                vaciosRecibidos: 0,
                cobranzaRealizada: 60,
            }),
        /cobranza/i
    );

    const validAusente = registrarResultadoParadaSchema.parse({
        estadoVisita: 'Cliente Ausente',
        vaciosRecibidos: 0,
        cobranzaRealizada: 0,
        merma: null,
    });
    assert.equal(validAusente.estadoVisita, 'Cliente Ausente');
});

test('registrarResultadoParadaSchema exige tipoFallaRotura y motivoBaja válidos en mermas', () => {
    assert.throws(() =>
        registrarResultadoParadaSchema.parse({
            estadoVisita: 'Visitado y Entregado',
            vaciosRecibidos: 10,
            cobranzaRealizada: 120,
            merma: {
                cantidadDeteriorada: 1,
                tipoFallaRotura: 'Otro Inventado',
                motivoBaja: 'Se rompió en bajada',
            },
        })
    );

    assert.throws(() =>
        registrarResultadoParadaSchema.parse({
            estadoVisita: 'Visitado y Entregado',
            vaciosRecibidos: 10,
            cobranzaRealizada: 120,
            merma: {
                cantidadDeteriorada: 1,
                tipoFallaRotura: 'Golpe Base',
                motivoBaja: 'ab',
            },
        })
    );

    const validConMerma = registrarResultadoParadaSchema.parse({
        estadoVisita: 'Visitado y Entregado',
        vaciosRecibidos: 9,
        cobranzaRealizada: 120,
        merma: {
            cantidadDeteriorada: 1,
            tipoFallaRotura: 'Golpe Base',
            motivoBaja: 'Golpe al descargar en rampa',
        },
    });
    assert.equal(validConMerma.merma.tipoFallaRotura, 'Golpe Base');
});

test('Cálculo de canje 1x1, compra de envases nuevos y devolución de custodia', () => {
    assert.equal(
        calcularDiferenciaCanje({ llenosEntregados: 10, vaciosRecibidos: 10, nuevosComprados: 0 }),
        0
    );
    assert.equal(
        calcularDiferenciaCanje({ llenosEntregados: 10, vaciosRecibidos: 7, nuevosComprados: 0 }),
        3
    );
    assert.equal(
        calcularDiferenciaCanje({ llenosEntregados: 10, vaciosRecibidos: 8, nuevosComprados: 2 }),
        0
    );
    assert.equal(
        calcularDiferenciaCanje({ llenosEntregados: 10, vaciosRecibidos: 13, nuevosComprados: 0 }),
        -3
    );

    const resumenProd = extraerResumenProductos([
        { cantidad: 12, producto: { codigo_producto: 'BID-20L-PUR', es_retornable: true } },
        { cantidad: 3, producto: { codigo_producto: 'ENV-20L-VACIO', es_retornable: false } },
    ]);
    assert.deepEqual(resumenProd, { llenosRecargas: 12, envasesNuevosComprados: 3 });
});

test('formatearHoraTime y horaLimaParaTime conservan hora local Lima sin desfase', () => {
    const t = horaLimaParaTime(new Date('2026-11-25T15:30:00.000Z')); // 10:30 Lima (UTC-5)
    assert.equal(formatearHoraTime(t), '10:30');
    assert.equal(formatearHoraTime(null), null);
});

test('formatearHojaRuta y construirResumenRuta consolidan envases, cobranza y zonas sin campos ficticios', () => {
    const rutaMock = {
        id_hoja_ruta: 7,
        codigo_ruta: 'HR-20261125-01',
        fecha_despacho: new Date('2026-11-25T00:00:00.000Z'),
        turno_despacho: 'Mañana',
        estado_ruta: 'En Despacho',
        bidones_cargados_salida: 40,
        bidones_retornados_vacios: 18,
        total_efectivo_rendido: '120.00',
        vehiculo: {
            id_vehiculo: 1,
            placa_rodaje: 'H1-902',
            marca_modelo: 'Camioneta de Reparto StarLife',
            capacidad_bidones: 40,
            estado_operativo: 'En Ruta',
        },
        usuario: {
            id_usuario: 4,
            nombre_completo: 'Chofer de Reparto Móvil',
            telefono: '943000003',
        },
        parada_ruta: [
            {
                id_parada: 11,
                id_hoja_ruta: 7,
                numero_orden_visita: 1,
                hora_estimada_llegada: new Date(Date.UTC(1970, 0, 1, 9, 0)),
                hora_visita_real: new Date(Date.UTC(1970, 0, 1, 9, 15)),
                estado_visita: 'Visitado y Entregado',
                cobranza_realizada: '120.00',
                registro_merma: [
                    {
                        id_merma: 1,
                        origen_merma: 'Ruta Reparto',
                        cantidad_deteriorada: 1,
                        tipo_falla_rotura: 'Fisura Cuerpo',
                        motivo_baja: 'Fisura detectada al bajar bidón',
                        fecha_registro: new Date(),
                    },
                ],
                pedido: {
                    id_pedido: 101,
                    codigo_pedido: '#SL-1001',
                    monto_total: '120.00',
                    estado_pedido: 'Entregado',
                    turno_entrega: 'Mañana',
                    observaciones: 'Tocar portón',
                    cliente: {
                        id_cliente: 5,
                        razon_social: 'BODEGA SAN MARTÍN S.A.C.',
                        tipo_documento: 'RUC',
                        numero_documento: '20608912345',
                        contacto_encargado: 'Juan Carlos Pérez',
                        saldo_envases_custodia: 2,
                        usuario: { telefono: '943000000' },
                    },
                    direccion_entrega: {
                        id_direccion: 2,
                        direccion_texto: 'Av. José Pardo 450',
                        referencia: 'Mercado Central',
                        distrito: 'Chimbote',
                        coordenadas_gps: '-9.0745,-78.5936',
                    },
                    detalle_pedido: [
                        {
                            id_detalle: 1,
                            cantidad: 10,
                            precio_unitario: '12.00',
                            subtotal: '120.00',
                            producto: {
                                codigo_producto: 'BID-20L-PUR',
                                nombre_producto: 'Bidón 20L Agua Purificada StarLife',
                                es_retornable: true,
                            },
                        },
                    ],
                    pago: [{ id_pago: 21, metodo_pago: 'Efectivo', estado_pago: 'Pendiente', monto_pagado: '120.00' }],
                    intercambio_envases: {
                        bidones_entregados_llenos: 10,
                        bidones_recibidos_vacios: 8,
                        bidones_nuevos_comprados: 0,
                        diferencia_canje: 2,
                    },
                },
            },
            {
                id_parada: 12,
                id_hoja_ruta: 7,
                numero_orden_visita: 2,
                hora_estimada_llegada: null,
                hora_visita_real: new Date(Date.UTC(1970, 0, 1, 10, 0)),
                estado_visita: 'Visitado y Entregado',
                cobranza_realizada: '0.00',
                registro_merma: [],
                pedido: {
                    id_pedido: 102,
                    codigo_pedido: '#SL-1002',
                    monto_total: '96.00',
                    estado_pedido: 'Entregado',
                    turno_entrega: 'Mañana',
                    observaciones: null,
                    cliente: {
                        id_cliente: 6,
                        razon_social: 'GYM TITAN',
                        tipo_documento: 'RUC',
                        numero_documento: '20555555551',
                        contacto_encargado: 'Ana',
                        saldo_envases_custodia: 0,
                        usuario: { telefono: '943111222' },
                    },
                    direccion_entrega: {
                        id_direccion: 3,
                        direccion_texto: 'Av. Pacífico Mz B',
                        referencia: null,
                        distrito: 'Nuevo Chimbote',
                        coordenadas_gps: null,
                    },
                    detalle_pedido: [
                        {
                            id_detalle: 2,
                            cantidad: 8,
                            precio_unitario: '12.00',
                            subtotal: '96.00',
                            producto: {
                                codigo_producto: 'BID-20L-PUR',
                                nombre_producto: 'Bidón 20L Agua Purificada StarLife',
                                es_retornable: true,
                            },
                        },
                    ],
                    pago: [{ id_pago: 22, metodo_pago: 'Yape', estado_pago: 'Validado', monto_pagado: '96.00' }],
                    intercambio_envases: {
                        bidones_entregados_llenos: 8,
                        bidones_recibidos_vacios: 8,
                        bidones_nuevos_comprados: 0,
                        diferencia_canje: 0,
                    },
                },
            },
            {
                id_parada: 13,
                id_hoja_ruta: 7,
                numero_orden_visita: 3,
                hora_estimada_llegada: null,
                hora_visita_real: null,
                estado_visita: 'Pendiente',
                cobranza_realizada: '0.00',
                registro_merma: [],
                pedido: {
                    id_pedido: 103,
                    codigo_pedido: '#SL-1003',
                    monto_total: '60.00',
                    estado_pedido: 'En Ruta',
                    turno_entrega: 'Mañana',
                    observaciones: null,
                    cliente: {
                        id_cliente: 7,
                        razon_social: 'CEVICHERÍA MAR AZUL',
                        tipo_documento: 'RUC',
                        numero_documento: '20444444449',
                        contacto_encargado: 'Luis',
                        saldo_envases_custodia: 0,
                        usuario: { telefono: '943222333' },
                    },
                    direccion_entrega: {
                        id_direccion: 4,
                        direccion_texto: 'Jr. Tumbes 120',
                        referencia: null,
                        distrito: 'Chimbote',
                        coordenadas_gps: null,
                    },
                    detalle_pedido: [
                        {
                            id_detalle: 3,
                            cantidad: 5,
                            precio_unitario: '12.00',
                            subtotal: '60.00',
                            producto: {
                                codigo_producto: 'BID-20L-PUR',
                                nombre_producto: 'Bidón 20L Agua Purificada StarLife',
                                es_retornable: true,
                            },
                        },
                    ],
                    pago: [{ id_pago: 23, metodo_pago: 'Efectivo', estado_pago: 'Pendiente', monto_pagado: '60.00' }],
                    intercambio_envases: null,
                },
            },
        ],
    };

    const dto = formatearHojaRuta(rutaMock);
    assert.equal(dto.zonaDistritos, 'Chimbote · Nuevo Chimbote');
    assert.equal(dto.vehiculo.placaRodaje, 'H1-902');
    assert.deepEqual(dto.resumen, {
        totalParadas: 3,
        paradasPendientes: 1,
        paradasEntregadas: 2,
        paradasIncidencia: 0,
        bidonesCargadosSalida: 40,
        llenosEntregados: 18,
        llenosSobrantes: 22,
        vaciosRecogidos: 16,
        nuevosEntregados: 0,
        mermasTotal: 1,
        efectivoRecaudado: 120,
        ventasDigitales: 96,
        ventasCredito: 0,
    });

    const directo = construirResumenRuta(40, dto.paradas);
    assert.deepEqual(directo, dto.resumen);
});

/**
 * Crea un doble de pruebas en memoria sin conexión a PostgreSQL que simula:
 * - Aislamiento READ COMMITTED por lectura puntual (sobre estado confirmado + cambios locales de tx)
 * - Bloqueos exclusivos por fila vía SELECT ... FOR UPDATE (mutex FIFO liberado recién al commit/rollback)
 * - Rollback atómico ante cualquier excepción (cero escrituras parciales)
 * - Inyección opcional de errores transitorios (P2034 / 40001 / 40P01) para probar reintentos
 */
function crearMockDbConcurrencia(seedEstado, { retrasoMs = 5, onTxAttempt = null } = {}) {
    const waitTick = (ms = retrasoMs) => new Promise((resolve) => setTimeout(resolve, ms));

    const committed = structuredClone({
        inventario_bidon: [
            {
                id_inventario: 1,
                stock_llenos_planta: 100,
                stock_vacios_planta: 50,
                stock_en_ruta: 50,
                stock_clientes_custodia: 20,
                stock_mermas_bajas: 0,
                total_parque_empresa: 220,
                fecha_balance: new Date('2026-11-28T00:00:00.000Z'),
            },
        ],
        movimiento_inventario: [],
        incidencia_operativa: [],
        nextMovId: 1,
        nextIncId: 1,
        ...seedEstado,
    });
    const lockTails = new Map();
    const lockTrace = [];
    const writeTrace = [];
    let txSeq = 0;
    let attemptCount = 0;

    async function acquireRowMutex(key, txId) {
        const prev = lockTails.get(key) || Promise.resolve();
        let releaseCurrent;
        const current = new Promise((resolve) => {
            releaseCurrent = resolve;
        });
        const nextTail = prev.then(() => current);
        lockTails.set(key, nextTail);
        await prev;
        lockTrace.push({ txId, key });
        return () => {
            releaseCurrent();
            if (lockTails.get(key) === nextTail) {
                lockTails.delete(key);
            }
        };
    }

    function cloneMap(arr, pk) {
        const m = new Map();
        for (const item of arr) m.set(item[pk], structuredClone(item));
        return m;
    }

    function hidratarPedidoDesdeEstado(ped, { getIntercambio, getAllParadas, getRutaById }) {
        const cli = committed.cliente.find((c) => c.id_cliente === ped.id_cliente) || {};
        const uCli = committed.usuario.find((u) => u.id_usuario === cli.id_usuario);
        const dir = committed.direccion_entrega.find((d) => d.id_direccion === ped.id_direccion);
        const det = committed.detalle_pedido
            .filter((d) => d.id_pedido === ped.id_pedido)
            .map((d) => ({
                ...structuredClone(d),
                producto: structuredClone(
                    committed.producto.find((pr) => pr.id_producto === d.id_producto)
                ),
            }));
        const pagos = (committed.pago || [])
            .filter((pg) => pg.id_pedido === ped.id_pedido)
            .sort((a, b) => a.id_pago - b.id_pago)
            .map((pg) => structuredClone(pg));
        const inter = getIntercambio(ped.id_pedido);
        const paradas = getAllParadas()
            .filter((pr) => pr.id_pedido === ped.id_pedido)
            .map((pr) => ({
                ...pr,
                hoja_ruta: getRutaById(pr.id_hoja_ruta),
            }));

        return {
            ...structuredClone(ped),
            cliente: {
                ...structuredClone(cli),
                usuario: uCli ? { telefono: uCli.telefono, email: uCli.email } : null,
            },
            direccion_entrega: dir ? structuredClone(dir) : null,
            detalle_pedido: det,
            pago: pagos,
            intercambio_envases: inter,
            parada_ruta: paradas,
        };
    }

    const db = {
        lockTrace,
        writeTrace,
        getAttemptCount: () => attemptCount,
        getCommitted: () => structuredClone(committed),
        vehiculo: {
            async findMany() {
                return structuredClone(committed.vehiculo).sort((a, b) => a.id_vehiculo - b.id_vehiculo);
            },
        },
        usuario: {
            async findMany({ where } = {}) {
                const roles = committed.rol || [];
                return committed.usuario
                    .filter((u) => {
                        if (where?.estado_activo !== undefined && Boolean(u.estado_activo ?? true) !== where.estado_activo) {
                            return false;
                        }
                        if (where?.rol?.nombre_rol) {
                            const r = roles.find((item) => item.id_rol === u.id_rol);
                            return r?.nombre_rol === where.rol.nombre_rol;
                        }
                        return true;
                    })
                    .map((u) => ({
                        id_usuario: u.id_usuario,
                        nombre_completo: u.nombre_completo,
                        telefono: u.telefono,
                        email: u.email,
                    }));
            },
        },
        pedido: {
            async findMany({ where } = {}) {
                const getInter = (idPed) => {
                    const found = committed.intercambio_envases.find((r) => r.id_pedido === idPed);
                    return found ? structuredClone(found) : null;
                };
                const getAllParadas = () => structuredClone(committed.parada_ruta);
                const getRutaById = (idRuta) => {
                    const found = committed.hoja_ruta.find((r) => r.id_hoja_ruta === idRuta);
                    return found ? structuredClone(found) : null;
                };

                return committed.pedido
                    .filter((ped) => {
                        if (where?.estado_pedido?.in && !where.estado_pedido.in.includes(ped.estado_pedido)) {
                            return false;
                        }
                        if (where?.pago?.none?.estado_pago) {
                            const rechazado = (committed.pago || []).some(
                                (pg) => pg.id_pedido === ped.id_pedido && pg.estado_pago === where.pago.none.estado_pago
                            );
                            if (rechazado) return false;
                        }
                        if (where?.parada_ruta?.none?.hoja_ruta?.estado_ruta?.in) {
                            const estadosBloqueo = where.parada_ruta.none.hoja_ruta.estado_ruta.in;
                            const tieneActiva = committed.parada_ruta.some((pr) => {
                                if (pr.id_pedido !== ped.id_pedido) return false;
                                const r = committed.hoja_ruta.find((hr) => hr.id_hoja_ruta === pr.id_hoja_ruta);
                                return r && estadosBloqueo.includes(r.estado_ruta);
                            });
                            if (tieneActiva) return false;
                        }
                        return true;
                    })
                    .map((ped) => hidratarPedidoDesdeEstado(ped, { getIntercambio: getInter, getAllParadas, getRutaById }));
            },
        },
        hoja_ruta: {
            async findMany({ take } = {}) {
                const list = structuredClone(committed.hoja_ruta)
                    .sort((a, b) => b.id_hoja_ruta - a.id_hoja_ruta)
                    .slice(0, take || committed.hoja_ruta.length);
                return list.map((ruta) => {
                    const vehiculo = committed.vehiculo.find((v) => v.id_vehiculo === ruta.id_vehiculo) || null;
                    const usuario = committed.usuario.find((u) => u.id_usuario === ruta.id_usuario_chofer) || null;
                    const paradas = committed.parada_ruta
                        .filter((p) => p.id_hoja_ruta === ruta.id_hoja_ruta)
                        .sort((a, b) => a.numero_orden_visita - b.numero_orden_visita)
                        .map((p) => {
                            const ped = committed.pedido.find((pd) => pd.id_pedido === p.id_pedido);
                            return {
                                ...structuredClone(p),
                                registro_merma: committed.registro_merma.filter((m) => m.id_parada === p.id_parada),
                                pedido: hidratarPedidoDesdeEstado(ped, {
                                    getIntercambio: (idPed) =>
                                        committed.intercambio_envases.find((r) => r.id_pedido === idPed) || null,
                                    getAllParadas: () => committed.parada_ruta,
                                    getRutaById: (idR) => committed.hoja_ruta.find((hr) => hr.id_hoja_ruta === idR) || null,
                                }),
                            };
                        });
                    return {
                        ...ruta,
                        vehiculo: vehiculo ? structuredClone(vehiculo) : null,
                        usuario: usuario ? structuredClone(usuario) : null,
                        parada_ruta: paradas,
                    };
                });
            },
        },
        async $transaction(callback) {
            attemptCount += 1;
            const currentAttempt = attemptCount;
            const txId = ++txSeq;

            const dirty = {
                hoja_ruta: new Map(),
                vehiculo: new Map(),
                parada_ruta: new Map(),
                pedido: new Map(),
                cliente: new Map(),
                inventario_bidon: new Map(),
                movimiento_inventario: new Map(),
                incidencia_operativa: new Map(),
                deletedIncidencias: new Set(),
                intercambio_byPedido: new Map(),
                mermas_replacedParadas: new Map(), // id_parada -> array
            };
            const heldReleases = [];

            const getRow = (coll, pk, id) => {
                if (dirty[coll].has(id)) return structuredClone(dirty[coll].get(id));
                const found = committed[coll].find((r) => r[pk] === id);
                return found ? structuredClone(found) : null;
            };

            const getAll = (coll, pk) => {
                const map = cloneMap(committed[coll], pk);
                for (const [k, v] of dirty[coll].entries()) {
                    map.set(k, structuredClone(v));
                }
                return [...map.values()];
            };

            const getIntercambioByPedido = (idPedido) => {
                if (dirty.intercambio_byPedido.has(idPedido)) {
                    return structuredClone(dirty.intercambio_byPedido.get(idPedido));
                }
                const found = committed.intercambio_envases.find((r) => r.id_pedido === idPedido);
                return found ? structuredClone(found) : null;
            };

            const getMermasByParada = (idParada) => {
                if (dirty.mermas_replacedParadas.has(idParada)) {
                    return structuredClone(dirty.mermas_replacedParadas.get(idParada));
                }
                return committed.registro_merma
                    .filter((m) => m.id_parada === idParada)
                    .sort((a, b) => new Date(a.fecha_registro) - new Date(b.fecha_registro))
                    .map((m) => structuredClone(m));
            };

            const hydrateHoja = (idRuta, includeParadasOnly = false) => {
                const ruta = getRow('hoja_ruta', 'id_hoja_ruta', idRuta);
                if (!ruta) return null;
                const vehiculo = getRow('vehiculo', 'id_vehiculo', ruta.id_vehiculo);
                const usuario = committed.usuario.find((u) => u.id_usuario === ruta.id_usuario_chofer) || null;
                const paradas = getAll('parada_ruta', 'id_parada')
                    .filter((p) => p.id_hoja_ruta === idRuta)
                    .sort((a, b) => a.numero_orden_visita - b.numero_orden_visita)
                    .map((p) => {
                        if (includeParadasOnly) return p;
                        return hydrateParada(p.id_parada, false);
                    });
                return {
                    ...ruta,
                    vehiculo,
                    usuario: usuario ? structuredClone(usuario) : null,
                    parada_ruta: paradas,
                };
            };

            const hydrateParada = (idParada, includeHoja = true) => {
                const p = getRow('parada_ruta', 'id_parada', idParada);
                if (!p) return null;
                const ped = getRow('pedido', 'id_pedido', p.id_pedido);
                const cli = getRow('cliente', 'id_cliente', ped.id_cliente);
                const uCli = committed.usuario.find((u) => u.id_usuario === cli.id_usuario);
                const dir = committed.direccion_entrega.find((d) => d.id_direccion === ped.id_direccion);
                const det = committed.detalle_pedido
                    .filter((d) => d.id_pedido === ped.id_pedido)
                    .map((d) => ({
                        ...structuredClone(d),
                        producto: structuredClone(
                            committed.producto.find((pr) => pr.id_producto === d.id_producto)
                        ),
                    }));
                const pagos = committed.pago
                    .filter((pg) => pg.id_pedido === ped.id_pedido)
                    .sort((a, b) => a.id_pago - b.id_pago)
                    .map((pg) => structuredClone(pg));
                const inter = getIntercambioByPedido(ped.id_pedido);
                const mermas = getMermasByParada(idParada);
                return {
                    ...p,
                    ...(includeHoja ? { hoja_ruta: getRow('hoja_ruta', 'id_hoja_ruta', p.id_hoja_ruta) } : {}),
                    registro_merma: mermas,
                    pedido: {
                        ...ped,
                        cliente: {
                            ...cli,
                            usuario: uCli ? { telefono: uCli.telefono, email: uCli.email } : null,
                        },
                        direccion_entrega: dir ? structuredClone(dir) : null,
                        detalle_pedido: det,
                        pago: pagos,
                        intercambio_envases: inter,
                    },
                };
            };

            const tx = {
                async $queryRaw(strings, ...values) {
                    const sql = Array.isArray(strings) ? strings.join(' ') : String(strings);
                    const id = Number(values[0]);
                    if (sql.includes('FROM "hoja_ruta"')) {
                        heldReleases.push(await acquireRowMutex(`hoja_ruta:${id}`, txId));
                        const r = getRow('hoja_ruta', 'id_hoja_ruta', id);
                        return r ? [{ id_hoja_ruta: r.id_hoja_ruta, id_vehiculo: r.id_vehiculo }] : [];
                    }
                    if (sql.includes('FROM "vehiculo"')) {
                        heldReleases.push(await acquireRowMutex(`vehiculo:${id}`, txId));
                        const v = getRow('vehiculo', 'id_vehiculo', id);
                        return v ? [{ id_vehiculo: v.id_vehiculo }] : [];
                    }
                    if (sql.includes('FROM "parada_ruta"')) {
                        heldReleases.push(await acquireRowMutex(`parada_ruta:${id}`, txId));
                        const p = getRow('parada_ruta', 'id_parada', id);
                        return p ? [{ id_parada: p.id_parada }] : [];
                    }
                    if (sql.includes('FROM "cliente"')) {
                        heldReleases.push(await acquireRowMutex(`cliente:${id}`, txId));
                        const c = getRow('cliente', 'id_cliente', id);
                        return c ? [{ id_cliente: c.id_cliente }] : [];
                    }
                    if (sql.includes('FROM "pedido"')) {
                        heldReleases.push(await acquireRowMutex(`pedido:${id}`, txId));
                        const ped = getRow('pedido', 'id_pedido', id);
                        return ped ? [{ id_pedido: ped.id_pedido }] : [];
                    }
                    if (sql.includes('FROM "inventario_bidon"')) {
                        heldReleases.push(await acquireRowMutex('inventario_bidon:latest', txId));
                        const inv = getAll('inventario_bidon', 'id_inventario').sort((a, b) => b.id_inventario - a.id_inventario)[0];
                        return inv ? [{ id_inventario: inv.id_inventario }] : [];
                    }
                    throw new Error(`Consulta $queryRaw no reconocida en mock: ${sql}`);
                },
                hoja_ruta: {
                    async findMany({ where } = {}) {
                        await waitTick(1);
                        const prefijo = where?.codigo_ruta?.startsWith;
                        return getAll('hoja_ruta', 'id_hoja_ruta')
                            .filter((r) => !prefijo || String(r.codigo_ruta || '').startsWith(prefijo))
                            .map((r) => ({ id_hoja_ruta: r.id_hoja_ruta, codigo_ruta: r.codigo_ruta }));
                    },
                    async findUnique({ where, include }) {
                        await waitTick();
                        const soloParadas = Boolean(include?.parada_ruta && !include?.vehiculo);
                        return hydrateHoja(where.id_hoja_ruta, soloParadas);
                    },
                    async count({ where }) {
                        await waitTick(1);
                        return getAll('hoja_ruta', 'id_hoja_ruta').filter(
                            (r) =>
                                r.id_vehiculo === where.id_vehiculo &&
                                r.id_hoja_ruta !== where.id_hoja_ruta.not &&
                                r.estado_ruta === where.estado_ruta
                        ).length;
                    },
                    async create({ data }) {
                        await waitTick();
                        const duplicada = getAll('hoja_ruta', 'id_hoja_ruta').some(
                            (r) => r.codigo_ruta === data.codigo_ruta
                        );
                        if (duplicada) {
                            const err = new Error('Unique constraint failed on codigo_ruta');
                            err.code = 'P2002';
                            throw err;
                        }
                        const idHojaRuta = committed.nextHojaRutaId++;
                        writeTrace.push({ txId, tabla: 'hoja_ruta', id: idHojaRuta, op: 'create' });
                        const nueva = { id_hoja_ruta: idHojaRuta, ...data };
                        dirty.hoja_ruta.set(idHojaRuta, nueva);
                        return structuredClone(nueva);
                    },
                    async update({ where, data }) {
                        await waitTick();
                        writeTrace.push({ txId, tabla: 'hoja_ruta', id: where.id_hoja_ruta, op: 'update' });
                        const actual = getRow('hoja_ruta', 'id_hoja_ruta', where.id_hoja_ruta);
                        const actualizado = { ...actual, ...data };
                        dirty.hoja_ruta.set(where.id_hoja_ruta, actualizado);
                        return structuredClone(actualizado);
                    },
                },
                vehiculo: {
                    async findUnique({ where }) {
                        await waitTick();
                        return getRow('vehiculo', 'id_vehiculo', where.id_vehiculo);
                    },
                    async update({ where, data }) {
                        await waitTick();
                        writeTrace.push({ txId, tabla: 'vehiculo', id: where.id_vehiculo, op: 'update' });
                        const actual = getRow('vehiculo', 'id_vehiculo', where.id_vehiculo);
                        const actualizado = { ...actual, ...data };
                        dirty.vehiculo.set(where.id_vehiculo, actualizado);
                        return structuredClone(actualizado);
                    },
                },
                usuario: {
                    async findUnique({ where, include }) {
                        await waitTick(1);
                        const u = committed.usuario.find((item) => item.id_usuario === where.id_usuario);
                        if (!u) return null;
                        const rolObj = include?.rol
                            ? (committed.rol || []).find((r) => r.id_rol === u.id_rol) || null
                            : undefined;
                        return {
                            ...structuredClone(u),
                            estado_activo: u.estado_activo ?? true,
                            ...(include?.rol ? { rol: rolObj ? structuredClone(rolObj) : null } : {}),
                        };
                    },
                },
                parada_ruta: {
                    async findUnique({ where, select }) {
                        await waitTick();
                        if (select?.id_hoja_ruta) {
                            const p = getRow('parada_ruta', 'id_parada', where.id_parada);
                            if (!p) return null;
                            const ped = getRow('pedido', 'id_pedido', p.id_pedido);
                            return {
                                id_parada: p.id_parada,
                                id_hoja_ruta: p.id_hoja_ruta,
                                pedido: { id_cliente: ped.id_cliente },
                            };
                        }
                        return hydrateParada(where.id_parada, true);
                    },
                    async create({ data }) {
                        await waitTick();
                        const idParada = committed.nextParadaId++;
                        writeTrace.push({ txId, tabla: 'parada_ruta', id: idParada, op: 'create' });
                        const nueva = { id_parada: idParada, ...data };
                        dirty.parada_ruta.set(idParada, nueva);
                        return structuredClone(nueva);
                    },
                    async update({ where, data }) {
                        await waitTick();
                        writeTrace.push({ txId, tabla: 'parada_ruta', id: where.id_parada, op: 'update' });
                        const actual = getRow('parada_ruta', 'id_parada', where.id_parada);
                        const actualizado = { ...actual, ...data };
                        dirty.parada_ruta.set(where.id_parada, actualizado);
                        return structuredClone(actualizado);
                    },
                },
                pedido: {
                    async findMany({ where }) {
                        await waitTick();
                        const ids = new Set(where?.id_pedido?.in || []);
                        return getAll('pedido', 'id_pedido')
                            .filter((ped) => ids.has(ped.id_pedido))
                            .map((ped) =>
                                hidratarPedidoDesdeEstado(ped, {
                                    getIntercambio: getIntercambioByPedido,
                                    getAllParadas: () => getAll('parada_ruta', 'id_parada'),
                                    getRutaById: (idRuta) => getRow('hoja_ruta', 'id_hoja_ruta', idRuta),
                                })
                            );
                    },
                    async updateMany({ where, data }) {
                        await waitTick();
                        const ids = new Set(where.id_pedido.in);
                        const estados = new Set(where.estado_pedido.in);
                        let count = 0;
                        for (const ped of getAll('pedido', 'id_pedido')) {
                            if (ids.has(ped.id_pedido) && estados.has(ped.estado_pedido)) {
                                dirty.pedido.set(ped.id_pedido, { ...ped, ...data });
                                count += 1;
                            }
                        }
                        writeTrace.push({ txId, tabla: 'pedido', op: 'updateMany', count });
                        return { count };
                    },
                    async update({ where, data }) {
                        await waitTick();
                        writeTrace.push({ txId, tabla: 'pedido', id: where.id_pedido, op: 'update' });
                        const actual = getRow('pedido', 'id_pedido', where.id_pedido);
                        const actualizado = { ...actual, ...data };
                        dirty.pedido.set(where.id_pedido, actualizado);
                        return structuredClone(actualizado);
                    },
                },
                cliente: {
                    async update({ where, data }) {
                        await waitTick();
                        writeTrace.push({ txId, tabla: 'cliente', id: where.id_cliente, op: 'update' });
                        const actual = getRow('cliente', 'id_cliente', where.id_cliente);
                        const actualizado = { ...actual, ...data };
                        dirty.cliente.set(where.id_cliente, actualizado);
                        return structuredClone(actualizado);
                    },
                },
                intercambio_envases: {
                    async upsert({ where, create, update }) {
                        await waitTick();
                        writeTrace.push({ txId, tabla: 'intercambio_envases', id: where.id_pedido, op: 'upsert' });
                        const previo = getIntercambioByPedido(where.id_pedido);
                        const nuevo = previo
                            ? { ...previo, ...update }
                            : { id_intercambio: Date.now() + txId, fecha_registro: new Date(), ...create };
                        dirty.intercambio_byPedido.set(where.id_pedido, nuevo);
                        return structuredClone(nuevo);
                    },
                    async update({ where, data }) {
                        await waitTick();
                        writeTrace.push({ txId, tabla: 'intercambio_envases', id: where.id_pedido, op: 'update' });
                        const previo = getIntercambioByPedido(where.id_pedido);
                        const actualizado = { ...previo, ...data };
                        dirty.intercambio_byPedido.set(where.id_pedido, actualizado);
                        return structuredClone(actualizado);
                    },
                },
                registro_merma: {
                    async deleteMany({ where }) {
                        await waitTick();
                        const prev = getMermasByParada(where.id_parada);
                        writeTrace.push({
                            txId,
                            tabla: 'registro_merma',
                            id: where.id_parada,
                            op: 'deleteMany',
                            count: prev.length,
                        });
                        dirty.mermas_replacedParadas.set(where.id_parada, []);
                        return { count: prev.length };
                    },
                    async create({ data }) {
                        await waitTick();
                        writeTrace.push({ txId, tabla: 'registro_merma', id: data.id_parada, op: 'create' });
                        const list = getMermasByParada(data.id_parada);
                        const nuevo = {
                            id_merma: committed.nextMermaId++,
                            fecha_registro: new Date(),
                            estado_merma: 'Activa',
                            ...data,
                        };
                        dirty.mermas_replacedParadas.set(data.id_parada, [...list, nuevo]);
                        return structuredClone(nuevo);
                    },
                    async update({ where, data }) {
                        await waitTick();
                        const found = (committed.registro_merma || []).find((m) => m.id_merma === where.id_merma);
                        if (found) {
                            const list = getMermasByParada(found.id_parada).map((m) =>
                                m.id_merma === where.id_merma ? { ...m, ...data } : m
                            );
                            dirty.mermas_replacedParadas.set(found.id_parada, list);
                            return structuredClone(list.find((m) => m.id_merma === where.id_merma));
                        }
                        for (const [idParada, list] of dirty.mermas_replacedParadas.entries()) {
                            const idx = list.findIndex((m) => m.id_merma === where.id_merma);
                            if (idx >= 0) {
                                list[idx] = { ...list[idx], ...data };
                                return structuredClone(list[idx]);
                            }
                        }
                        throw new Error('Merma no encontrada en mock');
                    },
                },
                inventario_bidon: {
                    async findFirst() {
                        await waitTick();
                        const all = getAll('inventario_bidon', 'id_inventario').sort(
                            (a, b) => b.id_inventario - a.id_inventario
                        );
                        return all[0] ? structuredClone(all[0]) : null;
                    },
                    async update({ where, data }) {
                        await waitTick();
                        const actual = getRow('inventario_bidon', 'id_inventario', where.id_inventario);
                        const actualizado = { ...actual, ...data };
                        dirty.inventario_bidon.set(where.id_inventario, actualizado);
                        writeTrace.push({ txId, tabla: 'inventario_bidon', id: where.id_inventario, op: 'update' });
                        return structuredClone(actualizado);
                    },
                },
                movimiento_inventario: {
                    async create({ data }) {
                        await waitTick();
                        const idMov = committed.nextMovId++;
                        const nuevo = { id_movimiento: idMov, fecha_movimiento: new Date(), ...data };
                        dirty.movimiento_inventario.set(idMov, nuevo);
                        writeTrace.push({ txId, tabla: 'movimiento_inventario', id: idMov, op: 'create' });
                        return structuredClone(nuevo);
                    },
                },
                incidencia_operativa: {
                    async findFirst({ where } = {}) {
                        await waitTick();
                        const all = getAll('incidencia_operativa', 'id_incidencia')
                            .filter((i) => !dirty.deletedIncidencias.has(i.id_incidencia))
                            .filter(
                                (i) =>
                                    (!where?.id_parada || i.id_parada === where.id_parada) &&
                                    (!where?.origen || i.origen === where.origen)
                            )
                            .sort((a, b) => b.id_incidencia - a.id_incidencia);
                        return all[0] ? structuredClone(all[0]) : null;
                    },
                    async create({ data }) {
                        await waitTick();
                        const idInc = committed.nextIncId++;
                        const nuevo = { id_incidencia: idInc, fecha_registro: new Date(), ...data };
                        dirty.incidencia_operativa.set(idInc, nuevo);
                        writeTrace.push({ txId, tabla: 'incidencia_operativa', id: idInc, op: 'create' });
                        return structuredClone(nuevo);
                    },
                    async update({ where, data }) {
                        await waitTick();
                        const actual = getRow('incidencia_operativa', 'id_incidencia', where.id_incidencia);
                        const act = { ...actual, ...data };
                        dirty.incidencia_operativa.set(where.id_incidencia, act);
                        return structuredClone(act);
                    },
                    async delete({ where }) {
                        await waitTick();
                        dirty.deletedIncidencias.add(where.id_incidencia);
                        dirty.incidencia_operativa.delete(where.id_incidencia);
                        return {};
                    },
                },
            };

            try {
                const res = await callback(tx);
                if (onTxAttempt) {
                    onTxAttempt({ attempt: currentAttempt, txId });
                }

                // Simular validación del índice UNIQUE(codigo_ruta) al confirmar antes de aplicar cambios
                for (const row of dirty.hoja_ruta.values()) {
                    const existeCodigo = committed.hoja_ruta.some(
                        (c) => c.codigo_ruta === row.codigo_ruta && c.id_hoja_ruta !== row.id_hoja_ruta
                    );
                    if (existeCodigo) {
                        const err = new Error('Unique constraint failed on codigo_ruta at commit');
                        err.code = 'P2002';
                        throw err;
                    }
                }

                // Commit atómico en el estado compartido
                const aplicarTabla = (coll, pk) => {
                    for (const [id, row] of dirty[coll].entries()) {
                        const idx = committed[coll].findIndex((r) => r[pk] === id);
                        if (idx >= 0) committed[coll][idx] = row;
                        else committed[coll].push(row);
                    }
                };
                aplicarTabla('hoja_ruta', 'id_hoja_ruta');
                aplicarTabla('vehiculo', 'id_vehiculo');
                aplicarTabla('parada_ruta', 'id_parada');
                aplicarTabla('pedido', 'id_pedido');
                aplicarTabla('cliente', 'id_cliente');
                aplicarTabla('inventario_bidon', 'id_inventario');
                aplicarTabla('movimiento_inventario', 'id_movimiento');
                aplicarTabla('incidencia_operativa', 'id_incidencia');
                if (dirty.deletedIncidencias.size > 0) {
                    committed.incidencia_operativa = committed.incidencia_operativa.filter(
                        (i) => !dirty.deletedIncidencias.has(i.id_incidencia)
                    );
                }

                for (const [idPedido, row] of dirty.intercambio_byPedido.entries()) {
                    const idx = committed.intercambio_envases.findIndex((r) => r.id_pedido === idPedido);
                    if (idx >= 0) committed.intercambio_envases[idx] = row;
                    else committed.intercambio_envases.push(row);
                }

                for (const [idParada, list] of dirty.mermas_replacedParadas.entries()) {
                    committed.registro_merma = committed.registro_merma.filter((m) => m.id_parada !== idParada);
                    committed.registro_merma.push(...list);
                }

                return res;
            } finally {
                for (const rel of heldReleases.reverse()) {
                    rel();
                }
            }
        },
    };

    return db;
}

function crearSeedBaseConcurrencia() {
    return {
        nextMermaId: 900,
        usuario: [
            { id_usuario: 4, nombre_completo: 'Carlos Mendoza', telefono: '943111000', email: 'chofer@starlife.pe' },
            { id_usuario: 10, nombre_completo: 'María Pérez', telefono: '943000111', email: 'c1@test.pe' },
            { id_usuario: 11, nombre_completo: 'José Rojas', telefono: '943000222', email: 'c2@test.pe' },
        ],
        vehiculo: [
            { id_vehiculo: 3, placa_rodaje: 'H1-902', marca_modelo: 'Hyundai HD65', capacidad_bidones: 60, estado_operativo: 'Disponible' },
        ],
        cliente: [
            { id_cliente: 5, id_usuario: 10, razon_social: 'HOTEL COSTA AZUL', tipo_documento: 'RUC', numero_documento: '20111111111', contacto_encargado: 'María', saldo_envases_custodia: 4 },
            { id_cliente: 7, id_usuario: 11, razon_social: 'CEVICHERÍA MAR AZUL', tipo_documento: 'RUC', numero_documento: '20222222222', contacto_encargado: 'José', saldo_envases_custodia: 10 },
        ],
        direccion_entrega: [
            { id_direccion: 1, id_cliente: 5, direccion_texto: 'Av. Pardo 100', referencia: null, distrito: 'Chimbote', coordenadas_gps: null },
            { id_direccion: 2, id_cliente: 7, direccion_texto: 'Jr. Tumbes 200', referencia: null, distrito: 'Chimbote', coordenadas_gps: null },
        ],
        producto: [
            { id_producto: 1, codigo_producto: 'BID-20L-PUR', nombre_producto: 'Bidón 20L Recarga', es_retornable: true },
        ],
        hoja_ruta: [
            {
                id_hoja_ruta: 7,
                codigo_ruta: 'HR-2026-007',
                id_vehiculo: 3,
                id_usuario_chofer: 4,
                fecha_despacho: new Date('2026-11-28T00:00:00.000Z'),
                turno_despacho: 'Mañana',
                bidones_cargados_salida: 40,
                bidones_retornados_vacios: 0,
                total_efectivo_rendido: '0.00',
                estado_ruta: 'En Despacho',
            },
            {
                id_hoja_ruta: 8,
                codigo_ruta: 'HR-2026-008',
                id_vehiculo: 3,
                id_usuario_chofer: 4,
                fecha_despacho: new Date('2026-11-28T00:00:00.000Z'),
                turno_despacho: 'Tarde',
                bidones_cargados_salida: 30,
                bidones_retornados_vacios: 0,
                total_efectivo_rendido: '0.00',
                estado_ruta: 'Planificada',
            },
        ],
        pedido: [
            {
                id_pedido: 101,
                codigo_pedido: '#SL-101',
                id_cliente: 5,
                id_direccion: 1,
                monto_total: '60.00',
                estado_pedido: 'En Ruta',
                turno_entrega: 'Mañana',
                observaciones: null,
            },
            {
                id_pedido: 102,
                codigo_pedido: '#SL-102',
                id_cliente: 7,
                id_direccion: 2,
                monto_total: '60.00',
                estado_pedido: 'En Ruta',
                turno_entrega: 'Mañana',
                observaciones: null,
            },
            {
                id_pedido: 103,
                codigo_pedido: '#SL-103',
                id_cliente: 7,
                id_direccion: 2,
                monto_total: '72.00',
                estado_pedido: 'Aprobado',
                turno_entrega: 'Tarde',
                observaciones: null,
            },
        ],
        detalle_pedido: [
            { id_detalle: 1, id_pedido: 101, id_producto: 1, cantidad: 5, precio_unitario: '12.00', subtotal: '60.00' },
            { id_detalle: 2, id_pedido: 102, id_producto: 1, cantidad: 5, precio_unitario: '12.00', subtotal: '60.00' },
            { id_detalle: 3, id_pedido: 103, id_producto: 1, cantidad: 6, precio_unitario: '12.00', subtotal: '72.00' },
        ],
        pago: [
            { id_pago: 1, id_pedido: 101, metodo_pago: 'Efectivo', estado_pago: 'Pendiente', monto_pagado: '60.00' },
            { id_pago: 2, id_pedido: 102, metodo_pago: 'Efectivo', estado_pago: 'Pendiente', monto_pagado: '60.00' },
            { id_pago: 3, id_pedido: 103, metodo_pago: 'Efectivo', estado_pago: 'Pendiente', monto_pagado: '72.00' },
        ],
        intercambio_envases: [
            { id_intercambio: 1, id_pedido: 101, bidones_entregados_llenos: 5, bidones_recibidos_vacios: 0, bidones_nuevos_comprados: 0, diferencia_canje: 5 },
            { id_intercambio: 2, id_pedido: 102, bidones_entregados_llenos: 5, bidones_recibidos_vacios: 0, bidones_nuevos_comprados: 0, diferencia_canje: 5 },
            { id_intercambio: 3, id_pedido: 103, bidones_entregados_llenos: 6, bidones_recibidos_vacios: 0, bidones_nuevos_comprados: 0, diferencia_canje: 6 },
        ],
        parada_ruta: [
            { id_parada: 11, id_hoja_ruta: 7, id_pedido: 101, numero_orden_visita: 1, hora_estimada_llegada: null, hora_visita_real: null, estado_visita: 'Pendiente', cobranza_realizada: '0.00' },
            { id_parada: 12, id_hoja_ruta: 7, id_pedido: 102, numero_orden_visita: 2, hora_estimada_llegada: null, hora_visita_real: null, estado_visita: 'Pendiente', cobranza_realizada: '0.00' },
            { id_parada: 21, id_hoja_ruta: 8, id_pedido: 103, numero_orden_visita: 1, hora_estimada_llegada: null, hora_visita_real: null, estado_visita: 'Pendiente', cobranza_realizada: '0.00' },
        ],
        registro_merma: [],
    };
}

test('Simulación aislamiento: doble iniciarRuta simultáneo es idempotente y respeta orden de bloqueo hoja_ruta -> vehiculo', async () => {
    const seed = crearSeedBaseConcurrencia();
    const db = crearMockDbConcurrencia(seed);
    const service = new LogisticaService(db);

    const [r1, r2] = await Promise.all([
        service.iniciarRuta({ idHojaRuta: 8, idUsuario: 4, rolUsuario: 'CHOFER' }),
        service.iniciarRuta({ idHojaRuta: 8, idUsuario: 4, rolUsuario: 'CHOFER' }),
    ]);

    assert.equal(r1.estadoRuta, 'En Despacho');
    assert.equal(r2.estadoRuta, 'En Despacho');

    const final = db.getCommitted();
    assert.equal(final.vehiculo[0].estado_operativo, 'En Ruta');
    assert.equal(final.pedido.find((p) => p.id_pedido === 103).estado_pedido, 'En Ruta');

    // Cada transacción adquiere primero hoja_ruta:8 -> vehiculo:3 -> (si Planificada) inventario_bidon:latest
    assert.deepEqual(
        db.lockTrace.map((l) => l.key),
        ['hoja_ruta:8', 'vehiculo:3', 'inventario_bidon:latest', 'hoja_ruta:8', 'vehiculo:3']
    );
});

test('Simulación aislamiento: doble envío simultáneo de la misma parada no duplica saldo_envases_custodia ni totales', async () => {
    const seed = crearSeedBaseConcurrencia();
    const db = crearMockDbConcurrencia(seed);
    const service = new LogisticaService(db);

    const payload = {
        estadoVisita: 'Visitado y Entregado',
        vaciosRecibidos: 2, // 5 llenos - 2 vacíos = +3 en custodia
        cobranzaRealizada: 60,
        confirmarEntregaDigitalPendiente: false,
        merma: null,
    };

    await Promise.all([
        service.registrarResultadoParada({ idParada: 11, idUsuario: 4, rolUsuario: 'CHOFER', payload }),
        service.registrarResultadoParada({ idParada: 11, idUsuario: 4, rolUsuario: 'CHOFER', payload }),
    ]);

    const final = db.getCommitted();
    // Saldo inicial 4 + 3 = 7 (nunca 4 + 3 + 3 = 10)
    assert.equal(final.cliente.find((c) => c.id_cliente === 5).saldo_envases_custodia, 7);
    const ruta = final.hoja_ruta.find((r) => r.id_hoja_ruta === 7);
    assert.equal(ruta.bidones_retornados_vacios, 2);
    assert.equal(Number(ruta.total_efectivo_rendido), 60);
});

test('Simulación aislamiento: dos paradas simultáneas de la misma ruta acumulan vacíos y efectivo exactos', async () => {
    const seed = crearSeedBaseConcurrencia();
    const db = crearMockDbConcurrencia(seed);
    const service = new LogisticaService(db);

    await Promise.all([
        service.registrarResultadoParada({
            idParada: 11,
            idUsuario: 4,
            rolUsuario: 'CHOFER',
            payload: { estadoVisita: 'Visitado y Entregado', vaciosRecibidos: 3, cobranzaRealizada: 60, confirmarEntregaDigitalPendiente: false, merma: null },
        }),
        service.registrarResultadoParada({
            idParada: 12,
            idUsuario: 4,
            rolUsuario: 'CHOFER',
            payload: { estadoVisita: 'Visitado y Entregado', vaciosRecibidos: 4, cobranzaRealizada: 48, confirmarEntregaDigitalPendiente: false, merma: null },
        }),
    ]);

    const final = db.getCommitted();
    const ruta = final.hoja_ruta.find((r) => r.id_hoja_ruta === 7);
    assert.equal(ruta.bidones_retornados_vacios, 7);
    assert.equal(Number(ruta.total_efectivo_rendido), 108);
});

test('Simulación aislamiento: paradas simultáneas del MISMO cliente en RUTAS DISTINTAS conservan suma exacta de custodia', async () => {
    const seed = crearSeedBaseConcurrencia();
    // Dejar ambas rutas 7 y 8 en En Despacho asignadas al cliente 7 (parada 12 y parada 21)
    seed.hoja_ruta[1].estado_ruta = 'En Despacho';
    seed.pedido[2].estado_pedido = 'En Ruta';
    const db = crearMockDbConcurrencia(seed, { retrasoMs: 8 });
    const service = new LogisticaService(db);

    // Cliente 7 inicia con saldo_envases_custodia = 10
    // Parada 12 (ruta 7): 5 llenos, 1 vacío => +4
    // Parada 21 (ruta 8): 6 llenos, 2 vacíos => +4
    await Promise.all([
        service.registrarResultadoParada({
            idParada: 12,
            idUsuario: 4,
            rolUsuario: 'CHOFER',
            payload: { estadoVisita: 'Visitado y Entregado', vaciosRecibidos: 1, cobranzaRealizada: 60, confirmarEntregaDigitalPendiente: false, merma: null },
        }),
        service.registrarResultadoParada({
            idParada: 21,
            idUsuario: 4,
            rolUsuario: 'CHOFER',
            payload: { estadoVisita: 'Visitado y Entregado', vaciosRecibidos: 2, cobranzaRealizada: 72, confirmarEntregaDigitalPendiente: false, merma: null },
        }),
    ]);

    const final = db.getCommitted();
    // 10 + 4 + 4 = 18 (sin bloqueo FOR UPDATE sobre cliente:7 habría perdido uno y quedado en 14)
    assert.equal(final.cliente.find((c) => c.id_cliente === 7).saldo_envases_custodia, 18);

    // Orden determinista por cadena: hoja_ruta -> parada_ruta -> cliente -> inventario_bidon
    const keysTx1 = db.lockTrace.filter((l) => l.txId === 1).map((l) => l.key);
    const keysTx2 = db.lockTrace.filter((l) => l.txId === 2).map((l) => l.key);
    assert.deepEqual(keysTx1, ['hoja_ruta:7', 'parada_ruta:12', 'cliente:7', 'inventario_bidon:latest']);
    assert.deepEqual(keysTx2, ['hoja_ruta:8', 'parada_ruta:21', 'cliente:7', 'inventario_bidon:latest']);
});

test('Simulación aislamiento: completarRuta vs registrarResultadoParada y doble completarRuta nunca dejan estado inconsistente', async () => {
    const seed = crearSeedBaseConcurrencia();
    // Dejamos ambas paradas de ruta 7 ya entregadas para que completarRuta pueda ganar si entra primero
    seed.parada_ruta[0].estado_visita = 'Visitado y Entregado';
    seed.parada_ruta[0].cobranza_realizada = '60.00';
    seed.parada_ruta[1].estado_visita = 'Visitado y Entregado';
    seed.parada_ruta[1].cobranza_realizada = '60.00';

    const db = crearMockDbConcurrencia(seed);
    const service = new LogisticaService(db);

    const [resCierre, resParadaTardia] = await Promise.allSettled([
        service.completarRuta({ idHojaRuta: 7, idUsuario: 4, rolUsuario: 'CHOFER' }),
        service.registrarResultadoParada({
            idParada: 11,
            idUsuario: 4,
            rolUsuario: 'CHOFER',
            payload: { estadoVisita: 'Visitado y Entregado', vaciosRecibidos: 5, cobranzaRealizada: 60, confirmarEntregaDigitalPendiente: false, merma: null },
        }),
    ]);

    // Al entrar completarRuta primero, la parada concurrente debe fallar con 409 por ruta ya Completada
    assert.equal(resCierre.status, 'fulfilled');
    assert.equal(resCierre.value.estadoRuta, 'Completada');
    assert.equal(resParadaTardia.status, 'rejected');
    assert.equal(resParadaTardia.reason.statusCode, 409);

    // Doble completarRuta en paralelo: si ya estaba Completada o compiten dos, nunca cierra dos veces
    const seed2 = crearSeedBaseConcurrencia();
    seed2.parada_ruta[0].estado_visita = 'Visitado y Entregado';
    seed2.parada_ruta[1].estado_visita = 'Visitado y Entregado';
    const db2 = crearMockDbConcurrencia(seed2);
    const service2 = new LogisticaService(db2);
    const resultadosCierre = await Promise.allSettled([
        service2.completarRuta({ idHojaRuta: 7, idUsuario: 4, rolUsuario: 'CHOFER' }),
        service2.completarRuta({ idHojaRuta: 7, idUsuario: 4, rolUsuario: 'CHOFER' }),
    ]);
    assert.equal(resultadosCierre.filter((r) => r.status === 'fulfilled').length, 1);
    assert.equal(resultadosCierre.filter((r) => r.status === 'rejected' && r.reason.statusCode === 409).length, 1);
});

test('Simulación aislamiento: completarRuta(ruta 7) vs iniciarRuta(ruta 8) sobre el mismo vehículo preserva vehiculo = En Ruta', async () => {
    const seed = crearSeedBaseConcurrencia();
    seed.parada_ruta[0].estado_visita = 'Visitado y Entregado';
    seed.parada_ruta[1].estado_visita = 'Visitado y Entregado';
    const db = crearMockDbConcurrencia(seed);
    const service = new LogisticaService(db);

    const [cierre7, inicio8] = await Promise.all([
        service.completarRuta({ idHojaRuta: 7, idUsuario: 4, rolUsuario: 'CHOFER' }),
        service.iniciarRuta({ idHojaRuta: 8, idUsuario: 4, rolUsuario: 'CHOFER' }),
    ]);

    assert.equal(cierre7.estadoRuta, 'Completada');
    assert.equal(inicio8.estadoRuta, 'En Despacho');
    // Independientemente del orden en que adquieran vehiculo:3, el vehículo queda En Ruta por hoja 8 activa
    assert.equal(db.getCommitted().vehiculo[0].estado_operativo, 'En Ruta');
});

test('Simulación aislamiento: reintento limitado ante error transitorio P2034 y sin reintentos para errores 409 de negocio', async () => {
    const seed = crearSeedBaseConcurrencia();
    let falloInyectado = false;
    const db = crearMockDbConcurrencia(seed, {
        onTxAttempt({ attempt }) {
            if (attempt === 1 && !falloInyectado) {
                falloInyectado = true;
                const err = new Error('Write conflict');
                err.code = 'P2034';
                throw err;
            }
        },
    });
    const service = new LogisticaService(db);

    const dto = await service.registrarResultadoParada({
        idParada: 11,
        idUsuario: 4,
        rolUsuario: 'CHOFER',
        payload: { estadoVisita: 'Visitado y Entregado', vaciosRecibidos: 2, cobranzaRealizada: 60, confirmarEntregaDigitalPendiente: false, merma: null },
    });

    assert.equal(db.getAttemptCount(), 2);
    assert.equal(dto.paradas[0].estadoVisita, 'Visitado y Entregado');
    // El intento abortado no duplicó custodia
    assert.equal(db.getCommitted().cliente.find((c) => c.id_cliente === 5).saldo_envases_custodia, 7);

    // Tope de 3 reintentos cuando siempre falla P2034
    const dbSiempreFalla = crearMockDbConcurrencia(crearSeedBaseConcurrencia(), {
        onTxAttempt() {
            const err = new Error('Deadlock');
            err.code = '40P01';
            throw err;
        },
    });
    const serviceFalla = new LogisticaService(dbSiempreFalla);
    await assert.rejects(
        () => serviceFalla.iniciarRuta({ idHojaRuta: 8, idUsuario: 4, rolUsuario: 'CHOFER' }),
        (err) => err.code === '40P01'
    );
    assert.equal(dbSiempreFalla.getAttemptCount(), 3);
});

test('Mermas múltiples (>1): permite entregar o marcar fallida conservando registros, totales y cierre de ruta; rechaza nueva merma; 0/1 sin cambios', async () => {
    const seed = crearSeedBaseConcurrencia();
    seed.registro_merma = [
        {
            id_merma: 501,
            id_parada: 11,
            origen_merma: 'Ruta Reparto',
            cantidad_deteriorada: 1,
            tipo_falla_rotura: 'Fisura Cuerpo',
            motivo_baja: 'Merma 1 previa',
            fecha_registro: new Date('2026-11-28T09:00:00Z'),
        },
        {
            id_merma: 502,
            id_parada: 11,
            origen_merma: 'Ruta Reparto',
            cantidad_deteriorada: 2,
            tipo_falla_rotura: 'Golpe Base',
            motivo_baja: 'Merma 2 previa',
            fecha_registro: new Date('2026-11-28T09:05:00Z'),
        },
    ];

    const db = crearMockDbConcurrencia(seed);
    const service = new LogisticaService(db);

    // 1) Intentar enviar una merma nueva o modificada cuando ya hay >1 debe rechazar toda la transacción sin escrituras parciales
    await assert.rejects(
        () =>
            service.registrarResultadoParada({
                idParada: 11,
                idUsuario: 4,
                rolUsuario: 'CHOFER',
                payload: {
                    estadoVisita: 'Visitado y Entregado',
                    vaciosRecibidos: 2,
                    cobranzaRealizada: 60,
                    confirmarEntregaDigitalPendiente: false,
                    merma: {
                        cantidadDeteriorada: 1,
                        tipoFallaRotura: 'Rotura Boca/Asa',
                        motivoBaja: 'Intento de nueva merma',
                    },
                },
            }),
        (err) => err.statusCode === 409 && /merma/i.test(err.message)
    );
    assert.equal(db.writeTrace.length, 0);
    assert.equal(db.getCommitted().registro_merma.length, 2);
    assert.equal(db.getCommitted().cliente.find((c) => c.id_cliente === 5).saldo_envases_custodia, 4);
    assert.equal(db.getCommitted().parada_ruta.find((p) => p.id_parada === 11).estado_visita, 'Pendiente');

    // 2) Entregar sin enviar merma (merma: null) SÍ debe guardar, conservar ambas mermas y sumar sus cantidades (1 + 2 = 3)
    const dtoEntrega = await service.registrarResultadoParada({
        idParada: 11,
        idUsuario: 4,
        rolUsuario: 'CHOFER',
        payload: {
            estadoVisita: 'Visitado y Entregado',
            vaciosRecibidos: 2,
            cobranzaRealizada: 60,
            confirmarEntregaDigitalPendiente: false,
            merma: null,
        },
    });
    assert.equal(dtoEntrega.paradas[0].estadoVisita, 'Visitado y Entregado');
    assert.equal(dtoEntrega.paradas[0].mermas.length, 2);
    assert.equal(dtoEntrega.resumen.mermasTotal, 3);
    assert.equal(db.getCommitted().cliente.find((c) => c.id_cliente === 5).saldo_envases_custodia, 7);
    assert.equal(
        db.writeTrace.some((w) => w.tabla === 'registro_merma'),
        false,
        'No debe ejecutar deleteMany/create/update en registro_merma cuando hay >1 merma'
    );

    // 3) Marcar visita fallida (Cliente Ausente) sin enviar merma también conserva ambas mermas y totales, y restaura custodia
    const writeIndexAntesFallida = db.writeTrace.length;
    const dtoFallida = await service.registrarResultadoParada({
        idParada: 11,
        idUsuario: 4,
        rolUsuario: 'CHOFER',
        payload: {
            estadoVisita: 'Cliente Ausente',
            vaciosRecibidos: 0,
            cobranzaRealizada: 0,
            merma: undefined,
        },
    });
    assert.equal(dtoFallida.paradas[0].estadoVisita, 'Cliente Ausente');
    assert.equal(dtoFallida.paradas[0].mermas.length, 2);
    assert.equal(dtoFallida.resumen.mermasTotal, 3);
    assert.equal(db.getCommitted().cliente.find((c) => c.id_cliente === 5).saldo_envases_custodia, 4);
    assert.equal(
        db.writeTrace.slice(writeIndexAntesFallida).some((w) => w.tabla === 'registro_merma'),
        false
    );

    // 4) Atender la parada 12 y cerrar la ruta: completarRuta debe permitir cerrar con >1 mermas conservadas y total exacto
    await service.registrarResultadoParada({
        idParada: 12,
        idUsuario: 4,
        rolUsuario: 'CHOFER',
        payload: {
            estadoVisita: 'Visitado y Entregado',
            vaciosRecibidos: 5,
            cobranzaRealizada: 60,
            confirmarEntregaDigitalPendiente: false,
            merma: null,
        },
    });
    const dtoCerrada = await service.completarRuta({ idHojaRuta: 7, idUsuario: 4, rolUsuario: 'CHOFER' });
    assert.equal(dtoCerrada.estadoRuta, 'Completada');
    assert.equal(dtoCerrada.resumen.mermasTotal, 3);

    // 5) Concurrencia con >1 mermas: doble entrega simultánea no duplica custodia ni borra mermas
    const seedConc = crearSeedBaseConcurrencia();
    seedConc.registro_merma = structuredClone(seed.registro_merma);
    const dbConc = crearMockDbConcurrencia(seedConc);
    const svcConc = new LogisticaService(dbConc);
    await Promise.all([
        svcConc.registrarResultadoParada({
            idParada: 11,
            idUsuario: 4,
            rolUsuario: 'CHOFER',
            payload: { estadoVisita: 'Visitado y Entregado', vaciosRecibidos: 2, cobranzaRealizada: 60, confirmarEntregaDigitalPendiente: false, merma: null },
        }),
        svcConc.registrarResultadoParada({
            idParada: 11,
            idUsuario: 4,
            rolUsuario: 'CHOFER',
            payload: { estadoVisita: 'Visitado y Entregado', vaciosRecibidos: 2, cobranzaRealizada: 60, confirmarEntregaDigitalPendiente: false, merma: null },
        }),
    ]);
    assert.equal(dbConc.getCommitted().cliente.find((c) => c.id_cliente === 5).saldo_envases_custodia, 7);
    assert.equal(dbConc.getCommitted().registro_merma.length, 2);

    // 6) Comportamiento con 0 o 1 merma sigue operando igual (crea, reemplaza y limpia con null/fallida)
    const dbCero = crearMockDbConcurrencia(crearSeedBaseConcurrencia());
    const svcCero = new LogisticaService(dbCero);
    const dtoCreada = await svcCero.registrarResultadoParada({
        idParada: 11,
        idUsuario: 4,
        rolUsuario: 'CHOFER',
        payload: {
            estadoVisita: 'Visitado y Entregado',
            vaciosRecibidos: 5,
            cobranzaRealizada: 60,
            confirmarEntregaDigitalPendiente: false,
            merma: { cantidadDeteriorada: 1, tipoFallaRotura: 'Fisura Cuerpo', motivoBaja: 'Desde 0 mermas' },
        },
    });
    assert.equal(dtoCreada.paradas[0].mermas.length, 1);

    const dtoReemplazada = await svcCero.registrarResultadoParada({
        idParada: 11,
        idUsuario: 4,
        rolUsuario: 'CHOFER',
        payload: {
            estadoVisita: 'Visitado y Entregado',
            vaciosRecibidos: 5,
            cobranzaRealizada: 60,
            confirmarEntregaDigitalPendiente: false,
            merma: { cantidadDeteriorada: 2, tipoFallaRotura: 'Rotura Boca/Asa', motivoBaja: 'Reemplazo de 1 merma' },
        },
    });
    assert.equal(dtoReemplazada.paradas[0].mermas.length, 1);
    assert.equal(dtoReemplazada.paradas[0].mermas[0].cantidadDeteriorada, 2);
    assert.equal(dtoReemplazada.resumen.mermasTotal, 2);

    const dtoLimpiada = await svcCero.registrarResultadoParada({
        idParada: 11,
        idUsuario: 4,
        rolUsuario: 'CHOFER',
        payload: {
            estadoVisita: 'Visitado y Entregado',
            vaciosRecibidos: 5,
            cobranzaRealizada: 60,
            confirmarEntregaDigitalPendiente: false,
            merma: null,
        },
    });
    assert.equal(dtoLimpiada.paradas[0].mermas.length, 0);
    assert.equal(dtoLimpiada.resumen.mermasTotal, 0);
});

function crearSeedDespacho() {
    const base = crearSeedBaseConcurrencia();
    return {
        ...base,
        nextHojaRutaId: 20,
        nextParadaId: 50,
        rol: [
            { id_rol: 1, nombre_rol: 'ADMINISTRADOR' },
            { id_rol: 3, nombre_rol: 'CHOFER' },
            { id_rol: 4, nombre_rol: 'CLIENTE_B2B' },
        ],
        usuario: [
            { id_usuario: 1, id_rol: 1, nombre_completo: 'Admin Planta', telefono: '943000001', email: 'admin@test.pe', estado_activo: true },
            { id_usuario: 4, id_rol: 3, nombre_completo: 'Carlos Mendoza', telefono: '943111000', email: 'chofer1@test.pe', estado_activo: true },
            { id_usuario: 6, id_rol: 3, nombre_completo: 'Chofer Inactivo', telefono: '943111099', email: 'chofer2@test.pe', estado_activo: false },
            { id_usuario: 10, id_rol: 4, nombre_completo: 'María Pérez', telefono: '943000111', email: 'c1@test.pe', estado_activo: true },
            { id_usuario: 11, id_rol: 4, nombre_completo: 'José Rojas', telefono: '943000222', email: 'c2@test.pe', estado_activo: true },
        ],
        vehiculo: [
            { id_vehiculo: 3, placa_rodaje: 'H1-902', marca_modelo: 'Hyundai HD65', capacidad_bidones: 60, estado_operativo: 'Disponible' },
            { id_vehiculo: 4, placa_rodaje: 'M1-009', marca_modelo: 'Wanxin M-01', capacidad_bidones: 20, estado_operativo: 'Disponible' },
            { id_vehiculo: 5, placa_rodaje: 'T2-999', marca_modelo: 'Toyota Hilux', capacidad_bidones: 50, estado_operativo: 'En Mantenimiento' },
        ],
        hoja_ruta: [
            {
                id_hoja_ruta: 7,
                codigo_ruta: 'HR-20261127-01',
                id_vehiculo: 3,
                id_usuario_chofer: 4,
                fecha_despacho: new Date('2026-11-27T00:00:00.000Z'),
                turno_despacho: 'Mañana',
                bidones_cargados_salida: 15,
                bidones_retornados_vacios: 0,
                total_efectivo_rendido: '0.00',
                estado_ruta: 'En Despacho',
            },
        ],
        parada_ruta: [
            { id_parada: 11, id_hoja_ruta: 7, id_pedido: 101, numero_orden_visita: 1, hora_estimada_llegada: null, hora_visita_real: null, estado_visita: 'Pendiente', cobranza_realizada: '0.00' },
        ],
        pedido: [
            { id_pedido: 101, codigo_pedido: '#SL-101', id_cliente: 5, id_direccion: 1, monto_total: '60.00', estado_pedido: 'En Ruta', fecha_programada: new Date('2026-11-27T00:00:00.000Z'), turno_entrega: 'Mañana', observaciones: null },
            { id_pedido: 103, codigo_pedido: '#SL-103', id_cliente: 7, id_direccion: 2, monto_total: '72.00', estado_pedido: 'Aprobado', fecha_programada: new Date('2026-11-28T00:00:00.000Z'), turno_entrega: 'Mañana', observaciones: null },
            { id_pedido: 104, codigo_pedido: '#SL-104', id_cliente: 5, id_direccion: 1, monto_total: '96.00', estado_pedido: 'Pendiente', fecha_programada: new Date('2026-11-28T00:00:00.000Z'), turno_entrega: 'Tarde', observaciones: null },
            { id_pedido: 105, codigo_pedido: '#SL-105', id_cliente: 7, id_direccion: 2, monto_total: '48.00', estado_pedido: 'Pendiente', fecha_programada: new Date('2026-11-28T00:00:00.000Z'), turno_entrega: 'Tarde', observaciones: 'Pago rechazado' },
        ],
        detalle_pedido: [
            { id_detalle: 1, id_pedido: 101, id_producto: 1, cantidad: 5, precio_unitario: '12.00', subtotal: '60.00' },
            { id_detalle: 3, id_pedido: 103, id_producto: 1, cantidad: 6, precio_unitario: '12.00', subtotal: '72.00' },
            { id_detalle: 4, id_pedido: 104, id_producto: 1, cantidad: 8, precio_unitario: '12.00', subtotal: '96.00' },
            { id_detalle: 5, id_pedido: 105, id_producto: 1, cantidad: 4, precio_unitario: '12.00', subtotal: '48.00' },
        ],
        pago: [
            { id_pago: 1, id_pedido: 101, metodo_pago: 'Efectivo', estado_pago: 'Pendiente', monto_pagado: '60.00', voucher_url: null },
            { id_pago: 3, id_pedido: 103, metodo_pago: 'Yape', estado_pago: 'Pendiente', codigo_operacion: 'OP-881', voucher_url: 'https://cdn.starlife.test/vouchers/op881.jpg', monto_pagado: '72.00' },
            { id_pago: 4, id_pedido: 104, metodo_pago: 'Efectivo', estado_pago: 'Pendiente', monto_pagado: '96.00', voucher_url: null },
            { id_pago: 5, id_pedido: 105, metodo_pago: 'Yape', estado_pago: 'Rechazado', monto_pagado: '48.00', voucher_url: null },
        ],
        intercambio_envases: [],
        registro_merma: [],
    };
}

test('crearHojaRutaDespachoSchema y parsearHoraTime validan turnos, fechas calendario, HH:mm y duplicados', () => {
    assert.deepEqual(TURNO_DESPACHO, ['Mañana', 'Tarde']);
    assert.ok(parsearHoraTime('08:45') instanceof Date);
    assert.equal(formatearHoraTime(parsearHoraTime('08:45')), '08:45');
    assert.equal(parsearHoraTime('25:99'), null);

    const valido = crearHojaRutaDespachoSchema.parse({
        idVehiculo: 3,
        idUsuarioChofer: 4,
        fechaDespacho: '2026-11-28',
        turnoDespacho: 'Mañana',
        bidonesCargadosSalida: 20,
        paradas: [{ idPedido: 103, horaEstimadaLlegada: '09:30' }],
    });
    assert.equal(valido.paradas[0].idPedido, 103);

    assert.throws(() =>
        crearHojaRutaDespachoSchema.parse({
            idVehiculo: 3,
            idUsuarioChofer: 4,
            fechaDespacho: '2026-02-30',
            turnoDespacho: 'Mañana',
            bidonesCargadosSalida: 20,
            paradas: [{ idPedido: 103 }],
        })
    );

    assert.throws(() =>
        crearHojaRutaDespachoSchema.parse({
            idVehiculo: 3,
            idUsuarioChofer: 4,
            fechaDespacho: '2026-11-28',
            turnoDespacho: 'Mañana',
            bidonesCargadosSalida: 20,
            paradas: [{ idPedido: 103 }, { idPedido: 103 }],
        })
    );
});

test('Despacho: obtenerContextoDespacho filtra choferes activos, pedidos elegibles y expone voucherUrl/fechaProgramada', async () => {
    const db = crearMockDbConcurrencia(crearSeedDespacho());
    const service = new LogisticaService(db);

    const ctx = await service.obtenerContextoDespacho();
    assert.equal(ctx.choferes.length, 1);
    assert.equal(ctx.choferes[0].idUsuario, 4);
    assert.equal(ctx.vehiculos.length, 3);
    assert.deepEqual(
        ctx.pedidosDisponibles.map((p) => p.idPedido),
        [103, 104]
    );
    const p103 = ctx.pedidosDisponibles.find((p) => p.idPedido === 103);
    assert.equal(p103.fechaProgramada, '2026-11-28');
    assert.equal(p103.pago.voucherUrl, 'https://cdn.starlife.test/vouchers/op881.jpg');
});

test('Despacho: validaciones de capacidad, unidad en mantenimiento, chofer y carga menor al pedido sin escrituras parciales', async () => {
    const db = crearMockDbConcurrencia(crearSeedDespacho());
    const service = new LogisticaService(db);

    await assert.rejects(
        () =>
            service.crearHojaRutaDespacho({
                payload: {
                    idVehiculo: 5,
                    idUsuarioChofer: 4,
                    fechaDespacho: '2026-11-28',
                    turnoDespacho: 'Mañana',
                    bidonesCargadosSalida: 20,
                    paradas: [{ idPedido: 103 }],
                },
            }),
        (err) => err.statusCode === 409 && /En Mantenimiento/i.test(err.message)
    );

    await assert.rejects(
        () =>
            service.crearHojaRutaDespacho({
                payload: {
                    idVehiculo: 4,
                    idUsuarioChofer: 4,
                    fechaDespacho: '2026-11-28',
                    turnoDespacho: 'Mañana',
                    bidonesCargadosSalida: 25,
                    paradas: [{ idPedido: 103 }],
                },
            }),
        (err) => err.statusCode === 400 && /supera la capacidad/i.test(err.message)
    );

    await assert.rejects(
        () =>
            service.crearHojaRutaDespacho({
                payload: {
                    idVehiculo: 3,
                    idUsuarioChofer: 4,
                    fechaDespacho: '2026-11-28',
                    turnoDespacho: 'Mañana',
                    bidonesCargadosSalida: 10,
                    paradas: [{ idPedido: 103 }, { idPedido: 104 }],
                },
            }),
        (err) => err.statusCode === 400 && /menor al total de recargas/i.test(err.message)
    );

    await assert.rejects(
        () =>
            service.crearHojaRutaDespacho({
                payload: {
                    idVehiculo: 3,
                    idUsuarioChofer: 6,
                    fechaDespacho: '2026-11-28',
                    turnoDespacho: 'Mañana',
                    bidonesCargadosSalida: 20,
                    paradas: [{ idPedido: 103 }],
                },
            }),
        (err) => err.statusCode === 409 && /inactivo/i.test(err.message)
    );

    assert.equal(db.writeTrace.length, 0);
});

test('Concurrencia Despacho: carrera sobre el mismo pedido asigna solo una ruta y expone voucherUrl en DTO de parada', async () => {
    const db = crearMockDbConcurrencia(crearSeedDespacho(), { retrasoMs: 8 });
    const service = new LogisticaService(db);

    const reqA = service.crearHojaRutaDespacho({
        payload: {
            idVehiculo: 3,
            idUsuarioChofer: 4,
            fechaDespacho: '2026-11-28',
            turnoDespacho: 'Mañana',
            bidonesCargadosSalida: 20,
            paradas: [{ idPedido: 103, horaEstimadaLlegada: '09:15' }],
        },
    });
    const reqB = service.crearHojaRutaDespacho({
        payload: {
            idVehiculo: 4,
            idUsuarioChofer: 4,
            fechaDespacho: '2026-11-28',
            turnoDespacho: 'Mañana',
            bidonesCargadosSalida: 15,
            paradas: [{ idPedido: 103, horaEstimadaLlegada: '09:30' }],
        },
    });

    const res = await Promise.allSettled([reqA, reqB]);
    const ok = res.filter((r) => r.status === 'fulfilled').map((r) => r.value);
    const fail = res.filter((r) => r.status === 'rejected').map((r) => r.reason);

    assert.equal(ok.length, 1);
    assert.equal(fail.length, 1);
    assert.equal(fail[0].statusCode, 409);
    assert.match(fail[0].message, /ya pertenece a la hoja de ruta activa/i);
    assert.equal(ok[0].codigoRuta, 'HR-20261128-01');
    assert.equal(ok[0].estadoRuta, 'Planificada');
    assert.equal(ok[0].paradas[0].horaEstimadaLlegada, '09:15');
    assert.equal(ok[0].paradas[0].pedido.fechaProgramada, '2026-11-28');
    assert.equal(ok[0].paradas[0].pago.voucherUrl, 'https://cdn.starlife.test/vouchers/op881.jpg');

    // Solo debe haberse creado 1 nueva hoja_ruta y 1 nueva parada_ruta
    const committed = db.getCommitted();
    assert.equal(committed.hoja_ruta.length, 2);
    assert.equal(committed.parada_ruta.length, 2);
});

test('Concurrencia Despacho: dos rutas paralelas en distinto vehículo y distinto pedido en el mismo día reintentan P2002 en codigo_ruta', async () => {
    const db = crearMockDbConcurrencia(crearSeedDespacho(), { retrasoMs: 12 });
    const service = new LogisticaService(db);

    const [rutaA, rutaB] = await Promise.all([
        service.crearHojaRutaDespacho({
            payload: {
                idVehiculo: 3,
                idUsuarioChofer: 4,
                fechaDespacho: '2026-11-28',
                turnoDespacho: 'Mañana',
                bidonesCargadosSalida: 15,
                paradas: [{ idPedido: 103 }],
            },
        }),
        service.crearHojaRutaDespacho({
            payload: {
                idVehiculo: 4,
                idUsuarioChofer: 4,
                fechaDespacho: '2026-11-28',
                turnoDespacho: 'Tarde',
                bidonesCargadosSalida: 15,
                paradas: [{ idPedido: 104 }],
            },
        }),
    ]);

    const codigos = [rutaA.codigoRuta, rutaB.codigoRuta].sort();
    assert.deepEqual(codigos, ['HR-20261128-01', 'HR-20261128-02']);
});

test('Parte 3 Logística: iniciarRuta descuenta llenos -> en_ruta, entrega con excedente sube a en_ruta una vez con incidencia y edita limpiamente', async () => {
    const seed = crearSeedBaseConcurrencia();
    seed.inventario_bidon = [
        {
            id_inventario: 1,
            stock_llenos_planta: 35,
            stock_vacios_planta: 10,
            stock_en_ruta: 40,
            stock_clientes_custodia: 14,
            stock_mermas_bajas: 0,
            total_parque_empresa: 99,
            fecha_balance: new Date('2026-11-28T00:00:00.000Z'),
        },
    ];
    const db = crearMockDbConcurrencia(seed);
    const service = new LogisticaService(db);

    // 1. Ruta 8 requiere 30 llenos: 35 -> 5 llenos, 40 -> 70 en_ruta
    await service.iniciarRuta({ idHojaRuta: 8, idUsuario: 4, rolUsuario: 'CHOFER' });
    let b = db.getCommitted().inventario_bidon[0];
    assert.equal(b.stock_llenos_planta, 5);
    assert.equal(b.stock_en_ruta, 70);
    assert.equal(b.total_parque_empresa, 99);

    // 2. Parada 11 (Cliente 5 con custodia=4, pedido=5 recargas) devuelve 12 vacíos => excedente = 3, custodia -> 0
    await service.registrarResultadoParada({
        idParada: 11,
        idUsuario: 4,
        rolUsuario: 'CHOFER',
        payload: {
            estadoVisita: 'Visitado y Entregado',
            vaciosRecibidos: 12,
            cobranzaRealizada: 60,
            confirmarEntregaDigitalPendiente: false,
            merma: {
                cantidadDeteriorada: 1,
                tipoFallaRotura: 'Golpe Base',
                tipoContenido: 'Vacío',
                motivoBaja: 'Envase dañado en entrega',
            },
        },
    });

    let committed = db.getCommitted();
    b = committed.inventario_bidon[0];
    assert.equal(committed.cliente.find((c) => c.id_cliente === 5).saldo_envases_custodia, 0);
    // en_ruta: 70 - 5 (llenos) + 12 (todos los vacíos) - 1 (merma) = 76
    assert.equal(b.stock_en_ruta, 76);
    // custodia: 14 - 4 = 10; mermas: 0 + 1 = 1; total: 99 + 3 (excedente) = 102
    assert.equal(b.stock_clientes_custodia, 10);
    assert.equal(b.stock_mermas_bajas, 1);
    assert.equal(b.total_parque_empresa, 102);
    assert.equal(b.stock_llenos_planta + b.stock_vacios_planta + b.stock_en_ruta + b.stock_clientes_custodia + b.stock_mermas_bajas, b.total_parque_empresa);
    assert.equal(committed.incidencia_operativa.length, 1);
    assert.equal(committed.incidencia_operativa[0].origen, 'Entrega Ruta');
    assert.equal(committed.incidencia_operativa[0].valor_diferencia, 3);

    // 3. Editar parada 11 a canje exacto (5 vacíos, sin merma) debe limpiar incidencia y restaurar balance exacto
    await service.registrarResultadoParada({
        idParada: 11,
        idUsuario: 4,
        rolUsuario: 'CHOFER',
        payload: {
            estadoVisita: 'Visitado y Entregado',
            vaciosRecibidos: 5,
            cobranzaRealizada: 60,
            confirmarEntregaDigitalPendiente: false,
            merma: null,
        },
    });
    committed = db.getCommitted();
    b = committed.inventario_bidon[0];
    assert.equal(committed.cliente.find((c) => c.id_cliente === 5).saldo_envases_custodia, 4);
    assert.equal(b.stock_clientes_custodia, 14);
    assert.equal(b.stock_en_ruta, 70);
    assert.equal(b.stock_mermas_bajas, 0);
    assert.equal(b.total_parque_empresa, 99);
    assert.equal(committed.incidencia_operativa.length, 0);
});

test('Validación estricta de logística rechaza campos desconocidos con HTTP 400', async () => {
    const { default: logisticaController } = await import('../logistica.controller.js');

    assert.throws(() =>
        registrarResultadoParadaSchema.parse({
            estadoVisita: 'Visitado y Entregado',
            bidonesRecibidosVacios: 6,
            cobranzaRealizada: 48,
        })
    );
    assert.throws(() =>
        registrarResultadoParadaSchema.parse({
            estadoVisita: 'Visitado y Entregado',
            vaciosRecibidos: 5,
            cobranzaRealizada: 48,
            merma: {
                cantidadDeteriorada: 1,
                tipoFallaRotura: 'Golpe Base',
                motivoBaja: 'Roto al bajar',
                campoExtra: true,
            },
        })
    );
    assert.throws(() =>
        crearHojaRutaDespachoSchema.parse({
            idVehiculo: 1,
            idUsuarioChofer: 4,
            fechaDespacho: '2026-11-30',
            turnoDespacho: 'Mañana',
            bidonesCargadosSalida: 6,
            paradas: [{ idPedido: 1, extraParada: 1 }],
        })
    );
    assert.throws(() =>
        crearHojaRutaDespachoSchema.parse({
            idVehiculo: 1,
            idUsuarioChofer: 4,
            fechaDespacho: '2026-11-30',
            turnoDespacho: 'Mañana',
            bidonesCargadosSalida: 6,
            paradas: [{ idPedido: 1 }],
            campoDesconocido: 'abc',
        })
    );
    assert.throws(() => miRutaQuerySchema.parse({ fecha: '2026-11-30', extra: '1' }));

    const mockRes = () => {
        const out = { statusCode: null, body: null };
        return {
            status(code) { out.statusCode = code; return this; },
            json(payload) { out.body = payload; return out; },
            out,
        };
    };

    const r1 = mockRes();
    await logisticaController.registrarResultadoParada(
        { params: { idParada: '1' }, query: {}, body: { estadoVisita: 'Visitado y Entregado', bidonesRecibidosVacios: 6 }, user: { id_usuario: 4, rol: { nombre_rol: 'CHOFER' } } },
        r1,
        (e) => { throw e; }
    );
    assert.equal(r1.out.statusCode, 400);
    assert.equal(r1.out.body.success, false);

    const r2 = mockRes();
    await logisticaController.iniciarRuta(
        { params: { idHojaRuta: '1' }, query: {}, body: { bidonesRecibidosVacios: 1 }, user: { id_usuario: 4, rol: { nombre_rol: 'CHOFER' } } },
        r2,
        (e) => { throw e; }
    );
    assert.equal(r2.out.statusCode, 400);

    const r3 = mockRes();
    await logisticaController.completarRuta(
        { params: { idHojaRuta: '1' }, query: { extra: 'x' }, body: {}, user: { id_usuario: 4, rol: { nombre_rol: 'CHOFER' } } },
        r3,
        (e) => { throw e; }
    );
    assert.equal(r3.out.statusCode, 400);

    const r4 = mockRes();
    await logisticaController.getDespachoContexto(
        { query: { filtroExtra: 'x' } },
        r4,
        (e) => { throw e; }
    );
    assert.equal(r4.out.statusCode, 400);
});
