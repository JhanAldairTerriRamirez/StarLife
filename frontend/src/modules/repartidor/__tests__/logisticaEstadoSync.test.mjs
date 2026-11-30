import test from 'node:test';
import assert from 'node:assert/strict';

import {
    ejecutarConsultaEstadoReal,
    resolverFalloMutacionLogistica,
} from '../utils/logisticaEstadoSync.js';
import {
    ErrorLogisticaApi,
    getMiRutaApi,
    registrarResultadoParadaApi,
} from '../../../api/logistica.api.js';

test('Error de carga GET no pasa a vista previa local ni bloquea reintento', async () => {
    const resError = await ejecutarConsultaEstadoReal({
        fnObtenerEstadoReal: async () => {
            throw new ErrorLogisticaApi('Sin conexión con el servidor', {
                codigo: 'RED_O_CORTE',
                estadoIncierto: false,
                esMutacion: false,
            });
        },
        estadoErrorPrevio: null,
    });

    assert.equal(resError.ok, false);
    assert.equal(resError.errorOperacion.tipo, 'CARGA');
    assert.equal(resError.errorOperacion.bloqueoEscritura, false);
    assert.equal('rutas' in resError, false);

    // Reintento exitoso sí recupera rutas reales
    const resOk = await ejecutarConsultaEstadoReal({
        fnObtenerEstadoReal: async () => ({
            data: { rutas: [{ idHojaRuta: 7, codigoRuta: 'HR-07' }], rutaActivaId: 7 },
        }),
        estadoErrorPrevio: resError.errorOperacion,
    });
    assert.equal(resOk.ok, true);
    assert.equal(resOk.rutas.length, 1);
    assert.equal(resOk.errorOperacion, null);
});

test('Error HTTP 4xx en mutación no es incierto, no dice guardado y permite reintentar', async () => {
    let consultoEstado = false;
    const fallo = await resolverFalloMutacionLogistica({
        error: new ErrorLogisticaApi('La parada ya fue cerrada', {
            status: 409,
            codigo: 'HTTP_4XX',
            estadoIncierto: false,
            esMutacion: true,
        }),
        fnObtenerEstadoReal: async () => {
            consultoEstado = true;
            return { data: { rutas: [] } };
        },
        etiquetaOperacion: 'guardar la parada',
        accionInfo: { tipo: 'parada', idParada: 11 },
    });

    assert.equal(consultoEstado, false);
    assert.equal(fallo.sincronizado, false);
    assert.equal(fallo.errorOperacion.tipo, 'MUTACION');
    assert.equal(fallo.errorOperacion.bloqueoEscritura, false);
    assert.match(fallo.errorOperacion.mensaje, /La parada ya fue cerrada/);
});

test('Corte de conexión en mutación (estadoIncierto): si GET responde, refresca estado real y avisa sin decir que se guardó', async () => {
    const rutasReales = [{ idHojaRuta: 7, estadoRuta: 'En Despacho', paradas: [{ idParada: 11, estadoVisita: 'Visitado y Entregado' }] }];
    const fallo = await resolverFalloMutacionLogistica({
        error: new ErrorLogisticaApi('Se cortó la conexión tras enviar el cambio', {
            codigo: 'RED_O_CORTE',
            estadoIncierto: true,
            esMutacion: true,
        }),
        fnObtenerEstadoReal: async () => ({
            data: { rutas: rutasReales, rutaActivaId: 7 },
        }),
        etiquetaOperacion: 'guardar el resultado de la parada',
        accionInfo: { tipo: 'parada', idParada: 11 },
    });

    assert.equal(fallo.sincronizado, true);
    assert.deepEqual(fallo.rutas, rutasReales);
    assert.equal(fallo.errorOperacion.tipo, 'INCERTIDUMBRE_VERIFICADA');
    assert.equal(fallo.errorOperacion.bloqueoEscritura, false);
    assert.match(fallo.errorOperacion.mensaje, /estado real en el servidor/i);
});

