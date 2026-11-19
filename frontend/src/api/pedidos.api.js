/**
 * Cliente HTTP para comunicación con el módulo de Pedidos del Backend StarLife
 */

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

/**
 * Obtiene el pedido activo en curso del cliente autenticado
 * @param {string} token Token JWT
 */
export async function getPedidoActivoApi(token) {
    const response = await fetch(`${API_BASE}/pedidos/activo`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Error al obtener el pedido activo');
    }

    return data;
}

/**
 * Obtiene el historial de pedidos entregados del cliente
 * @param {string} token Token JWT
 * @param {Object} [params]
 * @param {number} [params.limit=10]
 * @param {number} [params.offset=0]
 */
export async function getHistorialPedidosApi(token, { limit = 10, offset = 0 } = {}) {
    const query = new URLSearchParams({ limit, offset }).toString();
    const response = await fetch(`${API_BASE}/pedidos/historial?${query}`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Error al obtener el historial de pedidos');
    }

    return data;
}

/**
 * Obtiene la totalidad de pedidos del cliente (en curso y entregados)
 * @param {string} token Token JWT
 */
export async function getTodosMisPedidosApi(token) {
    const response = await fetch(`${API_BASE}/pedidos/mis-pedidos`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Error al obtener pedidos del cliente');
    }

    return data;
}

/**
 * Obtiene el detalle de un pedido por ID o código #SL-XXXX con protección anti-IDOR
 * @param {string} token Token JWT
 * @param {string|number} identificador ID numérico o código #SL-XXXX
 */
export async function getPedidoByIdApi(token, identificador) {
    const encodedId = encodeURIComponent(identificador);
    const response = await fetch(`${API_BASE}/pedidos/${encodedId}`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Error al obtener el pedido solicitado');
    }

    return data;
}

/**
 * Emite un nuevo pedido en StarLife
 * @param {string} token Token JWT
 * @param {Object} pedidoData
 * @param {number} pedidoData.cantidad Cantidad de recargas (mínimo 5)
 * @param {number} [pedidoData.envasesNuevos=0]
 * @param {string} [pedidoData.metodoPago='Yape'] 'Yape' | 'Plin' | 'Transferencia BCP' | 'Efectivo'
 * @param {string} [pedidoData.turnoEntrega]
 * @param {number} [pedidoData.idDireccion]
 * @param {string} [pedidoData.observaciones]
 */
export async function crearPedidoApi(token, pedidoData) {
    const response = await fetch(`${API_BASE}/pedidos`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(pedidoData)
    });

    const data = await response.json();

    if (!response.ok) {
        if (data.errors && Array.isArray(data.errors)) {
            const detalles = data.errors.map(e => e.mensaje).join(', ');
            throw new Error(detalles || data.message || 'Datos del pedido inválidos');
        }
        throw new Error(data.message || 'Error al registrar el pedido');
    }

    return data;
}

/**
 * Registra comprobante o código de operación para validar el pago digital
 * @param {string} token Token JWT
 * @param {number} idPedido
 * @param {Object} comprobanteData
 * @param {string} [comprobanteData.codigoOperacion]
 * @param {string} [comprobanteData.voucherUrl]
 */
export async function registrarComprobanteApi(token, idPedido, comprobanteData) {
    const response = await fetch(`${API_BASE}/pedidos/${idPedido}/comprobante`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(comprobanteData)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Error al registrar el comprobante');
    }

    return data;
}

/**
 * Obtiene el contexto comercial completo del cliente autenticado desde la base de datos
 * @param {string} token Token JWT
 */
export async function getContextoClienteApi(token) {
    const response = await fetch(`${API_BASE}/pedidos/contexto-cliente`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Error al obtener el contexto del cliente');
    }

    return data;
}

/**
 * Guarda o actualiza la dirección de entrega del cliente en PostgreSQL
 * @param {string} token Token JWT
 * @param {Object} direccionData
 * @param {string} direccionData.direccionTexto
 * @param {string} [direccionData.referencia]
 * @param {string} [direccionData.distrito]
 * @param {number} [direccionData.idDireccion]
 */
export async function guardarDireccionApi(token, direccionData) {
    const response = await fetch(`${API_BASE}/pedidos/direccion`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(direccionData)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Error al guardar la dirección de entrega');
    }

    return data;
}

// =============================================================================
// MÓDULO DE CAJA PLANTA — Validación Digital (Yape / Plin / Transferencias)
// =============================================================================

/**
 * Obtiene los pedidos con pagos digitales pendientes de validación (solo Cajero / Admin / Supervisor Planta)
 * GET /api/pedidos/pendientes-validacion
 * @param {string} token Token JWT
 * @returns {{ success: boolean, data: { total: number, pedidos: Array } }}
 */
export async function getPedidosPendientesValidacionApi(token) {
    const response = await fetch(`${API_BASE}/pedidos/pendientes-validacion`, {
        method: 'GET',
        cache: 'no-store',
        signal: AbortSignal.timeout(20000),
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        }
    });

    const data = await response.json();

    if (!response.ok) {
        const err = new Error(data.message || 'Error al obtener pedidos pendientes de validación');
        err.status = response.status;
        throw err;
    }

    return data;
}

/**
 * Obtiene los pagos digitales ya validados del turno / fecha
 * GET /api/pedidos/validados
 * @param {string} token Token JWT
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
    const url = query ? `${API_BASE}/pedidos/validados?${query}` : `${API_BASE}/pedidos/validados`;

    const response = await fetch(url, {
        method: 'GET',
        cache: 'no-store',
        signal: AbortSignal.timeout(20000),
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        }
    });

    const data = await response.json();

    if (!response.ok) {
        const err = new Error(data.message || 'Error al obtener los pagos validados');
        err.status = response.status;
        throw err;
    }

    return data;
}

/**
 * Valida un comprobante de pago digital y libera el pedido (lo pasa a Aprobado)
 * PATCH /api/pedidos/:id/validar-pago
 * @param {string} token Token JWT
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

    const response = await fetch(`${API_BASE}/pedidos/${idPedido}/validar-pago`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(body)
    });

    const data = await response.json();

    if (!response.ok) {
        const err = new Error(data.message || 'Error al validar el pago');
        err.status = response.status;
        throw err;
    }

    return data;
}

/**
 * Rechaza el comprobante de pago de un pedido (el pedido permanece Pendiente para reenvío)
 * PATCH /api/pedidos/:id/rechazar-pago
 * @param {string} token Token JWT
 * @param {number} idPedido
 * @param {Object} body
 * @param {string} body.motivo Motivo obligatorio (3-200 caracteres)
 * @returns {{ success: boolean, message: string, data: { pago, pedido, motivoRechazo } }}
 */
export async function rechazarPagoPlantaApi(token, idPedido, { motivo }) {
    const response = await fetch(`${API_BASE}/pedidos/${idPedido}/rechazar-pago`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ motivo })
    });

    const data = await response.json();

    if (!response.ok) {
        const err = new Error(data.message || 'Error al rechazar el comprobante');
        err.status = response.status;
        throw err;
    }

    return data;
}
