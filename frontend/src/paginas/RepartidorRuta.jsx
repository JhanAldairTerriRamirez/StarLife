import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Truck,
    MapPin,
    Navigation,
    Phone,
    MessageCircle,
    CheckCircle2,
    Clock,
    AlertTriangle,
    Boxes,
    RotateCcw,
    DollarSign,
    LogOut,
    Calendar,
    Check,
    X,
    ShieldCheck,
    Droplets,
    Plus,
    Minus,
    Search,
    FileText,
    ExternalLink,
    Filter,
    Sparkles,
    RefreshCw,
    Receipt,
    Copy,
    ChevronRight,
    Compass,
    Radio
} from 'lucide-react';

// Pedidos predeterminados de la ruta del camión de reparto StarLife (Unidad 01 - Chimbote)
const PEDIDOS_RUTA_INICIALES = [
    {
        id: 'SL-4401',
        negocio: 'Gimnasio Titan S.A.C.',
        rubro: 'Gimnasio / Fitness',
        contacto: 'Carlos Ramírez',
        telefono: '943 111 222',
        direccion: 'Av. Bolognesi 456, Chimbote',
        referencia: 'Frente al parque Bolognesi, portón negro',
        entregarLlenos: 5,
        recogerVaciosEsperados: 5,
        tipoCobro: 'EFECTIVO', // 'EFECTIVO' | 'YAPE'
        montoCobro: 40.0,
        estado: 'pendiente', // 'pendiente' | 'completado'
        horaEstimada: '09:30 AM',
        ordenRuta: 1,
        resultadoEntrega: null
    },
    {
        id: 'SL-4403',
        negocio: 'Bodega Los Álamos',
        rubro: 'Comercio Minorista',
        contacto: 'Doña María Quispe',
        telefono: '943 333 444',
        direccion: 'Jr. Manuel Ruiz 782, Chimbote',
        referencia: 'Esquina con Leoncio Prado',
        entregarLlenos: 8,
        recogerVaciosEsperados: 8,
        tipoCobro: 'YAPE',
        montoCobro: 64.0,
        estado: 'pendiente',
        horaEstimada: '10:15 AM',
        ordenRuta: 2,
        resultadoEntrega: null
    },
    {
        id: 'SL-4405',
        negocio: 'Oficinas Mar del Sur E.I.R.L.',
        rubro: 'Corporativo / Oficinas',
        contacto: 'Ing. Pedro Morales',
        telefono: '943 555 666',
        direccion: 'Av. Pardo 1240, Piso 3, Chimbote',
        referencia: 'Edificio Empresarial Los Cipreses',
        entregarLlenos: 10,
        recogerVaciosEsperados: 10,
        tipoCobro: 'EFECTIVO',
        montoCobro: 80.0,
        estado: 'pendiente',
        horaEstimada: '11:00 AM',
        ordenRuta: 3,
        resultadoEntrega: null
    },
    {
        id: 'SL-4407',
        negocio: 'Consultorio Dental Sol',
        rubro: 'Salud / Clínica',
        contacto: 'Dra. Andrea Loyola',
        telefono: '943 777 888',
        direccion: 'Urb. Buenos Aires Mz. D Lte. 14, Nvo. Chimbote',
        referencia: 'A espaldas de la Plaza Mayor',
        entregarLlenos: 4,
        recogerVaciosEsperados: 4,
        tipoCobro: 'YAPE',
        montoCobro: 32.0,
        estado: 'pendiente',
        horaEstimada: '11:45 AM',
        ordenRuta: 4,
        resultadoEntrega: null
    },
    {
        id: 'SL-4409',
        negocio: 'Restaurante & Cevichería El Puerto',
        rubro: 'Gastronomía',
        contacto: 'Don Raúl Chávez',
        telefono: '943 999 000',
        direccion: 'Malecón Grau 210, Chimbote',
        referencia: 'Frente a la caleta de pescadores',
        entregarLlenos: 12,
        recogerVaciosEsperados: 12,
        tipoCobro: 'EFECTIVO',
        montoCobro: 96.0,
        estado: 'pendiente',
        horaEstimada: '12:30 PM',
        ordenRuta: 5,
        resultadoEntrega: null
    },
    {
        id: 'SL-4390',
        negocio: 'Cafetería & Panadería Dulce Luna',
        rubro: 'Cafetería',
        contacto: 'Lucía Mendoza',
        telefono: '943 222 111',
        direccion: 'Av. Pacífico 310, Nuevo Chimbote',
        referencia: 'Cerca a la Universidad del Santa',
        entregarLlenos: 6,
        recogerVaciosEsperados: 6,
        tipoCobro: 'YAPE',
        montoCobro: 48.0,
        estado: 'completado',
        horaEstimada: '08:30 AM',
        ordenRuta: 6,
        resultadoEntrega: {
            vaciosRecogidos: 6,
            rotos: 0,
            horaCompletado: '08:42 AM',
            nota: 'Entregado conforme en almacén de insumos'
        }
    },
    {
        id: 'SL-4392',
        negocio: 'Centro Médico Santa Rosa',
        rubro: 'Salud',
        contacto: 'Lic. Sofía Vargas',
        telefono: '943 444 333',
        direccion: 'Jr. Ladislao Espinar 340, Chimbote',
        referencia: 'Recepción segundo piso',
        entregarLlenos: 5,
        recogerVaciosEsperados: 5,
        tipoCobro: 'EFECTIVO',
        montoCobro: 40.0,
        estado: 'completado',
        horaEstimada: '09:00 AM',
        ordenRuta: 7,
        resultadoEntrega: {
            vaciosRecogidos: 5,
            rotos: 0,
            horaCompletado: '09:05 AM',
            nota: 'Cancelado en efectivo exacto con recibo'
        }
    },
    {
        id: 'SL-4394',
        negocio: 'Hotel & Suites Chimbote Real',
        rubro: 'Hotelería',
        contacto: 'Admin. Fernando Torres',
        telefono: '943 666 555',
        direccion: 'Av. Francisco Bolognesi 890, Chimbote',
        referencia: 'Cochera lateral para descarga',
        entregarLlenos: 8,
        recogerVaciosEsperados: 8,
        tipoCobro: 'YAPE',
        montoCobro: 64.0,
        estado: 'completado',
        horaEstimada: '09:15 AM',
        ordenRuta: 8,
        resultadoEntrega: {
            vaciosRecogidos: 8,
            rotos: 1,
            horaCompletado: '09:22 AM',
            nota: '1 bidón con fisura en la base reportado'
        }
    }
];

