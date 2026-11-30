import {
    Truck,
    Clock,
    CheckCircle2,
    CalendarClock,
    AlertTriangle,
    XCircle,
    Banknote,
} from 'lucide-react';
import {
    obtenerBadgeEstadoRuta,
    obtenerBadgeEstadoVisita,
    esMetodoEfectivo,
} from './rutaHelpers.js';

/**
 * Envuelve obtenerBadgeEstadoRuta añadiendo un ícono Lucide semántico
 * para que StatusBadge muestre diferenciación cromática sin alterar el componente compartido.
 */
export function obtenerBadgeRutaConIcono(estadoRuta) {
    const base = obtenerBadgeEstadoRuta(estadoRuta);
    switch (estadoRuta) {
        case 'En Despacho':
            return { ...base, icon: Truck };
        case 'Completada':
            return { ...base, icon: Clock };
        case 'Liquidada':
            return { ...base, icon: CheckCircle2 };
        case 'Planificada':
        default:
            return { ...base, icon: CalendarClock };
    }
}

/**
 * Envuelve obtenerBadgeEstadoVisita añadiendo un ícono Lucide semántico.
 */
export function obtenerBadgeVisitaConIcono(estadoVisita) {
    const base = obtenerBadgeEstadoVisita(estadoVisita);
    switch (estadoVisita) {
        case 'Visitado y Entregado':
            return { ...base, icon: CheckCircle2 };
        case 'Cliente Ausente':
            return { ...base, icon: AlertTriangle };
        case 'Reprogramado':
            return { ...base, icon: CalendarClock };
        case 'Cancelado':
            return { ...base, icon: XCircle };
        case 'Pendiente':
        default:
            return { ...base, icon: Clock };
    }
}

/**
 * Calcula variante, etiqueta exacta e ícono semántico para el estado de pago de una parada.
 */
export function obtenerBadgePagoConIcono(pago) {
    if (!pago) {
        return { variant: 'outline', label: 'Efectivo', icon: Banknote };
    }
    switch (pago.estadoPago) {
        case 'Validado':
            return {
                variant: 'success',
                label: `${pago.metodoPago} · Validado`,
                icon: CheckCircle2,
            };
        case 'Observado':
            return {
                variant: 'warning',
                label: `${pago.metodoPago} · Observado`,
                icon: AlertTriangle,
            };
        case 'Rechazado':
            return {
                variant: 'danger',
                label: `${pago.metodoPago} · Rechazado`,
                icon: XCircle,
            };
        case 'Pendiente':
        default:
            return esMetodoEfectivo(pago.metodoPago)
                ? {
                      variant: 'info',
                      label: 'Efectivo contraentrega',
                      icon: Banknote,
                  }
                : {
                      variant: 'warning',
                      label: `${pago.metodoPago} · Por validar`,
                      icon: Clock,
                  };
    }
}
