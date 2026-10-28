import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import {
    X,
    Phone,
    MessageSquare,
    Clock,
    MapPin,
    Package,
    HelpCircle,
    CheckCircle2,
    AlertCircle,
    ArrowRight
} from 'lucide-react';
import { obtenerPedidos } from '../../utils/mockPedidos';
import { getPedidoActivoApi, getHistorialPedidosApi, crearPedidoApi } from '../../api/pedidos.api';
import { useAuth } from '../../context/AuthContext';
import {
    sanitizarUsuario,
    clasificarEstadoPago,
    TARIFAS_STARLIFE
} from '../../utils/clienteUtils';

const PRECIO_RECARGA_20L = TARIFAS_STARLIFE.RECARGA_20L;
const PRECIO_ENVASE_NUEVO = TARIFAS_STARLIFE.ENVASE_NUEVO_20L;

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

/* Formato descriptivo para la banda y cabeceras: "Hoy, 10:55", "Ayer, 16:30" o "10 sep, 10:00" */
function formatearFechaBanda(fechaRaw) {
    if (!fechaRaw) return 'Hoy, 10:55';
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
    switch (estadoNorm) {
        case 'pago_por_validar':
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
                return 'El repartidor está en ruta a tu local. Ten listo el efectivo y tus bidones vacíos.';
            default:
                return null;
        }
    }
    switch (estadoNorm) {
        case 'pago_por_validar':
            return metodoInfo.textoExplicacion;
        case 'por_coordinar':
            return 'La planta programará tu entrega (8:00 a 13:00 o 14:00 a 18:00) en su hoja de ruta diaria.';
        case 'programada':
        case 'en_camino':
        default:
            return null;
    }
}

