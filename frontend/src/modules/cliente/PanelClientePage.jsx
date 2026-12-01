import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
    Phone,
    MessageSquare,
    Clock,
    MapPin,
    Package,
    HelpCircle,
    CheckCircle2,
    AlertCircle,
    ArrowRight,
    Upload
} from 'lucide-react';
import { getResumenPanelApi } from '../../api/pedidos.api';
import { useAuth } from '../../context/AuthContext';
import { useClienteData } from '../../context/ClienteDataContext';
import DetallePedidoDrawer from '../../components/DetallePedidoDrawer';
import {
    sanitizarUsuario,
    TARIFAS_STARLIFE,
    normalizarTarifasBackend,
    calcularCotizacionCliente
} from '../../utils/clienteUtils';

const MESES_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/* Analizador universal de fechas (ISO 8601, Date, timestamps y cadenas textuales en español) */
function parsearFechaUniversal(fechaRaw) {
    if (!fechaRaw) return null;
    if (fechaRaw instanceof Date && !isNaN(fechaRaw.getTime())) return fechaRaw;

    const str = String(fechaRaw).trim();
    if (!str) return null;

    // Caso "hoy..." o "ayer..."
    if (/^hoy/i.test(str)) {
        const d = new Date();
        const timeMatch = str.match(/(\d{1,2}):(\d{2})/);
        if (timeMatch) d.setHours(parseInt(timeMatch[1], 10), parseInt(timeMatch[2], 10), 0, 0);
        return d;
    }
    if (/^ayer/i.test(str)) {
        const d = new Date();
        d.setDate(d.getDate() - 1);
        const timeMatch = str.match(/(\d{1,2}):(\d{2})/);
        if (timeMatch) d.setHours(parseInt(timeMatch[1], 10), parseInt(timeMatch[2], 10), 0, 0);
        return d;
    }

    // Caso ISO 8601 o fecha estándar (e.g. 2026-09-10T10:00:00.000Z o 2026-09-10)
    const isoDate = new Date(str);
    if (!isNaN(isoDate.getTime()) && str.includes('-')) {
        return isoDate;
    }

    // Formato legado español: "19 sep" o "19 sep 2026"
    const match = str.match(/(\d{1,2})\s+([a-záéíóúñ]{3,4})(?:\s+(\d{4}))?(?:,\s*(\d{1,2}):(\d{2}))?/i);
    if (match) {
        const dia = parseInt(match[1], 10);
        const mesIdx = MESES_ES.indexOf(match[2].toLowerCase().slice(0, 3));
        const anio = match[3] ? parseInt(match[3], 10) : new Date().getFullYear();
        const hora = match[4] ? parseInt(match[4], 10) : 12;
        const minuto = match[5] ? parseInt(match[5], 10) : 0;
        if (mesIdx !== -1) {
            return new Date(anio, mesIdx, dia, hora, minuto);
        }
    }

    return null;
}

/* Formato limpio para la tabla: "10 sep" si es del año actual; "15 nov 2025" si es de otro año */
function formatearFechaTabla(fechaRaw) {
    if (!fechaRaw) return '—';
    const d = parsearFechaUniversal(fechaRaw);
    if (!d) return String(fechaRaw);

    const hoy = new Date();
    if (d.toDateString() === hoy.toDateString()) return 'Hoy';
    const ayer = new Date();
    ayer.setDate(hoy.getDate() - 1);
    if (d.toDateString() === ayer.toDateString()) return 'Ayer';

    const dia = d.getDate();
    const mes = MESES_ES[d.getMonth()];
    const anio = d.getFullYear();
    const anioActual = hoy.getFullYear();

    if (anio === anioActual) {
        return `${dia} ${mes}`;
    }
    return `${dia} ${mes} ${anio}`;
}

/* Formato gramatical correcto: "Registrado hoy", "Registrado ayer" o "Registrado el 29 nov" */
function formatearFraseRegistro(fechaRaw) {
    const fechaTexto = formatearFechaTabla(fechaRaw);
    if (fechaTexto === 'Hoy' || fechaTexto === 'Ayer') {
        return `Registrado ${fechaTexto.toLowerCase()}`;
    }
    if (fechaTexto === '—') return 'Fecha por confirmar';
    return `Registrado el ${fechaTexto}`;
}

/* Formato descriptivo para la banda y cabeceras: "Hoy, 10:55", "Ayer, 16:30" o "10 sep, 10:00" */
function formatearFechaBanda(fechaRaw) {
    if (!fechaRaw) return 'reciente';
    const d = parsearFechaUniversal(fechaRaw);
    if (!d) return String(fechaRaw);

    const pad = (n) => String(n).padStart(2, '0');
    const horas = pad(d.getHours());
    const mins = pad(d.getMinutes());
    const dia = d.getDate();
    const mes = MESES_ES[d.getMonth()];

    const hoy = new Date();
    if (d.toDateString() === hoy.toDateString()) {
        return `Hoy, ${horas}:${mins}`;
    }
    const ayer = new Date();
    ayer.setDate(hoy.getDate() - 1);
    if (d.toDateString() === ayer.toDateString()) {
        return `Ayer, ${horas}:${mins}`;
    }

    return `${dia} ${mes}, ${horas}:${mins}`;
}

/* Extrae timestamp numérico para ordenar pedidos de forma descendente */
function obtenerTimestampPedido(pedido) {
    if (!pedido || !pedido.fecha) return 0;
    const d = parsearFechaUniversal(pedido.fecha);
    return d ? d.getTime() : 0;
}

/* Normaliza el estado al modelo formal:
   "pago_por_validar" | "por_coordinar" | "programada" | "en_camino" | "entregado" */
function normalizarEstado(estadoRaw) {
    if (!estadoRaw) return 'pago_por_validar';
    const e = String(estadoRaw).toLowerCase().trim();
    if (e === 'pago_por_validar' || e === 'por validar' || e === 'en validación' || e.includes('valid')) {
        return 'pago_por_validar';
    }
    if (e === 'por_coordinar' || e === 'por coordinar' || e.includes('coordinar')) {
        return 'por_coordinar';
    }
    if (e === 'programada' || e.includes('programad')) {
        return 'programada';
    }
    if (e === 'en_camino' || e === 'en camino' || e.includes('camino') || e.includes('ruta')) {
        return 'en_camino';
    }
    if (e === 'entregado' || e.includes('entregad')) {
        return 'entregado';
    }
    if (e === 'cancelado' || e.includes('cancelad')) {
        return 'cancelado';
    }
    return 'pago_por_validar';
}

function WhatsAppIcon({ className = "w-5 h-5", ...props }) {
    return (
        <svg
            className={className}
            viewBox="0 0 24 24"
            fill="currentColor"
            {...props}
        >
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
        </svg>
    );
}

/* Detecta con precisión el canal y reglas del método de pago exacto */
function detectarMetodoPagoExacto(pedido) {
    if (!pedido) {
        return {
            clave: 'yape',
            nombre: 'Yape',
            esEfectivo: false,
            instruccion: 'captura',
            textoTitular: 'Falta validar tu pago por Yape',
            textoExplicacion: 'Envía la captura de tu Yape por WhatsApp. La planta validará tu pago y confirmará la entrega.',
            textoBoton: 'Enviar captura de Yape',
            textoAyuda: 'Si ya la enviaste, no tienes que hacer nada más.'
        };
    }
    const raw = String(pedido.metodo_pago || pedido.metodoPago || '').toLowerCase().trim();
    if (raw.includes('efectivo')) {
        return {
            clave: 'efectivo',
            nombre: 'Efectivo contra entrega',
            esEfectivo: true,
            instruccion: 'efectivo',
            textoTitular: 'Pedido registrado · Coordinando entrega',
            textoExplicacion: 'Pagarás en efectivo al repartidor al recibir tus bidones. La planta programará tu entrega.',
            textoBoton: 'Coordinar entrega por WhatsApp',
            textoAyuda: 'O espera la programación automática en ruta.'
        };
    }
    if (raw.includes('plin')) {
        return {
            clave: 'plin',
            nombre: 'Plin',
            esEfectivo: false,
            instruccion: 'captura',
            textoTitular: 'Falta validar tu pago por Plin',
            textoExplicacion: 'Envía la captura de tu Plin por WhatsApp. La planta validará tu pago y confirmará la entrega.',
            textoBoton: 'Enviar captura de Plin',
            textoAyuda: 'Si ya la enviaste, no tienes que hacer nada más.'
        };
    }
    if (raw.includes('yape')) {
        return {
            clave: 'yape',
            nombre: 'Yape',
            esEfectivo: false,
            instruccion: 'captura',
            textoTitular: 'Falta validar tu pago por Yape',
            textoExplicacion: 'Envía la captura de tu Yape por WhatsApp. La planta validará tu pago y confirmará la entrega.',
            textoBoton: 'Enviar captura de Yape',
            textoAyuda: 'Si ya la enviaste, no tienes que hacer nada más.'
        };
    }
    if (raw.includes('transfer') || raw.includes('bcp') || raw.includes('bbva') || raw.includes('interbank')) {
        return {
            clave: 'transferencia',
            nombre: 'Transferencia bancaria',
            esEfectivo: false,
            instruccion: 'captura',
            textoTitular: 'Falta validar tu transferencia',
            textoExplicacion: 'Envía la constancia de tu transferencia por WhatsApp. La planta validará tu pago y confirmará la entrega.',
            textoBoton: 'Enviar constancia de transferencia',
            textoAyuda: 'Si ya la enviaste, no tienes que hacer nada más.'
        };
    }
    if (raw.includes('tarjeta')) {
        return {
            clave: 'tarjeta',
            nombre: 'Tarjeta de débito/crédito',
            esEfectivo: false,
            instruccion: 'procesado',
            textoTitular: 'Pago procesado',
            textoExplicacion: 'Tu pago con tarjeta fue aprobado.',
            textoBoton: null,
            textoAyuda: null
        };
    }
    return {
        clave: 'yape',
        nombre: 'Yape',
        esEfectivo: false,
        instruccion: 'captura',
        textoTitular: 'Falta validar tu pago por Yape',
        textoExplicacion: 'Envía la captura de tu Yape por WhatsApp. La planta validará tu pago y confirmará la entrega.',
        textoBoton: 'Enviar captura de Yape',
        textoAyuda: 'Si ya la enviaste, no tienes que hacer nada más.'
    };
}

/* Normaliza el método de pago general */
function normalizarMetodoPago(pedido) {
    if (!pedido) return 'yape_transferencia';
    const raw = String(pedido.metodo_pago || pedido.metodoPago || '').toLowerCase().trim();
    if (raw.includes('efectivo')) return 'efectivo';
    return 'yape_transferencia';
}

