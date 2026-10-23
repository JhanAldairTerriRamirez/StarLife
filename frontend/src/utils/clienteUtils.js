// Utilidades centrales para sanitización de cliente B2B, tarifas y estados semánticos de pedidos

export const TARIFAS_STARLIFE = {
    RECARGA_20L: 8.00,
    ENVASE_NUEVO_20L: 25.00
};

/**
 * Sanitiza los datos del usuario en localStorage para evitar mostrar números telefónicos
 * crudos en saludos, avatares o encabezados.
 */
export function sanitizarUsuario(usuarioCrudo) {
    if (!usuarioCrudo || typeof usuarioCrudo !== 'object') {
        return {
            razonSocial: 'Bodega San Martín',
            encargado: 'Carlos Ramírez',
            telefono: '942909367',
            telefonoFormateado: '942 909 367',
            distrito: 'Chimbote',
            ruc: '20601234567',
            iniciales: 'SM'
        };
    }

    const esSoloDigitos = (str) => typeof str === 'string' && /^\d{7,11}$/.test(str.trim());

    // Identificar si la razón social o nombre es un teléfono puro
    let razonSocial = usuarioCrudo.razonSocial || usuarioCrudo.nombre || '';
    let telefono = usuarioCrudo.telefono || '';

    if (esSoloDigitos(razonSocial)) {
        if (!telefono) telefono = razonSocial;
        razonSocial = 'Bodega San Martín';
    }

    if (!razonSocial || razonSocial === 'Cliente StarLife') {
        razonSocial = 'Bodega San Martín';
    }

    const encargado = usuarioCrudo.encargado || 'Carlos Ramírez';
    const distrito = usuarioCrudo.distrito || 'Chimbote';
    const ruc = usuarioCrudo.ruc || '20601234567';

    // Formatear teléfono si tiene 9 dígitos (ej. 942 909 367)
    let telefonoFormateado = telefono;
    if (telefono && /^\d{9}$/.test(telefono)) {
        telefonoFormateado = telefono.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3');
    }

    // Calcular iniciales solo si hay caracteres alfabéticos válidos
    let iniciales = null;
    const palabras = razonSocial.trim().split(/\s+/).filter(Boolean);
    const letras = palabras
        .map((p) => p.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ]/g, ''))
        .filter((p) => p.length > 0);

    if (letras.length > 0) {
        iniciales = letras.slice(0, 2).map((p) => p[0].toUpperCase()).join('');
    }

    return {
        ...usuarioCrudo,
        razonSocial,
        encargado,
        telefono,
        telefonoFormateado,
        distrito,
        ruc,
        iniciales
    };
}

/**
 * Clasifica de forma no ambigua el estado de pago del pedido.
 * Elimina la ambigüedad de la palabra "Cancelado" (en contabilidad = pagado vs anulado).
 */
export function clasificarEstadoPago(pedido) {
    if (!pedido) {
        return {
            tipo: 'pendiente',
            etiqueta: 'Pendiente',
            detalle: 'Sin registro',
            claseBadge: 'text-slate-700 bg-slate-100 border border-slate-200',
            claseMonto: 'text-slate-900 font-bold',
            descripcion: 'Esperando confirmación.'
        };
    }

    const estPago = pedido.estadoPago || '';
    const estEntrega = pedido.estado || '';
    const metodo = pedido.metodoPago || '';

    // 1. Pedido rechazado / anulado
    if (estPago === 'Rechazado' || estEntrega.includes('Sin Pago Yape') || estEntrega.includes('Cancelado')) {
        return {
            tipo: 'rechazado',
            etiqueta: 'Rechazado',
            detalle: 'Sin comprobante',
            dot: 'bg-rose-500',
            texto: 'text-rose-700 font-medium',
            claseMonto: 'text-rose-700 font-bold line-through',
            descripcion: pedido.motivoRechazo || 'Pedido no procesado por falta de comprobante válido.'
        };
    }

    // 2. Yape / Transferencia con pago validado
    if (metodo === 'Yape / Transferencia') {
        const esPagado = estPago === 'Cancelado' || estPago === 'Cancelado (Pagado)' || estPago === 'Pagado';
        if (esPagado) {
            return {
                tipo: 'pagado',
                etiqueta: 'Pagado',
                detalle: pedido.codigoOperacion ? `Op: #${pedido.codigoOperacion}` : 'Verificado',
                dot: 'bg-emerald-500',
                texto: 'text-emerald-700 font-medium',
                claseMonto: 'text-emerald-700 font-bold',
                descripcion: `Pago verificado por planta con Código de Operación #${pedido.codigoOperacion || 'S/N'}. Despacho autorizado.`
            };
        }
        return {
            tipo: 'pendiente_voucher',
            etiqueta: 'Pendiente de Voucher',
            detalle: 'Enviar comprobante WhatsApp',
            dot: 'bg-amber-500',
            texto: 'text-amber-800 font-medium',
            claseMonto: 'text-slate-900 font-bold',
            descripcion: 'Esperando captura del comprobante por WhatsApp para autorizar el camión.'
        };
    }

    // 3. Efectivo contra entrega
    if (metodo === 'Efectivo contra entrega') {
        if (estEntrega === 'Entregado') {
            return {
                tipo: 'pagado',
                etiqueta: 'Pagado contra entrega',
                detalle: 'Efectivo',
                dot: 'bg-emerald-500',
                texto: 'text-emerald-700 font-medium',
                claseMonto: 'text-emerald-700 font-bold',
                descripcion: 'Importe cobrado en efectivo al momento de la entrega.'
            };
        }
        return {
            tipo: 'contra_entrega',
            etiqueta: 'Contra Entrega',
            detalle: 'Efectivo en mano',
            dot: 'bg-slate-400',
            texto: 'text-slate-700 font-medium',
            claseMonto: 'text-slate-900 font-bold',
            descripcion: 'Pago en efectivo al chofer al momento de recepcionar los bidones.'
        };
    }

    return {
        tipo: 'desconocido',
        etiqueta: 'Por verificar',
        detalle: metodo,
        dot: 'bg-slate-400',
        texto: 'text-slate-700 font-medium',
        claseMonto: 'text-slate-900 font-bold',
        descripcion: 'Estado de pago en proceso.'
    };
}

/**
 * Clasifica el estado logístico / físico de reparto del pedido con indicadores tipográficos nítidos.
 */
export function clasificarEstadoEntrega(estado) {
    switch (estado) {
        case 'En Ruta de Reparto':
        case 'En Ruta':
            return {
                etiqueta: 'En Ruta',
                dot: 'bg-sky-500',
                dotPing: true,
                texto: 'text-sky-950 font-medium'
            };
        case 'Entregado':
            return {
                etiqueta: 'Entregado',
                dot: 'bg-emerald-500',
                dotPing: false,
                texto: 'text-slate-700 font-medium'
            };
        case 'Cancelado (Sin Pago Yape)':
        case 'Cancelado':
        case 'Anulado':
            return {
                etiqueta: 'Anulado',
                dot: 'bg-rose-500',
                dotPing: false,
                texto: 'text-rose-700 font-medium'
            };
        case 'Pendiente de Validación de Pago':
        case 'Pendiente de Validación':
            return {
                etiqueta: 'Por Validar',
                dot: 'bg-amber-500',
                dotPing: false,
                texto: 'text-slate-800 font-medium'
            };
        case 'Pendiente':
        case 'Pendiente de Verificación':
        default:
            return {
                etiqueta: 'Pendiente',
                dot: 'bg-amber-500',
                dotPing: false,
                texto: 'text-slate-800 font-medium'
            };
    }
}
