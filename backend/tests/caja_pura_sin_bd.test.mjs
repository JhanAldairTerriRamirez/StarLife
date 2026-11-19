import test from 'node:test';
import assert from 'node:assert/strict';
import {dineroEnCentimos,validarApertura,validarGasto,descomponerDescripcion} from '../src/modules/caja/caja.validation.js';
test('monto exacto en centimos',()=>assert.equal(dineroEnCentimos('150.25'),15025));
test('rechaza montos negativos o con >2 decimales',()=>{for(const v of ['-5','1.999','abc'])assert.throws(()=>dineroEnCentimos(v));});
test('apertura exige turno correcto',()=>{assert.equal(validarApertura({turno:'Mañana',montoApertura:0}).monto,0); assert.throws(()=>validarApertura({turno:'Noche',montoApertura:20}));});
test('gasto requiere cantidad positiva y categoria valida',()=>{assert.throws(()=>validarGasto({categoriaId:'otro',descripcion:'Algo',monto:0}));assert.throws(()=>validarGasto({categoriaId:'invalida',descripcion:'Algo',monto:1}));});
test('referencia se conserva de manera reversible en columna descripcion existente',()=>{const g=validarGasto({categoriaId:'gasolina',descripcion:'Compra combustible',comprobante:'B001-12',monto:'15.50'});assert.deepEqual(descomponerDescripcion(g.descripcionBD),{descripcion:'Compra combustible',comprobante:'B001-12'});});
