import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
    getClientesCajaApi,
    getIncidenciasApi,
    getMovimientosCajaApi,
    getPagosDigitalesApi,
    getRutasPendientesApi,
    getTurnoActivoApi,
} from '../api/caja.api';
import { useAuth } from './AuthContext';

export const TURNO_CERRADO_VACIO = {
    id: null,
    estado: 'CERRADO',
    turno: null,
    cajero: 'Sin turno abierto',
    horaApertura: '--:--',
    fechaApertura: '',
    montoApertura: 0,
    totalGastos: 0,
    totalEfectivoChoferes: 0,
    totalDigitalValidado: 0,
    efectivoTeorico: 0,
};

const CAJA_TTL_MS = 30000;
const MIN_REVALIDATE_MS = 2000;

const CajaDataContext = createContext(null);

function construirFirmaSidebar(turno, pagos) {
    const t = turno || {};
    const pendientes = Array.isArray(pagos?.pendientes) ? pagos.pendientes : [];
    const validados = Array.isArray(pagos?.validados) ? pagos.validados : [];
    const rechazados = Array.isArray(pagos?.rechazados) ? pagos.rechazados : [];
    return [
        t.id ?? 'none',
        t.estado ?? 'CERRADO',
        Number(t.montoApertura || 0),
        Number(t.totalEfectivoChoferes || 0),
        Number(t.totalDigitalValidado || 0),
        Number(t.totalGastos || 0),
        pendientes.map((p) => p.id ?? p.codigo).join(','),
        validados.length,
        rechazados.length,
    ].join('|');
}

