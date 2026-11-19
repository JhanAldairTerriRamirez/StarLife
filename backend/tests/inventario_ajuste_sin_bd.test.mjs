import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validarAjusteParque } from '../src/modules/inventario/inventario.ajuste.js';
const raiz = new URL('../src/modules/inventario/', import.meta.url);
const leer = (nombre) => readFileSync(new URL(nombre, raiz), 'utf8');
test('valida alta y baja con cantidad entera y motivo documentado', () => {
 assert.deepEqual(validarAjusteParque({tipo:'Alta',cantidad:4,motivo:'Compra documentada'}),{tipo:'Alta',cantidad:4,motivo:'Compra documentada'});
 assert.equal(validarAjusteParque({tipo:'Baja',cantidad:2,motivo:'Retiro por ruptura'}).tipo,'Baja');
});
test('rechaza cantidades, tipo o motivos inválidos', () => {
 for(const entrada of [
  {tipo:'Venta',cantidad:1,motivo:'Retiro documentado'},
  {tipo:'Alta',cantidad:-1,motivo:'Compra documentada'},
  {tipo:'Alta',cantidad:1.5,motivo:'Compra documentada'},
  {tipo:'Baja',cantidad:1,motivo:'muy corto'},
 ]) assert.throws(()=>validarAjusteParque(entrada));
});
test('alta y baja requieren rol elevado y auditoría obligatoria', () => {
 const rutas=leer('inventario.routes.js'); const servicio=leer('inventario.service.js');
 assert.match(rutas,/post\('\/ajustes-parque', requireRole\('ADMINISTRADOR', 'SUPERVISOR_PLANTA'\)/);
 assert.match(servicio,/to_regclass\('public.ajuste_parque_bidon'\)/);
 assert.match(servicio,/INSERT INTO ajuste_parque_bidon/);
 assert.match(servicio,/FOR UPDATE/);
 assert.match(servicio,/tx\.inventario_bidon\.update/);
 assert.match(servicio,/tx\.movimiento_inventario\.create/);
});
test('la modificación de existencias y el registro suceden dentro de una transacción', () => {
 const s=leer('inventario.service.js'); const f=s.slice(s.indexOf('export async function ajustarParque'));
 assert.match(f,/return prisma\.\$transaction\(async tx =>/);
 assert.ok(f.indexOf('INSERT INTO ajuste_parque_bidon') < f.indexOf('tx.inventario_bidon.update'));
});
