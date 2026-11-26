import React from 'react';
import MetricStrip from '../../../../components/ui/MetricStrip';
import { formatearSoles, formatearBidones } from '../../../../utils/formatters';

export default function DespachoMetricsStrip({ rutas = [] }) {
    const unidadesEnRuta = rutas.filter((r) => r.estado === 'EN_RUTA').length;
    const bidonesEnReparto = rutas
        .filter((r) => r.estado === 'EN_RUTA')
        .reduce((acc, r) => acc + (r.bidonesCargados || 0), 0);
    const cobranzaEnRuta = rutas
        .filter((r) => r.estado === 'EN_RUTA')
        .reduce((acc, r) => acc + (r.efectivoRecaudar || 0), 0);
    const rutasLiquidadas = rutas.filter((r) => r.estado === 'LIQUIDADO').length;

    const metrics = [
        {
            label: 'Unidades en Ruta',
            value: `${unidadesEnRuta} / ${rutas.length}`,
            subtext: 'Flota vehicular activa',
        },
        {
            label: 'Bidones en Reparto',
            value: formatearBidones(bidonesEnReparto),
            subtext: 'Cargados en unidades',
        },
        {
            label: 'Efectivo por Rendir',
            value: formatearSoles(cobranzaEnRuta),
            subtext: 'Cobranza contra entrega',
        },
        {
            label: 'Rutas Liquidadas',
            value: `${rutasLiquidadas} ${rutasLiquidadas === 1 ? 'completada' : 'completadas'}`,
            subtext: 'Conformidad en planta',
        }
    ];

    return <MetricStrip metrics={metrics} />;
}
