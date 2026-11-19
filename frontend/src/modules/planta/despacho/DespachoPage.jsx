import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
    Truck, 
    Plus, 
    ChevronDown, 
    ChevronUp, 
    Download, 
    Filter,
    Calendar,
    Phone
} from 'lucide-react';
import { toast } from 'sonner';
import DespachoMetricsStrip from './components/DespachoMetricsStrip';
import SubpanelLiquidacionRuta from './components/SubpanelLiquidacionRuta';
import ModalNuevaRuta from './components/ModalNuevaRuta';
import StatusBadge from '../../../components/ui/StatusBadge';
import Button from '../../../components/ui/Button';
import { formatearSoles } from '../../../utils/formatters';

const STORAGE_RUTAS_KEY = 'starlife_despacho_rutas';

const RUTAS_INICIALES = [
    {
        id: 'hr-1',
        codigo: 'HR-20261119-1',
        chofer: 'Carlos Mendoza',
        telefono: '943 120 934',
        vehiculo: 'Camioneta Toyota H2B-814',
        capacidadMax: 120,
        zona: 'Chimbote Centro y Malecón',
        bidonesCargados: 40,
        bidonesEntregados: 26,
        vaciosRecogidos: 25,
        mermas: 1,
        efectivoRecaudar: 480.00,
        pagosDigitales: 120.00,
        estado: 'EN_RUTA', // 'EN_RUTA' | 'LIQUIDADO'
        fecha: '2026-11-19',
        paradas: [
            { codigo: '#SL-1031', negocio: 'Bodega Rosita', direccion: 'Jr. Leoncio Prado 210', cantidad: 4, monto: 32.00, metodoPago: 'Efectivo', completada: true },
            { codigo: '#SL-1033', negocio: 'Restaurante Campomar', direccion: 'Malecón Grau 450', cantidad: 8, monto: 64.00, metodoPago: 'Yape', completada: true },
            { codigo: '#SL-1035', negocio: 'Cevichería El Puerto', direccion: 'Av. Costanera 112', cantidad: 6, monto: 48.00, metodoPago: 'Efectivo', completada: true },
            { codigo: '#SL-1042', negocio: 'Bodega San Pedrito', direccion: 'Av. Pardo 890', cantidad: 8, monto: 64.00, metodoPago: 'Efectivo', completada: true },
            { codigo: '#SL-1046', negocio: 'Pollería Kikiriki', direccion: 'Jr. Tumbes 340', cantidad: 6, monto: 48.00, metodoPago: 'Efectivo', completada: false },
            { codigo: '#SL-1049', negocio: 'Minimarket La Esquina', direccion: 'Av. Gálvez 512', cantidad: 8, monto: 64.00, metodoPago: 'Efectivo', completada: false }
        ]
    },
    {
        id: 'hr-2',
        codigo: 'HR-20261119-2',
        chofer: 'Raúl Silva',
        telefono: '942 811 502',
        vehiculo: 'Furgón Hyundai T4K-921',
        capacidadMax: 120,
        zona: 'Nuevo Chimbote y Buenos Aires',
        bidonesCargados: 36,
        bidonesEntregados: 36,
        vaciosRecogidos: 36,
        mermas: 0,
        efectivoRecaudar: 360.00,
        pagosDigitales: 80.00,
        estado: 'LIQUIDADO',
        fecha: '2026-11-19',
        paradas: [
            { codigo: '#SL-1015', negocio: 'Bodega San Martín', direccion: 'Av. Bolognesi 456', cantidad: 20, monto: 160.00, metodoPago: 'Efectivo', completada: true },
            { codigo: '#SL-1022', negocio: 'Gimnasio Titanes', direccion: 'Urb. Buenos Aires Mz. B', cantidad: 16, monto: 128.00, metodoPago: 'Efectivo', completada: true }
        ]
    }
];