/* Titular contextual en la banda según estado y método de pago */
function textoTitularEstado(estadoNorm, pedido) {
    const metodoInfo = detectarMetodoPagoExacto(pedido);
    if (metodoInfo.esEfectivo) {
        switch (estadoNorm) {
            case 'pago_por_validar':
            case 'por_coordinar':
                return 'Pedido registrado · Coordinando entrega';
            case 'programada':
                return 'Entrega programada';
            case 'en_camino':
                return 'Tu pedido va en camino';
            default:
                return 'Pedido registrado';
        }
    }
    const estadoPagoBD = pedido?.estadoPago || 'Pendiente';
    const tieneComprobante = Boolean(pedido?.voucherUrl || pedido?.codigoOperacion);

    switch (estadoNorm) {
        case 'pago_por_validar':
            if (estadoPagoBD === 'Rechazado') return 'Comprobante rechazado';
            if (tieneComprobante) return 'Validando tu pago';
            return metodoInfo.textoTitular;
        case 'por_coordinar':
            return 'Pago validado';
        case 'programada':
            return 'Entrega programada';
        case 'en_camino':
            return 'Tu pedido va en camino';
        default:
            return 'Falta validar tu pago';
    }
}

/* Explicación del estado debajo del titular */
function textoExplicacionEstado(estadoNorm, pedido) {
    const metodoInfo = detectarMetodoPagoExacto(pedido);
    if (metodoInfo.esEfectivo) {
        switch (estadoNorm) {
            case 'pago_por_validar':
            case 'por_coordinar':
                return 'Pagarás en efectivo al repartidor al recibir tus bidones. La planta programará tu entrega.';
            case 'programada':
                return 'Tu pedido está agendado en la hoja de ruta. Pagarás en efectivo al chofer al momento de la entrega.';
            case 'en_camino':
                return 'El repartidor está en ruta a tu local. Ten listo el efectivo para recibir tu pedido.';
            default:
                return null;
        }
    }
    const estadoPagoBD = pedido?.estadoPago || 'Pendiente';
    const tieneComprobante = Boolean(pedido?.voucherUrl || pedido?.codigoOperacion);

    switch (estadoNorm) {
        case 'pago_por_validar':
            if (estadoPagoBD === 'Rechazado') {
                return 'Caja observó el comprobante anterior. Revisa el código o sube una nueva captura para programar tu reparto.';
            }
            if (tieneComprobante) {
                return pedido?.codigoOperacion
                    ? `Recibimos la operación #${pedido.codigoOperacion}. Caja verificará el abono para programar el despacho.`
                    : 'Recibimos tu captura de pago. Caja verificará el abono para programar el despacho.';
            }
            return 'Sube tu captura o código de operación aquí para que Caja valide tu pago y programe la entrega.';
        case 'por_coordinar':
            return 'Tu pago ya fue acreditado. La planta programará tu entrega en su próxima hoja de ruta.';
        case 'programada':
            return 'Tu pedido ya está programado dentro de un rango horario aproximado. La planta se comunicará contigo cuando estemos por llegar.';
        case 'en_camino':
        default:
            return null;
    }
}

