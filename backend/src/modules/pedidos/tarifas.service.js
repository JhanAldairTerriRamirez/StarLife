/**
 * Motor modular de tarifas, escalas por volumen y bonificaciones de StarLife.
 * Centraliza los precios vigentes (recargas 20L y envases físicos) y el cálculo
 * determinístico de cotizaciones para reutilizarse en backend y futura gestión
 * administrativa por temporada sin alterar pedidos históricos.
 */

export const TARIFAS_STARLIFE_DEFAULT = Object.freeze({
    moneda: 'PEN',
    pedidoMinimo: 5,
    precioEnvaseNuevo: 14.50,
    recarga20L: 4.00,
    envaseNuevo20L: 14.50,
    tramosRecarga: Object.freeze([
        Object.freeze({
            id: 'ESTANDAR',
            etiqueta: 'Estándar',
            minCantidad: 5,
            maxCantidad: 9,
            precioUnitario: 4.00,
            bonificacionRecargas: 0,
        }),
        Object.freeze({
            id: 'PROMO_10',
            etiqueta: 'Promo 10+',
            minCantidad: 10,
            maxCantidad: 19,
            precioUnitario: 4.00,
            bonificacionRecargas: 1,
        }),
        Object.freeze({
            id: 'PROMO_20',
            etiqueta: 'Promo 20+',
            minCantidad: 20,
            maxCantidad: 39,
            precioUnitario: 3.50,
            bonificacionRecargas: 2,
        }),
        Object.freeze({
            id: 'MAYORISTA',
            etiqueta: 'Mayorista 40+',
            minCantidad: 40,
            maxCantidad: null,
            precioUnitario: 2.50,
            bonificacionRecargas: 0,
        }),
    ]),
});

function toCents(montoSoles) {
    return Math.round(Number(montoSoles) * 100);
}

function fromCents(centimos) {
    return Number((centimos / 100).toFixed(2));
}

/**
 * Devuelve las tarifas activas (permitiendo sobrescritura futura desde BD/Admin).
 * @param {Partial<typeof TARIFAS_STARLIFE_DEFAULT>} [overrideConfig]
 */
export function obtenerTarifasVigentes(overrideConfig) {
    if (!overrideConfig || typeof overrideConfig !== 'object') {
        return {
            ...TARIFAS_STARLIFE_DEFAULT,
            tramosRecarga: TARIFAS_STARLIFE_DEFAULT.tramosRecarga.map((t) => ({ ...t })),
        };
    }

    const tramos = Array.isArray(overrideConfig.tramosRecarga) && overrideConfig.tramosRecarga.length > 0
        ? overrideConfig.tramosRecarga.map((t) => ({ ...t }))
        : TARIFAS_STARLIFE_DEFAULT.tramosRecarga.map((t) => ({ ...t }));

    const precioEnvase = Number.isFinite(Number(overrideConfig.precioEnvaseNuevo))
        ? Number(overrideConfig.precioEnvaseNuevo)
        : TARIFAS_STARLIFE_DEFAULT.precioEnvaseNuevo;

    const precioBase = tramos[0]?.precioUnitario ?? TARIFAS_STARLIFE_DEFAULT.recarga20L;

    return {
        moneda: overrideConfig.moneda || TARIFAS_STARLIFE_DEFAULT.moneda,
        pedidoMinimo: Number.isInteger(overrideConfig.pedidoMinimo) && overrideConfig.pedidoMinimo > 0
            ? overrideConfig.pedidoMinimo
            : TARIFAS_STARLIFE_DEFAULT.pedidoMinimo,
        precioEnvaseNuevo: precioEnvase,
        recarga20L: precioBase,
        envaseNuevo20L: precioEnvase,
        tramosRecarga: tramos,
    };
}

/**
 * Resuelve el tramo comercial aplicable según la cantidad de recargas pagadas.
 * @param {number} cantidad
 * @param {ReturnType<typeof obtenerTarifasVigentes>} [config]
 */
export function resolverTramoRecarga(cantidad, config = obtenerTarifasVigentes()) {
    const cant = Number(cantidad);
    if (!Number.isInteger(cant) || cant < config.pedidoMinimo) {
        const error = new Error(`La cantidad mínima de pedido es ${config.pedidoMinimo} bidones.`);
        error.statusCode = 400;
        throw error;
    }

    const tramo = config.tramosRecarga.find(
        (t) => cant >= t.minCantidad && (t.maxCantidad === null || cant <= t.maxCantidad)
    );

    if (!tramo) {
        const error = new Error('No existe una tarifa configurada para la cantidad solicitada.');
        error.statusCode = 400;
        throw error;
    }

    return { ...tramo };
}

