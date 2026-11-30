// Utilidades centrales para sanitización de cliente B2B, tarifas y estados semánticos de pedidos

export const TARIFAS_STARLIFE = {
    RECARGA_20L: 4.00,
    ENVASE_NUEVO_20L: 14.50,
    moneda: 'PEN',
    pedidoMinimo: 5,
    precioEnvaseNuevo: 14.50,
    tramosRecarga: [
        { id: 'ESTANDAR', etiqueta: 'Estándar', minCantidad: 5, maxCantidad: 9, precioUnitario: 4.00, bonificacionRecargas: 0 },
        { id: 'PROMO_10', etiqueta: 'Promo 10+', minCantidad: 10, maxCantidad: 19, precioUnitario: 4.00, bonificacionRecargas: 1 },
        { id: 'PROMO_20', etiqueta: 'Promo 20+', minCantidad: 20, maxCantidad: 39, precioUnitario: 3.50, bonificacionRecargas: 2 },
        { id: 'MAYORISTA', etiqueta: 'Mayorista 40+', minCantidad: 40, maxCantidad: null, precioUnitario: 2.50, bonificacionRecargas: 0 },
    ],
};

function toCents(valor) {
    return Math.round((Number(valor) || 0) * 100);
}

function fromCents(centimos) {
    return Number((centimos / 100).toFixed(2));
}

export function normalizarTarifasBackend(tarifasApi) {
    if (!tarifasApi || typeof tarifasApi !== 'object') {
        return TARIFAS_STARLIFE;
    }

    const precioEnvase = Number.isFinite(Number(tarifasApi.precioEnvaseNuevo ?? tarifasApi.envaseNuevo20L))
        ? Number(tarifasApi.precioEnvaseNuevo ?? tarifasApi.envaseNuevo20L)
        : TARIFAS_STARLIFE.precioEnvaseNuevo;

    const tramos = Array.isArray(tarifasApi.tramosRecarga) && tarifasApi.tramosRecarga.length > 0
        ? tarifasApi.tramosRecarga
        : TARIFAS_STARLIFE.tramosRecarga;

    return {
        ...TARIFAS_STARLIFE,
        ...tarifasApi,
        RECARGA_20L: tramos[0]?.precioUnitario ?? TARIFAS_STARLIFE.RECARGA_20L,
        ENVASE_NUEVO_20L: precioEnvase,
        precioEnvaseNuevo: precioEnvase,
        tramosRecarga: tramos,
    };
}

/**
 * Espejo exacto del motor de tarifas y bonificaciones del backend.
 */
