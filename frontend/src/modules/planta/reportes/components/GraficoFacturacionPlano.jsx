import React from 'react';
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer
} from 'recharts';
import { formatearSoles } from '../../../../utils/formatters';

export default function GraficoFacturacionPlano({ datos = [] }) {
    return (
        <div className="border border-slate-200 rounded-lg bg-white p-4 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div>
                    <h2 className="text-sm font-bold text-slate-900 font-heading">
                        Tendencia de Facturación y Demanda (S/)
                    </h2>
                    <p className="text-xs text-slate-500 font-normal">
                        Ingresos diarios netos y volumen de despachos en Soles (Recharts plano sin degradados).
                    </p>
                </div>
            </div>

            <div className="w-full h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                        data={datos}
                        margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                    >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis 
                            dataKey="dia" 
                            stroke="#64748b" 
                            fontSize={12} 
                            tickLine={false} 
                            axisLine={{ stroke: '#e2e8f0' }}
                        />
                        <YAxis 
                            stroke="#64748b" 
                            fontSize={12} 
                            tickLine={false} 
                            axisLine={false}
                            tickFormatter={(v) => `S/ ${v}`}
                        />
                        <Tooltip
                            formatter={(value) => [formatearSoles(value), "Facturación"]}
                            contentStyle={{
                                backgroundColor: '#ffffff',
                                borderColor: '#e2e8f0',
                                borderRadius: '8px',
                                boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                                padding: '8px 12px',
                                fontSize: '12px',
                                fontFamily: 'Plus Jakarta Sans',
                            }}
                            itemStyle={{
                                color: '#0f172a',
                                fontWeight: 600,
                                fontVariantNumeric: 'tabular-nums',
                            }}
                        />
                        {/* Gráfico Plano: Trazo sólido Sky-700 con opacidad plana de 0.12 (CERO linearGradient) */}
                        <Area
                            type="monotone"
                            dataKey="monto"
                            stroke="#0369a1"
                            strokeWidth={2}
                            fill="#0369a1"
                            fillOpacity={0.12}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
