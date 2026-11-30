import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

/**
 * Pruebas de integración REALES para Caja y Pagos Digitales en PostgreSQL local (starlife_test).
 * Nunca utiliza .env ni Supabase.
 */
const urlText = process.env.DATABASE_URL;
if (!urlText) throw new Error('Falta DATABASE_URL explícita del contenedor local.');
const parsed = new URL(urlText);
if (!['postgresql:', 'postgres:'].includes(parsed.protocol)
    || !['127.0.0.1', 'localhost'].includes(parsed.hostname)
    || parsed.port !== '5433'
    || parsed.pathname !== '/starlife_test'
    || decodeURIComponent(parsed.username) !== 'starlife_test') {
  throw new Error('BLOQUEO: solo se permite starlife_test en 127.0.0.1:5433 con el usuario starlife_test.');
}

const [{ prisma }, cajaService, { pedidosService }] = await Promise.all([
  import('../src/config/prisma.js'),
  import('../src/modules/caja/caja.service.js'),
  import('../src/modules/pedidos/pedidos.service.js'),
]);

const token = randomUUID().replaceAll('-', '').slice(0, 10);

async function verificarBaseLocal() {
  const identidad = await prisma.$queryRaw`
    SELECT current_database() AS db, current_user AS usr, inet_server_port() AS server_port
  `;
  assert.equal(identidad[0]?.db, 'starlife_test');
  assert.equal(identidad[0]?.usr, 'starlife_test');
  assert.equal(Number(identidad[0]?.server_port), 5432);
}

