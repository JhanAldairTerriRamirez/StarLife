import React from 'react';
import { Store, Boxes, DollarSign, Clock } from 'lucide-react';
import MetricStrip from '../../../../components/ui/MetricStrip';
import { formatearConteo, formatearSoles } from '../../../../utils/formatters';

export default function ClientesMetricsStrip({ clientes = [] }) {
    const totalClientes = clientes.length;
    const totalCustodia = clientes.reduce((acc, c) => acc + (c.envasesCustodia || 0), 0);
    const totalDeuda = clientes.reduce((acc, c) => acc + (c.saldoDeudor || 0), 0);
    const inactivos = clientes.filter((c) => (c.diasInactivo || 0) > 15).length;

    const metrics = [
        {
            label: "Cartera Clientes B2B",
            value: `${formatearConteo(totalClientes)} clientes`,
            subtext: "Bodegas y distribuidores",
            icon: Store
        },
        {
            label: "Envases en Custodia",
            value: `${formatearConteo(totalCustodia)} un.`,
            subtext: "Prestados en el mercado",
            icon: Boxes
        },
        {
            label: "Crédito Pendiente",
            value: formatearSoles(totalDeuda),
            subtext: "Cobranza comercial activa",
            icon: DollarSign
        },
        {
            label: "Inactivos > 15 Días",
            value: `${inactivos} clientes`,
            subtext: "Recuperación de envases",
            icon: Clock
        }
    ];

    return <MetricStrip metrics={metrics} />;
}
