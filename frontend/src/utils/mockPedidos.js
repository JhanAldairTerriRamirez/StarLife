// Utilidad para gestionar pedidos simulados en localStorage con ciclo de pago y validación de planta

const PEDIDOS_INICIALES = [
    {
        id: 'ord-7010',
        codigo: '#SL-7010',
        fecha: 'hoy 10:55',
        cantidad: 5,
        envasesComprados: 0,
        total: 60.00,
        metodo_pago: 'yape_transferencia', // 'yape_transferencia' | 'efectivo'
        metodoPago: 'Yape / Transferencia',
        estadoPago: 'Pendiente',
        codigoOperacion: '',
        estado: 'pago_por_validar', // 'pago_por_validar' | 'por_coordinar' | 'programada' | 'en_camino' | 'entregado'
        entrega: null, // { fecha: 'Jueves 29 oct', franja: '8 am a 1 pm' } cuando 'programada' o 'en_camino'
        turno: 'Mañana, 8:00 a 13:00',
        direccion: 'Av. Bolognesi 456, Chimbote',
        referencia: 'Frente al parque Bolognesi',
        negocio: 'Bodega San Martín',
        encargado: 'Carlos Ramírez',
        telefono: '942 909 367'
    },
    {
        id: 'ord-4407',
        codigo: '#SL-4407',
        fecha: '19 sep 2026, 15:15',
        cantidad: 8,
        envasesComprados: 0,
        total: 96.00,
        metodo_pago: 'yape_transferencia',
        metodoPago: 'Yape / Transferencia',
        estadoPago: 'Cancelado',
        codigoOperacion: '849201',
        fechaValidacionPago: '19 sep 2026, 15:20',
        estado: 'entregado',
        entrega: null,
        turno: 'Tarde, 14:00 a 18:00',
        direccion: 'Av. Bolognesi 456, Chimbote',
        referencia: 'Frente al parque Bolognesi',
        negocio: 'Bodega San Martín',
        encargado: 'Carlos Ramírez',
        telefono: '942 909 367'
    },
    {
        id: 'ord-1048',
        codigo: '#SL-1048',
        fecha: '22 sep 2026, 10:45',
        cantidad: 15,
        envasesComprados: 0,
        total: 180.00,
        metodo_pago: 'efectivo',
        metodoPago: 'Efectivo contra entrega',
        estadoPago: 'Cancelado',
        codigoOperacion: '',
        estado: 'entregado',
        entrega: null,
        turno: 'Mañana, 8:00 a 13:00',
        direccion: 'Av. Bolognesi 456, Chimbote',
        referencia: 'Frente al parque Bolognesi',
        negocio: 'Bodega San Martín',
        encargado: 'Carlos Ramírez',
        telefono: '942 909 367'
    },
    {
        id: 'ord-1032',
        codigo: '#SL-1032',
        fecha: '19 sep 2026, 09:15',
        cantidad: 8,
        envasesComprados: 2,
        total: 146.00,
        metodo_pago: 'yape_transferencia',
        metodoPago: 'Yape / Transferencia',
        estadoPago: 'Cancelado',
        codigoOperacion: '948201',
        fechaValidacionPago: '19 sep 2026, 09:12',
        estado: 'entregado',
        entrega: null,
        turno: 'Mañana, 8:00 a 13:00',
        direccion: 'Av. Bolognesi 456, Chimbote',
        referencia: '',
        negocio: 'Bodega San Martín',
        encargado: 'Carlos Ramírez',
        telefono: '942 909 367'
    },
    {
        id: 'ord-1015',
        codigo: '#SL-1015',
        fecha: '12 sep 2026, 11:30',
        cantidad: 20,
        envasesComprados: 0,
        total: 240.00,
        metodo_pago: 'efectivo',
        metodoPago: 'Efectivo contra entrega',
        estadoPago: 'Cancelado',
        codigoOperacion: '',
        estado: 'entregado',
        entrega: null,
        turno: 'Mañana, 8:00 a 13:00',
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
        const sl7010 = pedidos.find(p => p.codigo === '#SL-7010');
        // Si no existe o le falta método de pago, restaurar PEDIDOS_INICIALES
        if (!sl7010 || !sl7010.metodo_pago || (sl7010.turno && sl7010.turno.includes('PM'))) {
            localStorage.setItem('starlife_pedidos', JSON.stringify(PEDIDOS_INICIALES));
            return PEDIDOS_INICIALES;
        }
        return pedidos;
    } catch (e) {
        console.error(e);
        return PEDIDOS_INICIALES;
    }
}

export function generarCodigoCorrelativo() {
    const pedidos = obtenerPedidos();
    let maxNum = 7010;
    pedidos.forEach(p => {
        const match = String(p.codigo || '').match(/(\d+)/);
        if (match) {
            const val = parseInt(match[1], 10);
            if (!isNaN(val) && val > maxNum) {
                maxNum = val;
            }
        }
    });
    return `#SL-${maxNum + 1}`;
}

export function clienteTienePedidoEntregado() {
    try {
        const pedidos = obtenerPedidos();
        return pedidos.some(p => {
            const st = String(p.estado || '').toLowerCase();
            return st === 'entregado' || st.includes('entregad');
        });
    } catch {
        return false;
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
    if (!codigoOperacion || typeof codigoOperacion !== 'string' || !/^[A-Za-z0-9]{6,}$/.test(codigoOperacion.trim()) || ['undefined', 'null', 'nullnull'].includes(codigoOperacion.trim().toLowerCase())) {
        throw new Error('Código de operación inválido (mínimo 6 caracteres alfanuméricos)');
    }
    const opLimpio = codigoOperacion.trim();
    const pedidosActuales = obtenerPedidos();
    const horaActual = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
    
    const actualizados = pedidosActuales.map((p) => {
        if (p.id === idOPedido || p.codigo === idOPedido) {
            return {
                ...p,
                estadoPago: 'Cancelado',
                codigoOperacion: opLimpio,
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

/** Categorías fijas de gastos de la planta (Mapeo estricto a Lucide React, cero emojis) */
export const CATEGORIAS_GASTOS = [
    { id: 'gasolina', nombre: 'Gasolina de camioneta', icono: 'Fuel' },
    { id: 'luz', nombre: 'Luz eléctrica', icono: 'Lightbulb' },
    { id: 'sueldos', nombre: 'Sueldos del personal', icono: 'Users' },
    { id: 'insumos', nombre: 'Insumos (filtros, tapas, etiquetas)', icono: 'FlaskConical' },
    { id: 'bidones_nuevos', nombre: 'Compra de bidones nuevos', icono: 'Package' },
    { id: 'mantenimiento', nombre: 'Mantenimiento de equipos', icono: 'Wrench' },
    { id: 'otro', nombre: 'Otro gasto', icono: 'FileText' }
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
