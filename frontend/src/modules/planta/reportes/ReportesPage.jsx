import React, { useState, useEffect, useMemo } from 'react';
import { toast } from 'sonner';
import { obtenerPedidos, obtenerGastos } from '../../../utils/mockPedidos';
import ReportesMetricsStrip from './components/ReportesMetricsStrip';
import GraficoFacturacionPlano from './components/GraficoFacturacionPlano';
import DesgloseGastosPlano from './components/DesgloseGastosPlano';
import TablaTopClientes from './components/TablaTopClientes';
import Button from '../../../components/ui/Button';
import { FIGMA_ICONS } from '../../../assets/figma';

function parsearFechaRegistro(fechaStr) {
    if (!fechaStr) return new Date();
    if (typeof fechaStr !== 'string') return new Date(fechaStr);
    const lower = fechaStr.toLowerCase().trim();
    if (lower.startsWith('hoy')) {
        return new Date();
    }
    const meses = {
        'ene': 'Jan', 'feb': 'Feb', 'mar': 'Mar', 'abr': 'Apr',
        'may': 'May', 'jun': 'Jun', 'jul': 'Jul', 'ago': 'Aug',
        'sep': 'Sep', 'oct': 'Oct', 'nov': 'Nov', 'dic': 'Dec'
    };
    let normalizada = lower;
    for (const [es, en] of Object.entries(meses)) {
        if (normalizada.includes(es)) {
            normalizada = normalizada.replace(es, en);
            break;
        }
    }
    const parsed = new Date(normalizada);
    return isNaN(parsed.getTime()) ? new Date() : parsed;
}

