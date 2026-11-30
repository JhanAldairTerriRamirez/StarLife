import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import prisma from '../src/config/prisma.js';

const JWT_SECRET = process.env.JWT_SECRET || 'starlife_super_secret_jwt_key_2026_starlife';

describe('Fase 1: Módulo de Validación de Pagos de Caja StarLife', () => {
    let server;
    let baseUrl;

    let tokenAdmin;
    let tokenCajero;
    let tokenSupervisor;
    let tokenCliente;

    let testClienteId;
    let testDireccionId;
    let testProductoRecargaId;

    before(async () => {
        // 1. Iniciar servidor efímero para pruebas
        await new Promise((resolve) => {
            server = app.listen(0, () => {
                const port = server.address().port;
                baseUrl = `http://127.0.0.1:${port}/api`;
                resolve();
            });
        });

        // 2. Obtener usuarios y generar tokens JWT válidos
        const usuarioAdmin = await prisma.usuario.findFirst({
            where: { rol: { nombre_rol: 'ADMINISTRADOR' } },
            include: { rol: true }
        });
        const usuarioCajero = await prisma.usuario.findFirst({
            where: { rol: { nombre_rol: 'CAJERO' } },
            include: { rol: true }
        });
        const usuarioSupervisor = await prisma.usuario.findFirst({
            where: { rol: { nombre_rol: 'SUPERVISOR_PLANTA' } },
            include: { rol: true }
        });
        const usuarioCliente = await prisma.usuario.findFirst({
            where: {
                rol: { nombre_rol: 'CLIENTE_B2B' },
                cliente: {
                    direccion_entrega: {
                        some: {}
                    }
                }
            },
            include: { rol: true, cliente: { include: { direccion_entrega: true } } }
        });

        assert.ok(usuarioAdmin, 'Debe existir un usuario ADMINISTRADOR en BD');
        assert.ok(usuarioCajero, 'Debe existir un usuario CAJERO en BD');
        assert.ok(usuarioSupervisor, 'Debe existir un usuario SUPERVISOR_PLANTA en BD');
        assert.ok(usuarioCliente, 'Debe existir un usuario CLIENTE_B2B con dirección en BD');

        tokenAdmin = jwt.sign({
            id_usuario: usuarioAdmin.id_usuario,
            id_rol: usuarioAdmin.id_rol,
            nombre_rol: usuarioAdmin.rol.nombre_rol,
            nivel_acceso: usuarioAdmin.rol.nivel_acceso
        }, JWT_SECRET, { expiresIn: '1h' });

        tokenCajero = jwt.sign({
            id_usuario: usuarioCajero.id_usuario,
            id_rol: usuarioCajero.id_rol,
            nombre_rol: usuarioCajero.rol.nombre_rol,
            nivel_acceso: usuarioCajero.rol.nivel_acceso
        }, JWT_SECRET, { expiresIn: '1h' });

        tokenSupervisor = jwt.sign({
            id_usuario: usuarioSupervisor.id_usuario,
            id_rol: usuarioSupervisor.id_rol,
            nombre_rol: usuarioSupervisor.rol.nombre_rol,
            nivel_acceso: usuarioSupervisor.rol.nivel_acceso
        }, JWT_SECRET, { expiresIn: '1h' });

        tokenCliente = jwt.sign({
            id_usuario: usuarioCliente.id_usuario,
            id_rol: usuarioCliente.id_rol,
            nombre_rol: usuarioCliente.rol.nombre_rol,
            nivel_acceso: usuarioCliente.rol.nivel_acceso,
            id_cliente: usuarioCliente.cliente?.id_cliente
        }, JWT_SECRET, { expiresIn: '1h' });

        // Guardar referencias para creación de pedidos de prueba
        testClienteId = usuarioCliente.cliente?.id_cliente;
        testDireccionId = usuarioCliente.cliente.direccion_entrega[0].id_direccion;

        const prod = await prisma.producto.findFirst({
            where: { codigo_producto: 'BID-20L-PUR' }
        });
        testProductoRecargaId = prod?.id_producto;
    });

    after(async () => {
        // Cerrar servidor y desconectar Prisma
        if (server) {
            await new Promise((resolve) => server.close(resolve));
        }
        await prisma.$disconnect();
    });

    // =========================================================================
    // 1. PRUEBAS: GET /api/pedidos/pendientes-validacion
    // =========================================================================
    describe('GET /api/pedidos/pendientes-validacion', () => {
        it('debe rechazar con 401 si no se envía token de autenticación', async () => {
            const res = await fetch(`${baseUrl}/pedidos/pendientes-validacion`);
            assert.equal(res.status, 401);
            const body = await res.json();
            assert.equal(body.success, false);
        });

        it('debe rechazar con 403 a un CLIENTE_B2B por falta de permisos RBAC', async () => {
            const res = await fetch(`${baseUrl}/pedidos/pendientes-validacion`, {
                headers: { Authorization: `Bearer ${tokenCliente}` }
            });
            assert.equal(res.status, 403);
            const body = await res.json();
            assert.equal(body.success, false);
            assert.match(body.message, /Acceso restringido/);
        });

        it('debe permitir el acceso al rol CAJERO y retornar pedidos con pagos digitales pendientes', async () => {
            const res = await fetch(`${baseUrl}/pedidos/pendientes-validacion`, {
                headers: { Authorization: `Bearer ${tokenCajero}` }
            });
            assert.equal(res.status, 200);
            const body = await res.json();
            assert.equal(body.success, true);
            assert.ok(Array.isArray(body.data.pedidos));
            assert.equal(typeof body.data.total, 'number');

            // Verificar que los pedidos listados tienen pagos digitales pendientes
            body.data.pedidos.forEach((p) => {
                assert.ok(['Yape', 'Plin', 'Transferencia BCP', 'Transferencia Interbank', 'yape_transferencia'].includes(p.metodoPago));
                assert.ok(['Pendiente', 'Observado'].includes(p.estadoPago));
                assert.notEqual(p.estado_pedido_db, 'Cancelado');
                assert.notEqual(p.estado_pedido_db, 'Entregado');
            });
        });

        it('debe permitir el acceso al rol ADMINISTRADOR y SUPERVISOR_PLANTA', async () => {
            const resAdmin = await fetch(`${baseUrl}/pedidos/pendientes-validacion`, {
                headers: { Authorization: `Bearer ${tokenAdmin}` }
            });
            assert.equal(resAdmin.status, 200);

            const resSup = await fetch(`${baseUrl}/pedidos/pendientes-validacion`, {
                headers: { Authorization: `Bearer ${tokenSupervisor}` }
            });
            assert.equal(resSup.status, 200);
        });
    });

    // =========================================================================
    // 2. PRUEBAS: GET /api/pedidos/validados
    // =========================================================================
    describe('GET /api/pedidos/validados', () => {
        it('debe rechazar con 401 si no se envía token', async () => {
            const res = await fetch(`${baseUrl}/pedidos/validados`);
            assert.equal(res.status, 401);
        });

        it('debe rechazar con 403 a un CLIENTE_B2B', async () => {
            const res = await fetch(`${baseUrl}/pedidos/validados`, {
                headers: { Authorization: `Bearer ${tokenCliente}` }
            });
            assert.equal(res.status, 403);
        });

        it('debe permitir acceso al rol CAJERO y listar pedidos con estado de pago Validado', async () => {
            const res = await fetch(`${baseUrl}/pedidos/validados`, {
                headers: { Authorization: `Bearer ${tokenCajero}` }
            });
            assert.equal(res.status, 200);
            const body = await res.json();
            assert.equal(body.success, true);
            assert.ok(Array.isArray(body.data.pedidos));

            body.data.pedidos.forEach((p) => {
                assert.equal(p.estadoPago, 'Validado');
            });
        });

        it('debe validar formato de parámetro fecha (YYYY-MM-DD)', async () => {
            const resInvalido = await fetch(`${baseUrl}/pedidos/validados?fecha=fecha-invalida`, {
                headers: { Authorization: `Bearer ${tokenCajero}` }
            });
            assert.equal(resInvalido.status, 400);

            const resValido = await fetch(`${baseUrl}/pedidos/validados?fecha=2026-10-28`, {
                headers: { Authorization: `Bearer ${tokenCajero}` }
            });
            assert.equal(resValido.status, 200);
        });

        it('debe filtrar correctamente por turno de entrega cuando se especifica', async () => {
            const res = await fetch(`${baseUrl}/pedidos/validados?turno=Mañana`, {
                headers: { Authorization: `Bearer ${tokenCajero}` }
            });
            assert.equal(res.status, 200);
            const body = await res.json();
            assert.equal(body.success, true);
        });
    });

    // =========================================================================
    // 3. PRUEBAS: PATCH /api/pedidos/:id/validar-pago
    // =========================================================================
    describe('PATCH /api/pedidos/:id/validar-pago', () => {
        let testPedidoId;
        let testCodigoPedido;
        let testTurnoId;

        before(async () => {
            // Crear pedido de prueba con método Yape en estado Pendiente
            const timestamp = Date.now().toString().slice(-4);
            testCodigoPedido = `#SL-TVAL-${timestamp}`;

            const pedidoTest = await prisma.pedido.create({
                data: {
                    codigo_pedido: testCodigoPedido,
                    cliente: { connect: { id_cliente: testClienteId } },
                    direccion_entrega: { connect: { id_direccion: testDireccionId } },
                    fecha_emision: new Date(),
                    fecha_programada: new Date(),
                    turno_entrega: 'Mañana, 8:00 a 13:00',
                    monto_total: 40.00,
                    estado_pedido: 'Pendiente',
                    detalle_pedido: {
                        create: [
                            {
                                id_producto: testProductoRecargaId,
                                cantidad: 5,
                                precio_unitario: 8.00
                            }
                        ]
                    },
                    pago: {
                        create: {
                            monto_pagado: 40.00,
                            metodo_pago: 'Yape',
                            codigo_operacion: '112233',
                            estado_pago: 'Pendiente'
                        }
                    }
                }
            });
            testPedidoId = pedidoTest.id_pedido;

            // Crear un turno de caja de prueba abierto
            const usuarioCajero = await prisma.usuario.findFirst({
                where: { rol: { nombre_rol: 'CAJERO' } }
            });
            const turnoTest = await prisma.caja_turno.create({
                data: {
                    id_usuario_cajero: usuarioCajero.id_usuario,
                    fecha_apertura: new Date(),
                    turno: 'Mañana',
                    monto_apertura: 100.00,
                    total_efectivo_caja: 0.00,
                    total_digital_validado: 0.00,
                    estado_caja: 'Abierta'
                }
            });
            testTurnoId = turnoTest.id_caja_turno;
        });

        after(async () => {
            // Limpieza estricta del pedido y turno de prueba
            if (testPedidoId) {
                await prisma.pago.deleteMany({ where: { id_pedido: testPedidoId } });
                await prisma.detalle_pedido.deleteMany({ where: { id_pedido: testPedidoId } });
                await prisma.pedido.delete({ where: { id_pedido: testPedidoId } });
            }
            if (testTurnoId) {
                await prisma.caja_turno.delete({ where: { id_caja_turno: testTurnoId } });
            }
        });

        it('debe rechazar con 401 si no hay token', async () => {
            const res = await fetch(`${baseUrl}/pedidos/${testPedidoId}/validar-pago`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ codigoOperacion: '998877' })
            });
            assert.equal(res.status, 401);
        });

        it('debe rechazar con 403 a un CLIENTE_B2B', async () => {
            const res = await fetch(`${baseUrl}/pedidos/${testPedidoId}/validar-pago`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${tokenCliente}`
                },
                body: JSON.stringify({ codigoOperacion: '998877' })
            });
            assert.equal(res.status, 403);
        });

        it('debe rechazar con 404 si el pedido no existe', async () => {
            const res = await fetch(`${baseUrl}/pedidos/99999999/validar-pago`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${tokenCajero}`
                },
                body: JSON.stringify({ codigoOperacion: '998877' })
            });
            assert.equal(res.status, 404);
        });

        it('debe validar el pago correctamente con transacción Prisma (actualiza pago, pedido a Aprobado y turno)', async () => {
            const res = await fetch(`${baseUrl}/pedidos/${testPedidoId}/validar-pago`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${tokenCajero}`
                },
                body: JSON.stringify({
                    codigoOperacion: 'OP-TEST-445566',
                    idCajaTurno: testTurnoId,
                    observaciones: 'Pago verificado en app Yape'
                })
            });

            assert.equal(res.status, 200);
            const body = await res.json();
            assert.equal(body.success, true);
            assert.match(body.message, /validado exitosamente/);

            // Verificar persistencia en base de datos
            const pagoDB = await prisma.pago.findFirst({ where: { id_pedido: testPedidoId } });
            assert.equal(pagoDB.estado_pago, 'Validado');
            assert.equal(pagoDB.codigo_operacion, 'OP-TEST-445566');
            assert.equal(pagoDB.id_caja_turno, testTurnoId);
            assert.ok(pagoDB.id_usuario_validador);

            const pedidoDB = await prisma.pedido.findUnique({ where: { id_pedido: testPedidoId } });
            assert.equal(pedidoDB.estado_pedido, 'Aprobado');
            assert.match(pedidoDB.observaciones, /Pago verificado en app Yape/);

            const turnoDB = await prisma.caja_turno.findUnique({ where: { id_caja_turno: testTurnoId } });
            assert.equal(Number(turnoDB.total_digital_validado), 40.00);
        });

        it('debe prevenir validaciones duplicadas con 409 Conflict', async () => {
            const res = await fetch(`${baseUrl}/pedidos/${testPedidoId}/validar-pago`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${tokenCajero}`
                },
                body: JSON.stringify({ codigoOperacion: 'OP-DUPLICADO' })
            });

            assert.equal(res.status, 409);
            const body = await res.json();
            assert.equal(body.success, false);
            assert.match(body.message, /Validación duplicada/);
        });

        it('debe impedir que el cliente reenvíe comprobante sobre un pedido ya Validado/Aprobado', async () => {
            const res = await fetch(`${baseUrl}/pedidos/${testPedidoId}/comprobante`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${tokenCliente}`
                },
                body: JSON.stringify({ codigoOperacion: '999999' })
            });

            assert.equal(res.status, 409);
        });

        it('debe rechazar con 400 si se intenta validar un pedido con método Efectivo', async () => {
            // Pedido 8 es de Efectivo
            const res = await fetch(`${baseUrl}/pedidos/8/validar-pago`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${tokenCajero}`
                },
                body: JSON.stringify({ codigoOperacion: 'OP-EFECTIVO' })
            });

            assert.equal(res.status, 400);
            const body = await res.json();
            assert.equal(body.success, false);
            assert.match(body.message, /aplica únicamente a pagos por Yape, Plin o Transferencia/);
        });
    });

    // =========================================================================
    // 4. PRUEBAS: PATCH /api/pedidos/:id/rechazar-pago
    // =========================================================================
    describe('PATCH /api/pedidos/:id/rechazar-pago', () => {
        let testPedidoRechazarId;
        let testCodigoPedidoRechazar;

        before(async () => {
            const timestamp = Date.now().toString().slice(-4);
            testCodigoPedidoRechazar = `#SL-TREC-${timestamp}`;

            const pedidoTest = await prisma.pedido.create({
                data: {
                    codigo_pedido: testCodigoPedidoRechazar,
                    cliente: { connect: { id_cliente: testClienteId } },
                    direccion_entrega: { connect: { id_direccion: testDireccionId } },
                    fecha_emision: new Date(),
                    fecha_programada: new Date(),
                    turno_entrega: 'Tarde, 14:00 a 18:00',
                    monto_total: 40.00,
                    estado_pedido: 'Pendiente',
                    detalle_pedido: {
                        create: [
                            {
                                id_producto: testProductoRecargaId,
                                cantidad: 5,
                                precio_unitario: 8.00
                            }
                        ]
                    },
                    pago: {
                        create: {
                            monto_pagado: 40.00,
                            metodo_pago: 'Yape',
                            codigo_operacion: '000111',
                            estado_pago: 'Pendiente'
                        }
                    }
                }
            });
            testPedidoRechazarId = pedidoTest.id_pedido;
        });

        after(async () => {
            if (testPedidoRechazarId) {
                await prisma.pago.deleteMany({ where: { id_pedido: testPedidoRechazarId } });
                await prisma.detalle_pedido.deleteMany({ where: { id_pedido: testPedidoRechazarId } });
                await prisma.pedido.delete({ where: { id_pedido: testPedidoRechazarId } });
            }
        });

        it('debe rechazar con 400 si no se incluye el motivo de rechazo obligatorio', async () => {
            const res = await fetch(`${baseUrl}/pedidos/${testPedidoRechazarId}/rechazar-pago`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${tokenCajero}`
                },
                body: JSON.stringify({})
            });

            assert.equal(res.status, 400);
            const body = await res.json();
            assert.equal(body.success, false);
            assert.match(body.message, /motivo del rechazo es obligatorio/);
        });

        it('debe rechazar con 400 si el motivo tiene menos de 3 caracteres', async () => {
            const res = await fetch(`${baseUrl}/pedidos/${testPedidoRechazarId}/rechazar-pago`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${tokenCajero}`
                },
                body: JSON.stringify({ motivo: 'no' })
            });

            assert.equal(res.status, 400);
        });

        it('debe rechazar el comprobante registrando el motivo sin cancelar el pedido (se mantiene Pendiente)', async () => {
            const motivoRechazo = 'Captura borrosa, número de operación no visible';

            const res = await fetch(`${baseUrl}/pedidos/${testPedidoRechazarId}/rechazar-pago`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${tokenCajero}`
                },
                body: JSON.stringify({ motivo: motivoRechazo })
            });

            assert.equal(res.status, 200);
            const body = await res.json();
            assert.equal(body.success, true);
            assert.match(body.message, /Comprobante rechazado correctamente/);

            // Verificar estado en la base de datos
            const pagoDB = await prisma.pago.findFirst({ where: { id_pedido: testPedidoRechazarId } });
            assert.equal(pagoDB.estado_pago, 'Rechazado');

            const pedidoDB = await prisma.pedido.findUnique({ where: { id_pedido: testPedidoRechazarId } });
            // El pedido NO debe ser cancelado para permitir que el cliente presente un nuevo voucher
            assert.equal(pedidoDB.estado_pedido, 'Pendiente');
            assert.match(pedidoDB.observaciones, /Comprobante rechazado: Captura borrosa/);
        });

        it('debe permitir al cliente registrar un nuevo comprobante tras el rechazo y volver el pago a Pendiente', async () => {
            const resNuevoVoucher = await fetch(`${baseUrl}/pedidos/${testPedidoRechazarId}/comprobante`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${tokenCliente}`
                },
                body: JSON.stringify({
                    codigoOperacion: '987654',
                    voucherUrl: 'https://starlife.pe/vouchers/voucher_nuevo_legible.jpg'
                })
            });

            assert.equal(resNuevoVoucher.status, 200);

            // Verificar que el pago vuelve a 'Pendiente' para que planta lo pueda re-evaluar
            const pagoDB = await prisma.pago.findFirst({ where: { id_pedido: testPedidoRechazarId } });
            assert.equal(pagoDB.estado_pago, 'Pendiente');
            assert.equal(pagoDB.codigo_operacion, '987654');
        });
    });
});