/**
 * Calcula la cotización completa del pedido en centavos exactos, incluyendo:
 * - tarifa escalonada por cantidad
 * - envases físicos nuevos (S/ 14.50 c/u por defecto)
 * - bonificación de recarga generada + saldo acumulado previo
 * - cuántas recargas extra se entregan ahora (según envases físicos cubiertos)
 *   y cuántas quedan guardadas a favor para la siguiente compra.
 *
 * @param {Object} params
 * @param {number} params.cantidad Cantidad de recargas pagadas (mín. 5)
 * @param {number} [params.envasesNuevos=0] Envases físicos nuevos comprados
 * @param {number} [params.envasesVacios] Bidones vacíos físicos entregados para canje
 * @param {number} [params.saldoBonificacionDisponible=0] Recargas gratis acumuladas de compras previas
 * @param {Partial<typeof TARIFAS_STARLIFE_DEFAULT>} [overrideConfig]
 */
export function calcularCotizacionPedido(
    {
        cantidad,
        envasesNuevos = 0,
        envasesVacios,
        saldoBonificacionDisponible = 0,
    },
    overrideConfig
) {
    const config = obtenerTarifasVigentes(overrideConfig);
    const tramo = resolverTramoRecarga(cantidad, config);

    const cantPagada = Number(cantidad);
    const nuevos = Number(envasesNuevos);
    const saldoPrevio = Number(saldoBonificacionDisponible);

    if (!Number.isInteger(nuevos) || nuevos < 0) {
        const error = new Error('La cantidad de envases nuevos debe ser un entero no negativo.');
        error.statusCode = 400;
        throw error;
    }

    if (!Number.isInteger(saldoPrevio) || saldoPrevio < 0) {
        const error = new Error('El saldo de bonificación disponible es inválido.');
        error.statusCode = 400;
        throw error;
    }

    const vaciosEfectivos = envasesVacios === undefined ? cantPagada : Number(envasesVacios);
    if (!Number.isInteger(vaciosEfectivos) || vaciosEfectivos < 0) {
        const error = new Error('La cantidad de envases vacíos debe ser un entero no negativo.');
        error.statusCode = 400;
        throw error;
    }

    const bonificacionGenerada = tramo.bonificacionRecargas;
    const bonificacionTotalDisponible = bonificacionGenerada + saldoPrevio;

    // La recarga extra regala agua, no el bidón físico: solo se entrega si hay
    // envase físico disponible (vacío en canje o envase nuevo comprado) por encima
    // de las recargas pagadas. Si no alcanza, se guarda para la siguiente compra.
    const capacidadEnvases = vaciosEfectivos + nuevos;
    const capacidadParaExtras = Math.max(0, capacidadEnvases - cantPagada);
    const bonificacionesEntregadasAhora = Math.min(bonificacionTotalDisponible, capacidadParaExtras);
    const nuevoSaldoBonificacion = bonificacionTotalDisponible - bonificacionesEntregadasAhora;
    const bidonesEntregadosLlenos = cantPagada + bonificacionesEntregadasAhora;
    const envasesFaltantesParaBonificacion = Math.max(
        0,
        cantPagada + bonificacionTotalDisponible - capacidadEnvases
    );

    const precioRecargaCents = toCents(tramo.precioUnitario);
    const precioEnvaseCents = toCents(config.precioEnvaseNuevo);
    const subtotalRecargasCents = cantPagada * precioRecargaCents;
    const subtotalEnvasesCents = nuevos * precioEnvaseCents;
    const montoTotalCents = subtotalRecargasCents + subtotalEnvasesCents;

    return {
        tramoId: tramo.id,
        tramoEtiqueta: tramo.etiqueta,
        cantidadPagada: cantPagada,
        envasesNuevos: nuevos,
        envasesVacios: vaciosEfectivos,
        precioRecargaUnitario: fromCents(precioRecargaCents),
        precioEnvaseUnitario: fromCents(precioEnvaseCents),
        subtotalRecargas: fromCents(subtotalRecargasCents),
        subtotalEnvases: fromCents(subtotalEnvasesCents),
        montoTotal: fromCents(montoTotalCents),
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
 * Calcula el nuevo saldo de bonificación de un cliente al cancelar un pedido pendiente,
 * devolviendo las recargas extra previas consumidas y revirtiendo las generadas por
 * el pedido cancelado.
 */
export function calcularSaldoBonificacionTrasCancelacion(
    {
        saldoActual = 0,
        cantidadPagada,
        bonificacionEntregada = 0,
    },
    overrideConfig
) {
    const config = obtenerTarifasVigentes(overrideConfig);
    const tramo = resolverTramoRecarga(cantidadPagada, config);
    const saldo = Math.max(0, Math.trunc(Number(saldoActual) || 0));
    const entregadas = Math.max(0, Math.trunc(Number(bonificacionEntregada) || 0));
    return Math.max(0, saldo + entregadas - tramo.bonificacionRecargas);
}