export function calcularCotizacionCliente(
    {
        cantidad = 0,
        envasesNuevos = 0,
        envasesVacios,
        saldoBonificacionDisponible = 0,
    },
    tarifasApi
) {
    const config = normalizarTarifasBackend(tarifasApi);
    const cantPagada = Math.max(0, Math.trunc(Number(cantidad) || 0));
    const nuevos = Math.max(0, Math.trunc(Number(envasesNuevos) || 0));
    const saldoPrevio = Math.max(0, Math.trunc(Number(saldoBonificacionDisponible) || 0));

    const tramo = config.tramosRecarga.find(
        (t) => cantPagada >= t.minCantidad && (t.maxCantidad === null || cantPagada <= t.maxCantidad)
    ) || config.tramosRecarga[0];

    const vaciosEfectivos = envasesVacios === undefined
        ? cantPagada
        : Math.max(0, Math.trunc(Number(envasesVacios) || 0));

    const bonificacionGenerada = cantPagada >= config.pedidoMinimo ? (tramo?.bonificacionRecargas ?? 0) : 0;
    const bonificacionTotalDisponible = bonificacionGenerada + saldoPrevio;

    const capacidadEnvases = vaciosEfectivos + nuevos;
    const capacidadParaExtras = Math.max(0, capacidadEnvases - cantPagada);
    const bonificacionesEntregadasAhora = Math.min(bonificacionTotalDisponible, capacidadParaExtras);
    const nuevoSaldoBonificacion = bonificacionTotalDisponible - bonificacionesEntregadasAhora;
    const bidonesEntregadosLlenos = cantPagada + bonificacionesEntregadasAhora;
    const envasesFaltantesParaBonificacion = Math.max(
        0,
        cantPagada + bonificacionTotalDisponible - capacidadEnvases
    );

    const precioRecargaCents = toCents(tramo?.precioUnitario ?? config.RECARGA_20L);
    const precioEnvaseCents = toCents(config.precioEnvaseNuevo);
    const subtotalRecargasCents = cantPagada * precioRecargaCents;
    const subtotalEnvasesCents = nuevos * precioEnvaseCents;

    return {
        tramoId: tramo?.id || 'ESTANDAR',
        tramoEtiqueta: tramo?.etiqueta || 'Estándar',
        cantidadPagada: cantPagada,
        envasesNuevos: nuevos,
        envasesVacios: vaciosEfectivos,
        precioRecargaUnitario: fromCents(precioRecargaCents),
        precioEnvaseUnitario: fromCents(precioEnvaseCents),
        subtotalRecargas: fromCents(subtotalRecargasCents),
        subtotalEnvases: fromCents(subtotalEnvasesCents),
        montoTotal: fromCents(subtotalRecargasCents + subtotalEnvasesCents),
        bonificacionGenerada,
        saldoBonificacionPrevio: saldoPrevio,
        bonificacionTotalDisponible,
        bonificacionesEntregadasAhora,
        nuevoSaldoBonificacion,
        bidonesEntregadosLlenos,
        envasesFaltantesParaBonificacion,
    };
}

/**
 * Obtiene el desglose histórico congelado de recargas/envases desde pedido.items si existe.
 */
