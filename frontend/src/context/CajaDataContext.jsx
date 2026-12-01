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
import { getDespachoContextoApi } from '../api/logistica.api';
import { getResumenReportesApi } from '../api/reportes.api';
import { getEstadoInventarioApi } from '../api/inventario.api';
import { normalizarMovimientoInventario } from '../modules/planta/inventario/utils/inventarioHelpers';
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

const DESPACHO_CONTEXTO_VACIO = {
    fechaHoyPeru: '',
    vehiculos: [],
    choferes: [],
    pedidosDisponibles: [],
    rutas: [],
};

const INVENTARIO_ESTADO_VACIO = {
    stock: null,
    movimientos: [],
    mermas: [],
    cuadres: [],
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
    const [cargandoInicialClientes, setCargandoInicialClientes] = useState(() => Boolean(token));

    // Contexto persistente de Despacho
    const [contextoDespacho, setContextoDespacho] = useState(DESPACHO_CONTEXTO_VACIO);
    const [cargandoDespacho, setCargandoDespacho] = useState(false);
    const [cargandoInicialDespacho, setCargandoInicialDespacho] = useState(() => Boolean(token));
    const [errorDespacho, setErrorDespacho] = useState(null);

    // Reportes persistentes por periodo ('hoy' | 'semana' | 'mes' | 'todo')
    const [reportesPorPeriodo, setReportesPorPeriodo] = useState({});
    const [cargandoReportes, setCargandoReportes] = useState(false);
    const [cargandoInicialReportes, setCargandoInicialReportes] = useState(() => Boolean(token));
    const [errorReportes, setErrorReportes] = useState(null);

    // Estado persistente de Control de Inventario
    const [estadoInventario, setEstadoInventario] = useState(INVENTARIO_ESTADO_VACIO);
    const [cargandoInventario, setCargandoInventario] = useState(false);
    const [cargandoInicialInventario, setCargandoInicialInventario] = useState(() => Boolean(token));
    const [errorInventario, setErrorInventario] = useState(null);

    // Estados de carga de Caja
    const [cargandoCaja, setCargandoCaja] = useState(false);
    const [cargandoInicialCaja, setCargandoInicialCaja] = useState(() => Boolean(token));

    const metaRef = useRef({
        userId: userIdActual,
        cajaAt: 0,
        sidebarAt: 0,
        clientesAt: 0,
        despachoAt: 0,
        inventarioAt: 0,
        reportesAt: {},
        sidebarFirma: '',
    });
    const inflightRef = useRef({
        caja: null,
        sidebar: null,
        clientes: null,
        despacho: null,
        inventario: null,
        reportes: {},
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
                despachoAt: 0,
                inventarioAt: 0,
                reportesAt: {},
                sidebarFirma: '',
            };
            inflightRef.current = {
                caja: null,
                sidebar: null,
                clientes: null,
                despacho: null,
                inventario: null,
                reportes: {},
            };
            setTurno(TURNO_CERRADO_VACIO);
            setGastos([]);
            setChoferes([]);
            setIncidencias([]);
            setYapePendientes([]);
            setYapeValidados([]);
            setYapeRechazados([]);
            setMovimientos([]);
            setClientesCaja([]);
            setContextoDespacho(DESPACHO_CONTEXTO_VACIO);
            setEstadoInventario(INVENTARIO_ESTADO_VACIO);
            setReportesPorPeriodo({});
            setErrorDespacho(null);
            setErrorInventario(null);
            setErrorReportes(null);
            setTabActiva('digitales');
            setCargandoCaja(false);
            setCargandoClientes(false);
            setCargandoDespacho(false);
            setCargandoInventario(false);
            setCargandoReportes(false);
            const haySesion = Boolean(token && userIdActual);
            setCargandoInicialCaja(haySesion);
            setCargandoInicialClientes(haySesion);
            setCargandoInicialDespacho(haySesion);
            setCargandoInicialInventario(haySesion);
            setCargandoInicialReportes(haySesion);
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
                        // Algo cambió en BD: invalidar cachés dependientes
                        metaRef.current.cajaAt = 0;
                        metaRef.current.clientesAt = 0;
                        metaRef.current.despachoAt = 0;
                        metaRef.current.reportesAt = {};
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
            if (!token || !userIdActual) {
                setCargandoInicialClientes(false);
                return null;
            }

            const edad = Date.now() - metaRef.current.clientesAt;
            if (!force) {
                if (soloSiFaltaOExpira && metaRef.current.clientesAt > 0 && edad < ttlMs) {
                    setCargandoInicialClientes(false);
                    return null;
                }
                if (!soloSiFaltaOExpira && metaRef.current.clientesAt > 0 && edad < MIN_REVALIDATE_MS) {
                    setCargandoInicialClientes(false);
                    return null;
                }
            }

            if (inflightRef.current.clientes) {
                return inflightRef.current.clientes;
            }

            const esPrimeraCarga = metaRef.current.clientesAt === 0;
            if (esPrimeraCarga) setCargandoInicialClientes(true);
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
                        setCargandoInicialClientes(false);
                    }
                });

            inflightRef.current.clientes = promesa;
            return promesa;
        },
        [token, userIdActual]
    );

    const cargarContextoDespacho = useCallback(
        async ({
            force = false,
            soloSiFaltaOExpira = false,
            silencioso = false,
            ttlMs = CAJA_TTL_MS,
        } = {}) => {
            if (!token || !userIdActual) {
                setCargandoInicialDespacho(false);
                return null;
            }

            const edad = Date.now() - metaRef.current.despachoAt;
            if (!force) {
                if (soloSiFaltaOExpira && metaRef.current.despachoAt > 0 && edad < ttlMs) {
                    setCargandoInicialDespacho(false);
                    return null;
                }
                if (!soloSiFaltaOExpira && metaRef.current.despachoAt > 0 && edad < MIN_REVALIDATE_MS) {
                    setCargandoInicialDespacho(false);
                    return null;
                }
            }

            if (inflightRef.current.despacho) {
                return inflightRef.current.despacho;
            }

            const esPrimeraCarga = metaRef.current.despachoAt === 0;
            if (esPrimeraCarga) setCargandoInicialDespacho(true);
            if (!silencioso || esPrimeraCarga) setCargandoDespacho(true);
            setErrorDespacho(null);

            const reqUserId = userIdActual;
            const promesa = getDespachoContextoApi(token)
                .then((resp) => {
                    if (userIdRef.current !== reqUserId) return null;
                    const data = resp?.data || {};
                    const nextCtx = {
                        fechaHoyPeru: data.fechaHoyPeru || '',
                        vehiculos: Array.isArray(data.vehiculos) ? data.vehiculos : [],
                        choferes: Array.isArray(data.choferes) ? data.choferes : [],
                        pedidosDisponibles: Array.isArray(data.pedidosDisponibles) ? data.pedidosDisponibles : [],
                        rutas: Array.isArray(data.rutas) ? data.rutas : [],
                    };
                    metaRef.current.despachoAt = Date.now();
                    setContextoDespacho(nextCtx);
                    return nextCtx;
                })
                .catch((err) => {
                    if (userIdRef.current === reqUserId && !silencioso) {
                        setErrorDespacho(err?.message || 'No se pudo cargar el contexto real de Despacho.');
                    }
                    return null;
                })
                .finally(() => {
                    if (inflightRef.current.despacho === promesa) {
                        inflightRef.current.despacho = null;
                    }
                    if (userIdRef.current === reqUserId) {
                        setCargandoDespacho(false);
                        setCargandoInicialDespacho(false);
                    }
                });

            inflightRef.current.despacho = promesa;
            return promesa;
        },
        [token, userIdActual]
    );

    const cargarReportePeriodo = useCallback(
        async (
            periodoClave = 'mes',
            { force = false, soloSiFaltaOExpira = false, silencioso = false, ttlMs = CAJA_TTL_MS } = {}
        ) => {
            if (!token || !userIdActual) {
                setCargandoInicialReportes(false);
                return null;
            }

            const clave = String(periodoClave || 'mes').toLowerCase();
            const fetchedAt = metaRef.current.reportesAt?.[clave] || 0;
            const edad = Date.now() - fetchedAt;

            if (!force) {
                if (soloSiFaltaOExpira && fetchedAt > 0 && edad < ttlMs) {
                    setCargandoInicialReportes(false);
                    return null;
                }
                if (!soloSiFaltaOExpira && fetchedAt > 0 && edad < MIN_REVALIDATE_MS) {
                    setCargandoInicialReportes(false);
                    return null;
                }
            }

            if (inflightRef.current.reportes[clave]) {
                return inflightRef.current.reportes[clave];
            }

            const tieneAlgunReporte = Object.keys(metaRef.current.reportesAt || {}).length > 0;
            if (!tieneAlgunReporte) setCargandoInicialReportes(true);
            if (!silencioso || !tieneAlgunReporte) setCargandoReportes(true);
            setErrorReportes(null);

            const reqUserId = userIdActual;
            const promesa = getResumenReportesApi(token, clave)
                .then((data) => {
                    if (userIdRef.current !== reqUserId) return null;
                    metaRef.current.reportesAt[clave] = Date.now();
                    setReportesPorPeriodo((prev) => ({
                        ...prev,
                        [clave]: data,
                    }));
                    return data;
                })
                .catch((err) => {
                    if (userIdRef.current === reqUserId && !silencioso) {
                        setErrorReportes(err?.message || 'No se pudo cargar el reporte real.');
                    }
                    return null;
                })
                .finally(() => {
                    if (inflightRef.current.reportes[clave] === promesa) {
                        delete inflightRef.current.reportes[clave];
                    }
                    if (userIdRef.current === reqUserId) {
                        setCargandoReportes(false);
                        setCargandoInicialReportes(false);
                    }
                });

            inflightRef.current.reportes[clave] = promesa;
            return promesa;
        },
        [token, userIdActual]
    );

    const cargarEstadoInventario = useCallback(
        async ({
            force = false,
            soloSiFaltaOExpira = false,
            silencioso = false,
            ttlMs = CAJA_TTL_MS,
        } = {}) => {
            if (!token || !userIdActual) {
                setCargandoInicialInventario(false);
                return null;
            }

            const edad = Date.now() - metaRef.current.inventarioAt;
            if (!force) {
                if (soloSiFaltaOExpira && metaRef.current.inventarioAt > 0 && edad < ttlMs) {
                    setCargandoInicialInventario(false);
                    return null;
                }
                if (!soloSiFaltaOExpira && metaRef.current.inventarioAt > 0 && edad < MIN_REVALIDATE_MS) {
                    setCargandoInicialInventario(false);
                    return null;
                }
            }

            if (inflightRef.current.inventario) {
                return inflightRef.current.inventario;
            }

            const esPrimeraCarga = metaRef.current.inventarioAt === 0;
            if (esPrimeraCarga) setCargandoInicialInventario(true);
            if (!silencioso || esPrimeraCarga) setCargandoInventario(true);
            setErrorInventario(null);

            const reqUserId = userIdActual;
            const promesa = getEstadoInventarioApi(token)
                .then((resp) => {
                    if (userIdRef.current !== reqUserId) return null;
                    const data = resp?.data || {};
                    const nextInv = {
                        stock: data.stock || null,
                        movimientos: Array.isArray(data.movimientos)
                            ? data.movimientos.map(normalizarMovimientoInventario).filter(Boolean)
                            : [],
                        mermas: Array.isArray(data.mermas) ? data.mermas : [],
                        cuadres: Array.isArray(data.cuadres) ? data.cuadres : [],
                    };
                    metaRef.current.inventarioAt = Date.now();
                    setEstadoInventario(nextInv);
                    return nextInv;
                })
                .catch((err) => {
                    if (userIdRef.current === reqUserId && !silencioso) {
                        setErrorInventario(err?.message || 'No se pudo cargar el inventario desde el servidor.');
                    }
                    return null;
                })
                .finally(() => {
                    if (inflightRef.current.inventario === promesa) {
                        inflightRef.current.inventario = null;
                    }
                    if (userIdRef.current === reqUserId) {
                        setCargandoInventario(false);
                        setCargandoInicialInventario(false);
                    }
                });

            inflightRef.current.inventario = promesa;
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
        metaRef.current.reportesAt = {};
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
        metaRef.current.despachoAt = 0;
        metaRef.current.inventarioAt = 0;
        metaRef.current.reportesAt = {};
    }, []);

    const prefetchPorRuta = useCallback(
        (ruta) => {
            if (!token || !userIdActual || typeof ruta !== 'string') return;
            if (ruta.startsWith('/planta/caja')) {
                cargarEstadoCaja({ soloSiFaltaOExpira: true, silencioso: true });
            } else if (ruta.startsWith('/planta/inventario')) {
                cargarEstadoInventario({ soloSiFaltaOExpira: true, silencioso: true });
            } else if (ruta.startsWith('/planta/clientes')) {
                cargarClientesCaja({ soloSiFaltaOExpira: true, silencioso: true });
            } else if (ruta.startsWith('/planta/despacho')) {
                cargarContextoDespacho({ soloSiFaltaOExpira: true, silencioso: true });
            } else if (ruta.startsWith('/planta/reportes')) {
                cargarReportePeriodo('mes', { soloSiFaltaOExpira: true, silencioso: true });
            }
        },
        [token, userIdActual, cargarEstadoCaja, cargarEstadoInventario, cargarClientesCaja, cargarContextoDespacho, cargarReportePeriodo]
    );

    // Sincronización periódica y escucha de eventos de otros módulos
    useEffect(() => {
        if (!token || !userIdActual) return undefined;

        const handleEventoCaja = (event) => {
            const origen = event?.detail?.origen;
            if (origen === 'caja-local') {
                metaRef.current.clientesAt = 0;
                metaRef.current.despachoAt = 0;
                metaRef.current.inventarioAt = 0;
                metaRef.current.reportesAt = {};
                return;
            }
            if (origen === 'despacho') {
                metaRef.current.cajaAt = 0;
                metaRef.current.sidebarAt = 0;
                metaRef.current.clientesAt = 0;
                metaRef.current.inventarioAt = 0;
                metaRef.current.reportesAt = {};
                sincronizarSidebarCaja({ force: true });
                return;
            }
            if (origen === 'inventario-local') {
                metaRef.current.despachoAt = 0;
                metaRef.current.reportesAt = {};
                return;
            }
            invalidarCacheCaja();
            sincronizarSidebarCaja({ force: true });
        };

        sincronizarSidebarCaja({ soloSiFaltaOExpira: true });
        const interval = setInterval(() => {
            sincronizarSidebarCaja({ soloSiFaltaOExpira: true });
        }, CAJA_TTL_MS);

        window.addEventListener('starlife_caja_digitales_actualizados', handleEventoCaja);
        window.addEventListener('starlife_caja_updated', handleEventoCaja);
        window.addEventListener('starlife_inventario_updated', handleEventoCaja);
        return () => {
            clearInterval(interval);
            window.removeEventListener('starlife_caja_digitales_actualizados', handleEventoCaja);
            window.removeEventListener('starlife_caja_updated', handleEventoCaja);
            window.removeEventListener('starlife_inventario_updated', handleEventoCaja);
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
            cargandoInicialClientes,
            contextoDespacho,
            cargandoDespacho,
            cargandoInicialDespacho,
            errorDespacho,
            estadoInventario,
            cargandoInventario,
            cargandoInicialInventario,
            errorInventario,
            reportesPorPeriodo,
            cargandoReportes,
            cargandoInicialReportes,
            errorReportes,
            cargarEstadoCaja,
            sincronizarSidebarCaja,
            cargarClientesCaja,
            cargarContextoDespacho,
            cargarEstadoInventario,
            cargarReportePeriodo,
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
            cargandoInicialClientes,
            contextoDespacho,
            cargandoDespacho,
            cargandoInicialDespacho,
            errorDespacho,
            estadoInventario,
            cargandoInventario,
            cargandoInicialInventario,
            errorInventario,
            reportesPorPeriodo,
            cargandoReportes,
            cargandoInicialReportes,
            errorReportes,
            cargarEstadoCaja,
            sincronizarSidebarCaja,
            cargarClientesCaja,
            cargarContextoDespacho,
            cargarEstadoInventario,
            cargarReportePeriodo,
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
