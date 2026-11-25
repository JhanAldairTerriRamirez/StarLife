import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validarCuadre, ventanaDiaPeru } from '../src/modules/inventario/inventario.cuadre.js';
const correcto = {llenos:0,vacios:69,enCustodia:0,mermas:0,turno:'Manana',motivo:'',observacion:''};
const archivo = n=>readFileSync(new URL(n,import.meta.url),'utf8');
test('suma total de categorías sin modificar inventario',()=>{
 assert.equal(validarCuadre(correcto).total,69);
 assert.equal(validarCuadre({...correcto,vacios:0}).total,0);
});
test('rechaza cantidades negativas, decimales y ausentes',()=>{
 for(const x of [-1,1.5,NaN,'69',null,undefined]) assert.throws(()=>validarCuadre({...correcto,vacios:x}));
});
test('turnos y motivos de descuadre validados',()=>{
 assert.throws(()=>validarCuadre({...correcto,turno:'Falso'}));
 assert.throws(()=>validarCuadre({...correcto,motivo:'desconocido'}));
});
test('ventana de día peruano incluye límites correctos',()=>{
 const {inicio,fin}=ventanaDiaPeru(new Date('2026-11-18T03:30:00Z'));
 assert.equal(inicio.toISOString(),'2026-11-17T05:00:00.000Z');
 assert.equal(fin.toISOString(),'2026-11-18T05:00:00.000Z');
});
test('cuadre usa transacción, bloqueo y limita duplicados por turno',()=>{
 const codigo=archivo('../src/modules/inventario/inventario.service.js');
 assert.match(codigo,/pg_advisory_xact_lock/);
 assert.match(codigo,/cuadre_diario_inventario\.findFirst/);
 assert.match(codigo,/cuadre_diario_inventario\.create/);
 assert.match(codigo,/resultado_evaluacion:diferencia === 0/);
});
test('solo supervisor o administrador escriben y la consulta sigue habilitada para cajero',()=>{
 const rutas=archivo('../src/modules/inventario/inventario.routes.js');
 assert.match(rutas,/post\('\/cuadres', requireRole\('ADMINISTRADOR', 'SUPERVISOR_PLANTA'\)/);
 assert.match(rutas,/get\('\/estado', requireRole\('ADMINISTRADOR', 'SUPERVISOR_PLANTA', 'CAJERO'\)/);
});
test('la pantalla declara límite de auditoría por categoría y no cambia stock por cuadre',()=>{
 const ui=archivo('../../frontend/src/modules/planta/InventarioPlantaPage.jsx');
 assert.match(ui,/el desglose por categoría/i);
 assert.match(ui,/registrarCuadreApi\(token,datos\)/);
 assert.doesNotMatch(ui,/localStorage\./);
});
