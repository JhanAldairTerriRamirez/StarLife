// Utilidad para gestionar pedidos simulados en localStorage con ciclo de pago y validación de planta

const PEDIDOS_INICIALES = [
    {
        id: 'ord-1052',
        codigo: '#SL-1052',
        fecha: 'Hoy, 10:15 AM',
        cantidad: 5,
        envasesComprados: 0,
        total: 40.00,
        metodoPago: 'Yape / Transferencia',
        estadoPago: 'Pendiente de Validación',
        codigoOperacion: '',
        estado: 'Pendiente de Validación de Pago',
        turno: 'Hoy · Sin preferencia · Local abierto de 08:00 AM a 07:00 PM',
        direccion: 'Av. Bolognesi 456, Chimbote',
        referencia: 'Frente al parque Bolognesi',
        negocio: 'Bodega San Martín',
        encargado: 'Carlos Ramírez',
        telefono: '942 909 367'
    },
    {
        id: 'ord-1048',
        codigo: '#SL-1048',
        fecha: 'Hoy, 08:30 AM',
        cantidad: 15,
        envasesComprados: 0,
        total: 120.00,
        metodoPago: 'Efectivo contra entrega',
        estadoPago: 'Cancelado Contra Entrega',
        codigoOperacion: '',
        estado: 'En Ruta de Reparto',
        turno: 'Hoy · Preferencia Tarde · Local abierto de 08:00 AM a 07:00 PM',
        direccion: 'Av. Bolognesi 456, Chimbote',
        referencia: 'Frente al parque Bolognesi',
        negocio: 'Bodega San Martín',
        encargado: 'Carlos Ramírez',
        telefono: '942 909 367'
    },
    {
        id: 'ord-1032',
        codigo: '#SL-1032',
        fecha: '19 Sep 2026',
        cantidad: 8,
        envasesComprados: 2,
        total: 114.00,
        metodoPago: 'Yape / Transferencia',
        estadoPago: 'Cancelado',
        codigoOperacion: '948201',
        fechaValidacionPago: '19 Sep 2026, 09:12 AM',
        estado: 'Entregado',
        turno: 'Mañana: 8:00 AM – 1:00 PM',
        direccion: 'Av. Bolognesi 456, Chimbote',
        referencia: '',
        negocio: 'Bodega San Martín',
        encargado: 'Carlos Ramírez',
        telefono: '942 909 367'
    },
    {
        id: 'ord-1015',
        codigo: '#SL-1015',
        fecha: '12 Sep 2026',
        cantidad: 20,
        envasesComprados: 0,
        total: 160.00,
        metodoPago: 'Efectivo contra entrega',
        estadoPago: 'Cancelado',
        codigoOperacion: '',
        estado: 'Entregado',
        turno: 'Mañana: 8:00 AM – 1:00 PM',
        direccion: 'Av. Bolognesi 456, Chimbote',
        referencia: '',
        negocio: 'Bodega San Martín',
        encargado: 'Carlos Ramírez',
        telefono: '942 909 367'
    },
    {
        id: 'ord-0992',
        codigo: '#SL-0992',
        fecha: '01 Sep 2026',
        cantidad: 10,
        envasesComprados: 0,
        total: 80.00,
        metodoPago: 'Yape / Transferencia',
        estadoPago: 'Cancelado',
        codigoOperacion: '739102',
        fechaValidacionPago: '01 Sep 2026, 02:40 PM',
        estado: 'Entregado',
        turno: 'Tarde: 2:00 PM – 6:00 PM',
        direccion: 'Av. Bolognesi 456, Chimbote',
        referencia: '',
        negocio: 'Bodega San Martín',
        encargado: 'Carlos Ramírez',
        telefono: '942 909 367'
    }
];

export function obtenerPedidos() {
    const data = localStorage.getItem('starlife_pedidos');
    if (!data) {
        localStorage.setItem('starlife_pedidos', JSON.stringify(PEDIDOS_INICIALES));
        return PEDIDOS_INICIALES;
    }
    try {
        const pedidos = JSON.parse(data);
        return pedidos;
    } catch (e) {
        console.error(e);
        return PEDIDOS_INICIALES;
    }
}

export function guardarNuevoPedido(nuevoPedido) {
    const pedidosActuales = obtenerPedidos();
    const actualizados = [nuevoPedido, ...pedidosActuales];
    localStorage.setItem('starlife_pedidos', JSON.stringify(actualizados));
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('starlife_pedidos_updated'));
    }
    return actualizados;
}

export function validarPagoPedido(idOPedido, codigoOperacion) {
    const pedidosActuales = obtenerPedidos();
    const horaActual = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
    
    const actualizados = pedidosActuales.map((p) => {
        if (p.id === idOPedido || p.codigo === idOPedido) {
            return {
                ...p,
                estadoPago: 'Cancelado',
                codigoOperacion: codigoOperacion ? codigoOperacion.trim() : `OP-${Math.floor(100000 + Math.random() * 900000)}`,
                fechaValidacionPago: `Hoy, ${horaActual}`,
                estado: 'En Ruta de Reparto' // Al ser cancelado, el camión sale a repartir
            };
        }
        return p;
    });

    localStorage.setItem('starlife_pedidos', JSON.stringify(actualizados));
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('starlife_pedidos_updated'));
    }
    return actualizados;
}