export default function PanelClientePage() {
    const navigate = useNavigate();
    const { token, user, login } = useAuth();

    const [pedidos, setPedidos] = useState([]);
    const [pedidoSeleccionado, setPedidoSeleccionado] = useState(null);
    const [drawerMounted, setDrawerMounted] = useState(false);
    const [cantidadRecompra, setCantidadRecompra] = useState(5);

    // Estado enlazado al backend / Supabase
    const [cargandoApi, setCargandoApi] = useState(false);
    const [pedidoActivoBackend, setPedidoActivoBackend] = useState(undefined);
    const [otrosPedidosCountBackend, setOtrosPedidosCountBackend] = useState(0);
    const [pedidosHistorialBackend, setPedidosHistorialBackend] = useState(null);

    const [usuario, setUsuario] = useState(() => {
        try {
            const stored = localStorage.getItem('starlife_usuario');
            return stored ? JSON.parse(stored) : null;
        } catch (e) {
            console.error(e);
            return null;
        }
    });

    // Cargar datos reales desde la API REST
    const cargarDesdeApi = async (tokenAuth) => {
        const t = tokenAuth || token;
        if (!t) return;
        setCargandoApi(true);
        try {
            const [activoRes, histRes] = await Promise.all([
                getPedidoActivoApi(t).catch((err) => {
                    console.warn('[API Pedidos] Error pedido activo:', err.message);
                    return { data: { pedidoActivo: null, otrosPedidosEnCursoCount: 0 } };
                }),
                getHistorialPedidosApi(t, { limit: 10 }).catch((err) => {
                    console.warn('[API Pedidos] Error historial:', err.message);
                    return { data: { pedidos: [] } };
                })
            ]);

            if (activoRes?.data) {
                setPedidoActivoBackend(activoRes.data.pedidoActivo || null);
                setOtrosPedidosCountBackend(activoRes.data.otrosPedidosEnCursoCount || 0);
            }
            if (histRes?.data?.pedidos) {
                setPedidosHistorialBackend(histRes.data.pedidos);
                const entregado = histRes.data.pedidos.find((p) => normalizarEstado(p.estado) === 'entregado');
                if (entregado && typeof entregado.cantidad === 'number') {
                    setCantidadRecompra(entregado.cantidad);
                }
            }
        } catch (error) {
            console.error('[API Pedidos] Error cargando datos de Supabase:', error);
        } finally {
            setCargandoApi(false);
        }
    };

    useEffect(() => {
        let activo = true;
        const init = async () => {
            const tokenGuardado = localStorage.getItem('starlife_token');
            if (tokenGuardado) {
                await cargarDesdeApi(tokenGuardado);
            } else {
                // Auto-login con cliente 1 (yape@starlife.pe) para experiencia inmediata
                try {
                    await login('yape@starlife.pe', '123456');
                    const t = localStorage.getItem('starlife_token');
                    if (activo && t) {
                        await cargarDesdeApi(t);
                    }
                } catch (e) {
                    console.warn('Auto-login inicial:', e);
                }
            }
        };
        init();

        const storedUser = localStorage.getItem('starlife_usuario');
        if (storedUser) {
            try {
                setUsuario((prev) => ({ ...prev, ...JSON.parse(storedUser) }));
            } catch (e) {
                console.error(e);
            }
        }

        const handleActualizacion = () => {
            const t = localStorage.getItem('starlife_token');
            if (t) cargarDesdeApi(t);
        };

        window.addEventListener('starlife_pedidos_updated', handleActualizacion);
        window.addEventListener('storage', handleActualizacion);
        return () => {
            activo = false;
            window.removeEventListener('starlife_pedidos_updated', handleActualizacion);
            window.removeEventListener('storage', handleActualizacion);
        };
    }, [token]);

    // Cierre accesible con Escape
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && pedidoSeleccionado) {
                cerrarDrawer();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [pedidoSeleccionado]);

    // Bloqueo de scroll compensado al abrir el drawer
    useEffect(() => {
        if (pedidoSeleccionado) {
            const scrollBarWidth = window.innerWidth - document.documentElement.clientWidth;
            document.body.style.overflow = 'hidden';
            if (scrollBarWidth > 0) {
                document.body.style.paddingRight = `${scrollBarWidth}px`;
            }
            const raf = requestAnimationFrame(() => setDrawerMounted(true));
            return () => cancelAnimationFrame(raf);
        } else {
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
            setDrawerMounted(false);
        }
        return () => {
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
        };
    }, [pedidoSeleccionado]);

    const cerrarDrawer = () => {
        setDrawerMounted(false);
        setTimeout(() => setPedidoSeleccionado(null), 180);
    };

    const usuarioSanitizado = sanitizarUsuario(user || usuario);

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
        const lista = pedidoActivo
            ? pedidos.filter((p) => p.id !== pedidoActivo.id)
            : [...pedidos];
        return lista
            .sort((a, b) => obtenerTimestampPedido(b) - obtenerTimestampPedido(a))
            .slice(0, 5);
    }, [pedidos, pedidoActivo]);

    // Resuelve historial de pedidos entregados desde API o fallback
    const pedidosHistorial = pedidosHistorialBackend !== null ? pedidosHistorialBackend : pedidosHistorialFallback;

    const esClienteNuevo = useMemo(() => {
        return !pedidoActivo && (!pedidosHistorial || pedidosHistorial.length === 0);
    }, [pedidoActivo, pedidosHistorial]);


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
    const renderEstadoTabla = (estadoRaw) => {
        const estadoNorm = normalizarEstado(estadoRaw);
        if (estadoNorm === 'entregado') {
            return (
                <span className="text-[14px] text-[var(--entregado)] font-normal whitespace-nowrap">
                    Entregado
                </span>
            );
        }
        const nombres = {
            pago_por_validar: 'Pago por validar',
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
        const cantidadEfectiva = !isNaN(cantNum) && cantNum >= 5 && cantNum <= 200 ? Math.floor(cantNum) : 5;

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
                            S/ 8.00 por bidón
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
                            {((!isNaN(cantNum) ? cantNum : 5) * 8).toFixed(2)}
                        </span>
                    </div>
                    <p className="text-[12px] text-[var(--texto-secundario)] font-normal mt-1.5 tabular-nums">
                        {!isNaN(cantNum) ? cantNum : 5} recargas × S/ 8.00 · Flete gratis
                    </p>
                </div>

                {/* Botón primario de ancho completo y 52 px de alto + Explicación relevante */}
                <div className="flex flex-col gap-3">
                    <button
                        type="button"
                        disabled={esInvalidoCantidad}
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
                            : 'Tarifa: S/ 8.00 por recarga de 20 L. Trae tus bidones vacíos para el canje.'}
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
                    className="text-[14px] font-semibold text-[var(--azul-marca)] hover:underline"
                >
                    Ver todo
                </Link>
            </div>

            {/* Tabla con layout fijo en escritorio (>= 900 px): líneas terminan exactamente en el borde sin sobresalir */}
            <div className="hidden min-[900px]:block w-full">
                <table className="w-full table-fixed border-collapse">
                    <colgroup>
                        <col style={{ width: '18%' }} />
                        <col style={{ width: '16%' }} />
                        <col style={{ width: '22%' }} />
                        <col style={{ width: '16%' }} />
                        <col style={{ width: '16%' }} />
                        <col style={{ width: '12%' }} />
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
                                    <p className="text-[15px] font-semibold text-[var(--texto)]">No tienes pedidos anteriores</p>
                                    <p className="text-[13px] mt-1 text-[var(--texto-secundario)]">Tus pedidos completados se mostrarán en esta lista.</p>
                                </td>
                            </tr>
                        ) : (
                            pedidosHistorial.map((pedido) => (
                                <tr
                                    key={pedido.id}
                                    onClick={() => setPedidoSeleccionado(pedido)}
                                    className="group h-[68px] border-b border-[var(--linea-fila)] last:border-b-0 hover:bg-[var(--superficie-tenue)] transition-colors cursor-pointer"
                                >
                                    <td className="pl-6 pr-3 text-[14px] font-normal text-[var(--texto)] tabular-nums whitespace-nowrap">
                                        {pedido.codigo}
                                    </td>
                                    <td className="px-3 text-[14px] text-[var(--texto-secundario)] font-normal tabular-nums whitespace-nowrap">
                                        {formatearFechaTabla(pedido.fecha)}
                                    </td>
                                    <td className="px-3 text-[14px] text-[var(--texto)] font-normal whitespace-nowrap truncate">
                                        {pedido.cantidad} {pedido.cantidad === 1 ? 'bidón' : 'bidones'}
                                        {pedido.envasesComprados > 0 && ` (+${pedido.envasesComprados})`}
                                    </td>
                                    <td className="px-3 text-right text-[14px] font-semibold text-[var(--texto)] tabular-nums whitespace-nowrap">
                                        S/ {Number(pedido.total || 0).toFixed(2)}
                                    </td>
                                    <td className="px-3 text-left whitespace-nowrap">
                                        {renderEstadoTabla(pedido.estado)}
                                    </td>
                                    <td className="pl-2 pr-6 text-right whitespace-nowrap">
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleReordenar(pedido.cantidad);
                                            }}
                                            className="inline-flex items-center justify-end font-semibold text-[14px] text-[var(--azul-marca)] group-hover:underline hover:underline bg-transparent border-0 cursor-pointer p-0 select-none"
                                        >
                                            Repetir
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
                        <p className="text-[14px] font-semibold text-[var(--texto)]">No tienes pedidos anteriores</p>
                        <p className="text-[12px] mt-1 text-[var(--texto-secundario)]">Tus pedidos completados se mostrarán aquí.</p>
                    </div>
                ) : (
                    pedidosHistorial.map((pedido) => (
                        <div
                            key={pedido.id}
                            onClick={() => setPedidoSeleccionado(pedido)}
                            className="p-4 sm:p-6 flex flex-col gap-2.5 cursor-pointer hover:bg-[var(--superficie-tenue)] transition-colors"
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
                                {renderEstadoTabla(pedido.estado)}
                            </div>

                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[14px] text-[var(--texto)] font-normal">
                                    {pedido.cantidad} {pedido.cantidad === 1 ? 'bidón' : 'bidones'}
                                    {pedido.envasesComprados > 0 && ` (+${pedido.envasesComprados})`}
                                </span>
                                <div className="flex items-center gap-3">
                                    <span className="text-[14px] font-semibold text-[var(--texto)] tabular-nums">
                                        S/ {pedido.total.toFixed(2)}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleReordenar(pedido.cantidad);
                                        }}
                                        className="inline-flex items-center justify-end min-h-[44px] font-semibold text-[14px] text-[var(--azul-marca)] hover:underline bg-transparent border-0 cursor-pointer p-0 select-none"
                                    >
                                        Repetir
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
                                        Paso {(() => {
                                            const e = normalizarEstado(pedidoActivo.estado);
                                            if (e === 'pago_por_validar') return 2;
                                            if (e === 'por_coordinar') return 3;
                                            if (e === 'programada' || e === 'en_camino') return 4;
                                            return 2;
                                        })()} de 4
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
                                        return (
                                            <div className="w-full flex flex-col items-start gap-2">
                                                <a
                                                    href={urlWa}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="w-full h-[52px] rounded-[14px] bg-white text-[var(--texto)] hover:bg-white/95 text-[15px] font-semibold transition-all duration-150 cursor-pointer select-none flex items-center justify-center gap-2.5 whitespace-nowrap shadow-sm"
                                                >
                                                    <WhatsAppIcon className="w-5 h-5 text-[var(--verde)] shrink-0" aria-hidden="true" />
                                                    <span>Enviar captura por WhatsApp</span>
                                                </a>
                                                <p className="text-[14px] font-normal text-[var(--texto-banda-suave)]">
                                                    {metodoInfo.textoAyuda || 'Si ya la enviaste, no tienes que hacer nada más.'}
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
                                                <span className="text-[14px] font-normal text-[var(--texto-banda-suave)]">Turno asignado</span>
                                                <p className="text-[26px] font-semibold leading-tight mt-1 text-white">
                                                    {llegadaTexto}
                                                </p>
                                            </div>
                                        );
                                    }

                                    if (estadoNorm === 'en_camino') {
                                        const franja = pedidoActivo.entrega?.franja || (pedidoActivo.turno || 'Mañana, 8:00 a 13:00');
                                        return (
                                            <div className="w-full flex flex-col items-start">
                                                <span className="text-[14px] font-normal text-[var(--texto-banda-suave)]">Llegada estimada</span>
                                                <p className="text-[26px] font-semibold leading-tight mt-1 text-white">
                                                    Hoy, {franja}
                                                </p>
                                                <p className="text-[14px] font-normal text-[var(--texto-banda-suave)] mt-1">
                                                    Ten listos tus bidones vacíos para el canje.
                                                </p>
                                            </div>
                                        );
                                    }

                                    return null;
                                })()}
                            </div>
                        </div>

                        {/* Stepper: 24 px entre Fila 1 y el stepper, pista continua y relleno de avance */}
                        {stepperConfig && (
                            <div className="w-full mt-6">
                                <div className="relative w-full min-h-[64px]">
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
                                                    const estadoNorm = normalizarEstado(pedidoActivo.estado);
                                                    const esValidado = estadoNorm !== 'pago_por_validar';
                                                    if (detectarMetodoPagoExacto(pedidoActivo).esEfectivo) {
                                                        return (
                                                            <span className="text-[14px] font-semibold text-[var(--texto-secundario)]">
                                                                Contra entrega
                                                            </span>
                                                        );
                                                    }
                                                    if (esValidado) {
                                                        return (
                                                            <span className="text-[14px] font-semibold text-[var(--verde)]">
                                                                Validado
                                                            </span>
                                                        );
                                                    }
                                                    return (
                                                        <span className="text-[14px] font-semibold text-[var(--en-curso)]">
                                                            Por validar
                                                        </span>
                                                    );
                                                })()}
                                            </div>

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
                                                            if (estadoNorm === 'pago_por_validar' || estadoNorm === 'por_coordinar') {
                                                                return (
                                                                    <>
                                                                        <span className="text-[16px] font-semibold text-[var(--texto)]">
                                                                            Por asignar
                                                                        </span>
                                                                        <span className="text-[14px] text-[var(--texto-secundario)] font-normal mt-0.5">
                                                                            Ventana estimada: mañana, 8:00 a 13:00
                                                                        </span>
                                                                    </>
                                                                );
                                                            }
                                                            return (
                                                                <span className="text-[16px] font-semibold text-[var(--texto)]">
                                                                    {pedidoActivo.turno && pedidoActivo.turno.toLowerCase().includes('tarde')
                                                                        ? 'Hoy, 14:00 a 18:00'
                                                                        : 'Mañana, 8:00 a 13:00'}
                                                                </span>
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
                                                    <span className="text-[16px] text-[var(--texto)] font-normal">
                                                        {pedidoActivo.direccion || 'Av. Bolognesi 456, Chimbote'}
                                                    </span>
                                                    <span className="text-[14px] text-[var(--texto-secundario)] font-normal mt-0.5">
                                                        {pedidoActivo.referencia ? `Ref: ${pedidoActivo.referencia}` : 'Ref: Frente al parque Bolognesi'}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Productos */}
                                            <div className="py-4 border-b border-[var(--linea-fila)] flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-4">
                                                <span className="w-auto sm:w-[160px] shrink-0 text-[14px] text-[var(--texto-secundario)] font-normal">
                                                    Productos
                                                </span>
                                                <span className="text-[16px] text-[var(--texto)] font-normal">
                                                    {pedidoActivo.cantidad} {pedidoActivo.cantidad === 1 ? 'bidón' : 'bidones'}
                                                    {pedidoActivo.envasesComprados > 0 && ` (+${pedidoActivo.envasesComprados} envases nuevos)`}
                                                </span>
                                            </div>

                                            {/* Canje de envases */}
                                            <div className="py-4 flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-4">
                                                <span className="w-auto sm:w-[160px] shrink-0 text-[14px] text-[var(--texto-secundario)] font-normal">
                                                    Canje de envases
                                                </span>
                                                <span className="text-[16px] text-[var(--texto)] font-normal">
                                                    Ten listos {pedidoActivo.cantidad} bidones vacíos al recibir.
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

            {/* ============================================================== */}
            {/* MODAL LATERAL / DRAWER DETALLE DE PEDIDO (Preservado)          */}
            {/* ============================================================== */}
            {typeof document !== 'undefined' && pedidoSeleccionado && createPortal(
                <div
                    className="fixed inset-0 z-50 overflow-hidden"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="drawer-titulo"
                >
                    <div
                        className={`fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity duration-200 ease-out ${drawerMounted ? 'opacity-100' : 'opacity-0'
                            }`}
                        onClick={cerrarDrawer}
                        aria-hidden="true"
                    />

                    <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
                        <div
                            className={`w-screen max-w-md bg-[var(--superficie)] border-l border-[var(--linea)] shadow-xl flex flex-col justify-between transition-transform duration-200 ease-drawer ${drawerMounted ? 'translate-x-0' : 'translate-x-full'
                                }`}
                        >
                            {/* Cabecera del Drawer */}
                            <div className="px-6 py-5 border-b border-[var(--linea)] flex items-start justify-between gap-4">
                                <div>
                                    <div className="flex items-center gap-3">
                                        <h3 id="drawer-titulo" className="text-[20px] font-semibold text-[var(--texto)]">
                                            {pedidoSeleccionado.codigo}
                                        </h3>
                                        {renderEstadoTabla(pedidoSeleccionado.estado)}
                                    </div>
                                    <p className="text-[14px] text-[var(--texto-secundario)] font-normal mt-1 tabular-nums">
                                        Registrado el {formatearFechaTabla(pedidoSeleccionado.fecha)}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={cerrarDrawer}
                                    aria-label="Cerrar detalle"
                                    className="p-1.5 -mr-1.5 rounded-lg text-[var(--texto-secundario)] hover:text-[var(--texto)] hover:bg-black/[0.04] transition-colors cursor-pointer min-w-[44px] min-h-[44px] flex items-center justify-center"
                                >
                                    <X className="w-5 h-5" aria-hidden="true" />
                                </button>
                            </div>

                            {/* Desglose Contable y Operativo */}
                            <div className="p-6 overflow-y-auto flex-1 divide-y divide-[var(--linea)] text-[14px]">
                                {/* Resumen del Pedido */}
                                <div className="pb-5">
                                    <h4 className="font-semibold text-[var(--texto)] mb-3 text-[16px]">
                                        Resumen de tu compra
                                    </h4>
                                    <dl className="flex flex-col gap-2.5">
                                        <div className="flex justify-between">
                                            <dt className="text-[var(--texto-secundario)] font-normal">
                                                Recargas 20L ({pedidoSeleccionado.cantidad} × S/ {PRECIO_RECARGA_20L.toFixed(2)})
                                            </dt>
                                            <dd className="font-semibold text-[var(--texto)] tabular-nums">
                                                S/ {(pedidoSeleccionado.cantidad * PRECIO_RECARGA_20L).toFixed(2)}
                                            </dd>
                                        </div>

                                        {pedidoSeleccionado.envasesComprados > 0 && (
                                            <div className="flex justify-between">
                                                <dt className="text-[var(--texto-secundario)] font-normal">
                                                    Envases nuevos ({pedidoSeleccionado.envasesComprados} × S/ {PRECIO_ENVASE_NUEVO.toFixed(2)})
                                                </dt>
                                                <dd className="font-semibold text-[var(--texto)] tabular-nums">
                                                    S/ {(pedidoSeleccionado.envasesComprados * PRECIO_ENVASE_NUEVO).toFixed(2)}
                                                </dd>
                                            </div>
                                        )}

                                        <div className="flex justify-between pt-3 mt-1 border-t border-[var(--linea)] text-[16px]">
                                            <dt className="font-semibold text-[var(--texto)]">Monto total</dt>
                                            <dd className="font-semibold text-[var(--texto)] tabular-nums">
                                                S/ {pedidoSeleccionado.total.toFixed(2)}
                                            </dd>
                                        </div>
                                    </dl>
                                </div>

                                {/* Información de Pago */}
                                <div className="py-5">
                                    <h4 className="font-semibold text-[var(--texto)] mb-3 text-[16px]">
                                        Forma de pago
                                    </h4>
                                    {(() => {
                                        const pagoInfo = clasificarEstadoPago(pedidoSeleccionado);
                                        return (
                                            <div className="flex flex-col gap-2.5">
                                                <dl className="flex flex-col gap-2">
                                                    <div className="flex justify-between">
                                                        <dt className="text-[var(--texto-secundario)] font-normal">Método</dt>
                                                        <dd className="font-medium text-[var(--texto)]">{pedidoSeleccionado.metodoPago}</dd>
                                                    </div>
                                                    <div className="flex justify-between">
                                                        <dt className="text-[var(--texto-secundario)] font-normal">Estado</dt>
                                                        <dd className="font-medium text-[var(--texto)]">{pagoInfo.etiqueta}</dd>
                                                    </div>
                                                </dl>
                                                <p className="text-[var(--texto-secundario)] font-normal leading-relaxed mt-1">
                                                    {pagoInfo.descripcion}
                                                </p>
                                            </div>
                                        );
                                    })()}
                                </div>

                                {/* Datos de Entrega */}
                                <div className="pt-5">
                                    <h4 className="font-semibold text-[var(--texto)] mb-3 text-[16px]">
                                        Lugar de entrega
                                    </h4>
                                    <dl className="flex flex-col gap-2">
                                        <div className="flex justify-between gap-4">
                                            <dt className="text-[var(--texto-secundario)] font-normal shrink-0">Dirección</dt>
                                            <dd className="font-medium text-[var(--texto)] text-right">
                                                {pedidoSeleccionado.direccion || usuarioSanitizado.direccion}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-4">
                                            <dt className="text-[var(--texto-secundario)] font-normal shrink-0">Turno de llegada</dt>
                                            <dd className="font-medium text-[var(--texto)] text-right">
                                                {pedidoSeleccionado.turno || 'Mañana: 8:00 AM – 1:00 PM'}
                                            </dd>
                                        </div>
                                    </dl>
                                </div>
                            </div>

                            {/* Acciones del Drawer */}
                            <div className="p-6 border-t border-[var(--linea)] flex items-center gap-3 bg-black/[0.02]">
                                <button
                                    type="button"
                                    onClick={cerrarDrawer}
                                    className="h-[52px] px-5 rounded-[14px] text-[15px] font-medium text-[var(--texto)] bg-white border border-[var(--borde)] hover:bg-black/[0.04] transition-colors cursor-pointer"
                                >
                                    Cerrar
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        cerrarDrawer();
                                        handleReordenar(pedidoSeleccionado.cantidad);
                                    }}
                                    style={{
                                        background: 'linear-gradient(100deg, var(--azul-boton-inicio), var(--azul-boton-fin))'
                                    }}
                                    className="flex-1 inline-flex items-center justify-center h-[52px] px-5 rounded-[14px] text-[15px] font-semibold text-white transition-all hover:brightness-[1.05] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--azul-marca)]/40 cursor-pointer"
                                >
                                    Volver a pedir ({pedidoSeleccionado.cantidad} bidones)
                                </button>
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}
