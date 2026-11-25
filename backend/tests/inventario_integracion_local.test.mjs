import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

/**
 * Pruebas de integración REALES para Control de Bidones en PostgreSQL local (starlife_test).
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

const [{ prisma }, invService] = await Promise.all([
  import('../src/config/prisma.js'),
  import('../src/modules/inventario/inventario.service.js'),
]);

const token = randomUUID().replaceAll('-', '').slice(0, 10);

test('integración REAL Control de Bidones: llenado, cuadre, ajuste de parque y concurrencia', { timeout: 60_000 }, async () => {
  const identidad = await prisma.$queryRaw`
    SELECT current_database() AS db, current_user AS usr, inet_server_port() AS server_port
  `;
  assert.equal(identidad[0]?.db, 'starlife_test');
  assert.equal(identidad[0]?.usr, 'starlife_test');
  assert.equal(Number(identidad[0]?.server_port), 5432);

  const ids = { rol: null, usuario: null, inventario: null, cuadres: [] };

  try {
    const rol = await prisma.rol.create({
      data: { nombre_rol: `ADM_${token}`, descripcion: 'Admin Test', nivel_acceso: 5 },
    });
    ids.rol = rol.id_rol;

    const usuario = await prisma.usuario.create({
      data: {
        id_rol: ids.rol,
        nombre_completo: 'Admin Bidones Test',
        email: `bidones-${token}@example.invalid`,
        password_hash: 'NO_LOGIN',
      },
    });
    ids.usuario = usuario.id_usuario;

    const inv = await prisma.inventario_bidon.create({
      data: {
        stock_llenos_planta: 10,
        stock_vacios_planta: 20,
        stock_clientes_custodia: 30,
        stock_mermas_bajas: 0,
        total_parque_empresa: 60,
      },
    });
    ids.inventario = inv.id_inventario;

    // 1. Llenado atómico: 5 vacíos -> llenos
    const resLlenado = await invService.llenarBidones(5);
    assert.equal(resLlenado.cantidad, 5);
    const postLlenado = await prisma.inventario_bidon.findUnique({ where: { id_inventario: ids.inventario } });
    assert.equal(postLlenado.stock_vacios_planta, 15);
    assert.equal(postLlenado.stock_llenos_planta, 15);

    // Rechazar llenado mayor al stock de vacíos
    await assert.rejects(
      invService.llenarBidones(999),
      err => err?.statusCode === 409
    );

    // 2. Ajuste de parque: Alta de 10 y Baja de 3
    const alta = await invService.ajustarParque(ids.usuario, {
      tipo: 'Alta',
      cantidad: 10,
      motivo: 'Compra documentada lote prueba',
    });
    assert.equal(alta.totalActual, 70);
    assert.equal(alta.vaciosActual, 25);

    const baja = await invService.ajustarParque(ids.usuario, {
      tipo: 'Baja',
      cantidad: 3,
      motivo: 'Retiro por fisura comprobada',
    });
    assert.equal(baja.totalActual, 67);
    assert.equal(baja.vaciosActual, 22);

    // Rechazar baja mayor a vacíos disponibles (prevención de existencias negativas)
    await assert.rejects(
      invService.ajustarParque(ids.usuario, {
        tipo: 'Baja',
        cantidad: 50,
        motivo: 'Intento de baja excesiva',
      }),
      err => err?.statusCode === 409
    );

    // Rechazar motivo corto (< 10 caracteres)
    await assert.rejects(
      invService.ajustarParque(ids.usuario, {
        tipo: 'Alta',
        cantidad: 1,
        motivo: 'Corto',
      }),
      err => err?.statusCode === 400
    );

    // 3. Concurrencia: dos ajustes simultáneos de Baja de 15 sobre 22 vacíos -> solo 1 debe pasar
    const conc = await Promise.allSettled([
      invService.ajustarParque(ids.usuario, { tipo: 'Baja', cantidad: 15, motivo: 'Baja concurrente A' }),
      invService.ajustarParque(ids.usuario, { tipo: 'Baja', cantidad: 15, motivo: 'Baja concurrente B' }),
    ]);
    assert.equal(conc.filter(r => r.status === 'fulfilled').length, 1);
    assert.equal(conc.filter(r => r.status === 'rejected').length, 1);

    // 4. Cuadre diario: Conforme (15 llenos + 7 vacíos + 30 custodia + 0 merma = 52 total actual)
    const cuadreOk = await invService.registrarCuadre(ids.usuario, {
      llenos: 15,
      vacios: 7,
      enCustodia: 30,
      mermas: 0,
      turno: 'Manana',
      motivo: '',
      observacion: '',
    });
    ids.cuadres.push(cuadreOk.id);
    assert.equal(cuadreOk.resultado, 'Cuadrado Exacto');
    assert.equal(cuadreOk.diferencia, 0);

    // Duplicado en el mismo turno y día debe rechazarse
    await assert.rejects(
      invService.registrarCuadre(ids.usuario, {
        llenos: 15,
        vacios: 7,
        enCustodia: 30,
        mermas: 0,
        turno: 'Manana',
      }),
      err => err?.statusCode === 409
    );

    // 5. Consulta consolidada incluye historial de ajustes
    const estado = await invService.consultarInventario();
    assert.ok(Array.isArray(estado.ajustesParque));
    assert.ok(estado.ajustesParque.length >= 3);
  } finally {
    if (ids.cuadres.length > 0) {
      await prisma.cuadre_diario_inventario.deleteMany({ where: { id_cuadre_inv: { in: ids.cuadres } } });
    }
    if (ids.inventario !== null) {
      await prisma.ajuste_parque_bidon.deleteMany({ where: { id_inventario: ids.inventario } });
      await prisma.movimiento_inventario.deleteMany({ where: { id_inventario: ids.inventario } });
      await prisma.inventario_bidon.deleteMany({ where: { id_inventario: ids.inventario } });
    }
    if (ids.usuario !== null) await prisma.usuario.deleteMany({ where: { id_usuario: ids.usuario } });
    if (ids.rol !== null) await prisma.rol.deleteMany({ where: { id_rol: ids.rol } });
    await prisma.$disconnect();
  }
});
