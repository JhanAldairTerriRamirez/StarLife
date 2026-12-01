import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { toast } from 'sonner';
import { RefreshCw, AlertTriangle } from 'lucide-react';
import { obtenerPedidos, obtenerGastos } from '../../../utils/mockPedidos';
import { useAuth } from '../../../context/AuthContext';
import { useCajaData } from '../../../context/CajaDataContext';
import ReportesMetricsStrip from './components/ReportesMetricsStrip';
import ReportesSkeleton from './components/ReportesSkeleton';
import GraficoFacturacionPlano from './components/GraficoFacturacionPlano';
import DesgloseGastosPlano from './components/DesgloseGastosPlano';
import TablaTopClientes from './components/TablaTopClientes';
import Button from '../../../components/ui/Button';
import { FIGMA_ICONS } from '../../../assets/figma';

const PERIODO_MAP = {
    HOY: 'hoy',
    SEMANA: 'semana',
    MES: 'mes',
    TODO: 'todo',
};

function parsearFechaRegistro(fechaStr) {
    if (!fechaStr) return new Date();
    if (typeof fechaStr !== 'string') return new Date(fechaStr);
    const lower = fechaStr.toLowerCase().trim();
    if (lower.startsWith('hoy')) return new Date();
    const parsed = new Date(lower);
    return isNaN(parsed.getTime()) ? new Date() : parsed;
}

