import React from 'react';
import { 
    DollarSign, 
    TrendingUp, 
    Percent, 
    RefreshCw, 
    Package, 
    Receipt 
} from 'lucide-react';
import MetricStrip from '../../../../components/ui/MetricStrip';
import { formatearSoles, formatearConteo } from '../../../../utils/formatters';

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
            label: "Facturación Neta",
            value: formatearSoles(facturacionTotal),
            subtext: "Ingresos cobrados período",
            icon: DollarSign
        },
        {
            label: "Egresos de Planta",
            value: formatearSoles(gastosTotal),
            subtext: "Costos operativos registrados",
            icon: Receipt
        },
        {
            label: "Margen Operativo",
            value: `${margenOperativo.toFixed(1)}%`,
            subtext: "Rendimiento comercial",
            icon: Percent
        },
        {
            label: "Tasa Retorno Envases",
            value: `${tasaRetorno}%`,
            subtext: "Recuperación en mercado",
            icon: RefreshCw
        },
        {
            label: "Volumen Despachado",
            value: `${formatearConteo(totalBidones)} un.`,
            subtext: "Bidones 20L distribuidos",
            icon: Package
        },
        {
            label: "Ticket Promedio",
            value: formatearSoles(ticketPromedio),
            subtext: "Por pedido B2B entregado",
            icon: TrendingUp
        }
    ];

    return <MetricStrip metrics={metrics} />;
}
