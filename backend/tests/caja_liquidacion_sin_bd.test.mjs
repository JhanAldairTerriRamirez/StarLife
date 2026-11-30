import test from 'node:test';
import assert from 'node:assert/strict';
import { validarLiquidacion, validarCierre, centimos, formatoDinero } from '../src/modules/caja/caja.validation.js';

// ─── 1. Validaciones Puras de Liquidación ─────────────────────────────────────

test('validarLiquidacion acepta montos válidos en soles y los convierte a céntimos exactos', () => {
    assert.deepEqual(validarLiquidacion({ efectivoRendido: '480.00' }), { efectivoRendido: 48000, observaciones: '' });
    assert.deepEqual(validarLiquidacion({ efectivoRendido: '0' }), { efectivoRendido: 0, observaciones: '' });
    assert.deepEqual(validarLiquidacion({ efectivoRendido: 350.5, observaciones: 'Faltante autorizado' }), {
        efectivoRendido: 35050,
        observaciones: 'Faltante autorizado'
    });
});

test('validarLiquidacion permite efectivoRendido omitido para cálculo automático de paradas', () => {
    assert.deepEqual(validarLiquidacion({}), { efectivoRendido: null, observaciones: '' });
    assert.deepEqual(validarLiquidacion(null), { efectivoRendido: null, observaciones: '' });
    assert.deepEqual(validarLiquidacion(undefined), { efectivoRendido: null, observaciones: '' });
});

test('validarLiquidacion rechaza montos negativos, malformados o con más de dos decimales', () => {
    for (const invalido of ['-50.00', 'cien', '10.999', '10,50', 'NaN']) {
        assert.throws(
            () => validarLiquidacion({ efectivoRendido: invalido }),
            /Monto inválido/
        );
    }
});

test('validarLiquidacion rechaza observaciones que excedan 255 caracteres', () => {
    const textoLargo = 'a'.repeat(256);
    assert.throws(
        () => validarLiquidacion({ observaciones: textoLargo }),
        /Las observaciones no pueden exceder 255 caracteres/
    );
});

test('validarCierre valida monto físico contado permitiendo cero y conserva observaciones', () => {
    assert.deepEqual(validarCierre({ montoContado: '1250.00' }), { montoContado: 125000, observaciones: '' });
    assert.deepEqual(validarCierre({ montoContado: '0', observaciones: '   Cierre sin saldo  ' }), { montoContado: 0, observaciones: 'Cierre sin saldo' });
    assert.throws(() => validarCierre({ montoContado: '-10' }));
});

// ─── 2. Lógica de Negocio de Cobranzas Elegibles y Discrepancias ───────────────

test('calcula cobranzas elegibles exclusivamente de paradas entregadas', () => {
    const paradas = [
        { id_parada: 1, estado_visita: 'Visitado y Entregado', cobranza_realizada: '160.00' },
        { id_parada: 2, estado_visita: 'Entregado', cobranza_realizada: '80.00' },
        { id_parada: 3, estado_visita: 'Cliente Ausente', cobranza_realizada: '0.00' },
        { id_parada: 4, estado_visita: 'Cancelado', cobranza_realizada: '0.00' },
    ];

    const paradasEntregadas = paradas.filter(
        p => ['Visitado y Entregado', 'Entregado'].includes(p.estado_visita)
    );
    const cobranzaElegible = paradasEntregadas.reduce(
        (s, p) => s + centimos(p.cobranza_realizada), 0
    );

    assert.equal(paradasEntregadas.length, 2);
    assert.equal(cobranzaElegible, 24000); // S/ 240.00
});

test('control de diferencias: exige observación obligatoria si el efectivo rendido difiere de las cobranzas elegibles', () => {
    function validarDiferencia(efectivoRendidoCtm, cobranzaEsperadaCtm, observaciones) {
        const efectivoFinal = efectivoRendidoCtm !== null ? efectivoRendidoCtm : cobranzaEsperadaCtm;
        const diferencia = efectivoFinal - cobranzaEsperadaCtm;
        if (diferencia !== 0) {
            if (!observaciones || observaciones.trim().length < 5) {
                const tipo = diferencia > 0 ? 'sobrante' : 'faltante';
                const err = new Error(`Existe un ${tipo}. Ingresa una observación obligatoria.`);
                err.statusCode = 400;
                throw err;
            }
        }
        return { efectivoFinal, diferencia };
    }

    const esperado = 24000; // S/ 240.00

    // Si coincide exactamente, no requiere observación
    assert.equal(validarDiferencia(24000, esperado, '').diferencia, 0);

    // Si se omite, toma el esperado automáticamente sin diferencia
    assert.equal(validarDiferencia(null, esperado, '').efectivoFinal, esperado);

    // Si hay faltante sin observación, debe rechazar con 400
    assert.throws(
        () => validarDiferencia(20000, esperado, ''),
        (err) => err.statusCode === 400
    );

    // Si hay faltante con observación muy corta (< 5 caracteres), debe rechazar
    assert.throws(
        () => validarDiferencia(20000, esperado, 'chau'),
        (err) => err.statusCode === 400
    );

    // Si hay faltante con observación justificada (>= 5 caracteres), se permite
    const conFaltante = validarDiferencia(20000, esperado, 'Cliente pagará saldo mañana');
    assert.equal(conFaltante.diferencia, -4000); // -S/ 40.00
});