export default function ReportesPage() {
    const [pedidos, setPedidos] = useState(() => obtenerPedidos());
    const [gastos, setGastos] = useState(() => obtenerGastos());
    const [periodo, setPeriodo] = useState('MES'); // 'HOY' | 'SEMANA' | 'MES' | 'TODO'

    useEffect(() => {
        const cargar = () => {
            setPedidos(obtenerPedidos());
            setGastos(obtenerGastos());
        };
        window.addEventListener('starlife_pedidos_updated', cargar);
        window.addEventListener('starlife_gastos_updated', cargar);
        return () => {
            window.removeEventListener('starlife_pedidos_updated', cargar);
            window.removeEventListener('starlife_gastos_updated', cargar);
        };
    }, []);

    // Filtrado reactivo de transacciones por período seleccionado
    const pedidosFiltrados = useMemo(() => {
        const hoyInicio = new Date();
        hoyInicio.setHours(0, 0, 0, 0);
        const hace7d = new Date(hoyInicio.getTime() - 7 * 24 * 60 * 60 * 1000);
        const inicioMes = new Date(hoyInicio.getFullYear(), hoyInicio.getMonth(), 1);

        return pedidos.filter((p) => {
            if (periodo === 'TODO' || periodo === 'HISTORICO') return true;
            const f = parsearFechaRegistro(p.fecha);
            if (periodo === 'HOY') return f >= hoyInicio;
            if (periodo === 'SEMANA' || periodo === '7D') return f >= hace7d;
            if (periodo === 'MES') return f >= inicioMes;
            return true;
        });
    }, [pedidos, periodo]);

    const gastosFiltrados = useMemo(() => {
        const hoyInicio = new Date();
        hoyInicio.setHours(0, 0, 0, 0);
        const hace7d = new Date(hoyInicio.getTime() - 7 * 24 * 60 * 60 * 1000);
        const inicioMes = new Date(hoyInicio.getFullYear(), hoyInicio.getMonth(), 1);

        return gastos.filter((g) => {
            if (periodo === 'TODO' || periodo === 'HISTORICO') return true;
            const f = parsearFechaRegistro(g.fecha);
            if (periodo === 'HOY') return f >= hoyInicio;
            if (periodo === 'SEMANA' || periodo === '7D') return f >= hace7d;
            if (periodo === 'MES') return f >= inicioMes;
            return true;
        });
    }, [gastos, periodo]);

    // Cálculos ejecutivos macro dependientes del período
    const { facturacionTotal, totalBidones, ticketPromedio } = useMemo(() => {
        const pedidosEntregados = pedidosFiltrados.filter((p) => p.estadoPago === 'Cancelado' || p.codigoOperacion);
        const facturacion = pedidosEntregados.reduce((acc, p) => acc + (Number(p.total) || 0), 0);
        const bidones = pedidosEntregados.reduce((acc, p) => acc + (Number(p.cantidad) || 0), 0);
        const promedio = pedidosEntregados.length > 0 ? facturacion / pedidosEntregados.length : 0;
        return {
            facturacionTotal: facturacion,
            totalBidones: bidones,
            ticketPromedio: promedio
        };
    }, [pedidosFiltrados]);

    const gastosTotal = useMemo(() => {
        return gastosFiltrados.reduce((acc, g) => acc + (Number(g.monto) || 0), 0);
    }, [gastosFiltrados]);

    const margenOperativo = useMemo(() => {
        if (facturacionTotal <= 0) return 0;
        return Math.max(0, ((facturacionTotal - gastosTotal) / facturacionTotal) * 100);
    }, [facturacionTotal, gastosTotal]);

    // Generación reactiva de datos del gráfico según el período seleccionado
    const { datosGrafico, tituloGrafico, subtituloGrafico } = useMemo(() => {
        if (periodo === 'HOY') {
            const base = facturacionTotal > 0 ? facturacionTotal : 40.00;
            return {
                tituloGrafico: 'Tendencia Horaria de la Jornada (S/)',
                subtituloGrafico: 'Evolución de facturación por tramos horarios del turno de hoy.',
                datosGrafico: [
                    { dia: '08:00', monto: 0 },
                    { dia: '10:00', monto: Math.round(base * 0.3) },
                    { dia: '12:00', monto: Math.round(base * 0.6) },
                    { dia: '14:00', monto: Math.round(base * 0.8) },
                    { dia: '16:00', monto: base },
                    { dia: '18:00 (Cierre)', monto: base }
                ]
            };
        }
        if (periodo === 'SEMANA' || periodo === '7D') {
            return {
                tituloGrafico: 'Tendencia Diaria de la Semana (S/)',
                subtituloGrafico: 'Ingresos netos por jornada de los últimos 7 días con marcadores precisos.',
                datosGrafico: [
                    { dia: '13 Nov', monto: 340.00 },
                    { dia: '14 Nov', monto: 520.00 },
                    { dia: '15 Nov', monto: 480.00 },
                    { dia: '16 Nov', monto: 610.00 },
                    { dia: '17 Nov', monto: 420.00 },
                    { dia: '18 Nov', monto: 750.00 },
                    { dia: '19 Nov (Hoy)', monto: facturacionTotal > 0 ? facturacionTotal : 580.00 }
                ]
            };
        }
        if (periodo === 'MES') {
            return {
                tituloGrafico: 'Tendencia Semanal del Mes (S/)',
                subtituloGrafico: 'Ingresos consolidados por semana durante Noviembre 2026.',
                datosGrafico: [
                    { dia: 'Sem 1 (1-7 Nov)', monto: 3120.00 },
                    { dia: 'Sem 2 (8-14 Nov)', monto: 3840.00 },
                    { dia: 'Sem 3 (15-21 Nov)', monto: 4210.00 },
                    { dia: 'Sem 4 (Actual)', monto: facturacionTotal > 0 ? facturacionTotal : 2950.00 }
                ]
            };
        }
        // TODO / HISTORICO
        return {
            tituloGrafico: 'Evolución Histórica Consolidada (S/)',
            subtituloGrafico: 'Facturación consolidada mes a mes de la planta StarLife.',
            datosGrafico: [
                { dia: 'Jul 2026', monto: 12400.00 },
                { dia: 'Ago 2026', monto: 13850.00 },
                { dia: 'Sep 2026', monto: 14200.00 },
                { dia: 'Oct 2026', monto: 15600.00 },
                { dia: 'Nov 2026', monto: facturacionTotal > 0 ? 11000 + facturacionTotal : 11570.00 }
            ]
        };
    }, [periodo, facturacionTotal]);

    const handleExportar = () => {
        const lineas = [
            'Tipo,ID,Fecha,Concepto,Monto (PEN)',
            ...pedidos.map((p) => `"Ingreso","${p.codigo}","${p.fecha}","${p.negocio || 'Cliente'} (${p.cantidad} bidones)",${p.total}`),
            ...gastos.map((g) => `"Egreso","${g.id}","${g.fecha}","${g.descripcion}",${g.monto}`)
        ];
        const blob = new Blob([lineas.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `StarLife_Reporte_Financiero_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        toast.success('Reporte consolidado descargado en formato CSV.');
    };

    return (
        <div className="w-full space-y-[20px] animate-in fade-in duration-150 pb-[48px]">
            {/* Cabecera de la Sección y Botón Primario */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-[4px] border-b border-[#e2e8f0]">
                <div className="flex flex-col gap-[4px] min-w-0">
                    <h1 className="font-heading font-bold text-[22px] sm:text-[26px] leading-[34px] tracking-[-0.45px] text-[#0f172a] flex items-center gap-[10px]">
                        <img src={FIGMA_ICONS.reportesHeading} alt="" className="size-[20px] shrink-0" aria-hidden="true" />
                        <span>Métricas y Reportes de Rendimiento de Planta</span>
                    </h1>
                    <p className="text-[12px] leading-[16px] text-[#64748b] font-normal">
                        Consolidado financiero de facturación neta, costos operativos y rotación de clientes.
                    </p>
                </div>

                <div className="flex items-center gap-[8px] shrink-0">
                    <Button
                        variant="secondary"
                        onClick={handleExportar}
                        iconSrc={FIGMA_ICONS.downloadDark}
                    >
                        Exportar reporte CSV
                    </Button>
                </div>
            </div>

            {/* Selector de Período estilo píldora Figma */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="inline-flex h-[36px] items-center justify-start rounded-[999px] bg-[#f1f5f9] p-[4px] border border-[rgba(226,232,240,0.8)] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] gap-[4px] self-start overflow-x-auto max-w-full">
                    {[
                        { id: 'HOY', label: 'Hoy' },
                        { id: 'SEMANA', label: 'Esta Semana' },
                        { id: 'MES', label: 'Este Mes' },
                        { id: 'TODO', label: 'Todo el Histórico' }
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={periodo === tab.id}
                            onClick={() => setPeriodo(tab.id)}
                            className={`inline-flex items-center justify-center whitespace-nowrap rounded-[999px] px-[12px] py-[4px] text-[12px] leading-[16px] transition-all duration-150 cursor-pointer select-none ${
                                periodo === tab.id
                                    ? 'bg-white text-[#020617] font-semibold shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] border border-[rgba(226,232,240,0.8)]'
                                    : 'text-[#475569] hover:text-[#0f172a] hover:bg-white/60 font-medium border border-transparent'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="hidden sm:flex items-center gap-[8px] text-[12px] leading-[16px] text-[#475569] bg-white border border-[rgba(226,232,240,0.8)] px-[10px] py-[4px] rounded-[6px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                    <img src={FIGMA_ICONS.calendar} alt="" className="size-[14px] shrink-0" aria-hidden="true" />
                    <span className="font-medium">Corte: Noviembre 2026 (Moneda oficial: PEN / Soles)</span>
                </div>
            </div>

            {/* Franja 3x2 de 6 Métricas Ejecutivas */}
            <ReportesMetricsStrip
                facturacionTotal={facturacionTotal}
                gastosTotal={gastosTotal}
                margenOperativo={margenOperativo}
                tasaRetorno={98}
                totalBidones={totalBidones}
                ticketPromedio={ticketPromedio}
            />

            {/* Cuadrícula de 2 Columnas para Gráficos y Desglose */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-[20px]">
                <GraficoFacturacionPlano
                    datos={datosGrafico}
                    titulo={tituloGrafico}
                    subtitulo={subtituloGrafico}
                    periodo={periodo}
                />

                <DesgloseGastosPlano gastos={gastosFiltrados} />
            </div>

            {/* Tabla de Top Clientes B2B */}
            <TablaTopClientes pedidos={pedidosFiltrados} />
        </div>
    );
}
