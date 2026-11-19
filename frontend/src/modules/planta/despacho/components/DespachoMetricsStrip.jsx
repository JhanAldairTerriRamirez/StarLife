import React from 'react';
import { Truck, Package, DollarSign, CheckCircle2 } from 'lucide-react';
import MetricStrip from '../../../../components/ui/MetricStrip';
import { formatearSoles, formatearConteo } from '../../../../utils/formatters';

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
            label: "Unidades en Ruta",
            value: `${unidadesEnRuta} / ${rutas.length}`,
            subtext: "Flota vehicular activa",
            icon: Truck
        },
        {
            label: "Bidones en Reparto",
            value: `${formatearConteo(bidonesEnReparto)} un.`,
            subtext: "Cargados en unidades",
            icon: Package
        },
        {
            label: "Efectivo por Rendir",
            value: formatearSoles(cobranzaEnRuta),
            subtext: "Cobranza contra entrega",
            icon: DollarSign
        },
        {
            label: "Rutas Liquidadas",
            value: `${rutasLiquidadas} completadas`,
            subtext: "Conformidad en planta",
            icon: CheckCircle2
        }
    ];

    return <MetricStrip metrics={metrics} />;
}