test('integración REAL Caja y Yape: flujo completo, descuadres, concurrencia y rollback', { timeout: 60_000 }, async () => {
  await verificarBaseLocal();

  const ids = {
    rolCajero: null,
    rolCliente: null,
    cajero: null,
    clienteUser: null,
    cliente: null,
    direccion: null,
    vehiculo: null,
    turno: null,
    pedidos: [],
    rutas: [],
  };

  try {
    const [rolCajero, rolCliente] = await Promise.all([
      prisma.rol.create({ data: { nombre_rol: `CAJ_${token}`, descripcion: 'Test Cajero', nivel_acceso: 2 } }),
      prisma.rol.create({ data: { nombre_rol: `CLI_${token}`, descripcion: 'Test Cliente', nivel_acceso: 1 } }),
    ]);
    ids.rolCajero = rolCajero.id_rol;
    ids.rolCliente = rolCliente.id_rol;

    const [cajero, clienteUser] = await Promise.all([
      prisma.usuario.create({
        data: {
          id_rol: ids.rolCajero,
          nombre_completo: 'Cajero Integracion',
          email: `cajero-${token}@example.invalid`,
          password_hash: 'NO_LOGIN',
        },
      }),
      prisma.usuario.create({
        data: {
          id_rol: ids.rolCliente,
          nombre_completo: 'Cliente Integracion',
          email: `cliente-${token}@example.invalid`,
          password_hash: 'NO_LOGIN',
        },
      }),
    ]);
    ids.cajero = cajero.id_usuario;
    ids.clienteUser = clienteUser.id_usuario;

    const cliente = await prisma.cliente.create({
      data: {
        id_usuario: ids.clienteUser,
        tipo_documento: 'RUC',
        numero_documento: `20${token.slice(0, 9).padEnd(9, '0')}`.slice(0, 11),
        razon_social: 'Bodega Prueba SAC',
        contacto_encargado: 'Contacto Test',
      },
    });
    ids.cliente = cliente.id_cliente;

    const direccion = await prisma.direccion_entrega.create({
      data: {
        id_cliente: ids.cliente,
        direccion_texto: 'Av. Pardo 123',
        distrito: 'Chimbote',
        es_principal: true,
      },
    });
    ids.direccion = direccion.id_direccion;

    const vehiculo = await prisma.vehiculo.create({
      data: { placa_rodaje: `V${token.slice(0, 6)}`, marca_modelo: 'Foton Test', capacidad_bidones: 50 },
    });
    ids.vehiculo = vehiculo.id_vehiculo;

    // 1. Apertura de turno + prevención de duplicado
    const turnoAbierto = await cajaService.abrirTurno(ids.cajero, { turno: 'Mañana', montoApertura: '100.00' });
    ids.turno = turnoAbierto.id;
    assert.equal(turnoAbierto.estado, 'ABIERTO');
    assert.equal(turnoAbierto.montoApertura, 100);

    await assert.rejects(
      cajaService.abrirTurno(ids.cajero, { turno: 'Mañana', montoApertura: '50.00' }),
      err => err?.statusCode === 409
    );

    // 2. Pagos digitales Yape: validar + prevenir duplicado + rechazar sin cancelar pedido
    const pedidoYape = await prisma.pedido.create({
      data: {
        codigo_pedido: `SL-Y1-${token}`,
        id_cliente: ids.cliente,
        id_direccion: ids.direccion,
        monto_total: '40.00',
        estado_pedido: 'Pendiente',
        fecha_programada: new Date(),
        turno_entrega: 'Mañana',
      },
    });
    ids.pedidos.push(pedidoYape.id_pedido);

    await prisma.pago.create({
      data: {
        id_pedido: pedidoYape.id_pedido,
        monto_pagado: '40.00',
        metodo_pago: 'Yape',
        codigo_operacion: `OP-${token}`,
        estado_pago: 'Pendiente',
      },
    });

    const resVal = await pedidosService.validarPagoPlanta(pedidoYape.id_pedido, ids.cajero, {});
    assert.equal(resVal.success, true);
    const pedidoYapeDB = await prisma.pedido.findUnique({ where: { id_pedido: pedidoYape.id_pedido } });
    assert.equal(pedidoYapeDB.estado_pedido, 'Aprobado');

    await assert.rejects(
      pedidosService.validarPagoPlanta(pedidoYape.id_pedido, ids.cajero, {}),
      err => err?.statusCode === 409
    );

    const pedidoRechazo = await prisma.pedido.create({
      data: {
        codigo_pedido: `SL-Y2-${token}`,
        id_cliente: ids.cliente,
        id_direccion: ids.direccion,
        monto_total: '32.00',
        estado_pedido: 'Pendiente',
        fecha_programada: new Date(),
        turno_entrega: 'Mañana',
      },
    });
    ids.pedidos.push(pedidoRechazo.id_pedido);

    await prisma.pago.create({
      data: {
        id_pedido: pedidoRechazo.id_pedido,
        monto_pagado: '32.00',
        metodo_pago: 'Plin',
        codigo_operacion: `OPR-${token}`,
        estado_pago: 'Pendiente',
      },
    });

    const resRech = await pedidosService.rechazarPagoPlanta(pedidoRechazo.id_pedido, ids.cajero, {
      motivo: 'Monto ilegible en captura',
    });
    assert.equal(resRech.success, true);
    const pedidoRechazoDB = await prisma.pedido.findUnique({ where: { id_pedido: pedidoRechazo.id_pedido } });
    assert.equal(pedidoRechazoDB.estado_pedido, 'Pendiente');

    // 3. Liquidación de ruta con cobros reales + diferencia de envases (Conforme monetario)
    const pedidoEfectivo = await prisma.pedido.create({
      data: {
        codigo_pedido: `SL-E1-${token}`,
        id_cliente: ids.cliente,
        id_direccion: ids.direccion,
        monto_total: '80.00',
        estado_pedido: 'En Ruta',
        fecha_programada: new Date(),
        turno_entrega: 'Mañana',
      },
    });
    ids.pedidos.push(pedidoEfectivo.id_pedido);

    const pagoEfectivo = await prisma.pago.create({
      data: {
        id_pedido: pedidoEfectivo.id_pedido,
        monto_pagado: '80.00',
        metodo_pago: 'Efectivo',
        estado_pago: 'Pendiente',
      },
    });

    const ruta1 = await prisma.hoja_ruta.create({
      data: {
        codigo_ruta: `R1-${token}`,
        id_vehiculo: ids.vehiculo,
        id_usuario_chofer: ids.cajero,
        fecha_despacho: new Date(),
        turno_despacho: 'Mañana',
        bidones_cargados_salida: 10,
        bidones_retornados_vacios: 8, // 2 quedaron en custodia del cliente
        estado_ruta: 'Completada',
      },
    });
    ids.rutas.push(ruta1.id_hoja_ruta);

    await prisma.parada_ruta.create({
      data: {
        id_hoja_ruta: ruta1.id_hoja_ruta,
        id_pedido: pedidoEfectivo.id_pedido,
        numero_orden_visita: 1,
        estado_visita: 'Visitado y Entregado',
        cobranza_realizada: '80.00',
      },
    });

    // Rollback check: descuadre sin observación debe fallar y dejar ruta Completada
    await assert.rejects(
      cajaService.liquidarRuta(ids.cajero, ruta1.id_hoja_ruta, { efectivoRendido: '70.00', observaciones: '' }),
      err => err?.statusCode === 400
    );
    const rutaPostError = await prisma.hoja_ruta.findUnique({ where: { id_hoja_ruta: ruta1.id_hoja_ruta } });
    assert.equal(rutaPostError.estado_ruta, 'Completada');

    // Concurrencia sobre ruta1: 2 liquidaciones simultáneas -> solo 1 debe ganar
    const resultadosConcurrentes = await Promise.allSettled([
      cajaService.liquidarRuta(ids.cajero, ruta1.id_hoja_ruta, { efectivoRendido: '80.00' }),
      cajaService.liquidarRuta(ids.cajero, ruta1.id_hoja_ruta, { efectivoRendido: '80.00' }),
    ]);
    const exitos = resultadosConcurrentes.filter(r => r.status === 'fulfilled');
    const fallos = resultadosConcurrentes.filter(r => r.status === 'rejected');
    assert.equal(exitos.length, 1);
    assert.equal(fallos.length, 1);
    assert.equal(fallos[0].reason?.statusCode, 409);

    const liq1 = exitos[0].value;
    assert.equal(liq1.estadoLiquidacion, 'Conforme');
    assert.equal(liq1.balanceEnvases.diferencia, -2);
    assert.equal(liq1.pagosValidadosCount, 1);

    const pagoEfectivoFinal = await prisma.pago.findUnique({ where: { id_pago: pagoEfectivo.id_pago } });
    assert.equal(pagoEfectivoFinal.estado_pago, 'Validado');
    assert.equal(pagoEfectivoFinal.id_caja_turno, ids.turno);

    // 4. Ruta no completada debe rechazarse
    const rutaEnDespacho = await prisma.hoja_ruta.create({
      data: {
        codigo_ruta: `R2-${token}`,
        id_vehiculo: ids.vehiculo,
        id_usuario_chofer: ids.cajero,
        fecha_despacho: new Date(),
        turno_despacho: 'Mañana',
        bidones_cargados_salida: 5,
        bidones_retornados_vacios: 0,
        estado_ruta: 'En Despacho',
      },
    });
    ids.rutas.push(rutaEnDespacho.id_hoja_ruta);

    await assert.rejects(
      cajaService.liquidarRuta(ids.cajero, rutaEnDespacho.id_hoja_ruta, { efectivoRendido: '0.00' }),
      err => err?.statusCode === 409
    );

    // 5. Gasto operativo válido y rechazo por fondos insuficientes
    // Disponible = 100 (apertura) + 80 (liquidación) = 180
    const gastoOk = await cajaService.registrarGasto(ids.cajero, {
      categoriaId: 'gasolina',
      descripcion: 'Combustible unidad reparto',
      comprobante: 'B001-99',
      monto: '30.00',
    });
    assert.equal(gastoOk.monto, 30);

    await assert.rejects(
      cajaService.registrarGasto(ids.cajero, {
        categoriaId: 'otro',
        descripcion: 'Gasto excesivo',
        monto: '200.00',
      }),
      err => err?.statusCode === 409
    );

    // 6. Historial / movimientos sin duplicar ni mezclar efectivo en digital
    const { movimientos } = await cajaService.obtenerMovimientos(ids.cajero);
    assert.equal(movimientos.filter(m => m.tipo === 'digital').length, 1);
    assert.equal(movimientos.filter(m => m.tipo === 'efectivo').length, 1);
    assert.equal(movimientos.filter(m => m.tipo === 'egreso').length, 1);

    // 7. Cierre de turno: rechaza descuadre sin observación y permite cierre exacto (100 + 80 - 30 = 150)
    await assert.rejects(
      cajaService.cerrarTurno(ids.cajero, { montoContado: '140.00' }),
      err => err?.statusCode === 400
    );
    const cierre = await cajaService.cerrarTurno(ids.cajero, { montoContado: '150.00' });
    assert.equal(cierre.estado, 'CERRADO');
    assert.equal(cierre.estadoCajaDb, 'Cuadrada');
    assert.equal(cierre.efectivoTeorico, 150);
    assert.equal(cierre.diferencia, 0);
  } finally {
    // Limpieza estricta en orden inverso de FK
    if (ids.rutas.length > 0) {
      await prisma.liquidacion_ruta.deleteMany({ where: { id_hoja_ruta: { in: ids.rutas } } });
      await prisma.parada_ruta.deleteMany({ where: { id_hoja_ruta: { in: ids.rutas } } });
      await prisma.hoja_ruta.deleteMany({ where: { id_hoja_ruta: { in: ids.rutas } } });
    }
    if (ids.pedidos.length > 0) {
      await prisma.pago.deleteMany({ where: { id_pedido: { in: ids.pedidos } } });
      await prisma.pedido.deleteMany({ where: { id_pedido: { in: ids.pedidos } } });
    }
    if (ids.turno !== null) {
      await prisma.gasto_operativo.deleteMany({ where: { id_caja_turno: ids.turno } });
      await prisma.caja_turno.deleteMany({ where: { id_caja_turno: ids.turno } });
    }
    if (ids.vehiculo !== null) await prisma.vehiculo.deleteMany({ where: { id_vehiculo: ids.vehiculo } });
    if (ids.direccion !== null) await prisma.direccion_entrega.deleteMany({ where: { id_direccion: ids.direccion } });
    if (ids.cliente !== null) await prisma.cliente.deleteMany({ where: { id_cliente: ids.cliente } });
    if (ids.cajero !== null) await prisma.usuario.deleteMany({ where: { id_usuario: ids.cajero } });
    if (ids.clienteUser !== null) await prisma.usuario.deleteMany({ where: { id_usuario: ids.clienteUser } });
    if (ids.rolCajero !== null) await prisma.rol.deleteMany({ where: { id_rol: ids.rolCajero } });
    if (ids.rolCliente !== null) await prisma.rol.deleteMany({ where: { id_rol: ids.rolCliente } });
    await prisma.$disconnect();
  }
});
