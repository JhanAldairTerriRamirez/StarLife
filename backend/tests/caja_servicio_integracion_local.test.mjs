import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

/**
 * Ejecutar SOLO en PostgreSQL local starlife_test:
 * DATABASE_URL='postgresql://starlife_test:...@127.0.0.1:5433/starlife_test?schema=public' \
 * node --test backend/tests/caja_servicio_integracion_local.test.mjs
 *
 * Comprueba el servicio real de liquidación. Crea registros locales de prueba,
 * los elimina en finally y no utiliza .env para elegir la base de datos.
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

// Importación dinámica DESPUÉS de validar la URL. El servicio utiliza el mismo
// cliente Prisma singleton; dotenv.config() no reemplaza DATABASE_URL explícita.
const [{ prisma }, { liquidarRuta }] = await Promise.all([
  import('../src/config/prisma.js'),
  import('../src/modules/caja/caja.service.js'),
]);

const token = randomUUID().replaceAll('-', '').slice(0, 12);
const ids = { rol: null, usuario: null, vehiculo: null, ruta: null, turno: null };

async function limpiar() {
  // Relaciones en orden inverso. Solo afecta filas creadas por esta prueba.
  if (ids.ruta !== null) {
    await prisma.liquidacion_ruta.deleteMany({ where: { id_hoja_ruta: ids.ruta } });
    await prisma.hoja_ruta.deleteMany({ where: { id_hoja_ruta: ids.ruta } });
  }
  if (ids.turno !== null) await prisma.caja_turno.deleteMany({ where: { id_caja_turno: ids.turno } });
  if (ids.vehiculo !== null) await prisma.vehiculo.deleteMany({ where: { id_vehiculo: ids.vehiculo } });
  if (ids.usuario !== null) await prisma.usuario.deleteMany({ where: { id_usuario: ids.usuario } });
  if (ids.rol !== null) await prisma.rol.deleteMany({ where: { id_rol: ids.rol } });
}

test('integración REAL: liquidarRuta registra comprobante, saldo y bloquea duplicado', { timeout: 45_000 }, async () => {
  try {
    const identidad = await prisma.$queryRaw`
      SELECT current_database() AS db, current_user AS usr, inet_server_port() AS server_port
    `;
    assert.equal(identidad[0]?.db, 'starlife_test');
    assert.equal(identidad[0]?.usr, 'starlife_test');
    assert.equal(Number(identidad[0]?.server_port), 5432);
    assert.ok(prisma.liquidacion_ruta, 'Prisma Client sin liquidacion_ruta');

    const rol = await prisma.rol.create({
      data: { nombre_rol: `TEST_${token}`, descripcion: 'Exclusivo prueba local', nivel_acceso: 1 },
    });
    ids.rol = rol.id_rol;
    const usuario = await prisma.usuario.create({
      data: {
        id_rol: ids.rol,
        nombre_completo: 'Cajero temporal de prueba',
        email: `prueba-${token}@example.invalid`,
        password_hash: 'NO_UTILIZAR_PARA_INICIAR_SESION',
      },
    });
    ids.usuario = usuario.id_usuario;
    const vehiculo = await prisma.vehiculo.create({
      data: { placa_rodaje: `T${token.slice(0, 6)}`, marca_modelo: 'Unidad de ensayo', capacidad_bidones: 10 },
    });
    ids.vehiculo = vehiculo.id_vehiculo;
    const ruta = await prisma.hoja_ruta.create({
      data: {
        codigo_ruta: `RT-${token}`,
        id_vehiculo: ids.vehiculo,
        id_usuario_chofer: ids.usuario,
        fecha_despacho: new Date(),
        turno_despacho: 'Mañana',
        bidones_cargados_salida: 0,
        bidones_retornados_vacios: 0,
        estado_ruta: 'Completada',
      },
    });
    ids.ruta = ruta.id_hoja_ruta;
    const turno = await prisma.caja_turno.create({
      data: {
        id_usuario_cajero: ids.usuario,
        turno: 'Mañana',
        monto_apertura: '100.00',
        total_efectivo_caja: '0.00',
        estado_caja: 'Abierta',
      },
    });
    ids.turno = turno.id_caja_turno;

    // Ruta sin paradas: monto esperado = rendido = 0.
    // Comprueba transacción de extremo a extremo SIN inventar cobranzas.
    const resultado = await liquidarRuta(ids.usuario, ids.ruta, { efectivoRendido: '0.00' });
    assert.equal(resultado.idHojaRuta, ids.ruta);
    assert.equal(resultado.turnoId, ids.turno);
    assert.equal(resultado.estadoLiquidacion, 'Conforme');
    assert.equal(resultado.efectivoIngresado, 0);
    assert.ok(resultado.idLiquidacion);

    const [rutaFinal, turnoFinal, ledger] = await Promise.all([
      prisma.hoja_ruta.findUnique({ where: { id_hoja_ruta: ids.ruta } }),
      prisma.caja_turno.findUnique({ where: { id_caja_turno: ids.turno } }),
      prisma.liquidacion_ruta.findUnique({ where: { id_hoja_ruta: ids.ruta } }),
    ]);
    assert.equal(rutaFinal.estado_ruta, 'Liquidada');
    assert.equal(Number(rutaFinal.total_efectivo_rendido), 0);
    assert.equal(Number(turnoFinal.total_efectivo_caja), 0);
    assert.equal(ledger.id_caja_turno, ids.turno);
    assert.equal(ledger.id_usuario_cajero, ids.usuario);
    assert.equal(Number(ledger.total_cobranza_esperada), 0);
    assert.equal(Number(ledger.total_efectivo_rendido), 0);

    await assert.rejects(
      liquidarRuta(ids.usuario, ids.ruta, { efectivoRendido: '0.00' }),
      err => err?.statusCode === 409 && /liquidad/i.test(err.message),
    );
    assert.equal(await prisma.liquidacion_ruta.count({ where: { id_hoja_ruta: ids.ruta } }), 1);
    console.log('APROBADO: servicio real, comprobante, turno, estado y rechazo de duplicado.');
  } finally {
    try {
      await limpiar();
      console.log('Limpieza local completada.');
    } finally {
      await prisma.$disconnect();
    }
  }
});