export default function PanelClientePage() {
    const navigate = useNavigate();
    const location = useLocation();
    const { token, user } = useAuth();
    const clienteData = useClienteData();

    const resumenCache = clienteData?.resumenPanel || null;
    const pedidoRecienCreado = location.state?.pedidoRecienCreado || null;

    const [pedidos, setPedidos] = useState([]);
    const [pedidoSeleccionado, setPedidoSeleccionado] = useState(null);
    const [cantidadRecompraLocal, setCantidadRecompraLocal] = useState(null);

    // Fallback local únicamente cuando se monte fuera de ClienteDataProvider
    const [fallbackResumen, setFallbackResumen] = useState(null);
    const [cargandoFallback, setCargandoFallback] = useState(false);

    const resumenActual = clienteData ? resumenCache : fallbackResumen;

    // Si navegó desde FormularioPedidoPage con el pedido recién creado, hidratar al instante
    useEffect(() => {
        if (location.state?.pedidoRecienCreado) {
            const creado = location.state.pedidoRecienCreado;
            if (clienteData?.registrarPedidoCreadoLocal) {
                clienteData.registrarPedidoCreadoLocal(creado);
            } else {
                setFallbackResumen((prev) => ({
                    pedidoActivo: creado,
                    otrosPedidosCount: prev?.otrosPedidosCount || 0,
                    historial: prev?.historial || [],
                    tarifas: prev?.tarifas || TARIFAS_STARLIFE,
                    saldoBonificacion: prev?.saldoBonificacion ?? 0
                }));
            }
            navigate(location.pathname, { replace: true, state: null });
        }
    }, [location.state, location.pathname, navigate, clienteData]);

    const cargarDesdeApi = async (tokenAuth, { force = false } = {}) => {
        const t = tokenAuth || token;
        if (!t) return;
        if (clienteData?.cargarResumenPanel) {
            await clienteData.cargarResumenPanel({ force });
            return;
        }
        setCargandoFallback(true);
        try {
            const res = await getResumenPanelApi(t, { limit: 10 });
            const d = res?.data;
            if (d) {
                setFallbackResumen({
                    pedidoActivo: d.pedidoActivo || null,
                    otrosPedidosCount: Number(d.otrosPedidosEnCursoCount || 0),
                    historial: Array.isArray(d.historial) ? d.historial : [],
                    tarifas: d.tarifas ? normalizarTarifasBackend(d.tarifas) : TARIFAS_STARLIFE,
                    saldoBonificacion: Number(d.saldoRecargasBonificacion ?? 0)
                });
            }
        } catch (error) {
            console.error('[API Pedidos] Error cargando resumen del panel:', error);
            setFallbackResumen((prev) => prev || {
                pedidoActivo: null,
                otrosPedidosCount: 0,
                historial: [],
                tarifas: TARIFAS_STARLIFE,
                saldoBonificacion: 0
            });
        } finally {
            setCargandoFallback(false);
        }
    };

    useEffect(() => {
        if (!token) return;
        cargarDesdeApi(token);
        if (clienteData?.cargarResumenPanel) return undefined;

        const handleActualizacion = () => {
            if (token) cargarDesdeApi(token, { force: true });
        };
        window.addEventListener('starlife_pedidos_updated', handleActualizacion);
        return () => window.removeEventListener('starlife_pedidos_updated', handleActualizacion);
    }, [token]);

    const pedidoActivoBackend = pedidoRecienCreado || (resumenActual ? resumenActual.pedidoActivo : undefined);
    const otrosPedidosCountBackend = resumenActual ? resumenActual.otrosPedidosCount : 0;
    const pedidosHistorialBackend = resumenActual ? resumenActual.historial : (pedidoRecienCreado ? [] : null);
    const tarifasBackend = resumenActual?.tarifas || TARIFAS_STARLIFE;
    const saldoBonificacion = resumenActual
        ? resumenActual.saldoBonificacion
        : (clienteData?.saldoBonificacionCompartido ?? Number(user?.cliente?.saldo_recargas_bonificacion || 0));

    const cantidadRecompra = useMemo(() => {
        if (cantidadRecompraLocal !== null) return cantidadRecompraLocal;
        const lista = pedidosHistorialBackend || [];
        const entregado = lista.find((p) => normalizarEstado(p.estado) === 'entregado');
        const ref = entregado || lista[0] || (pedidoActivoBackend !== undefined ? pedidoActivoBackend : null);
        return ref && typeof ref.cantidad === 'number' && ref.cantidad >= 5 ? ref.cantidad : 5;
    }, [cantidadRecompraLocal, pedidosHistorialBackend, pedidoActivoBackend]);
    const setCantidadRecompra = setCantidadRecompraLocal;
    const cargandoApi = clienteData ? clienteData.cargandoResumen : cargandoFallback;

    const usuarioSanitizado = sanitizarUsuario(user);

    // Fallbacks para datos locales en caso de desconexión
    const pedidosEnCursoFallback = useMemo(() => {
        return pedidos.filter((p) => normalizarEstado(p.estado) !== 'entregado');
    }, [pedidos]);

    const pedidoActivoFallback = useMemo(() => {
        if (pedidosEnCursoFallback.length === 0) return null;
        const ordenados = [...pedidosEnCursoFallback].sort((a, b) => {
            const estA = normalizarEstado(a.estado);
            const estB = normalizarEstado(b.estado);

            if (estA === 'en_camino' && estB !== 'en_camino') return -1;
            if (estB === 'en_camino' && estA !== 'en_camino') return 1;

            if (estA === 'programada' && estB !== 'programada') return -1;
            if (estB === 'programada' && estA !== 'programada') return 1;

            return 0;
        });
        return ordenados[0];
    }, [pedidosEnCursoFallback]);

    const otrosPedidosEnCursoCountFallback = pedidosEnCursoFallback.length > 1 ? pedidosEnCursoFallback.length - 1 : 0;

    // Resuelve pedido activo desde API (si ya respondió) o fallback local
    const pedidoActivo = pedidoActivoBackend !== undefined ? pedidoActivoBackend : pedidoActivoFallback;
    const otrosPedidosEnCursoCount = pedidoActivoBackend !== undefined ? otrosPedidosCountBackend : otrosPedidosEnCursoCountFallback;

    const pedidosHistorialFallback = useMemo(() => {
        return [...pedidos]
            .sort((a, b) => obtenerTimestampPedido(b) - obtenerTimestampPedido(a))
            .slice(0, 5);
    }, [pedidos]);

    // Incluye tanto pedidos en curso (incluyendo el activo principal) como entregados recientes, sin duplicar
    const pedidosHistorial = useMemo(() => {
        if (pedidosHistorialBackend === null) return pedidosHistorialFallback;
        const mapa = new Map();
        if (pedidoActivo) {
            mapa.set(pedidoActivo.id_pedido || pedidoActivo.id, pedidoActivo);
        }
        for (const p of pedidosHistorialBackend) {
            const key = p.id_pedido || p.id;
            if (!mapa.has(key)) mapa.set(key, p);
        }
        return Array.from(mapa.values())
            .sort((a, b) => obtenerTimestampPedido(b) - obtenerTimestampPedido(a))
            .slice(0, 5);
    }, [pedidosHistorialBackend, pedidosHistorialFallback, pedidoActivo]);
    const cargandoPanelInicial = Boolean(token) && pedidoActivoBackend === undefined && cargandoApi;

    const esClienteNuevo = useMemo(() => {
        if (cargandoPanelInicial) return false;
        return !pedidoActivo && (!pedidosHistorial || pedidosHistorial.length === 0);
    }, [cargandoPanelInicial, pedidoActivo, pedidosHistorial]);


    // Navegación de recompra
    const handleReordenar = (cantidad) => {
        navigate('/cliente/nuevo-pedido', { state: { cantidad } });
    };

    const scrollToTabla = () => {
        const el = document.getElementById('pedidos-recientes');
        if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
        }
    };

    // Configuración dinámica del Stepper según método de pago y estado
    const stepperConfig = useMemo(() => {
        if (!pedidoActivo) return null;
        const estadoNorm = normalizarEstado(pedidoActivo.estado);
        const metodoNorm = normalizarMetodoPago(pedidoActivo);
        const esEfectivo = metodoNorm === 'efectivo';

        if (esEfectivo) {
            // 3 pasos para efectivo (se omite 'Pago validado')
            const pasos = [
                { titulo: 'Pedido enviado', actor: 'Tú' },
                { titulo: 'Entrega programada', actor: 'La planta y tú' },
                { titulo: 'En camino', actor: 'Repartidor' }
            ];

            let ringIndex = 1;
            let filledIndices = [0];
            let activeSegments = 1;

            if (estadoNorm === 'pago_por_validar' || estadoNorm === 'por_coordinar') {
                ringIndex = 1;
                filledIndices = [0];
                activeSegments = 1;
            } else if (estadoNorm === 'programada') {
                ringIndex = 2;
                filledIndices = [0, 1];
                activeSegments = 1;
            } else if (estadoNorm === 'en_camino') {
                ringIndex = 2;
                filledIndices = [0, 1];
                activeSegments = 2;
            }

            return { pasos, ringIndex, filledIndices, activeSegments };
        } else {
            // 4 pasos para yape_transferencia
            const pasos = [
                { titulo: 'Pedido enviado', actor: 'Tú' },
                { titulo: 'Pago validado', actor: 'La planta' },
                { titulo: 'Entrega programada', actor: 'La planta y tú' },
                { titulo: 'En camino', actor: 'Repartidor' }
            ];

            let ringIndex = 1;
            let filledIndices = [0];
            let activeSegments = 1;

            if (estadoNorm === 'pago_por_validar') {
                ringIndex = 1; // 1 relleno y 2 con anillo
                filledIndices = [0];
                activeSegments = 1;
            } else if (estadoNorm === 'por_coordinar') {
                ringIndex = 2; // 1 y 2 rellenos, 3 con anillo
                filledIndices = [0, 1];
                activeSegments = 2;
            } else if (estadoNorm === 'programada') {
                ringIndex = 3; // 1, 2 y 3 rellenos, 4 con anillo
                filledIndices = [0, 1, 2];
                activeSegments = 2;
            } else if (estadoNorm === 'en_camino') {
                ringIndex = 3; // 1, 2 y 3 rellenos, 4 con anillo
                filledIndices = [0, 1, 2];
                activeSegments = 3;
            }

            return { pasos, ringIndex, filledIndices, activeSegments };
        }
    }, [pedidoActivo]);

    // Nombres y formato de la columna Estado en la tabla:
    // "Entregado" en --entregado, peso 400.
    // Estados en curso en --en-curso, peso 600, sin píldoras ni puntos.
    const renderEstadoTabla = (estadoRaw, pedidoObj = null) => {
        const estadoNorm = normalizarEstado(estadoRaw);
        if (estadoNorm === 'entregado') {
            return (
                <span className="text-[14px] text-[var(--entregado)] font-normal whitespace-nowrap">
                    Entregado
                </span>
            );
        }
        if (estadoNorm === 'cancelado') {
            return (
                <span className="text-[14px] text-[var(--texto-secundario)] font-normal whitespace-nowrap">
                    Cancelado
                </span>
            );
        }
        if (estadoNorm === 'pago_por_validar' && pedidoObj && !detectarMetodoPagoExacto(pedidoObj).esEfectivo) {
            if (pedidoObj.estadoPago === 'Rechazado') {
                return (
                    <span className="text-[14px] text-rose-700 font-semibold whitespace-nowrap">
                        Comprobante rechazado
                    </span>
                );
            }
            if (pedidoObj.voucherUrl || pedidoObj.codigoOperacion) {
                return (
                    <span className="text-[14px] text-[var(--en-curso)] font-semibold whitespace-nowrap">
                        En revisión
                    </span>
                );
            }
        }
        const nombres = {
            pago_por_validar: pedidoObj && detectarMetodoPagoExacto(pedidoObj).esEfectivo
                ? 'Coordinando entrega'
                : 'Pago por validar',
            por_coordinar: 'Por coordinar',
            programada: 'Entrega programada',
            en_camino: 'En camino'
        };
        const texto = nombres[estadoNorm] || 'Pago por validar';
        return (
            <span className="text-[14px] text-[var(--en-curso)] font-semibold whitespace-nowrap">
                {texto}
            </span>
        );
    };

    /* Componente reutilizable del Panel de Recompra (Modo tarjeta lateral) */
    const renderPanelRecompra = (esNuevo = false) => {
        const cantNum = cantidadRecompra === '' ? NaN : Number(cantidadRecompra);
        const esInvalidoCantidad = isNaN(cantNum) || cantNum < 5 || cantNum > 200 || !Number.isInteger(cantNum);
        const cantSegura = !isNaN(cantNum) && cantNum >= 5 && cantNum <= 200 ? Math.floor(cantNum) : 5;
        const cotizacionRapida = calcularCotizacionCliente(
            {
                cantidad: cantSegura,
                envasesNuevos: 0,
                saldoBonificacionDisponible: saldoBonificacion,
            },
            tarifasBackend
        );

        return (
            <div className="bg-[var(--superficie)] rounded-[16px] border border-slate-200/80 dark:border-slate-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_3px_rgba(15,23,42,0.03),0_10px_28px_-4px_rgba(15,23,42,0.06)] overflow-hidden p-6 flex flex-col justify-between h-full gap-5">
                <div>
                    <h2 className="text-[20px] font-semibold text-[var(--texto)]">
                        {esNuevo ? 'Iniciar pedido' : 'Tu pedido habitual'}
                    </h2>
                    <p className="text-[13px] text-[var(--texto-secundario)] mt-1">
                        {esNuevo
                            ? 'Recargas purificadas de 20 L para tu negocio.'
                            : 'Repite tu última orden con un solo clic.'}
                    </p>
                </div>

                {/* Selector de cantidad [−] input [+] "bidones" con validación de seguridad */}
                <div>
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[13px] font-medium text-[var(--texto)]">
                            {esNuevo ? 'Cantidad de bidones' : 'Recargas'}
                        </span>
                        <span className="text-[13px] font-normal text-[var(--texto-secundario)] tabular-nums">
                            S/ {cotizacionRapida.precioRecargaUnitario.toFixed(2)} por bidón
                        </span>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setCantidadRecompra((prev) => Math.max(5, (Number(prev) || 5) - 1))}
                            disabled={Number(cantidadRecompra) <= 5}
                            aria-label="Disminuir cantidad"
                            className="w-10 h-10 flex items-center justify-center rounded-[10px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs text-[var(--texto)] hover:bg-slate-50 active:scale-[0.92] disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:active:scale-100 transition-[transform,background-color,border-color] duration-150 cursor-pointer select-none"
                        >
                            <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                                <line x1="3" y1="8" x2="13" y2="8" />
                            </svg>
                        </button>
                        <input
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            value={cantidadRecompra}
                            onKeyDown={(e) => {
                                if (['e', 'E', '+', '-', '.', ','].includes(e.key)) {
                                    e.preventDefault();
                                }
                            }}
                            onChange={(e) => {
                                const clean = e.target.value.replace(/\D/g, '');
                                if (clean === '') {
                                    setCantidadRecompra('');
                                } else {
                                    const num = parseInt(clean, 10);
                                    setCantidadRecompra(Math.min(200, Math.max(0, num)));
                                }
                            }}
                            onBlur={() => {
                                const num = parseInt(cantidadRecompra, 10);
                                if (isNaN(num) || num < 5) {
                                    setCantidadRecompra(5);
                                } else if (num > 200) {
                                    setCantidadRecompra(200);
                                }
                            }}
                            aria-label="Cantidad de recargas"
                            className="w-14 h-10 text-center text-[16px] font-semibold text-[var(--texto)] tabular-nums bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs focus:outline-none focus:ring-2 focus:ring-[var(--azul-marca)] rounded-[10px]"
                        />
                        <button
                            type="button"
                            onClick={() => setCantidadRecompra((prev) => Math.min(200, Math.max(5, (Number(prev) || 5) + 1)))}
                            disabled={Number(cantidadRecompra) >= 200}
                            aria-label="Aumentar cantidad"
                            className="w-10 h-10 flex items-center justify-center rounded-[10px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs text-[var(--texto)] hover:bg-slate-50 active:scale-[0.92] disabled:opacity-35 disabled:cursor-not-allowed transition-[transform,background-color,border-color] duration-150 cursor-pointer select-none"
                        >
                            <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                                <line x1="3" y1="8" x2="13" y2="8" />
                                <line x1="8" y1="3" x2="8" y2="13" />
                            </svg>
                        </button>
                        <span className="text-[14px] text-[var(--texto-secundario)] font-medium">
                            bidones
                        </span>
                    </div>
                    {esInvalidoCantidad ? (
                        <p className="text-[12px] text-rose-600 font-normal mt-1.5 leading-tight">
                            {cantNum > 200
                                ? 'Para pedidos mayores a 200 bidones coordina directamente con planta.'
                                : 'El pedido mínimo es de 5 bidones para reparto gratis.'}
                        </p>
                    ) : esNuevo ? (
                        <p className="text-[12px] text-[var(--texto-secundario)] font-normal mt-1.5 leading-tight">
                            Mínimo 5 bidones · Envío gratuito a tu local.
                        </p>
                    ) : null}
                </div>

                {/* Importe calculado: Formato Fintech con tracking tight y S/ proporcional */}
                <div className="bg-slate-50/70 dark:bg-slate-900/40 rounded-[12px] p-3.5 border border-slate-200/60 dark:border-slate-800/60 shadow-[inset_0_1px_1px_rgba(255,255,255,0.7)]">
                    <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 block">
                        Total estimado
                    </span>
                    <div className="flex items-baseline gap-1 mt-1">
                        <span className="text-[18px] font-semibold text-slate-400 dark:text-slate-500 select-none">
                            S/
                        </span>
                        <span className="text-[36px] font-extrabold text-[var(--texto)] tracking-[-0.03em] tabular-nums leading-none">
                            {cotizacionRapida.montoTotal.toFixed(2)}
                        </span>
                    </div>
                    <p className="text-[12px] text-[var(--texto-secundario)] font-normal mt-1.5 tabular-nums">
                        {cantSegura} recargas × S/ {cotizacionRapida.precioRecargaUnitario.toFixed(2)} · Flete gratis
                    </p>
                    {(cotizacionRapida.bonificacionTotalDisponible > 0 || cantSegura >= 40) && (
                        <p className={`text-[11.5px] font-medium mt-1 ${cotizacionRapida.bonificacionTotalDisponible > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                            {cotizacionRapida.bonificacionTotalDisponible > 0
                                ? `+${cotizacionRapida.bonificacionTotalDisponible} ${cotizacionRapida.bonificacionTotalDisponible === 1 ? 'recarga extra gratis disponible' : 'recargas extra gratis disponibles'}${saldoBonificacion > 0 ? ` (incluye ${saldoBonificacion} guardada a favor)` : ''}`
                                : 'Tarifa mayorista aplicada (sin recarga extra)'}
                        </p>
                    )}
                </div>

                {/* Botón primario de ancho completo y 52 px de alto + Explicación relevante */}
                <div className="flex flex-col gap-3">
                    <button
                        type="button"
                        disabled={esInvalidoCantidad}
                        onMouseEnter={() => clienteData?.prefetchPorRuta?.('/cliente/nuevo-pedido')}
                        onFocus={() => clienteData?.prefetchPorRuta?.('/cliente/nuevo-pedido')}
                        onClick={() => !esInvalidoCantidad && handleReordenar(cantNum)}
                        style={{
                            background: 'linear-gradient(100deg, var(--azul-boton-inicio), var(--azul-boton-fin))'
                        }}
                        className="group w-full h-[52px] rounded-[14px] text-white text-[15px] font-semibold transition-all duration-150 cursor-pointer flex items-center justify-center gap-2 select-none hover:brightness-[1.05] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--azul-marca)]/40 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:brightness-100 shadow-[inset_0_1px_1px_rgba(255,255,255,0.25),0_4px_12px_rgba(8,127,185,0.22)]"
                    >
                        <span>{esNuevo ? 'Continuar pedido' : 'Repetir pedido'}</span>
                        <div className="w-6 h-6 rounded-full bg-white/15 flex items-center justify-center transition-transform duration-150 group-hover:translate-x-1">
                            <ArrowRight className="w-3.5 h-3.5" />
                        </div>
                    </button>

                    <p className="text-[12px] text-[var(--texto-secundario)] font-normal leading-relaxed">
                        {esNuevo
                            ? 'Canjeamos envases de cualquier marca. Si no tienes vacíos, puedes pedir bidones nuevos al continuar.'
                            : 'Tarifa desde S/ 2.50 según volumen (estándar S/ 4.00). Trae tus bidones vacíos para el canje.'}
                    </p>
                </div>
            </div>
        );
    };

    /* Guía visual de 3 pasos de entrega para cliente nuevo (Reemplaza la tabla vacía) */
    const renderGuiaClienteNuevo = () => (
        <div className="bg-[var(--superficie)] border border-slate-200/80 dark:border-slate-800 rounded-[16px] overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_3px_rgba(15,23,42,0.03),0_10px_28px_-4px_rgba(15,23,42,0.06)] p-6 sm:p-7 flex flex-col justify-between h-full">
            <div>
                {/* Cabecera limpia y directa sin cápsulas innecesarias */}
                <div className="pb-5 border-b border-[var(--linea-fila)]">
                    <h2 className="text-[20px] font-semibold text-[var(--texto)]">
                        ¿Cómo pedir y recibir tus bidones de agua?
                    </h2>
                    <p className="text-[14px] text-[var(--texto-secundario)] font-normal mt-1 leading-snug">
                        Guía rápida en 3 pasos para abastecer tu negocio con agua purificada StarLife.
                    </p>
                </div>

                {/* 3 Pasos estructurados y claros sin paréntesis */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
                    {/* Paso 1 */}
                    <div className="flex flex-col gap-2.5">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-b from-[#0A88C5] to-[#087FB9] text-white text-[13px] font-bold flex items-center justify-center shrink-0 ring-4 ring-sky-100/70 dark:ring-sky-950/50 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4),0_2px_4px_rgba(8,127,185,0.2)]">
                                1
                            </div>
                            <h3 className="text-[16px] font-semibold text-[var(--texto)]">
                                Pides tus bidones
                            </h3>
                        </div>
                        <p className="text-[14px] text-[var(--texto-secundario)] font-normal leading-relaxed">
                            Pide tus recargas de 20 L a partir de 5 unidades. Canjeamos tus envases vacíos de cualquier marca o puedes solicitar bidones nuevos si te faltan.
                        </p>
                    </div>

                    {/* Paso 2 */}
                    <div className="flex flex-col gap-2.5">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-b from-[#0A88C5] to-[#087FB9] text-white text-[13px] font-bold flex items-center justify-center shrink-0 ring-4 ring-sky-100/70 dark:ring-sky-950/50 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4),0_2px_4px_rgba(8,127,185,0.2)]">
                                2
                            </div>
                            <h3 className="text-[16px] font-semibold text-[var(--texto)]">
                                Turno y forma de pago
                            </h3>
                        </div>
                        <p className="text-[14px] text-[var(--texto-secundario)] font-normal leading-relaxed">
                            Elige si prefieres recibir tu pedido por la mañana o por la tarde, y paga cómodamente con Yape o en efectivo al momento de recibir.
                        </p>
                    </div>

                    {/* Paso 3 */}
                    <div className="flex flex-col gap-2.5">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-b from-[#0A88C5] to-[#087FB9] text-white text-[13px] font-bold flex items-center justify-center shrink-0 ring-4 ring-sky-100/70 dark:ring-sky-950/50 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4),0_2px_4px_rgba(8,127,185,0.2)]">
                                3
                            </div>
                            <h3 className="text-[16px] font-semibold text-[var(--texto)]">
                                Entrega en tu negocio
                            </h3>
                        </div>
                        <p className="text-[14px] text-[var(--texto-secundario)] font-normal leading-relaxed">
                            El repartidor descarga y acomoda los bidones dentro de tu local, retira los envases de canje y te entrega tu boleta o factura física al instante.
                        </p>
                    </div>
                </div>
            </div>

            {/* Recuadro de dirección: ligeramente más amplio, fondo limpio y bisel sutil */}
            <div className="mt-5 pt-3.5 border-t border-[var(--linea-fila)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-900/40 rounded-[10px] px-4 py-3 border border-slate-200/70 dark:border-slate-800/80 shadow-[inset_0_1px_1px_rgba(255,255,255,0.8)]">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-sky-100/80 dark:bg-sky-950/60 flex items-center justify-center shrink-0">
                        <MapPin className="w-4 h-4 text-[var(--azul-marca)]" />
                    </div>
                    <div className="min-w-0">
                        <span className="text-[11px] uppercase tracking-wider font-semibold text-[var(--texto-secundario)] block leading-none">
                            Dirección registrada
                        </span>
                        {usuarioSanitizado.direccion ? (
                            <p className="text-[13px] font-medium text-[var(--texto)] mt-1 truncate">
                                {usuarioSanitizado.direccion}
                                {usuarioSanitizado.referencia && (
                                    <span className="text-[12px] text-[var(--texto-secundario)] font-normal ml-1.5">
                                        Ref: {usuarioSanitizado.referencia}
                                    </span>
                                )}
                            </p>
                        ) : (
                            <p className="text-[13px] font-medium text-[var(--texto)] mt-1">
                                Aún no tienes una dirección registrada.{' '}
                                <span className="text-[12px] text-[var(--texto-secundario)] font-normal">
                                    La ingresarás al solicitar tu primer pedido.
                                </span>
                            </p>
                        )}
                    </div>
                </div>

                <button
                    type="button"
                    onMouseEnter={() => clienteData?.prefetchPorRuta?.('/cliente/nuevo-pedido')}
                    onFocus={() => clienteData?.prefetchPorRuta?.('/cliente/nuevo-pedido')}
                    onClick={() => navigate('/cliente/nuevo-pedido')}
                    className="group inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--azul-marca)] hover:underline whitespace-nowrap cursor-pointer self-start sm:self-auto shrink-0"
                >
                    <span>Configurar pedido</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                </button>
            </div>
        </div>
    );

    /* Componente del Bloque de Pedidos Recientes (Superficie con tabla de bordes limpios) */
    const renderBloquePedidosRecientes = () => (
        <div id="pedidos-recientes" className="bg-[var(--superficie)] border border-[var(--borde)] rounded-[14px] overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_rgba(15,23,42,0.06)] h-full flex flex-col justify-start">
            {/* Fila de título (padding vertical 20 px, horizontal 24 px) */}
            <div className="px-6 py-5 flex items-center justify-between">
                <h2 className="text-[20px] font-semibold text-[var(--texto)]">
                    Pedidos recientes
                </h2>
                <Link
                    to="/cliente/historial"
                    onMouseEnter={() => clienteData?.prefetchPorRuta?.('/cliente/historial')}
                    onFocus={() => clienteData?.prefetchPorRuta?.('/cliente/historial')}
                    className="text-[14px] font-semibold text-[var(--azul-marca)] hover:underline"
                >
                    Ver todo
                </Link>
            </div>

            {/* Tabla con layout fijo en escritorio (>= 900 px): líneas terminan exactamente en el borde sin sobresalir */}
            <div className="hidden min-[900px]:block w-full">
                <table className="w-full table-fixed border-collapse">
                    <colgroup>
                        <col style={{ width: '15%' }} />
                        <col style={{ width: '11%' }} />
                        <col style={{ width: '25%' }} />
                        <col style={{ width: '14%' }} />
                        <col style={{ width: '20%' }} />
                        <col style={{ width: '15%' }} />
                    </colgroup>
                    <thead>
                        <tr className="bg-[var(--superficie-tenue)] border-t border-b border-[var(--borde)] text-[var(--texto-secundario)] text-[14px] font-semibold">
                            <th scope="col" className="py-3.5 pl-6 pr-3 text-left font-semibold">Pedido</th>
                            <th scope="col" className="py-3.5 px-3 text-left font-semibold">Fecha</th>
                            <th scope="col" className="py-3.5 px-3 text-left font-semibold">Detalle</th>
                            <th scope="col" className="py-3.5 px-3 text-right font-semibold tabular-nums">Total</th>
                            <th scope="col" className="py-3.5 px-3 text-left font-semibold">Estado</th>
                            <th scope="col" className="py-3.5 pl-2 pr-6 text-right">
                                <span className="sr-only">Acciones</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {pedidosHistorial.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="py-12 text-center text-[var(--texto-secundario)]">
                                    <Package className="w-8 h-8 mx-auto mb-2 opacity-40 text-[var(--azul-marca)]" />
                                    <p className="text-[15px] font-semibold text-[var(--texto)]">Sin otros pedidos por ahora</p>
                                    <p className="text-[13px] mt-1 text-[var(--texto-secundario)]">Tus entregas completadas y pedidos adicionales aparecerán aquí.</p>
                                </td>
                            </tr>
                        ) : (
                            pedidosHistorial.map((pedido) => (
                                <tr
                                    key={pedido.id}
                                    className="h-[68px] border-b border-[var(--linea-fila)] last:border-b-0 hover:bg-slate-50/70 transition-colors"
                                >
                                    <td className="pl-6 pr-3 text-[14px] font-normal text-[var(--texto)] tabular-nums whitespace-nowrap">
                                        {pedido.codigo}
                                    </td>
                                    <td className="px-3 text-[14px] text-[var(--texto-secundario)] font-normal tabular-nums whitespace-nowrap">
                                        {formatearFechaTabla(pedido.fecha)}
                                    </td>
                                    <td className="px-3 text-[14px] text-[var(--texto)] font-normal whitespace-nowrap truncate">
                                        {pedido.cantidad} {pedido.cantidad === 1 ? 'bidón' : 'bidones'}
                                        {pedido.envasesComprados > 0 && ` + ${pedido.envasesComprados} env.`}
                                        {pedido.bonificacionEntregada > 0 && ` (+${pedido.bonificacionEntregada} extra)`}
                                    </td>
                                    <td className="px-3 text-right text-[14px] font-semibold text-[var(--texto)] tabular-nums whitespace-nowrap">
                                        S/ {Number(pedido.total || 0).toFixed(2)}
                                    </td>
                                    <td className="px-3 text-left whitespace-nowrap">
                                        {renderEstadoTabla(pedido.estado, pedido)}
                                    </td>
                                    <td className="pl-2 pr-6 text-right whitespace-nowrap">
                                        <button
                                            type="button"
                                            onClick={() => setPedidoSeleccionado(pedido)}
                                            className="text-[13.5px] font-semibold text-[var(--azul-marca)] hover:underline cursor-pointer select-none"
                                        >
                                            Ver detalle
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Filas apiladas en móvil (< 900 px) en lugar de scroll horizontal */}
            <div className="min-[900px]:hidden flex flex-col divide-y divide-[var(--linea-fila)] border-t border-[var(--borde)]">
                {pedidosHistorial.length === 0 ? (
                    <div className="p-8 text-center text-[var(--texto-secundario)]">
                        <Package className="w-8 h-8 mx-auto mb-2 opacity-40 text-[var(--azul-marca)]" />
                        <p className="text-[14px] font-semibold text-[var(--texto)]">Sin otros pedidos por ahora</p>
                        <p className="text-[12px] mt-1 text-[var(--texto-secundario)]">Tus entregas completadas y pedidos adicionales aparecerán aquí.</p>
                    </div>
                ) : (
                    pedidosHistorial.map((pedido) => (
                        <div
                            key={pedido.id}
                            className="p-4 sm:p-6 flex flex-col gap-2.5"
                        >
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <span className="text-[14px] font-normal text-[var(--texto)] tabular-nums">
                                        {pedido.codigo}
                                    </span>
                                    <span className="text-[var(--texto-secundario)]">·</span>
                                    <span className="text-[14px] text-[var(--texto-secundario)] font-normal tabular-nums">
                                        {formatearFechaTabla(pedido.fecha)}
                                    </span>
                                </div>
                                {renderEstadoTabla(pedido.estado, pedido)}
                            </div>

                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[14px] text-[var(--texto)] font-normal">
                                    {pedido.cantidad} {pedido.cantidad === 1 ? 'bidón' : 'bidones'}
                                    {pedido.envasesComprados > 0 && ` + ${pedido.envasesComprados} env.`}
                                    {pedido.bonificacionEntregada > 0 && ` (+${pedido.bonificacionEntregada} extra)`}
                                </span>
                                <div className="flex items-center gap-3">
                                    <span className="text-[14px] font-semibold text-[var(--texto)] tabular-nums">
                                        S/ {pedido.total.toFixed(2)}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setPedidoSeleccionado(pedido)}
                                        className="text-[13.5px] font-semibold text-[var(--azul-marca)] hover:underline cursor-pointer select-none py-1"
                                    >
                                        Ver detalle
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );

    return (
        <div className="w-full flex-1 flex flex-col justify-between font-sans min-h-[calc(100vh-64px)]">
            {cargandoPanelInicial ? (
                <>
                    {/* ============================================================== */}
                    {/* SKELETON SHIMMER DE CARGA REAL (evita parpadeo de cliente nuevo) */}
                    {/* ============================================================== */}
                    <section
                        aria-busy="true"
                        aria-label="Cargando tu panel de pedidos"
                        className="w-full bg-[var(--azul-banda)] relative overflow-hidden text-white rounded-none shadow-none"
                    >
                        <div className="w-full max-w-[1200px] mx-auto px-8 pt-7 pb-8 relative z-10 space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                                <div className="md:col-span-8 space-y-3">
                                    <div className="h-3.5 w-44 rounded-full starlife-shimmer-dark" />
                                    <div className="h-10 w-80 max-w-full rounded-xl starlife-shimmer-dark" />
                                    <div className="h-4 w-64 max-w-full rounded-full starlife-shimmer-dark" />
                                </div>
                                <div className="md:col-span-4 space-y-2.5">
                                    <div className="h-[52px] w-full rounded-[14px] starlife-shimmer-dark" />
                                    <div className="h-3.5 w-48 rounded-full starlife-shimmer-dark" />
                                </div>
                            </div>

                            <div className="grid grid-cols-4 gap-4 pt-2">
                                {[0, 1, 2, 3].map((stepIdx) => (
                                    <div key={stepIdx} className="space-y-2">
                                        <div className="h-2.5 w-full rounded-full starlife-shimmer-dark" />
                                        <div className="h-3 w-20 max-w-full rounded-full starlife-shimmer-dark" />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    <div className="w-full bg-[var(--fondo-cuerpo)] flex-1 pt-12 pb-[72px]">
                        <div className="w-full max-w-[1200px] mx-auto px-8">
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch">
                                <div className="md:col-span-8 bg-[var(--superficie)] rounded-[14px] border border-[var(--borde)] p-6 space-y-5">
                                    <div className="flex items-center justify-between pb-4 border-b border-[var(--linea-fila)]">
                                        <div className="h-6 w-44 rounded-lg starlife-shimmer" />
                                        <div className="h-4 w-28 rounded-full starlife-shimmer" />
                                    </div>
                                    {[0, 1, 2, 3].map((rowIdx) => (
                                        <div key={rowIdx} className="py-2 flex items-center gap-4">
                                            <div className="h-4 w-28 shrink-0 rounded-full starlife-shimmer" />
                                            <div className="h-4 flex-1 max-w-xs rounded-full starlife-shimmer" />
                                        </div>
                                    ))}
                                </div>

                                <div className="md:col-span-4 bg-[var(--superficie)] rounded-[14px] border border-[var(--borde)] p-6 space-y-5">
                                    <div className="h-6 w-40 rounded-lg starlife-shimmer" />
                                    <div className="space-y-4">
                                        <div className="h-4 w-full rounded-full starlife-shimmer" />
                                        <div className="h-4 w-5/6 rounded-full starlife-shimmer" />
                                        <div className="h-8 w-2/3 rounded-lg starlife-shimmer" />
                                    </div>
                                    <div className="h-12 w-full rounded-[14px] starlife-shimmer" />
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            ) : (
                <>
                    {/* ============================================================== */}
                    {/* 1. BANNER COMPACTO / BIENVENIDA STARLIFE                       */}
                    {/* ============================================================== */}
                    {pedidoActivo ? (
                <section className="w-full bg-[var(--azul-banda)] relative overflow-hidden text-white rounded-none shadow-none">
                    <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                            background: 'radial-gradient(ellipse 60% 120% at 85% -10%, rgba(255, 255, 255, 0.18) 0%, rgba(125, 211, 252, 0.20) 35%, transparent 75%)'
                        }}
                    />
                    {/* Zona con azul de banda: Grid 12 columnas (8 y 4) + Stepper. Máx 330 px alto en 1440 px */}
                    <div className="w-full max-w-[1200px] mx-auto px-8 pt-7 pb-6 relative z-10">
                        {/* Fila 1: Grid de 12 columnas con column-gap 32 px */}
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                            {/* Fila 1, 8 primeras columnas: línea superior, titular (40 px, 700) y explicación (18 px) */}
                            <div className="md:col-span-8 flex flex-col justify-center">
                                <p className="text-[14px] leading-tight">
                                    <span className="font-semibold text-[var(--acento)]">
                                        {stepperConfig
                                            ? `Paso ${Math.min(stepperConfig.ringIndex + 1, stepperConfig.pasos.length)} de ${stepperConfig.pasos.length}`
                                            : 'Paso 2 de 4'}
                                    </span>
                                    <span className="text-[var(--texto-banda-suave)] font-normal">
                                        {' · Pedido '}{pedidoActivo.codigo}
                                    </span>
                                    {otrosPedidosEnCursoCount > 0 && (
                                        <span className="text-[var(--texto-banda-suave)] font-normal">
                                            {' · '}
                                            <button
                                                type="button"
                                                onClick={scrollToTabla}
                                                className="text-[var(--texto-banda-suave)] hover:text-white underline cursor-pointer bg-transparent border-0 p-0 text-[14px] inline font-normal transition-colors"
                                            >
                                                {otrosPedidosEnCursoCount} {otrosPedidosEnCursoCount === 1 ? 'pedido más en curso' : 'pedidos más en curso'}
                                            </button>
                                        </span>
                                    )}
                                </p>
                                <h1 className="text-[40px] font-bold leading-tight mt-1 text-white">
                                    {textoTitularEstado(normalizarEstado(pedidoActivo.estado), pedidoActivo)}
                                </h1>
                                {textoExplicacionEstado(normalizarEstado(pedidoActivo.estado), pedidoActivo) && (
                                    <p className="text-[18px] font-normal text-[var(--texto-banda-suave)] mt-2 leading-snug">
                                        {textoExplicacionEstado(normalizarEstado(pedidoActivo.estado), pedidoActivo)}
                                    </p>
                                )}
                            </div>

                            {/* Fila 1, 4 últimas columnas: ancho completo de 4 columnas, botón a la derecha con ayuda */}
                            <div className="md:col-span-4 w-full flex flex-col justify-center items-start text-left">
                                {(() => {
                                    const estadoNorm = normalizarEstado(pedidoActivo.estado);
                                    const metodoInfo = detectarMetodoPagoExacto(pedidoActivo);

                                    if (estadoNorm === 'pago_por_validar') {
                                        if (metodoInfo.esEfectivo) {
                                            const urlWa = `https://wa.me/51942909367?text=${encodeURIComponent(`Hola StarLife, realicé el pedido en efectivo ${pedidoActivo.codigo} y consulto sobre el turno de entrega.`)}`;
                                            return (
                                                <div className="w-full flex flex-col items-start gap-2">
                                                    <a
                                                        href={urlWa}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="w-full h-[52px] rounded-[14px] bg-white text-[var(--texto)] hover:bg-white/95 text-[15px] font-semibold transition-all duration-150 cursor-pointer select-none flex items-center justify-center gap-2.5 whitespace-nowrap shadow-sm"
                                                    >
                                                        <WhatsAppIcon className="w-5 h-5 text-[var(--verde)] shrink-0" aria-hidden="true" />
                                                        <span>Coordinar entrega por WhatsApp</span>
                                                    </a>
                                                    <p className="text-[14px] font-normal text-[var(--texto-banda-suave)]">
                                                        O espera la programación automática en ruta.
                                                    </p>
                                                </div>
                                            );
                                        }

                                        const codigoLimpio = String(pedidoActivo.codigo || '').replace(/^#/, '');
                                        const textoWa = `Hola, envío la captura de mi pedido #${codigoLimpio} por S/ ${pedidoActivo.total.toFixed(2)}.`;
                                        const urlWa = `https://wa.me/51942909367?text=${encodeURIComponent(textoWa)}`;
                                        const esRechazado = pedidoActivo.estadoPago === 'Rechazado';
                                        const tieneComprobante = Boolean(pedidoActivo.voucherUrl || pedidoActivo.codigoOperacion);

                                        return (
                                            <div className="w-full flex flex-col items-start gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setPedidoSeleccionado(pedidoActivo)}
                                                    className="w-full h-[52px] rounded-[14px] bg-white text-[var(--texto)] hover:bg-white/95 text-[15px] font-semibold transition-all duration-150 cursor-pointer select-none flex items-center justify-center gap-2.5 whitespace-nowrap shadow-sm"
                                                >
                                                    <Upload className="w-4 h-4 text-[var(--azul-marca)] shrink-0" aria-hidden="true" />
                                                    <span>
                                                        {esRechazado
                                                            ? 'Subir nuevo comprobante'
                                                            : tieneComprobante
                                                                ? 'Ver comprobante enviado'
                                                                : 'Subir comprobante de pago'}
                                                    </span>
                                                </button>
                                                <p className="text-[13.5px] font-normal text-[var(--texto-banda-suave)] leading-snug">
                                                    {tieneComprobante && !esRechazado ? (
                                                        'Comprobante enviado · en revisión (no necesitas reenviarlo).'
                                                    ) : (
                                                        <>
                                                            También puedes{' '}
                                                            <a
                                                                href={urlWa}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="text-white underline hover:text-white/90"
                                                            >
                                                                enviarlo por WhatsApp
                                                            </a>.
                                                        </>
                                                    )}
                                                </p>
                                            </div>
                                        );
                                    }

                                    if (estadoNorm === 'por_coordinar') {
                                        const urlWa = `https://wa.me/51942909367?text=${encodeURIComponent(`Hola StarLife, consulto sobre la entrega de mi pedido ${pedidoActivo.codigo}.`)}`;
                                        return (
                                            <div className="w-full flex flex-col items-start gap-2">
                                                <a
                                                    href={urlWa}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="w-full h-[52px] rounded-[14px] bg-white text-[var(--texto)] hover:bg-white/95 text-[15px] font-semibold transition-all duration-150 cursor-pointer select-none flex items-center justify-center gap-2.5 whitespace-nowrap shadow-sm"
                                                >
                                                    <WhatsAppIcon className="w-5 h-5 text-[var(--verde)] shrink-0" aria-hidden="true" />
                                                    <span>Coordinar horario con la planta</span>
                                                </a>
                                                <p className="text-[14px] font-normal text-[var(--texto-banda-suave)]">
                                                    O la planta te programará según la ruta del camión.
                                                </p>
                                            </div>
                                        );
                                    }

                                    if (estadoNorm === 'programada') {
                                        const llegadaTexto = pedidoActivo.entrega?.fecha
                                            ? `${pedidoActivo.entrega.fecha}, ${pedidoActivo.entrega.franja}`
                                            : (pedidoActivo.turno || 'Mañana, 8:00 a 13:00');
                                        return (
                                            <div className="w-full flex flex-col items-start">
                                                <span className="text-[14px] font-normal text-[var(--texto-banda-suave)]">
                                                    {pedidoActivo.entrega?.rangoAproximado ? 'Rango horario aproximado' : 'Turno asignado'}
                                                </span>
                                                <p className="text-[24px] sm:text-[26px] font-semibold leading-tight mt-1 text-white">
                                                    {llegadaTexto}
                                                </p>
                                                <p className="text-[13.5px] font-normal text-[var(--texto-banda-suave)] mt-1.5 leading-snug">
                                                    Tu pedido puede llegar en este rango de hora aproximado. La planta se comunicará contigo cuando estemos por llegar.
                                                </p>
                                            </div>
                                        );
                                    }

                                    if (estadoNorm === 'en_camino') {
                                        const franja = pedidoActivo.entrega?.franja || pedidoActivo.turno || 'En horario coordinado';
                                        const vaciosHero = pedidoActivo.intercambioEnvases?.diferenciaCanje
                                            ?? Math.max(0, (pedidoActivo.totalBidonesEntregar ?? pedidoActivo.cantidad) - (pedidoActivo.envasesComprados || 0));
                                        return (
                                            <div className="w-full flex flex-col items-start">
                                                <span className="text-[14px] font-normal text-[var(--texto-banda-suave)]">Llegada aproximada</span>
                                                <p className="text-[24px] font-semibold leading-tight mt-1 text-white">
                                                    {franja}
                                                </p>
                                                <p className="text-[13.5px] font-normal text-[var(--texto-banda-suave)] mt-1 leading-snug">
                                                    Tu pedido puede llegar en este rango de hora. La planta se comunicará contigo cuando estemos por llegar.
                                                </p>
                                                <p className="text-[14px] font-normal text-[var(--texto-banda-suave)] mt-1">
                                                    {vaciosHero > 0
                                                        ? `Ten listos ${vaciosHero} ${vaciosHero === 1 ? 'bidón vacío' : 'bidones vacíos'} para el canje.`
                                                        : 'Sin devolución de vacíos (envases nuevos).'}
                                                </p>
                                            </div>
                                        );
                                    }

                                    return null;
                                })()}
                            </div>
                        </div>

                        {/* Stepper responsivo: vertical compacto en móvil (<640 px) y horizontal en sm+ */}
                        {stepperConfig && (
                            <div className="w-full mt-6">
                                {/* Vista móvil (< 640 px): línea de tiempo vertical legible sin superposición */}
                                <ol className="sm:hidden flex flex-col" aria-label="Progreso del pedido">
                                    {stepperConfig.pasos.map((paso, idx) => {
                                        const isRing = idx === stepperConfig.ringIndex;
                                        const isFilled = stepperConfig.filledIndices.includes(idx);
                                        const esUltimo = idx === stepperConfig.pasos.length - 1;
                                        return (
                                            <li key={paso.titulo} className="flex items-stretch gap-3">
                                                <div className="w-6 flex flex-col items-center shrink-0">
                                                    <div className="h-5 flex items-center justify-center">
                                                        {isRing ? (
                                                            <div className="w-5 h-5 rounded-full border-2 border-[var(--acento)] bg-[var(--azul-banda)] flex items-center justify-center">
                                                                <div className="w-2 h-2 rounded-full bg-[var(--acento)]" />
                                                            </div>
                                                        ) : isFilled ? (
                                                            <div className="w-3 h-3 rounded-full bg-white" />
                                                        ) : (
                                                            <div className="w-3 h-3 rounded-full border-2 border-[var(--texto-banda-suave)] bg-[var(--azul-banda)]" />
                                                        )}
                                                    </div>
                                                    {!esUltimo && (
                                                        <div className={`w-[2px] flex-1 min-h-[16px] my-0.5 ${isFilled ? 'bg-white/80' : 'bg-[#7FB4D6]/70'}`} />
                                                    )}
                                                </div>
                                                <div className={`flex-1 flex flex-wrap items-baseline justify-between gap-x-2 ${esUltimo ? 'pb-0' : 'pb-3'}`}>
                                                    <span
                                                        className={`text-[14px] leading-snug ${isRing
                                                            ? 'text-[var(--acento)] font-semibold'
                                                            : isFilled
                                                                ? 'text-white font-semibold'
                                                                : 'text-[var(--texto-banda-suave)] font-normal'
                                                            }`}
                                                    >
                                                        {paso.titulo}
                                                    </span>
                                                    <span className="text-[12.5px] font-normal text-[var(--texto-banda-suave)]">
                                                        {paso.actor}
                                                    </span>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ol>

                                {/* Vista escritorio/tablet (>= 640 px): barra horizontal */}
                                <div className="hidden sm:block relative w-full min-h-[64px]">
                                    {/* Pista continua desde el centro del nodo 1 hasta el centro del nodo 4: 2 px de alto, color #7FB4D6 */}
                                    <div
                                        className="absolute top-[13px] -translate-y-1/2 h-[2px] bg-[#7FB4D6] z-0"
                                        style={{ left: '13px', right: '13px' }}
                                    />

                                    {/* Relleno de avance sobre la pista: blanco, 4 px de alto, transición 300 ms */}
                                    <div
                                        className="absolute top-[13px] -translate-y-1/2 h-[4px] bg-white z-0 transition-[width] duration-300 ease-out"
                                        style={{
                                            left: '13px',
                                            width: (() => {
                                                const totalPasos = stepperConfig.pasos.length;
                                                const rIdx = stepperConfig.ringIndex;
                                                if (totalPasos === 4) {
                                                    if (rIdx === 1) return 'calc(33.333% - 13px)';
                                                    if (rIdx === 2) return 'calc(66.666% - 13px)';
                                                    if (rIdx >= 3) return 'calc(100% - 26px)';
                                                    return '0px';
                                                } else {
                                                    if (rIdx === 1) return 'calc(50% - 13px)';
                                                    if (rIdx >= 2) return 'calc(100% - 26px)';
                                                    return '0px';
                                                }
                                            })()
                                        }}
                                    />

                                    {/* Nodos del stepper: centrados verticalmente a 13 px, con sombra 4 px de máscara */}
                                    {stepperConfig.pasos.map((paso, idx) => {
                                        const isRing = idx === stepperConfig.ringIndex;
                                        const isFilled = stepperConfig.filledIndices.includes(idx);
                                        const totalPasos = stepperConfig.pasos.length;

                                        let posClasses = '';
                                        let posStyle = {};
                                        if (totalPasos === 4) {
                                            if (idx === 0) {
                                                posClasses = 'left-0 items-start text-left';
                                            } else if (idx === 1) {
                                                posClasses = '-translate-x-1/2 items-center text-center';
                                                posStyle = { left: '33.333%' };
                                            } else if (idx === 2) {
                                                posClasses = '-translate-x-1/2 items-center text-center';
                                                posStyle = { left: '66.666%' };
                                            } else {
                                                posClasses = 'right-0 items-end text-right';
                                            }
                                        } else {
                                            if (idx === 0) {
                                                posClasses = 'left-0 items-start text-left';
                                            } else if (idx === 1) {
                                                posClasses = '-translate-x-1/2 items-center text-center';
                                                posStyle = { left: '50%' };
                                            } else {
                                                posClasses = 'right-0 items-end text-right';
                                            }
                                        }

                                        return (
                                            <div
                                                key={paso.titulo}
                                                className={`absolute top-0 flex flex-col ${posClasses}`}
                                                style={posStyle}
                                            >
                                                {/* Contenedor del nodo: 26 px de alto, centrado en Y = 13 px */}
                                                <div className="w-[26px] h-[26px] flex items-center justify-center">
                                                    {isRing ? (
                                                        <div
                                                            className="w-[26px] h-[26px] rounded-full border-2 border-[var(--acento)] bg-[var(--azul-banda)] flex items-center justify-center relative z-10"
                                                            style={{ boxShadow: '0 0 0 4px var(--azul-banda)' }}
                                                        >
                                                            <div className="w-[10px] h-[10px] rounded-full bg-[var(--acento)]" />
                                                        </div>
                                                    ) : isFilled ? (
                                                        <div
                                                            className="w-[14px] h-[14px] rounded-full bg-white relative z-10"
                                                            style={{ boxShadow: '0 0 0 4px var(--azul-banda)' }}
                                                        />
                                                    ) : (
                                                        <div
                                                            className="w-[14px] h-[14px] rounded-full border-2 border-[var(--texto-banda-suave)] bg-[var(--azul-banda)] relative z-10"
                                                            style={{ boxShadow: '0 0 0 4px var(--azul-banda)' }}
                                                        />
                                                    )}
                                                </div>

                                                {/* Etiqueta del paso */}
                                                <span
                                                    className={`mt-2 text-[14px] leading-tight ${isRing
                                                        ? 'text-[var(--acento)] font-semibold'
                                                        : isFilled
                                                            ? 'text-white font-semibold'
                                                            : 'text-[var(--texto-banda-suave)] font-normal'
                                                        }`}
                                                >
                                                    {paso.titulo}
                                                </span>

                                                {/* Línea de responsable bajo cada etiqueta, en 14 px y --texto-banda-suave */}
                                                <span className="text-[14px] font-normal text-[var(--texto-banda-suave)] leading-tight mt-0.5">
                                                    {paso.actor}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                </section>
            ) : (
                <section className="w-full bg-[var(--azul-banda)] relative overflow-hidden text-white rounded-none shadow-none">
                    <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                            background: 'radial-gradient(ellipse 60% 120% at 85% -10%, rgba(255, 255, 255, 0.18) 0%, rgba(125, 211, 252, 0.20) 35%, transparent 75%)'
                        }}
                    />
                    <div className="w-full max-w-[1200px] mx-auto px-8 py-8 md:py-9 relative z-10">
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                            {/* 8 columnas */}
                            <div className="md:col-span-8 flex flex-col justify-center">
                                <p className="text-[14px] leading-tight">
                                    <span className="font-semibold text-[var(--acento)]">
                                        {esClienteNuevo ? 'Bienvenido a StarLife' : 'Sin pedidos en curso'}
                                    </span>
                                    <span className="text-[var(--texto-banda-suave)] font-normal">
                                        {' · '}{usuarioSanitizado.razonSocial || 'Tu negocio'}
                                    </span>
                                </p>
                                <h1 className="text-[32px] sm:text-[40px] font-bold leading-tight mt-1 text-white">
                                    {esClienteNuevo
                                        ? 'Abastece tu negocio con agua purificada'
                                        : '¿Listo para tu siguiente entrega de agua?'}
                                </h1>
                                <p className="text-[16px] sm:text-[18px] font-normal text-[var(--texto-banda-suave)] mt-2 leading-snug max-w-[700px]">
                                    {esClienteNuevo
                                        ? 'Agua purificada de alta pureza en bidones de 20 L para tu local comercial o restaurante. Entregas directas en Chimbote y Nuevo Chimbote.'
                                        : 'Programa tu entrega hoy antes de las 13:00 para coordinar tu despacho en el turno tarde.'}
                                </p>
                            </div>

                            {/* 4 columnas: Botón de acción */}
                            <div className="md:col-span-4 w-full flex flex-col justify-center items-start text-left">
                                <button
                                    type="button"
                                    onMouseEnter={() => clienteData?.prefetchPorRuta?.('/cliente/nuevo-pedido')}
                                    onFocus={() => clienteData?.prefetchPorRuta?.('/cliente/nuevo-pedido')}
                                    onClick={() => navigate('/cliente/nuevo-pedido')}
                                    className="w-full h-[52px] rounded-[14px] bg-white text-[var(--texto)] hover:bg-white/95 text-[15px] font-semibold transition-all duration-150 cursor-pointer select-none flex items-center justify-center gap-2.5 whitespace-nowrap shadow-sm"
                                >
                                    <Package className="w-5 h-5 text-[var(--azul-marca)] shrink-0" aria-hidden="true" />
                                    <span>{esClienteNuevo ? 'Hacer mi primer pedido' : 'Solicitar nuevo pedido'}</span>
                                </button>
                                <p className="text-[14px] font-normal text-[var(--texto-banda-suave)] mt-2 text-left w-full">
                                    {esClienteNuevo
                                        ? 'Mínimo 5 bidones · Turnos mañana y tarde'
                                        : 'Atención: Lunes a Sábado de 8:00 a 18:00'}
                                </p>
                            </div>
                        </div>
                    </div>
                </section>
            )}

            {/* ============================================================== */}
            {/* 2. CUERPO (Fondo --fondo-cuerpo, padding 48 px arriba y 72 px abajo) */}
            {/* ============================================================== */}
            <div className="w-full bg-[var(--fondo-cuerpo)] flex-1 pt-12 pb-[72px] transition-colors duration-150">
                <div className="w-full max-w-[1200px] mx-auto px-8">
                    {pedidoActivo ? (
                        /* Rejilla 2 × 2 (12 columnas, gap 32 px; columnas 8 y 4; align-items stretch) */
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch">
                            {/* 1. Resumen de pago (Mobile: 1º, Desktop: Fila 1, 4 col) */}
                            <div className="order-1 md:order-2 md:col-span-4 flex flex-col">
                                <div className="bg-[var(--superficie)] rounded-[14px] border border-[var(--borde)] shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_rgba(15,23,42,0.06)] p-6 flex flex-col justify-between h-full">
                                    <div>
                                        <h2 className="text-[20px] font-semibold text-[var(--texto)]">
                                            Resumen de pago
                                        </h2>

                                        {/* Filas de pago */}
                                        <div className="flex flex-col divide-y divide-[var(--linea-fila)] mt-2">
                                            {/* Método */}
                                            <div className="py-3.5 flex items-center justify-between">
                                                <span className="text-[14px] text-[var(--texto-secundario)] font-normal">
                                                    Método
                                                </span>
                                                <span className="text-[16px] text-[var(--texto)] font-normal">
                                                    {detectarMetodoPagoExacto(pedidoActivo).nombre}
                                                </span>
                                            </div>

                                            {/* Estado del pago */}
                                            <div className="py-3.5 flex items-center justify-between">
                                                <span className="text-[14px] text-[var(--texto-secundario)] font-normal">
                                                    Estado del pago
                                                </span>
                                                {(() => {
                                                    const metodoInfo = detectarMetodoPagoExacto(pedidoActivo);
                                                    const estadoPagoBD = pedidoActivo.estadoPago || 'Pendiente';
                                                    const tieneComp = Boolean(pedidoActivo.voucherUrl || pedidoActivo.codigoOperacion);

                                                    if (metodoInfo.esEfectivo) {
                                                        return (
                                                            <span className="text-[14px] font-semibold text-[var(--texto-secundario)]">
                                                                {estadoPagoBD === 'Validado' ? 'Pagado' : 'Contra entrega'}
                                                            </span>
                                                        );
                                                    }
                                                    if (estadoPagoBD === 'Validado') {
                                                        return (
                                                            <span className="text-[14px] font-semibold text-[var(--verde)]">
                                                                Validado
                                                            </span>
                                                        );
                                                    }
                                                    if (estadoPagoBD === 'Rechazado') {
                                                        return (
                                                            <span className="text-[14px] font-semibold text-rose-700">
                                                                Rechazado
                                                            </span>
                                                        );
                                                    }
                                                    return (
                                                        <span className="text-[14px] font-semibold text-[var(--en-curso)]">
                                                            {tieneComp ? 'En revisión' : 'Por validar'}
                                                        </span>
                                                    );
                                                })()}
                                            </div>

                                            {!detectarMetodoPagoExacto(pedidoActivo).esEfectivo &&
                                                (pedidoActivo.codigoOperacion || pedidoActivo.voucherUrl) && (
                                                    <div className="py-3.5 flex items-center justify-between gap-2">
                                                        <span className="text-[14px] text-[var(--texto-secundario)] font-normal">
                                                            Comprobante
                                                        </span>
                                                        <span className="text-[14px] font-medium text-[var(--texto)] truncate">
                                                            {pedidoActivo.codigoOperacion ? (
                                                                <span className="font-mono tabular-nums">#{pedidoActivo.codigoOperacion}</span>
                                                            ) : (
                                                                'Captura adjunta'
                                                            )}
                                                        </span>
                                                    </div>
                                                )}

                                            {/* Total a pagar */}
                                            <div className="py-3.5 flex items-center justify-between">
                                                <span className="text-[14px] text-[var(--texto-secundario)] font-normal">
                                                    Total a pagar
                                                </span>
                                                <span className="text-[26px] font-bold text-[var(--texto)] tabular-nums leading-none">
                                                    S/ {pedidoActivo.total.toFixed(2)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Pie de la tarjeta: enlace de texto y soporte */}
                                    <div className="pt-4 border-t border-[var(--linea-fila)] flex flex-col gap-2 mt-4">
                                        <div>
                                            <button
                                                type="button"
                                                onClick={() => setPedidoSeleccionado(pedidoActivo)}
                                                className="text-[14px] font-semibold text-[var(--azul-marca)] hover:underline cursor-pointer bg-transparent border-0 p-0 text-left"
                                            >
                                                Ver desglose de compra
                                            </button>
                                        </div>
                                        <p className="text-[14px] text-[var(--texto-secundario)] font-normal">
                                            ¿Algún problema con tu pedido?{' '}
                                            <a
                                                href={`https://wa.me/51942909367?text=${encodeURIComponent(`Hola StarLife, aviso sobre un problema con mi pedido ${pedidoActivo.codigo}: `)}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-[14px] font-semibold text-[var(--azul-marca)] hover:underline cursor-pointer"
                                            >
                                                Avisar a la planta
                                            </a>
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* 2. Detalle del pedido (Mobile: 2º, Desktop: Fila 1, 8 col) */}
                            <div className="order-2 md:order-1 md:col-span-8 flex flex-col">
                                <div className="bg-[var(--superficie)] rounded-[14px] border border-[var(--borde)] shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_rgba(15,23,42,0.06)] p-6 flex flex-col justify-between h-full">
                                    <div>
                                        {/* Cabecera */}
                                        <div className="flex items-center justify-between pb-4 border-b border-[var(--linea-fila)]">
                                            <h2 className="text-[20px] font-semibold text-[var(--texto)]">
                                                Detalle del pedido
                                            </h2>
                                            <span className="text-[14px] text-[var(--texto-secundario)] font-normal tabular-nums">
                                                Registrado {formatearFechaBanda(pedidoActivo.fecha)}
                                            </span>
                                        </div>

                                        {/* Filas */}
                                        <div className="flex flex-col">
                                            {/* Horario */}
                                            <div className="py-4 border-b border-[var(--linea-fila)] flex flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-4">
                                                <div className="flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-4 flex-1 min-w-0">
                                                    <span className="w-auto sm:w-[160px] shrink-0 text-[14px] text-[var(--texto-secundario)] font-normal">
                                                        Horario
                                                    </span>
                                                    <div className="flex flex-col min-w-0">
                                                        {(() => {
                                                            const estadoNorm = normalizarEstado(pedidoActivo.estado);
                                                            const turnoReal = pedidoActivo.entrega?.fecha
                                                                ? `${pedidoActivo.entrega.fecha}, ${pedidoActivo.entrega.franja}`
                                                                : (pedidoActivo.turno || 'Por coordinar');
                                                            if (estadoNorm === 'pago_por_validar' || estadoNorm === 'por_coordinar') {
                                                                return (
                                                                    <>
                                                                        <span className="text-[16px] font-semibold text-[var(--texto)]">
                                                                            Por asignar
                                                                        </span>
                                                                        <span className="text-[14px] text-[var(--texto-secundario)] font-normal mt-0.5">
                                                                            Turno solicitado: {turnoReal}
                                                                        </span>
                                                                    </>
                                                                );
                                                            }
                                                            return (
                                                                <>
                                                                    <span className="text-[16px] font-semibold text-[var(--texto)]">
                                                                        {turnoReal}
                                                                    </span>
                                                                    <span className="text-[13px] text-[var(--texto-secundario)] font-normal mt-0.5">
                                                                        Rango horario aproximado · La planta se comunicará contigo antes de llegar.
                                                                    </span>
                                                                </>
                                                            );
                                                        })()}
                                                    </div>
                                                </div>
                                                <a
                                                    href={`https://wa.me/51942909367?text=${encodeURIComponent(`Hola StarLife, deseo coordinar el horario de mi pedido ${pedidoActivo.codigo}.`)}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-[14px] font-semibold text-[var(--azul-marca)] hover:underline shrink-0 sm:pt-0.5 cursor-pointer whitespace-nowrap self-start sm:self-auto"
                                                >
                                                    Coordinar horario
                                                </a>
                                            </div>

                                            {/* Dirección */}
                                            <div className="py-4 border-b border-[var(--linea-fila)] flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-4">
                                                <span className="w-auto sm:w-[160px] shrink-0 text-[14px] text-[var(--texto-secundario)] font-normal">
                                                    Dirección
                                                </span>
                                                <div className="flex flex-col min-w-0">
                                                    <span className="text-[16px] text-[var(--texto)] font-normal break-words">
                                                        {pedidoActivo.direccion || usuarioSanitizado.direccion || 'Dirección registrada'}
                                                    </span>
                                                    {pedidoActivo.referencia && (
                                                        <span className="text-[14px] text-[var(--texto-secundario)] font-normal mt-0.5 break-words">
                                                            Ref: {pedidoActivo.referencia}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Productos */}
                                            <div className="py-4 border-b border-[var(--linea-fila)] flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-4">
                                                <span className="w-auto sm:w-[160px] shrink-0 text-[14px] text-[var(--texto-secundario)] font-normal">
                                                    Productos
                                                </span>
                                                <div className="flex flex-col min-w-0">
                                                    <span className="text-[16px] text-[var(--texto)] font-normal">
                                                        {pedidoActivo.cantidad} {pedidoActivo.cantidad === 1 ? 'bidón' : 'bidones'}
                                                        {pedidoActivo.envasesComprados > 0 && ` · +${pedidoActivo.envasesComprados} ${pedidoActivo.envasesComprados === 1 ? 'envase nuevo' : 'envases nuevos'}`}
                                                    </span>
                                                    {pedidoActivo.bonificacionEntregada > 0 && (
                                                        <span className="text-[13px] text-[var(--verde)] font-medium mt-0.5">
                                                            Incluye +{pedidoActivo.bonificacionEntregada} {pedidoActivo.bonificacionEntregada === 1 ? 'recarga extra gratis' : 'recargas extra gratis'}
                                                        </span>
                                                    )}
                                                    {pedidoActivo.bonificacionGuardada > 0 && (
                                                        <span className="text-[13px] text-[var(--azul-marca)] font-medium mt-0.5">
                                                            +{pedidoActivo.bonificacionGuardada} {pedidoActivo.bonificacionGuardada === 1 ? 'recarga extra guardada' : 'recargas extra guardadas'} para tu próximo pedido
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Canje de envases */}
                                            <div className="py-4 flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-4">
                                                <span className="w-auto sm:w-[160px] shrink-0 text-[14px] text-[var(--texto-secundario)] font-normal">
                                                    Canje de envases
                                                </span>
                                                <span className="text-[16px] text-[var(--texto)] font-normal">
                                                    {(() => {
                                                        const vaciosACanjear = pedidoActivo.intercambioEnvases?.diferenciaCanje
                                                            ?? Math.max(0, (pedidoActivo.totalBidonesEntregar ?? pedidoActivo.cantidad) - (pedidoActivo.envasesComprados || 0));
                                                        if (vaciosACanjear <= 0) {
                                                            return 'Sin entrega de vacíos (todos son envases nuevos).';
                                                        }
                                                        return `Ten listos ${vaciosACanjear} ${vaciosACanjear === 1 ? 'bidón vacío' : 'bidones vacíos'} al recibir.`;
                                                    })()}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* 3. Tu pedido habitual (Mobile: 3º, Desktop: Fila 2, 4 col) */}
                            <div className="order-3 md:order-4 md:col-span-4 flex flex-col">
                                {renderPanelRecompra()}
                            </div>

                            {/* 4. Pedidos recientes (Mobile: 4º, Desktop: Fila 2, 8 col) */}
                            <div className="order-4 md:order-3 md:col-span-8 flex flex-col">
                                {renderBloquePedidosRecientes()}
                            </div>
                        </div>
                    ) : esClienteNuevo ? (
                        /* Si es cliente nuevo (sin pedidos anteriores) */
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch">
                            <div className="order-2 md:order-1 md:col-span-8 flex flex-col">
                                {renderGuiaClienteNuevo()}
                            </div>
                            <div className="order-1 md:order-2 md:col-span-4 flex flex-col">
                                {renderPanelRecompra(true)}
                            </div>
                        </div>
                    ) : (
                        /* Si no hay pedido en curso pero tiene historial anterior */
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch">
                            <div className="order-2 md:order-1 md:col-span-8 flex flex-col">
                                {renderBloquePedidosRecientes()}
                            </div>
                            <div className="order-1 md:order-2 md:col-span-4 flex flex-col">
                                {renderPanelRecompra()}
                            </div>
                        </div>
                    )}
                </div>
            </div>
                </>
            )}

            {/* ============================================================== */}
            {/* 3. PIE DE PÁGINA: Compacto, sobrio y en armonía con el azul    */}
            {/* ============================================================== */}
            <footer className="w-full bg-[var(--azul-profundo)] py-5 transition-colors duration-150">
                <div className="w-full max-w-[1200px] mx-auto px-8">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                        {/* Bloque 1: Planta y Cobertura */}
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2.5 text-left">
                            <span className="text-[14px] font-semibold text-white">
                                Planta Central StarLife
                            </span>
                            <span className="hidden sm:inline text-white/30">·</span>
                            <span className="text-[13px] font-normal text-[var(--texto-banda-suave)]">
                                Chimbote / Nuevo Chimbote
                            </span>
                        </div>

                        {/* Bloque 2: Horarios de atención */}
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-[13px] font-normal text-[var(--texto-banda-suave)]">
                            <span>Lun a Sáb 8:00 a 18:00</span>
                            <span className="hidden sm:inline text-white/30">·</span>
                            <span>Dom 8:00 a 13:00</span>
                        </div>

                        {/* Bloque 3: Contacto WhatsApp en enlace de texto sobrio (sin competir en color) */}
                        <div className="flex items-center">
                            <a
                                href="https://wa.me/51942909367?text=Hola%20StarLife,%20me%20comunico%20desde%20el%20portal%20B2B."
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 text-[13px] text-white/85 hover:text-white transition-colors group cursor-pointer"
                            >
                                <Phone className="w-4 h-4 text-emerald-400 shrink-0 transition-transform group-hover:scale-110" aria-hidden="true" />
                                <span>WhatsApp: <strong className="font-semibold text-white">942 909 367</strong></span>
                            </a>
                        </div>
                    </div>
                </div>
            </footer>

            {/* MODAL LATERAL / DRAWER DETALLE DE PEDIDO UNIFICADO */}
            <DetallePedidoDrawer
                pedido={pedidoSeleccionado}
                token={token}
                tarifas={tarifasBackend}
                usuarioFallback={usuarioSanitizado}
                origenCancelacion="panel"
                onClose={() => setPedidoSeleccionado(null)}
                onPedidoActualizado={() => cargarDesdeApi(token)}
                onRepetir={(p) => handleReordenar(p.cantidad)}
            />
        </div>
    );
}
