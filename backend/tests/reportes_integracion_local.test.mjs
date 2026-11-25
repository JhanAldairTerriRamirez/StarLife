import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

/**
 * Pruebas de integración REALES para Estadísticas y Reportes en PostgreSQL local (starlife_test).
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

const [{ prisma }, { obtenerReporte }] = await Promise.all([
  import('../src/config/prisma.js'),
  import('../src/modules/reportes/reportes.service.js'),
]);

const token = randomUUID().replaceAll('-', '').slice(0, 10);

test('integración REAL Reportes: consulta pagos validados, gastos, turnos y filtros de fecha sin duplicar', { timeout: 45_000 }, async () => {
  const identidad = await prisma.$queryRaw`
    SELECT current_database() AS db, current_user AS usr, inet_server_port() AS server_port
  `;
  assert.equal(identidad[0]?.db, 'starlife_test');
  assert.equal(identidad[0]?.usr, 'starlife_test');
  assert.equal(Number(identidad[0]?.server_port), 5432);

  const ids = { rol: null, usuario: null, cliente: null, direccion: null, pedido: null, turno: null };

  try {
    const rol = await prisma.rol.create({ data: { nombre_rol: `REP_${token}`, nivel_acceso: 2 } });
    ids.rol = rol.id_rol;
    const usuario = await prisma.usuario.create({
      data: { id_rol: ids.rol, nombre_completo: 'Test Reportes', email: `rep-${token}@example.invalid`, password_hash: 'NO_LOGIN' },
    });
    ids.usuario = usuario.id_usuario;
    const cliente = await prisma.cliente.create({
      data: {
        id_usuario: ids.usuario,
        tipo_documento: 'RUC',
        numero_documento: `20${token.slice(0, 9).padEnd(9, '0')}`.slice(0, 11),
        razon_social: 'Cliente Reportes SAC',
        contacto_encargado: 'Rep Test',
      },
    });
    ids.cliente = cliente.id_cliente;
    const direccion = await prisma.direccion_entrega.create({
      data: { id_cliente: ids.cliente, direccion_texto: 'Jr. Test 100', distrito: 'Chimbote', es_principal: true },
    });
    ids.direccion = direccion.id_direccion;

    const turno = await prisma.caja_turno.create({
      data: { id_usuario_cajero: ids.usuario, turno: 'Mañana', monto_apertura: '50.00', estado_caja: 'Abierta' },
    });
    ids.turno = turno.id_caja_turno;

    await prisma.gasto_operativo.create({
      data: { id_caja_turno: ids.turno, categoria_gasto: 'insumos', descripcion_motivo: 'Precintos prueba', monto_gasto: '12.50' },
    });

    const pedido = await prisma.pedido.create({
      data: {
        codigo_pedido: `SL-R-${token}`,
        id_cliente: ids.cliente,
        id_direccion: ids.direccion,
        monto_total: '75.00',
        estado_pedido: 'Aprobado',
        fecha_programada: new Date(),
        turno_entrega: 'Mañana',
      },
    });
    ids.pedido = pedido.id_pedido;

    await prisma.pago.createMany({
      data: [
        { id_pedido: ids.pedido, id_usuario_validador: ids.usuario, id_caja_turno: ids.turno, monto_pagado: '75.00', metodo_pago: 'Yape', codigo_operacion: `OPR-${token}`, estado_pago: 'Validado', fecha_pago: new Date() },
        { id_pedido: ids.pedido, id_usuario_validador: ids.usuario, monto_pagado: '999.00', metodo_pago: 'Yape', codigo_operacion: `OPX-${token}`, estado_pago: 'Rechazado', fecha_pago: new Date() },
      ],
    });

    const repMes = await obtenerReporte('mes');
    assert.equal(repMes.periodo, 'mes');
    assert.ok(repMes.indicadores.ingresosValidados >= 75);
    // El pago rechazado de 999 no debe haberse sumado
    assert.ok(repMes.indicadores.ingresosValidados < 999);
    assert.ok(repMes.indicadores.egresosCaja >= 12.5);
    assert.ok(repMes.indicadores.turnosCaja >= 1);

    const repAno = await obtenerReporte('ano');
    assert.equal(repAno.periodo, 'ano');
    assert.ok(repAno.indicadores.ingresosValidados >= repMes.indicadores.ingresosValidados);
  } finally {
    if (ids.pedido !== null) {
      await prisma.pago.deleteMany({ where: { id_pedido: ids.pedido } });
      await prisma.pedido.deleteMany({ where: { id_pedido: ids.pedido } });
    }
    if (ids.turno !== null) {
      await prisma.gasto_operativo.deleteMany({ where: { id_caja_turno: ids.turno } });
      await prisma.caja_turno.deleteMany({ where: { id_caja_turno: ids.turno } });
    }
    if (ids.direccion !== null) await prisma.direccion_entrega.deleteMany({ where: { id_direccion: ids.direccion } });
    if (ids.cliente !== null) await prisma.cliente.deleteMany({ where: { id_cliente: ids.cliente } });
    if (ids.usuario !== null) await prisma.usuario.deleteMany({ where: { id_usuario: ids.usuario } });
    if (ids.rol !== null) await prisma.rol.deleteMany({ where: { id_rol: ids.rol } });
    await prisma.$disconnect();
  }
});