export default function RepartidorRuta() {
    const navigate = useNavigate();

    // Estado de pedidos en ruta con persistencia local
    const [pedidos, setPedidos] = useState(() => {
        const guardados = localStorage.getItem('starlife_pedidos_ruta');
        if (guardados) {
            try {
                return JSON.parse(guardados);
            } catch (e) {
                console.error('Error cargando ruta guardada:', e);
            }
        }
        return PEDIDOS_RUTA_INICIALES;
    });

    useEffect(() => {
        localStorage.setItem('starlife_pedidos_ruta', JSON.stringify(pedidos));
    }, [pedidos]);

    // Escuchar apertura de liquidación desde el menú lateral
    useEffect(() => {
        const handler = () => setMostrarLiquidacion(true);
        window.addEventListener('starlife_abrir_liquidacion', handler);
        return () => window.removeEventListener('starlife_abrir_liquidacion', handler);
    }, []);

    // Filtros y Búsqueda
    const [filtroEstado, setFiltroEstado] = useState('pendientes'); // 'todos' | 'pendientes' | 'completados' | 'efectivo' | 'yape'
    const [busqueda, setBusqueda] = useState('');
    const [turnoSeleccionado, setTurnoSeleccionado] = useState('manana'); // 'manana' | 'tarde'

    // Modales
    const [pedidoModal, setPedidoModal] = useState(null);
    const [vaciosRecogidos, setVaciosRecogidos] = useState(0);
    const [rotosReportados, setRotosReportados] = useState(0);
    const [efectivoConfirmado, setEfectivoConfirmado] = useState(true);
    const [montoRecibidoCliente, setMontoRecibidoCliente] = useState('');
    const [notaEntrega, setNotaEntrega] = useState('');
    const [mostrarLiquidacion, setMostrarLiquidacion] = useState(false);
    const [notificacionExito, setNotificacionExito] = useState(null);
    const [copiadoLiquidacion, setCopiadoLiquidacion] = useState(false);

    // Métricas calculadas
    const totalEntregas = pedidos.length;
    const entregasCompletadas = pedidos.filter((p) => p.estado === 'completado').length;
    const entregasPendientes = totalEntregas - entregasCompletadas;

    const bidonesLlenosTotales = pedidos.reduce((acc, p) => acc + p.entregarLlenos, 0);
    const bidonesLlenosEntregados = pedidos
        .filter((p) => p.estado === 'completado')
        .reduce((acc, p) => acc + p.entregarLlenos, 0);
    const bidonesLlenosPendientes = bidonesLlenosTotales - bidonesLlenosEntregados;

    const vaciosRecogidosTotal = pedidos
        .filter((p) => p.estado === 'completado')
        .reduce((acc, p) => acc + (p.resultadoEntrega?.vaciosRecogidos || 0), 0);
    const vaciosEsperadosPendientes = pedidos
        .filter((p) => p.estado === 'pendiente')
        .reduce((acc, p) => acc + p.recogerVaciosEsperados, 0);

    const vaciosRotosTotal = pedidos
        .filter((p) => p.estado === 'completado')
        .reduce((acc, p) => acc + (p.resultadoEntrega?.rotos || 0), 0);

    const efectivoCobradoEnMano = pedidos
        .filter((p) => p.estado === 'completado' && p.tipoCobro === 'EFECTIVO')
        .reduce((acc, p) => acc + p.montoCobro, 0);

    const efectivoPorCobrar = pedidos
        .filter((p) => p.estado === 'pendiente' && p.tipoCobro === 'EFECTIVO')
        .reduce((acc, p) => acc + p.montoCobro, 0);

    const totalFacturadoRuta = pedidos.reduce((acc, p) => acc + p.montoCobro, 0);
    const porcentajeProgreso = totalEntregas > 0 ? Math.round((entregasCompletadas / totalEntregas) * 100) : 0;

    // Abrir Modal de Confirmación de Entrega
    const abrirModalCompletar = (pedido) => {
        setPedidoModal(pedido);
        setVaciosRecogidos(pedido.recogerVaciosEsperados);
        setRotosReportados(0);
        setEfectivoConfirmado(pedido.tipoCobro === 'EFECTIVO');
        setMontoRecibidoCliente('');
        setNotaEntrega('');
    };

    // Confirmar entrega
    const handleConfirmarEntrega = (e) => {
        e.preventDefault();
        if (!pedidoModal) return;

        const hora = new Date().toLocaleTimeString('es-PE', {
            hour: '2-digit',
            minute: '2-digit'
        });

        setPedidos((prev) =>
            prev.map((p) =>
                p.id === pedidoModal.id
                    ? {
                          ...p,
                          estado: 'completado',
                          resultadoEntrega: {
                              vaciosRecogidos: Number(vaciosRecogidos),
                              rotos: Number(rotosReportados),
                              horaCompletado: hora,
                              nota: notaEntrega || 'Entrega y canje conforme'
                          }
                      }
                    : p
            )
        );

        setNotificacionExito(
            `¡Entrega en ${pedidoModal.negocio} registrada con éxito! (${vaciosRecogidos} vacíos recuperados)`
        );

        setTimeout(() => {
            setNotificacionExito(null);
        }, 4000);

        setPedidoModal(null);
    };

    // Revertir estado si el chofer se equivocó
    const handleRevertirEntrega = (pedidoId) => {
        setPedidos((prev) =>
            prev.map((p) =>
                p.id === pedidoId
                    ? { ...p, estado: 'pendiente', resultadoEntrega: null }
                    : p
            )
        );
    };

    // Cerrar sesión
    const handleCerrarSesion = () => {
        localStorage.removeItem('starlife_usuario');
        navigate('/login');
    };

    // Copiar resumen de liquidación al portapapeles
    const handleCopiarLiquidacion = () => {
        const texto = `🚚 LIQUIDACIÓN DE RUTA - STARLIFE
Unidad: Unidad 01 (Chimbote)
Chofer: Marcos B. · Copiloto: Luis G.
Fecha: ${new Date().toLocaleDateString('es-PE')}
---------------------------------
📦 Entregas: ${entregasCompletadas} de ${totalEntregas} (${porcentajeProgreso}%)
💧 Bidones Llenos 20L entregados: ${bidonesLlenosEntregados} u.
🔄 Envases Vacíos recuperados: ${vaciosRecogidosTotal} u.
⚠️ Envases Dañados/Merma: ${vaciosRotosTotal} u.
💵 TOTAL EFECTIVO A RENDIR: S/ ${efectivoCobradoEnMano.toFixed(2)}
---------------------------------
Listos para descarga y cuadre en Planta Central.`;

        navigator.clipboard.writeText(texto);
        setCopiadoLiquidacion(true);
        setTimeout(() => setCopiadoLiquidacion(false), 3000);
    };

    // Filtrado de pedidos
    const pedidosFiltrados = useMemo(() => {
        return pedidos.filter((p) => {
            if (filtroEstado === 'pendientes' && p.estado !== 'pendiente') return false;
            if (filtroEstado === 'completados' && p.estado !== 'completado') return false;
            if (filtroEstado === 'efectivo' && p.tipoCobro !== 'EFECTIVO') return false;
            if (filtroEstado === 'yape' && p.tipoCobro !== 'YAPE') return false;

            if (busqueda.trim()) {
                const query = busqueda.toLowerCase();
                const coincide =
                    p.negocio.toLowerCase().includes(query) ||
                    p.id.toLowerCase().includes(query) ||
                    p.direccion.toLowerCase().includes(query) ||
                    p.contacto.toLowerCase().includes(query) ||
                    p.rubro.toLowerCase().includes(query);
                if (!coincide) return false;
            }

            return true;
        });
    }, [pedidos, filtroEstado, busqueda]);

    // Cálculo de vuelto para el modal
    const vueltoCalculado = useMemo(() => {
        if (!pedidoModal || pedidoModal.tipoCobro !== 'EFECTIVO' || !montoRecibidoCliente) return 0;
        const recibido = parseFloat(montoRecibidoCliente);
        if (isNaN(recibido)) return 0;
        return Math.max(0, recibido - pedidoModal.montoCobro);
    }, [pedidoModal, montoRecibidoCliente]);

    return (
        <div className="w-full max-w-7xl mx-auto space-y-8 text-slate-900 font-sans pb-12">
            {/* 1. HERO BANNER: Bienvenida al Repartidor y Acciones Rápidas de Ruta */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
                <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-100/90 border border-sky-300 text-sky-900 text-xs font-bold mb-2 shadow-2xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-600 animate-pulse"></span>
                        <span>Apartado de Chofer y Despacho en Ruta</span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight">
                        Hoja de Ruta del Repartidor
                    </h1>
                    <p className="text-sm text-slate-500 font-medium mt-1">
                        Control de entregas de bidones 20L, canje 1x1 y cobranza en destino para la ruta activa de Chimbote.
                    </p>
                </div>

                {/* Acciones de Cabecera: Selector de Turno, Resumen y Botón de Liquidación */}
                <div className="flex items-center gap-3 flex-wrap">
                    {/* Selector de Turno */}
                    <div className="flex items-center bg-white p-1 rounded-2xl border border-slate-200 shadow-2xs text-xs font-bold">
                        <button
                            type="button"
                            onClick={() => setTurnoSeleccionado('manana')}
                            className={`px-3 py-2 rounded-xl transition cursor-pointer ${
                                turnoSeleccionado === 'manana'
                                    ? 'bg-sky-50 text-sky-700 shadow-2xs font-black border border-sky-200'
                                    : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            ☀️ Turno Mañana
                        </button>
                        <button
                            type="button"
                            onClick={() => setTurnoSeleccionado('tarde')}
                            className={`px-3 py-2 rounded-xl transition cursor-pointer ${
                                turnoSeleccionado === 'tarde'
                                    ? 'bg-sky-50 text-sky-700 shadow-2xs font-black border border-sky-200'
                                    : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            🌇 Turno Tarde
                        </button>
                    </div>

                    {/* Resumen rápido de paradas */}
                    <div className="hidden sm:flex items-center gap-3 bg-white px-3.5 py-2 rounded-2xl border border-slate-200/90 shadow-2xs">
                        <div className="text-right">
                            <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">
                                Paradas
                            </span>
                            <strong className="text-sm font-black text-slate-900">
                                {entregasPendientes} <span className="text-xs font-normal text-slate-500">de {totalEntregas}</span>
                            </strong>
                        </div>
                        <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center font-black text-xs border border-sky-200">
                            {porcentajeProgreso}%
                        </div>
                    </div>

                    {/* Botón de Hoja de Liquidación */}
                    <button
                        type="button"
                        onClick={() => setMostrarLiquidacion(true)}
                        className="relative group inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-black text-white bg-slate-900 hover:bg-slate-800 shadow-md shadow-slate-900/20 hover:shadow-xl transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer text-xs sm:text-sm"
                        title="Ver arqueo de efectivo y envases a rendir en planta"
                    >
                        <Receipt className="w-4 h-4 text-sky-400" />
                        <span>Hoja de Liquidación</span>
                    </button>
                </div>
            </div>

                {/* Notificación flotante de éxito */}
                {notificacionExito && (
                    <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-3 shadow-xs animate-in fade-in slide-in-from-top-2">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        <span>{notificacionExito}</span>
                    </div>
                )}

                {/* 2. 4 TARJETAS DE MÉTRICAS OPERATIVAS (Desktop Grid 4 columnas) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                    {/* Tarjeta 1: Progreso de Entregas */}
                    <div className="relative group bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 hover:border-sky-400 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
                        <div>
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                    Avance de Ruta
                                </span>
                                <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0 border border-sky-200">
                                    <Truck className="w-5 h-5" />
                                </div>
                            </div>
                            <div className="mt-3">
                                <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                                    {entregasCompletadas} <span className="text-sm font-medium text-slate-500">/ {totalEntregas} entregas</span>
                                </div>
                                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden mt-3 border border-slate-200/70 p-0.5">
                                    <div
                                        className="bg-gradient-to-r from-sky-500 to-emerald-500 h-full rounded-full transition-all duration-500"
                                        style={{ width: `${porcentajeProgreso}%` }}
                                    />
                                </div>
                            </div>
                        </div>
                        <p className="text-xs text-slate-500 font-medium mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                            <span>Progreso completado:</span>
                            <strong className="text-sky-700 font-black">{porcentajeProgreso}%</strong>
                        </p>
                    </div>

                    {/* Tarjeta 2: Bidones Llenos 20L */}
                    <div className="relative group bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 hover:border-sky-400 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
                        <div>
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                    Bidones Llenos 20L
                                </span>
                                <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0 border border-sky-200">
                                    <Droplets className="w-5 h-5 text-sky-600" />
                                </div>
                            </div>
                            <div className="mt-3">
                                <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                                    {bidonesLlenosEntregados} <span className="text-sm font-medium text-slate-500">/ {bidonesLlenosTotales} u.</span>
                                </div>
                                <p className="text-xs text-sky-700 font-bold mt-1">
                                    Quedan {bidonesLlenosPendientes} en tolva de camioneta
                                </p>
                            </div>
                        </div>
                        <p className="text-xs text-slate-500 font-medium mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                            <span>Cargados al salir:</span>
                            <span className="font-bold text-slate-800">{bidonesLlenosTotales} bidones</span>
                        </p>
                    </div>

                    {/* Tarjeta 3: Canje de Envases Vacíos */}
                    <div className="relative group bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 hover:border-emerald-400 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
                        <div>
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                    Canje de Vacíos 1x1
                                </span>
                                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-200">
                                    <RotateCcw className="w-5 h-5 text-emerald-600" />
                                </div>
                            </div>
                            <div className="mt-3">
                                <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                                    {vaciosRecogidosTotal} <span className="text-sm font-medium text-slate-500">recuperados</span>
                                </div>
                                <p className="text-xs text-emerald-700 font-bold mt-1">
                                    {vaciosEsperadosPendientes} vacíos por recoger
                                </p>
                            </div>
                        </div>
                        <div className="text-xs text-slate-500 font-medium mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                            <span>Envases con rotura:</span>
                            <strong className={vaciosRotosTotal > 0 ? 'text-rose-600 font-black' : 'text-slate-600'}>
                                {vaciosRotosTotal} merma
                            </strong>
                        </div>
                    </div>

                    {/* Tarjeta 4: Efectivo en Mano p/ Rendir */}
                    <div className="relative group bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 hover:border-amber-400 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
                        <div>
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                    Efectivo en Mano
                                </span>
                                <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 border border-amber-200">
                                    <DollarSign className="w-5 h-5 text-amber-600" />
                                </div>
                            </div>
                            <div className="mt-3">
                                <div className="text-2xl sm:text-3xl font-black text-amber-800 tracking-tight">
                                    S/ {efectivoCobradoEnMano.toFixed(2)}
                                </div>
                                <p className="text-xs text-amber-700 font-medium mt-1">
                                    Listo para rendir en Caja de Planta
                                </p>
                            </div>
                        </div>
                        <p className="text-xs text-slate-500 font-medium mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                            <span>Pendiente por cobrar:</span>
                            <strong className="text-slate-800">S/ {efectivoPorCobrar.toFixed(2)}</strong>
                        </p>
                    </div>
                </div>

                {/* 3. DISPOSICIÓN PRINCIPAL DE 2 COLUMNAS (Desktop Grid 12 columnas) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* COLUMNA IZQUIERDA (8 columnas): Filtros y Lista de Paradas Expansivas */}
                    <div className="lg:col-span-8 space-y-5">
                        {/* Barra de Filtros y Búsqueda */}
                        <div className="bg-white rounded-3xl border border-slate-200/90 p-4 shadow-xs space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                {/* Buscador */}
                                <div className="relative flex-1">
                                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                    <input
                                        type="text"
                                        value={busqueda}
                                        onChange={(e) => setBusqueda(e.target.value)}
                                        placeholder="Buscar por cliente, dirección o pedido..."
                                        className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50/70 hover:bg-white focus:bg-white border border-slate-200 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-sky-500 focus:ring-3 focus:ring-sky-100 transition shadow-2xs"
                                    />
                                    {busqueda && (
                                        <button
                                            onClick={() => setBusqueda('')}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                                        >
                                            ✕
                                        </button>
                                    )}
                                </div>

                                {/* Conteo de resultados */}
                                <span className="text-xs text-slate-500 font-medium shrink-0">
                                    Mostrando <strong>{pedidosFiltrados.length}</strong> de {totalEntregas} paradas
                                </span>
                            </div>

                            {/* Pestañas de Filtro */}
                            <div className="flex rounded-2xl bg-slate-100/80 p-1 border border-slate-200/70 text-xs font-bold overflow-x-auto gap-1">
                                <button
                                    onClick={() => setFiltroEstado('pendientes')}
                                    className={`flex-1 py-2 px-3 rounded-xl transition text-center whitespace-nowrap flex items-center justify-center gap-1.5 cursor-pointer ${
                                        filtroEstado === 'pendientes'
                                            ? 'bg-white text-sky-700 shadow-2xs font-black'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    <Clock className="w-3.5 h-3.5" />
                                    <span>Pendientes ({entregasPendientes})</span>
                                </button>
                                <button
                                    onClick={() => setFiltroEstado('completados')}
                                    className={`flex-1 py-2 px-3 rounded-xl transition text-center whitespace-nowrap flex items-center justify-center gap-1.5 cursor-pointer ${
                                        filtroEstado === 'completados'
                                            ? 'bg-white text-emerald-700 shadow-2xs font-black'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Entregados ({entregasCompletadas})</span>
                                </button>
                                <button
                                    onClick={() => setFiltroEstado('efectivo')}
                                    className={`py-2 px-3 rounded-xl transition text-center whitespace-nowrap flex items-center justify-center gap-1 cursor-pointer ${
                                        filtroEstado === 'efectivo'
                                            ? 'bg-white text-amber-800 shadow-2xs font-black'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    <DollarSign className="w-3.5 h-3.5" />
                                    <span>Cobro Efectivo</span>
                                </button>
                                <button
                                    onClick={() => setFiltroEstado('todos')}
                                    className={`py-2 px-3 rounded-xl transition text-center whitespace-nowrap cursor-pointer ${
                                        filtroEstado === 'todos'
                                            ? 'bg-white text-slate-900 shadow-2xs font-black'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    Todos ({totalEntregas})
                                </button>
                            </div>
                        </div>

                        {/* Cuadrícula de Tarjetas de Parada */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {pedidosFiltrados.length === 0 ? (
                                <div className="col-span-full text-center py-16 px-6 bg-white rounded-3xl border border-slate-200/90 shadow-xs">
                                    <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3 border border-emerald-200">
                                        <CheckCircle2 className="w-7 h-7" />
                                    </div>
                                    <h3 className="text-lg font-black text-slate-900">
                                        {filtroEstado === 'pendientes'
                                            ? '¡Todas las entregas han sido completadas!'
                                            : 'No se encontraron paradas'}
                                    </h3>
                                    <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mt-1">
                                        {filtroEstado === 'pendientes'
                                            ? 'Excelente jornada. Puedes abrir la Hoja de Liquidación para cuadrar el efectivo y los envases antes de volver a Planta.'
                                            : 'Prueba cambiando el término de búsqueda o seleccionando otro filtro.'}
                                    </p>
                                </div>
                            ) : (
                                pedidosFiltrados.map((pedido, index) => {
                                    const esCompletado = pedido.estado === 'completado';
                                    const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                        pedido.direccion + ', Chimbote, Ancash, Peru'
                                    )}`;
                                    const wazeUrl = `https://waze.com/ul?q=${encodeURIComponent(
                                        pedido.direccion + ', Chimbote, Peru'
                                    )}&navigate=yes`;
                                    const whatsappUrl = `https://wa.me/51${pedido.telefono.replace(/\s+/g, '')}?text=${encodeURIComponent(
                                        `Hola ${pedido.contacto}, le saluda el chofer de StarLife Agua Purificada. Me encuentro en camino a su local (${pedido.direccion}) con su pedido de ${pedido.entregarLlenos} bidones.`
                                    )}`;

                                    return (
                                        <div
                                            key={pedido.id}
                                            className={`rounded-3xl border transition-all duration-200 overflow-hidden shadow-xs hover:shadow-md flex flex-col justify-between ${
                                                esCompletado
                                                    ? 'bg-slate-50/70 border-slate-200/80 opacity-90'
                                                    : 'bg-white border-slate-200/90 ring-1 ring-slate-100 hover:border-sky-300'
                                            }`}
                                        >
                                            {/* Cabecera de la Parada */}
                                            <div className="p-5 border-b border-slate-100">
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                                                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                                                                Parada #{pedido.ordenRuta || index + 1}
                                                            </span>
                                                            <span className="text-xs font-mono font-bold text-sky-700">
                                                                {pedido.id}
                                                            </span>
                                                            <span className="text-slate-300">•</span>
                                                            <span className="text-[11px] text-slate-500 font-medium truncate">
                                                                {pedido.rubro}
                                                            </span>
                                                        </div>
                                                        <h3 className="text-base font-black text-slate-900 tracking-tight leading-snug">
                                                            {pedido.negocio}
                                                        </h3>
                                                    </div>

                                                    {/* Badge de Estado */}
                                                    {esCompletado ? (
                                                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                                                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                                            Entregado
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200 shrink-0 shadow-2xs">
                                                            <Clock className="w-3.5 h-3.5 text-sky-600" />
                                                            {pedido.horaEstimada}
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Dirección y Botones GPS */}
                                                <div className="mt-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2">
                                                    <div className="flex items-start gap-2">
                                                        <MapPin className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                                                        <div className="min-w-0 flex-1">
                                                            <p className="text-xs text-slate-800 font-bold leading-snug">
                                                                {pedido.direccion}
                                                            </p>
                                                            {pedido.referencia && (
                                                                <p className="text-[11px] text-slate-500 italic mt-0.5 truncate">
                                                                    Ref: {pedido.referencia}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/60 flex-wrap">
                                                        {/* GPS: Maps + Waze */}
                                                        <div className="flex items-center gap-1.5">
                                                            <a
                                                                href={googleMapsUrl}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="px-2.5 py-1 rounded-xl bg-white hover:bg-sky-50 text-sky-700 border border-slate-200 text-[11px] font-bold transition flex items-center gap-1 shadow-2xs"
                                                                title="Abrir en Google Maps"
                                                            >
                                                                <Navigation className="w-3 h-3 text-sky-600" />
                                                                <span>Maps</span>
                                                            </a>
                                                            <a
                                                                href={wazeUrl}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="px-2.5 py-1 rounded-xl bg-white hover:bg-sky-50 text-sky-700 border border-slate-200 text-[11px] font-bold transition flex items-center gap-1 shadow-2xs"
                                                                title="Abrir en Waze"
                                                            >
                                                                <ExternalLink className="w-3 h-3 text-sky-600" />
                                                                <span>Waze</span>
                                                            </a>
                                                        </div>

                                                        {/* Contacto: WhatsApp + Llamar */}
                                                        <div className="flex items-center gap-1.5 ml-auto">
                                                            <a
                                                                href={whatsappUrl}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="px-2.5 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold transition flex items-center gap-1"
                                                                title="Avisar por WhatsApp que estás en camino"
                                                            >
                                                                <MessageCircle className="w-3 h-3 text-emerald-600" />
                                                                <span>WhatsApp</span>
                                                            </a>
                                                            <a
                                                                href={`tel:${pedido.telefono.replace(/\s+/g, '')}`}
                                                                className="p-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition"
                                                                title={`Llamar a ${pedido.contacto}`}
                                                            >
                                                                <Phone className="w-3.5 h-3.5" />
                                                            </a>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Cuerpo: Carga y Cobro */}
                                            <div className="p-5 bg-white space-y-3 flex-1 flex flex-col justify-between">
                                                <div className="space-y-3">
                                                    {/* Desglose de Carga 1x1 */}
                                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                                        <div className="p-2.5 rounded-2xl bg-sky-50/80 border border-sky-200/80 flex items-center gap-2">
                                                            <div className="w-7 h-7 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                                                                <Droplets className="w-4 h-4 text-sky-600" />
                                                            </div>
                                                            <div className="min-w-0">
                                                                <span className="text-[10px] font-black uppercase text-sky-700 block">
                                                                    Entregar
                                                                </span>
                                                                <strong className="text-xs font-black text-slate-900 block truncate">
                                                                    {pedido.entregarLlenos} Llenos 20L
                                                                </strong>
                                                            </div>
                                                        </div>

                                                        <div className="p-2.5 rounded-2xl bg-emerald-50/80 border border-emerald-200/80 flex items-center gap-2">
                                                            <div className="w-7 h-7 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                                                                <RotateCcw className="w-4 h-4 text-emerald-600" />
                                                            </div>
                                                            <div className="min-w-0">
                                                                <span className="text-[10px] font-black uppercase text-emerald-700 block">
                                                                    Recoger
                                                                </span>
                                                                <strong className="text-xs font-black text-slate-900 block truncate">
                                                                    {pedido.recogerVaciosEsperados} Vacíos 1x1
                                                                </strong>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Condición de Pago */}
                                                    {pedido.tipoCobro === 'EFECTIVO' ? (
                                                        <div className="p-2.5 rounded-2xl bg-amber-50/80 border border-amber-200/90 flex items-center justify-between gap-2 text-xs">
                                                            <div className="flex items-center gap-2">
                                                                <DollarSign className="w-4 h-4 text-amber-700 shrink-0" />
                                                                <span className="font-bold text-amber-900 text-xs">
                                                                    Cobrar S/ {pedido.montoCobro.toFixed(2)} en Efectivo
                                                                </span>
                                                            </div>
                                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 shrink-0">
                                                                Contraentrega
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <div className="p-2.5 rounded-2xl bg-emerald-50/80 border border-emerald-200/90 flex items-center justify-between gap-2 text-xs">
                                                            <div className="flex items-center gap-2">
                                                                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                                                                <span className="font-bold text-emerald-900 text-xs">
                                                                    PAGADO POR YAPE (S/ {pedido.montoCobro.toFixed(2)})
                                                                </span>
                                                            </div>
                                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900 shrink-0">
                                                                No cobrar
                                                            </span>
                                                        </div>
                                                    )}

                                                    {/* Detalle si ya fue completado */}
                                                    {esCompletado && pedido.resultadoEntrega && (
                                                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                                                            <div className="flex justify-between text-slate-600 font-medium">
                                                                <span>Hora: <strong>{pedido.resultadoEntrega.horaCompletado}</strong></span>
                                                                <span>Vacíos recibidos: <strong className="text-emerald-700">{pedido.resultadoEntrega.vaciosRecogidos} u.</strong></span>
                                                            </div>
                                                            {pedido.resultadoEntrega.rotos > 0 && (
                                                                <p className="text-rose-600 font-bold text-[11px]">
                                                                    ⚠️ {pedido.resultadoEntrega.rotos} envase(s) con fisura/merma
                                                                </p>
                                                            )}
                                                            {pedido.resultadoEntrega.nota && (
                                                                <p className="text-slate-500 italic text-[11px]">
                                                                    "{pedido.resultadoEntrega.nota}"
                                                                </p>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Botón de Acción Principal */}
                                                <div className="pt-2">
                                                    {!esCompletado ? (
                                                        <button
                                                            onClick={() => abrirModalCompletar(pedido)}
                                                            className="w-full py-3 px-4 rounded-2xl text-xs sm:text-sm font-black text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 transition shadow-md shadow-emerald-600/20 active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2"
                                                        >
                                                            <CheckCircle2 className="w-4 h-4" />
                                                            <span>Registrar Entrega y Canje</span>
                                                        </button>
                                                    ) : (
                                                        <div className="flex items-center justify-between pt-1">
                                                            <span className="text-xs text-emerald-700 font-bold flex items-center gap-1">
                                                                <Check className="w-4 h-4 text-emerald-600" />
                                                                Entregado conforme
                                                            </span>
                                                            <button
                                                                onClick={() => handleRevertirEntrega(pedido.id)}
                                                                className="text-xs text-slate-400 hover:text-slate-700 underline font-medium cursor-pointer"
                                                            >
                                                                Revertir estado
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    {/* COLUMNA DERECHA (4 columnas): Panel de Control de Ruta y Datos del Vehículo */}
                    <div className="lg:col-span-4 space-y-5">
                        {/* Tarjeta de Ficha de Unidad y Tripulación */}
                        <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
                            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                                <div className="flex items-center gap-2">
                                    <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0 border border-sky-200">
                                        <Truck className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-black text-slate-900 tracking-tight">
                                            Unidad 01 - Chimbote
                                        </h3>
                                        <p className="text-[11px] text-slate-500 font-medium">
                                            Toyota Hilux 4x4 (Placa H1Z-820)
                                        </p>
                                    </div>
                                </div>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    Operativa
                                </span>
                            </div>

                            <div className="space-y-2.5 text-xs">
                                <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200/70">
                                    <span className="text-slate-500 font-medium">Chofer Principal:</span>
                                    <strong className="text-slate-900 font-bold">Marcos Benites (A-IIb)</strong>
                                </div>
                                <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200/70">
                                    <span className="text-slate-500 font-medium">Copiloto / Reparto:</span>
                                    <strong className="text-slate-900 font-bold">Luis Gómez</strong>
                                </div>
                                <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200/70">
                                    <span className="text-slate-500 font-medium">Turno Asignado:</span>
                                    <strong className="text-sky-700 font-bold uppercase">{turnoSeleccionado}</strong>
                                </div>
                                <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200/70">
                                    <span className="text-slate-500 font-medium">Capacidad de Tolva:</span>
                                    <strong className="text-slate-900 font-bold">120 Bidones 20L</strong>
                                </div>
                            </div>

                            {/* Botón para abrir Hoja de Liquidación */}
                            <button
                                onClick={() => setMostrarLiquidacion(true)}
                                className="w-full py-3 px-4 rounded-2xl text-xs font-black text-slate-900 bg-gradient-to-r from-sky-100 via-sky-50 to-sky-100 hover:from-sky-200 hover:to-sky-100 border border-sky-300/80 transition flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
                            >
                                <Receipt className="w-4 h-4 text-sky-700" />
                                <span>Ver Hoja de Liquidación de Turno</span>
                            </button>
                        </div>

                        {/* Tarjeta de Itinerario de Paradas del Día */}
                        <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
                            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                                <div className="flex items-center gap-2">
                                    <Compass className="w-4 h-4 text-sky-600" />
                                    <h3 className="text-sm font-black text-slate-900 tracking-tight">
                                        Secuencia del Itinerario
                                    </h3>
                                </div>
                                <span className="text-[11px] text-slate-400 font-bold">
                                    {entregasCompletadas}/{totalEntregas} listos
                                </span>
                            </div>

                            {/* Lista de paradas en orden */}
                            <div className="space-y-2 max-h-72 overflow-y-auto pr-1 text-xs">
                                {pedidos.map((p, i) => (
                                    <div
                                        key={p.id}
                                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition ${
                                            p.estado === 'completado'
                                                ? 'bg-emerald-50/50 border-emerald-200/70 text-slate-700'
                                                : 'bg-slate-50 border-slate-200/80 text-slate-900'
                                        }`}
                                    >
                                        <div className="flex items-center gap-2 min-w-0">
                                            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${
                                                p.estado === 'completado' ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                                            }`}>
                                                {p.estado === 'completado' ? '✓' : i + 1}
                                            </span>
                                            <div className="min-w-0">
                                                <p className="font-bold truncate">{p.negocio}</p>
                                                <p className="text-[10px] text-slate-400 truncate">{p.direccion}</p>
                                            </div>
                                        </div>
                                        <span className="text-[11px] font-mono font-bold text-sky-700 shrink-0">
                                            {p.entregarLlenos} u.
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Central de Operaciones / Soporte de Planta */}
                        <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-3xl p-5 sm:p-6 shadow-md space-y-3">
                            <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center shrink-0 border border-sky-400/30">
                                    <Phone className="w-4 h-4" />
                                </div>
                                <div>
                                    <h4 className="text-sm font-black text-white">Central de Operaciones</h4>
                                    <p className="text-[11px] text-slate-300">Asistencia mecánica y desvíos</p>
                                </div>
                            </div>
                            <p className="text-xs text-slate-300 leading-relaxed">
                                Si tienes algún problema con un cliente o requieres recarga extra de bidones en ruta, comunícate de inmediato.
                            </p>
                            <a
                                href="tel:943000000"
                                className="w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition text-center shadow-xs"
                            >
                                <Phone className="w-3.5 h-3.5" />
                                <span>Llamar a Planta (943 000 000)</span>
                            </a>
                        </div>
                    </div>
                </div>

            {/* ========================================================
                MODAL 1: CONFIRMAR ENTREGA Y CANJE DE ENVASES
            ======================================================== */}
            {pedidoModal && (
                <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto space-y-4">
                        {/* Cabecera del Modal */}
                        <div className="flex items-start justify-between pb-3 border-b border-slate-100">
                            <div>
                                <span className="text-[10px] font-black uppercase tracking-wider text-sky-700 block">
                                    REGISTRAR ENTREGA EN DESTINO
                                </span>
                                <h3 className="text-lg font-black text-slate-900 tracking-tight leading-tight mt-0.5">
                                    {pedidoModal.negocio}
                                </h3>
                                <p className="text-xs text-slate-500 truncate mt-0.5">
                                    {pedidoModal.direccion} · Contacto: {pedidoModal.contacto}
                                </p>
                            </div>
                            <button
                                onClick={() => setPedidoModal(null)}
                                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleConfirmarEntrega} className="space-y-4">
                            {/* Resumen de Llenos a entregar */}
                            <div className="p-3.5 rounded-2xl bg-sky-50/80 border border-sky-200/80 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                                        <Droplets className="w-5 h-5 text-sky-600" />
                                    </div>
                                    <div>
                                        <span className="text-[10px] font-bold text-sky-800 uppercase block">
                                            Bidones Llenos Entregados:
                                        </span>
                                        <strong className="text-base font-black text-slate-900">
                                            {pedidoModal.entregarLlenos} Bidones de 20L
                                        </strong>
                                    </div>
                                </div>
                                <span className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                                    <Check className="w-4 h-4 stroke-[3]" />
                                </span>
                            </div>

                            {/* Contador de Envases Vacíos Recibidos (Canje 1x1) */}
                            <div>
                                <label className="text-xs font-bold text-slate-800 block mb-1.5">
                                    Envases Vacíos Recibidos (Canje 1x1)
                                </label>
                                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200">
                                    <button
                                        type="button"
                                        onClick={() => setVaciosRecogidos((prev) => Math.max(0, prev - 1))}
                                        className="w-11 h-11 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 flex items-center justify-center font-black text-lg transition shadow-2xs active:scale-95 cursor-pointer"
                                    >
                                        <Minus className="w-4 h-4" />
                                    </button>
                                    <div className="text-center">
                                        <span className="text-2xl font-black text-slate-900">
                                            {vaciosRecogidos}
                                        </span>
                                        <span className="text-[11px] text-slate-500 font-medium block">
                                            Esperados: {pedidoModal.recogerVaciosEsperados} envases
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setVaciosRecogidos((prev) => prev + 1)}
                                        className="w-11 h-11 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 flex items-center justify-center font-black text-lg transition shadow-2xs active:scale-95 cursor-pointer"
                                    >
                                        <Plus className="w-4 h-4" />
                                    </button>
                                </div>
                                {vaciosRecogidos < pedidoModal.recogerVaciosEsperados && (
                                    <p className="text-[11px] text-amber-700 font-medium mt-1.5 flex items-center gap-1.5 bg-amber-50 p-2.5 rounded-xl border border-amber-200">
                                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                                        <span>Faltan {pedidoModal.recogerVaciosEsperados - vaciosRecogidos} envase(s). Se registrará como deuda de envase en la cuenta del cliente.</span>
                                    </p>
                                )}
                            </div>

                            {/* Contador de Bidones Dañados / Rotos */}
                            <div>
                                <label className="text-xs font-bold text-slate-800 block mb-1.5">
                                    ¿Envases con fisuras o rajaduras (Merma)?
                                </label>
                                <div className="flex items-center justify-between p-2.5 rounded-2xl bg-slate-50 border border-slate-200">
                                    <button
                                        type="button"
                                        onClick={() => setRotosReportados((prev) => Math.max(0, prev - 1))}
                                        className="w-9 h-9 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center font-black transition active:scale-95 cursor-pointer"
                                    >
                                        <Minus className="w-3.5 h-3.5" />
                                    </button>
                                    <div className="text-center">
                                        <span className={`text-base font-black ${rotosReportados > 0 ? 'text-rose-600' : 'text-slate-700'}`}>
                                            {rotosReportados} {rotosReportados === 1 ? 'dañado' : 'dañados'}
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setRotosReportados((prev) => prev + 1)}
                                        className="w-9 h-9 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center font-black transition active:scale-95 cursor-pointer"
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>

                            {/* Cobro en Efectivo con Calculadora de Vuelto */}
                            {pedidoModal.tipoCobro === 'EFECTIVO' ? (
                                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200/90 space-y-3">
                                    <label className="flex items-start gap-2.5 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={efectivoConfirmado}
                                            onChange={(e) => setEfectivoConfirmado(e.target.checked)}
                                            className="mt-0.5 rounded border-amber-400 text-amber-600 focus:ring-amber-500 h-4 w-4 bg-white"
                                        />
                                        <div className="text-xs leading-snug">
                                            <span className="font-black text-amber-900 block text-sm">
                                                He cobrado S/ {pedidoModal.montoCobro.toFixed(2)} en EFECTIVO
                                            </span>
                                            <span className="text-amber-800 text-[11px]">
                                                Este dinero ingresa al total para rendir cuentas en Caja de Planta.
                                            </span>
                                        </div>
                                    </label>

                                    <div className="pt-2 border-t border-amber-200/80 flex items-center justify-between gap-3 text-xs">
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-slate-600 font-medium">Cliente paga con S/:</span>
                                            <input
                                                type="number"
                                                value={montoRecibidoCliente}
                                                onChange={(e) => setMontoRecibidoCliente(e.target.value)}
                                                placeholder={pedidoModal.montoCobro.toFixed(0)}
                                                className="w-24 px-2.5 py-1.5 rounded-lg bg-white border border-amber-300 text-slate-900 font-bold text-xs text-right focus:outline-hidden"
                                            />
                                        </div>
                                        {montoRecibidoCliente && (
                                            <div className="text-right">
                                                <span className="text-[10px] text-slate-500 block">Vuelto a entregar:</span>
                                                <strong className="text-emerald-700 font-black text-base">
                                                    S/ {vueltoCalculado.toFixed(2)}
                                                </strong>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-3">
                                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                                    <div>
                                        <strong className="block font-bold">Pago Verificado por Yape</strong>
                                        <span className="text-[11px] text-emerald-800">
                                            El abono de S/ {pedidoModal.montoCobro.toFixed(2)} fue validado en Planta Central. NO solicitar dinero en efectivo.
                                        </span>
                                    </div>
                                </div>
                            )}

                            {/* Observación de Entrega */}
                            <div>
                                <label className="text-xs font-bold text-slate-700 block mb-1">
                                    Nota u Observación (opcional)
                                </label>
                                <input
                                    type="text"
                                    value={notaEntrega}
                                    onChange={(e) => setNotaEntrega(e.target.value)}
                                    placeholder="Ej: Dejado en almacén, recibió encargado..."
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-sky-500"
                                />
                                <div className="flex items-center gap-1.5 mt-2 flex-wrap text-[11px]">
                                    {[
                                        'Dejado en almacén',
                                        'Recibió encargado',
                                        'Cambio exacto',
                                        'Recepción primer piso'
                                    ].map((chip) => (
                                        <button
                                            key={chip}
                                            type="button"
                                            onClick={() => setNotaEntrega(chip)}
                                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition font-medium cursor-pointer"
                                        >
                                            + {chip}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Botones del Modal */}
                            <div className="pt-2 flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setPedidoModal(null)}
                                    className="flex-1 py-3 px-4 rounded-2xl text-xs font-bold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={pedidoModal.tipoCobro === 'EFECTIVO' && !efectivoConfirmado}
                                    className="flex-2 py-3 px-4 rounded-2xl text-xs sm:text-sm font-black text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed transition shadow-md shadow-emerald-600/20 cursor-pointer"
                                >
                                    Confirmar y Guardar 🚚
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ========================================================
                MODAL 2: HOJA DE LIQUIDACIÓN DE RUTA (FIN DE TURNO)
            ======================================================== */}
            {mostrarLiquidacion && (
                <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto space-y-5">
                        <div className="flex items-start justify-between pb-3 border-b border-slate-100">
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <Receipt className="w-5 h-5 text-sky-600" />
                                    <span className="text-[10px] font-black uppercase tracking-wider text-sky-700">
                                        STARLIFE OPERACIONES
                                    </span>
                                </div>
                                <h3 className="text-xl font-black text-slate-900 tracking-tight">
                                    Hoja de Liquidación de Ruta
                                </h3>
                                <p className="text-xs text-slate-500">
                                    Unidad 01 · Chofer: Marcos B. · {new Date().toLocaleDateString('es-PE')}
                                </p>
                            </div>
                            <button
                                onClick={() => setMostrarLiquidacion(false)}
                                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Tarjeta destacada de Efectivo a rendir en Caja */}
                        <div className="p-5 rounded-3xl bg-gradient-to-r from-amber-50 via-amber-100/50 to-amber-50 border border-amber-200/90 text-center">
                            <span className="text-xs font-bold text-amber-800 uppercase tracking-wider block">
                                Total Efectivo a Rendir en Caja de Planta
                            </span>
                            <p className="text-3xl sm:text-4xl font-black text-amber-900 my-1 tracking-tight">
                                S/ {efectivoCobradoEnMano.toFixed(2)}
                            </p>
                            <span className="text-xs text-amber-700 font-medium">
                                Recaudado de {pedidos.filter((p) => p.estado === 'completado' && p.tipoCobro === 'EFECTIVO').length} pedidos pagados contraentrega
                            </span>
                        </div>

                        {/* Balance de envases en tolva de camioneta */}
                        <div className="grid grid-cols-2 gap-3 text-xs">
                            <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200/80">
                                <span className="text-[10px] text-sky-700 font-bold uppercase block">
                                    Llenos Entregados
                                </span>
                                <strong className="text-2xl font-black text-slate-900 block mt-0.5">
                                    {bidonesLlenosEntregados} bidones
                                </strong>
                                <span className="text-xs text-slate-500 mt-0.5 block">
                                    Quedan {bidonesLlenosPendientes} en tolva
                                </span>
                            </div>

                            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200/80">
                                <span className="text-[10px] text-emerald-700 font-bold uppercase block">
                                    Vacíos a Descargar
                                </span>
                                <strong className="text-2xl font-black text-slate-900 block mt-0.5">
                                    {vaciosRecogidosTotal} bidones
                                </strong>
                                <span className="text-xs text-slate-500 mt-0.5 block">
                                    {vaciosRotosTotal > 0 ? `${vaciosRotosTotal} con daño para merma` : '100% operativos'}
                                </span>
                            </div>
                        </div>

                        {/* Resumen detallado de paradas */}
                        <div>
                            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                                Detalle de Entregas Realizadas ({entregasCompletadas})
                            </h4>
                            <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                                {pedidos
                                    .filter((p) => p.estado === 'completado')
                                    .map((p) => (
                                        <div
                                            key={p.id}
                                            className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs"
                                        >
                                            <div className="min-w-0 pr-3">
                                                <p className="font-bold text-slate-900 truncate">{p.negocio}</p>
                                                <p className="text-[11px] text-slate-500">
                                                    {p.entregarLlenos} llenos · {p.resultadoEntrega?.vaciosRecogidos || p.recogerVaciosEsperados} vacíos · {p.resultadoEntrega?.horaCompletado}
                                                </p>
                                            </div>
                                            <div className="text-right shrink-0">
                                                <span className={`text-xs font-black ${p.tipoCobro === 'EFECTIVO' ? 'text-amber-800' : 'text-emerald-800'}`}>
                                                    S/ {p.montoCobro.toFixed(2)}
                                                </span>
                                                <span className="block text-[10px] text-slate-400 font-medium">
                                                    {p.tipoCobro}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                            </div>
                        </div>

                        {/* Acciones de Liquidación */}
                        <div className="pt-2 flex gap-3">
                            <button
                                type="button"
                                onClick={handleCopiarLiquidacion}
                                className="flex-1 py-3 px-4 rounded-2xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 transition flex items-center justify-center gap-2 cursor-pointer"
                            >
                                <Copy className="w-4 h-4" />
                                <span>{copiadoLiquidacion ? '¡Copiado para WhatsApp!' : 'Copiar para WhatsApp'}</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setMostrarLiquidacion(false)}
                                className="flex-1 py-3 px-4 rounded-2xl text-xs font-black text-white bg-sky-600 hover:bg-sky-500 transition shadow-md shadow-sky-600/20 cursor-pointer text-center"
                            >
                                Cerrar Hoja
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
