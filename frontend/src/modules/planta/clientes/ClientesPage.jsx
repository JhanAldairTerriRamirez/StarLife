import React, { useState, useEffect, useMemo } from 'react';
import { RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useCajaData } from '../../../context/CajaDataContext';
import ClientesMetricsStrip from './components/ClientesMetricsStrip';
import ClientesSkeleton from './components/ClientesSkeleton';
import FichaClienteFlyout from './components/FichaClienteFlyout';
import StatusBadge from '../../../components/ui/StatusBadge';
import Button from '../../../components/ui/Button';
import { formatearSoles } from '../../../utils/formatters';
import { FIGMA_ICONS } from '../../../assets/figma';

export default function ClientesPage() {
    const cajaData = useCajaData();
    const clientes = useMemo(
        () => (Array.isArray(cajaData?.clientesCaja) ? cajaData.clientesCaja : []),
        [cajaData?.clientesCaja]
    );
    const cargando = Boolean(cajaData?.cargandoClientes);
    const cargandoInicial = Boolean(cajaData?.cargandoInicialClientes);
    const cargarClientesCaja = cajaData?.cargarClientesCaja;

    const [busqueda, setBusqueda] = useState('');
    const [filtroTipo, setFiltroTipo] = useState('TODOS'); // 'TODOS' | 'CUSTODIA' | 'INACTIVOS'
    const [clienteSeleccionado, setClienteSeleccionado] = useState(null);

    useEffect(() => {
        cargarClientesCaja?.({ soloSiFaltaOExpira: true, silencioso: true });
    }, [cargarClientesCaja]);

    const cargarClientes = () => {
        cargarClientesCaja?.({ force: true });
    };

    const clientesFiltrados = useMemo(() => {
        return clientes.filter((c) => {
            if (filtroTipo === 'CUSTODIA') {
                if ((Number(c.envasesCustodia) || 0) <= 0) return false;
            } else if (filtroTipo === 'INACTIVOS') {
                if ((Number(c.diasInactivo) || 0) <= 15) return false;
            }

            if (!busqueda.trim()) return true;
            const q = busqueda.toLowerCase().trim();
            return (
                (c.razonSocial && c.razonSocial.toLowerCase().includes(q)) ||
                (c.ruc && c.ruc.includes(q)) ||
                (c.encargado && c.encargado.toLowerCase().includes(q)) ||
                (c.telefono && c.telefono.includes(q)) ||
                (c.distrito && c.distrito.toLowerCase().includes(q))
            );
        });
    }, [clientes, filtroTipo, busqueda]);

    const handleExportarCSV = () => {
        const lineas = [
            'ID,TipoDoc,Documento,Razon Social,Contacto,Telefono,Direccion,Distrito,Custodia,Bonificaciones,Total Pedidos,Total Facturado,Dias Inactivo',
            ...clientesFiltrados.map(
                (c) =>
                    `"${c.id}","${c.tipoDocumento || 'RUC'}","${c.ruc || ''}","${c.razonSocial}","${c.encargado || ''}","${c.telefono || ''}","${c.direccion || ''}","${c.distrito || ''}",${c.envasesCustodia || 0},${c.saldoRecargasBonificacion || 0},${c.totalPedidos || 0},${Number(c.totalComprado || 0).toFixed(2)},${c.diasInactivo || 0}`
            ),
        ];
        const blob = new Blob([lineas.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `StarLife_Clientes_B2B_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success('Archivo CSV de clientes descargado correctamente.');
    };

    if (cargandoInicial) {
        return <ClientesSkeleton />;
    }

    return (
        <div className="w-full space-y-[20px] animate-in fade-in duration-150 pb-[48px]">
            {/* Cabecera */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-[4px] border-b border-[#e2e8f0]">
                <div className="flex flex-col gap-[4px] min-w-0">
                    <h1 className="font-heading font-bold text-[22px] sm:text-[26px] leading-[34px] tracking-[-0.45px] text-[#0f172a] flex items-center gap-[10px]">
                        <img src={FIGMA_ICONS.clientesHeading} alt="" className="size-[20px] shrink-0" aria-hidden="true" />
                        <span>Directorio Comercial de Clientes B2B</span>
                    </h1>
                    <p className="text-[12px] leading-[16px] text-[#64748b] font-normal">
                        Control real de clientes B2B registrados, envases en custodia, bonificaciones e historial comercial.
                    </p>
                </div>

                <div className="flex items-center gap-[8px] shrink-0">
                    <Button
                        variant="secondary"
                        onClick={cargarClientes}
                        disabled={cargando}
                        icon={RefreshCw}
                    >
                        {cargando ? 'Actualizando…' : 'Actualizar'}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleExportarCSV}
                        disabled={clientesFiltrados.length === 0}
                        iconSrc={FIGMA_ICONS.downloadDark}
                    >
                        Exportar CSV
                    </Button>
                </div>
            </div>

            {/* Franja de Métricas B2B Reales */}
            <ClientesMetricsStrip clientes={clientes} />

            {/* Barra de Búsqueda Predictiva y Filtros */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="relative w-full sm:w-[500px]">
                    <img
                        src={FIGMA_ICONS.search}
                        alt=""
                        className="size-[16px] absolute left-[14px] top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                    />
                    <input
                        type="text"
                        placeholder="Buscar por RUC, razón social, contacto o zona..."
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        className="w-full pl-[40px] pr-[16px] h-[36px] rounded-[6px] border border-[rgba(226,232,240,0.9)] bg-white text-[12px] text-[#0f172a] placeholder:text-[#64748b] hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1]/20 focus:outline-none shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] transition-all"
                    />
                </div>

                <div className="inline-flex h-[36px] items-center justify-start rounded-[999px] bg-[#f1f5f9] p-[4px] border border-[rgba(226,232,240,0.8)] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] gap-[4px] w-full sm:w-auto overflow-x-auto">
                    {[
                        { id: 'TODOS', label: `Todos (${clientes.length})` },
                        { id: 'CUSTODIA', label: `Con Custodia (${clientes.filter((c) => (Number(c.envasesCustodia) || 0) > 0).length})` },
                        { id: 'INACTIVOS', label: `Inactivos > 15d (${clientes.filter((c) => (Number(c.diasInactivo) || 0) > 15).length})` },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={filtroTipo === tab.id}
                            onClick={() => setFiltroTipo(tab.id)}
                            className={`inline-flex items-center justify-center whitespace-nowrap rounded-[999px] px-[12px] py-[4px] text-[12px] leading-[16px] transition-all duration-150 cursor-pointer select-none ${
                                filtroTipo === tab.id
                                    ? 'bg-white text-[#020617] font-semibold shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] border border-[rgba(226,232,240,0.8)]'
                                    : 'text-[#475569] hover:text-[#0f172a] hover:bg-white/60 font-medium border border-transparent'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Tabla Real de Clientes B2B */}
            <div className="border border-[#dce5ef] rounded-[12px] bg-white overflow-hidden shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[12px] leading-[16px] font-bold uppercase tracking-[0.6px] text-[#475569] h-[44px]">
                                <th className="px-[16px] py-[10px]">Razón Social / Doc.</th>
                                <th className="px-[16px] py-[10px]">Contacto / Celular</th>
                                <th className="px-[16px] py-[10px]">Ubicación</th>
                                <th className="px-[16px] py-[10px] text-center">Envases en Custodia</th>
                                <th className="px-[16px] py-[10px] text-center">Bonificaciones</th>
                                <th className="px-[16px] py-[10px] text-right">Facturado</th>
                                <th className="px-[16px] py-[10px] text-center">Último Pedido</th>
                                <th className="px-[16px] py-[10px] text-right">Acción</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e2e8f0] text-[12px] leading-[16px]">
                            {cargando ? (
                                <tr>
                                    <td colSpan={8} className="px-4 py-8 text-center text-slate-500 font-medium">
                                        Cargando clientes registrados desde la base de datos…
                                    </td>
                                </tr>
                            ) : clientesFiltrados.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="px-4 py-8 text-center text-slate-500 font-medium">
                                        {clientes.length === 0
                                            ? 'Aún no hay clientes B2B registrados en el sistema.'
                                            : 'No se encontraron clientes para este criterio de búsqueda.'}
                                    </td>
                                </tr>
                            ) : (
                                clientesFiltrados.map((cliente) => {
                                    const custodia = Number(cliente.envasesCustodia) || 0;
                                    const bonif = Number(cliente.saldoRecargasBonificacion) || 0;
                                    const isInactivo = (Number(cliente.diasInactivo) || 0) > 15;

                                    return (
                                        <tr
                                            key={cliente.id}
                                            onClick={() => setClienteSeleccionado(cliente)}
                                            className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                                        >
                                            <td className="px-4 py-3">
                                                <span className="font-semibold text-slate-900 block text-sm">
                                                    {cliente.razonSocial}
                                                </span>
                                                <span className="text-slate-500 font-sans font-semibold tabular-nums text-xs">
                                                    {cliente.tipoDocumento || 'RUC'}: {cliente.ruc || '—'}
                                                </span>
                                            </td>

                                            <td className="px-4 py-3">
                                                <span className="font-medium text-slate-800 block text-xs">
                                                    {cliente.encargado || 'Titular'}
                                                </span>
                                                <span className="text-slate-500 font-sans font-semibold tabular-nums text-xs">
                                                    {cliente.telefono || 'Sin celular'}
                                                </span>
                                            </td>

                                            <td className="px-4 py-3 max-w-[180px] truncate text-slate-600">
                                                <span>{cliente.direccion}</span>
                                                <span className="text-slate-400 block text-xs">{cliente.distrito}</span>
                                            </td>

                                            <td className="px-4 py-3 text-center">
                                                <StatusBadge variant={custodia > 0 ? 'warning' : 'outline'}>
                                                    {custodia} bid.
                                                </StatusBadge>
                                            </td>

                                            <td className="px-4 py-3 text-center font-sans font-semibold tabular-nums text-[#0369a1]">
                                                {bonif} rec.
                                            </td>

                                            <td className="px-4 py-3 text-right font-sans font-semibold tabular-nums text-sm text-slate-900">
                                                {formatearSoles(cliente.totalComprado || 0)}
                                                <span className="block text-[11px] font-normal text-slate-500">
                                                    {cliente.totalPedidos || 0} ped.
                                                </span>
                                            </td>

                                            <td className="px-4 py-3 text-center">
                                                <span className="block text-slate-700">{cliente.ultimoPedidoFecha}</span>
                                                {isInactivo && (
                                                    <span className="text-[#be123c] font-semibold text-[12px] leading-[16px] inline-flex items-center gap-[4px] mt-[2px]">
                                                        <img src={FIGMA_ICONS.inactiveRose} alt="" className="size-[12px] shrink-0" aria-hidden="true" />
                                                        {cliente.diasInactivo} días sin pedir
                                                    </span>
                                                )}
                                            </td>

                                            <td className="px-[16px] py-[12px] text-right" onClick={(e) => e.stopPropagation()}>
                                                <Button
                                                    variant="secondary"
                                                    onClick={() => setClienteSeleccionado(cliente)}
                                                >
                                                    <span className="inline-flex items-center gap-[6px]">
                                                        <span>Ver ficha</span>
                                                        <img src={FIGMA_ICONS.chevronRight14} alt="" className="size-[14px] shrink-0" aria-hidden="true" />
                                                    </span>
                                                </Button>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Ficha Lateral Deslizante */}
            <FichaClienteFlyout
                cliente={clienteSeleccionado}
                onClose={() => setClienteSeleccionado(null)}
            />
        </div>
    );
}
