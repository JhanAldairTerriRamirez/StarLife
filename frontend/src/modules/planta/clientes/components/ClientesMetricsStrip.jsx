import React from 'react';
import MetricStrip from '../../../../components/ui/MetricStrip';
import { formatearConteo, formatearBidones } from '../../../../utils/formatters';

export default function ClientesMetricsStrip({ clientes = [] }) {
    const totalClientes = clientes.length;
    const totalCustodia = clientes.reduce((acc, c) => acc + (Number(c.envasesCustodia) || 0), 0);
    const totalBonificaciones = clientes.reduce((acc, c) => acc + (Number(c.saldoRecargasBonificacion) || 0), 0);
    const inactivos = clientes.filter((c) => (Number(c.diasInactivo) || 0) > 15).length;

    const metrics = [
        {
            label: 'Cartera Clientes B2B',
            value: `${formatearConteo(totalClientes)} clientes`,
            subtext: 'Bodegas y distribuidores',
        },
        {
            label: 'Envases en Custodia',
            value: formatearBidones(totalCustodia),
            subtext: 'Por diferencia de canje',
        },
        {
            label: 'Bonificaciones Pend.',
            value: `${formatearConteo(totalBonificaciones)} recargas`,
            subtext: 'Saldo acumulado por entregar',
        },
        {
            label: 'Sin Pedidos > 15 Días',
            value: `${formatearConteo(inactivos)} clientes`,
            subtext: 'Seguimiento comercial',
        },
    ];

    return <MetricStrip metrics={metrics} />;
}
