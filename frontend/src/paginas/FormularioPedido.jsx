import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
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
    HelpCircle
} from 'lucide-react';
import { guardarNuevoPedido } from '../utilidades/mockPedidos';

export default function FormularioPedido() {
    const navigate = useNavigate();

    // Estado del usuario / negocio
    const [usuario, setUsuario] = useState({
        razonSocial: 'Mi Negocio',
        direccion: 'Av. Bolognesi 456',
        distrito: 'Chimbote',
        referencia: 'Frente al parque central'
    });

    // Dirección y referencia
    const [direccionEntrega, setDireccionEntrega] = useState('Av. Bolognesi 456, Chimbote');
    const [referenciaEntrega, setReferenciaEntrega] = useState('Frente al parque central');
    const [guardarDireccion, setGuardarDireccion] = useState(true);
    const [editandoDireccion, setEditandoDireccion] = useState(false);

    // Cantidades y envases
    const [cantidadBidones, setCantidadBidones] = useState(5); // Mínimo 5
    const [advertenciaMinimo, setAdvertenciaMinimo] = useState(false);
    const [tieneEnvasesCanje, setTieneEnvasesCanje] = useState(true); // true: tiene vacíos, false: compra nuevos
    const [envasesNuevosComprar, setEnvasesNuevosComprar] = useState(0);

    // Día de entrega
    const [diaEntrega, setDiaEntrega] = useState('hoy'); // 'hoy' | 'manana'

    // Horario en que el negocio del cliente está disponible (definido por el cliente)
    const [horaDesde, setHoraDesde] = useState('08:00 AM');
    const [horaHasta, setHoraHasta] = useState('07:00 PM');
    const [presetHorario, setPresetHorario] = useState('completo'); // 'completo' | 'manana' | 'tarde' | 'personalizado'

    // Sugerencia opcional de turno (aclarando expresamente que la ruta la define la planta)
    const [sugerenciaTurno, setSugerenciaTurno] = useState('sin_preferencia'); // 'sin_preferencia' | 'manana' | 'tarde'

    // Quién recibe en el negocio
    const [recibeEnLocal, setRecibeEnLocal] = useState('titular'); // 'titular' | 'encargado'
    const [nombreEncargado, setNombreEncargado] = useState('');
    const [telefonoEncargado, setTelefonoEncargado] = useState('');

    // Modalidad de pago
    const [metodoPago, setMetodoPago] = useState('efectivo'); // 'efectivo' | 'yape'
    const [pagaConVuelto, setPagaConVuelto] = useState('exacto'); // 'exacto' | '50' | '100' | 'otro'
    const [codigoOperacionYape, setCodigoOperacionYape] = useState('');
    const [copiadoNumero, setCopiadoNumero] = useState(false);

    const copiarNumeroYape = () => {
        navigator.clipboard.writeText('942909367');
        setCopiadoNumero(true);
        setTimeout(() => setCopiadoNumero(false), 2000);
    };

    // Estado de envío y modal
    const [pedidoConfirmado, setPedidoConfirmado] = useState(null);
    const [procesando, setProcesando] = useState(false);

    // Precios fijos y transparentes
    const PRECIO_RECARGA = 8.00;
    const PRECIO_ENVASE_NUEVO = 25.00;

    // Presets rápidos para la cantidad de bidones
    const PRESETS_BIDONES = [5, 10, 15, 20, 30];

    // Listas de horas para selector sencillo
    const OPCIONES_HORA_DESDE = [
        '06:00 AM',
        '06:30 AM',
        '07:00 AM',
        '07:30 AM',
        '08:00 AM',
        '08:30 AM',
        '09:00 AM',
        '09:30 AM',
        '10:00 AM',
        '11:00 AM',
        '12:00 PM',
        '01:00 PM',
        '02:00 PM'
    ];

    const OPCIONES_HORA_HASTA = [
        '01:00 PM',
        '02:00 PM',
        '03:00 PM',
        '04:00 PM',
        '05:00 PM',
        '06:00 PM',
        '07:00 PM',
        '08:00 PM',
        '09:00 PM',
        '10:00 PM',
        '11:00 PM'
    ];

    // Cálculos de fechas dinámicas
    const ahora = new Date();
    const manana = new Date();
    manana.setDate(ahora.getDate() + 1);

    const opcionesFecha = { weekday: 'short', day: 'numeric', month: 'short' };
    const textoFechaHoy = ahora.toLocaleDateString('es-PE', opcionesFecha);
    const textoFechaManana = manana.toLocaleDateString('es-PE', opcionesFecha);

    useEffect(() => {
        // Cargar dirección guardada previamente si existe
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

        // Cargar perfil del usuario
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

    // Actualizar cantidad de envases a comprar si el usuario cambia el total de bidones y no tiene vacíos
    useEffect(() => {
        if (!tieneEnvasesCanje && envasesNuevosComprar === 0) {
            setEnvasesNuevosComprar(cantidadBidones);
        } else if (!tieneEnvasesCanje && envasesNuevosComprar > cantidadBidones) {
            setEnvasesNuevosComprar(cantidadBidones);
        }
    }, [cantidadBidones, tieneEnvasesCanje]);

    // Totales
    const subtotalAgua = cantidadBidones * PRECIO_RECARGA;
    const envasesCobrados = tieneEnvasesCanje ? 0 : envasesNuevosComprar;
    const subtotalEnvases = envasesCobrados * PRECIO_ENVASE_NUEVO;
    const costoEnvio = 0.00; // GRATIS
    const totalPagar = subtotalAgua + subtotalEnvases;

    // Manejo del contador de bidones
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

    // Aplicar preset de horario de apertura de forma instantánea
    const handleSeleccionarPresetHorario = (tipo, desde, hasta) => {
        setPresetHorario(tipo);
        setHoraDesde(desde);
        setHoraHasta(hasta);
    };

    const handleConfirmarPedido = (e) => {
        e.preventDefault();

        if (cantidadBidones < 5) {
            setAdvertenciaMinimo(true);
            return;
        }

        if (!direccionEntrega.trim()) {
            alert('Por favor, ingresa la dirección de entrega.');
            setEditandoDireccion(true);
            return;
        }

        if (recibeEnLocal === 'encargado' && !nombreEncargado.trim()) {
            alert('Por favor, escribe el nombre de la persona que recibirá los bidones en el local.');
            return;
        }

        setProcesando(true);

        // Guardar dirección si el cliente lo desea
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

        // Guardar en almacenamiento simulado
        guardarNuevoPedido(nuevoPedidoData);

        setTimeout(() => {
            setProcesando(false);
            setPedidoConfirmado(nuevoPedidoData);
        }, 500);
    };

    return (
        <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8 pb-12">
            {/* Cabecera amigable con alto contraste */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <Link
                        to="/cliente"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 mb-2 transition-colors cursor-pointer"
                    >
                        <ArrowLeft className="w-4 h-4 stroke-[2]" />
                        <span>Volver al inicio</span>
                    </Link>
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                        Hacer Pedido de Agua
                    </h1>
                    <p className="text-sm text-slate-500 font-normal mt-1">
                        Pide tus bidones en pocos pasos y te los llevamos directamente a tu negocio o domicilio.
                    </p>
                </div>

                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold self-start sm:self-auto shadow-2xs">
                    <Truck className="w-4 h-4 text-emerald-600" />
                    <span>Envío gratis a tu local</span>
                </div>
            </div>

            <form onSubmit={handleConfirmarPedido} className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 items-start">
                {/* Columna Principal de Pasos (2 columnas) */}
                <div className="lg:col-span-2 space-y-6">

                    {/* PASO 1: Cantidad de Bidones */}
                    <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-sm space-y-5">
                        <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center font-bold text-base shadow-2xs">
                                    1
                                </div>
                                <div>
                                    <h2 className="text-base font-bold text-slate-900">
                                        ¿Cuántos bidones de agua necesitas?
                                    </h2>
                                    <p className="text-xs sm:text-sm text-slate-500 font-normal">
                                        Bidón de 20 Litros · <strong className="text-sky-700 font-semibold">S/ 8.00</strong> por recarga
                                    </p>
                                </div>
                            </div>

                            <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                                Mínimo 5 bidones
                            </span>
                        </div>

                        {/* Botones rápidos de cantidad (Presets) */}
                        <div>
                            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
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
                                            }}
                                            className={`py-2.5 px-2 rounded-2xl font-bold text-xs sm:text-sm transition-all duration-200 cursor-pointer flex flex-col items-center justify-center ${
                                                activo
                                                    ? 'bg-sky-600 text-white shadow-md shadow-sky-600/30 ring-2 ring-sky-600 ring-offset-2'
                                                    : 'bg-slate-50 hover:bg-sky-50 text-slate-800 border border-slate-200 hover:border-sky-300'
                                            }`}
                                        >
                                            <span className="text-base sm:text-lg font-bold">{preset}</span>
                                            <span className={`text-[11px] font-normal ${activo ? 'text-sky-100' : 'text-slate-500'}`}>
                                                bidones
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Selector de cantidad detallado y teclado directo */}
                        <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                            <div>
                                <span className="text-sm font-bold text-slate-900 block">
                                    O elige la cantidad exacta:
                                </span>
                                <span className="text-xs text-slate-500 font-normal">
                                    Escribe el número directamente o usa los botones de suma y resta
                                </span>
                            </div>

                            <div className="flex items-center gap-3 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-2xs">
                                <button
                                    type="button"
                                    onClick={decrementar}
                                    disabled={cantidadBidones <= 5}
                                    title={cantidadBidones <= 5 ? "El pedido mínimo es de 5 bidones" : "Disminuir"}
                                    className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${
                                        cantidadBidones <= 5
                                            ? 'text-slate-300 cursor-not-allowed bg-slate-50'
                                            : 'bg-sky-50 hover:bg-sky-100 text-sky-700 active:scale-90 cursor-pointer'
                                    }`}
                                >
                                    <Minus className="w-5 h-5 stroke-[2]" />
                                </button>

                                <div className="flex items-baseline justify-center px-2 min-w-[85px]">
                                    <input
                                        type="number"
                                        min={5}
                                        value={cantidadBidones}
                                        onChange={(e) => setCantidadDirecta(e.target.value)}
                                        className="w-14 text-center font-bold text-2xl text-slate-900 bg-transparent focus:outline-none focus:ring-0"
                                    />
                                    <span className="text-xs text-slate-500 font-medium">bidones</span>
                                </div>

                                <button
                                    type="button"
                                    onClick={incrementar}
                                    title="Aumentar"
                                    className="w-11 h-11 rounded-xl bg-sky-600 hover:bg-sky-500 text-white flex items-center justify-center transition-all active:scale-90 cursor-pointer shadow-sm shadow-sky-600/20"
                                >
                                    <Plus className="w-5 h-5 stroke-[2]" />
                                </button>
                            </div>
                        </div>

                        {/* Aviso si se intenta pedir menos de 5 */}
                        {advertenciaMinimo && (
                            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm font-medium flex items-center gap-2.5 animate-in fade-in">
                                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                                <span>
                                    Para llevarte el agua sin costo de envío, el pedido mínimo es de <strong className="font-semibold text-amber-950">5 bidones</strong>.
                                </span>
                            </div>
                        )}
                    </div>

                    {/* PASO 2: Envases (¿Tienes vacíos o vas a comprar?) */}
                    <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-sm space-y-4">
                        <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                            <div className="w-10 h-10 rounded-2xl bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center font-bold text-base shadow-2xs">
                                2
                            </div>
                            <div>
                                <h2 className="text-base font-bold text-slate-900">
                                    ¿Tienes envases vacíos para entregar?
                                </h2>
                                <p className="text-xs sm:text-sm text-slate-500 font-normal">
                                    Indica si vas a canjear tus bidones vacíos o si necesitas envases nuevos.
                                </p>
                            </div>
                        </div>

                        {/* Opciones visuales tipo tarjetas */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            {/* Opción 1: Tengo vacíos (Canje) */}
                            <div
                                onClick={() => {
                                    setTieneEnvasesCanje(true);
                                    setEnvasesNuevosComprar(0);
                                }}
                                className={`p-4 sm:p-5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                                    tieneEnvasesCanje
                                        ? 'border-sky-600 bg-sky-50/70 ring-2 ring-sky-500/10 shadow-xs'
                                        : 'border-slate-200 hover:border-slate-300 bg-white'
                                }`}
                            >
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                                            tieneEnvasesCanje ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600'
                                        }`}>
                                            <RefreshCw className="w-4 h-4 stroke-[2]" />
                                        </div>
                                        <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                                            Sin costo extra
                                        </span>
                                    </div>

                                    <div>
                                        <h3 className="text-sm font-bold text-slate-900">
                                            Sí, tengo vacíos para cambiar
                                        </h3>
                                        <p className="text-xs text-slate-500 font-normal mt-1 leading-relaxed">
                                            Entregas tus bidones vacíos al recibir el pedido. Solo pagas por el agua, a S/ 8 por unidad.
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                                    <span className="text-slate-500 font-normal">Costo de envases:</span>
                                    <span className="font-bold text-emerald-700 text-sm">S/ 0.00</span>
                                </div>
                            </div>

                            {/* Opción 2: Necesito envases nuevos */}
                            <div
                                onClick={() => {
                                    setTieneEnvasesCanje(false);
                                    if (envasesNuevosComprar === 0) {
                                        setEnvasesNuevosComprar(cantidadBidones);
                                    }
                                }}
                                className={`p-4 sm:p-5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                                    !tieneEnvasesCanje
                                        ? 'border-sky-600 bg-sky-50/70 ring-2 ring-sky-500/10 shadow-xs'
                                        : 'border-slate-200 hover:border-slate-300 bg-white'
                                }`}
                            >
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                                            !tieneEnvasesCanje ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600'
                                        }`}>
                                            <PackagePlus className="w-4 h-4 stroke-[2]" />
                                        </div>
                                        <span className="text-xs font-semibold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full border border-sky-200">
                                            + S/ 25.00
                                        </span>
                                    </div>

                                    <div>
                                        <h3 className="text-sm font-bold text-slate-900">
                                            No tengo vacíos · Comprar envases
                                        </h3>
                                        <p className="text-xs text-slate-500 font-normal mt-1 leading-relaxed">
                                            Si eres nuevo o te faltan envases, te llevamos bidones nuevos listos para usar.
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                                    <span className="text-slate-500 font-normal">Envase nuevo:</span>
                                    <span className="font-bold text-slate-900 text-sm">S/ 25.00</span>
                                </div>
                            </div>
                        </div>

                        {/* Despliegue de cuántos envases nuevos comprar si eligió la opción 2 */}
                        {!tieneEnvasesCanje && (
                            <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-200 animate-in fade-in space-y-3">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div>
                                        <span className="text-xs sm:text-sm font-bold text-slate-900 block">
                                            ¿Cuántos envases nuevos necesitas comprar?
                                        </span>
                                        <span className="text-xs text-slate-500 font-normal">
                                            Puedes comprar todos o solo los que te hagan falta.
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setEnvasesNuevosComprar(Math.max(1, envasesNuevosComprar - 1))}
                                            disabled={envasesNuevosComprar <= 1}
                                            className="w-9 h-9 rounded-xl bg-white border border-amber-200 text-slate-700 flex items-center justify-center font-bold disabled:opacity-40 cursor-pointer shadow-2xs"
                                        >
                                            <Minus className="w-4 h-4 stroke-[2]" />
                                        </button>
                                        <span className="w-12 text-center font-bold text-lg text-slate-900 bg-white py-1 rounded-xl border border-amber-200">
                                            {envasesNuevosComprar}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setEnvasesNuevosComprar(Math.min(cantidadBidones, envasesNuevosComprar + 1))}
                                            disabled={envasesNuevosComprar >= cantidadBidones}
                                            className="w-9 h-9 rounded-xl bg-white border border-amber-200 text-slate-700 flex items-center justify-center font-bold disabled:opacity-40 cursor-pointer shadow-2xs"
                                        >
                                            <Plus className="w-4 h-4 stroke-[2]" />
                                        </button>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between pt-2 border-t border-amber-200 text-xs font-semibold text-amber-950">
                                    <span>{envasesNuevosComprar} envases nuevos × S/ 25.00:</span>
                                    <span className="font-bold text-sm">
                                        + S/ {(envasesNuevosComprar * PRECIO_ENVASE_NUEVO).toFixed(2)}
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* PASO 3: Dónde y cuándo te lo llevamos */}
                    <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-sm space-y-6">
                        <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                            <div className="w-10 h-10 rounded-2xl bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center font-bold text-base shadow-2xs">
                                3
                            </div>
                            <div>
                                <h2 className="text-base font-bold text-slate-900">
                                    ¿Dónde y cuándo te lo llevamos?
                                </h2>
                                <p className="text-xs sm:text-sm text-slate-500 font-normal">
                                    Verifica la dirección, indica el día y el horario en que estará abierto tu local.
                                </p>
                            </div>
                        </div>

                        {/* 3.1: Tarjeta de Dirección de Entrega */}
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Dirección de Entrega
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setEditandoDireccion(!editandoDireccion)}
                                    className="text-xs font-bold text-sky-700 hover:text-sky-900 inline-flex items-center gap-1 cursor-pointer"
                                >
                                    <Edit3 className="w-3.5 h-3.5 stroke-[2]" />
                                    <span>{editandoDireccion ? 'Cerrar edición' : 'Cambiar dirección'}</span>
                                </button>
                            </div>

                            {!editandoDireccion ? (
                                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3.5">
                                    <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0 mt-0.5">
                                        <MapPin className="w-5 h-5 stroke-[2]" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <span className="font-bold text-slate-900 text-sm block truncate">
                                            {direccionEntrega || 'Sin dirección ingresada'}
                                        </span>
                                        <span className="text-xs text-slate-500 block mt-0.5">
                                            {referenciaEntrega ? `Ref: ${referenciaEntrega}` : 'Sin referencia adicional'}
                                        </span>
                                    </div>
                                    <span className="hidden sm:inline-flex text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200 shrink-0">
                                        Guardada
                                    </span>
                                </div>
                            ) : (
                                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3.5 animate-in fade-in">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                                            Dirección o Calle y Número *
                                        </label>
                                        <div className="relative">
                                            <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none stroke-[2]" />
                                            <input
                                                type="text"
                                                value={direccionEntrega}
                                                onChange={(e) => setDireccionEntrega(e.target.value)}
                                                placeholder="Ej. Av. José Pardo 1234, Chimbote"
                                                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 font-medium text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                                            Referencia para la entrega · Opcional
                                        </label>
                                        <input
                                            type="text"
                                            value={referenciaEntrega}
                                            onChange={(e) => setReferenciaEntrega(e.target.value)}
                                            placeholder="Ej. Portón azul al frente del parque o al costado de la botica"
                                            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 font-medium text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                                        />
                                    </div>

                                    <div className="flex items-center justify-between pt-2">
                                        <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
                                            <input
                                                type="checkbox"
                                                checked={guardarDireccion}
                                                onChange={(e) => setGuardarDireccion(e.target.checked)}
                                                className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500 border-slate-300"
                                            />
                                            <span>Guardar para mis futuros pedidos</span>
                                        </label>

                                        <button
                                            type="button"
                                            onClick={() => setEditandoDireccion(false)}
                                            className="px-3.5 py-1.5 rounded-xl bg-sky-600 text-white font-bold text-xs hover:bg-sky-500 cursor-pointer transition shadow-2xs"
                                        >
                                            Listo
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* 3.2: Día de Entrega (Hoy vs Mañana) */}
                        <div className="space-y-2.5">
                            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                ¿Para qué día lo necesitas?
                            </span>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={() => setDiaEntrega('hoy')}
                                    className={`p-4 rounded-2xl border-2 text-left transition-all flex items-center justify-between cursor-pointer ${
                                        diaEntrega === 'hoy'
                                            ? 'border-sky-600 bg-sky-50/70 ring-2 ring-sky-500/10 shadow-xs'
                                            : 'border-slate-200 hover:border-slate-300 bg-white'
                                    }`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                                            diaEntrega === 'hoy' ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600'
                                        }`}>
                                            <Zap className="w-4 h-4" />
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="font-bold text-sm text-slate-900">Hoy</span>
                                                <span className="text-xs font-semibold text-sky-800 bg-sky-50 px-2 py-0.2 rounded-md capitalize border border-sky-200">
                                                    {textoFechaHoy}
                                                </span>
                                            </div>
                                            <span className="text-xs text-slate-500 font-normal mt-0.5 block">
                                                Reparto en la ruta del día
                                            </span>
                                        </div>
                                    </div>
                                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                        diaEntrega === 'hoy' ? 'border-sky-600 bg-sky-600' : 'border-slate-300'
                                    }`}>
                                        {diaEntrega === 'hoy' && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                                    </div>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setDiaEntrega('manana')}
                                    className={`p-4 rounded-2xl border-2 text-left transition-all flex items-center justify-between cursor-pointer ${
                                        diaEntrega === 'manana'
                                            ? 'border-sky-600 bg-sky-50/70 ring-2 ring-sky-500/10 shadow-xs'
                                            : 'border-slate-200 hover:border-slate-300 bg-white'
                                    }`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                                            diaEntrega === 'manana' ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600'
                                        }`}>
                                            <Calendar className="w-4 h-4" />
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="font-bold text-sm text-slate-900">Mañana</span>
                                                <span className="text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.2 rounded-md capitalize border border-slate-200">
                                                    {textoFechaManana}
                                                </span>
                                            </div>
                                            <span className="text-xs text-slate-500 font-normal mt-0.5 block">
                                                Programar con anticipación
                                            </span>
                                        </div>
                                    </div>
                                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                        diaEntrega === 'manana' ? 'border-sky-600 bg-sky-600' : 'border-slate-300'
                                    }`}>
                                        {diaEntrega === 'manana' && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                                    </div>
                                </button>
                            </div>
                        </div>

                        {/* 3.3: Horario Disponible de tu Negocio (Configurado por el cliente) */}
                        <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                            <div>
                                <div className="flex items-center justify-between mb-1">
                                    <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider block">
                                        ¿En qué horario estará abierto tu local?
                                    </span>
                                    <span className="text-xs text-emerald-800 font-semibold bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200">
                                        Ventana de atención
                                    </span>
                                </div>
                                <p className="text-xs sm:text-sm text-slate-500 font-normal leading-relaxed">
                                    El repartidor pasará dentro de estas horas para que nunca te encuentre cerrado.
                                </p>
                            </div>

                            {/* Accesos rápidos de horario */}
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={() => handleSeleccionarPresetHorario('completo', '08:00 AM', '07:00 PM')}
                                    className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-colors cursor-pointer ${
                                        presetHorario === 'completo'
                                            ? 'bg-sky-600 text-white shadow-2xs'
                                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                                    }`}
                                >
                                    Todo el día · 8am a 7pm
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleSeleccionarPresetHorario('manana', '08:00 AM', '01:00 PM')}
                                    className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-colors cursor-pointer ${
                                        presetHorario === 'manana'
                                            ? 'bg-sky-600 text-white shadow-2xs'
                                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                                    }`}
                                >
                                    Solo mañanas · 8am a 1pm
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleSeleccionarPresetHorario('tarde', '02:00 PM', '07:00 PM')}
                                    className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-colors cursor-pointer ${
                                        presetHorario === 'tarde'
                                            ? 'bg-sky-600 text-white shadow-2xs'
                                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                                    }`}
                                >
                                    Solo tardes · 2pm a 7pm
                                </button>
                            </div>

                            {/* Selectores directos Desde y Hasta para personalizar libremente */}
                            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
                                <span className="text-xs font-semibold text-slate-600 shrink-0">
                                    O ajusta tu horario exacto:
                                </span>

                                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                                    <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                                        <span className="text-xs text-slate-500 font-medium">Desde:</span>
                                        <select
                                            value={horaDesde}
                                            onChange={(e) => {
                                                setHoraDesde(e.target.value);
                                                setPresetHorario('personalizado');
                                            }}
                                            className="bg-transparent font-bold text-xs text-slate-900 focus:outline-none cursor-pointer"
                                        >
                                            {OPCIONES_HORA_DESDE.map((h) => (
                                                <option key={h} value={h}>{h}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <span className="text-xs text-slate-400 font-bold">—</span>

                                    <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                                        <span className="text-xs text-slate-500 font-medium">Hasta:</span>
                                        <select
                                            value={horaHasta}
                                            onChange={(e) => {
                                                setHoraHasta(e.target.value);
                                                setPresetHorario('personalizado');
                                            }}
                                            className="bg-transparent font-bold text-xs text-slate-900 focus:outline-none cursor-pointer"
                                        >
                                            {OPCIONES_HORA_HASTA.map((h) => (
                                                <option key={h} value={h}>{h}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 3.4: Sugerencia de Turno (Aclarando que la ruta la define la planta) */}
                        <div className="space-y-3">
                            <div>
                                <div className="flex items-center justify-between mb-1">
                                    <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                        Sugerencia de turno · Opcional
                                    </span>
                                    <span className="text-xs text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200 font-semibold">
                                        No es cita fija
                                    </span>
                                </div>
                                <p className="text-xs sm:text-sm text-slate-500 font-normal leading-relaxed">
                                    El recorrido exacto lo organiza la planta según la ruta de los camiones. Si tienes alguna preferencia, puedes sugerirla:
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                {/* Sin preferencia / cuando pase */}
                                <button
                                    type="button"
                                    onClick={() => setSugerenciaTurno('sin_preferencia')}
                                    className={`p-3.5 rounded-2xl border-2 text-left transition-all flex flex-col justify-between cursor-pointer ${
                                        sugerenciaTurno === 'sin_preferencia'
                                            ? 'border-sky-600 bg-sky-50/70 text-slate-900 shadow-2xs'
                                            : 'border-slate-200 hover:border-slate-300 bg-white text-slate-800'
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-2">
                                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                                            sugerenciaTurno === 'sin_preferencia' ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600'
                                        }`}>
                                            <Zap className="w-4 h-4" />
                                        </div>
                                        <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                            Recomendado
                                        </span>
                                    </div>
                                    <div>
                                        <span className="font-bold text-xs sm:text-sm text-slate-900 block">Sin preferencia</span>
                                        <span className="text-xs text-slate-500 font-normal block mt-0.5">Cuando el camión pase por tu zona</span>
                                    </div>
                                </button>

                                {/* Sugerencia Mañana */}
                                <button
                                    type="button"
                                    onClick={() => setSugerenciaTurno('manana')}
                                    className={`p-3.5 rounded-2xl border-2 text-left transition-all flex flex-col justify-between cursor-pointer ${
                                        sugerenciaTurno === 'manana'
                                            ? 'border-sky-600 bg-sky-50/70 text-slate-900 shadow-2xs'
                                            : 'border-slate-200 hover:border-slate-300 bg-white text-slate-800'
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-2">
                                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                                            sugerenciaTurno === 'manana' ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600'
                                        }`}>
                                            <Sun className="w-4 h-4" />
                                        </div>
                                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                            sugerenciaTurno === 'manana' ? 'border-sky-600 bg-sky-600' : 'border-slate-300'
                                        }`}>
                                            {sugerenciaTurno === 'manana' && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                                        </div>
                                    </div>
                                    <div>
                                        <span className="font-bold text-xs sm:text-sm text-slate-900 block">Preferencia Mañana</span>
                                        <span className="text-xs text-slate-500 font-normal block mt-0.5">Sugerencia de 8am a 1pm</span>
                                    </div>
                                </button>

                                {/* Sugerencia Tarde */}
                                <button
                                    type="button"
                                    onClick={() => setSugerenciaTurno('tarde')}
                                    className={`p-3.5 rounded-2xl border-2 text-left transition-all flex flex-col justify-between cursor-pointer ${
                                        sugerenciaTurno === 'tarde'
                                            ? 'border-sky-600 bg-sky-50/70 text-slate-900 shadow-2xs'
                                            : 'border-slate-200 hover:border-slate-300 bg-white text-slate-800'
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-2">
                                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                                            sugerenciaTurno === 'tarde' ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600'
                                        }`}>
                                            <Clock className="w-4 h-4" />
                                        </div>
                                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                            sugerenciaTurno === 'tarde' ? 'border-sky-600 bg-sky-600' : 'border-slate-300'
                                        }`}>
                                            {sugerenciaTurno === 'tarde' && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                                        </div>
                                    </div>
                                    <div>
                                        <span className="font-bold text-xs sm:text-sm text-slate-900 block">Preferencia Tarde</span>
                                        <span className="text-xs text-slate-500 font-normal block mt-0.5">Sugerencia de 2pm a 6pm</span>
                                    </div>
                                </button>
                            </div>
                        </div>

                        {/* 3.5: ¿Quién recibirá el pedido en el local? (Mini-empresas / negocios) */}
                        <div className="space-y-3 pt-2 border-t border-slate-100">
                            <div>
                                <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    ¿Quién recibirá los bidones en el negocio?
                                </span>
                                <span className="text-xs text-slate-500 font-normal">
                                    Indica quién atenderá al repartidor y entregará los envases vacíos
                                </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={() => setRecibeEnLocal('titular')}
                                    className={`p-3.5 rounded-2xl border-2 text-left transition-all flex items-center justify-between cursor-pointer ${
                                        recibeEnLocal === 'titular'
                                            ? 'border-sky-600 bg-sky-50/70 text-slate-900 shadow-2xs'
                                            : 'border-slate-200 hover:border-slate-300 bg-white text-slate-800'
                                    }`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                                            recibeEnLocal === 'titular' ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600'
                                        }`}>
                                            <User className="w-4 h-4" />
                                        </div>
                                        <div>
                                            <span className="font-bold text-xs sm:text-sm text-slate-900 block">Yo mismo</span>
                                            <span className="text-xs text-slate-500 font-normal">Titular de la cuenta</span>
                                        </div>
                                    </div>
                                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                        recibeEnLocal === 'titular' ? 'border-sky-600 bg-sky-600' : 'border-slate-300'
                                    }`}>
                                        {recibeEnLocal === 'titular' && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                                    </div>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setRecibeEnLocal('encargado')}
                                    className={`p-3.5 rounded-2xl border-2 text-left transition-all flex items-center justify-between cursor-pointer ${
                                        recibeEnLocal === 'encargado'
                                            ? 'border-sky-600 bg-sky-50/70 text-slate-900 shadow-2xs'
                                            : 'border-slate-200 hover:border-slate-300 bg-white text-slate-800'
                                    }`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                                            recibeEnLocal === 'encargado' ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600'
                                        }`}>
                                            <Store className="w-4 h-4" />
                                        </div>
                                        <div>
                                            <span className="font-bold text-xs sm:text-sm text-slate-900 block">Un encargado o personal</span>
                                            <span className="text-xs text-slate-500 font-normal">Cajero, recepción o tienda</span>
                                        </div>
                                    </div>
                                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                        recibeEnLocal === 'encargado' ? 'border-sky-600 bg-sky-600' : 'border-slate-300'
                                    }`}>
                                        {recibeEnLocal === 'encargado' && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                                    </div>
                                </button>
                            </div>

                            {/* Campos para datos del encargado */}
                            {recibeEnLocal === 'encargado' && (
                                <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 space-y-3 animate-in fade-in">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                                Nombre o cargo de la persona *
                                            </label>
                                            <input
                                                type="text"
                                                value={nombreEncargado}
                                                onChange={(e) => setNombreEncargado(e.target.value)}
                                                placeholder="Ej. Carlos - Encargado de tienda"
                                                className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 font-medium text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                                                required={recibeEnLocal === 'encargado'}
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                                Teléfono de contacto en local · Opcional
                                            </label>
                                            <input
                                                type="tel"
                                                value={telefonoEncargado}
                                                onChange={(e) => setTelefonoEncargado(e.target.value)}
                                                placeholder="Ej. 943 000 000"
                                                className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 font-medium text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* 3.6: Aviso Transparente sobre la Organización de Rutas */}
                        <div className="p-3.5 rounded-2xl bg-sky-50/60 border border-sky-200 text-slate-700 text-xs flex items-start gap-2.5">
                            <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                            <div className="leading-relaxed font-normal">
                                <strong className="font-semibold text-slate-900">Gestión de ruta por planta:</strong> Los camiones se desplazan por zonas para atender a todos los comercios sin retrasos. La planta programa el horario dentro del rango en que tu local esté abierto. Te confirmaremos por WhatsApp la hora aproximada antes de salir.
                            </div>
                        </div>
                    </div>

                    {/* PASO 4: Método de Pago */}
                    <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-sm space-y-4">
                        <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                            <div className="w-10 h-10 rounded-2xl bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center font-bold text-base shadow-2xs">
                                4
                            </div>
                            <div>
                                <h2 className="text-base font-bold text-slate-900">
                                    ¿Cómo deseas pagar?
                                </h2>
                                <p className="text-xs sm:text-sm text-slate-500 font-normal">
                                    Pagas con total comodidad al momento de recibir tus bidones.
                                </p>
                            </div>
                        </div>

                        {/* Tarjetas de método de pago */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            {/* Efectivo */}
                            <div
                                onClick={() => setMetodoPago('efectivo')}
                                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                                    metodoPago === 'efectivo'
                                        ? 'border-sky-600 bg-sky-50/50 ring-2 ring-sky-500/10 shadow-xs'
                                        : 'border-slate-200 hover:border-slate-300 bg-white'
                                }`}
                            >
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                                            metodoPago === 'efectivo' ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600'
                                        }`}>
                                            <Banknote className="w-4 h-4" />
                                        </div>
                                        <span className="text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
                                            Contra entrega
                                        </span>
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-bold text-slate-900">
                                            Efectivo al recibir
                                        </h3>
                                        <p className="text-xs text-slate-500 font-normal mt-1 leading-relaxed">
                                            Le pagas directamente al repartidor cuando te deje los bidones en tu local.
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between">
                                    <span className="text-xs font-medium text-slate-500">Sin comisiones</span>
                                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                        metodoPago === 'efectivo' ? 'border-sky-600 bg-sky-600' : 'border-slate-300'
                                    }`}>
                                        {metodoPago === 'efectivo' && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                                    </div>
                                </div>
                            </div>

                            {/* Yape / Transferencia */}
                            <div
                                onClick={() => setMetodoPago('yape')}
                                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                                    metodoPago === 'yape'
                                        ? 'border-sky-600 bg-sky-50/50 ring-2 ring-sky-500/10 shadow-xs'
                                        : 'border-slate-200 hover:border-slate-300 bg-white'
                                }`}
                            >
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                                            metodoPago === 'yape' ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600'
                                        }`}>
                                            <Smartphone className="w-4 h-4" />
                                        </div>
                                        <span className="text-xs font-semibold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full border border-sky-200">
                                            Digital / QR
                                        </span>
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-bold text-slate-900">
                                            Yape / Transferencia
                                        </h3>
                                        <p className="text-xs text-slate-500 font-normal mt-1 leading-relaxed">
                                            Yapea o transfiere y envías la constancia por WhatsApp para despacho prioritario.
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between">
                                    <span className="text-xs font-medium text-sky-600">Rápido y seguro</span>
                                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                        metodoPago === 'yape' ? 'border-sky-600 bg-sky-600' : 'border-slate-300'
                                    }`}>
                                        {metodoPago === 'yape' && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Detalle si elige efectivo: ¿requiere vuelto? */}
                        {metodoPago === 'efectivo' && (
                            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                                <span className="font-semibold text-slate-700">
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
                                            className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                                                pagaConVuelto === opt.id
                                                    ? 'bg-sky-600 text-white shadow-2xs'
                                                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                                            }`}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Detalle y flujo si elige Yape / Transferencia */}
                        {metodoPago === 'yape' && (
                            <div className="p-5 rounded-2xl bg-gradient-to-br from-purple-50/80 via-white to-sky-50/60 border border-purple-200/90 shadow-xs space-y-4 animate-in fade-in">
                                {/* Encabezado con datos del receptor */}
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-purple-100">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0">
                                            <Smartphone className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <span className="text-xs font-bold uppercase tracking-wider text-purple-900 block">
                                                Paso de Pago Yape / Plin / Transferencia
                                            </span>
                                            <span className="text-sm font-black text-slate-900">
                                                StarLife Agua Purificada (Chimbote)
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-purple-200 shadow-2xs self-start sm:self-auto">
                                        <span className="text-xs text-slate-500 font-medium">Número Yape:</span>
                                        <span className="font-mono font-bold text-slate-900 text-sm">942 909 367</span>
                                        <button
                                            type="button"
                                            onClick={copiarNumeroYape}
                                            className="p-1 rounded-lg text-purple-700 hover:bg-purple-100 transition cursor-pointer"
                                            title="Copiar número"
                                        >
                                            {copiadoNumero ? (
                                                <Check className="w-4 h-4 text-emerald-600" />
                                            ) : (
                                                <Copy className="w-4 h-4" />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                {/* Monto exacto a transferir */}
                                <div className="p-3.5 rounded-xl bg-purple-100/60 border border-purple-200/80 flex items-center justify-between">
                                    <span className="text-xs text-purple-950 font-semibold">
                                        Monto exacto a transferir:
                                    </span>
                                    <span className="text-xl font-black text-purple-800">
                                        S/ {totalPagar.toFixed(2)}
                                    </span>
                                </div>

                                {/* Explicación del flujo de validación */}
                                <div className="space-y-2 text-xs text-slate-600">
                                    <div className="flex items-start gap-2">
                                        <span className="w-5 h-5 rounded-full bg-purple-200/70 text-purple-900 font-bold flex items-center justify-center shrink-0 mt-0.5 text-[11px]">1</span>
                                        <p>
                                            Abre tu aplicación de <strong>Yape</strong> o <strong>Banca Móvil</strong> y transfiere <strong>S/ {totalPagar.toFixed(2)}</strong> al número <strong>942 909 367</strong>.
                                        </p>
                                    </div>
                                    <div className="flex items-start gap-2">
                                        <span className="w-5 h-5 rounded-full bg-purple-200/70 text-purple-900 font-bold flex items-center justify-center shrink-0 mt-0.5 text-[11px]">2</span>
                                        <p>
                                            Al presionar <strong>Confirmar Pedido</strong>, te abriremos WhatsApp para que <strong>envíes la captura de tu voucher</strong>.
                                        </p>
                                    </div>
                                    <div className="flex items-start gap-2">
                                        <span className="w-5 h-5 rounded-full bg-purple-200/70 text-purple-900 font-bold flex items-center justify-center shrink-0 mt-0.5 text-[11px]">3</span>
                                        <p>
                                            El personal de planta revisará tu voucher, registrará el <strong>código de operación</strong> y marcará tu pedido como <strong className="text-emerald-700">CANCELADO (PAGADO)</strong> para autorizar el despacho del camión a tu negocio.
                                        </p>
                                    </div>
                                </div>

                                {/* Campo opcional de Código de Operación */}
                                <div className="pt-2 border-t border-purple-100">
                                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                                        ¿Ya realizaste el pago? Ingresa el Código de Operación (Opcional):
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="text"
                                            value={codigoOperacionYape}
                                            onChange={(e) => setCodigoOperacionYape(e.target.value)}
                                            placeholder="Ej. 948201 (o déjalo en blanco para enviar solo la captura por WhatsApp)"
                                            className="w-full pl-3.5 pr-24 py-2.5 rounded-xl bg-white border border-purple-200 text-slate-900 placeholder:text-slate-400 font-medium text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all"
                                        />
                                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200 pointer-events-none">
                                            N° Operación
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-slate-500 font-normal mt-1">
                                        Ingresar el código ayuda a que el personal ubique y cancele tu orden de inmediato en el sistema.
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Columna Lateral Derecha: Resumen del Pedido (Sticky Cart) */}
                <div className="lg:col-span-1 sticky top-6 self-start space-y-4">
                    <div className="relative overflow-hidden bg-white rounded-3xl p-6 border border-slate-200/90 shadow-[0_8px_30px_-6px_rgba(15,23,42,0.08)] space-y-5">
                        {/* Acento superior de agua pura */}
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-500 via-cyan-400 to-blue-600" />

                        <div className="border-b border-slate-100 pb-3">
                            <span className="text-xs uppercase font-bold tracking-wider text-sky-600">
                                Cuenta Clara
                            </span>
                            <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                                Resumen del Pedido
                            </h3>
                        </div>

                        {/* Desglose claro y bien equilibrado */}
                        <div className="space-y-3 text-xs sm:text-sm">
                            <div className="flex justify-between items-center text-slate-600 font-normal">
                                <span>Recarga de Agua · {cantidadBidones} bidones</span>
                                <span className="font-bold text-slate-900">
                                    S/ {subtotalAgua.toFixed(2)}
                                </span>
                            </div>

                            {tieneEnvasesCanje ? (
                                <div className="flex justify-between items-center text-slate-600 font-normal">
                                    <span className="flex items-center gap-1.5">
                                        <span>Canje de envases vacíos</span>
                                        <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded font-semibold border border-emerald-200">1x1</span>
                                    </span>
                                    <span className="font-bold text-emerald-700">
                                        Gratis
                                    </span>
                                </div>
                            ) : (
                                <div className="flex justify-between items-center text-slate-600 font-normal">
                                    <span>Envases nuevos · {envasesCobrados} bidones</span>
                                    <span className="font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 text-xs">
                                        S/ {subtotalEnvases.toFixed(2)}
                                    </span>
                                </div>
                            )}

                            <div className="flex justify-between items-center text-slate-600 font-normal">
                                <span>Costo de envío a tu local</span>
                                <span className="font-bold text-emerald-700 text-xs px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200">
                                    GRATIS
                                </span>
                            </div>

                            {/* Resumen de entrega y receptor con alto contraste */}
                            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                                <div className="flex justify-between items-center">
                                    <span className="text-slate-500 font-normal">Día de entrega:</span>
                                    <span className="font-bold text-slate-900 capitalize">
                                        {diaEntrega === 'hoy' ? `Hoy · ${textoFechaHoy}` : `Mañana · ${textoFechaManana}`}
                                    </span>
                                </div>

                                <div className="flex justify-between items-center">
                                    <span className="text-slate-500 font-normal">Local abierto:</span>
                                    <span className="font-bold text-emerald-700">
                                        {horaDesde} a {horaHasta}
                                    </span>
                                </div>

                                <div className="flex justify-between items-center">
                                    <span className="text-slate-500 font-normal">Sugerencia turno:</span>
                                    <span className="font-bold text-sky-700">
                                        {sugerenciaTurno === 'sin_preferencia'
                                            ? 'Cuando pase la ruta'
                                            : sugerenciaTurno === 'manana'
                                            ? 'Preferencia Mañana'
                                            : 'Preferencia Tarde'}
                                    </span>
                                </div>

                                <div className="flex justify-between items-center pt-1 border-t border-slate-200">
                                    <span className="text-slate-500 font-normal">Recibe en local:</span>
                                    <span className="font-bold text-slate-900 truncate max-w-[140px]">
                                        {recibeEnLocal === 'titular' ? 'Yo mismo' : (nombreEncargado.trim() || 'Encargado')}
                                    </span>
                                </div>
                            </div>

                            {/* Separador de Total */}
                            <div className="pt-4 border-t border-slate-200 flex justify-between items-baseline">
                                <div>
                                    <span className="text-base font-bold text-slate-900 block">Total a Pagar:</span>
                                    <span className="text-xs text-slate-500 font-normal">
                                        {metodoPago === 'efectivo' ? 'En efectivo al recibir' : 'Por Yape / Transferencia'}
                                    </span>
                                </div>
                                <div className="text-right">
                                    <span className="text-3xl font-black text-sky-700 tracking-tight">
                                        S/ {totalPagar.toFixed(2)}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Botón de Confirmación con Animación Suave */}
                        <button
                            type="submit"
                            disabled={procesando}
                            className="relative group w-full py-4 px-6 rounded-2xl font-black text-white text-base bg-gradient-to-r from-sky-600 via-cyan-600 to-blue-600 hover:from-sky-500 hover:via-cyan-500 hover:to-blue-500 shadow-lg shadow-sky-600/25 hover:shadow-xl hover:shadow-sky-500/35 transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] disabled:opacity-70 flex items-center justify-center gap-2 cursor-pointer overflow-hidden"
                        >
                            <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 pointer-events-none" />
                            {procesando ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin relative z-10" />
                                    <span className="relative z-10">Enviando tu pedido...</span>
                                </>
                            ) : (
                                <>
                                    <span className="relative z-10">Confirmar Pedido</span>
                                    <ArrowRight className="w-5 h-5 transition-transform duration-200 group-hover:translate-x-1 relative z-10" />
                                </>
                            )}
                        </button>

                        <div className="pt-1 text-center">
                            <span className="text-xs text-slate-500 font-normal">
                                🚚 Coordinación directa por WhatsApp con el equipo de ruta.
                            </span>
                        </div>
                    </div>
                </div>
            </form>

            {/* Modal de Éxito al Generar Pedido */}
            {pedidoConfirmado && (
                <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200 text-center space-y-4">
                        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
                            <CheckCircle2 className="w-10 h-10" />
                        </div>

                        <div>
                            <span className="inline-block text-xs uppercase font-extrabold tracking-wider text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 mb-2">
                                Pedido Registrado: {pedidoConfirmado.codigo}
                            </span>

                            <h3 className="text-2xl font-black text-slate-900">
                                ¡Tu pedido está registrado!
                            </h3>

                            <p className="mt-2 text-xs sm:text-sm text-slate-500 font-normal leading-relaxed">
                                {metodoPago === 'efectivo'
                                    ? `Programado para ${pedidoConfirmado.turno}. Ten listos tus bidones vacíos para el cambio y el monto exacto de S/ ${pedidoConfirmado.total.toFixed(2)}.`
                                    : `Programado para ${pedidoConfirmado.turno}. Para autorizar la salida del camión, envía la captura de tu pago de S/ ${pedidoConfirmado.total.toFixed(2)} por WhatsApp. El personal de planta registrará tu código de operación y marcará el pedido como CANCELADO (PAGADO).`}
                            </p>
                        </div>

                        {/* Acciones del Modal */}
                        <div className="pt-2 space-y-2.5">
                            <a
                                href={`https://wa.me/51942909367?text=${encodeURIComponent(
                                    metodoPago === 'yape'
                                        ? `Hola StarLife, acabo de registrar el pedido ${pedidoConfirmado.codigo} · ${pedidoConfirmado.cantidad} bidones de 20L por S/. ${pedidoConfirmado.total.toFixed(2)}. Titular: ${pedidoConfirmado.negocio}. ${pedidoConfirmado.codigoOperacion ? `N° de Operación: #${pedidoConfirmado.codigoOperacion}. ` : ''}Adjunto mi captura de pago para que validen, marquen como CANCELADO y autoricen el despacho en ruta.`
                                        : `Hola StarLife, acabo de registrar el pedido ${pedidoConfirmado.codigo} · ${pedidoConfirmado.cantidad} bidones para ${pedidoConfirmado.turno}. Recibe en local: ${pedidoConfirmado.recibe}. Total en efectivo: S/. ${pedidoConfirmado.total.toFixed(2)}. Coordinemos la llegada.`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full py-3.5 px-5 rounded-2xl font-black text-sm text-white bg-emerald-500 hover:bg-emerald-600 shadow-lg shadow-emerald-500/25 transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-2 cursor-pointer"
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
                                className="w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                            >
                                Ver mis pedidos
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
