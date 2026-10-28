import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import {
    Check,
    ChevronDown,
    ChevronUp
} from 'lucide-react';
import {
    crearPedidoApi,
    getContextoClienteApi,
    guardarDireccionApi
} from '../../api/pedidos.api';
import { useAuth } from '../../context/AuthContext';
import { sanitizarUsuario } from '../../utils/clienteUtils';

const PRECIO_RECARGA = 8.00;
const PRECIO_ENVASE_NUEVO = 25.00;
const HORA_LIMITE_HOY = 14;

function formatearFechaCorta(fecha) {
    const dias = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
    const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    return `${dias[fecha.getDay()]}, ${fecha.getDate()} ${meses[fecha.getMonth()]}`;
}

export default function FormularioPedidoPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const { token, user } = useAuth();

    // ==========================================
    // 1. ESTADO DEL STEPPER (1: Pedido, 2: Entrega, 3: Pago)
    // ==========================================
    const [pasoActual, setPasoActual] = useState(1);
    const [paso1Completado, setPaso1Completado] = useState(false);
    const [paso2Completado, setPaso2Completado] = useState(false);

    // ==========================================
    // 2. DATOS DE USUARIO Y DIRECCIÓN DESDE BASE DE DATOS
    // ==========================================
    const [usuario, setUsuario] = useState(() => sanitizarUsuario(user));
    const [idDireccionSeleccionada, setIdDireccionSeleccionada] = useState(null);
    const [direccion, setDireccion] = useState(() => usuario.direccion || '');
    const [referencia, setReferencia] = useState(() => usuario.referencia || '');
    const [editandoDireccion, setEditandoDireccion] = useState(false);
    const [tempDireccion, setTempDireccion] = useState('');
    const [tempReferencia, setTempReferencia] = useState('');
    const [cargandoContexto, setCargandoContexto] = useState(true);

    // ==========================================
    // 3. PASO 1: PEDIDO (CANTIDAD Y ENVASES)
    // ==========================================
    const [tienePedidoEntregado, setTienePedidoEntregado] = useState(false);

    const cantidadInicial = location.state?.cantidad && Number(location.state.cantidad) >= 5
        ? Number(location.state.cantidad)
        : 5;
    const [cantidadBidones, setCantidadBidones] = useState(cantidadInicial);
    const [cantidadInput, setCantidadInput] = useState(String(cantidadInicial));
    const [errorCantidadMinima, setErrorCantidadMinima] = useState(false);

    // Tipo de envase: 'vacios' (Sí, entregaré mis vacíos) | 'nuevos' (No, necesito envases nuevos)
    const [tipoEnvases, setTipoEnvases] = useState('vacios');
    const [envasesNuevos, setEnvasesNuevos] = useState(0);
    const [envasesNuevosInput, setEnvasesNuevosInput] = useState('0');

    // Cargar datos reales del cliente autenticado y verificar historial entregado en BD
    useEffect(() => {
        let isMounted = true;
        async function hidratarContextoReal() {
            const tokenActivo = token || localStorage.getItem('starlife_token') || sessionStorage.getItem('starlife_token');
            if (tokenActivo) {
                try {
                    const res = await getContextoClienteApi(tokenActivo);
                    if (res?.data && isMounted) {
                        const { cliente, direccionPrincipal, tienePedidoEntregado: tieneEntregado } = res.data;
                        if (cliente) {
                            setUsuario(sanitizarUsuario({ ...user, cliente }));
                        }
                        if (direccionPrincipal) {
                            setIdDireccionSeleccionada(direccionPrincipal.id_direccion);
                            setDireccion(direccionPrincipal.direccion_texto || '');
                            setReferencia(direccionPrincipal.referencia || '');
                        } else if (cliente?.direccion_entrega?.[0]) {
                            const d = cliente.direccion_entrega[0];
                            setIdDireccionSeleccionada(d.id_direccion);
                            setDireccion(d.direccion_texto || '');
                            setReferencia(d.referencia || '');
                        }
                        const entregadoBool = Boolean(tieneEntregado);
                        setTienePedidoEntregado(entregadoBool);
                        if (entregadoBool) {
                            setTipoEnvases('vacios');
                            setEnvasesNuevos(0);
                            setEnvasesNuevosInput('0');
                        } else {
                            setTipoEnvases('nuevos');
                            setEnvasesNuevos(cantidadBidones);
                            setEnvasesNuevosInput(String(cantidadBidones));
                        }
                        setCargandoContexto(false);
                        return;
                    }
                } catch (err) {
                    console.warn('[Formulario] Error obteniendo contexto comercial real:', err.message);
                }
            }

            if (isMounted) {
                if (user) {
                    const u = sanitizarUsuario(user);
                    setUsuario(u);
                    if (u.direccion) setDireccion(u.direccion);
                    if (u.referencia) setReferencia(u.referencia);
                    if (user.cliente?.direccion_entrega?.[0]) {
                        setIdDireccionSeleccionada(user.cliente.direccion_entrega[0].id_direccion);
                    }
                }
                setCargandoContexto(false);
            }
        }

        hidratarContextoReal();
        return () => { isMounted = false; };
    }, [token, user]);

    // Si cambia cantidad de bidones y estamos en 'nuevos', actualizar si era igual
    useEffect(() => {
        if (tipoEnvases === 'nuevos' && envasesNuevos === 0) {
            setEnvasesNuevos(cantidadBidones);
            setEnvasesNuevosInput(String(cantidadBidones));
        }
    }, [tipoEnvases, cantidadBidones, envasesNuevos]);

    const handleCambiarCantidad = (nuevoValor) => {
        // Sanitizar eliminando cualquier caracter no numérico (evita negativos, signos, decimales y exponentes)
        const clean = String(nuevoValor).replace(/\D/g, '');
        setCantidadInput(clean);

        if (clean === '') {
            setErrorCantidadMinima(true);
            setCantidadBidones(0);
            return;
        }

        const num = parseInt(clean, 10);
        if (num < 5) {
            setErrorCantidadMinima(true);
            setCantidadBidones(Math.max(0, num));
        } else {
            setErrorCantidadMinima(false);
            const capped = Math.min(200, num);
            setCantidadBidones(capped);
            if (tipoEnvases === 'nuevos') {
                setEnvasesNuevos(capped);
                setEnvasesNuevosInput(String(capped));
            }
        }
    };

    const handleBlurCantidad = () => {
        const num = parseInt(cantidadInput, 10);
        if (isNaN(num) || num < 5) {
            setCantidadBidones(5);
            setCantidadInput('5');
            setErrorCantidadMinima(false);
            if (tipoEnvases === 'nuevos') {
                setEnvasesNuevos(5);
                setEnvasesNuevosInput('5');
            }
        } else if (num > 200) {
            setCantidadBidones(200);
            setCantidadInput('200');
            if (tipoEnvases === 'nuevos') {
                setEnvasesNuevos(200);
                setEnvasesNuevosInput('200');
            }
        }
    };

    const handleIncrementarCantidad = () => {
        const actual = isNaN(cantidadBidones) || cantidadBidones < 5 ? 5 : cantidadBidones;
        const prox = Math.min(200, actual + 1);
        setCantidadBidones(prox);
        setCantidadInput(String(prox));
        setErrorCantidadMinima(false);
        if (tipoEnvases === 'nuevos') {
            setEnvasesNuevos(prox);
            setEnvasesNuevosInput(String(prox));
        }
    };

    const handleDecrementarCantidad = () => {
        if (cantidadBidones <= 5) return;
        const prox = Math.max(5, cantidadBidones - 1);
        setCantidadBidones(prox);
        setCantidadInput(String(prox));
        setErrorCantidadMinima(false);
        if (tipoEnvases === 'nuevos') {
            setEnvasesNuevos(prox);
            setEnvasesNuevosInput(String(prox));
        }
    };

    const handleAtajoCantidad = (valor) => {
        const seguro = Math.min(200, Math.max(5, valor));
        setCantidadBidones(seguro);
        setCantidadInput(String(seguro));
        setErrorCantidadMinima(false);
        if (tipoEnvases === 'nuevos') {
            setEnvasesNuevos(seguro);
            setEnvasesNuevosInput(String(seguro));
        }
    };

    const handleSeleccionarTipoEnvases = (tipo) => {
        setTipoEnvases(tipo);
        if (tipo === 'vacios') {
            setEnvasesNuevos(0);
            setEnvasesNuevosInput('0');
        } else {
            const cant = cantidadBidones >= 5 && cantidadBidones <= 200 ? cantidadBidones : 5;
            setEnvasesNuevos(cant);
            setEnvasesNuevosInput(String(cant));
        }
    };

    const handleCambiarEnvasesNuevos = (val) => {
        const clean = String(val).replace(/\D/g, '');
        setEnvasesNuevosInput(clean);
        if (clean === '') {
            setEnvasesNuevos(0);
            return;
        }
        const num = parseInt(clean, 10);
        const clamped = Math.max(0, Math.min(200, num));
        setEnvasesNuevos(clamped);
    };

    const handleBlurEnvasesNuevos = () => {
        const num = parseInt(envasesNuevosInput, 10);
        if (isNaN(num) || num < 0) {
            setEnvasesNuevos(0);
            setEnvasesNuevosInput('0');
        } else if (num > 200) {
            setEnvasesNuevos(200);
            setEnvasesNuevosInput('200');
        }
    };

    const handleIncrementarEnvasesNuevos = () => {
        const actual = isNaN(envasesNuevos) ? 0 : envasesNuevos;
        const prox = Math.min(200, actual + 1);
        setEnvasesNuevos(prox);
        setEnvasesNuevosInput(String(prox));
    };

    const handleDecrementarEnvasesNuevos = () => {
        const actual = isNaN(envasesNuevos) ? 0 : envasesNuevos;
        if (actual <= 0) return;
        const prox = Math.max(0, actual - 1);
        setEnvasesNuevos(prox);
        setEnvasesNuevosInput(String(prox));
    };

    // ==========================================
    // 4. PASO 2: ENTREGA (DÍA, HORARIO, RECEPTOR)
    // ==========================================
    const fechaHoy = useMemo(() => new Date(), []);
    const fechaManana = useMemo(() => {
        const m = new Date();
        m.setDate(m.getDate() + 1);
        return m;
    }, []);

    const horaActual = fechaHoy.getHours();
    const diaSemanaHoy = fechaHoy.getDay();
    const fueraHorarioAtencionHoy = horaActual < 8 || (diaSemanaHoy === 0 ? horaActual >= 12 : horaActual >= 18);
    const hoyDeshabilitado = horaActual >= HORA_LIMITE_HOY || fueraHorarioAtencionHoy;

    const [diaEntrega, setDiaEntrega] = useState(() => (hoyDeshabilitado ? 'manana' : 'hoy'));

    const esDomingoEntrega = useMemo(() => {
        if (diaEntrega === 'hoy') return diaSemanaHoy === 0;
        return fechaManana.getDay() === 0;
    }, [diaEntrega, diaSemanaHoy, fechaManana]);

    const [horarioPreset, setHorarioPreset] = useState('todo_el_dia');
    const [horaDesde, setHoraDesde] = useState('8:00');
    const [horaHasta, setHoraHasta] = useState('18:00');

    useEffect(() => {
        if (esDomingoEntrega) {
            setHorarioPreset('manana');
        }
    }, [esDomingoEntrega]);

    const [quienRecibe, setQuienRecibe] = useState('yo');
    const [nombreOtro, setNombreOtro] = useState('');
    const [telefonoOtro, setTelefonoOtro] = useState('');
    const [errorReceptor, setErrorReceptor] = useState('');

    // ==========================================
    // 5. PASO 3: PAGO
    // ==========================================
    const [metodoPago, setMetodoPago] = useState('efectivo'); // 'efectivo' | 'yape'
    const [opcionEfectivo, setOpcionEfectivo] = useState('exacto'); // 'exacto' | '200' | 'otro'
    const [montoOtroEfectivo, setMontoOtroEfectivo] = useState('');

    // ==========================================
    // 6. TOTALES Y CÁLCULOS
    // ==========================================
    const k = tipoEnvases === 'nuevos' ? (isNaN(envasesNuevos) ? 0 : envasesNuevos) : 0;
    const subtotalAgua = (cantidadBidones >= 5 ? cantidadBidones : 0) * PRECIO_RECARGA;
    const subtotalEnvases = k * PRECIO_ENVASE_NUEVO;
    const totalPagar = subtotalAgua + subtotalEnvases;

    // Actualizar valor de "Otro" en efectivo por defecto al total si está vacío
    useEffect(() => {
        if (opcionEfectivo === 'otro' && !montoOtroEfectivo) {
            setMontoOtroEfectivo(totalPagar.toFixed(2));
        }
    }, [opcionEfectivo, totalPagar, montoOtroEfectivo]);

    // Billetes dinámicos > totalPagar
    const billetesDisponibles = useMemo(() => {
        return [50, 100, 200].filter((b) => b > totalPagar);
    }, [totalPagar]);

    // ==========================================
    // 7. CONFIRMACIÓN Y ESTADO DE ENVÍO
    // ==========================================
    const [procesando, setProcesando] = useState(false);
    const [pedidoConfirmado, setPedidoConfirmado] = useState(null);
    const [resumenMovilAbierto, setResumenMovilAbierto] = useState(false);

    // Formatos de Entrega
    const textoRangoHorario = useMemo(() => {
        if (esDomingoEntrega) return '8:00 a 13:00';
        if (horarioPreset === 'todo_el_dia') return '8:00 a 18:00';
        if (horarioPreset === 'manana') return '8:00 a 13:00';
        if (horarioPreset === 'tarde') return '14:00 a 18:00';
        return `${horaDesde} a ${horaHasta}`;
    }, [esDomingoEntrega, horarioPreset, horaDesde, horaHasta]);

    const textoEntregaFecha = useMemo(() => {
        const fechaObj = diaEntrega === 'hoy' ? fechaHoy : fechaManana;
        return formatearFechaCorta(fechaObj);
    }, [diaEntrega, fechaHoy, fechaManana]);

    const textoEntregaResumen = useMemo(() => {
        return `${textoEntregaFecha}, ${textoRangoHorario}`;
    }, [textoEntregaFecha, textoRangoHorario]);

    const textoPagoResumen = useMemo(() => {
        return metodoPago === 'efectivo' ? 'Efectivo al recibir' : 'Yape o transferencia';
    }, [metodoPago]);

    // Validaciones estrictas de seguridad comercial y tipos
    const esValidoPaso1 = useMemo(() => {
        const cantValida = Number.isInteger(cantidadBidones) && cantidadBidones >= 5 && cantidadBidones <= 200;
        const envasesValidos = tipoEnvases === 'vacios'
            ? true
            : Number.isInteger(envasesNuevos) && envasesNuevos >= 0 && envasesNuevos <= 200;
        return cantValida && envasesValidos;
    }, [cantidadBidones, tipoEnvases, envasesNuevos]);

    const esValidoPaso2 = useMemo(() => {
        const dirLimpia = direccion.trim();
        if (!dirLimpia || dirLimpia.length < 5 || dirLimpia.length > 200) return false;
        if (quienRecibe === 'otra_persona') {
            const nomLimpio = nombreOtro.trim();
            const telLimpio = telefonoOtro.replace(/\D/g, '');
            if (!nomLimpio || nomLimpio.length < 2 || nomLimpio.length > 80) return false;
            if (!/^9\d{8}$/.test(telLimpio)) return false;
        }
        return true;
    }, [direccion, quienRecibe, nombreOtro, telefonoOtro]);

    const esValidoPaso3 = useMemo(() => {
        if (metodoPago === 'yape') return true;
        if (opcionEfectivo === 'otro') {
            const num = parseFloat(montoOtroEfectivo);
            return !isNaN(num) && Number.isFinite(num) && num >= totalPagar && num <= 5000;
        }
        return true;
    }, [metodoPago, opcionEfectivo, montoOtroEfectivo, totalPagar]);

    const handleContinuarPaso1 = () => {
        if (!esValidoPaso1) {
            setErrorCantidadMinima(true);
            return;
        }
        setPaso1Completado(true);
        setPasoActual(2);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleContinuarPaso2 = () => {
        if (!esValidoPaso2) {
            if (quienRecibe === 'otra_persona') {
                setErrorReceptor('Ingresa el nombre y un teléfono válido de 9 dígitos.');
            }
            return;
        }
        setErrorReceptor('');
        setPaso2Completado(true);
        setPasoActual(3);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleAtras = () => {
        if (pasoActual === 3) {
            setPasoActual(2);
        } else if (pasoActual === 2) {
            setPasoActual(1);
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleGuardarDireccion = async () => {
        const textoDir = (tempDireccion.trim() || direccion).slice(0, 200);
        const textoRef = tempReferencia.trim().slice(0, 150);

        if (textoDir.length < 5) {
            alert('La dirección debe tener al menos 5 caracteres.');
            return;
        }

        setDireccion(textoDir);
        setReferencia(textoRef);
        setEditandoDireccion(false);

        const tokenActivo = token || localStorage.getItem('starlife_token') || sessionStorage.getItem('starlife_token');
        if (tokenActivo) {
            try {
                const res = await guardarDireccionApi(tokenActivo, {
                    idDireccion: idDireccionSeleccionada,
                    direccionTexto: textoDir,
                    referencia: textoRef
                });
                if (res?.data?.id_direccion) {
                    setIdDireccionSeleccionada(res.data.id_direccion);
                }
            } catch (err) {
                console.warn('[Formulario] Error persistiendo dirección en base de datos:', err.message);
            }
        }
    };

    const handleAbrirEditarDireccion = () => {
        setTempDireccion(direccion);
        setTempReferencia(referencia);
        setEditandoDireccion(true);
    };

    // ==========================================
    // CONFIRMACIÓN DE PEDIDO EN BASE DE DATOS REAL
    // ==========================================
    const handleConfirmarPedido = async () => {
        if (!esValidoPaso1 || !esValidoPaso2 || !esValidoPaso3) {
            return;
        }

        setProcesando(true);

        const receptorTexto = quienRecibe === 'yo'
            ? 'Yo'
            : nombreOtro.trim();

        const telefonoReceptor = quienRecibe === 'yo'
            ? (usuario.telefono || '')
            : telefonoOtro.trim();

        const fechaEntregaTexto = diaEntrega === 'hoy'
            ? formatearFechaCorta(fechaHoy)
            : formatearFechaCorta(fechaManana);
        const turnoTexto = `${fechaEntregaTexto}, ${textoRangoHorario}`;

        const tokenGuardado = token || localStorage.getItem('starlife_token') || sessionStorage.getItem('starlife_token');

        if (!tokenGuardado) {
            alert('Tu sesión ha expirado o no estás autenticado. Por favor inicia sesión nuevamente.');
            setProcesando(false);
            navigate('/login');
            return;
        }

        try {
            const res = await crearPedidoApi(tokenGuardado, {
                cantidad: cantidadBidones,
                envasesNuevos: k,
                envasesVacios: tipoEnvases === 'vacios' ? cantidadBidones : 0,
                metodoPago: metodoPago === 'efectivo' ? 'Efectivo' : 'Yape',
                turnoEntrega: turnoTexto,
                idDireccion: idDireccionSeleccionada || undefined,
                direccionTexto: direccion.trim(),
                referencia: referencia.trim(),
                observaciones: `Receptor: ${receptorTexto}. ${quienRecibe === 'otra_persona' ? `Teléfono: ${telefonoReceptor}` : ''}`.trim()
            });

            if (res?.data) {
                const nuevoPedidoReal = {
                    ...res.data,
                    codigo: res.data.codigo || res.data.codigo_pedido,
                    turno: turnoTexto,
                    recibe: receptorTexto,
                    direccion: res.data.direccion || direccion.trim(),
                    referencia: res.data.referencia || referencia.trim(),
                    metodoPagoResumen: metodoPago === 'efectivo' ? 'Efectivo al recibir' : 'Yape o transferencia'
                };

                window.dispatchEvent(new Event('starlife_pedidos_updated'));
                setPedidoConfirmado(nuevoPedidoReal);
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        } catch (errApi) {
            console.error('[Formulario] Error creando pedido en base de datos:', errApi);
            alert(`No se pudo procesar el pedido: ${errApi.message}`);
        } finally {
            setProcesando(false);
        }
    };

    const handleHacerOtroPedido = () => {
        setPedidoConfirmado(null);
        setPasoActual(1);
        setPaso1Completado(false);
        setPaso2Completado(false);
        setCantidadBidones(5);
        setCantidadInput('5');
        setTipoEnvases(tienePedidoEntregado ? 'vacios' : 'nuevos');
        setEnvasesNuevos(tienePedidoEntregado ? 0 : 5);
        setEnvasesNuevosInput(tienePedidoEntregado ? '0' : '5');
        setMetodoPago('efectivo');
        setOpcionEfectivo('exacto');
        setMontoOtroEfectivo('');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // ==========================================
    // 8. PANTALLA DE CONFIRMACIÓN
    // ==========================================
    if (pedidoConfirmado) {
        const codigoLimpio = String(pedidoConfirmado.codigo || pedidoConfirmado.codigo_pedido || '').replace(/^#/, '');
        const totalFormateado = (pedidoConfirmado.total ?? pedidoConfirmado.monto_total ?? 0).toFixed(2);
        const esYape = (pedidoConfirmado.metodoPago || pedidoConfirmado.metodo_pago || '').toLowerCase().includes('yape');
        const cantBidones = pedidoConfirmado.cantidad || 0;
        const cantEnvases = pedidoConfirmado.envasesComprados || (pedidoConfirmado.intercambioEnvases?.nuevosComprados ?? 0);
        const subtotalAguaConf = cantBidones * PRECIO_RECARGA;
        const subtotalEnvasesConf = cantEnvases * PRECIO_ENVASE_NUEVO;

        return (
            <div className="w-full min-h-screen bg-white flex items-center justify-center p-4 sm:p-8">
                <div
                    style={{
                        borderRadius: '24px',
                        border: '1px solid var(--borde)',
                        backgroundColor: '#FFFFFF',
                        boxShadow: 'var(--sombra-tarjeta)'
                    }}
                    className="w-full max-w-[560px] mx-auto p-8 sm:p-10 flex flex-col items-center text-center space-y-6"
                >
                    {/* Check icon */}
                    <div className="w-14 h-14 rounded-full flex items-center justify-center bg-emerald-50 text-[var(--verde)]">
                        <Check className="w-7 h-7 stroke-[2.5]" />
                    </div>

                    {/* H1 "Pedido registrado" (28 px, 700) y subtítulo "Pedido #{código}" */}
                    <div className="space-y-1">
                        <h1 className="text-[28px] font-bold text-[var(--texto)] tracking-tight">
                            Pedido registrado
                        </h1>
                        <p className="text-[16px] font-normal text-[var(--texto-secundario)] tabular-nums">
                            Pedido #{codigoLimpio}
                        </p>
                    </div>

                    {/* Resumen del pedido agrupado */}
                    <div className="w-full text-left space-y-4 pt-2">
                        {/* Sección Pedido */}
                        <div className="space-y-2">
                            <span className="text-[14px] font-semibold text-[var(--texto-secundario)]">
                                Pedido
                            </span>
                            <div className="space-y-1.5 text-[16px]">
                                <div className="flex items-center justify-between">
                                    <span className="text-[var(--texto)] font-normal">
                                        {pedidoConfirmado.cantidad} {pedidoConfirmado.cantidad === 1 ? 'bidón' : 'bidones'}
                                    </span>
                                    <span className="text-[var(--texto)] font-normal tabular-nums">
                                        S/ {subtotalAguaConf.toFixed(2)}
                                    </span>
                                </div>

                                {(pedidoConfirmado.envasesComprados || 0) > 0 && (
                                    <div className="flex items-center justify-between">
                                        <span className="text-[var(--texto)] font-normal">
                                            {pedidoConfirmado.envasesComprados} {pedidoConfirmado.envasesComprados === 1 ? 'envase nuevo' : 'envases nuevos'}
                                        </span>
                                        <span className="text-[var(--texto)] font-normal tabular-nums">
                                            S/ {subtotalEnvasesConf.toFixed(2)}
                                        </span>
                                    </div>
                                )}

                                <div className="flex items-center justify-between">
                                    <span className="text-[var(--texto)] font-normal">
                                        Envío a tu local
                                    </span>
                                    <span className="text-[var(--verde)] font-semibold">
                                        Gratis
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Separador */}
                        <div className="border-b border-[var(--linea-fila)]" />

                        {/* Sección Entrega */}
                        <div className="space-y-2">
                            <span className="text-[14px] font-semibold text-[var(--texto-secundario)]">
                                Entrega
                            </span>
                            <div className="space-y-1 text-[16px] text-[var(--texto)] font-normal leading-snug">
                                <p>{pedidoConfirmado.turno}</p>
                                <p className="break-words">{pedidoConfirmado.direccion}</p>
                                <p>{pedidoConfirmado.recibe === 'Yo' ? 'Recibe: Yo' : `Recibe: ${pedidoConfirmado.recibe}`}</p>
                            </div>
                        </div>

                        {/* Separador */}
                        <div className="border-b border-[var(--linea-fila)]" />

                        {/* Sección Pago */}
                        <div className="space-y-2">
                            <span className="text-[14px] font-semibold text-[var(--texto-secundario)]">
                                Pago
                            </span>
                            <p className="text-[16px] font-normal text-[var(--texto)]">
                                {pedidoConfirmado.metodoPagoResumen || (esYape ? 'Yape o transferencia' : 'Efectivo al recibir')}
                            </p>
                        </div>

                        {/* Bloque del total */}
                        <div className="pt-4 border-t border-[var(--borde)] flex items-baseline justify-between">
                            <span className="text-[16px] font-normal text-[var(--texto)]">
                                Total a pagar
                            </span>
                            <div className="text-right">
                                <span className="text-[28px] font-bold text-[var(--texto)] tabular-nums leading-none">
                                    S/ {totalFormateado}
                                </span>
                                <p className="text-[14px] text-[var(--texto-secundario)] font-normal mt-1 mb-0">
                                    Incluye IGV
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Acciones según método de pago */}
                    {esYape ? (
                        <div className="w-full space-y-4 pt-2">
                            <div className="p-4 rounded-[12px] bg-amber-50/90 border border-amber-200 text-center space-y-1">
                                <p className="text-[15px] font-semibold text-amber-900">
                                    Falta enviar tu captura
                                </p>
                                <p className="text-[13px] text-amber-800 leading-snug">
                                    Transfiere por Yape o Plin al <strong>942 909 367</strong> y envía tu captura para despachar tu pedido.
                                </p>
                            </div>

                            <div className="flex flex-col gap-3">
                                <a
                                    href={`https://wa.me/51942909367?text=${encodeURIComponent(
                                        `Hola, envío la captura de mi pedido #${codigoLimpio} por S/ ${totalFormateado}.`
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{ backgroundColor: 'var(--verde)' }}
                                    className="w-full h-[52px] rounded-[14px] text-white text-[16px] font-semibold flex items-center justify-center transition-opacity hover:opacity-95 cursor-pointer shadow-xs focus-visible:outline-2 focus-visible:outline-[var(--verde)] focus-visible:outline-offset-2 outline-none"
                                >
                                    Enviar captura por WhatsApp
                                </a>
                                <button
                                    type="button"
                                    onClick={() => navigate('/cliente')}
                                    className="w-full h-[52px] rounded-[14px] border border-[var(--borde)] bg-white text-[var(--texto)] text-[16px] font-semibold hover:bg-[var(--superficie-tenue)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none"
                                >
                                    Ir al inicio
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="w-full space-y-4 pt-2">
                            <p className="text-[14px] text-[var(--texto-secundario)] text-center leading-relaxed">
                                La planta confirmará tu turno por WhatsApp.
                            </p>
                            <button
                                type="button"
                                onClick={() => navigate('/cliente')}
                                style={{
                                    background: 'linear-gradient(100deg, var(--azul-boton-inicio), var(--azul-boton-fin))'
                                }}
                                className="w-full h-[52px] rounded-[14px] text-white text-[16px] font-semibold flex items-center justify-center hover:brightness-[1.05] transition-all cursor-pointer shadow-xs focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none"
                            >
                                Ir al inicio
                            </button>
                        </div>
                    )}

                    {/* Enlace Hacer otro pedido */}
                    <div className="pt-1 text-center">
                        <button
                            type="button"
                            onClick={handleHacerOtroPedido}
                            className="text-[15px] font-semibold text-[var(--azul-marca)] hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none"
                        >
                            Hacer otro pedido
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // ==========================================
    // 9. VISTA PRINCIPAL DEL ASISTENTE
    // ==========================================
    const pasos = [
        { id: 1, label: 'Pedido' },
        { id: 2, label: 'Entrega' },
        { id: 3, label: 'Pago' }
    ];

    return (
        <div className="w-full min-h-screen bg-white text-[var(--texto)]">
            <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-8 pb-36 lg:pb-16">
                {/* Enlace Volver al inicio */}
                <div className="mb-2">
                    <Link
                        to="/cliente"
                        className="inline-flex items-center text-[14px] font-semibold text-[var(--azul-marca)] hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none"
                    >
                        Volver al inicio
                    </Link>
                </div>

                {/* H1 "Solicitar pedido" */}
                <h1 className="text-[28px] font-bold text-[var(--texto)] tracking-tight mb-8">
                    Solicitar pedido
                </h1>

                {/* ============================================================== */}
                {/* STEPPER ORIGINAL (3 pasos, nodos redondos sobre pista continua) */}
                {/* ============================================================== */}
                <div className="w-full mb-10 px-3 pb-8">
                    <div className="flex items-center w-full">
                        {/* Paso 1: Pedido */}
                        <div className="relative flex flex-col items-center shrink-0">
                            {pasoActual > 1 ? (
                                <button
                                    type="button"
                                    onClick={() => setPasoActual(1)}
                                    aria-label="Volver al paso 1: Pedido"
                                    className="w-5 h-5 rounded-full bg-[var(--azul-marca)] flex items-center justify-center cursor-pointer hover:brightness-110 transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none z-10"
                                >
                                    <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
                                </button>
                            ) : pasoActual === 1 ? (
                                <div className="w-5 h-5 rounded-full border-2 border-[var(--azul-marca)] bg-white flex items-center justify-center z-10">
                                    <div className="w-2.5 h-2.5 rounded-full bg-[var(--azul-marca)]" />
                                </div>
                            ) : (
                                <div className="w-5 h-5 rounded-full border-2 border-[#6B8499] bg-white z-10" />
                            )}
                            <span
                                onClick={() => pasoActual > 1 && setPasoActual(1)}
                                className={`absolute top-7 left-0 whitespace-nowrap text-[14px] select-none ${
                                    pasoActual > 1
                                        ? 'font-semibold text-[var(--texto-secundario)] cursor-pointer hover:text-[var(--azul-marca)]'
                                        : pasoActual === 1
                                            ? 'font-semibold text-[var(--texto)]'
                                            : 'font-normal text-[var(--texto-secundario)]'
                                }`}
                            >
                                Pedido
                            </span>
                        </div>

                        {/* Línea de avance entre Paso 1 y Paso 2 */}
                        <div className="flex-1 h-[2px] bg-[var(--borde)] relative overflow-hidden">
                            <div
                                className={`h-full bg-[var(--azul-marca)] transition-all duration-300 ${
                                    pasoActual >= 2 ? 'w-full' : 'w-0'
                                }`}
                            />
                        </div>

                        {/* Paso 2: Entrega */}
                        <div className="relative flex flex-col items-center shrink-0">
                            {pasoActual > 2 ? (
                                <button
                                    type="button"
                                    onClick={() => setPasoActual(2)}
                                    aria-label="Volver al paso 2: Entrega"
                                    className="w-5 h-5 rounded-full bg-[var(--azul-marca)] flex items-center justify-center cursor-pointer hover:brightness-110 transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none z-10"
                                >
                                    <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
                                </button>
                            ) : pasoActual === 2 ? (
                                <div className="w-5 h-5 rounded-full border-2 border-[var(--azul-marca)] bg-white flex items-center justify-center z-10">
                                    <div className="w-2.5 h-2.5 rounded-full bg-[var(--azul-marca)]" />
                                </div>
                            ) : (
                                <div className="w-5 h-5 rounded-full border-2 border-[#6B8499] bg-white z-10" />
                            )}
                            <span
                                onClick={() => pasoActual > 2 && setPasoActual(2)}
                                className={`absolute top-7 left-1/2 -translate-x-1/2 whitespace-nowrap text-[14px] select-none ${
                                    pasoActual > 2
                                        ? 'font-semibold text-[var(--texto-secundario)] cursor-pointer hover:text-[var(--azul-marca)]'
                                        : pasoActual === 2
                                            ? 'font-semibold text-[var(--texto)]'
                                            : 'font-normal text-[var(--texto-secundario)]'
                                }`}
                            >
                                Entrega
                            </span>
                        </div>

                        {/* Línea de avance entre Paso 2 y Paso 3 */}
                        <div className="flex-1 h-[2px] bg-[var(--borde)] relative overflow-hidden">
                            <div
                                className={`h-full bg-[var(--azul-marca)] transition-all duration-300 ${
                                    pasoActual >= 3 ? 'w-full' : 'w-0'
                                }`}
                            />
                        </div>

                        {/* Paso 3: Pago */}
                        <div className="relative flex flex-col items-center shrink-0">
                            {pasoActual > 3 ? (
                                <button
                                    type="button"
                                    onClick={() => setPasoActual(3)}
                                    aria-label="Volver al paso 3: Pago"
                                    className="w-5 h-5 rounded-full bg-[var(--azul-marca)] flex items-center justify-center cursor-pointer hover:brightness-110 transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none z-10"
                                >
                                    <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
                                </button>
                            ) : pasoActual === 3 ? (
                                <div className="w-5 h-5 rounded-full border-2 border-[var(--azul-marca)] bg-white flex items-center justify-center z-10">
                                    <div className="w-2.5 h-2.5 rounded-full bg-[var(--azul-marca)]" />
                                </div>
                            ) : (
                                <div className="w-5 h-5 rounded-full border-2 border-[#6B8499] bg-white z-10" />
                            )}
                            <span
                                className={`absolute top-7 right-0 whitespace-nowrap text-[14px] select-none ${
                                    pasoActual === 3
                                        ? 'font-semibold text-[var(--texto)]'
                                        : 'font-normal text-[var(--texto-secundario)]'
                                }`}
                            >
                                Pago
                            </span>
                        </div>
                    </div>
                </div>

                {/* ============================================================== */}
                {/* GRID DE TARJETAS (8 columnas tarjeta / 4 columnas resumen)    */}
                {/* ============================================================== */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* ============================================================== */}
                    {/* TARJETA DEL PASO ACTIVO (8 columnas, padding 32 px, radio 24 px)*/}
                    {/* ============================================================== */}
                    <div
                        style={{
                            borderRadius: '24px',
                            border: '1px solid var(--borde)',
                            backgroundColor: '#FFFFFF',
                            boxShadow: 'var(--sombra-tarjeta)'
                        }}
                        className="lg:col-span-8 p-6 sm:p-8"
                    >
                        {/* ========================================== */}
                        {/* PASO 1 · PEDIDO                           */}
                        {/* ========================================== */}
                        {pasoActual === 1 && (
                            <div className="space-y-8">
                                {/* Título de la tarjeta */}
                                <h2 className="text-[20px] font-semibold text-[var(--texto)]">
                                    Pedido
                                </h2>

                                {/* Bloque 1: Cantidad de bidones */}
                                <div className="space-y-3">
                                    <div>
                                        <h3 className="text-[16px] font-semibold text-[var(--texto)]">
                                            ¿Cuántos bidones necesitas?
                                        </h3>
                                        <p className="text-[14px] font-normal text-[var(--texto-secundario)] mt-1">
                                            Tarifa: S/ 8.00 por recarga de 20 L
                                        </p>
                                    </div>

                                    {/* Selector [−] N [+] y atajos 5, 10, 15, 20 */}
                                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-1">
                                        {/* Selector [−] N [+] con "bidones" */}
                                        <div className="flex items-center gap-3">
                                            <button
                                                type="button"
                                                onClick={handleDecrementarCantidad}
                                                disabled={cantidadBidones <= 5}
                                                aria-label="Disminuir cantidad"
                                                className="w-[52px] h-[52px] rounded-[12px] border border-[var(--borde)] text-[var(--texto)] text-[22px] flex items-center justify-center hover:bg-[var(--superficie-tenue)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors select-none focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none"
                                            >
                                                −
                                            </button>

                                            <input
                                                type="text"
                                                inputMode="numeric"
                                                pattern="[0-9]*"
                                                value={cantidadInput}
                                                onKeyDown={(e) => {
                                                    if (['e', 'E', '+', '-', '.', ','].includes(e.key)) {
                                                        e.preventDefault();
                                                    }
                                                }}
                                                onChange={(e) => handleCambiarCantidad(e.target.value)}
                                                onBlur={handleBlurCantidad}
                                                aria-label="Cantidad de bidones"
                                                className="w-[96px] h-[52px] text-center text-[28px] font-semibold text-[var(--texto)] tabular-nums bg-transparent border border-[var(--borde)] focus:border-[var(--azul-marca)] rounded-[12px] outline-none focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2"
                                            />

                                            <button
                                                type="button"
                                                onClick={handleIncrementarCantidad}
                                                disabled={cantidadBidones >= 200}
                                                aria-label="Aumentar cantidad"
                                                className="w-[52px] h-[52px] rounded-[12px] border border-[var(--borde)] text-[var(--texto)] text-[22px] flex items-center justify-center hover:bg-[var(--superficie-tenue)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors select-none focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none"
                                            >
                                                +
                                            </button>

                                            <span className="text-[16px] font-normal text-[var(--texto-secundario)] ml-1">
                                                bidones
                                            </span>
                                        </div>
                                    </div>

                                    {/* Mínimo 5 bidones */}
                                    <div>
                                        {errorCantidadMinima || cantidadBidones < 5 ? (
                                            <p className="text-[14px] text-rose-600 font-normal">
                                                El pedido mínimo es de 5 bidones
                                            </p>
                                        ) : (
                                            <p className="text-[14px] text-[var(--texto-secundario)] font-normal">
                                                Mínimo 5 bidones
                                            </p>
                                        )}
                                    </div>

                                    {/* Atajos 5, 10, 15, 20 */}
                                    <div className="flex items-center gap-2 pt-1">
                                        {[5, 10, 15, 20].map((num) => {
                                            const seleccionado = cantidadBidones === num;
                                            return (
                                                <button
                                                    key={num}
                                                    type="button"
                                                    onClick={() => handleAtajoCantidad(num)}
                                                    className={`min-w-[44px] h-[44px] px-4 rounded-[12px] text-[14px] font-semibold transition-colors cursor-pointer select-none tabular-nums focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none ${
                                                        seleccionado
                                                            ? 'bg-[var(--azul-marca)] text-white shadow-xs'
                                                            : 'border border-[var(--borde)] text-[var(--texto)] hover:bg-[var(--superficie-tenue)]'
                                                    }`}
                                                >
                                                    {num}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Separador */}
                                <div className="border-b border-[var(--linea-fila)]" />

                                {/* Bloque 2: Envases vacíos / nuevos */}
                                <div className="space-y-4">
                                    <h3 className="text-[16px] font-semibold text-[var(--texto)]">
                                        ¿Tienes bidones vacíos para entregar?
                                    </h3>

                                    <div className="space-y-3">
                                        {/* Opción 1: Sí, entregaré mis vacíos */}
                                        <div
                                            onClick={() => handleSeleccionarTipoEnvases('vacios')}
                                            role="radio"
                                            aria-checked={tipoEnvases === 'vacios'}
                                            tabIndex={0}
                                            onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && handleSeleccionarTipoEnvases('vacios')}
                                            className={`w-full min-h-[72px] py-4 px-5 rounded-[12px] flex items-center justify-between gap-4 cursor-pointer transition-colors select-none focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none ${
                                                tipoEnvases === 'vacios'
                                                    ? 'border-2 border-[var(--azul-marca)] bg-[var(--superficie-tenue)]'
                                                    : 'border border-[var(--borde)] bg-white hover:bg-[var(--superficie-tenue)]/50'
                                            }`}
                                        >
                                            <div className="flex items-center gap-4">
                                                <div
                                                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                                        tipoEnvases === 'vacios'
                                                            ? 'border-[var(--azul-marca)] bg-white'
                                                            : 'border-[#6B8499] bg-white'
                                                    }`}
                                                >
                                                    {tipoEnvases === 'vacios' && (
                                                        <div className="w-2.5 h-2.5 rounded-full bg-[var(--azul-marca)]" />
                                                    )}
                                                </div>

                                                <div className="flex flex-col text-left">
                                                    <span className="text-[16px] font-semibold text-[var(--texto)]">
                                                        Sí, entregaré mis vacíos
                                                    </span>
                                                    <span className="text-[14px] text-[var(--texto-secundario)] font-normal mt-0.5 leading-snug">
                                                        Canje 1x1 al recibir. Aceptamos bidones de cualquier marca en buen estado y sin roturas.
                                                    </span>
                                                </div>
                                            </div>

                                            <span className="text-[16px] font-semibold text-[var(--verde)] shrink-0">
                                                Gratis
                                            </span>
                                        </div>

                                        {/* Opción 2: No, necesito envases nuevos */}
                                        <div
                                            onClick={() => handleSeleccionarTipoEnvases('nuevos')}
                                            role="radio"
                                            aria-checked={tipoEnvases === 'nuevos'}
                                            tabIndex={0}
                                            onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && handleSeleccionarTipoEnvases('nuevos')}
                                            className={`w-full min-h-[72px] py-4 px-5 rounded-[12px] flex items-center justify-between gap-4 cursor-pointer transition-colors select-none focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none ${
                                                tipoEnvases === 'nuevos'
                                                    ? 'border-2 border-[var(--azul-marca)] bg-[var(--superficie-tenue)]'
                                                    : 'border border-[var(--borde)] bg-white hover:bg-[var(--superficie-tenue)]/50'
                                            }`}
                                        >
                                            <div className="flex items-center gap-4">
                                                <div
                                                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                                        tipoEnvases === 'nuevos'
                                                            ? 'border-[var(--azul-marca)] bg-white'
                                                            : 'border-[#6B8499] bg-white'
                                                    }`}
                                                >
                                                    {tipoEnvases === 'nuevos' && (
                                                        <div className="w-2.5 h-2.5 rounded-full bg-[var(--azul-marca)]" />
                                                    )}
                                                </div>

                                                <div className="flex flex-col text-left">
                                                    <span className="text-[16px] font-semibold text-[var(--texto)]">
                                                        No, necesito envases nuevos
                                                    </span>
                                                    <span className="text-[14px] text-[var(--texto-secundario)] font-normal mt-0.5 leading-snug">
                                                        Bidones nuevos de policarbonato.
                                                    </span>
                                                </div>
                                            </div>

                                            <span className="text-[16px] font-semibold text-[var(--texto)] shrink-0">
                                                S/ 25.00
                                            </span>
                                        </div>
                                    </div>

                                    {/* Sub-bloque si elige envases nuevos (Imagen 2) */}
                                    {tipoEnvases === 'nuevos' && (
                                        <div className="pt-3 space-y-2">
                                            <label className="block text-[16px] font-semibold text-[var(--texto)]">
                                                ¿Cuántos envases nuevos?
                                            </label>

                                            <div className="flex items-center gap-3">
                                                <button
                                                    type="button"
                                                    onClick={handleDecrementarEnvasesNuevos}
                                                    disabled={envasesNuevos <= 0}
                                                    aria-label="Disminuir envases nuevos"
                                                    className="w-[52px] h-[52px] rounded-[12px] border border-[var(--borde)] text-[var(--texto)] text-[22px] flex items-center justify-center hover:bg-[var(--superficie-tenue)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors select-none focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none"
                                                >
                                                    −
                                                </button>

                                                <input
                                                    type="text"
                                                    inputMode="numeric"
                                                    pattern="[0-9]*"
                                                    value={envasesNuevosInput}
                                                    onKeyDown={(e) => {
                                                        if (['e', 'E', '+', '-', '.', ','].includes(e.key)) {
                                                            e.preventDefault();
                                                        }
                                                    }}
                                                    onChange={(e) => handleCambiarEnvasesNuevos(e.target.value)}
                                                    onBlur={handleBlurEnvasesNuevos}
                                                    aria-label="Cantidad de envases nuevos"
                                                    className="w-[96px] h-[52px] text-center text-[28px] font-semibold text-[var(--texto)] tabular-nums bg-transparent border border-[var(--borde)] focus:border-[var(--azul-marca)] rounded-[12px] outline-none focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2"
                                                />

                                                <button
                                                    type="button"
                                                    onClick={handleIncrementarEnvasesNuevos}
                                                    disabled={envasesNuevos >= 200}
                                                    aria-label="Aumentar envases nuevos"
                                                    className="w-[52px] h-[52px] rounded-[12px] border border-[var(--borde)] text-[var(--texto)] text-[22px] flex items-center justify-center hover:bg-[var(--superficie-tenue)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors select-none focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none"
                                                >
                                                    +
                                                </button>

                                                <span className="text-[16px] font-normal text-[var(--texto-secundario)] ml-1">
                                                    envases
                                                </span>
                                            </div>

                                            <p className="text-[14px] text-[var(--texto-secundario)] font-normal tabular-nums pt-1">
                                                {envasesNuevos} x S/ 25.00 = S/ {(envasesNuevos * PRECIO_ENVASE_NUEVO).toFixed(2)}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* ========================================== */}
                        {/* PASO 2 · ENTREGA (Imágenes 3 y 4)          */}
                        {/* ========================================== */}
                        {pasoActual === 2 && (
                            <div className="space-y-8">
                                <div>
                                    <h2 className="text-[20px] font-semibold text-[var(--texto)]">
                                        ¿Dónde y cuándo lo entregamos?
                                    </h2>
                                    <p className="text-[14px] font-normal text-[var(--texto-secundario)] mt-1">
                                        Elige tu preferencia. La planta confirma el turno según la ruta del día.
                                    </p>
                                </div>

                                {/* Bloque 1: Dirección */}
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="block text-[16px] font-semibold text-[var(--texto)]">
                                            Dirección
                                        </span>
                                        {!editandoDireccion && (
                                            <button
                                                type="button"
                                                onClick={handleAbrirEditarDireccion}
                                                className="text-[14px] font-semibold text-[var(--azul-marca)] hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none"
                                            >
                                                Cambiar
                                            </button>
                                        )}
                                    </div>

                                    {!editandoDireccion ? (
                                        <div className="flex flex-col text-left">
                                            <span className="text-[16px] font-semibold text-[var(--texto)]">
                                                {direccion || 'Dirección de tu local'}
                                            </span>
                                            {referencia ? (
                                                <span className="text-[14px] text-[var(--texto-secundario)] mt-0.5 font-normal">
                                                    {referencia}
                                                </span>
                                            ) : null}
                                        </div>
                                    ) : (
                                        <div className="p-4 rounded-[12px] bg-[var(--superficie-tenue)] border border-[var(--borde)] space-y-3">
                                            <div>
                                                <label className="block text-[14px] font-semibold text-[var(--texto)] mb-1">
                                                    Dirección
                                                </label>
                                                <input
                                                    type="text"
                                                    value={tempDireccion}
                                                    onChange={(e) => setTempDireccion(e.target.value.slice(0, 200))}
                                                    placeholder="Dirección de entrega"
                                                    maxLength={200}
                                                    className="w-full h-[48px] px-4 rounded-[12px] border border-[var(--borde)] bg-white text-[15px] text-[var(--texto)] focus:border-[var(--azul-marca)] outline-none focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-[14px] font-semibold text-[var(--texto)] mb-1">
                                                    Referencia
                                                </label>
                                                <input
                                                    type="text"
                                                    value={tempReferencia}
                                                    onChange={(e) => setTempReferencia(e.target.value.slice(0, 150))}
                                                    placeholder="Referencia para el chofer"
                                                    maxLength={150}
                                                    className="w-full h-[48px] px-4 rounded-[12px] border border-[var(--borde)] bg-white text-[15px] text-[var(--texto)] focus:border-[var(--azul-marca)] outline-none focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2"
                                                />
                                            </div>

                                            <div className="flex items-center gap-2 pt-1">
                                                <button
                                                    type="button"
                                                    onClick={handleGuardarDireccion}
                                                    className="h-[40px] px-4 rounded-[10px] bg-[var(--azul-marca)] text-white text-[14px] font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none"
                                                >
                                                    Guardar
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setEditandoDireccion(false)}
                                                    className="h-[40px] px-4 rounded-[10px] border border-[var(--borde)] bg-white text-[var(--texto)] text-[14px] font-medium hover:bg-[var(--superficie-tenue)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none"
                                                >
                                                    Cancelar
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Separador */}
                                <div className="border-b border-[var(--linea-fila)]" />

                                {/* Bloque 2: Día */}
                                <div className="space-y-3">
                                    <span className="block text-[16px] font-semibold text-[var(--texto)]">
                                        Día
                                    </span>

                                    <div className="space-y-3">
                                        {/* Opción Hoy */}
                                        <div
                                            onClick={() => !hoyDeshabilitado && setDiaEntrega('hoy')}
                                            role="radio"
                                            aria-checked={diaEntrega === 'hoy'}
                                            aria-disabled={hoyDeshabilitado}
                                            tabIndex={hoyDeshabilitado ? -1 : 0}
                                            onKeyDown={(e) => !hoyDeshabilitado && (e.key === ' ' || e.key === 'Enter') && setDiaEntrega('hoy')}
                                            className={`w-full min-h-[72px] py-4 px-5 rounded-[12px] flex items-center justify-between gap-4 transition-colors select-none focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none ${
                                                hoyDeshabilitado
                                                    ? 'border border-[var(--borde)] bg-slate-50/70 opacity-70 cursor-not-allowed'
                                                    : diaEntrega === 'hoy'
                                                        ? 'border-2 border-[var(--azul-marca)] bg-[var(--superficie-tenue)] cursor-pointer'
                                                        : 'border border-[var(--borde)] bg-white hover:bg-[var(--superficie-tenue)]/50 cursor-pointer'
                                            }`}
                                        >
                                            <div className="flex items-center gap-4">
                                                <div
                                                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                                        diaEntrega === 'hoy' && !hoyDeshabilitado
                                                            ? 'border-[var(--azul-marca)] bg-white'
                                                            : 'border-[#6B8499] bg-white'
                                                    }`}
                                                >
                                                    {diaEntrega === 'hoy' && !hoyDeshabilitado && (
                                                        <div className="w-2.5 h-2.5 rounded-full bg-[var(--azul-marca)]" />
                                                    )}
                                                </div>

                                                <div className="flex flex-col text-left">
                                                    <span className={`text-[16px] font-semibold ${hoyDeshabilitado ? 'text-[#5B6B7A]' : 'text-[var(--texto)]'}`}>
                                                        Hoy, {formatearFechaCorta(fechaHoy).split(', ')[1]}
                                                    </span>
                                                    {hoyDeshabilitado && (
                                                        <span className="text-[14px] text-[var(--texto-secundario)] font-normal mt-0.5">
                                                            Ya no hay turnos para hoy
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Opción Mañana */}
                                        <div
                                            onClick={() => setDiaEntrega('manana')}
                                            role="radio"
                                            aria-checked={diaEntrega === 'manana'}
                                            tabIndex={0}
                                            onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && setDiaEntrega('manana')}
                                            className={`w-full min-h-[72px] py-4 px-5 rounded-[12px] flex items-center justify-between gap-4 cursor-pointer transition-colors select-none focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none ${
                                                diaEntrega === 'manana'
                                                    ? 'border-2 border-[var(--azul-marca)] bg-[var(--superficie-tenue)]'
                                                    : 'border border-[var(--borde)] bg-white hover:bg-[var(--superficie-tenue)]/50'
                                            }`}
                                        >
                                            <div className="flex items-center gap-4">
                                                <div
                                                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                                        diaEntrega === 'manana'
                                                            ? 'border-[var(--azul-marca)] bg-white'
                                                            : 'border-[#6B8499] bg-white'
                                                    }`}
                                                >
                                                    {diaEntrega === 'manana' && (
                                                        <div className="w-2.5 h-2.5 rounded-full bg-[var(--azul-marca)]" />
                                                    )}
                                                </div>

                                                <span className="text-[16px] font-semibold text-[var(--texto)]">
                                                    Mañana, {formatearFechaCorta(fechaManana).split(', ')[1]}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Separador */}
                                <div className="border-b border-[var(--linea-fila)]" />

                                {/* Bloque 3: Horario en que atiendes (Imagen 4) */}
                                <div className="space-y-4">
                                    <span className="block text-[16px] font-semibold text-[var(--texto)]">
                                        Horario en que atiendes
                                    </span>

                                    {/* Chips de horario */}
                                    <div className="flex items-center gap-2.5 flex-wrap">
                                        {[
                                            { id: 'todo_el_dia', label: 'Todo el día' },
                                            { id: 'manana', label: 'Mañana' },
                                            { id: 'tarde', label: 'Tarde' },
                                            { id: 'otro', label: 'Otro' }
                                        ].map((chip) => {
                                            const sel = horarioPreset === chip.id;
                                            return (
                                                <button
                                                    key={chip.id}
                                                    type="button"
                                                    onClick={() => setHorarioPreset(chip.id)}
                                                    className={`h-[44px] px-4 rounded-[12px] text-[14px] font-semibold transition-colors cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none ${
                                                        sel
                                                            ? 'bg-[var(--azul-marca)] text-white shadow-xs'
                                                            : 'border border-[var(--borde)] text-[var(--texto)] hover:bg-[var(--superficie-tenue)]'
                                                    }`}
                                                >
                                                    {chip.label}
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {/* Selectores si eligió 'Otro' */}
                                    {horarioPreset === 'otro' && !esDomingoEntrega && (
                                        <div className="flex items-center gap-4 flex-wrap pt-2">
                                            <div className="flex items-center gap-2">
                                                <span className="text-[14px] font-semibold text-[var(--texto)]">
                                                    Desde:
                                                </span>
                                                <div className="relative">
                                                    <select
                                                        value={horaDesde}
                                                        onChange={(e) => setHoraDesde(e.target.value)}
                                                        className="h-[44px] pl-3.5 pr-9 rounded-[12px] border border-[var(--borde)] bg-white text-[14px] text-[var(--texto)] font-semibold appearance-none focus:border-[var(--azul-marca)] outline-none cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2"
                                                    >
                                                        {['8:00', '9:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'].map((h) => (
                                                            <option key={h} value={h}>{h}</option>
                                                        ))}
                                                    </select>
                                                    <ChevronDown className="w-4 h-4 text-[var(--texto-secundario)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <span className="text-[14px] font-semibold text-[var(--texto)]">
                                                    Hasta:
                                                </span>
                                                <div className="relative">
                                                    <select
                                                        value={horaHasta}
                                                        onChange={(e) => setHoraHasta(e.target.value)}
                                                        className="h-[44px] pl-3.5 pr-9 rounded-[12px] border border-[var(--borde)] bg-white text-[14px] text-[var(--texto)] font-semibold appearance-none focus:border-[var(--azul-marca)] outline-none cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2"
                                                    >
                                                        {['9:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'].map((h) => (
                                                            <option key={h} value={h}>{h}</option>
                                                        ))}
                                                    </select>
                                                    <ChevronDown className="w-4 h-4 text-[var(--texto-secundario)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Texto del rango horario */}
                                    <p className="text-[14px] text-[var(--texto-secundario)] font-normal tabular-nums">
                                        {textoRangoHorario}
                                    </p>
                                </div>

                                {/* Separador */}
                                <div className="border-b border-[var(--linea-fila)]" />

                                {/* Bloque 4: ¿Quién recibe? */}
                                <div className="space-y-4">
                                    <span className="block text-[16px] font-semibold text-[var(--texto)]">
                                        ¿Quién recibe?
                                    </span>

                                    {/* Control segmentado */}
                                    <div className="w-full sm:w-[320px] h-[48px] p-1 rounded-[12px] bg-[var(--superficie-tenue)] flex items-center">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setQuienRecibe('yo');
                                                setErrorReceptor('');
                                            }}
                                            className={`flex-1 h-full rounded-[8px] text-[14px] font-semibold transition-all cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none ${
                                                quienRecibe === 'yo'
                                                    ? 'bg-white text-[var(--texto)] shadow-xs'
                                                    : 'text-[var(--texto-secundario)] hover:text-[var(--texto)]'
                                            }`}
                                        >
                                            Yo
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setQuienRecibe('otra_persona')}
                                            className={`flex-1 h-full rounded-[8px] text-[14px] font-semibold transition-all cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none ${
                                                quienRecibe === 'otra_persona'
                                                    ? 'bg-white text-[var(--texto)] shadow-xs'
                                                    : 'text-[var(--texto-secundario)] hover:text-[var(--texto)]'
                                            }`}
                                        >
                                            Otra persona
                                        </button>
                                    </div>

                                    {/* Campos si elige "Otra persona" */}
                                    {quienRecibe === 'otra_persona' && (
                                        <div className="space-y-3 pt-1">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-[14px] font-semibold text-[var(--texto)] mb-1">
                                                        Nombre
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={nombreOtro}
                                                        onChange={(e) => setNombreOtro(e.target.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, '').slice(0, 80))}
                                                        placeholder="Nombre de quien recibe"
                                                        maxLength={80}
                                                        className="w-full h-[48px] px-4 rounded-[12px] border border-[var(--borde)] bg-white text-[15px] text-[var(--texto)] focus:border-[var(--azul-marca)] outline-none focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2"
                                                    />
                                                </div>

                                                <div>
                                                    <label className="block text-[14px] font-semibold text-[var(--texto)] mb-1">
                                                        Teléfono
                                                    </label>
                                                    <input
                                                        type="tel"
                                                        inputMode="numeric"
                                                        pattern="[0-9]*"
                                                        value={telefonoOtro}
                                                        onChange={(e) => setTelefonoOtro(e.target.value.replace(/\D/g, '').slice(0, 9))}
                                                        placeholder="942 000 000"
                                                        maxLength={9}
                                                        className="w-full h-[48px] px-4 rounded-[12px] border border-[var(--borde)] bg-white text-[15px] text-[var(--texto)] focus:border-[var(--azul-marca)] outline-none tabular-nums focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2"
                                                    />
                                                </div>
                                            </div>

                                            {errorReceptor && (
                                                <p className="text-[14px] text-rose-600 font-normal">
                                                    {errorReceptor}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* ========================================== */}
                        {/* PASO 3 · PAGO (Imágenes 5 y 6)             */}
                        {/* ========================================== */}
                        {pasoActual === 3 && (
                            <div className="space-y-8">
                                <div>
                                    <h2 className="text-[20px] font-semibold text-[var(--texto)]">
                                        ¿Cómo vas a pagar?
                                    </h2>
                                </div>

                                <div className="space-y-3">
                                    {/* Opción 1: Efectivo al recibir */}
                                    <div
                                        onClick={() => setMetodoPago('efectivo')}
                                        role="radio"
                                        aria-checked={metodoPago === 'efectivo'}
                                        tabIndex={0}
                                        onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && setMetodoPago('efectivo')}
                                        className={`w-full min-h-[72px] py-4 px-5 rounded-[12px] flex items-center justify-between gap-4 cursor-pointer transition-colors select-none focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none ${
                                            metodoPago === 'efectivo'
                                                ? 'border-2 border-[var(--azul-marca)] bg-[var(--superficie-tenue)]'
                                                : 'border border-[var(--borde)] bg-white hover:bg-[var(--superficie-tenue)]/50'
                                        }`}
                                    >
                                        <div className="flex items-center gap-4">
                                            <div
                                                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                                    metodoPago === 'efectivo'
                                                        ? 'border-[var(--azul-marca)] bg-white'
                                                        : 'border-[#6B8499] bg-white'
                                                }`}
                                            >
                                                {metodoPago === 'efectivo' && (
                                                    <div className="w-2.5 h-2.5 rounded-full bg-[var(--azul-marca)]" />
                                                )}
                                            </div>

                                            <div className="flex flex-col text-left">
                                                <span className="text-[16px] font-semibold text-[var(--texto)]">
                                                    Efectivo al recibir
                                                </span>
                                                <span className="text-[14px] text-[var(--texto-secundario)] font-normal mt-0.5 leading-snug">
                                                    Pagas al repartidor cuando llega.
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Opción 2: Yape o transferencia */}
                                    <div
                                        onClick={() => setMetodoPago('yape')}
                                        role="radio"
                                        aria-checked={metodoPago === 'yape'}
                                        tabIndex={0}
                                        onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && setMetodoPago('yape')}
                                        className={`w-full min-h-[72px] py-4 px-5 rounded-[12px] flex items-center justify-between gap-4 cursor-pointer transition-colors select-none focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none ${
                                            metodoPago === 'yape'
                                                ? 'border-2 border-[var(--azul-marca)] bg-[var(--superficie-tenue)]'
                                                : 'border border-[var(--borde)] bg-white hover:bg-[var(--superficie-tenue)]/50'
                                        }`}
                                    >
                                        <div className="flex items-center gap-4">
                                            <div
                                                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                                    metodoPago === 'yape'
                                                        ? 'border-[var(--azul-marca)] bg-white'
                                                        : 'border-[#6B8499] bg-white'
                                                }`}
                                            >
                                                {metodoPago === 'yape' && (
                                                    <div className="w-2.5 h-2.5 rounded-full bg-[var(--azul-marca)]" />
                                                )}
                                            </div>

                                            <div className="flex flex-col text-left">
                                                <span className="text-[16px] font-semibold text-[var(--texto)]">
                                                    Yape o transferencia
                                                </span>
                                                <span className="text-[14px] text-[var(--texto-secundario)] font-normal mt-0.5 leading-snug">
                                                    Envías la captura por WhatsApp y la planta valida tu pago.
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Detalle si elige efectivo (Imágenes 5 y 6) */}
                                {metodoPago === 'efectivo' && (
                                    <div className="space-y-4 pt-2">
                                        <span className="block text-[16px] font-semibold text-[var(--texto)]">
                                            ¿Con cuánto pagarás?
                                        </span>

                                        <div className="flex items-center gap-2.5 flex-wrap">
                                            {/* Monto exacto */}
                                            <button
                                                type="button"
                                                onClick={() => setOpcionEfectivo('exacto')}
                                                className={`h-[44px] px-4 rounded-[12px] text-[14px] font-semibold transition-colors cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none ${
                                                    opcionEfectivo === 'exacto'
                                                        ? 'bg-[var(--azul-marca)] text-white shadow-xs'
                                                        : 'border border-[var(--borde)] text-[var(--texto)] hover:bg-[var(--superficie-tenue)]'
                                                }`}
                                            >
                                                Monto exacto
                                            </button>

                                            {/* Billete 200 o dinámicos */}
                                            {(billetesDisponibles.length > 0 ? billetesDisponibles : [200]).map((billete) => {
                                                const sel = opcionEfectivo === String(billete);
                                                return (
                                                    <button
                                                        key={billete}
                                                        type="button"
                                                        onClick={() => setOpcionEfectivo(String(billete))}
                                                        className={`h-[44px] px-4 rounded-[12px] text-[14px] font-semibold transition-colors cursor-pointer select-none tabular-nums focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none ${
                                                            sel
                                                                ? 'bg-[var(--azul-marca)] text-white shadow-xs'
                                                                : 'border border-[var(--borde)] text-[var(--texto)] hover:bg-[var(--superficie-tenue)]'
                                                        }`}
                                                    >
                                                        Con S/ {billete}
                                                    </button>
                                                );
                                            })}

                                            {/* Otro */}
                                            <button
                                                type="button"
                                                onClick={() => setOpcionEfectivo('otro')}
                                                className={`h-[44px] px-4 rounded-[12px] text-[14px] font-semibold transition-colors cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none ${
                                                    opcionEfectivo === 'otro'
                                                        ? 'bg-[var(--azul-marca)] text-white shadow-xs'
                                                        : 'border border-[var(--borde)] text-[var(--texto)] hover:bg-[var(--superficie-tenue)]'
                                                }`}
                                            >
                                                Otro
                                            </button>
                                        </div>

                                        {/* Input si elige "Otro" (Imagen 6) */}
                                        {opcionEfectivo === 'otro' && (
                                            <div className="flex items-center gap-2 max-w-[220px] pt-1">
                                                <span className="text-[16px] font-semibold text-[var(--texto)]">
                                                    S/
                                                </span>
                                                <input
                                                    type="number"
                                                    inputMode="decimal"
                                                    min={totalPagar}
                                                    max={5000}
                                                    step="0.01"
                                                    value={montoOtroEfectivo}
                                                    onKeyDown={(e) => {
                                                        if (['e', 'E', '+', '-'].includes(e.key)) {
                                                            e.preventDefault();
                                                        }
                                                    }}
                                                    onChange={(e) => {
                                                        const val = e.target.value;
                                                        if (val === '' || (!val.includes('-') && !val.includes('+'))) {
                                                            setMontoOtroEfectivo(val);
                                                        }
                                                    }}
                                                    onBlur={() => {
                                                        const num = parseFloat(montoOtroEfectivo);
                                                        if (isNaN(num) || num < totalPagar) {
                                                            setMontoOtroEfectivo(totalPagar.toFixed(2));
                                                        } else if (num > 5000) {
                                                            setMontoOtroEfectivo('5000.00');
                                                        }
                                                    }}
                                                    placeholder={totalPagar.toFixed(2)}
                                                    className="w-full h-[48px] px-4 rounded-[12px] border border-[var(--borde)] text-[16px] font-semibold text-[var(--texto)] focus:border-[var(--azul-marca)] outline-none tabular-nums focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2"
                                                />
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* ============================================================== */}
                    {/* TARJETA DE RESUMEN BLANCA (4 columnas, sticky top 96 px)      */}
                    {/* ============================================================== */}
                    <div className="hidden lg:block lg:col-span-4 sticky top-24">
                        <div
                            style={{
                                borderRadius: '24px',
                                border: '1px solid var(--borde)',
                                backgroundColor: '#FFFFFF',
                                boxShadow: 'var(--sombra-tarjeta)'
                            }}
                            className="w-full p-8 text-[var(--texto)] flex flex-col justify-between"
                        >
                            <div className="space-y-6">
                                <h2 className="text-[20px] font-bold text-[var(--texto)]">
                                    Resumen del pedido
                                </h2>

                                <div className="space-y-3 text-[16px]">
                                    {/* Fila cantidad de bidones */}
                                    <div className="flex items-center justify-between">
                                        <span className="text-[var(--texto)] font-normal">
                                            {cantidadBidones} {cantidadBidones === 1 ? 'bidón' : 'bidones'}
                                        </span>
                                        <span className="text-[var(--texto)] font-normal tabular-nums">
                                            S/ {subtotalAgua.toFixed(2)}
                                        </span>
                                    </div>

                                    {/* Fila Envases nuevos (solo si tipoEnvases === 'nuevos') */}
                                    {tipoEnvases === 'nuevos' && k > 0 && (
                                        <div className="flex items-center justify-between">
                                            <span className="text-[var(--texto)] font-normal">
                                                {k} {k === 1 ? 'envase nuevo' : 'envases nuevos'}
                                            </span>
                                            <span className="text-[var(--texto)] font-normal tabular-nums">
                                                S/ {subtotalEnvases.toFixed(2)}
                                            </span>
                                        </div>
                                    )}

                                    {/* Fila Envío */}
                                    <div className="flex items-center justify-between">
                                        <span className="text-[var(--texto)] font-normal">
                                            Envío a tu local
                                        </span>
                                        <span className="text-[var(--verde)] font-semibold">
                                            Gratis
                                        </span>
                                    </div>

                                    {/* Fila Entrega */}
                                    <div className="flex items-start justify-between gap-3">
                                        <span className="text-[var(--texto)] font-normal shrink-0">
                                            Entrega
                                        </span>
                                        {pasoActual >= 2 ? (
                                            <div className="text-right flex flex-col items-end">
                                                <span className="text-[var(--texto-secundario)] font-normal whitespace-nowrap">
                                                    {textoEntregaFecha}
                                                </span>
                                                <span className="text-[14px] text-[var(--texto-secundario)] font-normal whitespace-nowrap">
                                                    {textoRangoHorario}
                                                </span>
                                            </div>
                                        ) : (
                                            <span className="text-[var(--texto-secundario)] font-normal text-right">
                                                Por definir
                                            </span>
                                        )}
                                    </div>

                                    {/* Fila Pago */}
                                    <div className="flex items-start justify-between gap-3">
                                        <span className="text-[var(--texto)] font-normal shrink-0">
                                            Pago
                                        </span>
                                        <span className="text-[var(--texto-secundario)] font-normal text-right">
                                            {pasoActual >= 3 ? textoPagoResumen : 'Por elegir'}
                                        </span>
                                    </div>
                                </div>

                                {/* Bloque del total */}
                                <div className="pt-4 border-t border-[var(--borde)] flex items-baseline justify-between">
                                    <span className="text-[16px] font-normal text-[var(--texto)]">
                                        Total a pagar
                                    </span>
                                    <div className="text-right">
                                        <span className="text-[28px] font-bold text-[var(--texto)] tabular-nums leading-none">
                                            S/ {totalPagar.toFixed(2)}
                                        </span>
                                        <p className="text-[14px] text-[var(--texto-secundario)] font-normal mt-1 mb-0">
                                            Incluye IGV
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Botones al pie del resumen */}
                            <div className="pt-6 space-y-3">
                                {pasoActual > 1 && (
                                    <div className="text-center">
                                        <button
                                            type="button"
                                            onClick={handleAtras}
                                            className="text-[15px] font-semibold text-[var(--azul-marca)] hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none"
                                        >
                                            Atrás
                                        </button>
                                    </div>
                                )}

                                {pasoActual === 1 ? (
                                    <button
                                        type="button"
                                        onClick={handleContinuarPaso1}
                                        disabled={!esValidoPaso1}
                                        style={
                                            esValidoPaso1
                                                ? { background: 'linear-gradient(100deg, var(--azul-boton-inicio), var(--azul-boton-fin))' }
                                                : { backgroundColor: '#E2E8F0', color: '#94A3B8' }
                                        }
                                        className={`w-full h-[52px] rounded-[14px] text-[16px] font-semibold flex items-center justify-center transition-all ${
                                            esValidoPaso1
                                                ? 'text-white hover:brightness-[1.05] cursor-pointer shadow-xs focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none'
                                                : 'cursor-not-allowed shadow-none'
                                        }`}
                                    >
                                        Continuar
                                    </button>
                                ) : pasoActual === 2 ? (
                                    <button
                                        type="button"
                                        onClick={handleContinuarPaso2}
                                        disabled={!esValidoPaso2}
                                        style={
                                            esValidoPaso2
                                                ? { background: 'linear-gradient(100deg, var(--azul-boton-inicio), var(--azul-boton-fin))' }
                                                : { backgroundColor: '#E2E8F0', color: '#94A3B8' }
                                        }
                                        className={`w-full h-[52px] rounded-[14px] text-[16px] font-semibold flex items-center justify-center transition-all ${
                                            esValidoPaso2
                                                ? 'text-white hover:brightness-[1.05] cursor-pointer shadow-xs focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none'
                                                : 'cursor-not-allowed shadow-none'
                                        }`}
                                    >
                                        Continuar
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={handleConfirmarPedido}
                                        disabled={procesando || !esValidoPaso3}
                                        style={
                                            esValidoPaso3 && !procesando
                                                ? { background: 'linear-gradient(100deg, var(--azul-boton-inicio), var(--azul-boton-fin))' }
                                                : { backgroundColor: '#E2E8F0', color: '#94A3B8' }
                                        }
                                        className={`w-full h-[52px] rounded-[14px] text-[16px] font-semibold flex items-center justify-center transition-all ${
                                            esValidoPaso3 && !procesando
                                                ? 'text-white hover:brightness-[1.05] cursor-pointer shadow-xs focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none'
                                                : 'cursor-not-allowed shadow-none'
                                        }`}
                                    >
                                        {procesando ? 'Enviando...' : 'Confirmar pedido'}
                                    </button>
                                )}

                                {/* Mensaje informativo bajo el botón */}
                                <p className="text-[14px] text-[var(--texto-secundario)] font-normal text-left leading-relaxed pt-1">
                                    La planta confirma el turno de entrega y te avisa por WhatsApp antes de llegar.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ============================================================== */}
            {/* BARRA INFERIOR PARA MÓVIL                                      */}
            {/* ============================================================== */}
            <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[var(--borde)] shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
                {/* Desglose desplegable */}
                {resumenMovilAbierto && (
                    <div className="p-5 border-b border-[var(--borde)] max-h-[55vh] overflow-y-auto space-y-4 text-[14px] bg-white">
                        <div className="flex items-center justify-between pb-2 border-b border-[var(--borde)]">
                            <span className="font-semibold text-[var(--texto)] text-[15px]">Resumen del pedido</span>
                            <button
                                type="button"
                                onClick={() => setResumenMovilAbierto(false)}
                                className="text-[var(--texto-secundario)] hover:text-[var(--texto)]"
                            >
                                <ChevronDown className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="space-y-2">
                            <div className="flex justify-between">
                                <span className="text-[var(--texto)]">{cantidadBidones} {cantidadBidones === 1 ? 'bidón' : 'bidones'}</span>
                                <span className="text-[var(--texto)] tabular-nums">S/ {subtotalAgua.toFixed(2)}</span>
                            </div>
                            {tipoEnvases === 'nuevos' && k > 0 && (
                                <div className="flex justify-between">
                                    <span className="text-[var(--texto)]">{k} {k === 1 ? 'envase nuevo' : 'envases nuevos'}</span>
                                    <span className="text-[var(--texto)] tabular-nums">S/ {subtotalEnvases.toFixed(2)}</span>
                                </div>
                            )}
                            <div className="flex justify-between">
                                <span className="text-[var(--texto)]">Envío a tu local</span>
                                <span className="text-[var(--verde)] font-semibold">Gratis</span>
                            </div>
                            <div className="flex justify-between items-start gap-3">
                                <span className="text-[var(--texto)] shrink-0">Entrega</span>
                                {pasoActual >= 2 ? (
                                    <div className="text-right flex flex-col items-end">
                                        <span className="text-[var(--texto-secundario)] whitespace-nowrap">
                                            {textoEntregaFecha}
                                        </span>
                                        <span className="text-[13px] text-[var(--texto-secundario)] whitespace-nowrap">
                                            {textoRangoHorario}
                                        </span>
                                    </div>
                                ) : (
                                    <span className="text-[var(--texto-secundario)] text-right">Por definir</span>
                                )}
                            </div>
                            <div className="flex justify-between items-start gap-3">
                                <span className="text-[var(--texto)] shrink-0">Pago</span>
                                <span className="text-[var(--texto-secundario)] text-right">{pasoActual >= 3 ? textoPagoResumen : 'Por elegir'}</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Barra fija visible */}
                <div className="p-4 flex items-center justify-between gap-3">
                    {/* Botón Atrás a la izquierda si paso > 1 */}
                    {pasoActual > 1 && (
                        <button
                            type="button"
                            onClick={handleAtras}
                            className="text-[var(--azul-marca)] text-[15px] font-semibold hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--azul-marca)] focus-visible:outline-offset-2 outline-none shrink-0"
                        >
                            Atrás
                        </button>
                    )}

                    {/* Total e indicador desplegable */}
                    <div
                        onClick={() => setResumenMovilAbierto(!resumenMovilAbierto)}
                        className="flex flex-col cursor-pointer select-none"
                    >
                        <div className="flex items-center gap-1">
                            <span className="text-[12px] text-[var(--texto-secundario)]">Total a pagar</span>
                            {resumenMovilAbierto ? (
                                <ChevronDown className="w-3.5 h-3.5 text-[var(--texto-secundario)]" />
                            ) : (
                                <ChevronUp className="w-3.5 h-3.5 text-[var(--texto-secundario)]" />
                            )}
                        </div>
                        <span className="text-[20px] font-bold text-[var(--texto)] tabular-nums leading-tight">
                            S/ {totalPagar.toFixed(2)}
                        </span>
                    </div>

                    {/* Botón principal */}
                    <div className="flex items-center gap-2 flex-1 justify-end max-w-[200px]">
                        {pasoActual === 1 ? (
                            <button
                                type="button"
                                onClick={handleContinuarPaso1}
                                disabled={!esValidoPaso1}
                                style={
                                    esValidoPaso1
                                        ? { background: 'linear-gradient(100deg, var(--azul-boton-inicio), var(--azul-boton-fin))' }
                                        : { backgroundColor: '#E2E8F0', color: '#94A3B8' }
                                }
                                className={`w-full h-[48px] rounded-[12px] text-[15px] font-semibold flex items-center justify-center ${
                                    esValidoPaso1 ? 'text-white cursor-pointer' : 'cursor-not-allowed'
                                }`}
                            >
                                Continuar
                            </button>
                        ) : pasoActual === 2 ? (
                            <button
                                type="button"
                                onClick={handleContinuarPaso2}
                                disabled={!esValidoPaso2}
                                style={
                                    esValidoPaso2
                                        ? { background: 'linear-gradient(100deg, var(--azul-boton-inicio), var(--azul-boton-fin))' }
                                        : { backgroundColor: '#E2E8F0', color: '#94A3B8' }
                                }
                                className={`w-full h-[48px] rounded-[12px] text-[15px] font-semibold flex items-center justify-center ${
                                    esValidoPaso2 ? 'text-white cursor-pointer' : 'cursor-not-allowed'
                                }`}
                            >
                                Continuar
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={handleConfirmarPedido}
                                disabled={procesando || !esValidoPaso3}
                                style={
                                    esValidoPaso3 && !procesando
                                        ? { background: 'linear-gradient(100deg, var(--azul-boton-inicio), var(--azul-boton-fin))' }
                                        : { backgroundColor: '#E2E8F0', color: '#94A3B8' }
                                }
                                className={`w-full h-[48px] rounded-[12px] text-[15px] font-semibold flex items-center justify-center ${
                                    esValidoPaso3 && !procesando ? 'text-white cursor-pointer' : 'cursor-not-allowed'
                                }`}
                            >
                                {procesando ? 'Enviando...' : 'Confirmar'}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
