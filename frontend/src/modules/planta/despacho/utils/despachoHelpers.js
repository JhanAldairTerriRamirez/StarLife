/**
 * Adaptadores y metadatos canónicos de rutas para Despacho en Planta.
 * Unifica rutas reales del backend (/api/logistica/despacho/*) y vistas previas locales.
 */

export const ESTADO_RUTA_MAPA = {
    Planificada: {
        estadoOficial: 'Planificada',
        label: 'Planificada',
        badgeVariant: 'info',
        accionLabel: 'Ver detalle',
    },
    'En Despacho': {
        estadoOficial: 'En Despacho',
        label: 'En Despacho',
        badgeVariant: 'warning',
        accionLabel: 'Revisar ruta',
    },
    EN_RUTA: {
        estadoOficial: 'En Despacho',
        label: 'En ruta',
        badgeVariant: 'warning',
        accionLabel: 'Revisar ruta',
    },
    Completada: {
        estadoOficial: 'Completada',
        label: 'Completada',
        badgeVariant: 'warning',
        accionLabel: 'Revisar cierre',
    },
    Liquidada: {
        estadoOficial: 'Liquidada',
        label: 'Liquidada',
        badgeVariant: 'success',
        accionLabel: 'Ver detalle',
    },
    LIQUIDADO: {
        estadoOficial: 'Liquidada',
        label: 'Liquidado',
        badgeVariant: 'success',
        accionLabel: 'Ver detalle',
    },
};

export function obtenerMetaEstadoRuta(estadoCrudo) {
    return (
        ESTADO_RUTA_MAPA[estadoCrudo] || {
            estadoOficial: estadoCrudo || 'Planificada',
            label: estadoCrudo || 'Planificada',
            badgeVariant: 'outline',
            accionLabel: 'Ver detalle',
        }
    );
}

/**
 * Normaliza una hoja de ruta (backend DTO o mock preview) hacia un shape uniforme de solo presentación.
 */
export function normalizarRutaDespacho(ruta) {
    if (!ruta) return null;
    if (ruta.__normalizada) return ruta;

    if (ruta.idHojaRuta !== undefined) {
        const meta = obtenerMetaEstadoRuta(ruta.estadoRuta);
        const paradas = (ruta.paradas || []).map((p) => ({
            id: p.idParada,
            numeroOrdenVisita: p.numeroOrdenVisita,
            horaEstimadaLlegada: p.horaEstimadaLlegada || null,
            codigo: p.pedido?.codigoPedido || `#${p.idParada}`,
            negocio: p.cliente?.razonSocial || 'Cliente B2B',
            direccion: p.direccion?.direccionTexto || '',
            distrito: p.direccion?.distrito || '',
            cantidad: Number(p.pedido?.llenosRecargas || 0),
            nuevosComprados: Number(p.pedido?.envasesNuevosComprados || 0),
            monto: Number(p.pedido?.montoTotal || 0),
            cobranzaRealizada: Number(p.cobranzaRealizada || 0),
            metodoPago: p.pago?.metodoPago || 'Efectivo',
            estadoPago: p.pago?.estadoPago || 'Pendiente',
            estadoVisita: p.estadoVisita || 'Pendiente',
            completada: p.estadoVisita !== 'Pendiente',
            entregada: p.estadoVisita === 'Visitado y Entregado',
            mermas: Array.isArray(p.mermas) ? p.mermas : [],
        }));

        const totalParadas = ruta.resumen?.totalParadas ?? paradas.length;
        const paradasEntregadas =
            ruta.resumen?.paradasEntregadas ?? paradas.filter((p) => p.entregada).length;
        const paradasAtendidas =
            paradasEntregadas +
            (ruta.resumen?.paradasIncidencia ??
                paradas.filter((p) => p.completada && !p.entregada).length);

        return {
            ...ruta,
            __normalizada: true,
            esBackend: true,
            id: ruta.idHojaRuta,
            codigo: ruta.codigoRuta,
            chofer: ruta.chofer?.nombreCompleto || 'Sin chofer',
            telefono: ruta.chofer?.telefono || 'Sin teléfono',
            vehiculo: ruta.vehiculo
                ? `${ruta.vehiculo.marcaModelo} · ${ruta.vehiculo.placaRodaje}`
                : 'Unidad asignada',
            capacidadMax: Number(ruta.vehiculo?.capacidadBidones || 0),
            zona: ruta.zonaDistritos || 'Chimbote',
            fecha: ruta.fechaDespacho || '',
            turnoDespacho: ruta.turnoDespacho || '',
            estado: ruta.estadoRuta,
            estadoOficial: meta.estadoOficial,
            estadoMeta: meta,
            bidonesCargados: Number(ruta.bidonesCargadosSalida || 0),
            bidonesEntregados: Number(ruta.resumen?.llenosEntregados || 0),
            vaciosRecogidos: Number(
                ruta.resumen?.vaciosRecogidos ?? ruta.bidonesRetornadosVacios ?? 0
            ),
            mermas: Number(ruta.resumen?.mermasTotal || 0),
            efectivoRecaudado: Number(
                ruta.resumen?.efectivoRecaudado ?? ruta.totalEfectivoRendido ?? 0
            ),
            efectivoRecaudar: Number(
                ruta.resumen?.efectivoRecaudado ?? ruta.totalEfectivoRendido ?? 0
            ),
            efectivoRendido: Number(ruta.totalEfectivoRendido || 0),
            pagosDigitales: Number(ruta.resumen?.ventasDigitales || 0),
            ventasCredito: Number(ruta.resumen?.ventasCredito || 0),
            totalParadas,
            paradasAtendidas,
            paradasPendientes:
                ruta.resumen?.paradasPendientes ?? Math.max(0, totalParadas - paradasAtendidas),
            paradas,
        };
    }

    const meta = obtenerMetaEstadoRuta(ruta.estado);
    const paradas = Array.isArray(ruta.paradas) ? ruta.paradas : [];
    const paradasAtendidas = paradas.filter((p) => p.completada).length;

    return {
        ...ruta,
        __normalizada: true,
        esBackend: false,
        estadoOficial: meta.estadoOficial,
        estadoMeta: meta,
        totalParadas: paradas.length,
        paradasAtendidas,
        paradasPendientes: Math.max(0, paradas.length - paradasAtendidas),
        efectivoRecaudado: Number(ruta.efectivoRendido ?? ruta.efectivoRecaudado ?? ruta.efectivoRecaudar ?? 0),
        ventasCredito: Number(ruta.ventasCredito || 0),
        paradas,
    };
}