export function CajaDataProvider({ children }) {
    const { token, user } = useAuth();
    const userIdActual = user?.id_usuario ?? user?.id ?? user?.correo ?? (token ? 'authenticated' : null);

    // Estado persistente del módulo Caja
    const [turno, setTurno] = useState(TURNO_CERRADO_VACIO);
    const [gastos, setGastos] = useState([]);
    const [choferes, setChoferes] = useState([]);
    const [incidencias, setIncidencias] = useState([]);
    const [yapePendientes, setYapePendientes] = useState([]);
    const [yapeValidados, setYapeValidados] = useState([]);
    const [yapeRechazados, setYapeRechazados] = useState([]);
    const [movimientos, setMovimientos] = useState([]);
    const [tabActiva, setTabActiva] = useState('digitales');

    // Directorio de clientes asociado al módulo de Caja
    const [clientesCaja, setClientesCaja] = useState([]);
    const [cargandoClientes, setCargandoClientes] = useState(false);

    // Estados de carga
    const [cargandoCaja, setCargandoCaja] = useState(false);
    const [cargandoInicialCaja, setCargandoInicialCaja] = useState(() => Boolean(token));

    const metaRef = useRef({
        userId: userIdActual,
        cajaAt: 0,
        sidebarAt: 0,
        clientesAt: 0,
        sidebarFirma: '',
    });
    const inflightRef = useRef({
        caja: null,
        sidebar: null,
        clientes: null,
    });
    const userIdRef = useRef(userIdActual);
    userIdRef.current = userIdActual;
    const latestStateRef = useRef({ turno, yapePendientes, yapeValidados, yapeRechazados });
    latestStateRef.current = { turno, yapePendientes, yapeValidados, yapeRechazados };

    // Limpiar caché al cerrar sesión o cambiar de usuario
    useEffect(() => {
        if (!token || !userIdActual || metaRef.current.userId !== userIdActual) {
            metaRef.current = {
                userId: token ? userIdActual : null,
                cajaAt: 0,
                sidebarAt: 0,
                clientesAt: 0,
                sidebarFirma: '',
            };
            inflightRef.current = { caja: null, sidebar: null, clientes: null };
            setTurno(TURNO_CERRADO_VACIO);
            setGastos([]);
            setChoferes([]);
            setIncidencias([]);
            setYapePendientes([]);
            setYapeValidados([]);
            setYapeRechazados([]);
            setMovimientos([]);
            setClientesCaja([]);
            setTabActiva('digitales');
            setCargandoCaja(false);
            setCargandoClientes(false);
            setCargandoInicialCaja(Boolean(token && userIdActual));
        }
    }, [token, userIdActual]);

    const cargarEstadoCaja = useCallback(
        async ({
            force = false,
            soloSiFaltaOExpira = false,
            silencioso = false,
            ttlMs = CAJA_TTL_MS,
        } = {}) => {
            if (!token || !userIdActual) {
                setCargandoInicialCaja(false);
                return null;
            }

            const ahora = Date.now();
            const edad = ahora - metaRef.current.cajaAt;

            if (!force) {
                if (soloSiFaltaOExpira && metaRef.current.cajaAt > 0 && edad < ttlMs) {
                    setCargandoInicialCaja(false);
                    return null;
                }
                if (!soloSiFaltaOExpira && metaRef.current.cajaAt > 0 && edad < MIN_REVALIDATE_MS) {
                    setCargandoInicialCaja(false);
                    return null;
                }
            }

            if (inflightRef.current.caja) {
                return inflightRef.current.caja;
            }

            const esPrimeraCarga = metaRef.current.cajaAt === 0;
            if (esPrimeraCarga) setCargandoInicialCaja(true);
            if (!silencioso || esPrimeraCarga) setCargandoCaja(true);

            const reqUserId = userIdActual;
            const promesa = Promise.all([
                getTurnoActivoApi(token),
                getRutasPendientesApi(token).catch(() => ({ rutas: [] })),
                getIncidenciasApi(token).catch(() => ({ incidencias: [] })),
                getPagosDigitalesApi(token).catch(() => ({ pendientes: [], validados: [], rechazados: [] })),
                getMovimientosCajaApi(token).catch(() => ({ movimientos: [] })),
            ])
                .then(([dataTurno, dataRutas, dataInc, dataPagos, dataMovs]) => {
                    if (userIdRef.current !== reqUserId) return null;

                    const turnoRes = dataTurno?.turno || TURNO_CERRADO_VACIO;
                    const gastosRes = Array.isArray(dataTurno?.gastos) ? dataTurno.gastos : [];
                    const rutasRes = Array.isArray(dataRutas?.rutas) ? dataRutas.rutas : [];
                    const incRes = Array.isArray(dataInc?.incidencias) ? dataInc.incidencias : [];
                    const pendientesRes = Array.isArray(dataPagos?.pendientes) ? dataPagos.pendientes : [];
                    const validadosRes = Array.isArray(dataPagos?.validados) ? dataPagos.validados : [];
                    const rechazadosRes = Array.isArray(dataPagos?.rechazados) ? dataPagos.rechazados : [];
                    const movsRes = Array.isArray(dataMovs?.movimientos) ? dataMovs.movimientos : [];

                    const ts = Date.now();
                    metaRef.current.cajaAt = ts;
                    metaRef.current.sidebarAt = ts;
                    metaRef.current.sidebarFirma = construirFirmaSidebar(turnoRes, {
                        pendientes: pendientesRes,
                        validados: validadosRes,
                        rechazados: rechazadosRes,
                    });

                    setTurno(turnoRes);
                    setGastos(gastosRes);
                    setChoferes(rutasRes);
                    setIncidencias(incRes);
                    setYapePendientes(pendientesRes);
                    setYapeValidados(validadosRes);
                    setYapeRechazados(rechazadosRes);
                    setMovimientos(movsRes);

                    return {
                        turno: turnoRes,
                        gastos: gastosRes,
                        choferes: rutasRes,
                        incidencias: incRes,
                        yapePendientes: pendientesRes,
                        yapeValidados: validadosRes,
                        yapeRechazados: rechazadosRes,
                        movimientos: movsRes,
                    };
                })
                .catch((err) => {
                    if (!silencioso && userIdRef.current === reqUserId) {
                        toast.error(err?.message || 'No se pudo consultar el estado de Caja.');
                    }
                    return null;
                })
                .finally(() => {
                    if (inflightRef.current.caja === promesa) {
                        inflightRef.current.caja = null;
                    }
                    if (userIdRef.current === reqUserId) {
                        setCargandoCaja(false);
                        setCargandoInicialCaja(false);
                    }
                });

            inflightRef.current.caja = promesa;
            return promesa;
        },
        [token, userIdActual]
    );

    const sincronizarSidebarCaja = useCallback(
        async ({ force = false, soloSiFaltaOExpira = true, ttlMs = CAJA_TTL_MS } = {}) => {
            if (!token || !userIdActual) return null;
            if (inflightRef.current.caja) return inflightRef.current.caja;

            const ultimaSync = Math.max(metaRef.current.sidebarAt, metaRef.current.cajaAt);
            const edad = Date.now() - ultimaSync;
            if (!force && soloSiFaltaOExpira && ultimaSync > 0 && edad < ttlMs) {
                return null;
            }

            if (inflightRef.current.sidebar) {
                return inflightRef.current.sidebar;
            }

            const reqUserId = userIdActual;
            const promesa = Promise.all([
                getPagosDigitalesApi(token).catch(() => null),
                getTurnoActivoApi(token).catch(() => null),
            ])
                .then(([resPagos, resTurno]) => {
                    if (userIdRef.current !== reqUserId) return null;

                    let turnoNext = latestStateRef.current.turno;
                    if (resTurno?.turno) {
                        turnoNext = resTurno.turno;
                        setTurno(resTurno.turno);
                        if (Array.isArray(resTurno.gastos)) {
                            setGastos(resTurno.gastos);
                        }
                    } else if (resTurno) {
                        turnoNext = TURNO_CERRADO_VACIO;
                        setTurno(TURNO_CERRADO_VACIO);
                        setGastos([]);
                    }

                    const pagosNext = resPagos
                        ? {
                              pendientes: Array.isArray(resPagos.pendientes) ? resPagos.pendientes : [],
                              validados: Array.isArray(resPagos.validados) ? resPagos.validados : [],
                              rechazados: Array.isArray(resPagos.rechazados) ? resPagos.rechazados : [],
                          }
                        : null;

                    if (pagosNext) {
                        setYapePendientes(pagosNext.pendientes);
                        setYapeValidados(pagosNext.validados);
                        setYapeRechazados(pagosNext.rechazados);
                    }

                    const firmaNueva = construirFirmaSidebar(turnoNext, pagosNext || {
                        pendientes: latestStateRef.current.yapePendientes,
                        validados: latestStateRef.current.yapeValidados,
                        rechazados: latestStateRef.current.yapeRechazados,
                    });

                    metaRef.current.sidebarAt = Date.now();
                    if (metaRef.current.sidebarFirma && metaRef.current.sidebarFirma !== firmaNueva) {
                        // Algo cambió en BD (p. ej. nuevo pedido Yape o cambio de turno): invalidar snapshot completo
                        metaRef.current.cajaAt = 0;
                        metaRef.current.clientesAt = 0;
                    }
                    metaRef.current.sidebarFirma = firmaNueva;
                    return { turno: turnoNext, pagos: pagosNext };
                })
                .catch(() => null)
                .finally(() => {
                    if (inflightRef.current.sidebar === promesa) {
                        inflightRef.current.sidebar = null;
                    }
                });

            inflightRef.current.sidebar = promesa;
            return promesa;
        },
        [token, userIdActual]
    );

    const cargarClientesCaja = useCallback(
        async ({
            force = false,
            soloSiFaltaOExpira = false,
            silencioso = false,
            ttlMs = CAJA_TTL_MS,
        } = {}) => {
            if (!token || !userIdActual) return null;

            const edad = Date.now() - metaRef.current.clientesAt;
            if (!force) {
                if (soloSiFaltaOExpira && metaRef.current.clientesAt > 0 && edad < ttlMs) {
                    return null;
                }
                if (!soloSiFaltaOExpira && metaRef.current.clientesAt > 0 && edad < MIN_REVALIDATE_MS) {
                    return null;
                }
            }

            if (inflightRef.current.clientes) {
                return inflightRef.current.clientes;
            }

            const esPrimeraCarga = metaRef.current.clientesAt === 0;
            if (!silencioso || esPrimeraCarga) {
                setCargandoClientes(true);
            }

            const reqUserId = userIdActual;
            const promesa = getClientesCajaApi(token)
                .then((data) => {
                    if (userIdRef.current !== reqUserId) return null;
                    const lista = Array.isArray(data?.clientes) ? data.clientes : [];
                    metaRef.current.clientesAt = Date.now();
                    setClientesCaja(lista);
                    return lista;
                })
                .catch((err) => {
                    if (!silencioso && userIdRef.current === reqUserId) {
                        toast.error(err?.message || 'No se pudo cargar el directorio real de clientes.');
                    }
                    return null;
                })
                .finally(() => {
                    if (inflightRef.current.clientes === promesa) {
                        inflightRef.current.clientes = null;
                    }
                    if (userIdRef.current === reqUserId) {
                        setCargandoClientes(false);
                    }
                });

            inflightRef.current.clientes = promesa;
            return promesa;
        },
        [token, userIdActual]
    );

    const aplicarTurnoAbiertoLocal = useCallback((turnoCreado) => {
        if (!turnoCreado) return;
        const ts = Date.now();
        setTurno(turnoCreado);
        setGastos([]);
        metaRef.current.cajaAt = ts;
        metaRef.current.sidebarAt = ts;
        metaRef.current.sidebarFirma = construirFirmaSidebar(turnoCreado, {
            pendientes: latestStateRef.current.yapePendientes,
            validados: latestStateRef.current.yapeValidados,
            rechazados: latestStateRef.current.yapeRechazados,
        });
    }, []);

    const invalidarCacheCaja = useCallback(() => {
        metaRef.current.cajaAt = 0;
        metaRef.current.sidebarAt = 0;
        metaRef.current.clientesAt = 0;
    }, []);

    const prefetchPorRuta = useCallback(
        (ruta) => {
            if (!token || !userIdActual || typeof ruta !== 'string') return;
            if (ruta.startsWith('/planta/caja')) {
                cargarEstadoCaja({ soloSiFaltaOExpira: true, silencioso: true });
            } else if (ruta.startsWith('/planta/clientes')) {
                cargarClientesCaja({ soloSiFaltaOExpira: true, silencioso: true });
            }
        },
        [token, userIdActual, cargarEstadoCaja, cargarClientesCaja]
    );

    // Sincronización periódica y escucha de eventos de otros módulos (Despacho, etc.)
    useEffect(() => {
        if (!token || !userIdActual) return undefined;

        const handleEventoCaja = (event) => {
            if (event?.detail?.origen === 'caja-local') return;
            invalidarCacheCaja();
            sincronizarSidebarCaja({ force: true });
        };

        sincronizarSidebarCaja({ soloSiFaltaOExpira: true });
        const interval = setInterval(() => {
            sincronizarSidebarCaja({ soloSiFaltaOExpira: true });
        }, CAJA_TTL_MS);

        window.addEventListener('starlife_caja_digitales_actualizados', handleEventoCaja);
        window.addEventListener('starlife_caja_updated', handleEventoCaja);
        return () => {
            clearInterval(interval);
            window.removeEventListener('starlife_caja_digitales_actualizados', handleEventoCaja);
            window.removeEventListener('starlife_caja_updated', handleEventoCaja);
        };
    }, [token, userIdActual, invalidarCacheCaja, sincronizarSidebarCaja]);

    const value = useMemo(
        () => ({
            turno,
            setTurno,
            gastos,
            setGastos,
            choferes,
            incidencias,
            yapePendientes,
            yapeValidados,
            yapeRechazados,
            movimientos,
            tabActiva,
            setTabActiva,
            cargandoCaja,
            cargandoInicialCaja,
            clientesCaja,
            cargandoClientes,
            cargarEstadoCaja,
            sincronizarSidebarCaja,
            cargarClientesCaja,
            aplicarTurnoAbiertoLocal,
            invalidarCacheCaja,
            prefetchPorRuta,
        }),
        [
            turno,
            gastos,
            choferes,
            incidencias,
            yapePendientes,
            yapeValidados,
            yapeRechazados,
            movimientos,
            tabActiva,
            cargandoCaja,
            cargandoInicialCaja,
            clientesCaja,
            cargandoClientes,
            cargarEstadoCaja,
            sincronizarSidebarCaja,
            cargarClientesCaja,
            aplicarTurnoAbiertoLocal,
            invalidarCacheCaja,
            prefetchPorRuta,
        ]
    );

    return <CajaDataContext.Provider value={value}>{children}</CajaDataContext.Provider>;
}

export function useCajaData() {
    return useContext(CajaDataContext);
}
