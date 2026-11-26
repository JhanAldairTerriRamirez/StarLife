import React, { useMemo } from 'react';
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    ReferenceLine
} from 'recharts';
import { formatearSoles } from '../../../../utils/formatters';

function CustomTooltip({ active, payload, promedio }) {
    if (!active || !payload || !payload.length) return null;
    const dataPoint = payload[0].payload;
    const monto = Number(dataPoint.monto) || 0;
    const diff = monto - promedio;
    const esHoy = dataPoint.dia && dataPoint.dia.includes('Hoy');
    const esActual = dataPoint.dia && dataPoint.dia.includes('Actual');

    return (
        <div className="bg-white border border-slate-200/90 rounded-[8px] shadow-md p-2.5 text-xs space-y-1.5 z-50">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-1">
                <span className="font-semibold text-slate-800">{dataPoint.dia}</span>
                {(esHoy || esActual) && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded border border-sky-200 bg-sky-50 text-sky-700 font-medium">
                        En curso
                    </span>
                )}
            </div>
            <div className="flex items-baseline justify-between gap-3 pt-0.5">
                <span className="text-slate-500 font-normal">Facturación:</span>
                <span className="font-bold text-slate-900 tabular-nums">
                    {formatearSoles(monto)}
                </span>
            </div>
            {promedio > 0 && (
                <div className="flex items-baseline justify-between gap-3 text-[11px] pt-0.5 border-t border-slate-50">
                    <span className="text-slate-400">vs. Promedio:</span>
                    <span className={`font-medium tabular-nums ${diff >= 0 ? 'text-emerald-600' : 'text-slate-500'}`}>
                        {diff >= 0 ? `+${formatearSoles(diff)}` : `-${formatearSoles(Math.abs(diff))}`}
                    </span>
                </div>
            )}
        </div>
    );
}

function renderCustomDot(props, maxDato, periodo) {
    const { cx, cy, payload } = props;
    if (!cx || !cy || !payload) return null;
    const esPico = maxDato && payload.dia === maxDato.dia;
    const esEnCurso = payload.dia && (payload.dia.includes('Hoy') || payload.dia.includes('Actual') || payload.dia.includes('Cierre'));

    if (esPico) {
        return (
            <g key={`dot-pico-${payload.dia}`}>
                <circle cx={cx} cy={cy} r={7.5} fill="none" stroke="#0284c7" strokeWidth={1.5} strokeDasharray="2 2" />
                <circle cx={cx} cy={cy} r={4.5} fill="#0369a1" stroke="#ffffff" strokeWidth={2} />
            </g>
        );
    }

    if (esEnCurso && periodo !== 'HOY') {
        return (
            <circle
                key={`dot-curso-${payload.dia}`}
                cx={cx}
                cy={cy}
                r={4.5}
                fill="#ffffff"
                stroke="#0284c7"
                strokeWidth={2}
                strokeDasharray="2 2"
            />
        );
    }

    return (
        <circle
            key={`dot-${payload.dia}`}
            cx={cx}
            cy={cy}
            r={4}
            fill="#ffffff"
            stroke="#0369a1"
            strokeWidth={2}
        />
    );
}

export default function GraficoFacturacionPlano({
    datos = [],
    titulo = 'Tendencia de Facturación Diaria (S/)',
    subtitulo = 'Ingresos netos por jornada en Soles con marcadores lineales precisos.',
    periodo = 'SEMANA'
}) {
    const maxDato = useMemo(() => {
        if (!datos || datos.length === 0) return null;
        return datos.reduce((max, d) => (d.monto > max.monto ? d : max), datos[0]);
    }, [datos]);

    const promedio = useMemo(() => {
        if (!datos || datos.length === 0) return 0;
        const total = datos.reduce((sum, d) => sum + (Number(d.monto) || 0), 0);
        return total / datos.length;
    }, [datos]);

    const etiquetaPromedio = useMemo(() => {
        if (periodo === 'HOY') return 'Promedio tramo';
        if (periodo === 'MES') return 'Promedio semanal';
        if (periodo === 'TODO') return 'Promedio mensual';
        return 'Promedio diario';
    }, [periodo]);

    return (
        <div className="border border-[#dce5ef] rounded-[12px] bg-white p-[20px] space-y-[16px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-[12px] pb-[10px] border-b border-[#f1f5f9]">
                <div className="min-w-0">
                    <h2 className="text-[14px] leading-[20px] tracking-[-0.35px] font-bold text-[#0f172a] font-heading sm:whitespace-nowrap">
                        {titulo}
                    </h2>
                    <p className="text-[12px] leading-[16px] text-[#64748b] font-normal">
                        {subtitulo}
                    </p>
                </div>
                <div className="flex flex-col items-start sm:items-end gap-[6px] text-[12px] leading-[16px] shrink-0">
                    {maxDato && (
                        <span className="inline-flex items-center gap-1 px-[8px] py-[2px] rounded-[8px] border border-[rgba(186,230,253,0.8)] bg-[#f0f9ff] text-[#075985] font-medium tabular-nums whitespace-nowrap">
                            Pico: {maxDato.dia} ({formatearSoles(maxDato.monto)})
                        </span>
                    )}
                    <span className="inline-flex items-center gap-1 px-[8px] py-[2px] rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] text-[#475569] font-medium tabular-nums whitespace-nowrap">
                        {etiquetaPromedio}: {formatearSoles(promedio)}
                    </span>
                </div>
            </div>

            <div className="w-full h-[272px]">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                        data={datos}
                        margin={{ top: 12, right: 20, left: -4, bottom: 0 }}
                    >
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                        <XAxis
                            dataKey="dia"
                            stroke="#64748b"
                            fontSize={12}
                            tickLine={false}
                            axisLine={{ stroke: '#e2e8f0' }}
                        />
                        <YAxis
                            width={66}
                            stroke="#64748b"
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                            tickFormatter={(v) => `S/\u00A0${v}`}
                        />
                        <ReferenceLine
                            y={promedio}
                            stroke="#94a3b8"
                            strokeDasharray="3 3"
                            strokeWidth={1}
                        />
                        <Tooltip content={<CustomTooltip promedio={promedio} />} />
                        <Area
                            type="linear"
                            dataKey="monto"
                            stroke="#0369a1"
                            strokeWidth={2}
                            fill="#0369a1"
                            fillOpacity={0.07}
                            dot={(dotProps) => renderCustomDot(dotProps, maxDato, periodo)}
                            activeDot={{ r: 6, fill: '#0369a1', stroke: '#ffffff', strokeWidth: 2 }}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
