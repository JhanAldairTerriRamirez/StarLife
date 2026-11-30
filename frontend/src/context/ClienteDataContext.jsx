import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
    getContextoClienteApi,
    getResumenPanelApi,
    getTodosMisPedidosApi
} from '../api/pedidos.api';
import { useAuth } from './AuthContext';
import { TARIFAS_STARLIFE, normalizarTarifasBackend } from '../utils/clienteUtils';

const ClienteDataContext = createContext(null);

const PREFETCH_TTL_MS = 15000;
const MIN_REVALIDATE_MS = 2000;

function extraerSaldoCliente(cliente) {
    if (!cliente) return null;
    const raw = cliente.saldo_recargas_bonificacion ?? cliente.saldoRecargasBonificacion;
    return raw === undefined || raw === null ? null : Math.max(0, Math.trunc(Number(raw) || 0));
}

export function ClienteDataProvider({ children }) {
    const { token, user } = useAuth();
    const userIdActual = user?.id_usuario ?? null;

    const [resumenPanel, setResumenPanel] = useState(null);
    const [contextoCliente, setContextoCliente] = useState(null);
    const [todosPedidos, setTodosPedidos] = useState(null);

    const [cargandoResumen, setCargandoResumen] = useState(false);
    const [cargandoContexto, setCargandoContexto] = useState(false);
    const [cargandoHistorial, setCargandoHistorial] = useState(false);
    const [errorHistorial, setErrorHistorial] = useState('');
    const [saldoCompartido, setSaldoCompartido] = useState(null);

    // Marca de frescura y deduplicación de peticiones en vuelo
    const metaRef = useRef({
        userId: null,
        resumenAt: 0,
        contextoAt: 0,
        historialAt: 0
    });
    const inflightRef = useRef({
        resumen: null,
        contexto: null,
        historial: null
    });
    const warmupDoneRef = useRef(false);

    // Limpiar caché al cerrar sesión o cambiar de cuenta
    useEffect(() => {
        if (!token || metaRef.current.userId !== userIdActual) {
            metaRef.current = {
                userId: token ? userIdActual : null,
                resumenAt: 0,
                contextoAt: 0,
                historialAt: 0
            };
            inflightRef.current = { resumen: null, contexto: null, historial: null };
            warmupDoneRef.current = false;
            setResumenPanel(null);
            setContextoCliente(null);
            setTodosPedidos(null);
            setSaldoCompartido(null);
            setCargandoResumen(false);
            setCargandoContexto(false);
            setCargandoHistorial(false);
            setErrorHistorial('');
        }
    }, [token, userIdActual]);

    const cargarResumenPanel = useCallback(async ({ force = false, soloSiFaltaOExpira = false, ttlMs = PREFETCH_TTL_MS } = {}) => {
        if (!token || !userIdActual) return null;
        const ahora = Date.now();
        const edad = ahora - metaRef.current.resumenAt;

        if (!force) {
            if (soloSiFaltaOExpira && metaRef.current.resumenAt > 0 && edad < ttlMs) {
                return null;
            }
            if (!soloSiFaltaOExpira && metaRef.current.resumenAt > 0 && edad < MIN_REVALIDATE_MS) {
                return null;
            }
        }

        if (inflightRef.current.resumen) {
            return inflightRef.current.resumen;
        }

        const esPrimeraCarga = metaRef.current.resumenAt === 0;
        if (esPrimeraCarga) setCargandoResumen(true);

        const reqUserId = userIdActual;
        const promesa = getResumenPanelApi(token, { limit: 10 })
            .then((res) => {
                if (metaRef.current.userId !== reqUserId) return null;
                const d = res?.data;
                if (!d) return null;

                const tarifasNorm = d.tarifas ? normalizarTarifasBackend(d.tarifas) : TARIFAS_STARLIFE;
                const saldoRes = Number(d.saldoRecargasBonificacion ?? 0);
                const payload = {
                    pedidoActivo: d.pedidoActivo || null,
                    otrosPedidosCount: Number(d.otrosPedidosEnCursoCount || 0),
                    historial: Array.isArray(d.historial) ? d.historial : [],
                    tarifas: tarifasNorm,
                    saldoBonificacion: saldoRes
                };
                const ts = Date.now();
                metaRef.current.resumenAt = ts;
                setSaldoCompartido(saldoRes);
                setResumenPanel(payload);
                return payload;
            })
            .catch((err) => {
                console.error('[ClienteData] Error cargando resumen del panel:', err);
                return null;
            })
            .finally(() => {
                if (inflightRef.current.resumen === promesa) {
                    inflightRef.current.resumen = null;
                }
                if (metaRef.current.userId === reqUserId) {
                    setCargandoResumen(false);
                }
            });

        inflightRef.current.resumen = promesa;
        return promesa;
    }, [token, userIdActual]);

    const cargarContextoCliente = useCallback(async ({ force = false, soloSiFaltaOExpira = false, ttlMs = PREFETCH_TTL_MS } = {}) => {
        if (!token || !userIdActual) return null;
        const ahora = Date.now();
        const edad = ahora - metaRef.current.contextoAt;

        if (!force) {
            if (soloSiFaltaOExpira && metaRef.current.contextoAt > 0 && edad < ttlMs) {
                return null;
            }
            if (!soloSiFaltaOExpira && metaRef.current.contextoAt > 0 && edad < MIN_REVALIDATE_MS) {
                return null;
            }
        }

        if (inflightRef.current.contexto) {
            return inflightRef.current.contexto;
        }

        const esPrimeraCarga = metaRef.current.contextoAt === 0;
        if (esPrimeraCarga) setCargandoContexto(true);

        const reqUserId = userIdActual;
        const promesa = getContextoClienteApi(token)
            .then((res) => {
                if (metaRef.current.userId !== reqUserId) return null;
                const d = res?.data;
                if (!d) return null;

                const tarifasNorm = d.tarifas ? normalizarTarifasBackend(d.tarifas) : TARIFAS_STARLIFE;
                const saldoRes = Number(d.cliente?.saldo_recargas_bonificacion ?? 0);
                const payload = {
                    ...d,
                    tarifas: tarifasNorm,
                    saldoBonificacion: saldoRes
                };
                const ts = Date.now();
                metaRef.current.contextoAt = ts;
                setSaldoCompartido(saldoRes);
                setContextoCliente(payload);
                return payload;
            })
            .catch((err) => {
                console.warn('[ClienteData] Error cargando contexto del cliente:', err?.message || err);
                return null;
            })
            .finally(() => {
                if (inflightRef.current.contexto === promesa) {
                    inflightRef.current.contexto = null;
                }
                if (metaRef.current.userId === reqUserId) {
                    setCargandoContexto(false);
                }
            });

        inflightRef.current.contexto = promesa;
        return promesa;
    }, [token, userIdActual]);

    const cargarTodosPedidos = useCallback(async ({ force = false, soloSiFaltaOExpira = false, ttlMs = PREFETCH_TTL_MS } = {}) => {
        if (!token || !userIdActual) return null;
        const ahora = Date.now();
        const edad = ahora - metaRef.current.historialAt;

        if (!force) {
            if (soloSiFaltaOExpira && metaRef.current.historialAt > 0 && edad < ttlMs) {
                return null;
            }
            if (!soloSiFaltaOExpira && metaRef.current.historialAt > 0 && edad < MIN_REVALIDATE_MS) {
                return null;
            }
        }

        if (inflightRef.current.historial) {
            return inflightRef.current.historial;
        }

        const esPrimeraCarga = metaRef.current.historialAt === 0;
        if (esPrimeraCarga) setCargandoHistorial(true);
        setErrorHistorial('');

        const reqUserId = userIdActual;
        const promesa = getTodosMisPedidosApi(token)
            .then((res) => {
                if (metaRef.current.userId !== reqUserId) return null;
                const lista = Array.isArray(res?.data) ? res.data : [];
                metaRef.current.historialAt = Date.now();
                setTodosPedidos(lista);
                return lista;
            })
            .catch((err) => {
                if (metaRef.current.userId === reqUserId) {
                    setErrorHistorial(err?.message || 'No se pudo cargar tu historial de pedidos.');
                }
                return null;
            })
            .finally(() => {
                if (inflightRef.current.historial === promesa) {
                    inflightRef.current.historial = null;
                }
                if (metaRef.current.userId === reqUserId) {
                    setCargandoHistorial(false);
                }
            });

        inflightRef.current.historial = promesa;
        return promesa;
    }, [token, userIdActual]);

    // Prefetch por intención (hover/focus en navegación o CTAs)
    const prefetchPorRuta = useCallback((ruta) => {
        if (!token || !userIdActual) return;
        if (ruta === '/cliente' || ruta === '/cliente/') {
            cargarResumenPanel({ soloSiFaltaOExpira: true });
        } else if (ruta.startsWith('/cliente/nuevo-pedido')) {
            cargarContextoCliente({ soloSiFaltaOExpira: true });
        } else if (ruta.startsWith('/cliente/historial')) {
            cargarTodosPedidos({ soloSiFaltaOExpira: true });
        }
    }, [token, userIdActual, cargarResumenPanel, cargarContextoCliente, cargarTodosPedidos]);

    // Calentamiento ligero en tiempo inactivo tras cargar Inicio (sin sobrecargar el arranque)
    useEffect(() => {
        if (!token || !resumenPanel || contextoCliente || warmupDoneRef.current) return undefined;
        warmupDoneRef.current = true;

        if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
            const idleId = window.requestIdleCallback(() => {
                cargarContextoCliente({ soloSiFaltaOExpira: true });
            }, { timeout: 1200 });
            return () => window.cancelIdleCallback?.(idleId);
        }

        const timer = setTimeout(() => {
            cargarContextoCliente({ soloSiFaltaOExpira: true });
        }, 350);
        return () => clearTimeout(timer);
    }, [token, resumenPanel, contextoCliente, cargarContextoCliente]);

    // Sincronización optimista al crear pedido
    const registrarPedidoCreadoLocal = useCallback((pedidoCreado, nuevoSaldo) => {
        if (typeof nuevoSaldo === 'number' && !Number.isNaN(nuevoSaldo)) {
            setSaldoCompartido(nuevoSaldo);
        }
        setResumenPanel((prev) => ({
            pedidoActivo: pedidoCreado || prev?.pedidoActivo || null,
            otrosPedidosCount: prev?.otrosPedidosCount || 0,
            historial: prev?.historial || [],
            tarifas: prev?.tarifas || TARIFAS_STARLIFE,
            saldoBonificacion: typeof nuevoSaldo === 'number' ? nuevoSaldo : (prev?.saldoBonificacion ?? 0)
        }));
        if (typeof nuevoSaldo === 'number') {
            setContextoCliente((prev) => prev ? {
                ...prev,
                saldoBonificacion: nuevoSaldo,
                cliente: prev.cliente ? { ...prev.cliente, saldo_recargas_bonificacion: nuevoSaldo } : prev.cliente
            } : prev);
        }
    }, []);

    // Invalidar todo al crear/cancelar/actualizar comprobante y refrescar vistas cacheadas
    const invalidarYRecargar = useCallback(() => {
        if (!token || !userIdActual) return;
        metaRef.current.resumenAt = 0;
        metaRef.current.contextoAt = 0;
        metaRef.current.historialAt = 0;

        if (resumenPanel !== null) cargarResumenPanel({ force: true });
        if (contextoCliente !== null) cargarContextoCliente({ force: true });
        if (todosPedidos !== null) cargarTodosPedidos({ force: true });
    }, [token, userIdActual, resumenPanel, contextoCliente, todosPedidos, cargarResumenPanel, cargarContextoCliente, cargarTodosPedidos]);

    useEffect(() => {
        const handlePedidosActualizados = () => {
            invalidarYRecargar();
        };
        window.addEventListener('starlife_pedidos_updated', handlePedidosActualizados);
        return () => window.removeEventListener('starlife_pedidos_updated', handlePedidosActualizados);
    }, [invalidarYRecargar]);

    // Valores compartidos consolidados para hidratación inmediata entre pestañas
    const saldoBonificacionCompartido = useMemo(() => {
        if (saldoCompartido !== null) return saldoCompartido;
        if (contextoCliente) return Number(contextoCliente.saldoBonificacion ?? 0);
        if (resumenPanel) return Number(resumenPanel.saldoBonificacion ?? 0);
        const dePerfil = extraerSaldoCliente(user?.cliente);
        return dePerfil ?? 0;
    }, [saldoCompartido, contextoCliente, resumenPanel, user]);

    const tarifasCompartidas = useMemo(() => {
        return contextoCliente?.tarifas || resumenPanel?.tarifas || TARIFAS_STARLIFE;
    }, [contextoCliente, resumenPanel]);

    const value = useMemo(() => ({
        resumenPanel,
        contextoCliente,
        todosPedidos,
        cargandoResumen,
        cargandoContexto,
        cargandoHistorial,
        errorHistorial,
        saldoBonificacionCompartido,
        tarifasCompartidas,
        cargarResumenPanel,
        cargarContextoCliente,
        cargarTodosPedidos,
        prefetchPorRuta,
        registrarPedidoCreadoLocal,
        invalidarYRecargar
    }), [
        resumenPanel,
        contextoCliente,
        todosPedidos,
        cargandoResumen,
        cargandoContexto,
        cargandoHistorial,
        errorHistorial,
        saldoBonificacionCompartido,
        tarifasCompartidas,
        cargarResumenPanel,
        cargarContextoCliente,
        cargarTodosPedidos,
        prefetchPorRuta,
        registrarPedidoCreadoLocal,
        invalidarYRecargar
    ]);

    return (
        <ClienteDataContext.Provider value={value}>
            {children}
        </ClienteDataContext.Provider>
    );
}

export function useClienteData() {
    return useContext(ClienteDataContext);
}
