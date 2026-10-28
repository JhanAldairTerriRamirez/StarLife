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
