import React from 'react';
import MetricStrip from '../../../../components/ui/MetricStrip';
import { formatearSoles, formatearBidones } from '../../../../utils/formatters';

export default function ReportesMetricsStrip({
    facturacionTotal = 0,
    gastosTotal = 0,
    margenOperativo = 0,
    tasaRetorno = 98,
    totalBidones = 0,
    ticketPromedio = 0
}) {
    const metrics = [
        {
            label: 'Facturación Neta',
            value: formatearSoles(facturacionTotal),
            subtext: 'Ingresos del período',
        },
        {
            label: 'Egresos de Planta',
            value: formatearSoles(gastosTotal),
            subtext: 'Costos operativos',
        },
        {
            label: 'Margen Operativo',
            value: `${margenOperativo.toFixed(1)}%`,
            subtext: 'Rendimiento comercial',
        },
        {
            label: 'Retorno Envases',
            value: `${tasaRetorno}%`,
            subtext: 'Recuperación mercado',
        },
        {
            label: 'Despacho Total',
            value: formatearBidones(totalBidones),
            subtext: 'Bidones 20L entregados',
        },
        {
            label: 'Ticket Promedio',
            value: formatearSoles(ticketPromedio),
            subtext: 'Por pedido entregado',
        }
    ];

    return <MetricStrip metrics={metrics} />;
}
