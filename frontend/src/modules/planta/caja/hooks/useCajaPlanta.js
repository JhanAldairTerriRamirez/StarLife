import { useState, useEffect, useMemo, useCallback } from 'react';
import { toast } from 'sonner';
import {
    obtenerPedidos,
    validarPagoPedido,
    rechazarPedidoYape,
    esYapePagado,
    esPedidoResuelto,
    obtenerGastos,
    guardarGasto,
    eliminarGasto
} from '../../../../utils/mockPedidos';

const TURNO_STORAGE_KEY = 'starlife_caja_turno_activo';
const HISTORIAL_CIERRES_KEY = 'starlife_caja_historial_cierres';
const CHOFERES_STORAGE_KEY = 'starlife_caja_choferes';

const CHOFERES_INICIALES = [
    {
        id: 'ch-1',
        nombre: 'Carlos Mendoza',
        unidad: 'Camioneta H2B-814 (Unidad 01)',
        ruta: 'Ruta Comercial Chimbote Centro & Malecón',
        pedidosEntregados: 8,
        efectivoRecaudado: 480.00,
        envasesEntregados: 48,
        envasesRecogidos: 46,
        envasesPendientes: 2,
        estado: 'EN_RUTA' // 'EN_RUTA' | 'LIQUIDADO'
    },
    {
        id: 'ch-2',
        nombre: 'Raúl Silva',
        unidad: 'Furgón T4K-921 (Unidad 02)',
        ruta: 'Ruta Nuevo Chimbote & Buenos Aires',
        pedidosEntregados: 6,
        efectivoRecaudado: 360.00,
        envasesEntregados: 36,
        envasesRecogidos: 36,
        envasesPendientes: 0,
        estado: 'EN_RUTA'
    }
];

