import React, { useState, useEffect, useMemo } from 'react';
import { BarChart3, Download, Calendar, Filter } from 'lucide-react';
import { toast } from 'sonner';
import { obtenerPedidos, obtenerGastos } from '../../../utils/mockPedidos';
import ReportesMetricsStrip from './components/ReportesMetricsStrip';
import GraficoFacturacionPlano from './components/GraficoFacturacionPlano';
import DesgloseGastosPlano from './components/DesgloseGastosPlano';
import TablaTopClientes from './components/TablaTopClientes';
import Button from '../../../components/ui/Button';
import { formatearSoles } from '../../../utils/formatters';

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

    // Cálculos ejecutivos macro
    const { facturacionTotal, totalBidones, ticketPromedio } = useMemo(() => {
        const pedidosEntregados = pedidos.filter((p) => p.estadoPago === 'Cancelado' || p.codigoOperacion);
        const facturacion = pedidosEntregados.reduce((acc, p) => acc + (Number(p.total) || 0), 0);
        const bidones = pedidosEntregados.reduce((acc, p) => acc + (Number(p.cantidad) || 0), 0);
        const promedio = pedidosEntregados.length > 0 ? facturacion / pedidosEntregados.length : 0;
        return {
            facturacionTotal: facturacion,
            totalBidones: bidones,
            ticketPromedio: promedio
        };
    }, [pedidos]);

    const gastosTotal = useMemo(() => {
        return gastos.reduce((acc, g) => acc + (Number(g.monto) || 0), 0);
    }, [gastos]);

    const margenOperativo = useMemo(() => {
        if (facturacionTotal <= 0) return 0;
        return Math.max(0, ((facturacionTotal - gastosTotal) / facturacionTotal) * 100);
    }, [facturacionTotal, gastosTotal]);

    // Datos planos para curva de facturación (Recharts plano sin degradados)
    const datosGrafico = useMemo(() => {
        return [
            { dia: '13 Nov', monto: 340.00 },
            { dia: '14 Nov', monto: 520.00 },
            { dia: '15 Nov', monto: 480.00 },
            { dia: '16 Nov', monto: 610.00 },
            { dia: '17 Nov', monto: 420.00 },
            { dia: '18 Nov', monto: 750.00 },
            { dia: '19 Nov (Hoy)', monto: facturacionTotal > 0 ? facturacionTotal : 580.00 }
        ];
    }, [facturacionTotal]);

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
        toast.success('Reporte consolidado descargado en formato CSV.');
    };

    return (
        <div className="max-w-7xl mx-auto space-y-5 animate-in fade-in duration-150 pb-12">
            {/* Cabecera de la Sección y Botón Primario */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-slate-200">
                <div>
                    <h1 className="text-lg font-bold text-slate-900 tracking-tight font-heading flex items-center gap-2">
                        <BarChart3 className="w-5 h-5 text-sky-700" />
                        <span>Métricas y Reportes de Rendimiento de Planta</span>
                    </h1>
                    <p className="text-xs text-slate-500 font-normal">
                        Consolidado financiero de facturación neta, costos operativos y rotación de clientes.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        variant="secondary"
                        onClick={handleExportar}
                        icon={Download}
                        className="text-xs"
                    >
                        Exportar reporte CSV
                    </Button>
                </div>
            </div>

            {/* Selector de Período */}
            <div className="p-3 bg-white border border-slate-200 rounded-lg shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <Filter className="w-3.5 h-3.5 text-slate-400 mr-1 shrink-0" />
                    {[
                        { id: 'HOY', label: 'Hoy' },
                        { id: 'SEMANA', label: 'Esta Semana' },
                        { id: 'MES', label: 'Este Mes' },
                        { id: 'TODO', label: 'Todo el Histórico' }
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setPeriodo(tab.id)}
                            className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                                periodo === tab.id
                                    ? 'bg-slate-900 text-white font-semibold'
                                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Corte: Noviembre 2026 (Moneda oficial: PEN / Soles)</span>
                </div>
            </div>

            {/* Franja de 6 Métricas Ejecutivas */}
            <ReportesMetricsStrip
                facturacionTotal={facturacionTotal}
                gastosTotal={gastosTotal}
                margenOperativo={margenOperativo}
                tasaRetorno={98}
                totalBidones={totalBidones}
                ticketPromedio={ticketPromedio}
            />

            {/* Cuadrícula de 2 Columnas para Gráficos y Desglose */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Columna Izquierda: Curva de Facturación Plana (Recharts) */}
                <GraficoFacturacionPlano datos={datosGrafico} />

                {/* Columna Derecha: Desglose de Gastos con Lucide */}
                <DesgloseGastosPlano gastos={gastos} />
            </div>

            {/* Tabla de Top Clientes B2B */}
            <TablaTopClientes pedidos={pedidos} />
        </div>
    );
}