export default function DespachoPage() {
    const [rutas, setRutas] = useState(() => {
        try {
            const data = localStorage.getItem(STORAGE_RUTAS_KEY);
            return data ? JSON.parse(data) : RUTAS_INICIALES;
        } catch {
            return RUTAS_INICIALES;
        }
    });

    const [filtroEstado, setFiltroEstado] = useState('TODOS'); // 'TODOS' | 'EN_RUTA' | 'LIQUIDADO'
    const [filaExpandidaId, setFilaExpandidaId] = useState('hr-1');
    const [modalNuevaRutaOpen, setModalNuevaRutaOpen] = useState(false);

    // Persistencia reactiva
    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_RUTAS_KEY, JSON.stringify(rutas));
        } catch (e) {
            console.error('Error guardando rutas:', e);
        }
    }, [rutas]);

    const rutasFiltradas = useMemo(() => {
        if (filtroEstado === 'TODOS') return rutas;
        return rutas.filter((r) => r.estado === filtroEstado);
    }, [rutas, filtroEstado]);

    const toggleExpand = (id) => {
        setFilaExpandidaId((prev) => (prev === id ? null : id));
    };

    // Crear nueva ruta
    const handleCrearRuta = useCallback((datos) => {
        const nuevaRuta = {
            id: `hr-${Date.now()}`,
            codigo: `HR-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${rutas.length + 1}`,
            chofer: datos.chofer,
            telefono: '943 000 000',
            vehiculo: datos.vehiculo,
            capacidadMax: datos.vehiculo.includes('20') ? 20 : 120,
            zona: datos.zona,
            bidonesCargados: datos.bidonesCargados,
            bidonesEntregados: 0,
            vaciosRecogidos: 0,
            mermas: 0,
            efectivoRecaudar: datos.bidonesCargados * 8, // S/ 8 por recarga
            pagosDigitales: 0,
            estado: 'EN_RUTA',
            fecha: new Date().toISOString().slice(0, 10),
            paradas: []
        };

        setRutas((prev) => [nuevaRuta, ...prev]);
        setFilaExpandidaId(nuevaRuta.id);
        toast.success(`Hoja de ruta ${nuevaRuta.codigo} creada con ${datos.bidonesCargados} bidones.`);
        
        // Sincronización con inventario (descontar llenos cargados)
        window.dispatchEvent(new CustomEvent('starlife_inventario_despacho', {
            detail: { bidonesDespachados: datos.bidonesCargados }
        }));
    }, [rutas.length]);

    // Confirmar liquidación integral
    const handleConfirmarLiquidacion = useCallback((datos) => {
        setRutas((prev) =>
            prev.map((r) => {
                if (r.id === datos.rutaId) {
                    return {
                        ...r,
                        estado: 'LIQUIDADO',
                        efectivoRendido: datos.efectivoRendido,
                        vaciosRecogidos: datos.vaciosRecogidos,
                        mermas: datos.mermas,
                        observacionLiquidacion: datos.observacion
                    };
                }
                return r;
            })
        );

        toast.success(`Ruta liquidada. Se ingresaron ${formatearSoles(datos.efectivoRendido)} en gaveta y ${datos.vaciosRecogidos} vacíos a planta.`);

        // Disparar sincronización reactiva a Caja e Inventario
        window.dispatchEvent(new CustomEvent('starlife_caja_updated', {
            detail: { efectivoIngresado: datos.efectivoRendido }
        }));
        window.dispatchEvent(new CustomEvent('starlife_inventario_retorno', {
            detail: { vaciosRetornados: datos.vaciosRecogidos, mermas: datos.mermas }
        }));
    }, []);

    const handleDescargarHojaRuta = (ruta) => {
        toast.info(`Descargando manifiesto de ruta ${ruta.codigo} en formato imprimible...`);
    };

    return (
        <div className="max-w-7xl mx-auto space-y-5 animate-in fade-in duration-150 pb-12">
            {/* Cabecera de la Sección y Botón Primario */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-slate-200">
                <div>
                    <h1 className="text-lg font-bold text-slate-900 tracking-tight font-heading flex items-center gap-2">
                        <Truck className="w-5 h-5 text-sky-700" />
                        <span>Despacho y Control de Rutas en Vivo</span>
                    </h1>
                    <p className="text-xs text-slate-500 font-normal">
                        Monitoreo de unidades, carga de bidones y liquidación simultánea al retorno.
                    </p>
                </div>

                <div className="flex items-center gap-2.5">
                    <Button
                        variant="primary"
                        onClick={() => setModalNuevaRutaOpen(true)}
                        icon={Plus}
                    >
                        Asignar nueva ruta
                    </Button>
                </div>
            </div>

            {/* Franja Compacta de Métricas Planas */}
            <DespachoMetricsStrip rutas={rutas} />

            {/* Filtros de Estado */}
            <div className="flex items-center justify-between gap-3 p-3 bg-white border border-slate-200 rounded-lg shadow-2xs">
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <Filter className="w-3.5 h-3.5 text-slate-400 mr-1" />
                    {[
                        { id: 'TODOS', label: `Todos (${rutas.length})` },
                        { id: 'EN_RUTA', label: `En Ruta (${rutas.filter(r => r.estado === 'EN_RUTA').length})` },
                        { id: 'LIQUIDADO', label: `Liquidadas (${rutas.filter(r => r.estado === 'LIQUIDADO').length})` }
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setFiltroEstado(tab.id)}
                            className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                                filtroEstado === tab.id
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
                    <span>Jornada: Hoy 19 Nov 2026</span>
                </div>
            </div>

            {/* Tabla Densa de Unidades con Subpanel Expandible */}
            <div className="border border-slate-200 rounded-lg bg-white overflow-hidden shadow-2xs">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-600">
                                <th className="px-3 py-2.5 w-10 text-center">Exp.</th>
                                <th className="px-4 py-2.5">Vehículo / Capacidad</th>
                                <th className="px-4 py-2.5">Conductor</th>
                                <th className="px-4 py-2.5">Hoja de Ruta</th>
                                <th className="px-4 py-2.5">Avance Entregas</th>
                                <th className="px-4 py-2.5 text-right">Por Rendir</th>
                                <th className="px-4 py-2.5 text-center">Estado</th>
                                <th className="px-4 py-2.5 text-right">Acción</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 text-xs">
                            {rutasFiltradas.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="px-4 py-8 text-center text-slate-500 font-medium">
                                        No hay hojas de ruta registradas para este filtro.
                                    </td>
                                </tr>
                            ) : (
                                rutasFiltradas.map((ruta) => {
                                    const isExpanded = filaExpandidaId === ruta.id;
                                    const isLiquidado = ruta.estado === 'LIQUIDADO';
                                    const totalParadas = ruta.paradas?.length || 1;
                                    const completadas = ruta.paradas?.filter((p) => p.completada).length || 0;
                                    const porcentaje = Math.round((completadas / totalParadas) * 100);

                                    return (
                                        <React.Fragment key={ruta.id}>
                                            <tr 
                                                onClick={() => toggleExpand(ruta.id)}
                                                className={`transition-colors cursor-pointer select-none ${
                                                    isExpanded ? 'bg-sky-50/70 font-medium' : 'hover:bg-slate-50/80'
                                                }`}
                                            >
                                                {/* Botón Expansor */}
                                                <td className="px-3 py-3 text-center">
                                                    <button 
                                                        type="button" 
                                                        aria-label={isExpanded ? "Colapsar fila" : "Expandir fila"}
                                                        className="w-6 h-6 rounded-md hover:bg-slate-200/60 flex items-center justify-center text-slate-500 transition-transform"
                                                    >
                                                        {isExpanded ? (
                                                            <ChevronUp className="w-4 h-4 text-sky-700" />
                                                        ) : (
                                                            <ChevronDown className="w-4 h-4" />
                                                        )}
                                                    </button>
                                                </td>

                                                {/* Vehículo */}
                                                <td className="px-4 py-3">
                                                    <span className="font-semibold text-slate-900 block text-sm">
                                                        {ruta.vehiculo}
                                                    </span>
                                                    <span className="text-slate-500 text-xs">
                                                        Carga: {ruta.bidonesCargados} / {ruta.capacidadMax || 120} bidones
                                                    </span>
                                                </td>

                                                {/* Conductor */}
                                                <td className="px-4 py-3">
                                                    <span className="font-medium text-slate-800 block text-xs">
                                                        {ruta.chofer}
                                                    </span>
                                                    <span className="text-slate-500 flex items-center gap-1 text-xs">
                                                        <Phone className="w-3 h-3" />
                                                        {ruta.telefono}
                                                    </span>
                                                </td>

                                                {/* Hoja de Ruta */}
                                                <td className="px-4 py-3">
                                                    <span className="font-semibold text-slate-900 block text-xs">
                                                        {ruta.codigo}
                                                    </span>
                                                    <span className="text-slate-500 text-xs truncate max-w-[150px] block">
                                                        {ruta.zona}
                                                    </span>
                                                </td>

                                                {/* Avance */}
                                                <td className="px-4 py-3 min-w-[140px]">
                                                    <div className="flex items-center justify-between text-xs mb-1">
                                                        <span className="font-sans font-semibold text-slate-900 tabular-nums">
                                                            {completadas}/{totalParadas} paradas
                                                        </span>
                                                        <span className="font-sans font-semibold text-slate-600 tabular-nums">
                                                            {porcentaje}%
                                                        </span>
                                                    </div>
                                                    <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                                                        <div 
                                                            className={`h-full transition-all duration-140 ${
                                                                isLiquidado ? 'bg-emerald-600' : 'bg-sky-700'
                                                            }`} 
                                                            style={{ width: `${porcentaje}%` }} 
                                                        />
                                                    </div>
                                                </td>

                                                {/* Cobrado / Por Rendir */}
                                                <td className="px-4 py-3 text-right font-sans font-semibold text-slate-900 tabular-nums text-sm">
                                                    {formatearSoles(ruta.efectivoRecaudar || 0)}
                                                </td>

                                                {/* Estado */}
                                                <td className="px-4 py-3 text-center">
                                                    <StatusBadge variant={isLiquidado ? 'success' : 'warning'}>
                                                        {isLiquidado ? 'Liquidado' : 'En ruta'}
                                                    </StatusBadge>
                                                </td>

                                                {/* Acción */}
                                                <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDescargarHojaRuta(ruta)}
                                                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
                                                            title="Descargar manifiesto"
                                                        >
                                                            <Download className="w-4 h-4" />
                                                        </button>

                                                        {isLiquidado ? (
                                                            <Button
                                                                variant="secondary"
                                                                onClick={() => toggleExpand(ruta.id)}
                                                                className="text-xs py-1 px-2.5"
                                                            >
                                                                Ver detalle
                                                            </Button>
                                                        ) : (
                                                            <Button
                                                                variant="primary"
                                                                onClick={() => toggleExpand(ruta.id)}
                                                                className="text-xs py-1 px-2.5"
                                                            >
                                                                Liquidar
                                                            </Button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>

                                            {/* Subpanel Expandido de Rendición Integral */}
                                            {isExpanded && (
                                                <tr>
                                                    <td colSpan={8} className="p-0">
                                                        <SubpanelLiquidacionRuta
                                                            ruta={ruta}
                                                            onConfirmarLiquidacion={handleConfirmarLiquidacion}
                                                        />
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal de Nueva Hoja de Ruta */}
            <ModalNuevaRuta
                isOpen={modalNuevaRutaOpen}
                onClose={() => setModalNuevaRutaOpen(false)}
                onCrearRuta={handleCrearRuta}
            />
        </div>
    );
}
