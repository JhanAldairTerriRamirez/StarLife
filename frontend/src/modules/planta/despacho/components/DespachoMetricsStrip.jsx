import React from 'react';
import MetricStrip from '../../../../components/ui/MetricStrip';
import { formatearSoles, formatearBidones } from '../../../../utils/formatters';
import { normalizarRutaDespacho } from '../utils/despachoHelpers';

export default function DespachoMetricsStrip({ rutas = [] }) {
    const norm = rutas.map(normalizarRutaDespacho).filter(Boolean);

    const enDespacho = norm.filter((r) => r.estadoOficial === 'En Despacho');
    const planificadas = norm.filter((r) => r.estadoOficial === 'Planificada');
    const completadas = norm.filter((r) => r.estadoOficial === 'Completada');
    const liquidadas = norm.filter((r) => r.estadoOficial === 'Liquidada');

    const bidonesActivos = norm
        .filter((r) => r.estadoOficial === 'En Despacho' || r.estadoOficial === 'Planificada')
        .reduce((acc, r) => acc + (r.bidonesCargados || 0), 0);

    const cobranzaActiva = norm
        .filter((r) => r.estadoOficial === 'En Despacho' || r.estadoOficial === 'Completada')
        .reduce((acc, r) => acc + (r.efectivoRecaudar || 0), 0);

    const metrics = [
        {
            label: 'Vehículos en Ruta',
            value: `${enDespacho.length} / ${norm.length}`,
            subtext:
                planificadas.length > 0
                    ? `${planificadas.length} ruta(s) planificada(s) por salir`
                    : 'Flota vehicular asignada',
        },
        {
            label: 'Bidones en Reparto',
            value: formatearBidones(bidonesActivos),
            subtext: 'Cargados en rutas activas/planificadas',
        },
        {
            label: 'Por Cobrar en Ruta',
            value: formatearSoles(cobranzaActiva),
            subtext: 'Cobranza estimada en calle',
        },
        {
            label: 'Rutas Liquidadas',
            value: `${liquidadas.length} ${liquidadas.length === 1 ? 'liquidada' : 'liquidadas'}`,
            subtext:
                completadas.length > 0
                    ? `${completadas.length} completada(s) pendiente(s)`
                    : 'Conformidad en planta',
        },
    ];

    return <MetricStrip metrics={metrics} />;
}
