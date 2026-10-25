import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import {
    Droplets,
    Plus,
    Minus,
    AlertCircle,
    CheckCircle2,
    Truck,
    MapPin,
    Clock,
    DollarSign,
    ShieldCheck,
    ArrowRight,
    ArrowLeft,
    Phone,
    Copy,
    Check,
    RefreshCw,
    PackagePlus,
    Banknote,
    Smartphone,
    Edit3,
    Sun,
    Calendar,
    Zap,
    User,
    Store,
    Info,
    CheckCircle,
    HelpCircle
} from 'lucide-react';
import { guardarNuevoPedido } from '../../utils/mockPedidos';

export default function FormularioPedido() {
    const navigate = useNavigate();
    const location = useLocation();

    // ==========================================
    // 0. ESTADO DEL STEPPER (1 a 4)
    // ==========================================
    const [pasoActual, setPasoActual] = useState(1);
    const [errorPaso, setErrorPaso] = useState('');

    // ==========================================
    // 1. ESTADO DEL NEGOCIO / USUARIO
    // ==========================================
    const [usuario, setUsuario] = useState({
        razonSocial: 'Mi Negocio',
        direccion: 'Av. Bolognesi 456',
        distrito: 'Chimbote',
        referencia: 'Frente al parque central'
    });

    // ==========================================
    // 2. PASO 1: CANTIDAD Y PRESETS
    // ==========================================
    const cantidadInicial = location.state?.cantidad && Number(location.state.cantidad) >= 5
        ? Number(location.state.cantidad)
        : 5;
    const [cantidadBidones, setCantidadBidones] = useState(cantidadInicial);
    const [advertenciaMinimo, setAdvertenciaMinimo] = useState(false);
    const PRESETS_BIDONES = [5, 10, 15, 18, 20];

    // ==========================================
    // 3. PASO 2: ENVASES Y CANJE
    // ==========================================
    const [tieneEnvasesCanje, setTieneEnvasesCanje] = useState(true); // true: canje 1x1, false: comprar nuevos
    const [envasesNuevosComprar, setEnvasesNuevosComprar] = useState(0);

    // ==========================================
    // 4. PASO 3: ENTREGA Y HORARIO
    // ==========================================
    const [direccionEntrega, setDireccionEntrega] = useState('Av. Bolognesi 456, Chimbote');
    const [referenciaEntrega, setReferenciaEntrega] = useState('Frente al parque central');
    const [guardarDireccion, setGuardarDireccion] = useState(true);
    const [editandoDireccion, setEditandoDireccion] = useState(false);

    const [diaEntrega, setDiaEntrega] = useState('hoy'); // 'hoy' | 'manana'
    const [horaDesde, setHoraDesde] = useState('08:00 AM');
    const [horaHasta, setHoraHasta] = useState('07:00 PM');
    const [presetHorario, setPresetHorario] = useState('completo'); // 'completo' | 'manana' | 'tarde' | 'personalizado'
    const [sugerenciaTurno, setSugerenciaTurno] = useState('sin_preferencia'); // 'sin_preferencia' | 'manana' | 'tarde'

    const [recibeEnLocal, setRecibeEnLocal] = useState('titular'); // 'titular' | 'encargado'
    const [nombreEncargado, setNombreEncargado] = useState('');
    const [telefonoEncargado, setTelefonoEncargado] = useState('');

    // Listas de horas
    const OPCIONES_HORA_DESDE = [
        '06:00 AM', '06:30 AM', '07:00 AM', '07:30 AM', '08:00 AM',
        '08:30 AM', '09:00 AM', '09:30 AM', '10:00 AM', '11:00 AM',
        '12:00 PM', '01:00 PM', '02:00 PM'
    ];
    const OPCIONES_HORA_HASTA = [
        '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM',
        '06:00 PM', '07:00 PM', '08:00 PM', '09:00 PM', '10:00 PM', '11:00 PM'
    ];

    // Cálculos de fechas legibles
    const ahora = new Date();
    const manana = new Date();
    manana.setDate(ahora.getDate() + 1);
    const opcionesFecha = { weekday: 'short', day: 'numeric', month: 'short' };
    const textoFechaHoy = ahora.toLocaleDateString('es-PE', opcionesFecha);
    const textoFechaManana = manana.toLocaleDateString('es-PE', opcionesFecha);

    // ==========================================
    // 5. PASO 4: MÉTODO DE PAGO
    // ==========================================
    const [metodoPago, setMetodoPago] = useState('efectivo'); // 'efectivo' | 'yape'
    const [pagaConVuelto, setPagaConVuelto] = useState('exacto'); // 'exacto' | '50' | '100' | 'otro'
    const [codigoOperacionYape, setCodigoOperacionYape] = useState('');
    const [copiadoNumero, setCopiadoNumero] = useState(false);

    // ==========================================
    // 6. ESTADO DE ENVÍO Y CONFIRMACIÓN
    // ==========================================
    const [pedidoConfirmado, setPedidoConfirmado] = useState(null);
    const [procesando, setProcesando] = useState(false);

    // ==========================================
    // PRECIOS Y TARIFAS
    // ==========================================
    const PRECIO_RECARGA = 8.00;
    const PRECIO_ENVASE_NUEVO = 25.00;

    // Totales calculados en tiempo real
    const subtotalAgua = cantidadBidones * PRECIO_RECARGA;
    const envasesCobrados = tieneEnvasesCanje ? 0 : envasesNuevosComprar;
    const subtotalEnvases = envasesCobrados * PRECIO_ENVASE_NUEVO;
    const costoEnvio = 0.00; // GRATIS
    const totalPagar = subtotalAgua + subtotalEnvases;

    // Cargar perfil y dirección previa
    useEffect(() => {
        const direccionGuardada = localStorage.getItem('starlife_direccion_guardada');
        let cargoDireccion = false;

        if (direccionGuardada) {
            try {
                if (direccionGuardada.startsWith('{')) {
                    const parsed = JSON.parse(direccionGuardada);
                    if (parsed.direccion) {
                        setDireccionEntrega(parsed.direccion);
                        cargoDireccion = true;
                    }
                    if (parsed.referencia) {
                        setReferenciaEntrega(parsed.referencia);
                    }
                } else {
                    setDireccionEntrega(direccionGuardada);
                    cargoDireccion = true;
                }
            } catch (e) {
                setDireccionEntrega(direccionGuardada);
                cargoDireccion = true;
            }
        }

        const storedUser = localStorage.getItem('starlife_usuario');
        if (storedUser) {
            try {
                const parsed = JSON.parse(storedUser);
                setUsuario((prev) => ({ ...prev, ...parsed }));
                if (!cargoDireccion) {
                    if (parsed.direccion) setDireccionEntrega(parsed.direccion);
                    if (parsed.referencia) setReferenciaEntrega(parsed.referencia);
                }
            } catch (e) {
                console.error(e);
            }
        }
    }, []);

    // Sincronizar envases a comprar si cambia la cantidad total
    useEffect(() => {
        if (!tieneEnvasesCanje && envasesNuevosComprar === 0) {
            setEnvasesNuevosComprar(cantidadBidones);
        } else if (!tieneEnvasesCanje && envasesNuevosComprar > cantidadBidones) {
            setEnvasesNuevosComprar(cantidadBidones);
        }
    }, [cantidadBidones, tieneEnvasesCanje]);

    // Copiar número Yape
    const copiarNumeroYape = () => {
        navigator.clipboard.writeText('942909367');
        setCopiadoNumero(true);
        setTimeout(() => setCopiadoNumero(false), 2000);
    };

    // Manejo de cantidades directas
    const setCantidadDirecta = (valor) => {
        const val = parseInt(valor, 10);
        if (isNaN(val)) {
            setCantidadBidones(5);
            return;
        }
        if (val < 5) {
            setCantidadBidones(5);
            setAdvertenciaMinimo(true);
        } else {
            setCantidadBidones(val);
            setAdvertenciaMinimo(false);
        }
    };

    const incrementar = () => {
        setAdvertenciaMinimo(false);
        setCantidadBidones((prev) => prev + 1);
    };

    const decrementar = () => {
        if (cantidadBidones <= 5) {
            setAdvertenciaMinimo(true);
            return;
        }
        setAdvertenciaMinimo(false);
        setCantidadBidones((prev) => prev - 1);
    };

    const handleSeleccionarPresetHorario = (tipo, desde, hasta) => {
        setPresetHorario(tipo);
        setHoraDesde(desde);
        setHoraHasta(hasta);
    };

    // ==========================================
    // VALIDACIÓN Y NAVEGACIÓN ENTRE PASOS
    // ==========================================
    const validarPaso = (paso) => {
        setErrorPaso('');
        if (paso === 1) {
            if (cantidadBidones < 5) {
                setErrorPaso('El pedido mínimo para despacho a tu local es de 5 bidones.');
                setAdvertenciaMinimo(true);
                return false;
            }
            return true;
        }
        if (paso === 2) {
            if (!tieneEnvasesCanje && envasesNuevosComprar < 1) {
                setErrorPaso('Por favor indica cuántos envases nuevos necesitas comprar.');
                return false;
            }
            return true;
        }
        if (paso === 3) {
            if (!direccionEntrega.trim()) {
                setErrorPaso('Ingresa la dirección exacta donde entregaremos los bidones.');
                setEditandoDireccion(true);
                return false;
            }
            if (recibeEnLocal === 'encargado' && !nombreEncargado.trim()) {
                setErrorPaso('Por favor indica el nombre de la persona que recibirá el pedido en tu local.');
                return false;
            }
            return true;
        }
        return true;
    };

    const handleAvanzarPaso = () => {
        if (validarPaso(pasoActual)) {
            setPasoActual((prev) => Math.min(4, prev + 1));
            // Asegurar que no quede en scroll desfasado
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const handleRetrocederPaso = () => {
        setErrorPaso('');
        setPasoActual((prev) => Math.max(1, prev - 1));
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleIrAPaso = (destino) => {
        if (destino === pasoActual) return;
        if (destino < pasoActual) {
            setErrorPaso('');
            setPasoActual(destino);
            return;
        }
        // Si intenta saltar adelante, validamos los pasos intermedios
        for (let p = pasoActual; p < destino; p++) {
            if (!validarPaso(p)) return;
        }
        setPasoActual(destino);
    };

    // ==========================================
    // CONFIRMACIÓN Y EMISIÓN DE PEDIDO
    // ==========================================
    const handleConfirmarPedido = (e) => {
        if (e) e.preventDefault();

        if (!validarPaso(1) || !validarPaso(2) || !validarPaso(3)) {
            return;
        }

        setProcesando(true);

        if (guardarDireccion) {
            const datosDir = {
                direccion: direccionEntrega.trim(),
                referencia: referenciaEntrega.trim()
            };
            localStorage.setItem('starlife_direccion_guardada', JSON.stringify(datosDir));

            const storedUser = localStorage.getItem('starlife_usuario');
            if (storedUser) {
                try {
                    const parsed = JSON.parse(storedUser);
                    parsed.direccion = direccionEntrega.trim();
                    parsed.referencia = referenciaEntrega.trim();
                    localStorage.setItem('starlife_usuario', JSON.stringify(parsed));
                } catch (err) {
                    console.error(err);
                }
            }
        }

        const codigoAleatorio = `#SL-${Math.floor(1000 + Math.random() * 9000)}`;
        const textoSugerencia = sugerenciaTurno === 'sin_preferencia'
            ? 'Cualquier momento del día'
            : sugerenciaTurno === 'manana'
            ? 'Sugerencia Mañana'
            : 'Sugerencia Tarde';

        const textoTurnoCompleto = `${diaEntrega === 'hoy' ? 'Hoy' : 'Mañana'} · ${textoSugerencia} · Local abierto de ${horaDesde} a ${horaHasta}`;
        const receptorTexto = recibeEnLocal === 'titular'
            ? 'Titular del negocio'
            : `${nombreEncargado.trim()}${telefonoEncargado.trim() ? ' · Tel: ' + telefonoEncargado.trim() : ''}`;

        const nuevoPedidoData = {
            id: `ord-${Date.now()}`,
            codigo: codigoAleatorio,
            fecha: 'Hoy, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            cantidad: cantidadBidones,
            envasesComprados: envasesCobrados,
            total: totalPagar,
            metodoPago: metodoPago === 'efectivo' ? 'Efectivo contra entrega' : 'Yape / Transferencia',
            estadoPago: metodoPago === 'yape' ? 'Pendiente de Validación' : 'Pendiente Contra Entrega',
            codigoOperacion: metodoPago === 'yape' ? codigoOperacionYape.trim() : '',
            estado: metodoPago === 'yape' ? 'Pendiente de Validación de Pago' : 'Pendiente de Verificación',
            turno: textoTurnoCompleto,
            diaEntrega: diaEntrega,
            sugerenciaTurno: sugerenciaTurno,
            horarioLocal: `De ${horaDesde} a ${horaHasta}`,
            recibe: receptorTexto,
            direccion: direccionEntrega.trim(),
            referencia: referenciaEntrega.trim(),
            negocio: usuario.razonSocial || 'Bodega San Martín',
            encargado: usuario.encargado || 'Carlos Ramírez',
            telefono: usuario.telefono || '942 909 367'
        };

        guardarNuevoPedido(nuevoPedidoData);

        setTimeout(() => {
            setProcesando(false);
            setPedidoConfirmado(nuevoPedidoData);
        }, 500);
    };

    // Configuración de los 4 pasos del Stepper
    const PASOS_CONFIG = [
        { numero: 1, titulo: 'Cantidad', subtitulo: 'Mín. 5 bidones' },
        { numero: 2, titulo: 'Envases', subtitulo: 'Canje o compra' },
        { numero: 3, titulo: 'Entrega', subtitulo: 'Dirección y turno' },
        { numero: 4, titulo: 'Pago', subtitulo: 'Efectivo o Yape' }
    ];

    return (
        <div className="max-w-6xl mx-auto space-y-6 pb-12">
            {/* Cabecera amigable con enlace de retorno */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <Link
                        to="/cliente"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white mb-2 transition-colors cursor-pointer"
                    >
                        <ArrowLeft className="w-4 h-4 stroke-[2]" />
                        <span>Volver al panel</span>
                    </Link>
                    <div className="flex items-center gap-2 mb-1">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600 dark:text-sky-400">
                            <Droplets className="w-3.5 h-3.5 text-sky-500" />
                            <span>Abastecimiento B2B</span>
                        </span>
                        <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">· Bodega San Martín</span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                        Solicitar Abastecimiento de Agua
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-normal mt-0.5">
                        Proceso guiado de 4 pasos para abastecer tu bodega con canje 1x1 garantizado y flete gratuito en Chimbote.
                    </p>
                </div>

                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 text-xs font-medium self-start sm:self-auto shadow-2xs">
                    <Truck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    <span>Envío gratuito a tu local en Chimbote</span>
                </div>
            </div>

            {/* BANNER DE SINERGIA CON EL INVENTARIO DE LA BODEGA */}
            <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400 shrink-0">
                        <Droplets className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                                Inventario Actual de Bodega
                            </h3>
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                <span>5 vacíos para canje</span>
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Tienes <strong>5 envases listos para canje 1x1</strong> (solo pagas S/ 8.00 por recarga). Capacidad total de comodato: 18 bidones.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto shrink-0 text-xs">
                    <span className="text-slate-400 dark:text-slate-500">13 con agua</span>
                    <span className="text-slate-300 dark:text-slate-700">·</span>
                    <span className="font-bold text-sky-600 dark:text-sky-400">72% ocupación</span>
                </div>
            </div>

            {/* Alerta de validación flotante si hay error */}
            {errorPaso && (
                <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 animate-in fade-in duration-150">
                    <div className="flex items-center gap-2.5">
                        <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span>{errorPaso}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setErrorPaso('')}
                        className="text-amber-700 dark:text-amber-300 hover:text-amber-950 dark:hover:text-white text-xs font-bold px-2 py-0.5 rounded cursor-pointer"
                    >
                        Entendido
                    </button>
                </div>
            )}

            {/* GRID PRINCIPAL: 2 Columnas (Izquierda: Stepper + Panel Activo | Derecha: Ticket de Pedido Sticky) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">

                {/* COLUMNA IZQUIERDA: Stepper y Panel del Paso Activo (8 cols) */}
                <div className="lg:col-span-8 space-y-5">

                    {/* STEPPER DINÁMICO: Diales Concéntricos de Precisión y Riel de Agua Líquida */}
                    <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs transition-colors duration-200">
                        <div className="relative flex items-start justify-between">
                            {/* Riel conduit de fondo: Centrado exactamente en el eje de los diales (top-[22px] sm:top-[24px]) */}
                            <div className="absolute left-6 right-6 top-[22px] sm:top-[24px] -translate-y-1/2 h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-800 shadow-[inset_0_1px_1px_rgba(0,0,0,0.06)] z-0" />

                            {/* Barra de progreso activa: Flujo de agua líquida continua */}
                            <div
                                className="absolute left-6 top-[22px] sm:top-[24px] -translate-y-1/2 h-1.5 rounded-full water-flow-line transition-all duration-700 ease-out z-[1]"
                                style={{ width: `calc(${((pasoActual - 1) / 3)} * (100% - 3rem))` }}
                            />

                            {/* Gota luminosa en la punta del flujo de agua */}
                            {pasoActual > 1 && (
                                <div
                                    className="absolute top-[22px] sm:top-[24px] -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-cyan-300 ring-2 ring-white dark:ring-slate-900 animate-droplet-pulse pointer-events-none transition-all duration-700 ease-out z-[2] shadow-sm"
                                    style={{ left: `calc(1.5rem + ${((pasoActual - 1) / 3)} * (100% - 3rem))` }}
                                />
                            )}

                            {/* Los 4 Diales Concéntricos Interactivos con Llenado de Agua Líquida */}
                            {PASOS_CONFIG.map((paso) => {
                                const esCompletado = pasoActual > paso.numero;
                                const esActivo = pasoActual === paso.numero;
                                const numeroFormateado = `0${paso.numero}`;

                                return (
                                    <button
                                        key={paso.numero}
                                        type="button"
                                        onClick={() => handleIrAPaso(paso.numero)}
                                        className="relative z-10 flex flex-col items-center group cursor-pointer focus:outline-none active:scale-[0.98] transition-transform duration-150"
                                        title={`Ir al Paso ${paso.numero}: ${paso.titulo}`}
                                    >
                                        <div
                                            className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center font-bold text-xs sm:text-sm overflow-hidden select-none transition-all duration-200 ${
                                                esActivo
                                                    ? 'bg-sky-500 text-white shadow-sm shadow-sky-500/25 ring-4 ring-sky-500/20 dark:ring-sky-400/20 border border-sky-300/40'
                                                    : esCompletado
                                                    ? 'bg-sky-500 text-white border border-sky-400/60 dark:border-sky-400/40 shadow-xs'
                                                    : 'bg-slate-50/90 dark:bg-slate-800/90 text-slate-400 dark:text-slate-500 border border-slate-200/90 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                                            }`}
                                        >
                                            {esCompletado ? (
                                                <>
                                                    {/* Animación estilo agua líquida que se rellena */}
                                                    <div className="absolute inset-0 rounded-full overflow-hidden">
                                                        <div className="w-full h-full bg-gradient-to-t from-sky-600 via-sky-500 to-cyan-400 animate-liquid-fill" />
                                                    </div>
                                                    <div className="absolute top-0 left-0 right-0 h-1 bg-white/30 rounded-full" />
                                                    <Check className="w-5 h-5 stroke-[2] text-white relative z-10 transition-transform scale-100 duration-200" />
                                                </>
                                            ) : esActivo ? (
                                                <span className="relative z-10 font-mono tracking-tight font-bold">{numeroFormateado}</span>
                                            ) : (
                                                <span className="font-mono tracking-tight text-xs font-semibold">{numeroFormateado}</span>
                                            )}
                                        </div>
                                        <div className="text-center mt-2 hidden sm:block">
                                            <span className={`block text-xs font-bold leading-tight font-sans tracking-tight ${esActivo ? 'text-sky-600 dark:text-sky-400' : esCompletado ? 'text-slate-800 dark:text-slate-200' : 'text-slate-400 dark:text-slate-500'}`}>
                                                {paso.titulo}
                                            </span>
                                            <span className="block text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                                                {paso.subtitulo}
                                            </span>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Título móvil del paso actual */}
                        <div className="sm:hidden mt-3 pt-2 border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-900 dark:text-white">
                                Paso {pasoActual} de 4: {PASOS_CONFIG[pasoActual - 1].titulo}
                            </span>
                            <span className="text-slate-500 dark:text-slate-400 font-medium">
                                {PASOS_CONFIG[pasoActual - 1].subtitulo}
                            </span>
                        </div>
                    </div>

                    {/* CONTENEDOR DEL PASO ACTIVO (Superficie Arquitectónica de Alta Precisión) */}
                    <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl rounded-2xl p-6 sm:p-7 border border-slate-200/80 dark:border-slate-800 shadow-xs transition-colors duration-200">

                        {/* ============================================================== */}
                        {/* PANEL 1: CANTIDAD DE BIDONES */}
                        {/* ============================================================== */}
                        {pasoActual === 1 && (
                            <div className="space-y-6 animate-in fade-in duration-200">
                                <div className="border-b border-slate-100 dark:border-white/5 pb-4 flex items-start justify-between gap-3">
                                    <div>
                                        <span className="text-[11px] font-bold text-sky-600 dark:text-sky-400 uppercase tracking-wider block mb-1">
                                            Paso 1 · Demanda
                                        </span>
                                        <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                                            ¿Cuántos bidones de agua necesitas?
                                        </h2>
                                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-normal mt-0.5">
                                            Bidón certificado de 20 Litros · Tarifa regular <strong className="text-sky-600 dark:text-sky-400 font-semibold">S/ 8.00</strong> por recarga.
                                        </p>
                                    </div>
                                    <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 font-mono shrink-0">
                                        <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                                        <span>Mínimo 5 unid.</span>
                                    </span>
                                </div>

                                {/* Presets Rápidos */}
                                <div>
                                    <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2.5">
                                        Cantidades rápidas sugeridas:
                                    </span>
                                    <div className="grid grid-cols-5 gap-2 sm:gap-3">
                                        {PRESETS_BIDONES.map((preset) => {
                                            const activo = cantidadBidones === preset;
                                            return (
                                                <button
                                                    key={preset}
                                                    type="button"
                                                    onClick={() => {
                                                        setCantidadBidones(preset);
                                                        setAdvertenciaMinimo(false);
                                                        setErrorPaso('');
                                                    }}
                                                    className={`py-3 px-2 rounded-2xl font-bold text-xs sm:text-sm transition-all duration-150 cursor-pointer flex flex-col items-center justify-center active:scale-[0.98] ${
                                                        activo
                                                            ? 'bg-sky-500 text-white shadow-xs ring-2 ring-sky-500/20 dark:ring-sky-400/20 border border-sky-400/40'
                                                            : 'bg-slate-50/90 dark:bg-slate-800/80 hover:bg-slate-100/90 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700/80'
                                                    }`}
                                                >
                                                    <span className="text-lg sm:text-xl font-black font-mono">{preset}</span>
                                                    <span className={`text-[11px] font-normal ${activo ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'}`}>
                                                        bidones
                                                    </span>
                                                    {preset === 5 && (
                                                        <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-md mt-1 border ${activo ? 'bg-white/20 text-white border-white/30' : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border-amber-200/60 dark:border-amber-800/60'}`}>
                                                            Tus 5 vacíos
                                                        </span>
                                                    )}
                                                    {preset === 18 && (
                                                        <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-md mt-1 border ${activo ? 'bg-white/20 text-white border-white/30' : 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200/60 dark:border-sky-800/60'}`}>
                                                            Flota total
                                                        </span>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

{/* Contador Detallado con Teclado Directo */}
                                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 flex flex-col sm:flex-row items-center justify-between gap-4">
                                    <div>
                                        <span className="text-sm font-bold text-slate-900 dark:text-white block">
                                            O ajusta la cantidad exacta:
                                        </span>
                                        <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">
                                            Puedes escribir el número o sumar/restar con los botones.
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-3 bg-white dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-2xs">
                                        <button
                                            type="button"
                                            onClick={decrementar}
                                            disabled={cantidadBidones <= 5}
                                            title={cantidadBidones <= 5 ? "El pedido mínimo es de 5 bidones" : "Disminuir"}
                                            className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${
                                                cantidadBidones <= 5
                                                    ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed bg-slate-50 dark:bg-slate-800'
                                                    : 'bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 active:scale-[0.98] cursor-pointer'
                                            }`}
                                        >
                                            <Minus className="w-5 h-5 stroke-[2]" />
                                        </button>

                                        <div className="flex items-baseline justify-center px-2 min-w-[90px]">
                                            <input
                                                type="number"
                                                min={5}
                                                value={cantidadBidones}
                                                onChange={(e) => setCantidadDirecta(e.target.value)}
                                                className="w-16 text-center font-black text-2xl text-slate-900 dark:text-white bg-transparent focus:outline-none focus:ring-0"
                                            />
                                            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">unid.</span>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={incrementar}
                                            title="Aumentar"
                                            className="w-11 h-11 rounded-xl bg-sky-600 hover:bg-sky-500 text-white flex items-center justify-center transition-all active:scale-[0.98] cursor-pointer shadow-xs"
                                        >
                                            <Plus className="w-5 h-5 stroke-[2]" />
                                        </button>
                                    </div>
                                </div>

                                {/* Aviso de mínimo */}
                                {advertenciaMinimo && (
                                    <div className="p-3.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs sm:text-sm font-medium flex items-center gap-2.5 animate-in fade-in">
                                        <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                                        <span>
                                            Para mantener el <strong className="font-bold text-amber-950 dark:text-amber-100">flete 100% gratis</strong> a tu local, el volumen mínimo es de 5 bidones.
                                        </span>
                                    </div>
                                )}

                                <div className="p-3.5 rounded-xl bg-sky-50/50 dark:bg-sky-950/40 border border-sky-100 dark:border-sky-800/60 text-xs text-sky-900 dark:text-sky-200 flex items-center gap-2.5">
                                    <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                                    <span>Agua purificada por 7 etapas de filtración con sello hermético inviolable.</span>
                                </div>
                            </div>
                        )}

                        {/* ============================================================== */}
                        {/* PANEL 2: ENVASES Y CANJE */}
                        {/* ============================================================== */}
                        {pasoActual === 2 && (
                            <div className="space-y-6 animate-in fade-in duration-200">
                                <div className="border-b border-slate-100 dark:border-white/5 pb-4">
                                    <span className="text-[11px] font-bold text-sky-600 dark:text-sky-400 uppercase tracking-wider block mb-1">
                                        Paso 2 · Envases
                                    </span>
                                    <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                                        ¿Tienes envases vacíos para entregar?
                                    </h2>
                                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-normal mt-0.5">
                                        Selecciona si canjearás tus envases vacíos (1x1 sin costo) o si requieres envases nuevos.
                                    </p>
                                </div>

                                {/* Tarjetas de Opción */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {/* Opción 1: Tengo vacíos */}
                                    <div
                                        onClick={() => {
                                            setTieneEnvasesCanje(true);
                                            setEnvasesNuevosComprar(0);
                                            setErrorPaso('');
                                        }}
                                        className={`p-5 rounded-2xl border-2 transition-all duration-150 cursor-pointer flex flex-col justify-between active:scale-[0.99] ${
                                            tieneEnvasesCanje
                                                ? 'border-sky-600 bg-sky-50/60 dark:bg-sky-950/40 ring-2 ring-sky-500/10 shadow-xs'
                                                : 'border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800/80'
                                        }`}
                                    >
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between">
                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                                                    tieneEnvasesCanje ? 'bg-sky-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                                                }`}>
                                                    <RefreshCw className="w-5 h-5 stroke-[2]" />
                                                </div>
                                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 font-mono">
                                                    <Check className="w-3.5 h-3.5" />
                                                    <span>Canje 1×1 Gratis</span>
                                                </span>
                                            </div>

                                            <div>
                                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                                    Sí, entregaré vacíos en ruta
                                                </h3>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 font-normal mt-1 leading-relaxed">
                                                    Entregas tus bidones vacíos al recibir los llenos. Solo abonas el agua a S/ 8.00 por unidad.
                                                </p>
                                            </div>
                                        </div>

                                        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/70 flex items-center justify-between text-xs">
                                            <span className="text-slate-500 dark:text-slate-400 font-medium">Costo adicional envase:</span>
                                            <span className="font-bold text-emerald-700 dark:text-emerald-400 text-sm font-mono">S/ 0.00</span>
                                        </div>
                                    </div>

                                    {/* Opción 2: Comprar envases nuevos */}
                                    <div
                                        onClick={() => {
                                            setTieneEnvasesCanje(false);
                                            if (envasesNuevosComprar === 0) {
                                                setEnvasesNuevosComprar(cantidadBidones);
                                            }
                                            setErrorPaso('');
                                        }}
                                        className={`p-5 rounded-2xl border-2 transition-all duration-150 cursor-pointer flex flex-col justify-between active:scale-[0.99] ${
                                            !tieneEnvasesCanje
                                                ? 'border-sky-600 bg-sky-50/60 dark:bg-sky-950/40 ring-2 ring-sky-500/10 shadow-xs'
                                                : 'border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800/80'
                                        }`}
                                    >
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between">
                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                                                    !tieneEnvasesCanje ? 'bg-sky-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                                                }`}>
                                                    <PackagePlus className="w-5 h-5 stroke-[2]" />
                                                </div>
                                                <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
                                                    + S/ 25.00 c/u
                                                </span>
                                            </div>

                                            <div>
                                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                                    Comprar envases nuevos
                                                </h3>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 font-normal mt-1 leading-relaxed">
                                                    Si abres un nuevo punto o no cuentas con envases retornables, adquiere bidones nuevos de policarbonato virgen.
                                                </p>
                                            </div>
                                        </div>

                                        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/70 flex items-center justify-between text-xs">
                                            <span className="text-slate-500 dark:text-slate-400 font-medium">Por cada envase nuevo:</span>
                                            <span className="font-bold text-slate-900 dark:text-white text-sm">S/ 25.00</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Desglose si compra envases nuevos */}
                                {!tieneEnvasesCanje && (
                                    <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3 animate-in fade-in">
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                            <div>
                                                <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white block">
                                                    ¿Cuántos envases nuevos deseas adquirir?
                                                </span>
                                                <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">
                                                    Puedes comprar los {cantidadBidones} o una parte si tienes algunos vacíos.
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setEnvasesNuevosComprar(Math.max(1, envasesNuevosComprar - 1))}
                                                    disabled={envasesNuevosComprar <= 1}
                                                    className="w-9 h-9 rounded-xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 flex items-center justify-center font-bold disabled:opacity-40 cursor-pointer shadow-2xs active:scale-95"
                                                >
                                                    <Minus className="w-4 h-4 stroke-[2]" />
                                                </button>
                                                <span className="w-12 text-center font-bold text-lg text-slate-900 dark:text-white bg-white dark:bg-slate-800 py-1 rounded-xl border border-slate-200 dark:border-slate-700">
                                                    {envasesNuevosComprar}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => setEnvasesNuevosComprar(Math.min(cantidadBidones, envasesNuevosComprar + 1))}
                                                    disabled={envasesNuevosComprar >= cantidadBidones}
                                                    className="w-9 h-9 rounded-xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 flex items-center justify-center font-bold disabled:opacity-40 cursor-pointer shadow-2xs active:scale-95"
                                                >
                                                    <Plus className="w-4 h-4 stroke-[2]" />
                                                </button>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between pt-2.5 border-t border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200">
                                            <span>Subtotal envases ({envasesNuevosComprar} × S/ 25.00):</span>
                                            <span className="font-bold text-sm text-sky-800 dark:text-sky-300">
                                                + S/ {(envasesNuevosComprar * PRECIO_ENVASE_NUEVO).toFixed(2)}
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* ============================================================== */}
                        {/* PANEL 3: ENTREGA Y HORARIO */}
                        {/* ============================================================== */}
                        {pasoActual === 3 && (
                            <div className="space-y-6 animate-in fade-in duration-200">
                                <div className="border-b border-slate-100 dark:border-slate-800/80 pb-4">
                                    <span className="text-[11px] font-bold text-sky-600 dark:text-sky-400 uppercase tracking-wider block mb-1">
                                        Paso 3 · Logística
                                    </span>
                                    <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                                        ¿Dónde y cuándo te lo llevamos?
                                    </h2>
                                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-normal mt-0.5">
                                        Confirma la dirección de tu negocio y la ventana de atención para que el camión no encuentre tu local cerrado.
                                    </p>
                                </div>

                                {/* 3.1: Dirección de Entrega */}
                                <div className="space-y-2.5">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                            Dirección del Local
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setEditandoDireccion(!editandoDireccion)}
                                            className="text-xs font-bold text-sky-700 dark:text-sky-400 hover:text-sky-900 dark:hover:text-sky-300 inline-flex items-center gap-1 cursor-pointer"
                                        >
                                            <Edit3 className="w-3.5 h-3.5 stroke-[2]" />
                                            <span>{editandoDireccion ? 'Cerrar edición' : 'Cambiar dirección'}</span>
                                        </button>
                                    </div>

                                    {!editandoDireccion ? (
                                        <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 flex items-start gap-3.5">
                                            <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-950/80 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0 mt-0.5">
                                                <MapPin className="w-5 h-5 stroke-[2]" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <span className="font-bold text-slate-900 dark:text-white text-sm block truncate">
                                                    {direccionEntrega || 'Sin dirección ingresada'}
                                                </span>
                                                <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                                                    {referenciaEntrega ? `Ref: ${referenciaEntrega}` : 'Sin referencia adicional'}
                                                </span>
                                            </div>
                                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 shrink-0">
                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                <span>Confirmada</span>
                                            </span>
                                        </div>
                                    ) : (
                                        <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3 animate-in fade-in">
                                            <div>
                                                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                                    Calle, Avenida y Número *
                                                </label>
                                                <input
                                                    type="text"
                                                    value={direccionEntrega}
                                                    onChange={(e) => setDireccionEntrega(e.target.value)}
                                                    placeholder="Ej. Av. José Pardo 1234, Chimbote"
                                                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-medium text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                                                    required
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                                    Referencia de entrega
                                                </label>
                                                <input
                                                    type="text"
                                                    value={referenciaEntrega}
                                                    onChange={(e) => setReferenciaEntrega(e.target.value)}
                                                    placeholder="Ej. Portón azul al costado de la botica"
                                                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-medium text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                                                />
                                            </div>
                                            <div className="flex items-center justify-between pt-1">
                                                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                                                    <input
                                                        type="checkbox"
                                                        checked={guardarDireccion}
                                                        onChange={(e) => setGuardarDireccion(e.target.checked)}
                                                        className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500 border-slate-300 dark:border-slate-600"
                                                    />
                                                    <span>Guardar para próximos pedidos</span>
                                                </label>
                                                <button
                                                    type="button"
                                                    onClick={() => setEditandoDireccion(false)}
                                                    className="px-3.5 py-1.5 rounded-xl bg-sky-600 text-white font-bold text-xs hover:bg-sky-500 cursor-pointer transition shadow-2xs"
                                                >
                                                    Aplicar
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* 3.2: Día de Entrega (Hoy vs Mañana) */}
                                <div className="space-y-2">
                                    <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                        ¿Para qué día programas el pedido?
                                    </span>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setDiaEntrega('hoy')}
                                            className={`p-3.5 sm:p-4 rounded-2xl border-2 text-left transition-all flex items-center justify-between cursor-pointer active:scale-[0.99] ${
                                                diaEntrega === 'hoy'
                                                    ? 'border-sky-600 bg-sky-50/70 dark:bg-sky-950/40 ring-2 ring-sky-500/10 shadow-xs'
                                                    : 'border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800/80'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                                                    diaEntrega === 'hoy' ? 'bg-sky-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                                                }`}>
                                                    <Zap className="w-4 h-4" />
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-bold text-sm text-slate-900 dark:text-white">Hoy</span>
                                                        <span className="text-[11px] font-semibold text-sky-800 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60 px-2 py-0.5 rounded capitalize border border-sky-200 dark:border-sky-800">
                                                            {textoFechaHoy}
                                                        </span>
                                                    </div>
                                                    <span className="text-xs text-slate-500 dark:text-slate-400 font-normal mt-0.5 block">
                                                        En ruta de despacho del día
                                                    </span>
                                                </div>
                                            </div>
                                            <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                                diaEntrega === 'hoy' ? 'border-sky-600 bg-sky-600' : 'border-slate-300 dark:border-slate-600'
                                            }`}>
                                                {diaEntrega === 'hoy' && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                                            </div>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => setDiaEntrega('manana')}
                                            className={`p-3.5 sm:p-4 rounded-2xl border-2 text-left transition-all flex items-center justify-between cursor-pointer active:scale-[0.99] ${
                                                diaEntrega === 'manana'
                                                    ? 'border-sky-600 bg-sky-50/70 dark:bg-sky-950/40 ring-2 ring-sky-500/10 shadow-xs'
                                                    : 'border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800/80'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                                                    diaEntrega === 'manana' ? 'bg-sky-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                                                }`}>
                                                    <Calendar className="w-4 h-4" />
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-bold text-sm text-slate-900 dark:text-white">Mañana</span>
                                                        <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded capitalize border border-slate-200 dark:border-slate-600">
                                                            {textoFechaManana}
                                                        </span>
                                                    </div>
                                                    <span className="text-xs text-slate-500 dark:text-slate-400 font-normal mt-0.5 block">
                                                        Programación anticipada
                                                    </span>
                                                </div>
                                            </div>
                                            <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                                diaEntrega === 'manana' ? 'border-sky-600 bg-sky-600' : 'border-slate-300 dark:border-slate-600'
                                            }`}>
                                                {diaEntrega === 'manana' && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                                            </div>
                                        </button>
                                    </div>
                                </div>

                                {/* 3.3: Horario disponible y Quién recibe en 2 columnas */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {/* Horario de Atención */}
                                    <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-3">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                                                Ventana del Local
                                            </span>
                                            <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                                                {horaDesde} a {horaHasta}
                                            </span>
                                        </div>

                                        <div className="flex flex-wrap gap-1.5">
                                            {[
                                                { id: 'completo', label: 'Todo el día', d: '08:00 AM', h: '07:00 PM' },
                                                { id: 'manana', label: 'Mañanas (8-1)', d: '08:00 AM', h: '01:00 PM' },
                                                { id: 'tarde', label: 'Tardes (2-7)', d: '02:00 PM', h: '07:00 PM' }
                                            ].map((pr) => (
                                                <button
                                                    key={pr.id}
                                                    type="button"
                                                    onClick={() => handleSeleccionarPresetHorario(pr.id, pr.d, pr.h)}
                                                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                                        presetHorario === pr.id
                                                            ? 'bg-sky-600 text-white shadow-2xs'
                                                            : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                                                    }`}
                                                >
                                                    {pr.label}
                                                </button>
                                            ))}
                                        </div>

                                        <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                                            <div className="flex items-center gap-1 bg-white dark:bg-slate-800 px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700">
                                                <span className="text-slate-400 font-medium">De:</span>
                                                <select
                                                    value={horaDesde}
                                                    onChange={(e) => {
                                                        setHoraDesde(e.target.value);
                                                        setPresetHorario('personalizado');
                                                    }}
                                                    className="bg-transparent font-bold text-slate-900 dark:text-white focus:outline-none cursor-pointer"
                                                >
                                                    {OPCIONES_HORA_DESDE.map((h) => (
                                                        <option key={h} value={h} className="dark:bg-slate-900">{h}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <span className="text-slate-400 font-bold">—</span>
                                            <div className="flex items-center gap-1 bg-white dark:bg-slate-800 px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700">
                                                <span className="text-slate-400 font-medium">A:</span>
                                                <select
                                                    value={horaHasta}
                                                    onChange={(e) => {
                                                        setHoraHasta(e.target.value);
                                                        setPresetHorario('personalizado');
                                                    }}
                                                    className="bg-transparent font-bold text-slate-900 dark:text-white focus:outline-none cursor-pointer"
                                                >
                                                    {OPCIONES_HORA_HASTA.map((h) => (
                                                        <option key={h} value={h} className="dark:bg-slate-900">{h}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Quién recibe en el negocio */}
                                    <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-3">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                                                ¿Quién recibe?
                                            </span>
                                            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-700 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-600">
                                                {recibeEnLocal === 'titular' ? 'Titular' : 'Encargado'}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setRecibeEnLocal('titular')}
                                                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                                                    recibeEnLocal === 'titular'
                                                        ? 'bg-sky-600 text-white border-sky-600 shadow-2xs'
                                                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                                                }`}
                                            >
                                                <User className="w-3.5 h-3.5" />
                                                <span>Yo mismo</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setRecibeEnLocal('encargado')}
                                                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                                                    recibeEnLocal === 'encargado'
                                                        ? 'bg-sky-600 text-white border-sky-600 shadow-2xs'
                                                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                                                }`}
                                            >
                                                <Store className="w-3.5 h-3.5" />
                                                <span>Encargado</span>
                                            </button>
                                        </div>

                                        {recibeEnLocal === 'encargado' && (
                                            <div className="space-y-2 pt-1 animate-in fade-in">
                                                <input
                                                    type="text"
                                                    value={nombreEncargado}
                                                    onChange={(e) => setNombreEncargado(e.target.value)}
                                                    placeholder="Nombre del encargado en local *"
                                                    className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-1 focus:ring-sky-500"
                                                    required={recibeEnLocal === 'encargado'}
                                                />
                                                <input
                                                    type="tel"
                                                    value={telefonoEncargado}
                                                    onChange={(e) => setTelefonoEncargado(e.target.value)}
                                                    placeholder="Teléfono directo (opcional)"
                                                    className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-1 focus:ring-sky-500"
                                                />
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs flex items-start gap-2.5">
                                    <Info className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                                    <span className="leading-relaxed">
                                        <strong className="font-semibold text-slate-900 dark:text-white">Ruta organizada por planta:</strong> Los camiones se desplazan agrupando comercios por cuadrantes. Te notificamos vía WhatsApp antes de llegar a tu dirección.
                                    </span>
                                </div>
                            </div>
                        )}

                        {/* ============================================================== */}
                        {/* PANEL 4: MÉTODO DE PAGO Y CONFIRMACIÓN */}
                        {/* ============================================================== */}
                        {pasoActual === 4 && (
                            <div className="space-y-6 animate-in fade-in duration-200">
                                <div className="border-b border-slate-100 dark:border-slate-800/80 pb-4">
                                    <span className="text-[11px] font-bold text-sky-600 dark:text-sky-400 uppercase tracking-wider block mb-1">
                                        Paso 4 · Liquidación
                                    </span>
                                    <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                                        ¿Cómo deseas realizar el pago?
                                    </h2>
                                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-normal mt-0.5">
                                        Elige pago en efectivo al recibir o transferencia digital con validación de planta.
                                    </p>
                                </div>

                                {/* Selección de Método de Pago */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {/* Efectivo */}
                                    <div
                                        onClick={() => setMetodoPago('efectivo')}
                                        className={`p-4 sm:p-5 rounded-2xl border-2 transition-all duration-150 cursor-pointer flex flex-col justify-between active:scale-[0.99] ${
                                            metodoPago === 'efectivo'
                                                ? 'border-sky-600 bg-sky-50/60 dark:bg-sky-950/40 ring-2 ring-sky-500/10 shadow-xs'
                                                : 'border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800/80'
                                        }`}
                                    >
                                        <div className="space-y-2">
                                            <div className="flex items-center justify-between">
                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                                                    metodoPago === 'efectivo' ? 'bg-sky-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                                                }`}>
                                                    <Banknote className="w-5 h-5 stroke-[2]" />
                                                </div>
                                                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                                    Contra entrega
                                                </span>
                                            </div>
                                            <div>
                                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                                    Efectivo al recibir
                                                </h3>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 font-normal mt-1 leading-relaxed">
                                                    Pagas directamente al repartidor en tu local al descargar los bidones.
                                                </p>
                                            </div>
                                        </div>
                                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-700/70 flex items-center justify-between">
                                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Sin comisiones</span>
                                            <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                                metodoPago === 'efectivo' ? 'border-sky-600 bg-sky-600' : 'border-slate-300 dark:border-slate-600'
                                            }`}>
                                                {metodoPago === 'efectivo' && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Yape / Transferencia */}
                                    <div
                                        onClick={() => setMetodoPago('yape')}
                                        className={`p-4 sm:p-5 rounded-2xl border-2 transition-all duration-150 cursor-pointer flex flex-col justify-between active:scale-[0.99] ${
                                            metodoPago === 'yape'
                                                ? 'border-sky-600 bg-sky-50/60 dark:bg-sky-950/40 ring-2 ring-sky-500/10 shadow-xs'
                                                : 'border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800/80'
                                        }`}
                                    >
                                        <div className="space-y-2">
                                            <div className="flex items-center justify-between">
                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                                                    metodoPago === 'yape' ? 'bg-sky-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                                                }`}>
                                                    <Smartphone className="w-5 h-5 stroke-[2]" />
                                                </div>
                                                <span className="text-xs font-medium text-purple-600 dark:text-purple-400">
                                                    Digital / Yape / Plin
                                                </span>
                                            </div>
                                            <div>
                                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                                    Yape / Transferencia BCP
                                                </h3>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 font-normal mt-1 leading-relaxed">
                                                    Transfiere el monto y envías la constancia por WhatsApp para validar el despacho.
                                                </p>
                                            </div>
                                        </div>
                                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-700/70 flex items-center justify-between">
                                            <span className="text-xs font-medium text-purple-700 dark:text-purple-400">Validación de planta</span>
                                            <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                                metodoPago === 'yape' ? 'border-sky-600 bg-sky-600' : 'border-slate-300 dark:border-slate-600'
                                            }`}>
                                                {metodoPago === 'yape' && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Opciones de Vuelto si es Efectivo */}
                                {metodoPago === 'efectivo' && (
                                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs animate-in fade-in">
                                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                                            ¿Pagarás con monto exacto o necesitas vuelto?
                                        </span>
                                        <div className="flex items-center gap-1.5">
                                            {[
                                                { id: 'exacto', label: 'Monto exacto' },
                                                { id: '50', label: 'Con S/ 50' },
                                                { id: '100', label: 'Con S/ 100' },
                                                { id: 'otro', label: 'Otro' }
                                            ].map((opt) => (
                                                <button
                                                    key={opt.id}
                                                    type="button"
                                                    onClick={() => setPagaConVuelto(opt.id)}
                                                    className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                                                        pagaConVuelto === opt.id
                                                            ? 'bg-sky-600 text-white shadow-2xs'
                                                            : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                                                    }`}
                                                >
                                                    {opt.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Flujo Digital Yape / Plin */}
                                {metodoPago === 'yape' && (
                                    <div className="p-5 rounded-2xl bg-gradient-to-br from-purple-50/70 via-white to-sky-50/50 dark:from-purple-950/30 dark:via-slate-900 dark:to-sky-950/20 border border-purple-200 dark:border-purple-800/60 shadow-xs space-y-4 animate-in fade-in">
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-purple-100 dark:border-purple-900/40">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0">
                                                    <Smartphone className="w-5 h-5" />
                                                </div>
                                                <div>
                                                    <span className="text-xs font-bold uppercase tracking-wider text-purple-900 dark:text-purple-300 block">
                                                        Pago Digital Inmediato
                                                    </span>
                                                    <span className="text-sm font-black text-slate-900 dark:text-white">
                                                        StarLife Agua Purificada (Chimbote)
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2 bg-white dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-purple-200 dark:border-purple-800/60 shadow-2xs self-start sm:self-auto">
                                                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Yape / Plin:</span>
                                                <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">942 909 367</span>
                                                <button
                                                    type="button"
                                                    onClick={copiarNumeroYape}
                                                    className="p-1 rounded-lg text-purple-700 dark:text-purple-400 hover:bg-purple-100 dark:hover:bg-purple-900/60 transition cursor-pointer"
                                                    title="Copiar número"
                                                >
                                                    {copiadoNumero ? (
                                                        <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                                    ) : (
                                                        <Copy className="w-4 h-4" />
                                                    )}
                                                </button>
                                            </div>
                                        </div>

                                        <div className="p-3.5 rounded-xl bg-purple-100/60 dark:bg-purple-950/60 border border-purple-200/80 dark:border-purple-800/60 flex items-center justify-between">
                                            <span className="text-xs text-purple-950 dark:text-purple-200 font-semibold">
                                                Monto exacto a transferir:
                                            </span>
                                            <span className="text-xl font-black text-purple-900 dark:text-purple-300">
                                                S/ {totalPagar.toFixed(2)}
                                            </span>
                                        </div>

                                        <div>
                                            <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                                                Código de Operación (Opcional si envías captura por WhatsApp):
                                            </label>
                                            <input
                                                type="text"
                                                value={codigoOperacionYape}
                                                onChange={(e) => setCodigoOperacionYape(e.target.value)}
                                                placeholder="Ej. 948201"
                                                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all font-mono"
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* Resumen previo a emitir */}
                                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                                    <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                                        <span>Destino:</span>
                                        <strong className="text-slate-900 dark:text-white truncate max-w-[200px]">{direccionEntrega}</strong>
                                    </div>
                                    <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                                        <span>Fecha y Horario:</span>
                                        <strong className="text-slate-900 dark:text-white capitalize">{diaEntrega === 'hoy' ? 'Hoy' : 'Mañana'} ({horaDesde} - {horaHasta})</strong>
                                    </div>
                                    <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                                        <span>Recibe en local:</span>
                                        <strong className="text-slate-900 dark:text-white">{recibeEnLocal === 'titular' ? 'Titular' : (nombreEncargado || 'Encargado')}</strong>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* BOTONES DE NAVEGACIÓN INFERIOR (Anterior / Siguiente) */}
                        <div className="flex items-center justify-between pt-6 mt-6 border-t border-slate-100">
                            {pasoActual > 1 ? (
                                <button
                                    type="button"
                                    onClick={handleRetrocederPaso}
                                    className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all flex items-center gap-2 cursor-pointer active:scale-[0.98]"
                                >
                                    <ArrowLeft className="w-4 h-4" />
                                    <span>Paso anterior</span>
                                </button>
                            ) : (
                                <div />
                            )}

                            {pasoActual < 4 ? (
                                <button
                                    type="button"
                                    onClick={handleAvanzarPaso}
                                    className="px-6 py-3 rounded-xl text-xs sm:text-sm font-bold text-white bg-sky-600 hover:bg-sky-500 shadow-xs transition-all flex items-center gap-2 cursor-pointer active:scale-[0.98]"
                                >
                                    <span>Continuar al Paso {pasoActual + 1}</span>
                                    <ArrowRight className="w-4 h-4" />
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={handleConfirmarPedido}
                                    disabled={procesando}
                                    className="px-6 py-3 rounded-xl text-xs sm:text-sm font-black text-white bg-sky-600 hover:bg-sky-500 shadow-md shadow-sky-600/25 transition-all flex items-center gap-2 cursor-pointer active:scale-[0.98] disabled:opacity-70"
                                >
                                    {procesando ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                            <span>Registrando pedido...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span>Confirmar y Enviar Pedido</span>
                                            <CheckCircle2 className="w-4 h-4" />
                                        </>
                                    )}
                                </button>
                            )}
                        </div>

                    </div>
                </div>

                {/* COLUMNA DERECHA: Ticket de Pedido Sticky (4 cols) */}
                <div className="lg:col-span-4 sticky top-6 self-start space-y-4">
                    <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5 transition-colors duration-200">
                        
                        {/* Encabezado del Ticket */}
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5">
                            <div>
                                <h3 className="text-base font-black text-slate-900 dark:text-white tracking-tight">
                                    Resumen del Pedido
                                </h3>
                                <span className="text-xs text-slate-400 dark:text-slate-500 font-normal">
                                    Desglose en tiempo real
                                </span>
                            </div>
                            <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400">
                                Paso {pasoActual} de 4
                            </span>
                        </div>

                        {/* Desglose de Ítems */}
                        <div className="space-y-3 text-xs sm:text-sm">
                            <div className="flex justify-between items-center text-slate-600 dark:text-slate-300 font-normal">
                                <span>Recarga de Agua · {cantidadBidones} bidones</span>
                                <span className="font-bold text-slate-900 dark:text-white font-mono">
                                    S/ {subtotalAgua.toFixed(2)}
                                </span>
                            </div>

                            {tieneEnvasesCanje ? (
                                <div className="flex justify-between items-center text-slate-600 dark:text-slate-300 font-normal">
                                    <span className="flex items-center gap-1.5">
                                        <span>Canje de envases vacíos</span>
                                        <span className="text-[10px] text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded font-bold border border-emerald-200 dark:border-emerald-800">1x1</span>
                                    </span>
                                    <span className="font-bold text-emerald-700 dark:text-emerald-400 font-mono">
                                        Gratis
                                    </span>
                                </div>
                            ) : (
                                <div className="flex justify-between items-center text-slate-600 dark:text-slate-300 font-normal">
                                    <span>Envases nuevos · {envasesCobrados} unid.</span>
                                    <span className="font-bold text-sky-900 dark:text-sky-200 font-mono text-xs">
                                        + S/ {subtotalEnvases.toFixed(2)}
                                    </span>
                                </div>
                            )}

                            <div className="flex justify-between items-center text-slate-600 dark:text-slate-300 font-normal">
                                <span>Envío a local (Chimbote)</span>
                                <span className="font-bold text-emerald-600 dark:text-emerald-400 text-xs font-mono">
                                    Gratis
                                </span>
                            </div>

                            {/* Detalle contextual de logística */}
                            <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-white/5 border border-slate-100 dark:border-white/5 space-y-2 text-xs">
                                <div className="flex justify-between items-center">
                                    <span className="text-slate-500 dark:text-slate-400 font-normal">Entrega:</span>
                                    <span className="font-bold text-slate-900 dark:text-slate-100 capitalize">
                                        {diaEntrega === 'hoy' ? `Hoy (${textoFechaHoy})` : `Mañana (${textoFechaManana})`}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-slate-500 dark:text-slate-400 font-normal">Horario local:</span>
                                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                                        {horaDesde} – {horaHasta}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center pt-1 border-t border-slate-200/70 dark:border-slate-700/70">
                                    <span className="text-slate-500 dark:text-slate-400 font-normal">Pago:</span>
                                    <span className="font-bold text-slate-900 dark:text-slate-100">
                                        {metodoPago === 'efectivo' ? 'Efectivo contra entrega' : 'Yape / Transferencia'}
                                    </span>
                                </div>
                            </div>

                            {/* Total Final Destacado */}
                            <div className="pt-3 border-t border-slate-100 dark:border-white/5 flex justify-between items-baseline">
                                <div>
                                    <span className="text-sm font-bold text-slate-900 dark:text-white block">Total a Pagar:</span>
                                    <span className="text-[11px] text-slate-400 dark:text-slate-500 font-normal">
                                        Incluye IGV y flete
                                    </span>
                                </div>
                                <div className="text-right">
                                    <span className="text-3xl font-black text-sky-600 dark:text-sky-400 font-mono tabular-nums tracking-tight">
                                         S/ {totalPagar.toFixed(2)}
                                     </span>
                                 </div>
                             </div>
                         </div>

                         {/* Botón de Acción Principal Sincronizado */}
                         <div className="pt-1">
                             {pasoActual < 4 ? (
                                 <button
                                     type="button"
                                     onClick={handleAvanzarPaso}
                                     className="w-full py-3.5 px-4 rounded-xl font-bold text-white text-sm bg-sky-500 hover:bg-sky-600 active:scale-[0.98] shadow-xs ring-1 ring-sky-400/40 transition duration-150 flex items-center justify-center gap-2 cursor-pointer"
                                 >
                                     <span>Continuar al Paso {pasoActual + 1}</span>
                                     <ArrowRight className="w-4 h-4 stroke-[1.75]" />
                                 </button>
                             ) : (
                                 <button
                                     type="button"
                                     onClick={handleConfirmarPedido}
                                     disabled={procesando}
                                     className="w-full py-3.5 px-4 rounded-xl font-black text-white text-sm bg-sky-500 hover:bg-sky-600 active:scale-[0.98] shadow-xs ring-1 ring-sky-400/40 transition duration-150 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
                                 >
                                     {procesando ? (
                                         <>
                                             <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                             <span>Enviando pedido...</span>
                                         </>
                                     ) : (
                                         <>
                                             <span>Confirmar Pedido</span>
                                             <CheckCircle2 className="w-4 h-4 stroke-[1.75]" />
                                         </>
                                     )}
                                 </button>
                             )}
                         </div>

                         {/* Garantía y Confianza */}
                         <div className="text-center pt-1 border-t border-slate-100 dark:border-white/5">
                             <span className="text-[11px] text-slate-400 dark:text-slate-500 font-normal block leading-tight">
                                 Sin contratos forzosos · Coordinación directa por WhatsApp con despacho en planta.
                             </span>
                         </div>
                     </div>
                 </div>

             </div>

             {/* MODAL DE ÉXITO AL REGISTRAR PEDIDO (createPortal a document.body) */}
             {typeof document !== 'undefined' && pedidoConfirmado && createPortal(
                 <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
                     <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-200 text-center space-y-4 my-auto">
                         <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-inner">
                             <CheckCircle2 className="w-10 h-10 stroke-[1.75]" />
                         </div>

                         <div>
                             <span className="inline-block text-xs uppercase font-extrabold tracking-wider text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full border border-slate-200 dark:border-slate-700 mb-2 font-mono">
                                 Pedido Registrado: {pedidoConfirmado.codigo}
                             </span>

                             <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                                 Pedido registrado con éxito
                             </h3>

                            <p className="mt-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-normal leading-relaxed">
                                {metodoPago === 'efectivo'
                                    ? `Programado para ${pedidoConfirmado.turno}. Ten listos tus bidones vacíos para el canje y el monto exacto de S/ ${pedidoConfirmado.total.toFixed(2)}.`
                                    : `Programado para ${pedidoConfirmado.turno}. Para autorizar la salida del camión, envía la captura de tu pago de S/ ${pedidoConfirmado.total.toFixed(2)} por WhatsApp. El personal de planta registrará tu código de operación y autorizará el despacho.`}
                            </p>
                        </div>

                        {/* Acciones del Modal */}
                        <div className="pt-2 space-y-2.5">
                            <a
                                href={`https://wa.me/51942909367?text=${encodeURIComponent(
                                    metodoPago === 'yape'
                                        ? `Hola StarLife, acabo de registrar el pedido ${pedidoConfirmado.codigo} · ${pedidoConfirmado.cantidad} bidones de 20L por S/. ${pedidoConfirmado.total.toFixed(2)}. Titular: ${pedidoConfirmado.negocio}. ${pedidoConfirmado.codigoOperacion ? `N° de Operación: #${pedidoConfirmado.codigoOperacion}. ` : ''}Adjunto mi captura de pago para validación y despacho.`
                                        : `Hola StarLife, acabo de registrar el pedido ${pedidoConfirmado.codigo} · ${pedidoConfirmado.cantidad} bidones para ${pedidoConfirmado.turno}. Recibe en local: ${pedidoConfirmado.recibe}. Total en efectivo: S/. ${pedidoConfirmado.total.toFixed(2)}. Coordinemos la llegada.`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full py-3.5 px-5 rounded-2xl font-black text-sm text-white bg-emerald-500 hover:bg-emerald-600 shadow-md shadow-emerald-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
                            >
                                <Phone className="w-4 h-4" />
                                <span>
                                    {metodoPago === 'yape'
                                        ? 'Enviar Comprobante por WhatsApp'
                                        : 'Avisar a la Planta por WhatsApp'}
                                </span>
                            </a>

                            <button
                                type="button"
                                onClick={() => navigate('/cliente/historial')}
                                className="w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer active:scale-[0.98]"
                            >
                                Ver mis pedidos en el historial
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}
