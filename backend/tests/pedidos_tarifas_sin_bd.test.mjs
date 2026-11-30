import { describe, it, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import prisma from '../src/config/prisma.js';
import pedidosService, { MAX_PEDIDOS_PENDIENTES_CLIENTE } from '../src/modules/pedidos/pedidos.service.js';
import { guardarDireccionSchema } from '../src/modules/pedidos/pedidos.schema.js';
import { validarImagenComprobante } from '../src/modules/pedidos/comprobantes.storage.js';
import {
    TARIFAS_STARLIFE_DEFAULT,
    obtenerTarifasVigentes,
    resolverTramoRecarga,
    calcularCotizacionPedido,
    calcularSaldoBonificacionTrasCancelacion,
} from '../src/modules/pedidos/tarifas.service.js';

function stubProp(t, target, key, replacement) {
    const original = target[key];
    target[key] = replacement;
    t.after(() => {
        target[key] = original;
    });
}

afterEach(() => {
    mock.restoreAll();
});

describe('Punto 1 Tarifas StarLife - Escalas, envase físico y bonificaciones (sin BD)', () => {
    it('expone tarifas vigentes oficiales por defecto sin mutar constantes', () => {
        const tarifas = obtenerTarifasVigentes();
        assert.equal(tarifas.pedidoMinimo, 5);
        assert.equal(tarifas.precioEnvaseNuevo, 14.5);
        assert.equal(tarifas.envaseNuevo20L, 14.5);
        assert.equal(tarifas.recarga20L, 4);
        assert.equal(tarifas.tramosRecarga.length, 4);

        tarifas.tramosRecarga[0].precioUnitario = 99;
        assert.equal(TARIFAS_STARLIFE_DEFAULT.tramosRecarga[0].precioUnitario, 4);
    });

    it('resuelve tramos exactos para 5–9, 10–19, 20–39 y 40+ y rechaza menores al mínimo', () => {
        assert.equal(resolverTramoRecarga(5).id, 'ESTANDAR');
        assert.equal(resolverTramoRecarga(9).bonificacionRecargas, 0);

        const t10 = resolverTramoRecarga(10);
        assert.equal(t10.id, 'PROMO_10');
        assert.equal(t10.precioUnitario, 4);
        assert.equal(t10.bonificacionRecargas, 1);

        const t19 = resolverTramoRecarga(19);
        assert.equal(t19.precioUnitario, 4);
        assert.equal(t19.bonificacionRecargas, 1);

        const t20 = resolverTramoRecarga(20);
        assert.equal(t20.id, 'PROMO_20');
        assert.equal(t20.precioUnitario, 3.5);
        assert.equal(t20.bonificacionRecargas, 2);

        const t30 = resolverTramoRecarga(30);
        assert.equal(t30.id, 'PROMO_20');
        assert.equal(t30.precioUnitario, 3.5);
        assert.equal(t30.bonificacionRecargas, 2);

        const t40 = resolverTramoRecarga(40);
        assert.equal(t40.id, 'MAYORISTA');
        assert.equal(t40.precioUnitario, 2.5);
        assert.equal(t40.bonificacionRecargas, 0);

        assert.throws(() => resolverTramoRecarga(4), /mínima/);
    });

    it('caso A (10 recargas + 11 vacíos): entrega 11 llenos pagando solo 10 recargas (S/ 40.00)', () => {
        const c = calcularCotizacionPedido({
            cantidad: 10,
            envasesVacios: 11,
            envasesNuevos: 0,
        });

        assert.equal(c.precioRecargaUnitario, 4);
        assert.equal(c.subtotalRecargas, 40);
        assert.equal(c.subtotalEnvases, 0);
        assert.equal(c.montoTotal, 40);
        assert.equal(c.bonificacionGenerada, 1);
        assert.equal(c.bonificacionesEntregadasAhora, 1);
        assert.equal(c.nuevoSaldoBonificacion, 0);
        assert.equal(c.bidonesEntregadosLlenos, 11);
        assert.equal(c.envasesFaltantesParaBonificacion, 0);
    });

    it('caso B (10 recargas + 10 vacíos + compra 1 envase S/ 14.50): entrega 11 llenos por S/ 54.50', () => {
        const c = calcularCotizacionPedido({
            cantidad: 10,
            envasesVacios: 10,
            envasesNuevos: 1,
        });

        assert.equal(c.subtotalRecargas, 40);
        assert.equal(c.subtotalEnvases, 14.5);
        assert.equal(c.montoTotal, 54.5);
        assert.equal(c.bonificacionesEntregadasAhora, 1);
        assert.equal(c.nuevoSaldoBonificacion, 0);
        assert.equal(c.bidonesEntregadosLlenos, 11);
    });

    it('caso C (10 recargas + 10 vacíos sin comprar envase): entrega 10 y guarda +1 para siguiente compra', () => {
        const compra1 = calcularCotizacionPedido({
            cantidad: 10,
            envasesVacios: 10,
            envasesNuevos: 0,
        });

        assert.equal(compra1.montoTotal, 40);
        assert.equal(compra1.bonificacionesEntregadasAhora, 0);
        assert.equal(compra1.nuevoSaldoBonificacion, 1);
        assert.equal(compra1.bidonesEntregadosLlenos, 10);
        assert.equal(compra1.envasesFaltantesParaBonificacion, 1);

        // Siguiente compra de 5 bidones llevando 6 vacíos usa la +1 guardada
        const compra2 = calcularCotizacionPedido({
            cantidad: 5,
            envasesVacios: 6,
            envasesNuevos: 0,
            saldoBonificacionDisponible: compra1.nuevoSaldoBonificacion,
        });

        assert.equal(compra2.montoTotal, 20);
        assert.equal(compra2.bonificacionGenerada, 0);
        assert.equal(compra2.saldoBonificacionPrevio, 1);
        assert.equal(compra2.bonificacionesEntregadasAhora, 1);
        assert.equal(compra2.nuevoSaldoBonificacion, 0);
        assert.equal(compra2.bidonesEntregadosLlenos, 6);
    });

    it('mantiene +2 en 20 y 30 a S/ 3.50, y aplica S/ 2.50 sin extra desde 40', () => {
        const c20 = calcularCotizacionPedido({ cantidad: 20, envasesVacios: 22 });
        assert.equal(c20.precioRecargaUnitario, 3.5);
        assert.equal(c20.montoTotal, 70);
        assert.equal(c20.bonificacionGenerada, 2);
        assert.equal(c20.bidonesEntregadosLlenos, 22);

        const c30 = calcularCotizacionPedido({ cantidad: 30, envasesVacios: 32 });
        assert.equal(c30.precioRecargaUnitario, 3.5);
        assert.equal(c30.montoTotal, 105);
        assert.equal(c30.bonificacionGenerada, 2);
        assert.equal(c30.bidonesEntregadosLlenos, 32);

        const c40 = calcularCotizacionPedido({ cantidad: 40, envasesVacios: 40 });
        assert.equal(c40.precioRecargaUnitario, 2.5);
        assert.equal(c40.montoTotal, 100);
        assert.equal(c40.bonificacionGenerada, 0);
        assert.equal(c40.bonificacionesEntregadasAhora, 0);
        assert.equal(c40.bidonesEntregadosLlenos, 40);
    });

    it('permite sobrescritura futura por temporada sin cambiar la lógica', () => {
        const custom = calcularCotizacionPedido(
            { cantidad: 10, envasesVacios: 11, envasesNuevos: 1 },
            {
                precioEnvaseNuevo: 16.0,
                tramosRecarga: [
                    { id: 'VERANO_10', etiqueta: 'Verano', minCantidad: 5, maxCantidad: null, precioUnitario: 4.5, bonificacionRecargas: 1 },
                ],
            }
        );

        assert.equal(custom.subtotalRecargas, 45);
        assert.equal(custom.subtotalEnvases, 16);
        assert.equal(custom.montoTotal, 61);
        assert.equal(custom.bidonesEntregadosLlenos, 11);
    });

    it('calcularSaldoBonificacionTrasCancelacion revierte o restituye saldo exacto en cancelación', () => {
        assert.equal(
            calcularSaldoBonificacionTrasCancelacion({ saldoActual: 1, cantidadPagada: 10, bonificacionEntregada: 0 }),
            0
        );
        assert.equal(
            calcularSaldoBonificacionTrasCancelacion({ saldoActual: 0, cantidadPagada: 5, bonificacionEntregada: 1 }),
            1
        );
        assert.equal(
            calcularSaldoBonificacionTrasCancelacion({ saldoActual: 0, cantidadPagada: 10, bonificacionEntregada: 2 }),
            1
        );
        assert.equal(
            calcularSaldoBonificacionTrasCancelacion({ saldoActual: 0, cantidadPagada: 40, bonificacionEntregada: 0 }),
            0
        );
    });
});

describe('Paso 1 Pedidos - Límite de 2 pendientes y cancelación segura (sin BD)', () => {
    it('rechaza crearPedido con 409 cuando el cliente ya tiene 2 pedidos pendientes', async (t) => {
        assert.equal(MAX_PEDIDOS_PENDIENTES_CLIENTE, 2);

        stubProp(t, prisma, 'producto', {
            findFirst: async ({ where }) => {
                if (where?.codigo_producto === 'AGUA-20L-PUR') return { id_producto: 1, codigo_producto: 'AGUA-20L-PUR' };
                return { id_producto: 2, codigo_producto: 'BIDON-VACIO-20L' };
            },
        });
        stubProp(t, prisma, 'direccion_entrega', {
            findFirst: async () => ({ id_direccion: 10, direccion_texto: 'Av. Pardo 123', referencia: null }),
        });

        let pedidoCreado = false;
        stubProp(t, prisma, '$transaction', async (fn) => {
            const tx = {
                $queryRaw: async () => [{ id_cliente: 5, saldo_recargas_bonificacion: 0 }],
                pedido: {
                    count: async () => 2,
                    create: async () => {
                        pedidoCreado = true;
                        return {};
                    },
                },
            };
            return fn(tx);
        });

        await assert.rejects(
            () => pedidosService.crearPedido({
                idCliente: 5,
                data: { cantidad: 10, envasesNuevos: 0, metodoPago: 'Yape', turnoEntrega: 'Mañana, 8:00 a 13:00' },
            }),
            (err) => err?.statusCode === 409 && /2 pedidos pendientes/i.test(err.message)
        );
        assert.equal(pedidoCreado, false);
    });

    it('cancelarPedidoCliente rechaza 403 si pertenece a otro cliente y 409 si ya fue validado o aprobado', async (t) => {
        const pedidoAjeno = {
            id_pedido: 99,
            id_cliente: 88,
            estado_pedido: 'Pendiente',
            pago: [{ estado_pago: 'Pendiente' }],
            intercambio_envases: null,
            detalle_pedido: [],
        };

        stubProp(t, prisma, '$transaction', async (fn) => fn({
            $queryRaw: async () => [{ id_cliente: 5, saldo_recargas_bonificacion: 0 }],
            pedido: { findUnique: async () => pedidoAjeno },
        }));

        await assert.rejects(
            () => pedidosService.cancelarPedidoCliente(99, 5, {}),
            (err) => err?.statusCode === 403
        );

        const pedidoValidado = {
            id_pedido: 99,
            id_cliente: 5,
            estado_pedido: 'Pendiente',
            pago: [{ estado_pago: 'Validado' }],
            intercambio_envases: null,
            detalle_pedido: [],
        };

        stubProp(t, prisma, '$transaction', async (fn) => fn({
            $queryRaw: async () => [{ id_cliente: 5, saldo_recargas_bonificacion: 0 }],
            pedido: { findUnique: async () => pedidoValidado },
        }));

        await assert.rejects(
            () => pedidosService.cancelarPedidoCliente(99, 5, {}),
            (err) => err?.statusCode === 409 && /validado/i.test(err.message)
        );
    });

    it('cancelarPedidoCliente cancela atómicamente pedido pendiente y restaura saldo_recargas_bonificacion', async (t) => {
        let saldoActualizado = null;
        let estadoActualizado = null;

        const pedidoPendiente = {
            id_pedido: 77,
            codigo_pedido: '#SL-1077',
            id_cliente: 5,
            estado_pedido: 'Pendiente',
            monto_total: 20,
            observaciones: 'Receptor: Yo',
            pago: [{ estado_pago: 'Pendiente', metodo_pago: 'Yape' }],
            intercambio_envases: {
                bidones_entregados_llenos: 6,
                bidones_recibidos_vacios: 0,
                bidones_nuevos_comprados: 0,
                diferencia_canje: 6,
                bonificacion_recargas_entregadas: 1,
                bonificacion_recargas_guardadas: 0,
            },
            detalle_pedido: [
                {
                    id_detalle: 1,
                    id_producto: 1,
                    cantidad: 5,
                    precio_unitario: 4,
                    producto: { codigo_producto: 'AGUA-20L-PUR', es_retornable: true, nombre_producto: 'Recarga 20L' },
                },
            ],
        };

        stubProp(t, prisma, '$transaction', async (fn) => fn({
            $queryRaw: async () => [{ id_cliente: 5, saldo_recargas_bonificacion: 0 }],
            pedido: {
                findUnique: async () => ({
                    ...pedidoPendiente,
                    estado_pedido: estadoActualizado || 'Pendiente',
                }),
                updateMany: async ({ data }) => {
                    estadoActualizado = data.estado_pedido;
                    return { count: 1 };
                },
            },
            cliente: {
                update: async ({ data }) => {
                    saldoActualizado = data.saldo_recargas_bonificacion;
                    return {};
                },
            },
        }));

        const res = await pedidosService.cancelarPedidoCliente(77, 5, { motivo: 'Cambio de turno' });
        assert.equal(estadoActualizado, 'Cancelado');
        assert.equal(saldoActualizado, 1);
        assert.equal(res.estado_pedido_db, 'Cancelado');
    });

    it('validarPagoPlanta revierte con 409 si el pedido fue cancelado concurrentemente', async (t) => {
        const pedidoMock = {
            id_pedido: 55,
            estado_pedido: 'Pendiente',
            observaciones: '',
            pago: [{ id_pago: 12, metodo_pago: 'Yape', estado_pago: 'Pendiente', codigo_operacion: '998877', monto_pagado: 40 }],
        };
        stubProp(t, prisma, 'pedido', {
            findFirst: async () => pedidoMock,
            findUnique: async () => pedidoMock,
        });
        stubProp(t, prisma, 'caja_turno', {
            findFirst: async () => null,
        });
        stubProp(t, prisma, '$transaction', async (fn) => fn({
            pago: {
                updateMany: async () => ({ count: 1 }),
                findUnique: async () => ({ id_pago: 12, estado_pago: 'Validado' }),
            },
            pedido: {
                updateMany: async () => ({ count: 0 }),
            },
        }));

        await assert.rejects(
            () => pedidosService.validarPagoPlanta(55, 3, {}),
            (err) => err?.statusCode === 409 && /cancelado/i.test(err.message)
        );
    });

    it('validarPagoPlanta acredita al turno global abierto aunque lo haya abierto otro usuario y rechaza OP duplicada', async (t) => {
        const pedidoMock = {
            id_pedido: 56,
            codigo_pedido: '#SL-1056',
            estado_pedido: 'Pendiente',
            observaciones: '',
            pago: [{ id_pago: 13, metodo_pago: 'Yape', estado_pago: 'Pendiente', codigo_operacion: 'OP-DUP-1', monto_pagado: 40 }],
        };
        let queryWhere = null;
        stubProp(t, prisma, 'pedido', {
            findFirst: async () => pedidoMock,
        });
        stubProp(t, prisma, 'caja_turno', {
            findFirst: async ({ where }) => {
                queryWhere = where;
                return { id_caja_turno: 7, turno: 'Mañana', id_usuario_cajero: 99, estado_caja: 'Abierta' };
            },
        });
        stubProp(t, prisma, '$transaction', async (fn) => fn({
            pago: {
                findFirst: async () => ({ id_pago: 1 }),
            },
        }));

        await assert.rejects(
            () => pedidosService.validarPagoPlanta(56, 3, {}),
            (err) => err?.statusCode === 409 && /duplicado/i.test(err.message)
        );
        assert.deepEqual(queryWhere, { estado_caja: 'Abierta' });
    });

    it('validarImagenComprobante acepta WebP/JPEG/PNG válidos y rechaza firmas falsas o > 750 KB', () => {
        const webpFake = Buffer.concat([Buffer.from('RIFF\x20\x00\x00\x00WEBP'), Buffer.alloc(16)]);
        assert.equal(validarImagenComprobante(webpFake, 'image/webp').ext, 'webp');

        const jpegFake = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(20)]);
        assert.equal(validarImagenComprobante(jpegFake, 'image/jpeg').ext, 'jpg');

        const pngFake = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(20)]);
        assert.equal(validarImagenComprobante(pngFake, 'image/png').ext, 'png');

        assert.throws(
            () => validarImagenComprobante(Buffer.from('NO_SOY_UNA_IMAGEN_REAL'), 'image/webp'),
            (err) => err?.statusCode === 400
        );

        const gigante = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(751 * 1024)]);
        assert.throws(
            () => validarImagenComprobante(gigante, 'image/jpeg'),
            (err) => err?.statusCode === 413
        );
    });

    it('obtenerResumenPanelCliente consolida pedidos activos, historial y saldo sin reconsultar cliente si viene en req.user', async (t) => {
        let clienteQueries = 0;
        stubProp(t, prisma, 'cliente', {
            findUnique: async () => {
                clienteQueries++;
                return null;
            },
        });

        let calls = 0;
        stubProp(t, prisma, 'pedido', {
            findMany: async () => {
                calls++;
                if (calls === 1) {
                    return [
                        {
                            id_pedido: 101,
                            codigo_pedido: '#SL-1099',
                            fecha_emision: new Date('2026-11-26T15:00:00Z'),
                            fecha_programada: new Date('2026-11-27T15:00:00Z'),
                            turno_entrega: 'Vie, 27 nov, 8:00 a 18:00',
                            monto_total: 40,
                            estado_pedido: 'Pendiente',
                            observaciones: '',
                            direccion_entrega: { direccion_texto: 'Av. Pardo 100', referencia: '', distrito: 'Chimbote' },
                            pago: [{ metodo_pago: 'Efectivo', estado_pago: 'Pendiente' }],
                            intercambio_envases: null,
                            detalle_pedido: [],
                        },
                        {
                            id_pedido: 100,
                            codigo_pedido: '#SL-1098',
                            fecha_emision: new Date('2026-11-26T10:00:00Z'),
                            fecha_programada: new Date('2026-11-27T10:00:00Z'),
                            turno_entrega: 'Mañana, 8:00 a 13:00',
                            monto_total: 40,
                            estado_pedido: 'En Ruta',
                            observaciones: '',
                            direccion_entrega: { direccion_texto: 'Av. Pardo 100', referencia: '', distrito: 'Chimbote' },
                            pago: [{ metodo_pago: 'Yape', estado_pago: 'Validado' }],
                            intercambio_envases: null,
                            detalle_pedido: [],
                        },
                    ];
                }
                return [
                    {
                        id_pedido: 90,
                        codigo_pedido: '#SL-1050',
                        fecha_emision: new Date('2026-11-20T10:00:00Z'),
                        fecha_programada: new Date('2026-11-21T10:00:00Z'),
                        turno_entrega: 'Mañana',
                        monto_total: 40,
                        estado_pedido: 'Entregado',
                        observaciones: '',
                        direccion_entrega: { direccion_texto: 'Av. Pardo 100', referencia: '', distrito: 'Chimbote' },
                        pago: [{ metodo_pago: 'Efectivo', estado_pago: 'Validado' }],
                        intercambio_envases: null,
                        detalle_pedido: [],
                    },
                ];
            },
        });

        const resumen = await pedidosService.obtenerResumenPanelCliente(7, {
            limit: 10,
            usuarioCliente: {
                telefono: '942111222',
                cliente: {
                    id_cliente: 7,
                    razon_social: 'Bodega Sol',
                    contacto_encargado: 'Ana',
                    numero_documento: '20123456789',
                    saldo_recargas_bonificacion: 2,
                },
            },
        });

        assert.equal(clienteQueries, 0);
        assert.equal(resumen.pedidoActivo?.codigo, '#SL-1098');
        assert.equal(resumen.otrosPedidosEnCursoCount, 1);
        assert.equal(resumen.historial.length, 2);
        assert.equal(resumen.historial[0]?.codigo, '#SL-1099');
        assert.equal(resumen.historial[1]?.codigo, '#SL-1050');
        assert.equal(resumen.saldoRecargasBonificacion, 2);
        assert.ok(resumen.tarifas?.tramosRecarga?.length > 0);
    });

    it('guardarDireccionSchema acepta idDireccion null o vacío de clientes nuevos y rechaza IDs negativos', () => {
        const parsedNull = guardarDireccionSchema.parse({
            idDireccion: null,
            direccionTexto: 'Av. Pardo 777, Chimbote',
            referencia: ''
        });
        assert.equal(parsedNull.idDireccion, undefined);

        const parsedEmpty = guardarDireccionSchema.parse({
            idDireccion: '',
            direccionTexto: 'Av. Pardo 777, Chimbote'
        });
        assert.equal(parsedEmpty.idDireccion, undefined);

        assert.throws(() => guardarDireccionSchema.parse({
            idDireccion: -5,
            direccionTexto: 'Av. Pardo 777, Chimbote'
        }));
    });

    it('formatearPedidoParaCliente mapea estado_pedido Cancelado a estado normalizado "cancelado"', () => {
        const formatted = pedidosService.formatearPedidoParaCliente({
            id_pedido: 55,
            codigo_pedido: '#SL-5555',
            fecha_emision: new Date('2026-11-29T10:00:00Z'),
            fecha_programada: new Date('2026-11-29T10:00:00Z'),
            turno_entrega: 'Mañana',
            monto_total: 40,
            estado_pedido: 'Cancelado',
            observaciones: 'Cancelado por prueba',
            direccion_entrega: { direccion_texto: 'Av. Pardo 123', referencia: '', distrito: 'Chimbote' },
            pago: [{ metodo_pago: 'Efectivo', estado_pago: 'Pendiente' }],
            intercambio_envases: null,
            detalle_pedido: [{ cantidad: 10, producto: { codigo_producto: 'BID-20L-PUR', es_retornable: true } }],
        });

        assert.equal(formatted.estado, 'cancelado');
        assert.equal(formatted.estado_pedido_db, 'Cancelado');
    });

    it('obtenerHistorialCliente sanitiza limit/offset negativos, incluye cliente y resuelve voucherUrl', async (t) => {
        let capturedArgs = null;
        stubProp(t, prisma, 'pedido', {
            findMany: async (args) => {
                capturedArgs = args;
                return [
                    {
                        id_pedido: 82,
                        codigo_pedido: '#SL-9660',
                        fecha_emision: new Date('2026-11-29T12:00:00Z'),
                        fecha_programada: new Date('2026-11-29T12:00:00Z'),
                        turno_entrega: 'Mañana',
                        monto_total: 54.5,
                        estado_pedido: 'Cancelado',
                        observaciones: '',
                        cliente: {
                            razon_social: 'Bodega Historial SAC',
                            contacto_encargado: 'Luis',
                            numero_documento: '20111222333',
                            usuario: { telefono: '944555666' },
                        },
                        direccion_entrega: { direccion_texto: 'Jr. Bolognesi 200', referencia: '', distrito: 'Chimbote' },
                        pago: [{ id_pago: 9, metodo_pago: 'Yape', estado_pago: 'Pendiente', voucher_url: 'https://cdn.example/signed.png', codigo_operacion: 'OP1234' }],
                        intercambio_envases: null,
                        detalle_pedido: [{ cantidad: 10, producto: { codigo_producto: 'BID-20L-PUR', es_retornable: true } }],
                    },
                ];
            },
            count: async () => 1,
        });

        const res = await pedidosService.obtenerHistorialCliente(12, { limit: -5, offset: -3 });
        assert.equal(capturedArgs.take, 10);
        assert.equal(capturedArgs.skip, 0);
        assert.equal(res.total, 1);
        assert.equal(res.pedidos[0].estado, 'cancelado');
        assert.equal(res.pedidos[0].negocio, 'Bodega Historial SAC');
        assert.equal(res.pedidos[0].telefono, '944555666');
        assert.equal(res.pedidos[0].voucherUrl, 'https://cdn.example/signed.png');
    });

    it('obtenerTodosPedidosCliente prioriza el comprobante digital vigente ante múltiples pagos', async (t) => {
        stubProp(t, prisma, 'pedido', {
            findMany: async () => [
                {
                    id_pedido: 91,
                    codigo_pedido: '#SL-9091',
                    fecha_emision: new Date('2026-11-29T12:00:00Z'),
                    fecha_programada: new Date('2026-11-29T12:00:00Z'),
                    turno_entrega: 'Mañana',
                    monto_total: 40,
                    estado_pedido: 'Pendiente',
                    observaciones: '',
                    cliente: { razon_social: 'Bodega Dos', contacto_encargado: 'Ana', numero_documento: '20444555666', usuario: { telefono: '942000111' } },
                    direccion_entrega: { direccion_texto: 'Av. Pardo 300', referencia: '', distrito: 'Chimbote' },
                    pago: [
                        { id_pago: 1, metodo_pago: 'Efectivo', estado_pago: 'Rechazado', codigo_operacion: '' },
                        { id_pago: 2, metodo_pago: 'Yape', estado_pago: 'Pendiente', codigo_operacion: 'OP8899', voucher_url: null },
                    ],
                    intercambio_envases: null,
                    detalle_pedido: [],
                },
            ],
        });

        const lista = await pedidosService.obtenerTodosPedidosCliente(12);
        assert.equal(lista.length, 1);
        assert.equal(lista[0].metodoPago, 'Yape');
        assert.equal(lista[0].codigoOperacion, 'OP8899');
    });

    it('obtenerPedidoPorIdentificador rechaza overflow/Infinity con 404, acepta SL-XXXX sin # y aplica anti-IDOR', async (t) => {
        let capturedWhere = null;
        stubProp(t, prisma, 'pedido', {
            findFirst: async (args) => {
                capturedWhere = args.where;
                if (args.where?.codigo_pedido?.in?.includes('#SL-9660')) {
                    return {
                        id_pedido: 70,
                        id_cliente: 5,
                        codigo_pedido: '#SL-9660',
                        fecha_emision: new Date('2026-11-29T12:00:00Z'),
                        fecha_programada: new Date('2026-11-29T12:00:00Z'),
                        turno_entrega: 'Mañana',
                        monto_total: 40,
                        estado_pedido: 'Pendiente',
                        observaciones: '',
                        cliente: { razon_social: 'Mi Bodega', contacto_encargado: 'Eva', numero_documento: '20123456780', usuario: { telefono: '955666777' } },
                        direccion_entrega: { direccion_texto: 'Av. Pardo 50', referencia: '', distrito: 'Chimbote' },
                        pago: [{ id_pago: 1, metodo_pago: 'Efectivo', estado_pago: 'Pendiente' }],
                        intercambio_envases: null,
                        detalle_pedido: [],
                    };
                }
                return null;
            },
        });

        await assert.rejects(
            () => pedidosService.obtenerPedidoPorIdentificador('99999999999999', 1, 'CLIENTE_B2B'),
            (err) => err?.statusCode === 404
        );
        await assert.rejects(
            () => pedidosService.obtenerPedidoPorIdentificador('Infinity', 1, 'CLIENTE_B2B'),
            (err) => err?.statusCode === 404
        );
        await assert.rejects(
            () => pedidosService.obtenerPedidoPorIdentificador('   ', 1, 'CLIENTE_B2B'),
            (err) => err?.statusCode === 400
        );

        const propio = await pedidosService.obtenerPedidoPorIdentificador('SL-9660', 5, 'CLIENTE_B2B');
        assert.deepEqual(capturedWhere, { codigo_pedido: { in: ['SL-9660', '#SL-9660'] } });
        assert.equal(propio.telefono, '955666777');

        await assert.rejects(
            () => pedidosService.obtenerPedidoPorIdentificador('SL-9660', 99, 'CLIENTE_B2B'),
            (err) => err?.statusCode === 403
        );
    });
});
