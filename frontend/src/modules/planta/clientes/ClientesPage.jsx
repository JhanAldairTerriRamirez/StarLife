import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { toast } from 'sonner';
import ClientesMetricsStrip from './components/ClientesMetricsStrip';
import FichaClienteFlyout from './components/FichaClienteFlyout';
import ModalNuevoCliente from './components/ModalNuevoCliente';
import StatusBadge from '../../../components/ui/StatusBadge';
import Button from '../../../components/ui/Button';
import { formatearConteo, formatearSoles } from '../../../utils/formatters';
import { FIGMA_ICONS } from '../../../assets/figma';

const STORAGE_CLIENTES_KEY = 'starlife_clientes_b2b';

const CLIENTES_INICIALES = [
    {
        id: 'cli-001',
        ruc: '20601849201',
        razonSocial: 'Bodega San Martín',
        encargado: 'Carlos Ramírez',
        telefono: '942 909 367',
        direccion: 'Av. Bolognesi 456',
        distrito: 'Chimbote',
        envasesCustodia: 28,
        cupoMaximo: 30, // 93% -> Alerta
        saldoDeudor: 120.00,
        ultimoPedidoFecha: 'Hoy 10:55',
        diasInactivo: 0,
        historialPedidos: [
            { codigo: '#SL-7010', fecha: 'Hoy 10:55', cantidad: 5, total: 60.00, estado: 'Entregado' },
            { codigo: '#SL-4407', fecha: '19 sep 2026', cantidad: 8, total: 96.00, estado: 'Entregado' },
            { codigo: '#SL-1048', fecha: '12 sep 2026', cantidad: 15, total: 180.00, estado: 'Entregado' }
        ]
    },
    {
        id: 'cli-002',
        ruc: '20604918234',
        razonSocial: 'Restaurante Campomar S.A.C.',
        encargado: 'Lucía Benites',
        telefono: '943 112 405',
        direccion: 'Malecón Grau 450',
        distrito: 'Chimbote',
        envasesCustodia: 32,
        cupoMaximo: 30, // 106% -> Excedido
        saldoDeudor: 96.00,
        ultimoPedidoFecha: '18 nov 2026',
        diasInactivo: 1,
        historialPedidos: [
            { codigo: '#SL-1033', fecha: '18 nov 2026', cantidad: 8, total: 96.00, estado: 'Entregado' }
        ]
    },
    {
        id: 'cli-003',
        ruc: '10419284012',
        razonSocial: 'Bodega Rosita',
        encargado: 'Rosa Milla',
        telefono: '942 556 120',
        direccion: 'Jr. Leoncio Prado 210',
        distrito: 'Chimbote',
        envasesCustodia: 14,
        cupoMaximo: 25, // 56% -> Normal
        saldoDeudor: 0.00,
        ultimoPedidoFecha: '17 nov 2026',
        diasInactivo: 2,
        historialPedidos: [
            { codigo: '#SL-1031', fecha: '17 nov 2026', cantidad: 4, total: 48.00, estado: 'Entregado' }
        ]
    },
    {
        id: 'cli-004',
        ruc: '20608920192',
        razonSocial: 'Gimnasio Titanes Fitness',
        encargado: 'Marcos Solano',
        telefono: '943 990 128',
        direccion: 'Urb. Buenos Aires Mz. B Lt. 4',
        distrito: 'Nuevo Chimbote',
        envasesCustodia: 18,
        cupoMaximo: 20, // 90% -> Alerta
        saldoDeudor: 192.00,
        ultimoPedidoFecha: '25 oct 2026',
        diasInactivo: 25, // Inactivo > 15 días
        historialPedidos: [
            { codigo: '#SL-1022', fecha: '25 oct 2026', cantidad: 16, total: 192.00, estado: 'Entregado' }
        ]
    },
    {
        id: 'cli-005',
        ruc: '10748192018',
        razonSocial: 'Panadería La Espiga Dorada',
        encargado: 'Manuel Carranza',
        telefono: '942 334 910',
        direccion: 'Av. Pacífico 890',
        distrito: 'Nuevo Chimbote',
        envasesCustodia: 8,
        cupoMaximo: 20, // 40% -> Normal
        saldoDeudor: 0.00,
        ultimoPedidoFecha: '15 oct 2026',
        diasInactivo: 35, // Inactivo > 15 días
        historialPedidos: [
            { codigo: '#SL-1008', fecha: '15 oct 2026', cantidad: 6, total: 72.00, estado: 'Entregado' }
        ]
    }
];

