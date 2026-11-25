import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import {
    Check,
    ChevronDown,
    ChevronUp,
    Clock,
    MapPin,
    ArrowLeft,
    RefreshCw,
    Droplets,
    Truck,
    Banknote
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
    const dias = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
    return `${dias[fecha.getDay()]}, ${fecha.getDate()} de ${meses[fecha.getMonth()]}`;
}

function formatearFechaResumen(fecha) {
    const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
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

    // Tipo de envase: 'vacios' (Entrego mis vacíos) | 'nuevos' (Comprar envases nuevos)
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
    const [opcionEfectivo, setOpcionEfectivo] = useState('exacto'); // 'exacto' | '50' | '100' | '200' | 'otro'
    const [montoOtroEfectivo, setMontoOtroEfectivo] = useState('');

    // ==========================================
    // 6. TOTALES Y CÁLCULOS
    // ==========================================
    const k = tipoEnvases === 'nuevos' ? (isNaN(envasesNuevos) ? 0 : envasesNuevos) : 0;
    const subtotalAgua = (cantidadBidones >= 5 ? cantidadBidones : 0) * PRECIO_RECARGA;
    const subtotalEnvases = k * PRECIO_ENVASE_NUEVO;
    const totalPagar = subtotalAgua + subtotalEnvases;
    const totalLitros = (cantidadBidones >= 5 ? cantidadBidones : 0) * 20;

    // Actualizar valor de "Otro" en efectivo por defecto al total si está vacío
    useEffect(() => {
        if (opcionEfectivo === 'otro' && !montoOtroEfectivo) {
            setMontoOtroEfectivo(totalPagar.toFixed(2));
        }
    }, [opcionEfectivo, totalPagar, montoOtroEfectivo]);

    // Billetes dinámicos > totalPagar
    const billetesDisponibles = useMemo(() => {
        return [50, 100, 200].filter((b) => b >= totalPagar);
    }, [totalPagar]);

    // Cálculo dinámico de vuelto en efectivo
    const vueltoCalculado = useMemo(() => {
        if (metodoPago !== 'efectivo' || opcionEfectivo === 'exacto') return 0;
        let billete = 0;
        if (opcionEfectivo === 'otro') {
            billete = parseFloat(montoOtroEfectivo) || 0;
        } else {
            billete = parseFloat(opcionEfectivo) || 0;
        }
        if (billete > totalPagar) {
            return billete - totalPagar;
        }
        return 0;
    }, [metodoPago, opcionEfectivo, montoOtroEfectivo, totalPagar]);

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
        return formatearFechaResumen(fechaObj);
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
            const maxPermitido = Math.max(15000, totalPagar + 2000);
            return !isNaN(num) && Number.isFinite(num) && num >= totalPagar && num <= maxPermitido;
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
                setErrorReceptor('Ingresa el nombre y un celular válido de 9 dígitos.');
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
            ? formatearFechaResumen(fechaHoy)
            : formatearFechaResumen(fechaManana);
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
                observaciones: `Receptor: ${receptorTexto}. ${quienRecibe === 'otra_persona' ? `Teléfono: ${telefonoReceptor}` : ''} ${vueltoCalculado > 0 ? `(Chofer lleva vuelto de S/ ${vueltoCalculado.toFixed(2)})` : ''}`.trim()
            });

            if (res?.data) {
                const nuevoPedidoReal = {
                    ...res.data,
                    codigo: res.data.codigo || res.data.codigo_pedido,
                    turno: turnoTexto,
                    recibe: receptorTexto,
                    direccion: res.data.direccion || direccion.trim(),
                    referencia: res.data.referencia || referencia.trim(),
                    metodoPagoResumen: metodoPago === 'efectivo' ? 'Efectivo al recibir' : 'Yape o transferencia',
                    vueltoEsperado: vueltoCalculado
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
    // 8. PANTALLA DE CONFIRMACIÓN ELEVADA Y LIMPIA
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
            <div className="w-full min-h-[85vh] bg-slate-50/50 flex items-center justify-center p-4 sm:p-6">
                <div className="w-full max-w-lg mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 flex flex-col items-center text-center space-y-6">
                    {/* Imagen real del producto */}
                    <div className="w-24 h-32 flex items-center justify-center">
                        <img
                            src="/bidon-starlife-20l.webp"
                            alt="Bidón StarLife 20L"
                            className="w-full h-full object-contain"
                        />
                    </div>

                    <div className="space-y-1">
                        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                            Pedido registrado
                        </h1>
                        <p className="text-sm text-slate-500 font-mono">
                            Pedido #{codigoLimpio}
                        </p>
                    </div>

                    {/* Resumen limpio */}
                    <div className="w-full text-left space-y-3 pt-2 text-sm">
                        <div className="space-y-1.5 pb-3 border-b border-slate-100">
                            <div className="flex justify-between">
                                <span className="text-slate-700">{cantBidones} {cantBidones === 1 ? 'bidón de 20L' : 'bidones de 20L'}</span>
                                <span className="font-semibold text-slate-900 tabular-nums">S/ {subtotalAguaConf.toFixed(2)}</span>
                            </div>
                            {cantEnvases > 0 && (
                                <div className="flex justify-between">
                                    <span className="text-slate-700">{cantEnvases} {cantEnvases === 1 ? 'envase nuevo' : 'envases nuevos'}</span>
                                    <span className="font-semibold text-slate-900 tabular-nums">S/ {subtotalEnvasesConf.toFixed(2)}</span>
                                </div>
                            )}
                            <div className="flex justify-between">
                                <span className="text-slate-700">Envío a tu dirección</span>
                                <span className="font-semibold text-emerald-600">Gratis</span>
                            </div>
                        </div>

                        <div className="space-y-1 text-xs text-slate-600 pb-3 border-b border-slate-100">
                            <p><span className="text-slate-400">Entrega:</span> {pedidoConfirmado.turno}</p>
                            <p className="break-words"><span className="text-slate-400">Dirección:</span> {pedidoConfirmado.direccion}</p>
                            <p><span className="text-slate-400">Recibe:</span> {pedidoConfirmado.recibe}</p>
                            <p><span className="text-slate-400">Pago:</span> {pedidoConfirmado.metodoPagoResumen}</p>
                        </div>

                        <div className="flex items-baseline justify-between pt-1">
                            <span className="text-sm font-semibold text-slate-900">Total a pagar</span>
                            <div className="text-right">
                                <span className="text-2xl font-bold text-slate-900 tabular-nums">
                                    S/ {totalFormateado}
                                </span>
                                <p className="text-xs text-slate-400">Incluye IGV</p>
                            </div>
                        </div>
                    </div>

                    {/* Acciones */}
                    {esYape ? (
                        <div className="w-full space-y-3 pt-2">
                            <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200">
                                Transfiere por Yape o Plin al <strong>942 909 367</strong> y envía tu captura para despachar tu pedido.
                            </p>
                            <div className="flex flex-col gap-2">
                                <a
                                    href={`https://wa.me/51942909367?text=${encodeURIComponent(
                                        `Hola, envío la captura de mi pedido #${codigoLimpio} por S/ ${totalFormateado}.`
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full h-11 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center transition-colors cursor-pointer"
                                >
                                    Enviar captura por WhatsApp
                                </a>
                                <button
                                    type="button"
                                    onClick={() => navigate('/cliente')}
                                    className="w-full h-11 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm transition-colors cursor-pointer"
                                >
                                    Ir a mi panel
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="w-full space-y-3 pt-2">
                            <p className="text-xs text-slate-500">
                                {pedidoConfirmado.vueltoEsperado > 0
                                    ? `El chofer llevará S/ ${pedidoConfirmado.vueltoEsperado.toFixed(2)} de vuelto exacto.`
                                    : 'La planta confirmará tu turno por WhatsApp antes de llegar.'}
                            </p>
                            <button
                                type="button"
                                onClick={() => navigate('/cliente')}
                                className="w-full h-11 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm flex items-center justify-center transition-colors cursor-pointer"
                            >
                                Ir a mi panel
                            </button>
                        </div>
                    )}

                    <div className="pt-1 text-center">
                        <button
                            type="button"
                            onClick={handleHacerOtroPedido}
                            className="text-xs font-semibold text-sky-600 hover:underline cursor-pointer"
                        >
                            Hacer otro pedido
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // ==========================================
    // 9. VISTA PRINCIPAL DEL ASISTENTE DE PEDIDO
    // ==========================================
    return (
        <div className="w-full text-slate-900 pb-20 font-sans">
            <div className="w-full max-w-5xl mx-auto">

                {/* Enlace volver y encabezado limpio */}
                <div className="mb-6">
                    <Link
                        to="/cliente"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600 hover:underline mb-2 cursor-pointer"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Volver a mi panel
                    </Link>
                    <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                        Solicitar pedido
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Agua de mesa en bidones de 20 litros con entrega directa a tu puerta
                    </p>
                </div>

                {/* ============================================================== */}
                {/* STEPPER DIRECTO SOBRE EL FONDO (CON ICONOS Y PROPORCIONES)    */}
                {/* ============================================================== */}
                <div className="w-full max-w-md mx-auto mb-10 px-2">
                    <div className="relative flex items-center justify-between">
                        {/* Línea base */}
                        <div className="absolute top-[18px] left-6 right-6 h-0.5 bg-slate-200 z-0" />
                        {/* Línea activa */}
                        <div
                            className="absolute top-[18px] left-6 h-0.5 bg-sky-600 transition-all duration-300 z-0"
                            style={{ width: pasoActual === 1 ? '0%' : pasoActual === 2 ? '50%' : 'calc(100% - 3rem)' }}
                        />

                        {/* Paso 1: Pedido (Droplets) */}
                        <div className="relative z-10 flex flex-col items-center">
                            <button
                                type="button"
                                onClick={() => pasoActual > 1 && setPasoActual(1)}
                                disabled={pasoActual === 1}
                                aria-label="Paso 1: Pedido"
                                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${pasoActual > 1
                                        ? 'bg-sky-600 text-white cursor-pointer hover:bg-sky-700'
                                        : pasoActual === 1
                                            ? 'bg-sky-600 text-white ring-4 ring-sky-100 shadow-xs'
                                            : 'bg-white border-2 border-slate-300 text-slate-400'
                                    }`}
                            >
                                {pasoActual > 1 ? (
                                    <Check className="w-4 h-4 stroke-[3]" />
                                ) : (
                                    <Droplets className="w-4 h-4" />
                                )}
                            </button>
                            <span className={`text-xs font-semibold mt-1.5 select-none ${pasoActual >= 1 ? 'text-slate-900' : 'text-slate-400'}`}>
                                Pedido
                            </span>
                        </div>

                        {/* Paso 2: Entrega (Truck) */}
                        <div className="relative z-10 flex flex-col items-center">
                            <button
                                type="button"
                                onClick={() => pasoActual > 2 && setPasoActual(2)}
                                disabled={pasoActual <= 2}
                                aria-label="Paso 2: Entrega"
                                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${pasoActual > 2
                                        ? 'bg-sky-600 text-white cursor-pointer hover:bg-sky-700'
                                        : pasoActual === 2
                                            ? 'bg-sky-600 text-white ring-4 ring-sky-100 shadow-xs'
                                            : 'bg-white border-2 border-slate-300 text-slate-400'
                                    }`}
                            >
                                {pasoActual > 2 ? (
                                    <Check className="w-4 h-4 stroke-[3]" />
                                ) : (
                                    <Truck className="w-4 h-4" />
                                )}
                            </button>
                            <span className={`text-xs font-semibold mt-1.5 select-none ${pasoActual >= 2 ? 'text-slate-900' : 'text-slate-400'}`}>
                                Entrega
                            </span>
                        </div>

                        {/* Paso 3: Pago (Banknote) */}
                        <div className="relative z-10 flex flex-col items-center">
                            <div
                                aria-label="Paso 3: Pago"
                                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${pasoActual === 3
                                        ? 'bg-sky-600 text-white ring-4 ring-sky-100 shadow-xs'
                                        : 'bg-white border-2 border-slate-300 text-slate-400'
                                    }`}
                            >
                                <Banknote className="w-4 h-4" />
                            </div>
                            <span className={`text-xs font-semibold mt-1.5 select-none ${pasoActual === 3 ? 'text-slate-900' : 'text-slate-400'}`}>
                                Pago
                            </span>
                        </div>
                    </div>
                </div>

                {/* ============================================================== */}
                {/* GRID: CONTENIDO (8 cols) + RESUMEN (4 cols)                    */}
                {/* ============================================================== */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

                    {/* TARJETA DEL PASO ACTIVO (Redondez proporcional rounded-2xl) */}
                    <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-8 shadow-xs">

                        {/* ========================================== */}
                        {/* PASO 1: PEDIDO (CANTIDAD Y ENVASES)        */}
                        {/* ========================================== */}
                        {pasoActual === 1 && (
                            <div className="space-y-8">
                                <div>
                                    <h2 className="text-lg font-bold text-slate-900">
                                        ¿Cuántos bidones necesitas?
                                    </h2>
                                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                                        Tarifa: S/ 8.00 por recarga de 20 litros • Pedido mínimo: 5 bidones
                                    </p>
                                </div>

                                {/* Muestra directa del producto real: SIN tarjeta anidada */}
                                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 pt-1">
                                    {/* Fotografía de producto auténtica */}
                                    <div className="shrink-0 flex flex-col items-center">
                                        <img
                                            src="/bidon-starlife-20l.webp"
                                            alt="Bidón de Agua Purificada StarLife 20 Litros"
                                            className="w-32 sm:w-40 h-auto object-contain select-none drop-shadow-xs"
                                        />
                                        <span className="text-[11px] text-slate-400 font-medium mt-1">
                                            Bidón de 20 L
                                        </span>
                                    </div>

                                    {/* Controles de Cantidad */}
                                    <div className="flex-1 w-full space-y-4">
                                        <div>
                                            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                                                Cantidad de bidones
                                            </span>

                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={handleDecrementarCantidad}
                                                    disabled={cantidadBidones <= 5}
                                                    aria-label="Disminuir cantidad"
                                                    style={{ touchAction: 'manipulation' }}
                                                    className="w-11 h-11 rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-all cursor-pointer select-none font-bold text-lg"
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
                                                    className="w-20 h-11 text-center text-xl font-bold text-slate-900 tabular-nums bg-white border border-slate-300 focus:border-sky-600 rounded-lg outline-none transition-colors"
                                                />

                                                <button
                                                    type="button"
                                                    onClick={handleIncrementarCantidad}
                                                    disabled={cantidadBidones >= 200}
                                                    aria-label="Aumentar cantidad"
                                                    style={{ touchAction: 'manipulation' }}
                                                    className="w-11 h-11 rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-all cursor-pointer select-none font-bold text-lg"
                                                >
                                                    +
                                                </button>

                                                <span className="text-sm text-slate-600 font-medium ml-1">
                                                    bidones
                                                </span>
                                            </div>

                                            {errorCantidadMinima || cantidadBidones < 5 ? (
                                                <p className="text-xs text-rose-600 font-medium mt-1.5">
                                                    El pedido mínimo para despacho es de 5 bidones
                                                </p>
                                            ) : (
                                                <p className="text-xs text-slate-500 mt-1.5">
                                                    Equivale a {totalLitros} litros de agua de mesa
                                                </p>
                                            )}
                                        </div>

                                        {/* Atajos de cantidad limpios con rounded-lg */}
                                        <div className="pt-1">
                                            <span className="block text-xs text-slate-500 font-medium mb-1.5">
                                                Atajos rápidos:
                                            </span>
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                {[5, 10, 15, 20, 30].map((num) => {
                                                    const seleccionado = cantidadBidones === num;
                                                    return (
                                                        <button
                                                            key={num}
                                                            type="button"
                                                            onClick={() => handleAtajoCantidad(num)}
                                                            style={{ touchAction: 'manipulation' }}
                                                            className={`h-9 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer select-none tabular-nums active:scale-95 ${seleccionado
                                                                    ? 'bg-sky-600 text-white shadow-xs'
                                                                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                                                                }`}
                                                        >
                                                            {num}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="border-b border-slate-100" />

                                {/* Bloque de Envases: Opciones limpias con rounded-xl */}
                                <div className="space-y-3">
                                    <div>
                                        <h3 className="text-base font-bold text-slate-900">
                                            ¿Tienes bidones vacíos para entregar al chofer?
                                        </h3>
                                        <p className="text-xs text-slate-500 mt-0.5">
                                            Aceptamos bidones en buen estado de cualquier marca.
                                        </p>
                                    </div>

                                    <div role="radiogroup" aria-label="Selección de tipo de envase" className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {/* Opción 1: Vacíos */}
                                        <div
                                            onClick={() => handleSeleccionarTipoEnvases('vacios')}
                                            role="radio"
                                            aria-checked={tipoEnvases === 'vacios'}
                                            tabIndex={0}
                                            onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && handleSeleccionarTipoEnvases('vacios')}
                                            className={`p-4 rounded-xl border transition-all cursor-pointer select-none flex flex-col justify-between gap-3 ${tipoEnvases === 'vacios'
                                                    ? 'border-sky-600 bg-sky-50/40 ring-1 ring-sky-600'
                                                    : 'border-slate-200 bg-white hover:border-slate-300'
                                                }`}
                                        >
                                            <div className="flex items-start gap-3">
                                                <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${tipoEnvases === 'vacios' ? 'border-sky-600 bg-sky-600 text-white' : 'border-slate-300 bg-white'
                                                    }`}>
                                                    {tipoEnvases === 'vacios' && <Check className="w-3 h-3 stroke-[3]" />}
                                                </div>
                                                <div className="space-y-0.5">
                                                    <span className="text-sm font-semibold text-slate-900 block">
                                                        Sí, entregaré mis vacíos
                                                    </span>
                                                    <p className="text-xs text-slate-500 leading-normal">
                                                        Entregas tus vacíos y solo pagas la recarga del agua.
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                                                <span className="text-slate-500 font-medium">Costo por envase</span>
                                                <span className="font-semibold text-emerald-600">Gratis</span>
                                            </div>
                                        </div>

                                        {/* Opción 2: Nuevos */}
                                        <div
                                            onClick={() => handleSeleccionarTipoEnvases('nuevos')}
                                            role="radio"
                                            aria-checked={tipoEnvases === 'nuevos'}
                                            tabIndex={0}
                                            onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && handleSeleccionarTipoEnvases('nuevos')}
                                            className={`p-4 rounded-xl border transition-all cursor-pointer select-none flex flex-col justify-between gap-3 ${tipoEnvases === 'nuevos'
                                                    ? 'border-sky-600 bg-sky-50/40 ring-1 ring-sky-600'
                                                    : 'border-slate-200 bg-white hover:border-slate-300'
                                                }`}
                                        >
                                            <div className="flex items-start gap-3">
                                                <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${tipoEnvases === 'nuevos' ? 'border-sky-600 bg-sky-600 text-white' : 'border-slate-300 bg-white'
                                                    }`}>
                                                    {tipoEnvases === 'nuevos' && <Check className="w-3 h-3 stroke-[3]" />}
                                                </div>
                                                <div className="space-y-0.5">
                                                    <span className="text-sm font-semibold text-slate-900 block">
                                                        No, necesito envases nuevos
                                                    </span>
                                                    <p className="text-xs text-slate-500 leading-normal">
                                                        Bidones nuevos de policarbonato para tu propiedad.
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                                                <span className="text-slate-500 font-medium">Costo por envase</span>
                                                <span className="font-semibold text-slate-900">S/ 25.00</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Selector de envases nuevos sin caja amarilla chillona */}
                                    {tipoEnvases === 'nuevos' && (
                                        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                            <div>
                                                <span className="text-xs font-semibold text-slate-800 block">
                                                    ¿Cuántos envases nuevos deseas comprar?
                                                </span>
                                                <p className="text-xs text-slate-500 mt-0.5">
                                                    {envasesNuevos} envases x S/ 25.00 = <strong className="text-slate-900 font-semibold">S/ {(envasesNuevos * PRECIO_ENVASE_NUEVO).toFixed(2)}</strong>
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={handleDecrementarEnvasesNuevos}
                                                    disabled={envasesNuevos <= 0}
                                                    aria-label="Disminuir envases nuevos"
                                                    style={{ touchAction: 'manipulation' }}
                                                    className="w-9 h-9 rounded-lg bg-white border border-slate-300 text-slate-800 font-bold flex items-center justify-center hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer select-none active:scale-95"
                                                >
                                                    −
                                                </button>
                                                <input
                                                    type="text"
                                                    inputMode="numeric"
                                                    pattern="[0-9]*"
                                                    value={envasesNuevosInput}
                                                    onChange={(e) => handleCambiarEnvasesNuevos(e.target.value)}
                                                    onBlur={handleBlurEnvasesNuevos}
                                                    aria-label="Cantidad de envases nuevos"
                                                    className="w-14 h-9 text-center font-bold text-base rounded-lg border border-slate-300 bg-white text-slate-900"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={handleIncrementarEnvasesNuevos}
                                                    disabled={envasesNuevos >= 200}
                                                    aria-label="Aumentar envases nuevos"
                                                    style={{ touchAction: 'manipulation' }}
                                                    className="w-9 h-9 rounded-lg bg-white border border-slate-300 text-slate-800 font-bold flex items-center justify-center hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer select-none active:scale-95"
                                                >
                                                    +
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* ========================================== */}
                        {/* PASO 2: ENTREGA (DÍA, HORARIO, DIRECCIÓN)  */}
                        {/* ========================================== */}
                        {pasoActual === 2 && (
                            <div className="space-y-8">
                                <div>
                                    <h2 className="text-lg font-bold text-slate-900">
                                        ¿Dónde y cuándo entregamos tu pedido?
                                    </h2>
                                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                                        Elige tu día y horario de preferencia.
                                    </p>
                                </div>

                                {/* Dirección */}
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                                            <MapPin className="w-3.5 h-3.5 text-slate-500" />
                                            Dirección de entrega
                                        </span>
                                        {!editandoDireccion && (
                                            <button
                                                type="button"
                                                onClick={handleAbrirEditarDireccion}
                                                className="text-xs font-semibold text-sky-600 hover:underline cursor-pointer"
                                            >
                                                Modificar
                                            </button>
                                        )}
                                    </div>

                                    {!editandoDireccion ? (
                                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm">
                                            <p className="font-semibold text-slate-900">
                                                {direccion || 'Dirección de tu local o domicilio'}
                                            </p>
                                            {referencia && (
                                                <p className="text-xs text-slate-500 mt-0.5">
                                                    Referencia: {referencia}
                                                </p>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                                            <div>
                                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                                    Dirección completa
                                                </label>
                                                <input
                                                    type="text"
                                                    value={tempDireccion}
                                                    onChange={(e) => setTempDireccion(e.target.value.slice(0, 200))}
                                                    placeholder="Ej. Av. Pacífico 450, Urb. Buenos Aires"
                                                    maxLength={200}
                                                    className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-base text-slate-900 focus:border-sky-600 outline-none"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                                    Referencia para el chofer
                                                </label>
                                                <input
                                                    type="text"
                                                    value={tempReferencia}
                                                    onChange={(e) => setTempReferencia(e.target.value.slice(0, 150))}
                                                    placeholder="Ej. Frente al parque, portón blanco"
                                                    maxLength={150}
                                                    className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-base text-slate-900 focus:border-sky-600 outline-none"
                                                />
                                            </div>

                                            <div className="flex items-center gap-2 pt-1">
                                                <button
                                                    type="button"
                                                    onClick={handleGuardarDireccion}
                                                    className="h-9 px-4 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
                                                >
                                                    Guardar
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setEditandoDireccion(false)}
                                                    className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-100 cursor-pointer"
                                                >
                                                    Cancelar
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="border-b border-slate-100" />

                                {/* Día de entrega */}
                                <div className="space-y-3">
                                    <span className="text-xs font-semibold text-slate-700 block">
                                        Día de entrega
                                    </span>

                                    <div role="radiogroup" aria-label="Selección de día de entrega" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {/* Hoy */}
                                        <div
                                            onClick={() => !hoyDeshabilitado && setDiaEntrega('hoy')}
                                            role="radio"
                                            aria-checked={diaEntrega === 'hoy'}
                                            tabIndex={hoyDeshabilitado ? -1 : 0}
                                            onKeyDown={(e) => !hoyDeshabilitado && (e.key === ' ' || e.key === 'Enter') && setDiaEntrega('hoy')}
                                            className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-2 select-none ${hoyDeshabilitado
                                                    ? 'border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed'
                                                    : diaEntrega === 'hoy'
                                                        ? 'border-sky-600 bg-sky-50/40 ring-1 ring-sky-600 cursor-pointer'
                                                        : 'border-slate-200 bg-white hover:border-slate-300 cursor-pointer'
                                                }`}
                                        >
                                            <div className="flex items-start gap-2.5">
                                                <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${diaEntrega === 'hoy' && !hoyDeshabilitado
                                                        ? 'border-sky-600 bg-sky-600 text-white'
                                                        : 'border-slate-300 bg-white'
                                                    }`}>
                                                    {diaEntrega === 'hoy' && !hoyDeshabilitado && <Check className="w-3 h-3 stroke-[3]" />}
                                                </div>
                                                <div>
                                                    <span className="text-sm font-semibold text-slate-900 block">
                                                        Hoy ({formatearFechaCorta(fechaHoy)})
                                                    </span>
                                                    <p className="text-xs text-slate-500 mt-0.5">
                                                        {hoyDeshabilitado
                                                            ? 'Ya no hay turnos para hoy (corte a las 2:00 pm)'
                                                            : 'Ruta activa del día'}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Mañana */}
                                        <div
                                            onClick={() => setDiaEntrega('manana')}
                                            role="radio"
                                            aria-checked={diaEntrega === 'manana'}
                                            tabIndex={0}
                                            onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && setDiaEntrega('manana')}
                                            className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-2 select-none cursor-pointer ${diaEntrega === 'manana'
                                                    ? 'border-sky-600 bg-sky-50/40 ring-1 ring-sky-600'
                                                    : 'border-slate-200 bg-white hover:border-slate-300'
                                                }`}
                                        >
                                            <div className="flex items-start gap-2.5">
                                                <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${diaEntrega === 'manana'
                                                        ? 'border-sky-600 bg-sky-600 text-white'
                                                        : 'border-slate-300 bg-white'
                                                    }`}>
                                                    {diaEntrega === 'manana' && <Check className="w-3 h-3 stroke-[3]" />}
                                                </div>
                                                <div>
                                                    <span className="text-sm font-semibold text-slate-900 block">
                                                        Mañana ({formatearFechaCorta(fechaManana)})
                                                    </span>
                                                    <p className="text-xs text-slate-500 mt-0.5">
                                                        Ruta programada para mañana
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="border-b border-slate-100" />

                                {/* Horario */}
                                <div className="space-y-3">
                                    <span className="text-xs font-semibold text-slate-700 block">
                                        Horario de preferencia
                                    </span>

                                    <div className="flex items-center gap-2 flex-wrap">
                                        {[
                                            { id: 'todo_el_dia', label: 'Todo el día (8:00 - 18:00)' },
                                            { id: 'manana', label: 'Mañana (8:00 - 13:00)' },
                                            { id: 'tarde', label: 'Tarde (14:00 - 18:00)' },
                                            { id: 'otro', label: 'Otro' }
                                        ].map((chip) => {
                                            const sel = horarioPreset === chip.id;
                                            return (
                                                <button
                                                    key={chip.id}
                                                    type="button"
                                                    onClick={() => setHorarioPreset(chip.id)}
                                                    className={`h-9 px-3.5 rounded-lg text-xs font-semibold transition-all cursor-pointer select-none active:scale-95 ${sel
                                                            ? 'bg-sky-600 text-white shadow-xs'
                                                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                                                        }`}
                                                >
                                                    {chip.label}
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {/* Selectores horario otro */}
                                    {horarioPreset === 'otro' && !esDomingoEntrega && (
                                        <div className="flex items-center gap-4 pt-1 text-xs">
                                            <div className="flex items-center gap-2">
                                                <span className="font-semibold text-slate-700">Desde:</span>
                                                <select
                                                    value={horaDesde}
                                                    onChange={(e) => setHoraDesde(e.target.value)}
                                                    aria-label="Hora de inicio de entrega"
                                                    className="h-9 px-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-base font-semibold"
                                                >
                                                    {['8:00', '9:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'].map((h) => (
                                                        <option key={h} value={h}>{h}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className="font-semibold text-slate-700">Hasta:</span>
                                                <select
                                                    value={horaHasta}
                                                    onChange={(e) => setHoraHasta(e.target.value)}
                                                    aria-label="Hora límite de entrega"
                                                    className="h-9 px-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-base font-semibold"
                                                >
                                                    {['9:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'].map((h) => (
                                                        <option key={h} value={h}>{h}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="border-b border-slate-100" />

                                {/* Receptor */}
                                <div className="space-y-3">
                                    <span className="text-xs font-semibold text-slate-700 block">
                                        ¿Quién recibe el pedido?
                                    </span>

                                    <div className="w-64 h-9 p-0.5 rounded-lg bg-slate-100 flex items-center text-xs">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setQuienRecibe('yo');
                                                setErrorReceptor('');
                                            }}
                                            className={`flex-1 h-full rounded-md font-semibold transition-all cursor-pointer select-none ${quienRecibe === 'yo'
                                                    ? 'bg-white text-slate-900 shadow-xs'
                                                    : 'text-slate-600 hover:text-slate-900'
                                                }`}
                                        >
                                            Yo
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setQuienRecibe('otra_persona')}
                                            className={`flex-1 h-full rounded-md font-semibold transition-all cursor-pointer select-none ${quienRecibe === 'otra_persona'
                                                    ? 'bg-white text-slate-900 shadow-xs'
                                                    : 'text-slate-600 hover:text-slate-900'
                                                }`}
                                        >
                                            Otra persona
                                        </button>
                                    </div>

                                    {quienRecibe === 'otra_persona' && (
                                        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <div>
                                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                                        Nombre
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={nombreOtro}
                                                        onChange={(e) => setNombreOtro(e.target.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, '').slice(0, 80))}
                                                        placeholder="Nombre de quien recibe"
                                                        maxLength={80}
                                                        className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-base text-slate-900 focus:border-sky-600 outline-none"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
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
                                                        className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-base text-slate-900 focus:border-sky-600 outline-none tabular-nums"
                                                    />
                                                </div>
                                            </div>

                                            {errorReceptor && (
                                                <p className="text-xs text-rose-600 font-medium">
                                                    {errorReceptor}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* ========================================== */}
                        {/* PASO 3: PAGO (EFECTIVO Y YAPE DIGITAL)     */}
                        {/* ========================================== */}
                        {pasoActual === 3 && (
                            <div className="space-y-8">
                                <div>
                                    <h2 className="text-lg font-bold text-slate-900">
                                        ¿Cómo vas a pagar?
                                    </h2>
                                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                                        Pagas cuando el repartidor llegue con tus bidones.
                                    </p>
                                </div>

                                <div role="radiogroup" aria-label="Selección de método de pago" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {/* Opción 1: Efectivo */}
                                    <div
                                        onClick={() => setMetodoPago('efectivo')}
                                        role="radio"
                                        aria-checked={metodoPago === 'efectivo'}
                                        tabIndex={0}
                                        onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && setMetodoPago('efectivo')}
                                        className={`p-4 rounded-xl border transition-all cursor-pointer select-none flex flex-col justify-between gap-2 ${metodoPago === 'efectivo'
                                                ? 'border-sky-600 bg-sky-50/40 ring-1 ring-sky-600'
                                                : 'border-slate-200 bg-white hover:border-slate-300'
                                            }`}
                                    >
                                        <div className="flex items-start gap-2.5">
                                            <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${metodoPago === 'efectivo' ? 'border-sky-600 bg-sky-600 text-white' : 'border-slate-300 bg-white'
                                                }`}>
                                                {metodoPago === 'efectivo' && <Check className="w-3 h-3 stroke-[3]" />}
                                            </div>
                                            <div>
                                                <span className="text-sm font-semibold text-slate-900 block">
                                                    Efectivo al recibir
                                                </span>
                                                <p className="text-xs text-slate-500 mt-0.5">
                                                    Pagas al repartidor cuando entregue tu pedido.
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Opción 2: Yape */}
                                    <div
                                        onClick={() => setMetodoPago('yape')}
                                        role="radio"
                                        aria-checked={metodoPago === 'yape'}
                                        tabIndex={0}
                                        onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && setMetodoPago('yape')}
                                        className={`p-4 rounded-xl border transition-all cursor-pointer select-none flex flex-col justify-between gap-2 ${metodoPago === 'yape'
                                                ? 'border-sky-600 bg-sky-50/40 ring-1 ring-sky-600'
                                                : 'border-slate-200 bg-white hover:border-slate-300'
                                            }`}
                                    >
                                        <div className="flex items-start gap-2.5">
                                            <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${metodoPago === 'yape' ? 'border-sky-600 bg-sky-600 text-white' : 'border-slate-300 bg-white'
                                                }`}>
                                                {metodoPago === 'yape' && <Check className="w-3 h-3 stroke-[3]" />}
                                            </div>
                                            <div>
                                                <span className="text-sm font-semibold text-slate-900 block">
                                                    Yape o transferencia
                                                </span>
                                                <p className="text-xs text-slate-500 mt-0.5">
                                                    Envías la captura por WhatsApp y la planta valida tu pago.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Desglose en efectivo */}
                                {metodoPago === 'efectivo' && (
                                    <div className="space-y-3 pt-1">
                                        <span className="text-xs font-semibold text-slate-700 block">
                                            ¿Con cuánto pagarás?
                                        </span>

                                        <div className="flex items-center gap-2 flex-wrap">
                                            <button
                                                type="button"
                                                onClick={() => setOpcionEfectivo('exacto')}
                                                style={{ touchAction: 'manipulation' }}
                                                className={`h-9 px-3.5 rounded-lg text-xs font-semibold transition-all cursor-pointer select-none active:scale-95 ${opcionEfectivo === 'exacto'
                                                        ? 'bg-sky-600 text-white shadow-xs'
                                                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                                                    }`}
                                            >
                                                Monto exacto
                                            </button>

                                            {billetesDisponibles.map((b) => (
                                                <button
                                                    key={b}
                                                    type="button"
                                                    onClick={() => setOpcionEfectivo(String(b))}
                                                    style={{ touchAction: 'manipulation' }}
                                                    className={`h-9 px-3.5 rounded-lg text-xs font-semibold transition-all cursor-pointer tabular-nums select-none active:scale-95 ${opcionEfectivo === String(b)
                                                            ? 'bg-sky-600 text-white shadow-xs'
                                                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                                                        }`}
                                                >
                                                    Con S/ {b}
                                                </button>
                                            ))}

                                            <button
                                                type="button"
                                                onClick={() => setOpcionEfectivo('otro')}
                                                style={{ touchAction: 'manipulation' }}
                                                className={`h-9 px-3.5 rounded-lg text-xs font-semibold transition-all cursor-pointer select-none active:scale-95 ${opcionEfectivo === 'otro'
                                                        ? 'bg-sky-600 text-white shadow-xs'
                                                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                                                    }`}
                                            >
                                                Otro
                                            </button>
                                        </div>

                                        {opcionEfectivo === 'otro' && (
                                            <div className="flex items-center gap-2 max-w-[200px] pt-1">
                                                <span className="text-xs font-semibold text-slate-600">S/</span>
                                                <input
                                                    type="number"
                                                    min={totalPagar}
                                                    max={Math.max(15000, totalPagar + 2000)}
                                                    step="0.10"
                                                    value={montoOtroEfectivo}
                                                    onChange={(e) => setMontoOtroEfectivo(e.target.value)}
                                                    placeholder={totalPagar.toFixed(2)}
                                                    aria-label="Monto en efectivo con el que pagarás"
                                                    className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white font-semibold text-base text-slate-900"
                                                />
                                            </div>
                                        )}

                                        {vueltoCalculado > 0 && (
                                            <p className="text-xs text-slate-600 pt-1">
                                                El repartidor llevará <strong className="text-slate-900 font-semibold">S/ {vueltoCalculado.toFixed(2)} de vuelto</strong> en efectivo.
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* ============================================================== */}
                    {/* TARJETA DE RESUMEN BLANCA Y LIMPIA (4 cols, rounded-2xl)       */}
                    {/* ============================================================== */}
                    <div className="hidden lg:block lg:col-span-4 sticky top-20">
                        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 text-sm text-slate-900 shadow-xs">
                            <h2 className="text-base font-bold text-slate-900">
                                Resumen del pedido
                            </h2>

                            <div className="space-y-2.5 pb-4 border-b border-slate-100 text-xs sm:text-sm">
                                <div className="flex justify-between">
                                    <span className="text-slate-600">
                                        {cantidadBidones} {cantidadBidones === 1 ? 'bidón de 20L' : 'bidones de 20L'}
                                    </span>
                                    <span className="font-semibold text-slate-900 tabular-nums">
                                        S/ {subtotalAgua.toFixed(2)}
                                    </span>
                                </div>

                                {tipoEnvases === 'nuevos' && k > 0 && (
                                    <div className="flex justify-between">
                                        <span className="text-slate-600">
                                            {k} {k === 1 ? 'envase nuevo' : 'envases nuevos'}
                                        </span>
                                        <span className="font-semibold text-slate-900 tabular-nums">
                                            S/ {subtotalEnvases.toFixed(2)}
                                        </span>
                                    </div>
                                )}

                                <div className="flex justify-between">
                                    <span className="text-slate-600">Envío a tu local</span>
                                    <span className="font-semibold text-emerald-600">Gratis</span>
                                </div>

                                <div className="flex justify-between items-start gap-2 pt-1 text-xs text-slate-500">
                                    <span>Entrega:</span>
                                    <span className="font-medium text-slate-700 text-right">
                                        {pasoActual >= 2 ? textoEntregaResumen : 'Por definir'}
                                    </span>
                                </div>

                                <div className="flex justify-between items-start gap-2 text-xs text-slate-500">
                                    <span>Pago:</span>
                                    <span className="font-medium text-slate-700 text-right">
                                        {pasoActual >= 3 ? textoPagoResumen : 'Por elegir'}
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-baseline justify-between pt-1">
                                <span className="text-sm font-semibold text-slate-800">Total a pagar</span>
                                <div className="text-right">
                                    <span className="text-2xl font-bold text-slate-900 tabular-nums">
                                        S/ {totalPagar.toFixed(2)}
                                    </span>
                                    <p className="text-[11px] text-slate-400">Incluye IGV</p>
                                </div>
                            </div>

                            <div className="space-y-2 pt-2">
                                {pasoActual === 1 ? (
                                    <button
                                        type="button"
                                        onClick={handleContinuarPaso1}
                                        disabled={!esValidoPaso1}
                                        className="w-full h-11 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                        Continuar
                                    </button>
                                ) : pasoActual === 2 ? (
                                    <button
                                        type="button"
                                        onClick={handleContinuarPaso2}
                                        disabled={!esValidoPaso2}
                                        className="w-full h-11 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                        Continuar
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={handleConfirmarPedido}
                                        disabled={procesando || !esValidoPaso3}
                                        className="w-full h-11 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                        {procesando ? (
                                            <span className="flex items-center gap-2">
                                                <RefreshCw className="w-4 h-4 animate-spin" />
                                                Enviando...
                                            </span>
                                        ) : 'Confirmar pedido'}
                                    </button>
                                )}

                                {pasoActual > 1 && (
                                    <button
                                        type="button"
                                        onClick={handleAtras}
                                        className="w-full py-1.5 text-center text-xs font-semibold text-sky-600 hover:underline cursor-pointer"
                                    >
                                        Atrás
                                    </button>
                                )}
                            </div>

                            <p className="text-xs text-slate-400 text-center leading-normal pt-1">
                                La planta confirmará el turno y te avisará por WhatsApp antes de llegar.
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* ============================================================== */}
            {/* BARRA INFERIOR PARA MÓVIL                                      */}
            {/* ============================================================== */}
            <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 shadow-lg pb-[calc(env(safe-area-inset-bottom,0px))]">
                {resumenMovilAbierto && (
                    <div className="p-4 border-b border-slate-200 max-h-[50vh] overflow-y-auto space-y-2.5 bg-white text-xs">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                            <span className="font-semibold text-slate-900">Resumen del pedido</span>
                            <button
                                type="button"
                                onClick={() => setResumenMovilAbierto(false)}
                                aria-label="Cerrar resumen"
                                className="text-slate-400 hover:text-slate-600"
                            >
                                <ChevronDown className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="space-y-1.5 text-slate-600">
                            <div className="flex justify-between">
                                <span>{cantidadBidones} {cantidadBidones === 1 ? 'bidón' : 'bidones'}</span>
                                <span className="font-semibold text-slate-900 tabular-nums">S/ {subtotalAgua.toFixed(2)}</span>
                            </div>
                            {tipoEnvases === 'nuevos' && k > 0 && (
                                <div className="flex justify-between">
                                    <span>{k} envases nuevos</span>
                                    <span className="font-semibold text-slate-900 tabular-nums">S/ {subtotalEnvases.toFixed(2)}</span>
                                </div>
                            )}
                            <div className="flex justify-between">
                                <span>Envío a tu local</span>
                                <span className="font-semibold text-emerald-600">Gratis</span>
                            </div>
                            <div className="flex justify-between text-slate-400">
                                <span>Entrega:</span>
                                <span>{pasoActual >= 2 ? textoEntregaResumen : 'Por definir'}</span>
                            </div>
                            <div className="flex justify-between text-slate-400">
                                <span>Pago:</span>
                                <span>{pasoActual >= 3 ? textoPagoResumen : 'Por elegir'}</span>
                            </div>
                        </div>
                    </div>
                )}

                <div className="p-4 flex items-center justify-between gap-3">
                    <div
                        onClick={() => setResumenMovilAbierto(!resumenMovilAbierto)}
                        className="flex flex-col cursor-pointer select-none"
                    >
                        <div className="flex items-center gap-1 text-slate-500 text-[11px]">
                            <span>Total a pagar</span>
                            {resumenMovilAbierto ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
                        </div>
                        <span className="text-xl font-bold text-slate-900 tabular-nums leading-tight">
                            S/ {totalPagar.toFixed(2)}
                        </span>
                    </div>

                    <div className="flex items-center gap-2 flex-1 justify-end max-w-[200px]">
                        {pasoActual > 1 && (
                            <button
                                type="button"
                                onClick={handleAtras}
                                className="px-2 text-xs font-semibold text-sky-600 hover:underline cursor-pointer"
                            >
                                Atrás
                            </button>
                        )}

                        {pasoActual === 1 ? (
                            <button
                                type="button"
                                onClick={handleContinuarPaso1}
                                disabled={!esValidoPaso1}
                                className="w-full h-11 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm flex items-center justify-center transition-colors active:scale-95 disabled:opacity-40"
                            >
                                Continuar
                            </button>
                        ) : pasoActual === 2 ? (
                            <button
                                type="button"
                                onClick={handleContinuarPaso2}
                                disabled={!esValidoPaso2}
                                className="w-full h-11 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm flex items-center justify-center transition-colors active:scale-95 disabled:opacity-40"
                            >
                                Continuar
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={handleConfirmarPedido}
                                disabled={procesando || !esValidoPaso3}
                                className="w-full h-11 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm flex items-center justify-center transition-colors active:scale-95 disabled:opacity-40"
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