test('Corte de conexión en mutación + fallo de consulta real bloquea escrituras hasta que GET responda', async () => {
    const fallo = await resolverFalloMutacionLogistica({
        error: new ErrorLogisticaApi('Se cortó la conexión', {
            codigo: 'RED_O_CORTE',
            estadoIncierto: true,
            esMutacion: true,
        }),
        fnObtenerEstadoReal: async () => {
            throw new Error('Servidor inalcanzable');
        },
        etiquetaOperacion: 'finalizar el reparto',
        accionInfo: { tipo: 'completar', idHojaRuta: 7 },
    });

    assert.equal(fallo.sincronizado, false);
    assert.equal(fallo.errorOperacion.tipo, 'INCERTIDUMBRE_PENDIENTE');
    assert.equal(fallo.errorOperacion.bloqueoEscritura, true);

    // Mientras siga fallando GET, mantiene bloqueoEscritura = true
    const reconsultaFallida = await ejecutarConsultaEstadoReal({
        fnObtenerEstadoReal: async () => {
            throw new Error('Todavía sin señal');
        },
        estadoErrorPrevio: fallo.errorOperacion,
    });
    assert.equal(reconsultaFallida.ok, false);
    assert.equal(reconsultaFallida.errorOperacion.tipo, 'INCERTIDUMBRE_PENDIENTE');
    assert.equal(reconsultaFallida.errorOperacion.bloqueoEscritura, true);

    // Recién cuando GET responde, actualiza rutas y levanta bloqueo con aviso INCERTIDUMBRE_VERIFICADA
    const reconsultaExitosa = await ejecutarConsultaEstadoReal({
        fnObtenerEstadoReal: async () => ({
            data: { rutas: [{ idHojaRuta: 7, estadoRuta: 'Completada' }], rutaActivaId: 7 },
        }),
        estadoErrorPrevio: reconsultaFallida.errorOperacion,
    });
    assert.equal(reconsultaExitosa.ok, true);
    assert.equal(reconsultaExitosa.errorOperacion.tipo, 'INCERTIDUMBRE_VERIFICADA');
    assert.equal(reconsultaExitosa.errorOperacion.bloqueoEscritura, false);
    assert.equal(reconsultaExitosa.rutas[0].estadoRuta, 'Completada');
});

test('Funciones cliente logistica.api.js clasifican respuestas sin red real ni localStorage', async () => {
    const origFetch = globalThis.fetch;
    try {
        // Simular fallo de red en mutación PATCH -> estadoIncierto = true
        globalThis.fetch = async () => {
            throw new TypeError('Failed to fetch');
        };
        await assert.rejects(
            () => registrarResultadoParadaApi('tok', 11, { estadoVisita: 'Visitado y Entregado' }),
            (err) => err instanceof ErrorLogisticaApi && err.estadoIncierto === true
        );

        // Simular HTTP 502 en mutación PATCH -> estadoIncierto = true
        globalThis.fetch = async () => new Response(JSON.stringify({ message: 'Bad gateway' }), { status: 502 });
        await assert.rejects(
            () => registrarResultadoParadaApi('tok', 11, { estadoVisita: 'Visitado y Entregado' }),
            (err) => err instanceof ErrorLogisticaApi && err.estadoIncierto === true && err.status === 502
        );

        // Simular HTTP 409 en mutación PATCH -> estadoIncierto = false
        globalThis.fetch = async () => new Response(JSON.stringify({ message: 'Ruta cerrada' }), { status: 409 });
        await assert.rejects(
            () => registrarResultadoParadaApi('tok', 11, { estadoVisita: 'Visitado y Entregado' }),
            (err) => err instanceof ErrorLogisticaApi && err.estadoIncierto === false && err.status === 409
        );

        // Simular fallo de red en lectura GET -> estadoIncierto = false
        globalThis.fetch = async () => {
            throw new TypeError('Failed to fetch');
        };
        await assert.rejects(
            () => getMiRutaApi('tok'),
            (err) => err instanceof ErrorLogisticaApi && err.estadoIncierto === false
        );
    } finally {
        globalThis.fetch = origFetch;
    }
});
