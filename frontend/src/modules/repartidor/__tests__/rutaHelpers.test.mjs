import test from 'node:test';
import assert from 'node:assert/strict';

import {
    obtenerIniciales,
    construirUrlMaps,
    construirUrlWaze,
    construirUrlWhatsApp,
    construirTextoRendicionWhatsApp,
    obtenerBadgeEstadoRuta,
    obtenerBadgeEstadoVisita,
    calcularDiferenciaCanje,
} from '../utils/rutaHelpers.js';
import { registrarResultadoParadaPreview } from '../utils/demoRutaFallback.js';

test('calcularDiferenciaCanje aplica canje 1x1 considerando envases nuevos comprados', () => {
    assert.equal(calcularDiferenciaCanje({ llenosEntregados: 10, vaciosRecibidos: 8, nuevosComprados: 2 }), 0);
    assert.equal(calcularDiferenciaCanje({ llenosEntregados: 10, vaciosRecibidos: 6, nuevosComprados: 0 }), 4);
});

test('obtenerIniciales calcula iniciales reales sin datos ficticios', () => {
    assert.equal(obtenerIniciales('Chofer de Reparto Móvil'), 'CD');
    assert.equal(obtenerIniciales('Carlos Mendoza'), 'CM');
    assert.equal(obtenerIniciales('Raúl'), 'RA');
    assert.equal(obtenerIniciales(''), 'CH');
});

test('construirUrlMaps y construirUrlWaze priorizan coordenadasGps con fallback a dirección', () => {
    assert.equal(
        construirUrlMaps({ coordenadasGps: '-9.0745,-78.5936', direccionTexto: 'Av. Pardo', distrito: 'Chimbote' }),
        'https://www.google.com/maps/search/?api=1&query=-9.0745%2C-78.5936'
    );
    assert.equal(
        construirUrlWaze({ coordenadasGps: '-9.0745, -78.5936' }),
        'https://waze.com/ul?ll=-9.0745%2C-78.5936&navigate=yes'
    );
    assert.ok(
        construirUrlMaps({ direccionTexto: 'Jr. Tumbes 120', distrito: 'Nuevo Chimbote' }).includes('Nuevo%20Chimbote')
    );
});

test('construirUrlWhatsApp normaliza teléfono peruano y describe recargas y envases nuevos', () => {
    const url = construirUrlWhatsApp({
        cliente: {
            telefono: '943000000',
            contactoEncargado: 'Juan',
        },
        direccion: { direccionTexto: 'Av. José Pardo 450' },
        pedido: {
            codigoPedido: '#SL-1001',
            llenosRecargas: 10,
            envasesNuevosComprados: 2,
        },
    });
    assert.ok(url.startsWith('https://wa.me/51943000000?text='));
    assert.ok(decodeURIComponent(url).includes('10 recarga(s) de 20L y 2 envase(s) nuevo(s)'));
});

test('Badges cubren exactamente estados reales de hoja_ruta y parada_ruta', () => {
    assert.equal(obtenerBadgeEstadoRuta('Planificada').variant, 'outline');
    assert.equal(obtenerBadgeEstadoRuta('En Despacho').variant, 'info');
    assert.equal(obtenerBadgeEstadoRuta('Completada').variant, 'warning');
    assert.equal(obtenerBadgeEstadoRuta('Liquidada').variant, 'success');

    assert.equal(obtenerBadgeEstadoVisita('Pendiente').variant, 'outline');
    assert.equal(obtenerBadgeEstadoVisita('Visitado y Entregado').variant, 'success');
    assert.equal(obtenerBadgeEstadoVisita('Cliente Ausente').variant, 'warning');
    assert.equal(obtenerBadgeEstadoVisita('Reprogramado').variant, 'info');
    assert.equal(obtenerBadgeEstadoVisita('Cancelado').variant, 'danger');
});

test('construirTextoRendicionWhatsApp genera resumen fiel a la BD sin copiloto ficticio', () => {
    const txt = construirTextoRendicionWhatsApp({
        codigoRuta: 'HR-01',
        turnoDespacho: 'Mañana',
        fechaDespacho: '2026-11-25',
        estadoRuta: 'Completada',
        vehiculo: { placaRodaje: 'H1-902', marcaModelo: 'Camioneta StarLife' },
        chofer: { nombreCompleto: 'Carlos Mendoza' },
        resumen: {
            bidonesCargadosSalida: 40,
            llenosEntregados: 18,
            llenosSobrantes: 22,
            vaciosRecogidos: 16,
            mermasTotal: 1,
            efectivoRecaudado: 120,
            ventasDigitales: 96,
            ventasCredito: 0,
            totalParadas: 1,
        },
        paradas: [
            {
                estadoVisita: 'Visitado y Entregado',
                cobranzaRealizada: 120,
                pedido: { codigoPedido: '#SL-1001', llenosRecargas: 10 },
                cliente: { razonSocial: 'Bodega San Martín' },
                pago: { metodoPago: 'Efectivo' },
                intercambioEnvases: { bidonesRecibidosVacios: 8 },
            },
        ],
    });
    assert.ok(txt.includes('H1-902'));
    assert.ok(txt.includes('Carlos Mendoza'));
    assert.ok(!txt.includes('Copiloto'));
    assert.ok(!txt.includes('Luis'));
});

test('registrarResultadoParadaPreview conserva múltiples mermas en entrega/fallida, suma mermasTotal y bloquea nueva merma', () => {
    const rutasBase = [
        {
            idHojaRuta: 1,
            bidonesCargadosSalida: 20,
            paradas: [
                {
                    idParada: 10,
                    estadoVisita: 'Pendiente',
                    cobranzaRealizada: 0,
                    pedido: { codigoPedido: '#SL-1', montoTotal: 60, llenosRecargas: 5, envasesNuevosComprados: 0 },
                    cliente: { razonSocial: 'Test', saldoEnvasesCustodia: 2 },
                    pago: { metodoPago: 'Efectivo' },
                    intercambioEnvases: null,
                    mermas: [
                        { idMerma: 1, cantidadDeteriorada: 1, tipoFallaRotura: 'Fisura Cuerpo', motivoBaja: 'M1' },
                        { idMerma: 2, cantidadDeteriorada: 2, tipoFallaRotura: 'Golpe Base', motivoBaja: 'M2' },
                    ],
                },
            ],
        },
    ];

    assert.throws(() =>
        registrarResultadoParadaPreview(rutasBase, 10, {
            estadoVisita: 'Visitado y Entregado',
            vaciosRecibidos: 5,
            cobranzaRealizada: 60,
            merma: { cantidadDeteriorada: 1, tipoFallaRotura: 'Golpe Base', motivoBaja: 'Nueva' },
        })
    );

    const trasEntrega = registrarResultadoParadaPreview(rutasBase, 10, {
        estadoVisita: 'Visitado y Entregado',
        vaciosRecibidos: 3,
        cobranzaRealizada: 60,
        merma: null,
    });
    assert.equal(trasEntrega[0].paradas[0].mermas.length, 2);
    assert.equal(trasEntrega[0].resumen.mermasTotal, 3);

    const trasFallida = registrarResultadoParadaPreview(trasEntrega, 10, {
        estadoVisita: 'Cliente Ausente',
        vaciosRecibidos: 0,
        cobranzaRealizada: 0,
        merma: null,
    });
    assert.equal(trasFallida[0].paradas[0].mermas.length, 2);
    assert.equal(trasFallida[0].resumen.mermasTotal, 3);
    assert.equal(trasFallida[0].paradas[0].cliente.saldoEnvasesCustodia, 2);
});
