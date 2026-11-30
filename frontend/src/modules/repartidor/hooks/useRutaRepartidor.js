import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { toast } from 'sonner';
import { useAuth } from '../../../context/AuthContext';
import {
    getMiRutaApi,
    iniciarRutaApi,
    registrarResultadoParadaApi,
    completarRutaApi,
} from '../../../api/logistica.api';
import {
    crearEstadoErrorVacio,
    ejecutarConsultaEstadoReal,
    resolverFalloMutacionLogistica,
} from '../utils/logisticaEstadoSync';
import {
    cargarRutasPreview,
    iniciarRutaPreview,
    registrarResultadoParadaPreview,
    completarRutaPreview,
    reiniciarRutasPreview,
} from '../utils/demoRutaFallback';

/**
 * Hook de estado operativo para /reparto.
 * - Sin sesión (!token): habilita vista previa local temporal para inspección frontend.
 * - Con sesión (token): opera exclusivamente contra /api/logistica sin fallback a localStorage
 *   y exige consultar el estado real ante incertidumbre de red.
 */
export function useRutaRepartidor() {
    const { token, user, loading: authLoading } = useAuth();
    const [rutas, setRutas] = useState([]);
    const [rutaSeleccionadaId, setRutaSeleccionadaId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [errorOperacion, setErrorOperacion] = useState(crearEstadoErrorVacio);
    const [accionEnCurso, setAccionEnCurso] = useState(null);
    const [modoLocal, setModoLocal] = useState(false);
    const [motivoLocal, setMotivoLocal] = useState('');
    const operacionActivaRef = useRef(false);

    const rolUsuario = user?.rol?.nombre_rol || user?.rol || '';
    const tienePermisoBackend = Boolean(token && ['CHOFER', 'ADMINISTRADOR'].includes(rolUsuario));
    const bloqueoPorIncertidumbre = Boolean(errorOperacion?.bloqueoEscritura);

    const cargarRutas = useCallback(async () => {
        if (authLoading || operacionActivaRef.current) return;

        // Sin sesión backend: habilitar vista previa local para trabajo/inspección frontend
        if (!token) {
            const iniciales = cargarRutasPreview();
            setRutas(iniciales);
            setRutaSeleccionadaId((prev) =>
                prev && iniciales.some((r) => r.idHojaRuta === prev)
                    ? prev
                    : iniciales[0]?.idHojaRuta || null
            );
            setModoLocal(true);
            setMotivoLocal('Sin sesión backend iniciada.');
            setErrorOperacion(null);
            setLoading(false);
            return;
        }

        setModoLocal(false);
        setMotivoLocal('');

        if (!tienePermisoBackend) {
            setRutas([]);
            setLoading(false);
            setErrorOperacion({
                tipo: 'CARGA',
                bloqueoEscritura: false,
                mensaje: `Tu rol (${rolUsuario || 'invitado'}) no tiene permisos para operar el módulo de reparto.`,
            });
            return;
        }

        operacionActivaRef.current = true;
        setLoading(true);
        try {
            const resultado = await ejecutarConsultaEstadoReal({
                fnObtenerEstadoReal: () => getMiRutaApi(token),
                estadoErrorPrevio: errorOperacion,
            });

            if (resultado.ok) {
                setRutas(resultado.rutas);
                setRutaSeleccionadaId((prev) => {
                    if (prev && resultado.rutas.some((r) => r.idHojaRuta === prev)) {
                        return prev;
                    }
                    return resultado.rutaActivaId || null;
                });
                setErrorOperacion(resultado.errorOperacion);
                if (resultado.errorOperacion?.tipo === 'INCERTIDUMBRE_VERIFICADA') {
                    toast.warning('Estado real sincronizado desde el servidor.');
                }
            } else {
                setErrorOperacion(resultado.errorOperacion);
            }
        } finally {
            operacionActivaRef.current = false;
            setLoading(false);
        }
    }, [authLoading, tienePermisoBackend, token, rolUsuario, errorOperacion]);

    useEffect(() => {
        if (!authLoading) {
            cargarRutas();
        }
        // Solo re-cargar automáticamente cuando cambia la sesión/rol o termina authLoading
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [authLoading, token, rolUsuario]);

    const rutaActiva = useMemo(() => {
        if (rutas.length === 0) return null;
        return rutas.find((r) => r.idHojaRuta === rutaSeleccionadaId) || rutas[0];
    }, [rutas, rutaSeleccionadaId]);

    const actualizarRutaEnEstado = useCallback((rutaActualizada) => {
        if (!rutaActualizada) return;
        setRutas((prev) =>
            prev.map((r) => (r.idHojaRuta === rutaActualizada.idHojaRuta ? rutaActualizada : r))
        );
    }, []);

    const seleccionarRuta = useCallback((idHojaRuta) => {
        if (operacionActivaRef.current) return;
        setRutaSeleccionadaId(idHojaRuta);
    }, []);

    const limpiarErrorOperacion = useCallback(() => {
        setErrorOperacion((prev) => (prev?.bloqueoEscritura ? prev : null));
    }, []);

    const ejecutarMutacion = useCallback(
        async ({ claveAccion, etiquetaOperacion, accionInfo, fnMutacion, mensajeExito }) => {
            if (!tienePermisoBackend) {
                throw new Error('No cuentas con sesión autorizada para operar esta ruta.');
            }
            if (errorOperacion?.bloqueoEscritura) {
                throw new Error(
                    'Debes consultar el estado real en el servidor antes de repetir la operación.'
                );
            }
            if (operacionActivaRef.current) return null;

            operacionActivaRef.current = true;
            setAccionEnCurso(claveAccion);
            setErrorOperacion(null);

            try {
                const res = await fnMutacion();
                actualizarRutaEnEstado(res.data);
                toast.success(mensajeExito(res));
                return res.data;
            } catch (err) {
                const fallo = await resolverFalloMutacionLogistica({
                    error: err,
                    fnObtenerEstadoReal: () => getMiRutaApi(token),
                    etiquetaOperacion,
                    accionInfo,
                });

                if (fallo.sincronizado) {
                    setRutas(fallo.rutas);
                    setRutaSeleccionadaId((prev) => {
                        if (prev && fallo.rutas.some((r) => r.idHojaRuta === prev)) {
                            return prev;
                        }
                        return fallo.rutaActivaId || null;
                    });
                    toast.warning(
                        'Se cortó la conexión durante el envío, pero ya consultamos el estado real en el servidor.'
                    );
                } else {
                    toast.error(fallo.errorOperacion.mensaje);
                }

                setErrorOperacion(fallo.errorOperacion);
                const errorSalida = new Error(fallo.errorOperacion.mensaje);
                errorSalida.estadoIncierto = Boolean(err?.estadoIncierto);
                errorSalida.bloqueoEscritura = Boolean(fallo.errorOperacion.bloqueoEscritura);
                errorSalida.sincronizado = Boolean(fallo.sincronizado);
                throw errorSalida;
            } finally {
                operacionActivaRef.current = false;
                setAccionEnCurso(null);
            }
        },
        [tienePermisoBackend, errorOperacion, token, actualizarRutaEnEstado]
    );

    const iniciarRuta = useCallback(
        async (idHojaRuta) => {
            if (!idHojaRuta) return null;
            if (!token && modoLocal) {
                const actualizadas = iniciarRutaPreview(rutas, idHojaRuta);
                setRutas(actualizadas);
                toast.success('Salida de ruta confirmada (vista previa local)');
                return actualizadas.find((r) => r.idHojaRuta === idHojaRuta) || null;
            }
            return ejecutarMutacion({
                claveAccion: 'iniciar',
                etiquetaOperacion: 'iniciar la ruta',
                accionInfo: { tipo: 'iniciar', idHojaRuta },
                fnMutacion: () => iniciarRutaApi(token, idHojaRuta),
                mensajeExito: (res) => res.message || 'Salida de ruta confirmada',
            });
        },
        [ejecutarMutacion, token, modoLocal, rutas]
    );

    const registrarResultadoParada = useCallback(
        async (idParada, payload) => {
            if (!idParada) return null;
            if (!token && modoLocal) {
                try {
                    const actualizadas = registrarResultadoParadaPreview(rutas, idParada, payload);
                    setRutas(actualizadas);
                    toast.success('Parada actualizada (vista previa local)');
                    return (
                        actualizadas.find((r) => r.paradas.some((p) => p.idParada === idParada)) ||
                        null
                    );
                } catch (err) {
                    toast.error(err?.message || 'No se pudo actualizar la parada en vista previa.');
                    throw err;
                }
            }
            return ejecutarMutacion({
                claveAccion: `parada-${idParada}`,
                etiquetaOperacion: 'guardar el resultado de la parada',
                accionInfo: { tipo: 'parada', idParada, payload },
                fnMutacion: () => registrarResultadoParadaApi(token, idParada, payload),
                mensajeExito: (res) => res.message || 'Parada actualizada',
            });
        },
        [ejecutarMutacion, token, modoLocal, rutas]
    );

    const completarRuta = useCallback(
        async (idHojaRuta) => {
            if (!idHojaRuta) return null;
            if (!token && modoLocal) {
                const actualizadas = completarRutaPreview(rutas, idHojaRuta);
                setRutas(actualizadas);
                toast.success('Ruta completada (vista previa local)');
                return actualizadas.find((r) => r.idHojaRuta === idHojaRuta) || null;
            }
            return ejecutarMutacion({
                claveAccion: 'completar',
                etiquetaOperacion: 'finalizar el reparto',
                accionInfo: { tipo: 'completar', idHojaRuta },
                fnMutacion: () => completarRutaApi(token, idHojaRuta),
                mensajeExito: (res) => res.message || 'Ruta completada y lista para liquidar en Planta',
            });
        },
        [ejecutarMutacion, token, modoLocal, rutas]
    );

    const reiniciarDemo = useCallback(() => {
        if (token) return;
        const reiniciadas = reiniciarRutasPreview();
        setRutas(reiniciadas);
        setRutaSeleccionadaId(reiniciadas[0]?.idHojaRuta || null);
        setErrorOperacion(null);
        toast.info('Vista previa de reparto reiniciada');
    }, [token]);

    const reintentarUltimaAccion = useCallback(async () => {
        if (!errorOperacion || errorOperacion.bloqueoEscritura) {
            return cargarRutas();
        }
        const info = errorOperacion.accionInfo;
        if (!info) return cargarRutas();
        try {
            if (info.tipo === 'iniciar') return await iniciarRuta(info.idHojaRuta);
            if (info.tipo === 'parada') return await registrarResultadoParada(info.idParada, info.payload);
            if (info.tipo === 'completar') return await completarRuta(info.idHojaRuta);
        } catch {
            // El error actualizado queda visible en errorOperacion
        }
        return null;
    }, [errorOperacion, cargarRutas, iniciarRuta, registrarResultadoParada, completarRuta]);

    return {
        user,
        rutas,
        rutaActiva,
        rutaSeleccionadaId,
        seleccionarRuta,
        loading,
        error: errorOperacion?.tipo === 'CARGA' ? errorOperacion.mensaje : null,
        errorOperacion,
        bloqueoPorIncertidumbre,
        modoLocal,
        motivoLocal,
        reiniciarDemo,
        accionEnCurso,
        recargar: cargarRutas,
        consultarEstadoReal: cargarRutas,
        reintentarUltimaAccion,
        limpiarErrorOperacion,
        iniciarRuta,
        registrarResultadoParada,
        completarRuta,
    };
}
