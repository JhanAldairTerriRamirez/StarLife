import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useAuth } from '../../../../context/AuthContext';
import {
    getPedidosPendientesValidacionApi,
    getPedidosValidadosApi,
    validarPagoPlantaApi,
    rechazarPagoPlantaApi
} from '../../../../api/pedidos.api';
import {
    getTurnoActivoApi,
    abrirTurnoApi,
    registrarGastoApi,
    anularGastoApi,
    getRutasPendientesApi,
    liquidarRutaApi,
    cerrarTurnoApi,
    getMovimientosApi,
} from '../../../../api/caja.api';

// ─── Helpers de estado para datos de la API ──────────────────────────────────
function esDigitalValidado(pedido) {
    return pedido?.estadoPago === 'Validado';
}
function esDigitalPendiente(pedido) {
    return pedido && pedido.estadoPago !== 'Validado' && pedido.estadoPago !== 'Rechazado';
}

export function useCajaPlanta() {
    const { token, user } = useAuth();

    // Turno y egresos reales; nunca se hidratan de localStorage.
    const SIN_TURNO={id:'SIN TURNO',estado:'CERRADO',cajero:user?.nombre_completo || 'Sesión de caja',montoApertura:0,fechaApertura:'-',horaApertura:'-'};
    const [turnoReal,setTurnoReal]=useState(null);
    const turno=turnoReal || SIN_TURNO;
    const [gastos,setGastos]=useState([]);
    const [loadingCaja,setLoadingCaja]=useState(true);
    const [errorCaja,setErrorCaja]=useState(null);
    const [guardandoCaja,setGuardandoCaja]=useState(false);
    const cajaOcupada=useRef(false);
    const cargarCaja=useCallback(async()=>{
        if (!token){setTurnoReal(null);setGastos([]);setErrorCaja('Debes iniciar sesión como cajero.');setLoadingCaja(false);return;}
        setLoadingCaja(true);
        try {
            const data=await getTurnoActivoApi(token);
            setTurnoReal(data.turno || null);
            setGastos(data.gastos || []);
            setErrorCaja(null);
        } catch(e){setTurnoReal(null);setGastos([]);setErrorCaja(e.message || 'No se pudo cargar caja.');}
        finally{setLoadingCaja(false);}
    },[token]);
    useEffect(()=>{cargarCaja();},[cargarCaja]);

    // 2. Pagos Digitales — datos REALES desde la API
    const [pedidosDigitalesPendientes, setPedidosDigitalesPendientes] = useState([]);
    const [pedidosDigitalesValidados, setPedidosDigitalesValidados] = useState([]);
    const [loadingDigitales, setLoadingDigitales] = useState(false);
    const [errorDigitales, setErrorDigitales] = useState(null);
    const [loadingValidar, setLoadingValidar] = useState(false);
    const [loadingRechazar, setLoadingRechazar] = useState(false);
    // Bloqueo sincrónico para evitar doble envío antes de que React renderice loading.
    const mutacionEnCurso = useRef(false);

    // ─── FASE B: Rutas de choferes (datos REALES desde hoja_ruta) ────────────
    const [rutas, setRutas] = useState([]);
    const [loadingRutas, setLoadingRutas] = useState(false);
    const [errorRutas, setErrorRutas] = useState(null);
    const [loadingLiquidar, setLoadingLiquidar] = useState(false);

    // ─── FASE D: Movimientos del turno ────────────────────────────────────────
    const [movimientos, setMovimientos] = useState([]);
    const [loadingMovimientos, setLoadingMovimientos] = useState(false);

    // 4. UI States (Filtros, Búsqueda, Modales, Toasts)
    const [tabActiva, setTabActiva] = useState('digitales'); // 'digitales' | 'choferes' | 'gastos' | 'historial'
    const [busqueda, setBusqueda] = useState('');
    const [pedidoSeleccionadoId, setPedidoSeleccionadoId] = useState(null);
    const [notificacion, setNotificacion] = useState(null);

    // Estados de Modales
    const [modalAperturaOpen, setModalAperturaOpen] = useState(false);
    const [modalGastoOpen, setModalGastoOpen] = useState(false);
    const [modalCierreOpen, setModalCierreOpen] = useState(false);

    // ─── Carga de rutas de choferes (hoja_ruta real) ──────────────────────────
    const cargarRutas = useCallback(async () => {
        if (!token) { setRutas([]); return; }
        setLoadingRutas(true); setErrorRutas(null);
        try {
            const data = await getRutasPendientesApi(token);
            setRutas(data?.rutas || []);
        } catch (e) {
            setErrorRutas(e.message || 'No se pudieron cargar las rutas.');
            setRutas([]);
        } finally { setLoadingRutas(false); }
    }, [token]);
    useEffect(() => { cargarRutas(); }, [cargarRutas]);

    // ─── Carga de movimientos del turno (historial real) ──────────────────────
    const cargarMovimientos = useCallback(async () => {
        if (!token) { setMovimientos([]); return; }
        setLoadingMovimientos(true);
        try {
            const data = await getMovimientosApi(token);
            setMovimientos(data?.movimientos || []);
        } catch (e) {
            setMovimientos([]);
        } finally { setLoadingMovimientos(false); }
    }, [token]);
    useEffect(() => { cargarMovimientos(); }, [cargarMovimientos]);

    // ─── Carga de pagos digitales desde la API ────────────────────────────────
    const cargarDigitales = useCallback(async () => {
        if (!token) {
            setPedidosDigitalesPendientes([]);
            setPedidosDigitalesValidados([]);
            setLoadingDigitales(false);
            setErrorDigitales('Sin sesión activa. Inicia sesión para ver los pagos digitales.');
            return;
        }
        setLoadingDigitales(true);
        setErrorDigitales(null);
        try {
            const [pendientes, validados] = await Promise.allSettled([
                getPedidosPendientesValidacionApi(token),
                getPedidosValidadosApi(token)
            ]);
            if (pendientes.status === 'fulfilled') {
                setPedidosDigitalesPendientes(pendientes.value.data?.pedidos || []);
            } else {
                setPedidosDigitalesPendientes([]);
            }
            if (validados.status === 'fulfilled') {
                setPedidosDigitalesValidados(validados.value.data?.pedidos || []);
            } else {
                setPedidosDigitalesValidados([]);
            }
            if (pendientes.status === 'rejected' || validados.status === 'rejected') {
                const err = pendientes.status === 'rejected' ? pendientes.reason : validados.reason;
                setErrorDigitales(err?.status === 401 || err?.status === 403
                    ? 'Sesión expirada o sin permisos de caja. Inicia sesión con un usuario autorizado.'
                    : err?.name === 'TimeoutError'
                        ? 'El servidor tardó más de 20 segundos en responder. Intenta actualizar la bandeja.'
                        : err?.message || 'No se pudo cargar una de las listas de pagos.');
            }
        } catch (err) {
            const status = err.status;
            if (status === 401 || status === 403) {
                setErrorDigitales('Sesión expirada o sin permisos. Vuelve a iniciar sesión.');
            } else {
                setErrorDigitales(err.message || 'No se pudo conectar con el servidor.');
            }
        } finally {
            setLoadingDigitales(false);
        }
    }, [token]);

    // Cargar al montar y cuando cambia el token
    useEffect(() => {
        cargarDigitales();
    }, [cargarDigitales]);

    // Auto-cierre de toasts
    useEffect(() => {
        if (!notificacion) return;
        const timer = setTimeout(() => setNotificacion(null), 4500);
        return () => clearTimeout(timer);
    }, [notificacion]);

    // ==========================================
    // Cálculos y Métricas Financieras
    // ==========================================

    // Pendientes y validados digitales provienen de la API (no de mocks)
    const yapePendientes = pedidosDigitalesPendientes;
    const yapeValidados = pedidosDigitalesValidados;

    const digitalVerificadoTotal = useMemo(() => {
        if (turnoReal) {
            return Number(turnoReal.totalDigitalValidado) || 0;
        }
        return 0;
    }, [turnoReal]);

    // Total de egresos de caja chica
    const totalGastosTurno = useMemo(() => {
        return gastos.reduce((acc, g) => acc + (Number(g.monto) || 0), 0);
    }, [gastos]);

    // Efectivo entregado en caja por choferes ya liquidados
    const efectivoChoferesLiquidados = useMemo(() => {
        return rutas
            .filter((r) => r.estado === 'LIQUIDADO' || r.liquidado)
            .reduce((acc, r) => acc + (Number(r.efectivoRecaudado) || 0), 0);
    }, [rutas]);

    // Efectivo en posesión de choferes aún en ruta
    const efectivoEnRuta = useMemo(() => {
        return rutas
            .filter((r) => r.estado !== 'LIQUIDADO' && !r.liquidado)
            .reduce((acc, r) => acc + (Number(r.efectivoRecaudado) || 0), 0);
    }, [rutas]);

    // Efectivo en gaveta = Apertura + cobros en efectivo liquidados de choferes - egresos
    const efectivoEnGaveta = useMemo(() => {
        if (!turnoReal) return 0;
        const apertura = Number(turnoReal.montoApertura) || 0;
        const cobrosChoferes = Number(turnoReal.totalEfectivoChoferes) || 0;
        return Math.max(0, apertura + cobrosChoferes - totalGastosTurno);
    }, [turnoReal, totalGastosTurno]);

    // Total General de Dinero Acreditado (Gaveta + Digitales en Cuenta)
    const totalConsolidado = useMemo(() => {
        return efectivoEnGaveta + digitalVerificadoTotal;
    }, [efectivoEnGaveta, digitalVerificadoTotal]);

    // Seleccionar automáticamente el primer pedido pendiente si no hay ninguno seleccionado
    useEffect(() => {
        if (!pedidoSeleccionadoId && yapePendientes.length > 0) {
            setPedidoSeleccionadoId(yapePendientes[0].id || yapePendientes[0].codigo);
        }
    }, [pedidoSeleccionadoId, yapePendientes]);

    // Si el pedido dejó de estar en ambas listas tras una actualización, liberar la selección.
    useEffect(() => {
        if (pedidoSeleccionadoId != null &&
            ![...yapePendientes, ...yapeValidados].some(p => p.id === pedidoSeleccionadoId || p.codigo === pedidoSeleccionadoId)) {
            setPedidoSeleccionadoId(null);
        }
    }, [pedidoSeleccionadoId, yapePendientes, yapeValidados]);

    // Pedido activo en Split-View — busca primero en pendientes, luego en validados
    const pedidoSeleccionado = useMemo(() => {
        if (!pedidoSeleccionadoId) return yapePendientes[0] || null;
        const todosDigitales = [...yapePendientes, ...yapeValidados];
        return todosDigitales.find((p) => p.id === pedidoSeleccionadoId || p.codigo === pedidoSeleccionadoId) || null;
    }, [yapePendientes, yapeValidados, pedidoSeleccionadoId]);

    // ==========================================
    // Acciones del Turno y Operación
    // ==========================================
    const abrirNuevoTurno = useCallback(async(montoApertura, turnoSeleccionado) => {
        if (cajaOcupada.current || loadingCaja || turnoReal || !token) return false;
        cajaOcupada.current=true;setGuardandoCaja(true);
        try {
            await abrirTurnoApi(token,{montoApertura,turno:turnoSeleccionado});
            await cargarCaja();
            setModalAperturaOpen(false);
            setNotificacion({tipo:'exito',titulo:'Turno abierto',mensaje:'La apertura quedó registrada en PostgreSQL.'});
            return true;
        } catch(e){setNotificacion({tipo:'error',titulo:'No se pudo abrir caja',mensaje:e.message});return false;}
        finally{cajaOcupada.current=false;setGuardandoCaja(false);}
    },[token,turnoReal,loadingCaja,cargarCaja]);

    const validarPago = useCallback(async (id, codigoOperacion) => {
        if (mutacionEnCurso.current) return false;
        const ped = yapePendientes.find((p) => p.id === id || p.codigo === id);
        if (!ped || !token) return false;

        mutacionEnCurso.current = true;
        setLoadingValidar(true);
        try {
            const idNumerico = typeof ped.id === 'number' ? ped.id : parseInt(ped.id, 10);
            await validarPagoPlantaApi(token, idNumerico, {
                codigoOperacion: codigoOperacion?.trim() || undefined
            });

            setNotificacion({
                tipo: 'exito',
                titulo: 'Comprobante Validado',
                mensaje: `Pedido ${ped.codigo} de ${ped.negocio || 'Cliente'} validado y liberado para reparto.`
            });

            // Actualizar la bandeja, el turno y movimientos, y pasar al siguiente pendiente
            await Promise.all([cargarDigitales(), cargarCaja(), cargarMovimientos()]);
            // Sincronizar el contador lateral solo tras una mutación confirmada.
            window.dispatchEvent(new Event('starlife_caja_digitales_actualizados'));

            const restantes = yapePendientes.filter((p) => p.id !== id && p.codigo !== id);
            if (restantes.length > 0) {
                setPedidoSeleccionadoId(restantes[0].id || restantes[0].codigo);
            } else {
                setPedidoSeleccionadoId(null);
            }
            return true;
        } catch (err) {
            setNotificacion({
                tipo: 'error',
                titulo: 'Error al Validar',
                mensaje: err.message || 'No se pudo validar el comprobante. Inténtalo de nuevo.'
            });
            return false;
        } finally {
            mutacionEnCurso.current = false;
            setLoadingValidar(false);
        }
    }, [token, yapePendientes, cargarDigitales, cargarCaja, cargarMovimientos]);

    const rechazarPago = useCallback(async (id, motivo) => {
        if (mutacionEnCurso.current) return false;
        const ped = yapePendientes.find((p) => p.id === id || p.codigo === id);
        if (!ped || !token) return false;

        const motivoFinal = (motivo || '').trim();
        if (!motivoFinal || motivoFinal.length < 3) {
            setNotificacion({
                tipo: 'error',
                titulo: 'Motivo requerido',
                mensaje: 'Debes escribir un motivo de al menos 3 caracteres para rechazar el comprobante.'
            });
            return false;
        }

        mutacionEnCurso.current = true;
        setLoadingRechazar(true);
        try {
            const idNumerico = typeof ped.id === 'number' ? ped.id : parseInt(ped.id, 10);
            await rechazarPagoPlantaApi(token, idNumerico, { motivo: motivoFinal });

            setNotificacion({
                tipo: 'alerta',
                titulo: 'Comprobante Rechazado',
                mensaje: `El comprobante del pedido ${ped.codigo} fue rechazado. El cliente puede presentar uno nuevo.`
            });

            // Actualizar la bandeja y pasar al siguiente
            await cargarDigitales();
            // Sincronizar el contador lateral solo tras una mutación confirmada.
            window.dispatchEvent(new Event('starlife_caja_digitales_actualizados'));

            const restantes = yapePendientes.filter((p) => p.id !== id && p.codigo !== id);
            if (restantes.length > 0) {
                setPedidoSeleccionadoId(restantes[0].id || restantes[0].codigo);
            } else {
                setPedidoSeleccionadoId(null);
            }
            return true;
        } catch (err) {
            setNotificacion({
                tipo: 'error',
                titulo: 'Error al Rechazar',
                mensaje: err.message || 'No se pudo rechazar el comprobante. Inténtalo de nuevo.'
            });
            return false;
        } finally {
            mutacionEnCurso.current = false;
            setLoadingRechazar(false);
        }
    }, [token, yapePendientes, cargarDigitales]);

    const liquidarChofer = useCallback(async (idHojaRuta, efectivoRendido, observaciones) => {
        if (mutacionEnCurso.current || !token) return false;
        if (turno.estado !== 'ABIERTO') {
            setNotificacion({
                tipo: 'alerta',
                titulo: 'Caja sin turno',
                mensaje: 'Es necesario abrir un turno real de caja antes de liquidar rutas.'
            });
            return false;
        }
        mutacionEnCurso.current = true;
        setLoadingLiquidar(true);
        try {
            const payload = {};
            if (efectivoRendido != null && String(efectivoRendido).trim() !== '') {
                payload.efectivoRendido = String(efectivoRendido).trim();
            }
            if (observaciones && observaciones.trim()) {
                payload.observaciones = observaciones.trim();
            }
            const data = await liquidarRutaApi(token, idHojaRuta, payload);
            setNotificacion({
                tipo: data?.estadoLiquidacion === 'Observada' ? 'alerta' : 'exito',
                titulo: data?.estadoLiquidacion === 'Observada' ? 'Chofer Liquidado con Observación' : 'Chofer Liquidado',
                mensaje: `S/ ${(data?.efectivoIngresado || 0).toFixed(2)} ingresados a la gaveta de planta.`,
            });
            await Promise.all([cargarRutas(), cargarCaja(), cargarMovimientos()]);
            return true;
        } catch (e) {
            setNotificacion({ tipo: 'error', titulo: 'Error al Liquidar', mensaje: e.message });
            return false;
        } finally {
            mutacionEnCurso.current = false;
            setLoadingLiquidar(false);
        }
    }, [token, turno.estado, cargarRutas, cargarCaja, cargarMovimientos]);

    const registrarNuevoGasto = useCallback(async (datosGasto) => {
        if (cajaOcupada.current || loadingCaja || !turnoReal || !token) return false;
        cajaOcupada.current = true; setGuardandoCaja(true);
        try {
            await registrarGastoApi(token, datosGasto);
            await Promise.all([cargarCaja(), cargarMovimientos()]);
            setModalGastoOpen(false);
            setNotificacion({ tipo: 'exito', titulo: 'Egreso registrado', mensaje: 'El gasto fue guardado en PostgreSQL.' });
            return true;
        } catch (e) {
            setNotificacion({ tipo: 'error', titulo: 'No se pudo registrar el egreso', mensaje: e.message });
            return false;
        } finally { cajaOcupada.current = false; setGuardandoCaja(false); }
    }, [token, turnoReal, loadingCaja, cargarCaja, cargarMovimientos]);

    const anularGastoExistente = useCallback(async (idGasto, motivo) => {
        if (cajaOcupada.current || loadingCaja || !turnoReal || !token) return false;
        cajaOcupada.current = true; setGuardandoCaja(true);
        try {
            await anularGastoApi(token, idGasto, { motivo });
            await Promise.all([cargarCaja(), cargarMovimientos()]);
            setNotificacion({ tipo: 'alerta', titulo: 'Egreso anulado', mensaje: 'El monto fue revertido en el turno actual con registro de motivo.' });
            return true;
        } catch (e) {
            setNotificacion({ tipo: 'error', titulo: 'No se pudo anular el gasto', mensaje: e.message });
            return false;
        } finally { cajaOcupada.current = false; setGuardandoCaja(false); }
    }, [token, turnoReal, loadingCaja, cargarCaja, cargarMovimientos]);

    // ─── FASE C: Cierre real con arqueo auditable ────────────────────────────
    const cerrarTurnoConArqueo = useCallback(async (datosArqueo) => {
        if (cajaOcupada.current || !turnoReal || !token) return false;
        cajaOcupada.current = true; setGuardandoCaja(true);
        try {
            const montoContado = Number(datosArqueo?.totalContado);
            if (!Number.isFinite(montoContado) || montoContado < 0) throw new Error('Monto contado inválido.');
            const obs = String(datosArqueo?.observaciones || '').trim();
            const data = await cerrarTurnoApi(token, { montoContado: montoContado.toFixed(2), observaciones: obs });
            setModalCierreOpen(false);
            setNotificacion({
                tipo: Math.abs(data?.diferencia || 0) < 0.01 ? 'exito' : 'alerta',
                titulo: data?.estadoCajaDb === 'Descuadrada' ? 'Turno Cerrado con Descuadre' : 'Turno Cerrado',
                mensaje: `Arqueo finalizado (${data?.estadoCajaDb || 'Cerrada'}). Diferencia: S/ ${(data?.diferencia || 0).toFixed(2)}.`,
            });
            await Promise.all([cargarCaja(), cargarMovimientos()]);
            return true;
        } catch (e) {
            setNotificacion({ tipo: 'error', titulo: 'No se pudo cerrar el turno', mensaje: e.message });
            return false;
        } finally { cajaOcupada.current = false; setGuardandoCaja(false); }
    }, [token, turnoReal, cargarCaja, cargarMovimientos]);

    return {
        // Estado
        turno,
        loadingCaja, errorCaja, guardandoCaja, cargarCaja,
        pedidos: pedidosDigitalesPendientes, // compatibilidad legado
        gastos,
        // Choferes: hojas de ruta reales desde PostgreSQL
        choferes: rutas,
        rutasReales: rutas,
        loadingRutas, errorRutas, cargarRutas,
        loadingLiquidar,
        // Movimientos reales del turno
        movimientos, loadingMovimientos, cargarMovimientos,
        tabActiva,
        setTabActiva,
        busqueda,
        setBusqueda,
        notificacion,
        setNotificacion,
        // Métricas
        efectivoEnGaveta,
        digitalVerificadoTotal,
        efectivoEnRuta,
        totalConsolidado,
        totalGastosTurno,
        // Split-View Digitales
        yapePendientes,
        yapeValidados,
        pedidoSeleccionado,
        setPedidoSeleccionadoId,
        // Estados de carga y error (pestaña digitales)
        loadingDigitales,
        loadingValidar,
        loadingRechazar,
        errorDigitales,
        cargarDigitales,
        // Modales
        modalAperturaOpen,
        setModalAperturaOpen,
        modalGastoOpen,
        setModalGastoOpen,
        modalCierreOpen,
        setModalCierreOpen,
        // Acciones
        abrirNuevoTurno,
        validarPago,
        rechazarPago,
        liquidarChofer,
        registrarNuevoGasto,
        anularGastoExistente,
        cerrarTurnoConArqueo,
    };
}
