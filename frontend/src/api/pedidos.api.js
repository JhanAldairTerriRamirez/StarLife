/**
 * Cliente HTTP para comunicación con el módulo de Pedidos del Backend StarLife
 */

import { apiRequest, getAccessToken } from './apiClient';

function createTimeoutSignal(ms) {
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
        return AbortSignal.timeout(ms);
    }
    return undefined;
}

/**
 * Obtiene en una sola petición consolidada el panel completo del cliente:
 * pedido activo, otros pedidos en curso, historial reciente, saldo de bonificaciones y tarifas.
 * @param {string} [token] Token JWT
 * @param {Object} [params]
 * @param {number} [params.limit=10]
 */
export async function getResumenPanelApi(token, { limit = 10 } = {}) {
    const query = new URLSearchParams({ limit }).toString();
    return apiRequest(`/pedidos/resumen-panel?${query}`, {
        method: 'GET',
        token: token ?? getAccessToken(),
        errorMessage: 'Error al cargar el resumen del panel',
    });
}

/**
 * Obtiene el pedido activo en curso del cliente autenticado
 * @param {string} [token] Token JWT
 */
export async function getPedidoActivoApi(token) {
    return apiRequest('/pedidos/activo', {
        method: 'GET',
        token: token ?? getAccessToken(),
        errorMessage: 'Error al obtener el pedido activo',
    });
}

/**
 * Obtiene el historial de pedidos entregados del cliente
 * @param {string} [token] Token JWT
 * @param {Object} [params]
 * @param {number} [params.limit=10]
 * @param {number} [params.offset=0]
 */
export async function getHistorialPedidosApi(token, { limit = 10, offset = 0 } = {}) {
    const query = new URLSearchParams({ limit, offset }).toString();
    return apiRequest(`/pedidos/historial?${query}`, {
        method: 'GET',
        token: token ?? getAccessToken(),
        errorMessage: 'Error al obtener el historial de pedidos',
    });
}

/**
 * Obtiene la totalidad de pedidos del cliente (en curso y entregados)
 * @param {string} [token] Token JWT
 */
export async function getTodosMisPedidosApi(token) {
    return apiRequest('/pedidos/mis-pedidos', {
        method: 'GET',
        token: token ?? getAccessToken(),
        errorMessage: 'Error al obtener pedidos del cliente',
    });
}

/**
 * Obtiene el detalle de un pedido por ID o código #SL-XXXX con protección anti-IDOR
 * @param {string} [token] Token JWT
 * @param {string|number} identificador ID numérico o código #SL-XXXX
 */
export async function getPedidoByIdApi(token, identificador) {
    const encodedId = encodeURIComponent(identificador);
    return apiRequest(`/pedidos/${encodedId}`, {
        method: 'GET',
        token: token ?? getAccessToken(),
        errorMessage: 'Error al obtener el pedido solicitado',
    });
}

/**
 * Emite un nuevo pedido en StarLife
 * @param {string} [token] Token JWT
 * @param {Object} pedidoData
 * @param {number} pedidoData.cantidad Cantidad de recargas (mínimo 5)
 * @param {number} [pedidoData.envasesNuevos=0]
 * @param {string} [pedidoData.metodoPago='Yape'] 'Yape' | 'Plin' | 'Transferencia BCP' | 'Efectivo'
 * @param {string} [pedidoData.turnoEntrega]
 * @param {number} [pedidoData.idDireccion]
 * @param {string} [pedidoData.observaciones]
 */
export async function crearPedidoApi(token, pedidoData) {
    try {
        return await apiRequest('/pedidos', {
            method: 'POST',
            token: token ?? getAccessToken(),
            body: JSON.stringify(pedidoData),
            errorMessage: 'Error al registrar el pedido',
        });
    } catch (error) {
        const errors = error?.data?.errors;
        if (Array.isArray(errors) && errors.length > 0) {
            const detalles = errors.map(e => e.mensaje).join(', ');
            const formattedError = new Error(detalles || error.message || 'Datos del pedido inválidos');
            formattedError.status = error.status;
            formattedError.data = error.data;
            throw formattedError;
        }
        throw error;
    }
}

/**
 * Registra comprobante o código de operación para validar el pago digital
 * @param {string} [token] Token JWT
 * @param {number} idPedido
 * @param {Object} comprobanteData
 * @param {string} [comprobanteData.codigoOperacion]
 * @param {string} [comprobanteData.voucherUrl]
 */
export async function registrarComprobanteApi(token, idPedido, comprobanteData) {
    return apiRequest(`/pedidos/${idPedido}/comprobante`, {
        method: 'PATCH',
        token: token ?? getAccessToken(),
        body: JSON.stringify(comprobanteData),
        errorMessage: 'Error al registrar el comprobante',
    });
}

/**
 * Sube una captura comprimida (WebP/JPEG/PNG <= 750 KB) al backend para guardarla en Storage privado
 * @param {string} [token] Token JWT
 * @param {number} idPedido
 * @param {Blob} blob
 * @param {string} [codigoOperacion]
 */
export async function subirArchivoComprobanteApi(token, idPedido, blob, codigoOperacion) {
    const headers = {
        'Content-Type': blob.type || 'image/webp',
    };
    if (codigoOperacion && codigoOperacion.trim()) {
        headers['x-codigo-operacion'] = codigoOperacion.trim();
    }

    return apiRequest(`/pedidos/${idPedido}/comprobante/archivo`, {
        method: 'POST',
        token: token ?? getAccessToken(),
        headers,
        body: blob,
        errorMessage: 'Error al subir la captura del comprobante',
    });
}