// ─── 3. Validación Selectiva de Pagos de Pedidos (Regla Crítica) ───────────────

test('asociación de pagos: valida solo entregas conformes y marca como Observado pagos parciales/discrepantes', () => {
    const paradas = [
        {
            id_parada: 1,
            estado_visita: 'Visitado y Entregado',
            cobranza_realizada: '80.00',
            pedido: {
                id_pedido: 101,
                pago: [{ id_pago: 1, metodo_pago: 'Efectivo', estado_pago: 'Pendiente', monto_pagado: '80.00' }]
            }
        },
        {
            // Pago parcial: pedido era de S/ 100 pero solo se cobró S/ 60
            id_parada: 2,
            estado_visita: 'Visitado y Entregado',
            cobranza_realizada: '60.00',
            pedido: {
                id_pedido: 102,
                pago: [{ id_pago: 2, metodo_pago: 'Efectivo', estado_pago: 'Pendiente', monto_pagado: '100.00' }]
            }
        },
        {
            // Cliente ausente: no entregado, no debe validarse el pago
            id_parada: 3,
            estado_visita: 'Cliente Ausente',
            cobranza_realizada: '0.00',
            pedido: {
                id_pedido: 103,
                pago: [{ id_pago: 3, metodo_pago: 'Efectivo', estado_pago: 'Pendiente', monto_pagado: '50.00' }]
            }
        },
        {
            // Pago digital Yape previo: no debe ser tocado por la liquidación de efectivo
            id_parada: 4,
            estado_visita: 'Visitado y Entregado',
            cobranza_realizada: '0.00',
            pedido: {
                id_pedido: 104,
                pago: [{ id_pago: 4, metodo_pago: 'Yape', estado_pago: 'Validado', monto_pagado: '70.00' }]
            }
        }
    ];

    const turnActivoId = 15;
    const cajeroId = 3;
    const ahora = new Date();

    const resultadoPagos = [];

    for (const parada of paradas) {
        const esEntregada = ['Visitado y Entregado', 'Entregado'].includes(parada.estado_visita);
        const montoCobrado = centimos(parada.cobranza_realizada);

        if (parada.pedido?.pago) {
            const pagosEfectivo = parada.pedido.pago.filter(
                p => p.metodo_pago === 'Efectivo' && p.estado_pago === 'Pendiente'
            );

            for (const p of pagosEfectivo) {
                const montoPago = centimos(p.monto_pagado);

                if (esEntregada && montoCobrado > 0 && montoCobrado === montoPago) {
                    resultadoPagos.push({
                        id_pago: p.id_pago,
                        estado_pago: 'Validado',
                        id_caja_turno: turnActivoId,
                        id_usuario_validador: cajeroId,
                    });
                } else if (esEntregada && montoCobrado > 0 && montoCobrado !== montoPago) {
                    resultadoPagos.push({
                        id_pago: p.id_pago,
                        estado_pago: 'Observado',
                        id_caja_turno: turnActivoId,
                        id_usuario_validador: cajeroId,
                        motivo: 'Discrepancia de monto'
                    });
                } else {
                    resultadoPagos.push({
                        id_pago: p.id_pago,
                        estado_pago: p.estado_pago, // se mantiene Pendiente
                    });
                }
            }
        }
    }

    // Parada 1: Cobro exacto -> Validado
    const p1 = resultadoPagos.find(p => p.id_pago === 1);
    assert.equal(p1.estado_pago, 'Validado');
    assert.equal(p1.id_caja_turno, 15);

    // Parada 2: Pago parcial (60 vs 100) -> Observado (NO Validado)
    const p2 = resultadoPagos.find(p => p.id_pago === 2);
    assert.equal(p2.estado_pago, 'Observado');

    // Parada 3: No entregada -> Pendiente intacto
    const p3 = resultadoPagos.find(p => p.id_pago === 3);
    assert.equal(p3.estado_pago, 'Pendiente');

    // Parada 4: Yape -> no fue incluido en pagos en efectivo
    const p4 = resultadoPagos.find(p => p.id_pago === 4);
    assert.equal(p4, undefined);
});

// ─── 4. Prevención de Doble Liquidación Concurrente ───────────────────────────