export default function ReportesPage() {
    const { token, user, loading: authLoading } = useAuth();
    const cajaData = useCajaData();
    const rolUsuario = user?.rol?.nombre_rol || user?.rol || '';
    const tieneRolReportes = Boolean(token && ['ADMINISTRADOR', 'SUPERVISOR_PLANTA', 'CAJERO'].includes(rolUsuario));

    const [periodo, setPeriodo] = useState('MES'); // 'HOY' | 'SEMANA' | 'MES' | 'TODO'
    const periodoClave = PERIODO_MAP[periodo] || 'mes';
    const reporteBackend = cajaData?.reportesPorPeriodo?.[periodoClave] || null;
    const cargando = Boolean(cajaData?.cargandoReportes);
    const cargandoInicial = Boolean(tieneRolReportes && cajaData?.cargandoInicialReportes);
    const errorBackend = cajaData?.errorReportes || null;
    const cargarReportePeriodo = cajaData?.cargarReportePeriodo;

    // Fallback preview local SOLO cuando no hay sesión autenticada
    const [pedidosLocal, setPedidosLocal] = useState(() => obtenerPedidos());
    const [gastosLocal, setGastosLocal] = useState(() => obtenerGastos());

    const cargarReporteBackend = useCallback(async () => {
        if (!token || !tieneRolReportes || !cargarReportePeriodo) return;
        await cargarReportePeriodo(periodoClave, { force: true });
    }, [token, tieneRolReportes, cargarReportePeriodo, periodoClave]);

    useEffect(() => {
        if (authLoading) return;
        if (tieneRolReportes) {
            cargarReportePeriodo?.(periodoClave, { soloSiFaltaOExpira: true, silencioso: true });
            return undefined;
        }
        if (token) return undefined;
        const cargar = () => {
            setPedidosLocal(obtenerPedidos());
            setGastosLocal(obtenerGastos());
        };
        window.addEventListener('starlife_pedidos_updated', cargar);
        window.addEventListener('starlife_gastos_updated', cargar);
        return () => {
            window.removeEventListener('starlife_pedidos_updated', cargar);
            window.removeEventListener('starlife_gastos_updated', cargar);
        };
    }, [authLoading, tieneRolReportes, token, cargarReportePeriodo, periodoClave]);

    const pedidosFiltradosLocal = useMemo(() => {
        if (token) return [];
        const hoyInicio = new Date();
        hoyInicio.setHours(0, 0, 0, 0);
        const hace7d = new Date(hoyInicio.getTime() - 7 * 24 * 60 * 60 * 1000);
        const inicioMes = new Date(hoyInicio.getFullYear(), hoyInicio.getMonth(), 1);
        return pedidosLocal.filter((p) => {
            if (periodo === 'TODO') return true;
            const f = parsearFechaRegistro(p.fecha);
            if (periodo === 'HOY') return f >= hoyInicio;
            if (periodo === 'SEMANA') return f >= hace7d;
            if (periodo === 'MES') return f >= inicioMes;
            return true;
        });
    }, [token, pedidosLocal, periodo]);

    const gastosFiltradosLocal = useMemo(() => {
        if (token) return [];
        const hoyInicio = new Date();
        hoyInicio.setHours(0, 0, 0, 0);
        const hace7d = new Date(hoyInicio.getTime() - 7 * 24 * 60 * 60 * 1000);
        const inicioMes = new Date(hoyInicio.getFullYear(), hoyInicio.getMonth(), 1);
        return gastosLocal.filter((g) => {
            if (periodo === 'TODO') return true;
            const f = parsearFechaRegistro(g.fecha);
            if (periodo === 'HOY') return f >= hoyInicio;
            if (periodo === 'SEMANA') return f >= hace7d;
            if (periodo === 'MES') return f >= inicioMes;
            return true;
        });
    }, [token, gastosLocal, periodo]);

    const indicadores = useMemo(() => {
        if (tieneRolReportes && reporteBackend?.indicadores) {
            const ind = reporteBackend.indicadores;
            return {
                facturacionTotal: Number(ind.ingresosValidados || 0),
                gastosTotal: Number(ind.egresosCaja || 0),
                margenOperativo: Number(ind.margenOperativo || 0),
                tasaRetorno: Number(ind.tasaRetorno ?? 100),
                totalBidones: Number(ind.bidonesEntregadosRegistrados || 0),
                ticketPromedio: Number(ind.ticketPorPago || 0),
            };
        }
        const pedidosEntregados = pedidosFiltradosLocal.filter((p) => p.estadoPago === 'Cancelado' || p.codigoOperacion);
        const facturacionTotal = pedidosEntregados.reduce((acc, p) => acc + (Number(p.total) || 0), 0);
        const totalBidones = pedidosEntregados.reduce((acc, p) => acc + (Number(p.cantidad) || 0), 0);
        const ticketPromedio = pedidosEntregados.length > 0 ? facturacionTotal / pedidosEntregados.length : 0;
        const gastosTotal = gastosFiltradosLocal.reduce((acc, g) => acc + (Number(g.monto) || 0), 0);
        const margenOperativo = facturacionTotal > 0 ? Math.max(0, ((facturacionTotal - gastosTotal) / facturacionTotal) * 100) : 0;
        return { facturacionTotal, gastosTotal, margenOperativo, tasaRetorno: 98, totalBidones, ticketPromedio };
    }, [tieneRolReportes, reporteBackend, pedidosFiltradosLocal, gastosFiltradosLocal]);

    const { datosGrafico, tituloGrafico, subtituloGrafico } = useMemo(() => {
        if (tieneRolReportes && reporteBackend) {
            const serie = (reporteBackend.serie || []).map((pt) => ({
                dia: pt.fecha,
                monto: Number(pt.ingresos ?? pt.monto ?? 0),
            }));
            return {
                tituloGrafico: 'Ingresos Validados por Jornada (S/)',
                subtituloGrafico: `Datos reales desde PostgreSQL (${reporteBackend.desde} al cierre de hoy).`,
                datosGrafico: serie.length > 0 ? serie : [{ dia: reporteBackend.desde || 'Sin datos', monto: 0 }],
            };
        }
        return {
            tituloGrafico: 'Vista previa de tendencia (S/)',
            subtituloGrafico: 'Serie demostrativa en navegador sin sesión conectada.',
            datosGrafico: [{ dia: 'Hoy', monto: indicadores.facturacionTotal }],
        };
    }, [tieneRolReportes, reporteBackend, indicadores.facturacionTotal]);

    const gastosMostrados = tieneRolReportes ? (reporteBackend?.gastosDetalle || []) : gastosFiltradosLocal;

    const handleExportar = () => {
        const lineas = [
            'Tipo,Fecha,Detalle,Monto (PEN)',
            ...(tieneRolReportes && reporteBackend
                ? [
                      ...reporteBackend.serie.map((s) => `"Serie Diaria","${s.fecha}","${s.pedidos} pedidos / ${s.bidones} bidones",${s.ingresos}`),
                      ...(reporteBackend.gastosDetalle || []).map((g) => `"Egreso","${g.fecha}","${String(g.descripcion || '').replace(/"/g, '')}",${g.monto}`),
                  ]
                : [
                      ...pedidosLocal.map((p) => `"Ingreso","${p.fecha}","${p.codigo}",${p.total}`),
                      ...gastosLocal.map((g) => `"Egreso","${g.fecha}","${g.descripcion}",${g.monto}`),
                  ]),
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

    if (cargandoInicial) {
        return <ReportesSkeleton />;
    }

    return (
        <div className="w-full space-y-[20px] animate-in fade-in duration-150 pb-[48px]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-[4px] border-b border-[#e2e8f0]">
                <div className="flex flex-col gap-[4px] min-w-0">
                    <h1 className="font-heading font-bold text-[22px] sm:text-[26px] leading-[34px] tracking-[-0.45px] text-[#0f172a] flex items-center gap-[10px]">
                        <img src={FIGMA_ICONS.reportesHeading} alt="" className="size-[20px] shrink-0" aria-hidden="true" />
                        <span>Métricas y Reportes de Rendimiento de Planta</span>
                    </h1>
                    <p className="text-[12px] leading-[16px] text-[#64748b] font-normal">
                        Consolidado financiero de ingresos validados, costos operativos vigentes y rotación de clientes B2B.
                    </p>
                </div>

                <div className="flex items-center gap-[8px] shrink-0">
                    {tieneRolReportes && (
                        <Button variant="secondary" onClick={cargarReporteBackend} disabled={cargando}>
                            <RefreshCw className={`size-3.5 mr-1.5 inline ${cargando ? 'animate-spin' : ''}`} />
                            <span>Actualizar</span>
                        </Button>
                    )}
                    <Button variant="secondary" onClick={handleExportar} iconSrc={FIGMA_ICONS.downloadDark}>
                        Exportar reporte CSV
                    </Button>
                </div>
            </div>

            {errorBackend && (
                <div role="alert" className="bg-rose-50 border border-rose-200 rounded-[12px] p-3 text-xs text-rose-900 flex items-center gap-2">
                    <AlertTriangle className="size-4 text-rose-700 shrink-0" />
                    <span>{errorBackend}</span>
                </div>
            )}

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
                    <span className="font-medium">
                        {tieneRolReportes && reporteBackend ? `Corte real: ${reporteBackend.desde} · PEN` : 'Vista previa PEN'}
                    </span>
                </div>
            </div>

            <ReportesMetricsStrip
                facturacionTotal={indicadores.facturacionTotal}
                gastosTotal={indicadores.gastosTotal}
                margenOperativo={indicadores.margenOperativo}
                tasaRetorno={indicadores.tasaRetorno}
                totalBidones={indicadores.totalBidones}
                ticketPromedio={indicadores.ticketPromedio}
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-[20px]">
                <GraficoFacturacionPlano
                    datos={datosGrafico}
                    titulo={tituloGrafico}
                    subtitulo={subtituloGrafico}
                    periodo={periodo}
                />

                <DesgloseGastosPlano gastos={gastosMostrados} />
            </div>

            <TablaTopClientes
                pedidos={pedidosFiltradosLocal}
                rankingDirecto={tieneRolReportes ? (reporteBackend?.topClientes || []) : null}
            />
        </div>
    );
}