/**
 * Cancela un pedido propio que sigue en estado Pendiente y sin pago validado
 * @param {string} [token] Token JWT
 * @param {number} idPedido
 * @param {string} [motivo]
 */
export async function cancelarPedidoApi(token, idPedido, motivo) {
    return apiRequest(`/pedidos/${idPedido}/cancelar`, {
        method: 'PATCH',
        token: token ?? getAccessToken(),
        body: JSON.stringify(motivo ? { motivo } : {}),
        errorMessage: 'Error al cancelar el pedido',
    });
}

/**
 * Obtiene el contexto comercial completo del cliente autenticado desde la base de datos
 * @param {string} [token] Token JWT
 */
export async function getContextoClienteApi(token) {
    return apiRequest('/pedidos/contexto-cliente', {
        method: 'GET',
        token: token ?? getAccessToken(),
        errorMessage: 'Error al obtener el contexto del cliente',
    });
}

/**
 * Guarda o actualiza la dirección de entrega del cliente en PostgreSQL
 * @param {string} [token] Token JWT
 * @param {Object} direccionData
 * @param {string} direccionData.direccionTexto
 * @param {string} [direccionData.referencia]
 * @param {string} [direccionData.distrito]
 * @param {number} [direccionData.idDireccion]
 */
export async function guardarDireccionApi(token, direccionData) {
    return apiRequest('/pedidos/direccion', {
        method: 'PUT',
        token: token ?? getAccessToken(),
        body: JSON.stringify(direccionData),
        errorMessage: 'Error al guardar la dirección de entrega',
    });
}

// =============================================================================
// MÓDULO DE CAJA PLANTA — Validación Digital (Yape / Plin / Transferencias)
// =============================================================================

/**
 * Obtiene los pedidos con pagos digitales pendientes de validación (solo Cajero / Admin / Supervisor Planta)
 * GET /api/pedidos/pendientes-validacion
 * @param {string} [token] Token JWT
 * @returns {{ success: boolean, data: { total: number, pedidos: Array } }}
 */
export async function getPedidosPendientesValidacionApi(token) {
    return apiRequest('/pedidos/pendientes-validacion', {
        method: 'GET',
        token: token ?? getAccessToken(),
        cache: 'no-store',
        signal: createTimeoutSignal(20000),
        errorMessage: 'Error al obtener pedidos pendientes de validación',
    });
}

/**
 * Obtiene los pagos digitales ya validados del turno / fecha
 * GET /api/pedidos/validados
 * @param {string} [token] Token JWT
 * @param {Object} [params]
 * @param {string} [params.fecha] Fecha en formato YYYY-MM-DD
 * @param {string} [params.turno] 'Mañana' | 'Tarde' | 'Noche'
 * @param {number} [params.idCajaTurno]
 * @param {number} [params.limit]
 * @param {number} [params.offset]
 * @returns {{ success: boolean, data: { total: number, pedidos: Array } }}
 */
export async function getPedidosValidadosApi(token, { fecha, turno, idCajaTurno, limit, offset } = {}) {
    const params = new URLSearchParams();
    if (fecha) params.set('fecha', fecha);
    if (turno) params.set('turno', turno);
    if (idCajaTurno) params.set('idCajaTurno', String(idCajaTurno));
    if (limit) params.set('limit', String(limit));
    if (offset) params.set('offset', String(offset));

    const query = params.toString();
    const endpoint = query ? `/pedidos/validados?${query}` : '/pedidos/validados';

    return apiRequest(endpoint, {
        method: 'GET',
        token: token ?? getAccessToken(),
        cache: 'no-store',
        signal: createTimeoutSignal(20000),
        errorMessage: 'Error al obtener los pagos validados',
    });
}

/**
 * Valida un comprobante de pago digital y libera el pedido (lo pasa a Aprobado)
 * PATCH /api/pedidos/:id/validar-pago
 * @param {string} [token] Token JWT
 * @param {number} idPedido
 * @param {Object} [body]
 * @param {string} [body.codigoOperacion] Número de operación bancaria / Yape (opcional)
 * @param {number} [body.idCajaTurno] ID del turno de caja activo (opcional)
 * @param {string} [body.observaciones] Observaciones del cajero (opcional)
 * @returns {{ success: boolean, message: string, data: { pago, pedido, turnoAsignado } }}
 */
export async function validarPagoPlantaApi(token, idPedido, { codigoOperacion, idCajaTurno, observaciones } = {}) {
    const body = {};
    if (codigoOperacion !== undefined && codigoOperacion !== '') body.codigoOperacion = codigoOperacion;
    if (idCajaTurno !== undefined) body.idCajaTurno = idCajaTurno;
    if (observaciones !== undefined && observaciones !== '') body.observaciones = observaciones;

    return apiRequest(`/pedidos/${idPedido}/validar-pago`, {
        method: 'PATCH',
        token: token ?? getAccessToken(),
        body: JSON.stringify(body),
        errorMessage: 'Error al validar el pago',
    });
}

/**
 * Rechaza el comprobante de pago de un pedido (el pedido permanece Pendiente para reenvío)
 * PATCH /api/pedidos/:id/rechazar-pago
 * @param {string} [token] Token JWT
 * @param {number} idPedido
 * @param {Object} body
 * @param {string} body.motivo Motivo obligatorio (3-200 caracteres)
 * @returns {{ success: boolean, message: string, data: { pago, pedido, motivoRechazo } }}
 */
export async function rechazarPagoPlantaApi(token, idPedido, { motivo }) {
    return apiRequest(`/pedidos/${idPedido}/rechazar-pago`, {
        method: 'PATCH',
        token: token ?? getAccessToken(),
        body: JSON.stringify({ motivo }),
        errorMessage: 'Error al rechazar el comprobante',
    });
}