export default function ClientesPage() {
    const [clientes, setClientes] = useState(() => {
        try {
            const data = localStorage.getItem(STORAGE_CLIENTES_KEY);
            return data ? JSON.parse(data) : CLIENTES_INICIALES;
        } catch {
            return CLIENTES_INICIALES;
        }
    });

    const [busqueda, setBusqueda] = useState('');
    const [filtroTipo, setFiltroTipo] = useState('TODOS'); // 'TODOS' | 'ALERTA' | 'INACTIVOS'
    const [clienteSeleccionado, setClienteSeleccionado] = useState(null);
    const [modalNuevoOpen, setModalNuevoOpen] = useState(false);

    // Persistencia
    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_CLIENTES_KEY, JSON.stringify(clientes));
        } catch (e) {
            console.error('Error guardando clientes:', e);
        }
    }, [clientes]);

    // Filtrado predictivo
    const clientesFiltrados = useMemo(() => {
        return clientes.filter((c) => {
            // Filtro por tipo
            if (filtroTipo === 'ALERTA') {
                const ratio = (c.envasesCustodia || 0) / (c.cupoMaximo || 30);
                if (ratio < 0.8) return false;
            } else if (filtroTipo === 'INACTIVOS') {
                if ((c.diasInactivo || 0) <= 15) return false;
            }

            // Filtro por texto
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

    // Acción: Alta de cliente B2B
    const handleGuardarCliente = useCallback((datos) => {
        const nuevo = {
            id: `cli-${Date.now()}`,
            ...datos,
            envasesCustodia: 0,
            saldoDeudor: 0.00,
            ultimoPedidoFecha: 'Sin pedidos',
            diasInactivo: 0,
            historialPedidos: []
        };
        setClientes((prev) => [nuevo, ...prev]);
        setClienteSeleccionado(nuevo);
        toast.success(`Cliente ${datos.razonSocial} registrado exitosamente.`);
    }, []);

    // Acción: Devolución directa de envases desde Flyout
    const handleRegistrarDevolucion = useCallback((clienteId, cantidad) => {
        setClientes((prev) =>
            prev.map((c) => {
                if (c.id === clienteId) {
                    const nuevaCustodia = Math.max(0, (c.envasesCustodia || 0) - cantidad);
                    return { ...c, envasesCustodia: nuevaCustodia };
                }
                return c;
            })
        );

        // Actualizar ficha abierta
        setClienteSeleccionado((prev) => {
            if (!prev || prev.id !== clienteId) return prev;
            return { ...prev, envasesCustodia: Math.max(0, (prev.envasesCustodia || 0) - cantidad) };
        });

        // Sincronización con inventario (suma al patio de vacíos)
        window.dispatchEvent(new CustomEvent('starlife_inventario_retorno', {
            detail: { vaciosRetornados: cantidad, mermas: 0 }
        }));

        toast.success(`Se acreditaron ${cantidad} envases vacíos de vuelta al inventario de planta.`);
    }, []);

    // Exportación CSV
    const handleExportarCSV = () => {
        const lineas = [
            'ID,RUC,Razon Social,Contacto,Telefono,Direccion,Distrito,Custodia,Cupo Max,Saldo Deudor,Dias Inactivo',
            ...clientesFiltrados.map((c) => 
                `"${c.id}","${c.ruc}","${c.razonSocial}","${c.encargado}","${c.telefono}","${c.direccion}","${c.distrito}",${c.envasesCustodia},${c.cupoMaximo},${c.saldoDeudor},${c.diasInactivo}`
            )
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

    return (
        <div className="w-full space-y-[20px] animate-in fade-in duration-150 pb-[48px]">
            {/* Cabecera y Botón Primario */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-[4px] border-b border-[#e2e8f0]">
                <div className="flex flex-col gap-[4px] min-w-0">
                    <h1 className="font-heading font-bold text-[22px] sm:text-[26px] leading-[34px] tracking-[-0.45px] text-[#0f172a] flex items-center gap-[10px]">
                        <img src={FIGMA_ICONS.clientesHeading} alt="" className="size-[20px] shrink-0" aria-hidden="true" />
                        <span>Directorio Comercial de Clientes B2B</span>
                    </h1>
                    <p className="text-[12px] leading-[16px] text-[#64748b] font-normal">
                        Control de cupos de envases retornables en custodia, saldos y seguimiento comercial.
                    </p>
                </div>

                <div className="flex items-center gap-[8px] shrink-0">
                    <Button
                        variant="secondary"
                        onClick={handleExportarCSV}
                        iconSrc={FIGMA_ICONS.downloadDark}
                    >
                        Exportar CSV
                    </Button>

                    <Button
                        variant="primary"
                        onClick={() => setModalNuevoOpen(true)}
                        iconSrc={FIGMA_ICONS.plusWhite}
                    >
                        Nuevo cliente B2B
                    </Button>
                </div>
            </div>

            {/* Franja de Métricas B2B */}
            <ClientesMetricsStrip clientes={clientes} />

            {/* Barra de Búsqueda Predictiva y Filtros estilo Figma */}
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
                        placeholder="Buscar por RUC, razón social, contacto o zona... (/)"
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        className="w-full pl-[40px] pr-[16px] h-[36px] rounded-[6px] border border-[rgba(226,232,240,0.9)] bg-white text-[12px] text-[#0f172a] placeholder:text-[#64748b] hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1]/20 focus:outline-none shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] transition-all"
                    />
                </div>

                <div className="inline-flex h-[36px] items-center justify-start rounded-[999px] bg-[#f1f5f9] p-[4px] border border-[rgba(226,232,240,0.8)] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] gap-[4px] w-full sm:w-auto overflow-x-auto">
                    {[
                        { id: 'TODOS', label: `Todos (${clientes.length})` },
                        { id: 'ALERTA', label: `Alerta Cupo (${clientes.filter(c => (c.envasesCustodia/c.cupoMaximo) >= 0.8).length})` },
                        { id: 'INACTIVOS', label: `Inactivos > 15d (${clientes.filter(c => c.diasInactivo > 15).length})` }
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

            {/* Tabla de Clientes B2B */}
            <div className="border border-[#dce5ef] rounded-[12px] bg-white overflow-hidden shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[12px] leading-[16px] font-bold uppercase tracking-[0.6px] text-[#475569] h-[44px]">
                                <th className="px-[16px] py-[10px]">Razón Social / RUC</th>
                                <th className="px-[16px] py-[10px]">Contacto / Celular</th>
                                <th className="px-[16px] py-[10px]">Ubicación</th>
                                <th className="px-[16px] py-[10px] text-center">Custodia / Cupo (bidones)</th>
                                <th className="px-[16px] py-[10px] text-right">Saldo Deudor</th>
                                <th className="px-[16px] py-[10px] text-center">Último Pedido</th>
                                <th className="px-[16px] py-[10px] text-right">Acción</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e2e8f0] text-[12px] leading-[16px]">
                            {clientesFiltrados.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500 font-medium">
                                        No se encontraron clientes para este criterio de búsqueda.
                                    </td>
                                </tr>
                            ) : (
                                clientesFiltrados.map((cliente) => {
                                    const ratio = (cliente.envasesCustodia || 0) / (cliente.cupoMaximo || 30);
                                    const isExcedido = ratio >= 1.0;
                                    const isAlerta = ratio >= 0.8 && ratio < 1.0;
                                    const isInactivo = (cliente.diasInactivo || 0) > 15;

                                    return (
                                        <tr
                                            key={cliente.id}
                                            onClick={() => setClienteSeleccionado(cliente)}
                                            className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                                        >
                                            {/* Razón Social y RUC */}
                                            <td className="px-4 py-3">
                                                <span className="font-semibold text-slate-900 block text-sm">
                                                    {cliente.razonSocial}
                                                </span>
                                                <span className="text-slate-500 font-sans font-semibold tabular-nums text-xs">
                                                    RUC: {cliente.ruc}
                                                </span>
                                            </td>

                                            {/* Contacto */}
                                            <td className="px-4 py-3">
                                                <span className="font-medium text-slate-800 block text-xs">
                                                    {cliente.encargado}
                                                </span>
                                                <span className="text-slate-500 font-sans font-semibold tabular-nums text-xs">
                                                    {cliente.telefono}
                                                </span>
                                            </td>

                                            {/* Dirección y Distrito */}
                                            <td className="px-4 py-3 max-w-[180px] truncate text-slate-600">
                                                <span>{cliente.direccion}</span>
                                                <span className="text-slate-400 block text-xs">{cliente.distrito}</span>
                                            </td>

                                            {/* Semáforo de Custodia */}
                                            <td className="px-4 py-3 text-center">
                                                <div className="inline-flex items-center gap-1.5">
                                                    <span className="font-sans font-semibold text-slate-900 tabular-nums">
                                                        {cliente.envasesCustodia}
                                                    </span>
                                                    <span className="text-slate-400">/ {cliente.cupoMaximo}</span>
                                                    <StatusBadge 
                                                        variant={isExcedido ? 'danger' : isAlerta ? 'warning' : 'outline'}
                                                        className="ml-1"
                                                    >
                                                        {Math.round(ratio * 100)}%
                                                    </StatusBadge>
                                                </div>
                                            </td>

                                            {/* Saldo Deudor */}
                                            <td className="px-4 py-3 text-right font-sans font-semibold tabular-nums text-sm text-slate-900">
                                                {formatearSoles(cliente.saldoDeudor || 0)}
                                            </td>

                                            {/* Último Pedido */}
                                            <td className="px-4 py-3 text-center">
                                                <span className="block text-slate-700">{cliente.ultimoPedidoFecha}</span>
                                                {isInactivo && (
                                                    <span className="text-[#be123c] font-semibold text-[12px] leading-[16px] inline-flex items-center gap-[4px] mt-[2px]">
                                                        <img src={FIGMA_ICONS.inactiveRose} alt="" className="size-[12px] shrink-0" aria-hidden="true" />
                                                        {cliente.diasInactivo} días sin pedir
                                                    </span>
                                                )}
                                            </td>

                                            {/* Acción */}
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

            {/* Ficha Lateral Deslizante (Flyout Sheet de 420px) */}
            <FichaClienteFlyout
                cliente={clienteSeleccionado}
                onClose={() => setClienteSeleccionado(null)}
                onRegistrarDevolucion={handleRegistrarDevolucion}
            />

            {/* Modal de Nuevo Cliente */}
            <ModalNuevoCliente
                isOpen={modalNuevoOpen}
                onClose={() => setModalNuevoOpen(false)}
                onGuardarCliente={handleGuardarCliente}
            />
        </div>
    );
}
