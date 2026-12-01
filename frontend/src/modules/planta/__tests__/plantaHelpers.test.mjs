import test from 'node:test';
import assert from 'node:assert/strict';

import { normalizarRutaDespacho, obtenerMetaEstadoRuta } from '../despacho/utils/despachoHelpers.js';
import { normalizarMovimientoInventario } from '../inventario/utils/inventarioHelpers.js';

test('normalizarRutaDespacho adapta DTO backend manteniendo todos los estados oficiales', () => {
    const metaPlanificada = obtenerMetaEstadoRuta('Planificada');
    assert.equal(metaPlanificada.estadoOficial, 'Planificada');

    const rutaNorm = normalizarRutaDespacho({
        idHojaRuta: 12,
        codigoRuta: 'HR-20261128-01',
        fechaDespacho: '2026-11-28',
        turnoDespacho: 'Mañana',
        estadoRuta: 'Completada',
        bidonesCargadosSalida: 30,
        bidonesRetornadosVacios: 14,
        totalEfectivoRendido: 168,
        zonaDistritos: 'Chimbote',
        vehiculo: {
            idVehiculo: 2,
            placaRodaje: 'H1-902',
            marcaModelo: 'Hyundai HD65',
            capacidadBidones: 60,
        },
        chofer: {
            idUsuario: 4,
            nombreCompleto: 'Carlos Mendoza',
            telefono: '943111000',
        },
        paradas: [
            {
                idParada: 20,
                numeroOrdenVisita: 1,
                horaEstimadaLlegada: '09:30',
                estadoVisita: 'Visitado y Entregado',
                cobranzaRealizada: 168,
                pedido: { codigoPedido: '#SL-103', llenosRecargas: 14, envasesNuevosComprados: 0, montoTotal: 168 },
                cliente: { razonSocial: 'HOTEL COSTA AZUL' },
                direccion: { direccionTexto: 'Av. Pardo 100', distrito: 'Chimbote' },
                pago: { metodoPago: 'Efectivo', estadoPago: 'Pendiente' },
                mermas: [{ idMerma: 1, cantidadDeteriorada: 1 }],
            },
        ],
        resumen: {
            totalParadas: 1,
            paradasPendientes: 0,
            paradasEntregadas: 1,
            paradasIncidencia: 0,
            llenosEntregados: 14,
            vaciosRecogidos: 14,
            mermasTotal: 1,
            efectivoRecaudado: 168,
            ventasDigitales: 0,
            ventasCredito: 0,
        },
    });

    assert.equal(rutaNorm.esBackend, true);
    assert.equal(rutaNorm.estadoOficial, 'Completada');
    assert.equal(rutaNorm.paradasAtendidas, 1);
    assert.equal(rutaNorm.mermas, 1);
    assert.equal(rutaNorm.paradas[0].horaEstimadaLlegada, '09:30');

    // Idempotencia: re-normalizar en SubpanelLiquidacionRuta no debe corromper chofer/vehiculo/paradas
    const rutaReNorm = normalizarRutaDespacho(rutaNorm);
    assert.equal(rutaReNorm.chofer, 'Carlos Mendoza');
    assert.equal(rutaReNorm.capacidadMax, 60);
    assert.equal(rutaReNorm.paradas[0].codigo, '#SL-103');
    assert.equal(rutaReNorm.paradas[0].negocio, 'HOTEL COSTA AZUL');
    assert.equal(rutaReNorm.paradas[0].monto, 168);
});

test('normalizarMovimientoInventario mapea tipos CHECK de BD sin inventar campos', () => {
    const mov = normalizarMovimientoInventario({
        idMovimiento: 9,
        idInventario: 1,
        tipoMovimiento: 'Ingreso por Llenado/Producción',
        cantidadBidones: 15,
        origenUbicacion: 'Patio de Vacíos Planta',
        destinoUbicacion: 'Almacén Llenos Planta',
        fechaMovimiento: '2026-11-28T15:30:00.000Z',
    });

    assert.equal(mov.esBackend, true);
    assert.equal(mov.tipo, 'LLENADO');
    assert.equal(mov.tipoOriginal, 'Ingreso por Llenado/Producción');
    assert.equal(mov.cantidad, 15);
    assert.equal(mov.detalle, 'Patio de Vacíos Planta → Almacén Llenos Planta');
});