export function rechazarPedidoYape(idOPedido, motivo = 'Comprobante no recibido o inválido') {
    const pedidosActuales = obtenerPedidos();
    const horaActual = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
    
    const actualizados = pedidosActuales.map((p) => {
        if (p.id === idOPedido || p.codigo === idOPedido) {
            return {
                ...p,
                estadoPago: 'Rechazado',
                estado: 'Cancelado (Sin Pago Yape)',
                motivoRechazo: motivo,
                fechaRechazo: `Hoy, ${horaActual}`
            };
        }
        return p;
    });

    localStorage.setItem('starlife_pedidos', JSON.stringify(actualizados));
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('starlife_pedidos_updated'));
    }
    return actualizados;
}

/**
 * Determina de forma centralizada si un pedido ha sido pagado/cancelado.
 * Admite retrocompatibilidad con las distintas variantes de estado pago.
 */
export function esPedidoPagado(pedido) {
    if (!pedido || !pedido.estadoPago) return false;
    const est = pedido.estadoPago;
    return est === 'Cancelado' || est === 'Cancelado (Pagado)' || est === 'Pagado' || est === 'Cancelado Contra Entrega';
}

/**
 * Determina si un pedido abonado con Yape o Transferencia ya fue validado en caja/banco.
 */
export function esYapePagado(pedido) {
    if (!pedido || pedido.metodoPago !== 'Yape / Transferencia') return false;
    const est = pedido.estadoPago;
    return est === 'Cancelado' || est === 'Cancelado (Pagado)' || est === 'Pagado';
}

/**
 * Determina si el pedido ya fue resuelto (sea porque fue pagado o rechazado por falta de comprobante).
 */
export function esPedidoResuelto(pedido) {
    if (!pedido) return false;
    return esPedidoPagado(pedido) || pedido.estadoPago === 'Rechazado';
}

// =============================================
// GASTOS DE LA EMPRESA
// =============================================

/** Categorías fijas de gastos de la planta */
export const CATEGORIAS_GASTOS = [
    { id: 'gasolina', nombre: 'Gasolina de camioneta', icono: '⛽' },
    { id: 'luz', nombre: 'Luz eléctrica', icono: '💡' },
    { id: 'sueldos', nombre: 'Sueldos del personal', icono: '👷' },
    { id: 'insumos', nombre: 'Insumos (filtros, tapas, etiquetas)', icono: '🧪' },
    { id: 'bidones_nuevos', nombre: 'Compra de bidones nuevos', icono: '🪣' },
    { id: 'mantenimiento', nombre: 'Mantenimiento de equipos', icono: '🔧' },
    { id: 'otro', nombre: 'Otro gasto', icono: '📋' }
];

const GASTOS_INICIALES = [
    { id: 'gasto-001', categoriaId: 'gasolina', descripcion: 'Gasolina semana 22-27 Sep', monto: 180.00, fecha: '2026-09-27' },
    { id: 'gasto-002', categoriaId: 'luz', descripcion: 'Recibo de luz septiembre', monto: 450.00, fecha: '2026-09-25' },
    { id: 'gasto-003', categoriaId: 'sueldos', descripcion: 'Sueldo chofer septiembre', monto: 1200.00, fecha: '2026-09-30' },
    { id: 'gasto-004', categoriaId: 'sueldos', descripcion: 'Sueldo operador planta', monto: 1100.00, fecha: '2026-09-30' },
    { id: 'gasto-005', categoriaId: 'insumos', descripcion: 'Tapas y etiquetas x200', monto: 320.00, fecha: '2026-09-20' },
    { id: 'gasto-006', categoriaId: 'bidones_nuevos', descripcion: '15 bidones nuevos 20L', monto: 525.00, fecha: '2026-09-18' },
    { id: 'gasto-007', categoriaId: 'mantenimiento', descripcion: 'Cambio de membrana osmosis', monto: 280.00, fecha: '2026-09-15' },
    { id: 'gasto-008', categoriaId: 'gasolina', descripcion: 'Gasolina semana 15-20 Sep', monto: 165.00, fecha: '2026-09-20' },
    { id: 'gasto-009', categoriaId: 'otro', descripcion: 'Agua potable de entrada', monto: 90.00, fecha: '2026-09-10' }
];

export function obtenerGastos() {
    const data = localStorage.getItem('starlife_gastos');
    if (!data) {
        localStorage.setItem('starlife_gastos', JSON.stringify(GASTOS_INICIALES));
        return GASTOS_INICIALES;
    }
    try {
        return JSON.parse(data);
    } catch (e) {
        console.error(e);
        return GASTOS_INICIALES;
    }
}

export function guardarGasto(nuevoGasto) {
    const gastosActuales = obtenerGastos();
    const gastoConId = {
        ...nuevoGasto,
        id: `gasto-${Date.now()}`
    };
    const actualizados = [gastoConId, ...gastosActuales];
    localStorage.setItem('starlife_gastos', JSON.stringify(actualizados));
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('starlife_gastos_updated'));
    }
    return actualizados;
}

export function eliminarGasto(idGasto) {
    const gastosActuales = obtenerGastos();
    const actualizados = gastosActuales.filter(g => g.id !== idGasto);
    localStorage.setItem('starlife_gastos', JSON.stringify(actualizados));
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('starlife_gastos_updated'));
    }
    return actualizados;
}
