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
            razonSocial: 'Mi Negocio',
            encargado: 'Administrador',
            telefono: '',
            telefonoFormateado: '',
            distrito: null,
            ruc: '',
            iniciales: 'MN',
            direccion: null,
            referencia: null
        };
    }

    const esSoloDigitos = (str) => typeof str === 'string' && /^\d{7,11}$/.test(str.trim());

    // 1. Extraer razón social auténtica del backend
    let razonSocial = usuarioCrudo.cliente?.razon_social || usuarioCrudo.razon_social || usuarioCrudo.razonSocial || '';

    // Si no vino razón social explícita, buscar en nombre_completo
    if (!razonSocial && usuarioCrudo.nombre_completo) {
        const match = usuarioCrudo.nombre_completo.match(/\(([^)]+)\)/);
        razonSocial = match ? match[1].trim() : usuarioCrudo.nombre_completo.trim();
    }

    let telefono = usuarioCrudo.telefono || usuarioCrudo.cliente?.telefono || '';

    // Si la razón social es sólo números (ej. un teléfono ingresado como nombre)
    if (esSoloDigitos(razonSocial)) {
        if (!telefono) telefono = razonSocial;
        razonSocial = 'Mi Negocio';
    }

    if (!razonSocial || razonSocial === 'Cliente StarLife') {
        razonSocial = 'Mi Negocio';
    }

    // 2. Extraer persona encargada auténtica
    let encargado = usuarioCrudo.cliente?.contacto_encargado || usuarioCrudo.contacto_encargado || usuarioCrudo.encargado || '';
    if (!encargado && usuarioCrudo.nombre_completo) {
        encargado = usuarioCrudo.nombre_completo.replace(/\s*\([^)]*\)/, '').trim();
    }
    if (!encargado) {
        encargado = 'Titular';
    }

    // 3. Extraer RUC / Documento auténtico
    const ruc = usuarioCrudo.cliente?.numero_documento || usuarioCrudo.numero_documento || usuarioCrudo.ruc || '';

    // 4. Extraer dirección y referencia reales (sin aceptar placeholders ni datos provisionales)
    const esDireccionValida = (texto) => {
        if (!texto || typeof texto !== 'string') return false;
        const t = texto.toLowerCase().trim();
        if (t.includes('punto de entrega comercial') || t.includes('av. bolognesi 456')) return false;
        if (t === 'chimbote' || t === 'nuevo chimbote' || t === 'chimbote, ancash' || t === 'chimbote, áncash') return false;
        return t.length >= 6;
    };

    let direccion = null;
    let referencia = null;
    let distrito = null;

    const dirs = usuarioCrudo.cliente?.direccion_entrega;
    if (Array.isArray(dirs) && dirs.length > 0) {
        const dirValida = dirs.find((d) => d.es_principal && esDireccionValida(d.direccion_texto)) || dirs.find((d) => esDireccionValida(d.direccion_texto));
        if (dirValida) {
            direccion = dirValida.direccion_texto;
            referencia = dirValida.referencia || null;
            distrito = dirValida.distrito || null;
        }
    } else if (usuarioCrudo.cliente?.direccion_principal && esDireccionValida(usuarioCrudo.cliente.direccion_principal.direccion_texto)) {
        direccion = usuarioCrudo.cliente.direccion_principal.direccion_texto;
        referencia = usuarioCrudo.cliente.direccion_principal.referencia || null;
        distrito = usuarioCrudo.cliente.direccion_principal.distrito || null;
    } else if (esDireccionValida(usuarioCrudo.direccion)) {
        direccion = usuarioCrudo.direccion;
        referencia = usuarioCrudo.referencia || null;
        distrito = usuarioCrudo.distrito || null;
    }

    // 5. Formatear teléfono si tiene 9 dígitos (ej. 942 909 367)
    let telefonoFormateado = telefono;
    if (telefono && /^\d{9}$/.test(telefono)) {
        telefonoFormateado = telefono.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3');
    }

    // 6. Calcular iniciales dinámicas y representativas
    let iniciales = 'ST';
    const limpia = razonSocial
        .replace(/\b(S\.?A\.?C\.?|S\.?R\.?L\.?|S\.?A\.?|E\.?I\.?R\.?L\.?)\b/gi, '')
        .trim();
    const palabras = limpia.split(/\s+/).filter(Boolean);
    const letras = palabras
        .map((p) => p.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ]/g, ''))
        .filter((p) => p.length > 0);

    if (letras.length >= 2) {
        const palabrasSignificativas = letras.filter((w) => !['de', 'del', 'la', 'el', 'los', 'las', 'y', 'en'].includes(w.toLowerCase()));
        if (palabrasSignificativas.length >= 2) {
            iniciales = (palabrasSignificativas[0][0] + palabrasSignificativas[1][0]).toUpperCase();
        } else {
            iniciales = (letras[0][0] + letras[1][0]).toUpperCase();
        }
    } else if (letras.length === 1) {
        iniciales = letras[0].slice(0, 2).toUpperCase();
    }

    return {
        ...usuarioCrudo,
        razonSocial,
        encargado,
        telefono,
        telefonoFormateado,
        distrito,
        ruc,
        iniciales,
        direccion,
        referencia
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
        case 'En ruta':
            return {
                etiqueta: 'En ruta',
                dot: 'bg-[#087FB9]',
                dotPing: false,
                texto: 'text-[#087FB9] dark:text-sky-400 font-medium'
            };
        case 'Entregado':
            return {
                etiqueta: 'Entregado',
                dot: 'bg-emerald-600',
                dotPing: false,
                texto: 'text-emerald-700 dark:text-emerald-400 font-medium'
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
        case 'Por Validar':
        case 'Por validar':
        case 'Pendiente de Validación de Pago':
        case 'Pendiente de Validación':
        case 'Pendiente':
        case 'Pendiente de Verificación':
        default:
            return {
                etiqueta: 'Por validar',
                dot: 'bg-amber-500',
                dotPing: false,
                texto: 'text-amber-800 dark:text-amber-300 font-medium'
            };
    }
}
