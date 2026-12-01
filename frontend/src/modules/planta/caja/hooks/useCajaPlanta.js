import { useState, useEffect, useMemo, useCallback } from 'react';
import { toast } from 'sonner';
import { useAuth } from '../../../../context/AuthContext';
import { useCajaData, TURNO_CERRADO_VACIO } from '../../../../context/CajaDataContext';
import {
    abrirTurnoApi,
    cerrarTurnoApi,
    registrarGastoApi,
    anularGastoApi,
    liquidarRutaApi,
    resolverIncidenciaApi,
    validarPagoDigitalApi,
    rechazarPagoDigitalApi,
} from '../../../../api/caja.api';

export function useCajaPlanta() {
    const { token, user } = useAuth();
    const cajaData = useCajaData();

    if (!cajaData) {
        throw new Error('useCajaPlanta debe ejecutarse dentro de CajaDataProvider.');
    }

    const {
        turno = TURNO_CERRADO_VACIO,
        gastos,
        choferes,
        incidencias,
        yapePendientes,
        yapeValidados,
        yapeRechazados,
        movimientos,
        tabActiva,
        setTabActiva,
        cargandoCaja: cargando,
        cargandoInicialCaja: cargandoInicial,
        cargarEstadoCaja,
        aplicarTurnoAbiertoLocal,
    } = cajaData;

    const [guardando, setGuardando] = useState(false);

    // UI local transitoria de la vista
    const [busqueda, setBusqueda] = useState('');
    const [pedidoSeleccionadoId, setPedidoSeleccionadoId] = useState(null);
    const [notificacion, setNotificacion] = useState(null);

    const [modalAperturaOpen, setModalAperturaOpen] = useState(false);
    const [modalGastoOpen, setModalGastoOpen] = useState(false);
    const [modalCierreOpen, setModalCierreOpen] = useState(false);

    const rolUsuario = user?.rol?.nombre_rol || user?.rol || '';
    const puedeResolverIncidencias = ['ADMINISTRADOR', 'SUPERVISOR_PLANTA'].includes(rolUsuario);

    const notificarLayoutCaja = useCallback(() => {
        if (typeof window === 'undefined') return;
        const opts = { detail: { origen: 'caja-local' } };
        window.dispatchEvent(new CustomEvent('starlife_caja_updated', opts));
        window.dispatchEvent(new CustomEvent('starlife_caja_digitales_actualizados', opts));
    }, []);

    useEffect(() => {
        cargarEstadoCaja({ soloSiFaltaOExpira: true, silencioso: true });
    }, [cargarEstadoCaja]);

    useEffect(() => {
        if (!notificacion) return;
        const timer = setTimeout(() => setNotificacion(null), 4500);
        return () => clearTimeout(timer);
    }, [notificacion]);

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

    const todosPagosDigitales = useMemo(() => [...yapePendientes, ...yapeValidados], [yapePendientes, yapeValidados]);
    const pedidoSeleccionado = useMemo(() => {
        if (!pedidoSeleccionadoId) return yapePendientes[0] || yapeValidados[0] || null;
        return todosPagosDigitales.find((p) => p.id === pedidoSeleccionadoId || p.codigo === pedidoSeleccionadoId) || yapePendientes[0] || null;
    }, [todosPagosDigitales, pedidoSeleccionadoId, yapePendientes, yapeValidados]);

    // Acciones reales Parte 2 (Apertura, Gasto con requestId, Anulación)
    const abrirNuevoTurno = useCallback(
        async (datosApertura) => {
            if (!token) return;
            setGuardando(true);
            try {
                const res = await abrirTurnoApi(token, datosApertura);
                const turnoCreado = res?.turno ?? res;
                aplicarTurnoAbiertoLocal(turnoCreado);
                setModalAperturaOpen(false);
                notificarLayoutCaja();
                setNotificacion({
                    tipo: 'exito',
                    titulo: 'Caja abierta',
                    mensaje: 'Ya se abrió la caja correctamente.',
                });
                toast.success('Caja abierta correctamente.');
            } catch (err) {
                toast.error(err.message || 'No se pudo abrir el turno de caja.');
                await cargarEstadoCaja({ force: true });
            } finally {
                setGuardando(false);
            }
        },
        [token, aplicarTurnoAbiertoLocal, cargarEstadoCaja, notificarLayoutCaja]
    );

    const registrarNuevoGasto = useCallback(
        async (datosGasto) => {
            if (!token) return;
            setGuardando(true);
            try {
                const res = await registrarGastoApi(token, datosGasto);
                await cargarEstadoCaja({ force: true });
                notificarLayoutCaja();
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
        [token, cargarEstadoCaja, notificarLayoutCaja]
    );

    const anularGasto = useCallback(
        async (idGasto, motivoAnulacion) => {
            if (!token) return false;
            setGuardando(true);
            try {
                const res = await anularGastoApi(token, idGasto, { motivoAnulacion });
                await cargarEstadoCaja({ force: true });
                notificarLayoutCaja();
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
        [token, cargarEstadoCaja, notificarLayoutCaja]
    );

    const validarPago = useCallback(
        async (idPago, codigoOperacion) => {
            if (!token) return false;
            setGuardando(true);
            try {
                await validarPagoDigitalApi(token, idPago, { codigoOperacion });
                await cargarEstadoCaja({ force: true });
                notificarLayoutCaja();
                setNotificacion({
                    tipo: 'exito',
                    titulo: 'Comprobante Validado',
                    mensaje: `Pago digital validado con OP #${codigoOperacion}. Sumado a recaudación digital del turno.`,
                });
                toast.success(`Pago validado (OP #${codigoOperacion})`);
                setPedidoSeleccionadoId(null);
                return true;
            } catch (err) {
                toast.error(err.message || 'No se pudo validar el pago digital.');
                throw err;
            } finally {
                setGuardando(false);
            }
        },
        [token, cargarEstadoCaja, notificarLayoutCaja]
    );

    const rechazarPago = useCallback(
        async (idPago, motivo = 'Comprobante no válido') => {
            if (!token) return false;
            setGuardando(true);
            try {
                await rechazarPagoDigitalApi(token, idPago, { motivo });
                await cargarEstadoCaja({ force: true });
                notificarLayoutCaja();
                setNotificacion({
                    tipo: 'error',
                    titulo: 'Comprobante Rechazado',
                    mensaje: `Pago rechazado: ${motivo}.`,
                });
                toast.error(`Comprobante rechazado: ${motivo}`);
                setPedidoSeleccionadoId(null);
                return true;
            } catch (err) {
                toast.error(err.message || 'No se pudo rechazar el comprobante.');
                return false;
            } finally {
                setGuardando(false);
            }
        },
        [token, cargarEstadoCaja, notificarLayoutCaja]
    );

    const liquidarChofer = useCallback(
        async (idHojaRuta, datosLiquidacion) => {
            if (!token) return false;
            setGuardando(true);
            try {
                const res = await liquidarRutaApi(token, idHojaRuta, datosLiquidacion);
                await cargarEstadoCaja({ force: true });
                notificarLayoutCaja();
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
        [token, cargarEstadoCaja, notificarLayoutCaja]
    );

    const resolverIncidencia = useCallback(
        async (idIncidencia, payload) => {
            if (!token) return false;
            setGuardando(true);
            try {
                await resolverIncidenciaApi(token, idIncidencia, payload);
                await cargarEstadoCaja({ force: true });
                notificarLayoutCaja();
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
        [token, cargarEstadoCaja, notificarLayoutCaja]
    );

    const cerrarTurnoConArqueo = useCallback(
        async (datosArqueo) => {
            if (!token) return;
            setGuardando(true);
            try {
                const res = await cerrarTurnoApi(token, {
                    montoContado: Number(datosArqueo.totalContado || 0).toFixed(2),
                    observaciones: datosArqueo.observaciones || '',
                });
                await cargarEstadoCaja({ force: true });
                notificarLayoutCaja();
                setModalCierreOpen(false);
                setNotificacion({
                    tipo: Math.abs(res.diferencia) < 0.01 ? 'exito' : 'alerta',
                    titulo: `Turno Cerrado (${res.estadoCaja})`,
                    mensaje: `Arqueo finalizado. Contado: S/ ${res.montoContado.toFixed(2)} · Diferencia: S/ ${res.diferencia.toFixed(2)}.`,
                });
                toast.success(`Caja cerrada (${res.estadoCaja}).`);
            } catch (err) {
                toast.error(err.message || 'No se pudo cerrar el turno de caja.');
            } finally {
                setGuardando(false);
            }
        },
        [token, cargarEstadoCaja, notificarLayoutCaja]
    );

    return {
        cajeroNombre: user?.nombre_completo || user?.nombre || 'Cajero',
        puedeResolverIncidencias,
        turno,
        pedidos: todosPagosDigitales,
        gastos,
        choferes,
        incidencias,
        movimientos,
        cargando,
        cargandoInicial,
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
        yapeRechazados,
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
        recargarCaja: () => cargarEstadoCaja({ force: true }),
    };
}
