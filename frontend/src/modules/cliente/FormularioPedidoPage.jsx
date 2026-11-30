import React, { useState, useEffect, useMemo, useRef } from 'react';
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
    Banknote,
    Smartphone,
    Upload,
    Copy
} from 'lucide-react';
import {
    crearPedidoApi,
    getContextoClienteApi,
    guardarDireccionApi,
    registrarComprobanteApi,
    subirArchivoComprobanteApi
} from '../../api/pedidos.api';
import { comprimirComprobanteImagen } from '../../utils/imagenUtils';
import { useAuth } from '../../context/AuthContext';
import { useClienteData } from '../../context/ClienteDataContext';
import {
    sanitizarUsuario,
    TARIFAS_STARLIFE,
    normalizarTarifasBackend,
    calcularCotizacionCliente,
    obtenerDesglosePedido
} from '../../utils/clienteUtils';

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
    const clienteData = useClienteData();
    const contextoCache = clienteData?.contextoCliente || null;
    const cargarContextoClienteCtx = clienteData?.cargarContextoCliente;

    // ==========================================
    // 1. ESTADO DEL STEPPER (1: Pedido, 2: Entrega, 3: Pago)
    // ==========================================
    const [pasoActual, setPasoActual] = useState(1);
    const [transicionPaso, setTransicionPaso] = useState(null);
    const [paso1Completado, setPaso1Completado] = useState(false);
    const [paso2Completado, setPaso2Completado] = useState(false);

    const irAPaso = (destino) => {
        if (destino === pasoActual) return;
        setTransicionPaso(destino > pasoActual ? 'adelante' : 'atras');
        setPasoActual(destino);
    };

    // ==========================================
    // 2. DATOS DE USUARIO Y DIRECCIÓN DESDE BASE DE DATOS
    // ==========================================
    const usuarioInicial = useMemo(() => (
        contextoCache?.cliente
            ? sanitizarUsuario({ ...user, cliente: contextoCache.cliente })
            : sanitizarUsuario(user)
    ), []);
    const dirInicial = contextoCache?.direccionPrincipal?.direccion_texto?.trim()
        ? contextoCache.direccionPrincipal
        : contextoCache?.cliente?.direccion_entrega?.[0]?.direccion_texto?.trim()
            ? contextoCache.cliente.direccion_entrega[0]
            : null;

    const [usuario, setUsuario] = useState(usuarioInicial);
    const [idDireccionSeleccionada, setIdDireccionSeleccionada] = useState(() => (
        dirInicial?.id_direccion ?? user?.cliente?.direccion_entrega?.[0]?.id_direccion ?? null
    ));
    const [direccion, setDireccion] = useState(() => (
        dirInicial?.direccion_texto?.trim() || usuarioInicial.direccion || ''
    ));
    const [referencia, setReferencia] = useState(() => (
        dirInicial?.referencia ?? usuarioInicial.referencia ?? ''
    ));
    const [editandoDireccion, setEditandoDireccion] = useState(() => !(
        dirInicial?.direccion_texto?.trim() || usuarioInicial.direccion || ''
    ).trim());
    const [tempDireccion, setTempDireccion] = useState('');
    const [tempReferencia, setTempReferencia] = useState('');
    const [errorDireccion, setErrorDireccion] = useState('');
    const [errorEnvio, setErrorEnvio] = useState('');
    const [cargandoContexto, setCargandoContexto] = useState(() => Boolean(token) && !contextoCache);

    // ==========================================
    // 3. PASO 1: PEDIDO (CANTIDAD Y ENVASES)
    // ==========================================
    const [tienePedidoEntregado, setTienePedidoEntregado] = useState(() => Boolean(contextoCache?.tienePedidoEntregado));

    const cantidadInicial = location.state?.cantidad && Number(location.state.cantidad) >= 5
        ? Number(location.state.cantidad)
        : 5;
    const [cantidadBidones, setCantidadBidones] = useState(cantidadInicial);
    const [cantidadInput, setCantidadInput] = useState(String(cantidadInicial));
    const [errorCantidadMinima, setErrorCantidadMinima] = useState(false);

    // Tipo de envase: null (sin preselección) | 'vacios' | 'nuevos'
    const [tipoEnvases, setTipoEnvases] = useState(null);
    const [envasesNuevos, setEnvasesNuevos] = useState(() => (
        contextoCache ? (contextoCache.tienePedidoEntregado ? 1 : cantidadInicial) : 1
    ));
    const [envasesNuevosInput, setEnvasesNuevosInput] = useState(() => (
        contextoCache ? String(contextoCache.tienePedidoEntregado ? 1 : cantidadInicial) : '1'
    ));
    const [tarifasBackend, setTarifasBackend] = useState(() => (
        contextoCache?.tarifas || clienteData?.tarifasCompartidas || TARIFAS_STARLIFE
    ));
    const [saldoBonificacion, setSaldoBonificacion] = useState(() => (
        contextoCache
            ? Number(contextoCache.saldoBonificacion ?? 0)
            : (clienteData?.saldoBonificacionCompartido ?? 0)
    ));
    const [llevarExtraHoy, setLlevarExtraHoy] = useState(false);
    const contextoHidratadoRef = useRef(Boolean(contextoCache));

    const aplicarDatosContexto = (datos, { inicial = false } = {}) => {
        if (!datos) return;
        const { cliente, direccionPrincipal, tienePedidoEntregado: tieneEntregado, tarifas } = datos;
        if (tarifas) {
            setTarifasBackend(normalizarTarifasBackend(tarifas));
        }
        if (cliente) {
            setUsuario(sanitizarUsuario({ ...user, cliente }));
            setSaldoBonificacion(Number(cliente.saldo_recargas_bonificacion ?? 0));
        }
        const entregadoBool = Boolean(tieneEntregado);
        setTienePedidoEntregado(entregadoBool);

        if (inicial) {
            if (direccionPrincipal && (direccionPrincipal.direccion_texto || '').trim()) {
                setIdDireccionSeleccionada(direccionPrincipal.id_direccion);
                setDireccion(direccionPrincipal.direccion_texto.trim());
                setReferencia(direccionPrincipal.referencia || '');
                setEditandoDireccion(false);
            } else if (cliente?.direccion_entrega?.[0] && (cliente.direccion_entrega[0].direccion_texto || '').trim()) {
                const d = cliente.direccion_entrega[0];
                setIdDireccionSeleccionada(d.id_direccion);
                setDireccion(d.direccion_texto.trim());
                setReferencia(d.referencia || '');
                setEditandoDireccion(false);
            } else {
                setEditandoDireccion(true);
            }
            const inicialesNuevos = entregadoBool ? 1 : cantidadBidones;
            setEnvasesNuevos(inicialesNuevos);
            setEnvasesNuevosInput(String(inicialesNuevos));
            setLlevarExtraHoy(false);
            contextoHidratadoRef.current = true;
        }
    };

    // Hidratar desde caché compartido al instante y revalidar en segundo plano
    useEffect(() => {
        let isMounted = true;

        if (contextoCache) {
            aplicarDatosContexto(contextoCache, { inicial: !contextoHidratadoRef.current });
            setCargandoContexto(false);
        }

        async function sincronizarContexto() {
            if (token) {
                try {
                    const datos = cargarContextoClienteCtx
                        ? await cargarContextoClienteCtx()
                        : (await getContextoClienteApi(token))?.data;
                    if (datos && isMounted) {
                        aplicarDatosContexto(datos, { inicial: !contextoHidratadoRef.current });
                        setCargandoContexto(false);
                        return;
                    }
                } catch (err) {
                    console.warn('[Formulario] Error obteniendo contexto comercial real:', err.message);
                }
            }

            if (isMounted) {
                if (user && !contextoHidratadoRef.current) {
                    const u = sanitizarUsuario(user);
                    setUsuario(u);
                    if (u.direccion) {
                        setDireccion(u.direccion);
                        setEditandoDireccion(false);
                    } else {
                        setEditandoDireccion(true);
                    }
                    if (u.referencia) setReferencia(u.referencia);
                    if (user.cliente?.direccion_entrega?.[0]) {
                        setIdDireccionSeleccionada(user.cliente.direccion_entrega[0].id_direccion);
                    }
                }
                setCargandoContexto(false);
            }
        }

        sincronizarContexto();
        return () => { isMounted = false; };
    }, [token, cargarContextoClienteCtx]);

    // Mantener sincronizado el saldo y tarifas cuando llegan desde caché compartida (resumen o contexto)
    useEffect(() => {
        if (clienteData?.tarifasCompartidas) {
            setTarifasBackend(clienteData.tarifasCompartidas);
        }
        if (clienteData && clienteData.saldoBonificacionCompartido !== undefined) {
            setSaldoBonificacion(Number(clienteData.saldoBonificacionCompartido ?? 0));
        }
    }, [clienteData?.saldoBonificacionCompartido, clienteData?.tarifasCompartidas]);

    const mostrarSkeletonFrio = Boolean(token) && cargandoContexto && !contextoCache && !clienteData?.resumenPanel;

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
            setCantidadBidones(Math.min(200, num));
        }
    };

    const handleBlurCantidad = () => {
        const num = parseInt(cantidadInput, 10);
        if (isNaN(num) || num < 5) {
            setCantidadBidones(5);
            setCantidadInput('5');
            setErrorCantidadMinima(false);
        } else if (num > 200) {
            setCantidadBidones(200);
            setCantidadInput('200');
        }
    };

    const handleIncrementarCantidad = () => {
        const actual = isNaN(cantidadBidones) || cantidadBidones < 5 ? 5 : cantidadBidones;
        const prox = Math.min(200, actual + 1);
        setCantidadBidones(prox);
        setCantidadInput(String(prox));
        setErrorCantidadMinima(false);
    };

    const handleDecrementarCantidad = () => {
        if (cantidadBidones <= 5) return;
        const prox = Math.max(5, cantidadBidones - 1);
        setCantidadBidones(prox);
        setCantidadInput(String(prox));
        setErrorCantidadMinima(false);
    };

    const handleAtajoCantidad = (valor) => {
        const seguro = Math.min(200, Math.max(5, valor));
        setCantidadBidones(seguro);
        setCantidadInput(String(seguro));
        setErrorCantidadMinima(false);
    };

    const handleSeleccionarTipoEnvases = (tipo) => {
        setTipoEnvases(tipo);
        if (tipo === 'vacios') {
            setEnvasesNuevos(1);
            setEnvasesNuevosInput('1');
        } else {
            const actual = parseInt(envasesNuevosInput, 10);
            const inicial = !isNaN(actual) && actual >= 1 ? actual : 1;
            setEnvasesNuevos(inicial);
            setEnvasesNuevosInput(String(inicial));
        }
    };

    const maxEnvasesNuevosPermitidos = Math.min(200, Math.max(1, cantidadBidones + saldoBonificacion + 2));

    const handleCambiarEnvasesNuevos = (val) => {
        const clean = String(val).replace(/\D/g, '');
        setEnvasesNuevosInput(clean);
        if (clean === '') {
            setEnvasesNuevos(1);
            return;
        }
        const num = parseInt(clean, 10);
        setEnvasesNuevos(Math.max(1, Math.min(maxEnvasesNuevosPermitidos, num)));
    };

    const handleBlurEnvasesNuevos = () => {
        const num = parseInt(envasesNuevosInput, 10);
        if (isNaN(num) || num < 1) {
            setEnvasesNuevos(1);
            setEnvasesNuevosInput('1');
        } else if (num > maxEnvasesNuevosPermitidos) {
            setEnvasesNuevos(maxEnvasesNuevosPermitidos);
            setEnvasesNuevosInput(String(maxEnvasesNuevosPermitidos));
        } else {
            setEnvasesNuevos(num);
            setEnvasesNuevosInput(String(num));
        }
    };

    const handleIncrementarEnvasesNuevos = () => {
        const actual = isNaN(envasesNuevos) || envasesNuevos < 1 ? 1 : envasesNuevos;
        const prox = Math.min(maxEnvasesNuevosPermitidos, actual + 1);
        setEnvasesNuevos(prox);
        setEnvasesNuevosInput(String(prox));
    };

    const handleDecrementarEnvasesNuevos = () => {
        const actual = isNaN(envasesNuevos) ? 1 : envasesNuevos;
        if (actual <= 1) return;
        const prox = Math.max(1, actual - 1);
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
    const [metodoPago, setMetodoPago] = useState(null); // null | 'efectivo' | 'yape'
    const [opcionEfectivo, setOpcionEfectivo] = useState('exacto'); // 'exacto' | '50' | '100' | '200' | 'otro'
    const [montoOtroEfectivo, setMontoOtroEfectivo] = useState('');
    const [errorMontoEfectivo, setErrorMontoEfectivo] = useState('');

    // ==========================================
    // 6. TOTALES Y CÁLCULOS
    // ==========================================
    const cantidadValida = cantidadBidones >= 5 ? cantidadBidones : 0;
    const cotizacionBase = calcularCotizacionCliente(
        {
            cantidad: cantidadValida,
            envasesNuevos: 0,
            saldoBonificacionDisponible: saldoBonificacion,
        },
        tarifasBackend
    );
    const bonusDisponible = cotizacionBase.bonificacionTotalDisponible;
    const objetivoBidonesHoy = cantidadValida + (bonusDisponible > 0 && llevarExtraHoy ? bonusDisponible : 0);

    const k = tipoEnvases === 'nuevos'
        ? Math.max(1, Math.min(objetivoBidonesHoy || 200, isNaN(envasesNuevos) ? 1 : envasesNuevos))
        : 0;

    const vaciosDeclarados = Math.max(0, objetivoBidonesHoy - k);

    const cotizacion = calcularCotizacionCliente(
        {
            cantidad: cantidadValida,
            envasesNuevos: k,
            envasesVacios: vaciosDeclarados,
            saldoBonificacionDisponible: saldoBonificacion,
        },
        tarifasBackend
    );

    const precioRecargaActual = cotizacion.precioRecargaUnitario;
    const precioEnvaseActual = cotizacion.precioEnvaseUnitario;
    const subtotalAgua = cotizacion.subtotalRecargas;
    const subtotalEnvases = cotizacion.subtotalEnvases;
    const totalPagar = cotizacion.montoTotal;
    const totalLitros = cotizacion.bidonesEntregadosLlenos * 20;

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
    const [codigoOperacionWeb, setCodigoOperacionWeb] = useState('');
    const [capturaComprimida, setCapturaComprimida] = useState(null);
    const [comprimiendoCaptura, setComprimiendoCaptura] = useState(false);
    const [enviandoComprobante, setEnviandoComprobante] = useState(false);
    const [comprobanteEnviadoMsg, setComprobanteEnviadoMsg] = useState('');
    const [errorComprobante, setErrorComprobante] = useState('');
    const [numeroCopiado, setNumeroCopiado] = useState(false);
    const [detalleAbiertoPost, setDetalleAbiertoPost] = useState(false);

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
        if (!metodoPago) return 'Por elegir';
        return metodoPago === 'efectivo' ? 'Efectivo al recibir' : 'Yape o transferencia';
    }, [metodoPago]);

    // Validaciones estrictas de seguridad comercial y tipos
    const esValidoPaso1 = useMemo(() => {
        const cantValida = Number.isInteger(cantidadBidones) && cantidadBidones >= 5 && cantidadBidones <= 200;
        const envasesElegidos = tipoEnvases === 'vacios' || tipoEnvases === 'nuevos';
        const envasesValidos = Number.isInteger(k) && k >= 0 && k <= 200;
        return cantValida && envasesElegidos && envasesValidos;
    }, [cantidadBidones, tipoEnvases, k]);

    const normalizarCelularPe = (valor) => {
        const digits = String(valor || '').replace(/\D/g, '');
        const sinPrefijoPais = digits.length >= 11 && digits.startsWith('51')
            ? digits.slice(2)
            : digits;
        return sinPrefijoPais.slice(0, 9);
    };

    const validarDatosOtraPersona = (nombre, telefono) => {
        const nomLimpio = String(nombre || '').trim();
        const telLimpio = normalizarCelularPe(telefono);
        if (!nomLimpio || nomLimpio.length < 2 || nomLimpio.length > 80) {
            return { valido: false, error: 'Ingresa el nombre de la persona que recibe.' };
        }
        if (!/^9\d{8}$/.test(telLimpio)) {
            return { valido: false, error: 'Ingresa un celular válido de 9 dígitos que empiece con 9.' };
        }
        return { valido: true, error: '' };
    };

    const esValidoPaso2 = useMemo(() => {
        const dirLimpia = (editandoDireccion ? tempDireccion : direccion).trim();
        if (!dirLimpia || dirLimpia.length < 5 || dirLimpia.length > 200) return false;
        if (quienRecibe === 'otra_persona') {
            return validarDatosOtraPersona(nombreOtro, telefonoOtro).valido;
        }
        return true;
    }, [editandoDireccion, tempDireccion, direccion, quienRecibe, nombreOtro, telefonoOtro]);

    const esValidoPaso3 = useMemo(() => {
        if (!metodoPago) return false;
        if (metodoPago === 'yape') return true;
        if (opcionEfectivo === 'otro') {
            if (!montoOtroEfectivo.trim()) return false;
            const num = parseFloat(montoOtroEfectivo);
            const maxPermitido = Math.max(15000, totalPagar + 2000);
            const esMultiploDiezCentimos = Number.isFinite(num) && Math.round(num * 100) % 10 === 0;
            return !isNaN(num) && esMultiploDiezCentimos && num >= totalPagar && num <= maxPermitido;
        }
        return true;
    }, [metodoPago, opcionEfectivo, montoOtroEfectivo, totalPagar]);

    const handleCambiarMontoOtro = (valor) => {
        const normalizado = String(valor).replace(/,/g, '.');
        if (normalizado === '') {
            setMontoOtroEfectivo('');
            if (errorMontoEfectivo) setErrorMontoEfectivo('');
            return;
        }
        // En dinero físico peruano solo existen múltiplos de S/ 0.10 (segundo decimal únicamente 0),
        // permitiendo escribir el punto decimal antes del primer dígito decimal (ej. "277." -> "277.50")
        if (/^\d{0,5}(\.(\d0?)?)?$/.test(normalizado)) {
            setMontoOtroEfectivo(normalizado);
            if (errorMontoEfectivo) setErrorMontoEfectivo('');
        }
    };

    const handleContinuarPaso1 = () => {
        if (!esValidoPaso1) {
            setErrorCantidadMinima(true);
            return;
        }
        setPaso1Completado(true);
        irAPaso(2);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleContinuarPaso2 = async () => {
        const dirLimpia = (editandoDireccion ? tempDireccion : direccion).trim();
        if (!dirLimpia || dirLimpia.length < 5 || dirLimpia.length > 200) {
            setEditandoDireccion(true);
            setErrorDireccion('Ingresa una dirección válida de al menos 5 caracteres.');
            return;
        }
        if (quienRecibe === 'otra_persona') {
            const validacionReceptor = validarDatosOtraPersona(nombreOtro, telefonoOtro);
            if (!validacionReceptor.valido) {
                setErrorReceptor(validacionReceptor.error);
                return;
            }
        }
        if (editandoDireccion) {
            const guardadoOk = await handleGuardarDireccion();
            if (!guardadoOk) return;
        }
        setErrorReceptor('');
        setPaso2Completado(true);
        irAPaso(3);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleAtras = () => {
        if (pasoActual === 3) {
            irAPaso(2);
        } else if (pasoActual === 2) {
            irAPaso(1);
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleGuardarDireccion = async () => {
        const textoDir = tempDireccion.trim().slice(0, 200);
        const textoRef = tempReferencia.trim().slice(0, 150);

        if (textoDir.length < 5) {
            setErrorDireccion('La dirección debe tener al menos 5 caracteres.');
            return false;
        }

        if (token) {
            try {
                const payload = {
                    direccionTexto: textoDir,
                    referencia: textoRef
                };
                if (idDireccionSeleccionada) {
                    payload.idDireccion = idDireccionSeleccionada;
                }
                const res = await guardarDireccionApi(token, payload);
                if (res?.data?.id_direccion) {
                    setIdDireccionSeleccionada(res.data.id_direccion);
                }
            } catch (err) {
                console.warn('[Formulario] Error persistiendo dirección en base de datos:', err.message);
                setErrorDireccion(err.message || 'No se pudo guardar la dirección en tu perfil.');
                setEditandoDireccion(true);
                return false;
            }
        }
        setErrorDireccion('');
        setDireccion(textoDir);
        setReferencia(textoRef);
        setEditandoDireccion(false);
        return true;
    };

    const handleAbrirEditarDireccion = () => {
        setTempDireccion(direccion);
        setTempReferencia(referencia);
        setErrorDireccion('');
        setEditandoDireccion(true);
    };

    // ==========================================
    // CONFIRMACIÓN DE PEDIDO EN BASE DE DATOS REAL
    // ==========================================
    const handleConfirmarPedido = async () => {
        if (!esValidoPaso1 || !esValidoPaso2) {
            return;
        }

        if (metodoPago === 'efectivo' && opcionEfectivo === 'otro') {
            const raw = montoOtroEfectivo.trim();
            if (!raw) {
                setErrorMontoEfectivo('Ingresa el monto con el que pagarás.');
                return;
            }
            const num = parseFloat(raw);
            const maxPermitido = Math.max(15000, totalPagar + 2000);
            if (isNaN(num) || !Number.isFinite(num)) {
                setErrorMontoEfectivo('Ingresa un monto numérico válido.');
                return;
            }
            if (Math.round(num * 100) % 10 !== 0) {
                setErrorMontoEfectivo('Para efectivo físico ingresa múltiplos de S/ 0.10.');
                return;
            }
            if (num < totalPagar) {
                setErrorMontoEfectivo(`El monto debe ser igual o mayor a S/ ${totalPagar.toFixed(2)}.`);
                return;
            }
            if (num > maxPermitido) {
                setErrorMontoEfectivo(`El monto no puede superar S/ ${maxPermitido.toFixed(2)}.`);
                return;
            }
        }
        setErrorMontoEfectivo('');
        setErrorEnvio('');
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

        if (!token) {
            setErrorEnvio('Tu sesión ha expirado. Inicia sesión nuevamente.');
            setProcesando(false);
            navigate('/login');
            return;
        }

        try {
            const res = await crearPedidoApi(token, {
                cantidad: cantidadBidones,
                envasesNuevos: k,
                envasesVacios: vaciosDeclarados,
                metodoPago: metodoPago === 'efectivo' ? 'Efectivo' : 'Yape',
                turnoEntrega: turnoTexto,
                idDireccion: idDireccionSeleccionada || undefined,
                direccionTexto: direccion.trim(),
                referencia: referencia.trim(),
                observaciones: `Receptor: ${receptorTexto}. ${quienRecibe === 'otra_persona' ? `Teléfono: ${telefonoReceptor}` : ''} ${vueltoCalculado > 0 ? `(Chofer lleva vuelto de S/ ${vueltoCalculado.toFixed(2)})` : ''}`.trim()
            });

            if (res?.data) {
                const nuevoSaldoPost = Number(res.data.bonificacionGuardada ?? cotizacion.nuevoSaldoBonificacion ?? 0);
                setSaldoBonificacion(nuevoSaldoPost);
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

                clienteData?.registrarPedidoCreadoLocal?.(nuevoPedidoReal, nuevoSaldoPost);
                window.dispatchEvent(new Event('starlife_pedidos_updated'));
                setDetalleAbiertoPost(false);
                setPedidoConfirmado(nuevoPedidoReal);
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        } catch (errApi) {
            console.error('[Formulario] Error creando pedido en base de datos:', errApi);
            setErrorEnvio(errApi?.message || 'No se pudo procesar tu pedido. Intenta nuevamente.');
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
        setTipoEnvases(null);
        setEnvasesNuevos(tienePedidoEntregado ? 1 : 5);
        setEnvasesNuevosInput(tienePedidoEntregado ? '1' : '5');
        setLlevarExtraHoy(false);
        setMetodoPago(null);
        setOpcionEfectivo('exacto');
        setMontoOtroEfectivo('');
        setCodigoOperacionWeb('');
        if (capturaComprimida?.previewUrl) URL.revokeObjectURL(capturaComprimida.previewUrl);
        setCapturaComprimida(null);
        setComprobanteEnviadoMsg('');
        setErrorComprobante('');
        setDetalleAbiertoPost(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleSeleccionarCaptura = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setErrorComprobante('');
        setComprimiendoCaptura(true);
        try {
            const resultado = await comprimirComprobanteImagen(file);
            if (capturaComprimida?.previewUrl) {
                URL.revokeObjectURL(capturaComprimida.previewUrl);
            }
            setCapturaComprimida(resultado);
        } catch (err) {
            setErrorComprobante(err.message || 'No se pudo procesar la captura.');
        } finally {
            setComprimiendoCaptura(false);
            e.target.value = '';
        }
    };

    const handleEnviarComprobanteWeb = async () => {
        const pedidoId = pedidoConfirmado?.id_pedido || pedidoConfirmado?.id;
        const codigo = codigoOperacionWeb.trim();
        if (!pedidoId) return;

        if (!capturaComprimida?.blob && codigo.length < 4) {
            setErrorComprobante('Ingresa el código de operación (mín. 4 caracteres) o adjunta la captura.');
            return;
        }

        setErrorComprobante('');
        setEnviandoComprobante(true);
        try {
            const resComp = capturaComprimida?.blob
                ? await subirArchivoComprobanteApi(token, pedidoId, capturaComprimida.blob, codigo)
                : await registrarComprobanteApi(token, pedidoId, { codigoOperacion: codigo });

            setPedidoConfirmado((prev) => prev ? {
                ...prev,
                ...(codigo ? { codigoOperacion: codigo } : {}),
                ...(resComp?.data?.voucherUrl ? { voucherUrl: resComp.data.voucherUrl } : {}),
                ...(resComp?.data?.codigoOperacion ? { codigoOperacion: resComp.data.codigoOperacion } : {}),
                estadoPago: 'Pendiente'
            } : null);
            setComprobanteEnviadoMsg('Comprobante enviado. Caja verificará tu pago para programar el reparto.');
            setDetalleAbiertoPost(false);
            window.dispatchEvent(new Event('starlife_pedidos_updated'));
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (err) {
            setErrorComprobante(err.message || 'No se pudo enviar el comprobante.');
        } finally {
            setEnviandoComprobante(false);
        }
    };

    // ==========================================
    // 8. POST-PEDIDO: PAGO PENDIENTE (YAPE) O CONFIRMACIÓN FINAL
    // ==========================================
    if (pedidoConfirmado) {
        const codigoLimpio = String(pedidoConfirmado.codigo || pedidoConfirmado.codigo_pedido || '').replace(/^#/, '');
        const totalFormateado = (pedidoConfirmado.total ?? pedidoConfirmado.monto_total ?? 0).toFixed(2);
        const esYape = (pedidoConfirmado.metodoPago || pedidoConfirmado.metodo_pago || '').toLowerCase().includes('yape');
        const esperandoPagoYape = esYape && !comprobanteEnviadoMsg;
        const cantBidones = pedidoConfirmado.cantidad || 0;
        const cantEnvases = pedidoConfirmado.envasesComprados || (pedidoConfirmado.intercambioEnvases?.nuevosComprados ?? 0);
        const desgloseConf = obtenerDesglosePedido(pedidoConfirmado, tarifasBackend);
        const subtotalAguaConf = desgloseConf.subtotalRecargas;
        const subtotalEnvasesConf = desgloseConf.subtotalEnvases;
        const bonifEntregadaConf = Number(pedidoConfirmado.bonificacionEntregada ?? pedidoConfirmado.intercambioEnvases?.bonificacionEntregada ?? 0);
        const bonifGuardadaConf = Number(pedidoConfirmado.bonificacionGuardada ?? pedidoConfirmado.intercambioEnvases?.bonificacionGuardada ?? 0);

        const bloqueDetallePedido = (
            <div className="w-full text-left space-y-3 text-sm">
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
                    {bonifEntregadaConf > 0 && (
                        <div className="flex justify-between">
                            <span className="text-emerald-700 font-medium">+{bonifEntregadaConf} {bonifEntregadaConf === 1 ? 'recarga extra' : 'recargas extra'}</span>
                            <span className="font-semibold text-emerald-600">Gratis</span>
                        </div>
                    )}
                    {bonifGuardadaConf > 0 && (() => {
                        const esSoloSaldoPrevio = cantBidones < 10 || cantBidones >= 40;
                        return (
                            <div className="space-y-0.5">
                                <div className="flex justify-between items-baseline gap-2">
                                    <span className="text-sky-700 font-medium whitespace-nowrap">
                                        {esSoloSaldoPrevio
                                            ? `Saldo acumulado (+${bonifGuardadaConf})`
                                            : `+${bonifGuardadaConf} ${bonifGuardadaConf === 1 ? 'recarga extra' : 'recargas extra'}`}
                                    </span>
                                    <span className="font-semibold text-sky-600 whitespace-nowrap">A favor</span>
                                </div>
                                <p className="text-[11px] text-slate-500">
                                    {esSoloSaldoPrevio
                                        ? 'Disponible de pedidos anteriores'
                                        : 'Guardada para tu próximo pedido'}
                                </p>
                            </div>
                        );
                    })()}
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
        );

        if (esperandoPagoYape) {
            return (
                <div className="w-full min-h-[85vh] bg-slate-50/50 flex items-center justify-center p-4 sm:p-6">
                    <div className="w-full max-w-lg mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-5">
                        {/* Cabecera enfocada en pago pendiente */}
                        <div className="flex flex-col items-center text-center space-y-1.5">
                            <Clock className="w-8 h-8 text-amber-600 stroke-[2]" aria-hidden="true" />
                            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                                Completa tu pago
                            </h1>
                            <p className="text-sm text-slate-500">
                                Pedido <span className="font-mono font-medium text-slate-700">#{codigoLimpio}</span> reservado · pendiente de comprobante
                            </p>
                        </div>

                        {/* Barra compacta con total y detalle colapsable */}
                        <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 space-y-3">
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <span className="text-xs text-slate-500 block">Monto exacto a pagar</span>
                                    <span className="text-xl font-bold text-slate-900 tabular-nums">
                                        S/ {totalFormateado}
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setDetalleAbiertoPost((prev) => !prev)}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:text-sky-700 cursor-pointer"
                                >
                                    <span>{detalleAbiertoPost ? 'Ocultar detalle' : 'Ver detalle'}</span>
                                    {detalleAbiertoPost ? (
                                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                                    ) : (
                                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                                    )}
                                </button>
                            </div>
                            {detalleAbiertoPost && (
                                <div className="pt-3 border-t border-slate-200">
                                    {bloqueDetallePedido}
                                </div>
                            )}
                        </div>

                        {/* Datos de destino Yape / Plin */}
                        <div className="p-4 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-3">
                            <div className="space-y-0.5">
                                <span className="text-xs font-medium text-slate-500 block">
                                    Yape / Plin — StarLife S.A.C.
                                </span>
                                <span className="text-lg font-bold text-slate-900 tabular-nums tracking-wide block">
                                    942 909 367
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    navigator.clipboard?.writeText('942909367');
                                    setNumeroCopiado(true);
                                    setTimeout(() => setNumeroCopiado(false), 1800);
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer shrink-0 transition-colors"
                            >
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                {numeroCopiado ? 'Copiado' : 'Copiar'}
                            </button>
                        </div>

                        {/* Formulario único de envío de comprobante */}
                        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
                            <div>
                                <label htmlFor="codigo-op-web" className="block text-xs font-semibold text-slate-700 mb-1">
                                    Código o N° de operación
                                </label>
                                <input
                                    id="codigo-op-web"
                                    type="text"
                                    maxLength={50}
                                    value={codigoOperacionWeb}
                                    onChange={(e) => {
                                        setCodigoOperacionWeb(e.target.value);
                                        if (errorComprobante) setErrorComprobante('');
                                    }}
                                    placeholder="Ingresa el código de tu constancia"
                                    className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm placeholder:text-xs text-slate-900 outline-none focus:border-sky-600"
                                />
                            </div>

                            <div>
                                <span className="block text-xs font-semibold text-slate-700 mb-1">
                                    Captura de pago
                                </span>
                                <label className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg border border-dashed border-slate-300 bg-white hover:border-sky-500 cursor-pointer transition-colors">
                                    <span className="flex items-center gap-2 text-xs text-slate-700 truncate">
                                        <Upload className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                                        {comprimiendoCaptura
                                            ? 'Comprimiendo imagen...'
                                            : capturaComprimida
                                                ? `Captura lista (${capturaComprimida.sizeKB} KB)`
                                                : 'Seleccionar captura (PNG, JPG o WebP)'}
                                    </span>
                                    <input
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        onChange={handleSeleccionarCaptura}
                                        disabled={comprimiendoCaptura || enviandoComprobante}
                                        className="hidden"
                                    />
                                </label>
                                {capturaComprimida?.previewUrl && (
                                    <img
                                        src={capturaComprimida.previewUrl}
                                        alt="Vista previa de captura"
                                        className="mt-2 h-24 rounded-lg border border-slate-200 object-contain bg-white"
                                    />
                                )}
                            </div>

                            {errorComprobante && (
                                <p className="text-xs text-rose-600 font-medium" role="alert">
                                    {errorComprobante}
                                </p>
                            )}

                            <button
                                type="button"
                                onClick={handleEnviarComprobanteWeb}
                                disabled={enviandoComprobante || comprimiendoCaptura}
                                className="w-full h-11 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-50"
                            >
                                {enviandoComprobante ? 'Enviando comprobante...' : 'Enviar comprobante'}
                            </button>
                        </div>

                        {/* Acciones secundarias sin competir visualmente */}
                        <div className="space-y-3 pt-1 text-center">
                            <a
                                href={`https://wa.me/51942909367?text=${encodeURIComponent(
                                    `Hola, envío la captura de mi pedido #${codigoLimpio} por S/ ${totalFormateado}${codigoOperacionWeb.trim() ? ` (Op: ${codigoOperacionWeb.trim()})` : ''}.`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full h-10 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium text-xs flex items-center justify-center transition-colors cursor-pointer"
                            >
                                ¿Prefieres enviarlo por WhatsApp?
                            </a>

                            <p className="text-[11px] text-slate-400">
                                El reparto se programa una vez verificado tu pago.
                            </p>

                            <div className="flex items-center justify-center gap-4 text-xs font-medium text-slate-500 pt-1">
                                <button
                                    type="button"
                                    onClick={() => navigate('/cliente', { state: { pedidoRecienCreado: pedidoConfirmado } })}
                                    className="hover:text-slate-800 hover:underline cursor-pointer"
                                >
                                    Subir después desde mi panel
                                </button>
                                <span aria-hidden="true">·</span>
                                <button
                                    type="button"
                                    onClick={handleHacerOtroPedido}
                                    className="hover:text-slate-800 hover:underline cursor-pointer"
                                >
                                    Hacer otro pedido
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        return (
            <div className="w-full min-h-[85vh] bg-slate-50/50 flex items-center justify-center p-4 sm:p-6">
                <div className="w-full max-w-lg mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 flex flex-col items-center text-center space-y-6">
                    {/* Check de confirmación final */}
                    <Check className="w-10 h-10 text-emerald-600 stroke-[2.5]" aria-hidden="true" />

                    <div className="space-y-1">
                        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                            {esYape ? 'Comprobante enviado' : 'Pedido confirmado'}
                        </h1>
                        <p className="text-sm text-slate-500 font-mono">
                            Pedido #{codigoLimpio}
                        </p>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed max-w-sm">
                        {esYape
                            ? comprobanteEnviadoMsg
                            : pedidoConfirmado.vueltoEsperado > 0
                                ? `El chofer llevará S/ ${pedidoConfirmado.vueltoEsperado.toFixed(2)} de vuelto exacto.`
                                : 'La planta confirmará tu turno por WhatsApp antes de llegar.'}
                    </p>

                    {/* Resumen limpio */}
                    <div className="w-full pt-2">
                        {bloqueDetallePedido}
                    </div>

                    <div className="w-full space-y-3 pt-1">
                        <button
                            type="button"
                            onClick={() => navigate('/cliente', { state: { pedidoRecienCreado: pedidoConfirmado } })}
                            className="w-full h-11 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm flex items-center justify-center transition-colors cursor-pointer"
                        >
                            Ir a mi panel
                        </button>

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
    const stepperFases = (
        <div className="relative flex items-center justify-between">
            {/* Línea base */}
            <div className="absolute top-[15px] left-5 right-5 h-0.5 bg-slate-200/90 rounded-full z-0" />
            {/* Línea activa GPU (scaleX) */}
            <div
                className="absolute top-[15px] left-5 right-5 h-0.5 rounded-full origin-left transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] z-0"
                style={{
                    transform: `scaleX(${pasoActual === 1 ? 0 : pasoActual === 2 ? 0.5 : 1})`,
                    background: 'linear-gradient(90deg, #059669 0%, #0284c7 100%)'
                }}
            />

            {/* Paso 1: Pedido (Droplets) */}
            <div className="relative z-10 flex flex-col items-center">
                <button
                    type="button"
                    onClick={() => pasoActual > 1 && irAPaso(1)}
                    disabled={pasoActual === 1}
                    aria-label="Paso 1: Pedido"
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-[transform,box-shadow,background-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${pasoActual > 1
                        ? 'bg-gradient-to-b from-emerald-500 to-emerald-600 text-white border border-emerald-700/25 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_2px_5px_rgba(5,150,105,0.22)] cursor-pointer hover:brightness-105 active:scale-95'
                        : pasoActual === 1
                            ? 'bg-gradient-to-b from-sky-500 to-sky-600 text-white border border-sky-700/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_3px_8px_rgba(2,132,199,0.28)]'
                            : 'bg-white border border-slate-200/90 shadow-[inset_0_1px_2px_rgba(15,23,42,0.04),0_1px_2px_rgba(15,23,42,0.04)] text-slate-400'
                        }`}
                >
                    {pasoActual > 1 ? (
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                    ) : (
                        <Droplets className="w-3.5 h-3.5" />
                    )}
                </button>
                <span className={`text-[11px] font-semibold mt-1 select-none transition-colors duration-200 ${pasoActual > 1 ? 'text-emerald-700' : 'text-slate-900'}`}>
                    Pedido
                </span>
            </div>

            {/* Paso 2: Entrega (Truck) */}
            <div className="relative z-10 flex flex-col items-center">
                <button
                    type="button"
                    onClick={() => pasoActual > 2 && irAPaso(2)}
                    disabled={pasoActual <= 2}
                    aria-label="Paso 2: Entrega"
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-[transform,box-shadow,background-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${pasoActual > 2
                        ? 'bg-gradient-to-b from-emerald-500 to-emerald-600 text-white border border-emerald-700/25 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_2px_5px_rgba(5,150,105,0.22)] cursor-pointer hover:brightness-105 active:scale-95'
                        : pasoActual === 2
                            ? 'bg-gradient-to-b from-sky-500 to-sky-600 text-white border border-sky-700/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_3px_8px_rgba(2,132,199,0.28)]'
                            : 'bg-white border border-slate-200/90 shadow-[inset_0_1px_2px_rgba(15,23,42,0.04),0_1px_2px_rgba(15,23,42,0.04)] text-slate-400'
                        }`}
                >
                    {pasoActual > 2 ? (
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                    ) : (
                        <Truck className="w-3.5 h-3.5" />
                    )}
                </button>
                <span className={`text-[11px] font-semibold mt-1 select-none transition-colors duration-200 ${pasoActual > 2 ? 'text-emerald-700' : pasoActual === 2 ? 'text-slate-900' : 'text-slate-400'}`}>
                    Entrega
                </span>
            </div>

            {/* Paso 3: Pago (Banknote) */}
            <div className="relative z-10 flex flex-col items-center">
                <div
                    aria-label="Paso 3: Pago"
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-[transform,box-shadow,background-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${pasoActual === 3
                        ? 'bg-gradient-to-b from-sky-500 to-sky-600 text-white border border-sky-700/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_3px_8px_rgba(2,132,199,0.28)]'
                        : 'bg-white border border-slate-200/90 shadow-[inset_0_1px_2px_rgba(15,23,42,0.04),0_1px_2px_rgba(15,23,42,0.04)] text-slate-400'
                        }`}
                >
                    <Banknote className="w-3.5 h-3.5" />
                </div>
                <span className={`text-[11px] font-semibold mt-1 select-none transition-colors duration-200 ${pasoActual === 3 ? 'text-slate-900' : 'text-slate-400'}`}>
                    Pago
                </span>
            </div>
        </div>
    );

    return (
        <div className="w-full text-slate-900 pb-20 font-sans">
            <div className="w-full">

                {/* Enlace volver, título y navegación de 3 fases alineada sobre la columna del Resumen */}
                <div className="mb-7 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-end">
                    <div className="lg:col-span-8">
                        <Link
                            to="/cliente"
                            onMouseEnter={() => clienteData?.prefetchPorRuta?.('/cliente')}
                            onFocus={() => clienteData?.prefetchPorRuta?.('/cliente')}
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

                    <div className="lg:col-span-4 w-full max-w-xs mx-auto lg:max-w-none lg:mx-0 px-2 lg:px-1 lg:pb-0.5">
                        {stepperFases}
                    </div>
                </div>

                {/* ============================================================== */}
                {/* GRID: CONTENIDO (8 cols) + RESUMEN (4 cols)                    */}
                {/* ============================================================== */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

                    {/* TARJETA DEL PASO ACTIVO (Redondez proporcional rounded-2xl) */}
                    <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 lg:p-9 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_8px_24px_rgba(15,23,42,0.04)] overflow-hidden">
                        {mostrarSkeletonFrio ? (
                            <div className="space-y-8" aria-busy="true" aria-label="Cargando datos de tu pedido">
                                <div className="space-y-2.5">
                                    <div className="h-6 w-56 rounded-lg starlife-shimmer" />
                                    <div className="h-4 w-80 max-w-full rounded-lg starlife-shimmer" />
                                </div>
                                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-8 pt-1">
                                    <div className="w-32 sm:w-44 h-44 rounded-2xl starlife-shimmer shrink-0" />
                                    <div className="flex-1 w-full space-y-4">
                                        <div className="h-4 w-32 rounded-lg starlife-shimmer" />
                                        <div className="flex items-center gap-2">
                                            <div className="w-11 h-11 rounded-lg starlife-shimmer" />
                                            <div className="w-20 h-11 rounded-lg starlife-shimmer" />
                                            <div className="w-11 h-11 rounded-lg starlife-shimmer" />
                                        </div>
                                        <div className="flex gap-1.5 pt-2">
                                            {[0, 1, 2, 3, 4].map((i) => (
                                                <div key={i} className="w-11 h-9 rounded-lg starlife-shimmer" />
                                            ))}
                                        </div>
                                    </div>
                                </div>
                                <div className="border-b border-slate-100" />
                                <div className="space-y-3">
                                    <div className="h-5 w-64 rounded-lg starlife-shimmer" />
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
                                        <div className="h-32 rounded-xl starlife-shimmer" />
                                        <div className="h-32 rounded-xl starlife-shimmer" />
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div
                                key={pasoActual}
                                className={`space-y-8 ${transicionPaso === 'adelante' ? 'starlife-step-forward' : transicionPaso === 'atras' ? 'starlife-step-backward' : ''}`}
                            >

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
                                        Tarifa aplicada: S/ {precioRecargaActual.toFixed(2)} por recarga de 20 litros • Pedido mínimo: 5 bidones
                                    </p>
                                </div>

                                        {/* Muestra directa del producto real: SIN tarjeta anidada */}
                                        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-8 pt-1">
                                            {/* Fotografía de producto auténtica */}
                                            <div className="shrink-0 flex flex-col items-center">
                                                <img
                                                    src="/bidon-starlife-20l.webp"
                                                    alt="Bidón de Agua Purificada StarLife 20 Litros"
                                                    className="w-32 sm:w-44 h-auto object-contain select-none drop-shadow-xs"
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

                                            <div role="radiogroup" aria-label="Selección de tipo de envase" className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
                                                {/* Opción 1: Vacíos */}
                                                <div
                                                    onClick={() => handleSeleccionarTipoEnvases('vacios')}
                                                    role="radio"
                                                    aria-checked={tipoEnvases === 'vacios'}
                                                    tabIndex={0}
                                                    onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && handleSeleccionarTipoEnvases('vacios')}
                                                    className={`p-4 sm:p-5 rounded-xl border starlife-option-card cursor-pointer select-none flex flex-col justify-between gap-3 ${tipoEnvases === 'vacios'
                                                        ? 'border-sky-500/70 bg-gradient-to-b from-sky-50/70 to-white ring-1 ring-sky-500/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_10px_rgba(2,132,199,0.10)]'
                                                        : 'border-slate-200/90 bg-white hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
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
                                                    className={`p-4 sm:p-5 rounded-xl border starlife-option-card cursor-pointer select-none flex flex-col justify-between gap-3 ${tipoEnvases === 'nuevos'
                                                        ? 'border-sky-500/70 bg-gradient-to-b from-sky-50/70 to-white ring-1 ring-sky-500/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_10px_rgba(2,132,199,0.10)]'
                                                        : 'border-slate-200/90 bg-white hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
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
                                                        <span className="font-semibold text-slate-900">S/ {precioEnvaseActual.toFixed(2)}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            {tipoEnvases === 'vacios' && bonusDisponible > 0 && (
                                                <div className="pt-4 mt-3 border-t border-slate-100 space-y-2.5">
                                                    <span className="text-xs font-semibold text-slate-900 block">
                                                        +{bonusDisponible} {bonusDisponible === 1 ? 'recarga extra disponible' : 'recargas extra disponibles'}
                                                    </span>
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                                        <button
                                                            type="button"
                                                            onClick={() => setLlevarExtraHoy(true)}
                                                            className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${llevarExtraHoy
                                                                ? 'border-sky-500/70 bg-gradient-to-b from-sky-50/70 to-white ring-1 ring-sky-500/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_10px_rgba(2,132,199,0.10)]'
                                                                : 'border-slate-200/90 bg-white hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'}`}
                                                        >
                                                            <span className="text-sm font-semibold text-slate-900 block">Incluir en este pedido</span>
                                                            <span className="text-xs text-slate-600 mt-1 block">
                                                                Recibes {cantidadValida + bonusDisponible} llenos · Requiere {cantidadValida + bonusDisponible} envases
                                                            </span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setLlevarExtraHoy(false)}
                                                            className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${!llevarExtraHoy
                                                                ? 'border-sky-500/70 bg-gradient-to-b from-sky-50/70 to-white ring-1 ring-sky-500/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_10px_rgba(2,132,199,0.10)]'
                                                                : 'border-slate-200/90 bg-white hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'}`}
                                                        >
                                                            <span className="text-sm font-semibold text-slate-900 block">Guardar para próximo pedido</span>
                                                            <span className="text-xs text-slate-600 mt-1 block">
                                                                Recibes {cantidadValida} llenos · Acumulas +{bonusDisponible} a favor
                                                            </span>
                                                        </button>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Selector cuando faltan envases: mínimo 1 y sin sumar +1 oculto */}
                                            {tipoEnvases === 'nuevos' && (
                                                <div className="pt-4 mt-3 border-t border-slate-100 space-y-4">
                                                    {bonusDisponible > 0 && cantidadValida + bonusDisponible <= 200 && (
                                                        <div className="space-y-2.5">
                                                            <span className="text-xs font-semibold text-slate-900 block">
                                                                +{bonusDisponible} {bonusDisponible === 1 ? 'recarga extra disponible' : 'recargas extra disponibles'}
                                                            </span>
                                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setLlevarExtraHoy(true)}
                                                                    className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${llevarExtraHoy
                                                                        ? 'border-sky-500/70 bg-gradient-to-b from-sky-50/70 to-white ring-1 ring-sky-500/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_10px_rgba(2,132,199,0.10)]'
                                                                        : 'border-slate-200/90 bg-white hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'}`}
                                                                >
                                                                    <span className="text-sm font-semibold text-slate-900 block">
                                                                        Incluir en este pedido
                                                                    </span>
                                                                    <span className="text-xs text-slate-600 mt-1 block">
                                                                        Recibes {cantidadValida + bonusDisponible} llenos · Requiere {cantidadValida + bonusDisponible} envases
                                                                    </span>
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setLlevarExtraHoy(false)}
                                                                    className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${!llevarExtraHoy
                                                                        ? 'border-sky-500/70 bg-gradient-to-b from-sky-50/70 to-white ring-1 ring-sky-500/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_10px_rgba(2,132,199,0.10)]'
                                                                        : 'border-slate-200/90 bg-white hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'}`}
                                                                >
                                                                    <span className="text-sm font-semibold text-slate-900 block">
                                                                        Guardar para próximo pedido
                                                                    </span>
                                                                    <span className="text-xs text-slate-600 mt-1 block">
                                                                        Recibes {cantidadValida} llenos · Acumulas +{bonusDisponible} a favor
                                                                    </span>
                                                                </button>
                                                            </div>
                                                        </div>
                                                    )}

                                                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                                        <div>
                                                            <span className="text-xs font-semibold text-slate-900 block">
                                                                ¿Cuántos envases nuevos deseas comprar?
                                                            </span>
                                                            <p className="text-xs text-slate-600 mt-0.5">
                                                                {k} {k === 1 ? 'envase' : 'envases'} x S/ {precioEnvaseActual.toFixed(2)} = S/ {subtotalEnvases.toFixed(2)}
                                                            </p>
                                                            <p className="text-xs font-medium text-slate-800 mt-1">
                                                                Entregarás {vaciosDeclarados} {vaciosDeclarados === 1 ? 'vacío' : 'vacíos'} al chofer
                                                            </p>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={handleDecrementarEnvasesNuevos}
                                                                disabled={k <= 1}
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
                                                                className="w-14 h-9 text-center font-bold text-sm rounded-lg border border-slate-300 bg-white text-slate-900"
                                                            />
                                                            <button
                                                                type="button"
                                                                onClick={handleIncrementarEnvasesNuevos}
                                                                disabled={k >= objetivoBidonesHoy}
                                                                aria-label="Aumentar envases nuevos"
                                                                style={{ touchAction: 'manipulation' }}
                                                                className="w-9 h-9 rounded-lg bg-white border border-slate-300 text-slate-800 font-bold flex items-center justify-center hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer select-none active:scale-95"
                                                            >
                                                                +
                                                            </button>
                                                        </div>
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
                                                            onChange={(e) => {
                                                                setTempDireccion(e.target.value.slice(0, 200));
                                                                if (errorDireccion) setErrorDireccion('');
                                                            }}
                                                            placeholder="Ingresa la dirección de entrega"
                                                            maxLength={200}
                                                            aria-invalid={Boolean(errorDireccion)}
                                                            className={`w-full h-10 px-3 rounded-lg border bg-white text-sm placeholder:text-xs text-slate-900 focus:border-sky-600 outline-none ${errorDireccion ? 'border-rose-500 focus:border-rose-500' : 'border-slate-300'}`}
                                                        />
                                                        {errorDireccion && (
                                                            <p className="text-xs text-rose-600 font-medium mt-1" role="alert">
                                                                {errorDireccion}
                                                            </p>
                                                        )}
                                                    </div>

                                                    <div>
                                                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                                                            Referencia para el chofer
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={tempReferencia}
                                                            onChange={(e) => setTempReferencia(e.target.value.slice(0, 150))}
                                                            placeholder="Referencia para ubicar el domicilio"
                                                            maxLength={150}
                                                            className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm placeholder:text-xs text-slate-900 focus:border-sky-600 outline-none"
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
                                                        {direccion.trim() && (
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setErrorDireccion('');
                                                                    setEditandoDireccion(false);
                                                                }}
                                                                className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-100 cursor-pointer"
                                                            >
                                                                Cancelar
                                                            </button>
                                                        )}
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

                                            <div role="radiogroup" aria-label="Selección de día de entrega" className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                                                {/* Hoy */}
                                                <div
                                                    onClick={() => !hoyDeshabilitado && setDiaEntrega('hoy')}
                                                    role="radio"
                                                    aria-checked={diaEntrega === 'hoy'}
                                                    tabIndex={hoyDeshabilitado ? -1 : 0}
                                                    onKeyDown={(e) => !hoyDeshabilitado && (e.key === ' ' || e.key === 'Enter') && setDiaEntrega('hoy')}
                                                    className={`p-4 sm:p-5 rounded-xl border transition-all flex flex-col justify-center select-none ${hoyDeshabilitado
                                                        ? 'border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed'
                                                        : diaEntrega === 'hoy'
                                                            ? 'border-sky-600 bg-sky-50/40 ring-1 ring-sky-600 cursor-pointer'
                                                            : 'border-slate-200 bg-white hover:border-slate-300 cursor-pointer'
                                                        }`}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${diaEntrega === 'hoy' && !hoyDeshabilitado
                                                            ? 'border-sky-600 bg-sky-600 text-white'
                                                            : 'border-slate-300 bg-white'
                                                            }`}>
                                                            {diaEntrega === 'hoy' && !hoyDeshabilitado && <Check className="w-3 h-3 stroke-[3]" />}
                                                        </div>
                                                        <div>
                                                            <span className="text-sm font-semibold text-slate-900 block">
                                                                Hoy · {formatearFechaResumen(fechaHoy)}
                                                            </span>
                                                            <p className="text-xs text-slate-600 mt-0.5">
                                                                {hoyDeshabilitado
                                                                    ? 'Turnos cerrados por hoy, corte 2:00 pm'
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
                                                    className={`p-4 sm:p-5 rounded-xl border transition-all flex flex-col justify-center select-none cursor-pointer ${diaEntrega === 'manana'
                                                        ? 'border-sky-500/70 bg-gradient-to-b from-sky-50/70 to-white ring-1 ring-sky-500/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_10px_rgba(2,132,199,0.10)]'
                                                        : 'border-slate-200/90 bg-white hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
                                                        }`}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${diaEntrega === 'manana'
                                                            ? 'border-sky-600 bg-sky-600 text-white'
                                                            : 'border-slate-300 bg-white'
                                                            }`}>
                                                            {diaEntrega === 'manana' && <Check className="w-3 h-3 stroke-[3]" />}
                                                        </div>
                                                        <div>
                                                            <span className="text-sm font-semibold text-slate-900 block">
                                                                Mañana · {formatearFechaResumen(fechaManana)}
                                                            </span>
                                                            <p className="text-xs text-slate-600 mt-0.5">
                                                                Programada para el día siguiente
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                            <p className="text-xs text-slate-500">
                                                Sujeto a disponibilidad de ruta. Si no hay cupo, se coordina por WhatsApp.
                                            </p>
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
                                                                onChange={(e) => {
                                                                    setNombreOtro(e.target.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚüÜñÑ.\-\s]/g, '').slice(0, 80));
                                                                    if (errorReceptor) setErrorReceptor('');
                                                                }}
                                                                placeholder="Nombre de quien recibe"
                                                                maxLength={80}
                                                                className={`w-full h-10 px-3 rounded-lg border bg-white text-sm placeholder:text-xs text-slate-900 focus:border-sky-600 outline-none ${errorReceptor && nombreOtro.trim().length < 2 ? 'border-rose-500' : 'border-slate-300'}`}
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
                                                                onChange={(e) => {
                                                                    setTelefonoOtro(normalizarCelularPe(e.target.value));
                                                                    if (errorReceptor) setErrorReceptor('');
                                                                }}
                                                                placeholder="Número de celular"
                                                                className={`w-full h-10 px-3 rounded-lg border bg-white text-sm placeholder:text-xs text-slate-900 focus:border-sky-600 outline-none tabular-nums ${errorReceptor && !/^9\d{8}$/.test(telefonoOtro) ? 'border-rose-500' : 'border-slate-300'}`}
                                                            />
                                                            {telefonoOtro.length > 0 && !/^9\d{8}$/.test(telefonoOtro) && !errorReceptor && (
                                                                <p className="text-[11px] text-amber-700 mt-1">
                                                                    {!telefonoOtro.startsWith('9')
                                                                        ? 'El celular debe empezar con 9 y tener 9 dígitos.'
                                                                        : `Faltan ${9 - telefonoOtro.length} dígitos.`}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {errorReceptor && (
                                                        <p className="text-xs text-rose-600 font-medium" role="alert">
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
                                                {metodoPago === 'yape'
                                                    ? 'Realiza tu transferencia por Yape o Plin y sube tu comprobante tras confirmar.'
                                                    : 'Pagas cuando el repartidor llegue con tus bidones.'}
                                            </p>
                                        </div>

                                        <div role="radiogroup" aria-label="Selección de método de pago" className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                                            {/* Opción 1: Efectivo */}
                                            <div
                                                onClick={() => {
                                                    setMetodoPago('efectivo');
                                                    setErrorMontoEfectivo('');
                                                }}
                                                role="radio"
                                                aria-checked={metodoPago === 'efectivo'}
                                                tabIndex={0}
                                                onKeyDown={(e) => {
                                                    if (e.key === ' ' || e.key === 'Enter') {
                                                        setMetodoPago('efectivo');
                                                        setErrorMontoEfectivo('');
                                                    }
                                                }}
                                                className={`p-4 sm:p-5 rounded-xl border transition-all cursor-pointer select-none flex flex-col gap-3 ${metodoPago === 'efectivo'
                                                    ? 'border-sky-500/70 bg-gradient-to-b from-sky-50/70 to-white ring-1 ring-sky-500/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_10px_rgba(2,132,199,0.10)]'
                                                    : 'border-slate-200/90 bg-white hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
                                                    }`}
                                            >
                                                <div className="flex items-center justify-between">
                                                    <Banknote className={`w-5 h-5 ${metodoPago === 'efectivo' ? 'text-sky-600' : 'text-slate-500'}`} aria-hidden="true" />
                                                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${metodoPago === 'efectivo' ? 'border-sky-600 bg-sky-600 text-white' : 'border-slate-300 bg-white'
                                                        }`}>
                                                        {metodoPago === 'efectivo' && <Check className="w-3 h-3 stroke-[3]" />}
                                                    </div>
                                                </div>
                                                <div>
                                                    <span className="text-sm font-semibold text-slate-900 block">
                                                        Efectivo al recibir
                                                    </span>
                                                    <p className="text-xs text-slate-500 mt-0.5">
                                                        Paga al recibir tu pedido
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Opción 2: Yape */}
                                            <div
                                                onClick={() => {
                                                    setMetodoPago('yape');
                                                    setErrorMontoEfectivo('');
                                                }}
                                                role="radio"
                                                aria-checked={metodoPago === 'yape'}
                                                tabIndex={0}
                                                onKeyDown={(e) => {
                                                    if (e.key === ' ' || e.key === 'Enter') {
                                                        setMetodoPago('yape');
                                                        setErrorMontoEfectivo('');
                                                    }
                                                }}
                                                className={`p-4 sm:p-5 rounded-xl border transition-all cursor-pointer select-none flex flex-col gap-3 ${metodoPago === 'yape'
                                                    ? 'border-sky-500/70 bg-gradient-to-b from-sky-50/70 to-white ring-1 ring-sky-500/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_10px_rgba(2,132,199,0.10)]'
                                                    : 'border-slate-200/90 bg-white hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
                                                    }`}
                                            >
                                                <div className="flex items-center justify-between">
                                                    <Smartphone className={`w-5 h-5 ${metodoPago === 'yape' ? 'text-sky-600' : 'text-slate-500'}`} aria-hidden="true" />
                                                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${metodoPago === 'yape' ? 'border-sky-600 bg-sky-600 text-white' : 'border-slate-300 bg-white'
                                                        }`}>
                                                        {metodoPago === 'yape' && <Check className="w-3 h-3 stroke-[3]" />}
                                                    </div>
                                                </div>
                                                <div>
                                                    <span className="text-sm font-semibold text-slate-900 block">
                                                        Yape o transferencia
                                                    </span>
                                                    <p className="text-xs text-slate-500 mt-0.5">
                                                        Pago digital con comprobante
                                                    </p>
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
                                                        onClick={() => {
                                                            setOpcionEfectivo('exacto');
                                                            setErrorMontoEfectivo('');
                                                        }}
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
                                                            onClick={() => {
                                                                setOpcionEfectivo(String(b));
                                                                setErrorMontoEfectivo('');
                                                            }}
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
                                                        onClick={() => {
                                                            setOpcionEfectivo('otro');
                                                            setErrorMontoEfectivo('');
                                                        }}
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
                                                    <div className="space-y-1.5 pt-1">
                                                        <div className="flex items-center gap-2 max-w-[200px]">
                                                            <span className="text-xs font-semibold text-slate-600">S/</span>
                                                            <input
                                                                type="text"
                                                                inputMode="decimal"
                                                                value={montoOtroEfectivo}
                                                                onChange={(e) => handleCambiarMontoOtro(e.target.value)}
                                                                placeholder={totalPagar.toFixed(2)}
                                                                aria-invalid={Boolean(errorMontoEfectivo)}
                                                                aria-label="Monto en efectivo con el que pagarás"
                                                                className={`w-full h-10 px-3 rounded-lg border bg-white font-semibold text-sm placeholder:text-xs text-slate-900 outline-none focus:border-sky-600 ${errorMontoEfectivo ? 'border-rose-500 focus:border-rose-500' : 'border-slate-300'}`}
                                                            />
                                                        </div>
                                                        {errorMontoEfectivo && (
                                                            <p className="text-xs text-rose-600 font-medium" role="alert">
                                                                {errorMontoEfectivo}
                                                            </p>
                                                        )}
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
                        )}
                    </div>

                    {/* ============================================================== */}
                    {/* TARJETA DE RESUMEN BLANCA Y LIMPIA (4 cols, rounded-2xl)       */}
                    {/* ============================================================== */}
                    <div className="hidden lg:block lg:col-span-4 sticky top-20">
                        {mostrarSkeletonFrio ? (
                            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 lg:p-7 space-y-5 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_8px_24px_rgba(15,23,42,0.04)]" aria-hidden="true">
                                <div className="h-5 w-40 rounded-lg starlife-shimmer" />
                                <div className="space-y-3 pb-4 border-b border-slate-100">
                                    <div className="h-4 w-full rounded-lg starlife-shimmer" />
                                    <div className="h-4 w-3/4 rounded-lg starlife-shimmer" />
                                    <div className="h-4 w-2/3 rounded-lg starlife-shimmer" />
                                </div>
                                <div className="flex items-center justify-between pt-1">
                                    <div className="h-4 w-24 rounded-lg starlife-shimmer" />
                                    <div className="h-7 w-24 rounded-lg starlife-shimmer" />
                                </div>
                                <div className="h-11 w-full rounded-xl starlife-shimmer" />
                            </div>
                        ) : (
                            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 lg:p-7 space-y-5 text-sm text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_8px_24px_rgba(15,23,42,0.04)]">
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

                                    {k > 0 && (
                                        <div className="flex justify-between">
                                            <span className="text-slate-600">
                                                {k} {k === 1 ? 'envase nuevo' : 'envases nuevos'}
                                            </span>
                                            <span className="font-semibold text-slate-900 tabular-nums">
                                                S/ {subtotalEnvases.toFixed(2)}
                                            </span>
                                        </div>
                                    )}

                                    {tipoEnvases !== null && cotizacion.bonificacionesEntregadasAhora > 0 && (
                                        <div className="space-y-0.5">
                                            <div className="flex justify-between items-baseline gap-2">
                                                <span className="text-emerald-700 font-medium whitespace-nowrap">
                                                    +{cotizacion.bonificacionesEntregadasAhora} {cotizacion.bonificacionesEntregadasAhora === 1 ? 'recarga extra' : 'recargas extra'}
                                                </span>
                                                <span className="font-semibold text-emerald-600 whitespace-nowrap">Gratis</span>
                                            </div>
                                            <p className="text-[11px] text-slate-500">
                                                {cotizacion.bonificacionesEntregadasAhora === 1 ? 'Incluida en este pedido' : 'Incluidas en este pedido'}
                                            </p>
                                        </div>
                                    )}

                                    {cotizacion.nuevoSaldoBonificacion > 0 && (() => {
                                        const sinDefinirEnvases = tipoEnvases === null;
                                        const plural = cotizacion.nuevoSaldoBonificacion > 1;
                                        return (
                                            <div className="space-y-0.5">
                                                <div className="flex justify-between items-baseline gap-2">
                                                    <span className="text-sky-700 font-medium whitespace-nowrap">
                                                        +{cotizacion.nuevoSaldoBonificacion} {plural ? 'recargas extra' : 'recarga extra'}
                                                    </span>
                                                    <span className="font-semibold text-sky-600 whitespace-nowrap">
                                                        {sinDefinirEnvases ? 'Disponible' : 'A favor'}
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-slate-500">
                                                    {sinDefinirEnvases
                                                        ? (plural ? 'Elige si usarlas hoy o guardarlas' : 'Elige si usarla hoy o guardarla')
                                                        : 'Queda para tu próximo pedido'}
                                                </p>
                                            </div>
                                        );
                                    })()}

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
                                    {errorEnvio && pasoActual === 3 && (
                                        <div
                                            role="alert"
                                            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 leading-snug"
                                        >
                                            {errorEnvio}
                                        </div>
                                    )}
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
                                            className="w-full h-11 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                        >
                                            Continuar
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={handleConfirmarPedido}
                                            disabled={procesando || !metodoPago}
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
                        )}
                    </div>
                </div>
            </div>

            {/* ============================================================== */}
            {/* BARRA INFERIOR PARA MÓVIL                                      */}
            {/* ============================================================== */}
            <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 shadow-lg pb-[calc(env(safe-area-inset-bottom,0px))]">
                {errorEnvio && pasoActual === 3 && (
                    <div
                        role="alert"
                        className="px-4 py-2 bg-rose-50 border-b border-rose-200 text-xs font-medium text-rose-700"
                    >
                        {errorEnvio}
                    </div>
                )}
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
                            {tipoEnvases !== null && cotizacion.bonificacionesEntregadasAhora > 0 && (
                                <div className="flex justify-between">
                                    <span className="text-emerald-700 font-medium">
                                        +{cotizacion.bonificacionesEntregadasAhora} {cotizacion.bonificacionesEntregadasAhora === 1 ? 'recarga extra' : 'recargas extra'}
                                    </span>
                                    <span className="font-semibold text-emerald-600">Gratis</span>
                                </div>
                            )}
                            {cotizacion.nuevoSaldoBonificacion > 0 && (
                                <div className="flex justify-between">
                                    <span className="text-sky-700 font-medium">
                                        +{cotizacion.nuevoSaldoBonificacion} {cotizacion.nuevoSaldoBonificacion === 1 ? 'recarga extra' : 'recargas extra'}
                                    </span>
                                    <span className="font-semibold text-sky-600">
                                        {tipoEnvases === null ? 'Disponible' : 'A favor'}
                                    </span>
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
                                disabled={!esValidoPaso1 || mostrarSkeletonFrio}
                                className="w-full h-11 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm flex items-center justify-center transition-colors active:scale-95 disabled:opacity-40"
                            >
                                Continuar
                            </button>
                        ) : pasoActual === 2 ? (
                            <button
                                type="button"
                                onClick={handleContinuarPaso2}
                                className="w-full h-11 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm flex items-center justify-center transition-colors active:scale-95 disabled:opacity-40"
                            >
                                Continuar
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={handleConfirmarPedido}
                                disabled={procesando || !metodoPago}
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
