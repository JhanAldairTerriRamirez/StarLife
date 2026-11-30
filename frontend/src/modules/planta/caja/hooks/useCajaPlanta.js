import { useState, useEffect, useMemo, useCallback } from 'react';
import { toast } from 'sonner';
import { useAuth } from '../../../../context/AuthContext';
import {
    getTurnoActivoApi,
    abrirTurnoApi,
    registrarGastoApi,
    anularGastoApi,
    getRutasPendientesApi,
    liquidarRutaApi,
    getIncidenciasApi,
    resolverIncidenciaApi,
} from '../../../../api/caja.api';
import {
    obtenerPedidos,
    validarPagoPedido,
    rechazarPedidoYape,
    esYapePagado,
    esPedidoResuelto,
} from '../../../../utils/mockPedidos';

const TURNO_CERRADO_VACIO = {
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

export function useCajaPlanta() {
    const { token, user } = useAuth();

    // 1. Estado del Turno y Gastos reales desde PostgreSQL
    const [turno, setTurno] = useState(TURNO_CERRADO_VACIO);
    const [gastos, setGastos] = useState([]);
    const [cargando, setCargando] = useState(false);
    const [guardando, setGuardando] = useState(false);

    // 2. Rutas e Incidencias reales (Parte 3) + Pagos (Parte 4)
    const [pedidos, setPedidos] = useState(() => obtenerPedidos());
    const [choferes, setChoferes] = useState([]);
    const [incidencias, setIncidencias] = useState([]);

    const rolUsuario = user?.rol?.nombre_rol || user?.rol || '';
    const puedeResolverIncidencias = ['ADMINISTRADOR', 'SUPERVISOR_PLANTA'].includes(rolUsuario);

    // 3. UI States
    const [tabActiva, setTabActiva] = useState('choferes');
    const [busqueda, setBusqueda] = useState('');
    const [pedidoSeleccionadoId, setPedidoSeleccionadoId] = useState(null);
    const [notificacion, setNotificacion] = useState(null);

    const [modalAperturaOpen, setModalAperturaOpen] = useState(false);
    const [modalGastoOpen, setModalGastoOpen] = useState(false);
    const [modalCierreOpen, setModalCierreOpen] = useState(false);

    const cargarEstadoCaja = useCallback(async () => {
        if (!token) return;
        setCargando(true);
        try {
            const [dataTurno, dataRutas, dataInc] = await Promise.all([
                getTurnoActivoApi(token),
                getRutasPendientesApi(token).catch(() => ({ rutas: [] })),
                getIncidenciasApi(token).catch(() => ({ incidencias: [] })),
            ]);
            setTurno(dataTurno?.turno || TURNO_CERRADO_VACIO);
            setGastos(Array.isArray(dataTurno?.gastos) ? dataTurno.gastos : []);
            setChoferes(Array.isArray(dataRutas?.rutas) ? dataRutas.rutas : []);
            setIncidencias(Array.isArray(dataInc?.incidencias) ? dataInc.incidencias : []);
        } catch (err) {
            toast.error(err.message || 'No se pudo consultar el estado de Caja.');
        } finally {
            setCargando(false);
        }
    }, [token]);

    useEffect(() => {
        cargarEstadoCaja();
    }, [cargarEstadoCaja]);

    useEffect(() => {
        if (!notificacion) return;
        const timer = setTimeout(() => setNotificacion(null), 4500);
        return () => clearTimeout(timer);
    }, [notificacion]);

    // Métricas financieras basadas en BD cuando hay sesión
    const pagosYape = useMemo(
        () => pedidos.filter((p) => p.metodoPago === 'Yape / Transferencia' || p.metodo_pago === 'yape_transferencia'),
        [pedidos]
    );
    const yapePendientes = useMemo(() => pagosYape.filter((p) => !esPedidoResuelto(p)), [pagosYape]);
    const yapeValidados = useMemo(() => pagosYape.filter(esYapePagado), [pagosYape]);

    const digitalVerificadoTotal = useMemo(() => Number(turno.totalDigitalValidado || 0), [turno.totalDigitalValidado]);

    const totalGastosTurno = useMemo(
        () => gastos.filter((g) => !g.anulado).reduce((acc, g) => acc + (Number(g.monto) || 0), 0),
        [gastos]
    );

    const efectivoEnGaveta = useMemo(() => {
        if (turno.estado !== 'ABIERTO') return 0;
        const apertura = Number(turno.montoApertura) || 0;
        const choferesEfectivo = Number(turno.totalEfectivoChoferes) || 0;
        return Math.max(0, apertura + choferesEfectivo - totalGastosTurno);
    }, [turno.estado, turno.montoApertura, turno.totalEfectivoChoferes, totalGastosTurno]);

    const efectivoEnRuta = useMemo(
        () => choferes.filter((ch) => ch.estado === 'EN_RUTA').reduce((acc, ch) => acc + (Number(ch.efectivoRecaudado) || 0), 0),
        [choferes]
    );

    const totalConsolidado = useMemo(() => efectivoEnGaveta + digitalVerificadoTotal, [efectivoEnGaveta, digitalVerificadoTotal]);

    const pedidoSeleccionado = useMemo(() => {
        if (!pedidoSeleccionadoId) return yapePendientes[0] || null;
        return pedidos.find((p) => p.id === pedidoSeleccionadoId || p.codigo === pedidoSeleccionadoId) || null;
    }, [pedidos, pedidoSeleccionadoId, yapePendientes]);

    // Acciones reales Parte 2 (Apertura, Gasto con requestId, Anulación)
    const abrirNuevoTurno = useCallback(
        async (datosApertura) => {
            if (!token) return;
            setGuardando(true);
            try {
                const turnoCreado = await abrirTurnoApi(token, datosApertura);
                setTurno(turnoCreado);
                setGastos([]);
                setModalAperturaOpen(false);
                setNotificacion({
                    tipo: 'exito',
                    titulo: '¡Turno de Caja Abierto!',
                    mensaje: `Caja (${turnoCreado.turno}) aperturada con S/ ${Number(turnoCreado.montoApertura).toFixed(2)}.`,
                });
                toast.success(`Turno abierto con S/ ${Number(turnoCreado.montoApertura).toFixed(2)}.`);
            } catch (err) {
                toast.error(err.message || 'No se pudo abrir el turno de caja.');
                await cargarEstadoCaja();
            } finally {
                setGuardando(false);
            }
        },
        [token, cargarEstadoCaja]
    );

    const registrarNuevoGasto = useCallback(
        async (datosGasto) => {
            if (!token) return;
            setGuardando(true);
            try {
                const res = await registrarGastoApi(token, datosGasto);
                await cargarEstadoCaja();
                setModalGastoOpen(false);
                setNotificacion({
                    tipo: 'alerta',
                    titulo: res?.idempotente ? 'Egreso ya registrado' : 'Egreso Registrado',
                    mensaje: `Se retiraron S/ ${Number(res.gasto.monto).toFixed(2)} de caja chica: ${res.gasto.descripcion}.`,
                });
                toast.info(`Egreso guardado: S/ ${Number(res.gasto.monto).toFixed(2)}`);
            } catch (err) {
                toast.error(err.message || 'No se pudo registrar el gasto operativo.');
                throw err;
            } finally {
                setGuardando(false);
            }
        },
        [token, cargarEstadoCaja]
    );

    const anularGasto = useCallback(
        async (idGasto, motivoAnulacion) => {
            if (!token) return false;
            setGuardando(true);
            try {
                const res = await anularGastoApi(token, idGasto, { motivoAnulacion });
                await cargarEstadoCaja();
                setNotificacion({
                    tipo: 'exito',
                    titulo: 'Gasto Anulado',
                    mensaje: `Se anuló el egreso de S/ ${Number(res.gasto.monto).toFixed(2)}.`,
                });
                toast.success('Gasto operativo anulado.');
                return true;
            } catch (err) {
                toast.error(err.message || 'No se pudo anular el gasto.');
                return false;
            } finally {
                setGuardando(false);
            }
        },
        [token, cargarEstadoCaja]
    );

    // Stubs temporales para Partes 3 y 4 (se conectan a BD en las siguientes partes)
    const validarPago = useCallback((id, codigoOperacion) => {
        try {
            validarPagoPedido(id, codigoOperacion?.trim());
            setPedidos(obtenerPedidos());
        } catch (err) {
            toast.error(err.message || 'Error validando pago.');
        }
    }, []);

    const rechazarPago = useCallback((id, motivo = 'Comprobante no válido') => {
        rechazarPedidoYape(id, motivo);
        setPedidos(obtenerPedidos());
    }, []);

    const liquidarChofer = useCallback(
        async (idHojaRuta, datosLiquidacion) => {
            if (!token) return false;
            setGuardando(true);
            try {
                const res = await liquidarRutaApi(token, idHojaRuta, datosLiquidacion);
                await cargarEstadoCaja();
                const ef = Number(res?.liquidacion?.total_efectivo_rendido ?? datosLiquidacion?.efectivoRendido ?? 0);
                setNotificacion({
                    tipo: (res?.incidencias?.length || 0) > 0 ? 'alerta' : 'exito',
                    titulo: (res?.incidencias?.length || 0) > 0 ? 'Ruta Liquidada con Observaciones' : 'Ruta Liquidada Conforme',
                    mensaje: `Efectivo ingresado a caja: S/ ${ef.toFixed(2)}.`,
                });
                toast.success(`Liquidación guardada: S/ ${ef.toFixed(2)}`);
                return true;
            } catch (err) {
                toast.error(err.message || 'No se pudo liquidar la ruta.');
                return false;
            } finally {
                setGuardando(false);
            }
        },
        [token, cargarEstadoCaja]
    );

    const resolverIncidencia = useCallback(
        async (idIncidencia, payload) => {
            if (!token) return false;
            setGuardando(true);
            try {
                await resolverIncidenciaApi(token, idIncidencia, payload);
                await cargarEstadoCaja();
                setNotificacion({
                    tipo: 'exito',
                    titulo: 'Incidencia Resuelta',
                    mensaje: `Se aplicó "${payload.accionResolucion}" y se actualizó la auditoría.`,
                });
                toast.success('Incidencia resuelta correctamente.');
                return true;
            } catch (err) {
                toast.error(err.message || 'No se pudo resolver la incidencia.');
                return false;
            } finally {
                setGuardando(false);
            }
        },
        [token, cargarEstadoCaja]
    );

    const cerrarTurnoConArqueo = useCallback(() => {
        toast.info('El cierre de caja con arqueo en BD se habilitará en la Parte 4.');
    }, []);

    return {
        cajeroNombre: user?.nombre_completo || user?.nombre || 'Cajero',
        puedeResolverIncidencias,
        turno,
        pedidos,
        gastos,
        choferes,
        incidencias,
        cargando,
        guardando,
        tabActiva,
        setTabActiva,
        busqueda,
        setBusqueda,
        notificacion,
        setNotificacion,
        efectivoEnGaveta,
        digitalVerificadoTotal,
        efectivoEnRuta,
        totalConsolidado,
        totalGastosTurno,
        yapePendientes,
        yapeValidados,
        pedidoSeleccionado,
        setPedidoSeleccionadoId,
        modalAperturaOpen,
        setModalAperturaOpen,
        modalGastoOpen,
        setModalGastoOpen,
        modalCierreOpen,
        setModalCierreOpen,
        abrirNuevoTurno,
        validarPago,
        rechazarPago,
        liquidarChofer,
        resolverIncidencia,
        registrarNuevoGasto,
        anularGasto,
        cerrarTurnoConArqueo,
        recargarCaja: cargarEstadoCaja,
    };
}