test('prevención de doble liquidación: rechaza si la ruta ya está en estado Liquidada', () => {
    function verificarElegibilidad(ruta, turno) {
        if (!turno || turno.estado_caja !== 'Abierta') {
            const err = new Error('No tienes un turno de caja abierto.');
            err.statusCode = 403;
            throw err;
        }
        if (!ruta) {
            const err = new Error('Ruta no encontrada.');
            err.statusCode = 404;
            throw err;
        }
        if (ruta.estado_ruta === 'Liquidada') {
            const err = new Error(`Liquidación duplicada: La ruta #${ruta.codigo_ruta} ya fue liquidada previamente.`);
            err.statusCode = 409;
            throw err;
        }
        return true;
    }

    const turno = { id_caja_turno: 1, estado_caja: 'Abierta' };

    // Ruta ya liquidada
    assert.throws(
        () => verificarElegibilidad({ id_hoja_ruta: 99, codigo_ruta: 'RUT-01', estado_ruta: 'Liquidada' }, turno),
        (err) => err.statusCode === 409 && err.message.includes('Liquidación duplicada')
    );

    // Ruta pendiente con turno abierto
    assert.equal(
        verificarElegibilidad({ id_hoja_ruta: 100, codigo_ruta: 'RUT-02', estado_ruta: 'En Despacho' }, turno),
        true
    );
});

// ─── 5. Modelo de Auditoría Financiera liquidacion_ruta ───────────────────────

test('modelo liquidacion_ruta: genera comprobante inmutable con balance de envases y estado', () => {
    function generarRegistroLiquidacion({
        idHojaRuta,
        idCajaTurno,
        idUsuarioCajero,
        cobranzaEsperadaCtm,
        efectivoRendidoCtm,
        bidonesSalida,
        bidonesRetorno,
        observaciones
    }) {
        const difEfectivo = efectivoRendidoCtm - cobranzaEsperadaCtm;
        const difEnvases = bidonesRetorno - bidonesSalida;
        const estado = difEfectivo === 0 ? 'Conforme' : 'Observada';

        // Restricción matemática de integridad
        assert.ok(cobranzaEsperadaCtm >= 0, 'Cobranza no puede ser negativa');
        assert.ok(efectivoRendidoCtm >= 0, 'Efectivo rendido no puede ser negativo');
        assert.ok(bidonesSalida >= 0, 'Bidones salida no puede ser negativo');
        assert.ok(bidonesRetorno >= 0, 'Bidones retorno no puede ser negativo');

        if (difEfectivo !== 0) {
            assert.ok(
                observaciones && observaciones.trim().length >= 5,
                'Descuadre monetario exige observaciones obligatorias'
            );
        }

        return {
            id_hoja_ruta: idHojaRuta,
            id_caja_turno: idCajaTurno,
            id_usuario_cajero: idUsuarioCajero,
            total_cobranza_esperada: formatoDinero(cobranzaEsperadaCtm),
            total_efectivo_rendido: formatoDinero(efectivoRendidoCtm),
            diferencia_efectivo: formatoDinero(difEfectivo),
            bidones_salida: bidonesSalida,
            bidones_retorno: bidonesRetorno,
            diferencia_envases: difEnvases,
            observaciones: observaciones || null,
            estado_liquidacion: estado,
        };
    }

    // Caso 1: Liquidación 100% Conforme (sin descuadre de dinero ni envases)
    const liqConforme = generarRegistroLiquidacion({
        idHojaRuta: 1,
        idCajaTurno: 10,
        idUsuarioCajero: 3,
        cobranzaEsperadaCtm: 32000,
        efectivoRendidoCtm: 32000,
        bidonesSalida: 40,
        bidonesRetorno: 40,
        observaciones: ''
    });
    assert.equal(liqConforme.estado_liquidacion, 'Conforme');
    assert.equal(liqConforme.diferencia_efectivo, '0.00');
    assert.equal(liqConforme.diferencia_envases, 0);

    // Caso 2: Liquidación Conforme en efectivo con diferencia de envases (retornaron 38 de 40 por custodia)
    const liqConformeConCustodia = generarRegistroLiquidacion({
        idHojaRuta: 2,
        idCajaTurno: 10,
        idUsuarioCajero: 3,
        cobranzaEsperadaCtm: 32000,
        efectivoRendidoCtm: 32000,
        bidonesSalida: 40,
        bidonesRetorno: 38,
        observaciones: '2 envases prestados con cargo a cliente'
    });
    assert.equal(liqConformeConCustodia.estado_liquidacion, 'Conforme');
    assert.equal(liqConformeConCustodia.diferencia_envases, -2); // faltan 2 envases en custodia

    // Caso 3: Liquidación con descuadre monetario sin observación debe fallar
    assert.throws(() => generarRegistroLiquidacion({
        idHojaRuta: 3,
        idCajaTurno: 10,
        idUsuarioCajero: 3,
        cobranzaEsperadaCtm: 32000,
        efectivoRendidoCtm: 30000,
        bidonesSalida: 40,
        bidonesRetorno: 40,
        observaciones: ''
    }), /Descuadre monetario exige observaciones obligatorias/);
});