export function obtenerDesglosePedido(pedido, tarifasApi) {
    const items = Array.isArray(pedido?.items) ? pedido.items : [];
    const itemRecarga = items.find((d) => String(d.codigoProducto || '').includes('PUR')) || items[0];
    const itemEnvase = items.find((d) => String(d.codigoProducto || '').includes('VACIO'));

    if (itemRecarga) {
        const precioRecarga = Number(itemRecarga.precioUnitario || 0);
        const subtotalRecargas = Number(itemRecarga.subtotal ?? (itemRecarga.cantidad * precioRecarga));
        const precioEnvase = itemEnvase ? Number(itemEnvase.precioUnitario || 0) : TARIFAS_STARLIFE.precioEnvaseNuevo;
        const subtotalEnvases = itemEnvase ? Number(itemEnvase.subtotal ?? (itemEnvase.cantidad * precioEnvase)) : 0;
        return {
            precioRecarga,
            subtotalRecargas,
            precioEnvase,
            subtotalEnvases,
        };
    }

    const cot = calcularCotizacionCliente(
        {
            cantidad: pedido?.cantidad || 0,
            envasesNuevos: pedido?.envasesComprados || 0,
        },
        tarifasApi
    );
    return {
        precioRecarga: cot.precioRecargaUnitario,
        subtotalRecargas: cot.subtotalRecargas,
        precioEnvase: cot.precioEnvaseUnitario,
        subtotalEnvases: cot.subtotalEnvases,
    };
}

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
 * Clasifica de forma no ambigua el estado de pago del pedido usando valores reales de PostgreSQL
 * ('Yape', 'Plin', 'Transferencia...', 'Efectivo' y 'Pendiente', 'Validado', 'Observado', 'Rechazado').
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

    const estPago = String(pedido.estadoPago || 'Pendiente').trim();
    const estEntrega = String(pedido.estado_pedido_db || pedido.estado || '').trim();
    const metodoRaw = String(pedido.metodo_pago || pedido.metodoPago || '').trim();
    const metodoLower = metodoRaw.toLowerCase();
    const esEfectivo = metodoLower.includes('efectivo');
    const esDigital = metodoLower.includes('yape')
        || metodoLower.includes('plin')
        || metodoLower.includes('transfer')
        || metodoLower.includes('bcp')
        || metodoLower.includes('interbank')
        || metodoLower.includes('bbva');
    const tieneComprobante = Boolean(pedido.voucherUrl || pedido.codigoOperacion);

    // 1. Pedido cancelado / anulado o pago rechazado
    if (estEntrega === 'Cancelado' || estEntrega.includes('Sin Pago Yape') || estEntrega.includes('Cancelado')) {
        return {
            tipo: 'cancelado',
            etiqueta: 'Cancelado',
            detalle: 'Pedido anulado',
            dot: 'bg-slate-400',
            texto: 'text-slate-600 font-medium',
            claseMonto: 'text-slate-500 font-bold line-through',
            descripcion: 'Este pedido fue cancelado antes de completarse.'
        };
    }

    if (estPago === 'Rechazado') {
        return {
            tipo: 'rechazado',
            etiqueta: 'Comprobante rechazado',
            detalle: 'Requiere nuevo envío',
            dot: 'bg-rose-500',
            texto: 'text-rose-700 font-medium',
            claseMonto: 'text-rose-700 font-bold',
            descripcion: pedido.motivoRechazo || 'Caja observó el comprobante anterior. Sube una nueva captura o código válido.'
        };
    }

    // 2. Canal digital (Yape / Plin / Transferencia)
    if (esDigital) {
        const esValidado = estPago === 'Validado' || estPago === 'Pagado' || estPago === 'Cancelado (Pagado)';
        if (esValidado) {
            return {
                tipo: 'pagado',
                etiqueta: 'Validado',
                detalle: pedido.codigoOperacion ? `Op: #${pedido.codigoOperacion}` : 'Verificado',
                dot: 'bg-emerald-500',
                texto: 'text-emerald-700 font-medium',
                claseMonto: 'text-emerald-700 font-bold',
                descripcion: pedido.codigoOperacion
                    ? `Pago validado por Caja (Operación #${pedido.codigoOperacion}). Despacho autorizado.`
                    : 'Pago validado por Caja. Despacho autorizado.'
            };
        }

        if (tieneComprobante || estPago === 'Observado') {
            return {
                tipo: 'en_revision',
                etiqueta: 'En revisión',
                detalle: pedido.codigoOperacion ? `Op: #${pedido.codigoOperacion}` : 'Captura adjunta',
                dot: 'bg-amber-500',
                texto: 'text-amber-800 font-medium',
                claseMonto: 'text-slate-900 font-bold',
                descripcion: 'Recibimos tu comprobante. Caja verificará el abono para programar el reparto.'
            };
        }

        return {
            tipo: 'pendiente_voucher',
            etiqueta: 'Pendiente de comprobante',
            detalle: 'Subir captura o código',
            dot: 'bg-amber-500',
            texto: 'text-amber-800 font-medium',
            claseMonto: 'text-slate-900 font-bold',
            descripcion: 'Falta subir tu captura o código de operación para que Caja valide el pago y programe la entrega.'
        };
    }

    // 3. Efectivo contra entrega
    if (esEfectivo) {
        if (estEntrega === 'Entregado' || estPago === 'Validado') {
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
            etiqueta: 'Contra entrega',
            detalle: 'Efectivo al recibir',
            dot: 'bg-slate-400',
            texto: 'text-slate-700 font-medium',
            claseMonto: 'text-slate-900 font-bold',
            descripcion: 'Pagarás en efectivo al repartidor al momento de recibir tus bidones.'
        };
    }

    return {
        tipo: 'desconocido',
        etiqueta: 'Por verificar',
        detalle: metodoRaw,
        dot: 'bg-slate-400',
        texto: 'text-slate-700 font-medium',
        claseMonto: 'text-slate-900 font-bold',
        descripcion: 'Pago registrado en proceso de verificación.'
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