export function useCajaPlanta() {
    // 1. Estado del Turno de Caja (Apertura / Cierre)
    const [turno, setTurno] = useState(() => {
        try {
            const guardado = localStorage.getItem(TURNO_STORAGE_KEY);
            if (guardado) return JSON.parse(guardado);
        } catch (e) {
            console.error('Error cargando turno:', e);
        }
        return {
            id: 'TURNO-001',
            estado: 'ABIERTO', // 'ABIERTO' | 'CERRADO'
            cajero: 'Marcos Benites (Cajero Principal)',
            horaApertura: '07:30 AM',
            fechaApertura: new Date().toLocaleDateString('es-PE'),
            montoApertura: 150.00 // Sencillo inicial
        };
    });

    // 2. Pedidos y Operaciones
    const [pedidos, setPedidos] = useState(() => obtenerPedidos());
    const [gastos, setGastos] = useState(() => obtenerGastos());
    const [choferes, setChoferes] = useState(() => {
        try {
            const guardado = localStorage.getItem(CHOFERES_STORAGE_KEY);
            if (guardado) return JSON.parse(guardado);
        } catch (e) {
            console.error('Error cargando choferes:', e);
        }
        return CHOFERES_INICIALES;
    });

    // 3. UI States (Filtros, Búsqueda, Modales, Toasts)
    const [tabActiva, setTabActiva] = useState('digitales'); // 'digitales' | 'choferes' | 'gastos' | 'historial'
    const [busqueda, setBusqueda] = useState('');
    const [pedidoSeleccionadoId, setPedidoSeleccionadoId] = useState(null);
    const [notificacion, setNotificacion] = useState(null);

    // Estados de Modales
    const [modalAperturaOpen, setModalAperturaOpen] = useState(false);
    const [modalGastoOpen, setModalGastoOpen] = useState(false);
    const [modalCierreOpen, setModalCierreOpen] = useState(false);

    // Persistencia del turno
    useEffect(() => {
        try {
            localStorage.setItem(TURNO_STORAGE_KEY, JSON.stringify(turno));
        } catch (e) {
            console.error(e);
        }
    }, [turno]);

    // Persistencia de choferes
    useEffect(() => {
        try {
            localStorage.setItem(CHOFERES_STORAGE_KEY, JSON.stringify(choferes));
        } catch (e) {
            console.error(e);
        }
    }, [choferes]);

    // Escucha de eventos de almacenamiento
    useEffect(() => {
        const syncData = () => {
            setPedidos(obtenerPedidos());
            setGastos(obtenerGastos());
        };
        window.addEventListener('starlife_pedidos_updated', syncData);
        window.addEventListener('starlife_gastos_updated', syncData);
        window.addEventListener('storage', syncData);
        return () => {
            window.removeEventListener('starlife_pedidos_updated', syncData);
            window.removeEventListener('starlife_gastos_updated', syncData);
            window.removeEventListener('storage', syncData);
        };
    }, []);

    // Auto-cierre de toasts
    useEffect(() => {
        if (!notificacion) return;
        const timer = setTimeout(() => setNotificacion(null), 4500);
        return () => clearTimeout(timer);
    }, [notificacion]);

    // ==========================================
    // Cálculos y Métricas Financieras
    // ==========================================
    const pagosYape = useMemo(() => {
        return pedidos.filter((p) => p.metodoPago === 'Yape / Transferencia' || p.metodo_pago === 'yape_transferencia');
    }, [pedidos]);

    const yapePendientes = useMemo(() => {
        return pagosYape.filter((p) => !esPedidoResuelto(p));
    }, [pagosYape]);

    const yapeValidados = useMemo(() => {
        return pagosYape.filter(esYapePagado);
    }, [pagosYape]);

    const digitalVerificadoTotal = useMemo(() => {
        return yapeValidados.reduce((acc, p) => acc + (Number(p.total) || 0), 0);
    }, [yapeValidados]);

    // Total de egresos de caja chica
    const totalGastosTurno = useMemo(() => {
        return gastos.reduce((acc, g) => acc + (Number(g.monto) || 0), 0);
    }, [gastos]);

    // Efectivo entregado en caja por choferes ya liquidados
    const efectivoChoferesLiquidados = useMemo(() => {
        return choferes
            .filter((ch) => ch.estado === 'LIQUIDADO')
            .reduce((acc, ch) => acc + (Number(ch.efectivoRecaudado) || 0), 0);
    }, [choferes]);

    // Efectivo en posesión de choferes aún en ruta
    const efectivoEnRuta = useMemo(() => {
        return choferes
            .filter((ch) => ch.estado === 'EN_RUTA')
            .reduce((acc, ch) => acc + (Number(ch.efectivoRecaudado) || 0), 0);
    }, [choferes]);

    // Efectivo Físico Teórico que DEBE haber en la gaveta de planta
    const efectivoEnGaveta = useMemo(() => {
        const apertura = Number(turno.montoApertura) || 0;
        return Math.max(0, apertura + efectivoChoferesLiquidados - totalGastosTurno);
    }, [turno.montoApertura, efectivoChoferesLiquidados, totalGastosTurno]);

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

    // Pedido activo en Split-View
    const pedidoSeleccionado = useMemo(() => {
        if (!pedidoSeleccionadoId) return yapePendientes[0] || null;
        return pedidos.find((p) => p.id === pedidoSeleccionadoId || p.codigo === pedidoSeleccionadoId) || null;
    }, [pedidos, pedidoSeleccionadoId, yapePendientes]);

    // ==========================================
    // Acciones del Turno y Operación
    // ==========================================
    const abrirNuevoTurno = useCallback((montoApertura, nombreCajero) => {
        const nuevo = {
            id: `TURNO-${Date.now().toString().slice(-4)}`,
            estado: 'ABIERTO',
            cajero: nombreCajero || 'Cajero de Turno',
            horaApertura: new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }),
            fechaApertura: new Date().toLocaleDateString('es-PE'),
            montoApertura: Number(montoApertura) || 0
        };
        setTurno(nuevo);
        // Resetear choferes al abrir nuevo turno
        setChoferes(CHOFERES_INICIALES);
        setModalAperturaOpen(false);
        setNotificacion({
            tipo: 'exito',
            titulo: '¡Turno de Caja Abierto!',
            mensaje: `Caja aperturada con S/ ${(Number(montoApertura) || 0).toFixed(2)} de fondo base.`
        });
        toast.success(`Turno abierto con S/ ${(Number(montoApertura) || 0).toFixed(2)} de fondo base.`);
    }, []);

    const validarPago = useCallback((id, codigoOperacion) => {
        const ped = pedidos.find((p) => p.id === id || p.codigo === id);
        if (!ped) return;

        const opFinal = codigoOperacion?.trim() || `OP-${Math.floor(100000 + Math.random() * 900000)}`;
        validarPagoPedido(id, opFinal);
        setPedidos(obtenerPedidos());

        setNotificacion({
            tipo: 'exito',
            titulo: 'Comprobante Validado',
            mensaje: `Pedido ${ped.codigo} de ${ped.negocio || 'Cliente'} validado con OP #${opFinal}.`
        });
        toast.success(`Pedido ${ped.codigo} validado (OP #${opFinal})`);

        // Pasar al siguiente pendiente automáticamente
        const restantes = yapePendientes.filter((p) => (p.id !== id && p.codigo !== id));
        if (restantes.length > 0) {
            setPedidoSeleccionadoId(restantes[0].id || restantes[0].codigo);
        } else {
            setPedidoSeleccionadoId(null);
        }
    }, [pedidos, yapePendientes]);

    const rechazarPago = useCallback((id, motivo = 'Comprobante no válido o ilegible') => {
        const ped = pedidos.find((p) => p.id === id || p.codigo === id);
        if (!ped) return;

        rechazarPedidoYape(id, motivo);
        setPedidos(obtenerPedidos());

        setNotificacion({
            tipo: 'error',
            titulo: 'Pedido Rechazado',
            mensaje: `El pedido ${ped.codigo} ha sido cancelado (${motivo}).`
        });
        toast.error(`Pedido ${ped.codigo} rechazado: ${motivo}`);

        const restantes = yapePendientes.filter((p) => (p.id !== id && p.codigo !== id));
        if (restantes.length > 0) {
            setPedidoSeleccionadoId(restantes[0].id || restantes[0].codigo);
        } else {
            setPedidoSeleccionadoId(null);
        }
    }, [pedidos, yapePendientes]);

    const liquidarChofer = useCallback((choferId) => {
        setChoferes((prev) =>
            prev.map((ch) => (ch.id === choferId ? { ...ch, estado: 'LIQUIDADO' } : ch))
        );
        const ch = choferes.find((c) => c.id === choferId);
        setNotificacion({
            tipo: 'exito',
            titulo: 'Chofer Liquidado Conforme',
            mensaje: `Se ingresaron S/ ${(ch?.efectivoRecaudado || 0).toFixed(2)} en efectivo a la gaveta de planta.`
        });
        toast.success(`Liquidación registrada: S/ ${(ch?.efectivoRecaudado || 0).toFixed(2)}`);
    }, [choferes]);

    const registrarNuevoGasto = useCallback((datosGasto) => {
        guardarGasto(datosGasto);
        setGastos(obtenerGastos());
        setModalGastoOpen(false);
        setNotificacion({
            tipo: 'alerta',
            titulo: 'Egreso Registrado',
            mensaje: `Se retiraron S/ ${(Number(datosGasto.monto) || 0).toFixed(2)} de caja chica: ${datosGasto.descripcion}.`
        });
        toast.info(`Egreso registrado: S/ ${(Number(datosGasto.monto) || 0).toFixed(2)} (${datosGasto.descripcion})`);
    }, []);

    const cerrarTurnoConArqueo = useCallback((datosArqueo) => {
        const registroCierre = {
            id: `CIERRE-${Date.now()}`,
            turnoId: turno.id,
            fechaCierre: new Date().toLocaleDateString('es-PE'),
            horaCierre: new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }),
            cajero: turno.cajero,
            montoApertura: turno.montoApertura,
            efectivoTeorico: efectivoEnGaveta,
            efectivoRealContado: datosArqueo.totalContado,
            diferencia: datosArqueo.diferencia,
            digitalVerificado: digitalVerificadoTotal,
            totalGastos: totalGastosTurno,
            desgloseDenominaciones: datosArqueo.denominaciones,
            observaciones: datosArqueo.observaciones || 'Cierre regular sin incidencias'
        };

        try {
            const historial = JSON.parse(localStorage.getItem(HISTORIAL_CIERRES_KEY) || '[]');
            localStorage.setItem(HISTORIAL_CIERRES_KEY, JSON.stringify([registroCierre, ...historial]));
        } catch (e) {
            console.error('Error guardando cierre:', e);
        }

        setTurno((prev) => ({
            ...prev,
            estado: 'CERRADO',
            horaCierre: registroCierre.horaCierre
        }));
        setModalCierreOpen(false);
        setNotificacion({
            tipo: datosArqueo.diferencia === 0 ? 'exito' : 'alerta',
            titulo: 'Turno de Caja Cerrado',
            mensaje: `Arqueo finalizado. Diferencia: S/ ${datosArqueo.diferencia.toFixed(2)}.`
        });
        if (Math.abs(datosArqueo.diferencia) < 0.01) {
            toast.success('Turno de caja cerrado. Caja cuadrada perfectamente.');
        } else if (datosArqueo.diferencia < 0) {
            toast.error(`Turno cerrado con faltante de S/ ${Math.abs(datosArqueo.diferencia).toFixed(2)}`);
        } else {
            toast.warning(`Turno cerrado con sobrante de S/ ${datosArqueo.diferencia.toFixed(2)}`);
        }
    }, [turno, efectivoEnGaveta, digitalVerificadoTotal, totalGastosTurno]);

    return {
        // Estado
        turno,
        pedidos,
        gastos,
        choferes,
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
        cerrarTurnoConArqueo
    };
}

