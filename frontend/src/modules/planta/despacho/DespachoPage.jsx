import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { RefreshCw, AlertTriangle, Eye } from 'lucide-react';
import DespachoMetricsStrip from './components/DespachoMetricsStrip';
import SubpanelLiquidacionRuta from './components/SubpanelLiquidacionRuta';
import ModalNuevaRuta from './components/ModalNuevaRuta';
import StatusBadge from '../../../components/ui/StatusBadge';
import Button from '../../../components/ui/Button';
import { formatearSoles, formatearFechaCorta } from '../../../utils/formatters';
import { FIGMA_ICONS } from '../../../assets/figma';
import { useAuth } from '../../../context/AuthContext';
import { getDespachoContextoApi, crearRutaDespachoApi } from '../../../api/logistica.api';
import { liquidarRutaApi } from '../../../api/caja.api';
import { normalizarRutaDespacho } from './utils/despachoHelpers';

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
        estado: 'EN_RUTA',
        fecha: '2026-11-19',
        paradas: [
            { codigo: '#SL-1031', negocio: 'Bodega Rosita', direccion: 'Jr. Leoncio Prado 210', cantidad: 4, monto: 48.00, metodoPago: 'Efectivo', completada: true },
            { codigo: '#SL-1033', negocio: 'Restaurante Campomar', direccion: 'Malecón Grau 450', cantidad: 8, monto: 96.00, metodoPago: 'Yape', completada: true },
            { codigo: '#SL-1035', negocio: 'Cevichería El Puerto', direccion: 'Av. Costanera 112', cantidad: 6, monto: 72.00, metodoPago: 'Efectivo', completada: true },
            { codigo: '#SL-1042', negocio: 'Bodega San Pedrito', direccion: 'Av. Pardo 890', cantidad: 8, monto: 96.00, metodoPago: 'Efectivo', completada: true },
            { codigo: '#SL-1046', negocio: 'Pollería Kikiriki', direccion: 'Jr. Tumbes 340', cantidad: 6, monto: 72.00, metodoPago: 'Efectivo', completada: false },
            { codigo: '#SL-1049', negocio: 'Minimarket La Esquina', direccion: 'Av. Gálvez 512', cantidad: 8, monto: 96.00, metodoPago: 'Efectivo', completada: false }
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
        efectivoRecaudar: 432.00,
        pagosDigitales: 80.00,
        estado: 'LIQUIDADO',
        fecha: '2026-11-19',
        paradas: [
            { codigo: '#SL-1015', negocio: 'Bodega San Martín', direccion: 'Av. Bolognesi 456', cantidad: 20, monto: 240.00, metodoPago: 'Efectivo', completada: true },
            { codigo: '#SL-1022', negocio: 'Gimnasio Titanes', direccion: 'Urb. Buenos Aires Mz. B', cantidad: 16, monto: 192.00, metodoPago: 'Efectivo', completada: true }
        ]
    }
];

function leerRutasPreviewLocal() {
    try {
        const data = localStorage.getItem(STORAGE_RUTAS_KEY);
        return data ? JSON.parse(data) : RUTAS_INICIALES;
    } catch {
        return RUTAS_INICIALES;
    }
}

export default function DespachoPage() {
    const { token, user, loading: authLoading } = useAuth();
    const rolUsuario = user?.rol?.nombre_rol || user?.rol || '';
    const tieneRolDespacho = Boolean(token && ['ADMINISTRADOR', 'SUPERVISOR_PLANTA', 'CAJERO'].includes(rolUsuario));
    const sesionSinPermiso = Boolean(token && !tieneRolDespacho);

    const [rutasLocal, setRutasLocal] = useState(leerRutasPreviewLocal);
    const [contextoBackend, setContextoBackend] = useState({
        fechaHoyPeru: '',
        vehiculos: [],
        choferes: [],
        pedidosDisponibles: [],
        rutas: [],
    });
    const [cargandoBackend, setCargandoBackend] = useState(false);
    const [errorBackend, setErrorBackend] = useState(null);
    const [guardandoRuta, setGuardandoRuta] = useState(false);
    const operacionActivaRef = useRef(false);

    const [filtroEstado, setFiltroEstado] = useState('TODOS');
    const [filaExpandidaId, setFilaExpandidaId] = useState(null);
    const [modalNuevaRutaOpen, setModalNuevaRutaOpen] = useState(false);

    const cargarDespachoBackend = useCallback(async () => {
        if (!token || !tieneRolDespacho) return;
        setCargandoBackend(true);
        setErrorBackend(null);
        try {
            const resp = await getDespachoContextoApi(token);
            const data = resp?.data || {};
            const listaRutas = Array.isArray(data.rutas) ? data.rutas : [];
            setContextoBackend({
                fechaHoyPeru: data.fechaHoyPeru || '',
                vehiculos: Array.isArray(data.vehiculos) ? data.vehiculos : [],
                choferes: Array.isArray(data.choferes) ? data.choferes : [],
                pedidosDisponibles: Array.isArray(data.pedidosDisponibles) ? data.pedidosDisponibles : [],
                rutas: listaRutas,
            });
            setFilaExpandidaId((prev) =>
                prev && listaRutas.some((r) => r.idHojaRuta === prev) ? prev : listaRutas[0]?.idHojaRuta || null
            );
        } catch (err) {
            setErrorBackend(err?.message || 'No se pudo cargar el contexto real de Despacho.');
        } finally {
            setCargandoBackend(false);
        }
    }, [token, tieneRolDespacho]);

    useEffect(() => {
        if (authLoading) return;
        if (tieneRolDespacho) {
            cargarDespachoBackend();
        } else if (!token) {
            setFilaExpandidaId((prev) => prev ?? rutasLocal[0]?.id ?? null);
        }
    }, [authLoading, tieneRolDespacho, token, cargarDespachoBackend]);

    // Persistir localStorage SOLO en modo vista previa local (sin sesión conectada); nunca sobrescribir al autenticar
    useEffect(() => {
        if (authLoading || token) return;
        try {
            localStorage.setItem(STORAGE_RUTAS_KEY, JSON.stringify(rutasLocal));
        } catch (e) {
            console.error('Error guardando rutas en vista previa:', e);
        }
    }, [rutasLocal, authLoading, token]);

    const rutasActivas = useMemo(() => {
        const fuente = tieneRolDespacho
            ? contextoBackend.rutas
            : token
              ? []
              : rutasLocal;
        return fuente.map(normalizarRutaDespacho).filter(Boolean);
    }, [tieneRolDespacho, token, contextoBackend.rutas, rutasLocal]);

    const rutasFiltradas = useMemo(() => {
        if (filtroEstado === 'TODOS') return rutasActivas;
        return rutasActivas.filter((r) => r.estadoOficial === filtroEstado);
    }, [rutasActivas, filtroEstado]);

    const tabsFiltro = useMemo(() => {
        const conteo = (estado) => rutasActivas.filter((r) => r.estadoOficial === estado).length;
        return [
            { id: 'TODOS', label: `Todos (${rutasActivas.length})` },
            { id: 'Planificada', label: `Planificadas (${conteo('Planificada')})` },
            { id: 'En Despacho', label: `En Despacho (${conteo('En Despacho')})` },
            { id: 'Completada', label: `Completadas (${conteo('Completada')})` },
            { id: 'Liquidada', label: `Liquidadas (${conteo('Liquidada')})` },
        ];
    }, [rutasActivas]);

    const toggleExpand = (id) => {
        setFilaExpandidaId((prev) => (prev === id ? null : id));
    };

    const handleCrearRuta = useCallback(
        async (datos) => {
            if (tieneRolDespacho) {
                if (operacionActivaRef.current) return;
                operacionActivaRef.current = true;
                setGuardandoRuta(true);
                try {
                    const resp = await crearRutaDespachoApi(token, datos);
                    const nuevaRuta = resp?.data;
                    toast.success(resp?.message || `Hoja de ruta ${nuevaRuta?.codigoRuta || ''} planificada.`);
                    window.dispatchEvent(new CustomEvent('starlife_caja_updated', { detail: { origen: 'despacho' } }));
                    await cargarDespachoBackend();
                    if (nuevaRuta?.idHojaRuta) {
                        setFilaExpandidaId(nuevaRuta.idHojaRuta);
                    }
                } finally {
                    operacionActivaRef.current = false;
                    setGuardandoRuta(false);
                }
                return;
            }

            if (token) return;

            const nuevaRuta = {
                id: `hr-${Date.now()}`,
                codigo: `HR-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${rutasLocal.length + 1}`,
                chofer: datos.chofer,
                telefono: '943 000 000',
                vehiculo: datos.vehiculo,
                capacidadMax:
                    datos.vehiculo.toLowerCase().includes('moto') ||
                    datos.vehiculo.toLowerCase().includes('wanxin') ||
                    /Cap:\s*20\b/.test(datos.vehiculo)
                        ? 20
                        : 120,
                zona: datos.zona,
                bidonesCargados: datos.bidonesCargados,
                bidonesEntregados: 0,
                vaciosRecogidos: 0,
                mermas: 0,
                efectivoRecaudar: datos.bidonesCargados * 12,
                pagosDigitales: 0,
                estado: 'EN_RUTA',
                fecha: new Date().toISOString().slice(0, 10),
                paradas: [],
            };

            setRutasLocal((prev) => [nuevaRuta, ...prev]);
            setFilaExpandidaId(nuevaRuta.id);
            toast.success(`Vista previa: Hoja de ruta ${nuevaRuta.codigo} creada con ${datos.bidonesCargados} bidones.`);
        },
        [tieneRolDespacho, token, cargarDespachoBackend, rutasLocal.length]
    );

    const handleConfirmarLiquidacion = useCallback(
        async (datos) => {
            if (tieneRolDespacho && token) {
                if (operacionActivaRef.current) return;
                operacionActivaRef.current = true;
                setGuardandoRuta(true);
                try {
                    const resp = await liquidarRutaApi(token, datos.rutaId, datos.payload);
                    toast.success('Ruta liquidada correctamente en Caja e Inventario.');
                    window.dispatchEvent(new CustomEvent('starlife_caja_updated', { detail: { origen: 'despacho' } }));
                    await cargarDespachoBackend();
                    return resp;
                } catch (err) {
                    toast.error(err?.message || 'No se pudo liquidar la ruta.');
                } finally {
                    operacionActivaRef.current = false;
                    setGuardandoRuta(false);
                }
                return;
            }
            if (token) return;
            setRutasLocal((prev) =>
                prev.map((r) => {
                    if (r.id === datos.rutaId) {
                        return {
                            ...r,
                            estado: 'LIQUIDADO',
                            efectivoRendido: datos.efectivoRendido,
                            vaciosRecogidos: datos.vaciosRecogidos,
                            mermas: datos.mermas,
                            observacionLiquidacion: datos.observacion,
                        };
                    }
                    return r;
                })
            );

            toast.success(
                `Vista previa: Ruta liquidada localmente (${formatearSoles(datos.efectivoRendido)} y ${datos.vaciosRecogidos} vacíos).`
            );
        },
        [tieneRolDespacho, token, cargarDespachoBackend]
    );

    const handleDescargarHojaRuta = (ruta) => {
        toast.info(`Manifiesto ${ruta.codigo}: revisa el detalle expandido de paradas y totales en esta vista.`);
    };

    const etiquetaFechaJornada = tieneRolDespacho && contextoBackend.fechaHoyPeru
        ? `Jornada: ${formatearFechaCorta(`${contextoBackend.fechaHoyPeru}T12:00:00`)}`
        : 'Vista previa local';

    return (
        <div className="w-full space-y-[20px] animate-in fade-in duration-150 pb-[48px]">
            {/* Cabecera de la Sección */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-[4px] border-b border-[#e2e8f0]">
                <div className="flex flex-col gap-[4px] min-w-0">
                    <h1 className="font-heading font-bold text-[22px] sm:text-[26px] leading-[34px] tracking-[-0.45px] text-[#0f172a] flex items-center gap-[10px]">
                        <img src={FIGMA_ICONS.despachoHeading} alt="" className="size-[20px] shrink-0" aria-hidden="true" />
                        <span>Despacho y Control de Rutas</span>
                    </h1>
                    <p className="text-[12px] leading-[16px] text-[#64748b] font-normal">
                        Programación de unidades, asignación de pedidos pendientes y seguimiento de avance desde campo.
                    </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    {tieneRolDespacho && (
                        <Button
                            variant="secondary"
                            onClick={cargarDespachoBackend}
                            disabled={cargandoBackend}
                        >
                            <RefreshCw className={`size-3.5 mr-1.5 inline ${cargandoBackend ? 'animate-spin' : ''}`} aria-hidden="true" />
                            <span>Actualizar</span>
                        </Button>
                    )}
                    <Button
                        variant="primary"
                        onClick={() => setModalNuevaRutaOpen(true)}
                        iconSrc={FIGMA_ICONS.plusWhite}
                        disabled={sesionSinPermiso || guardandoRuta}
                    >
                        Asignar nueva ruta
                    </Button>
                </div>
            </div>

            {!token && !authLoading && (
                <div
                    role="status"
                    className="bg-amber-50 border border-amber-200 rounded-[12px] p-3 text-xs text-amber-950 flex items-start gap-2"
                >
                    <Eye className="size-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
                    <span>
                        <strong>Modo Vista Previa Local:</strong> Estás viendo datos locales del navegador porque no hay sesión de Planta conectada. No se realizan escrituras en base de datos ni se suben cambios locales.
                    </span>
                </div>
            )}

            {sesionSinPermiso && (
                <div
                    role="alert"
                    className="bg-rose-50 border border-rose-200 rounded-[12px] p-3 text-xs text-rose-900 flex items-start gap-2"
                >
                    <AlertTriangle className="size-4 shrink-0 mt-0.5 text-rose-700" aria-hidden="true" />
                    <span>
                        Tu sesión actual (rol <strong>{rolUsuario || 'invitado'}</strong>) no tiene permisos para despachar rutas en Planta. Se requiere rol <strong>ADMINISTRADOR</strong> o <strong>SUPERVISOR_PLANTA</strong>.
                    </span>
                </div>
            )}

            {errorBackend && (
                <div
                    role="alert"
                    className="bg-rose-50 border border-rose-200 rounded-[12px] p-3 text-xs text-rose-900 flex flex-wrap items-center justify-between gap-2"
                >
                    <div className="flex items-start gap-2">
                        <AlertTriangle className="size-4 shrink-0 mt-0.5 text-rose-700" aria-hidden="true" />
                        <span>{errorBackend}</span>
                    </div>
                    <Button variant="secondary" onClick={cargarDespachoBackend}>
                        Reintentar
                    </Button>
                </div>
            )}

            {/* Franja KPI */}
            <DespachoMetricsStrip rutas={rutasActivas} />

            {/* Barra de Filtros estilo píldora */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="inline-flex flex-wrap items-center justify-start rounded-[16px] sm:rounded-[999px] bg-[#f1f5f9] p-[4px] border border-[rgba(226,232,240,0.8)] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] gap-[4px] self-start">
                    {tabsFiltro.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={filtroEstado === tab.id}
                            onClick={() => setFiltroEstado(tab.id)}
                            className={`inline-flex items-center justify-center whitespace-nowrap rounded-[999px] px-[12px] py-[4px] text-[12px] leading-[16px] transition-all duration-150 cursor-pointer select-none ${
                                filtroEstado === tab.id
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
                    <span className="font-medium">{etiquetaFechaJornada}</span>
                </div>
            </div>

            {/* Tabla de Unidades con Subpanel Expandible */}
            <div className="border border-[#dce5ef] rounded-[12px] bg-white overflow-hidden shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[12px] leading-[16px] font-bold uppercase tracking-[0.6px] text-[#475569] h-[44px]">
                                <th className="px-[12px] py-[10px] w-[52px] text-center">Exp.</th>
                                <th className="px-[16px] py-[10px]">Vehículo / Capacidad</th>
                                <th className="px-[16px] py-[10px]">Chofer</th>
                                <th className="px-[16px] py-[10px]">Hoja de Ruta</th>
                                <th className="px-[16px] py-[10px]">Avance Entregas</th>
                                <th className="px-[16px] py-[10px] text-right">Efectivo</th>
                                <th className="px-[16px] py-[10px] text-center">Estado</th>
                                <th className="px-[16px] py-[10px] text-right">Acción</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e2e8f0]">
                            {cargandoBackend && rutasFiltradas.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="px-4 py-8 text-center text-slate-500 font-medium text-xs">
                                        Cargando rutas desde el servidor...
                                    </td>
                                </tr>
                            ) : rutasFiltradas.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="px-4 py-8 text-center text-slate-500 font-medium text-xs">
                                        No hay hojas de ruta registradas para este filtro.
                                    </td>
                                </tr>
                            ) : (
                                rutasFiltradas.map((ruta) => {
                                    const isExpanded = filaExpandidaId === ruta.id;
                                    const totalParadas = ruta.totalParadas || 0;
                                    const atendidas = ruta.paradasAtendidas || 0;
                                    const porcentaje = totalParadas > 0 ? Math.round((atendidas / totalParadas) * 100) : 0;
                                    const meta = ruta.estadoMeta;

                                    return (
                                        <React.Fragment key={ruta.id}>
                                            <tr
                                                onClick={() => toggleExpand(ruta.id)}
                                                className={`h-[92px] transition-colors cursor-pointer select-none ${
                                                    isExpanded ? 'bg-[rgba(240,249,255,0.7)]' : 'hover:bg-slate-50/80 bg-white'
                                                }`}
                                            >
                                                <td className="px-[12px] py-[12px] text-center">
                                                    <button
                                                        type="button"
                                                        aria-label={isExpanded ? 'Colapsar fila' : 'Expandir fila'}
                                                        className="size-[24px] rounded-[6px] hover:bg-slate-200/60 inline-flex items-center justify-center transition-transform cursor-pointer"
                                                    >
                                                        <img
                                                            src={isExpanded ? FIGMA_ICONS.chevronUpBlue : FIGMA_ICONS.chevronDownSlate}
                                                            alt=""
                                                            className="size-[16px]"
                                                            aria-hidden="true"
                                                        />
                                                    </button>
                                                </td>

                                                <td className="px-[16px] py-[12px]">
                                                    <span className="font-semibold text-[#0f172a] block text-[14px] leading-[20px]">
                                                        {ruta.vehiculo}
                                                    </span>
                                                    <span className="text-[12px] leading-[18px] block font-medium text-[#64748b] tabular-nums">
                                                        Carga: {ruta.bidonesCargados} / {ruta.capacidadMax || 0} bidones
                                                    </span>
                                                </td>

                                                <td className="px-[16px] py-[12px]">
                                                    <span className="font-medium text-[#1e293b] block text-[14px] leading-[20px]">
                                                        {ruta.chofer}
                                                    </span>
                                                    <span className="text-[#64748b] flex items-center gap-[4px] text-[12px] leading-[16px]">
                                                        <img src={FIGMA_ICONS.phone12} alt="" className="size-[12px] shrink-0" aria-hidden="true" />
                                                        <span>{ruta.telefono}</span>
                                                    </span>
                                                </td>

                                                <td className="px-[16px] py-[12px]">
                                                    <span className="font-semibold text-[#0f172a] block text-[14px] leading-[20px]">
                                                        {ruta.codigo}
                                                    </span>
                                                    <span className="text-[#64748b] text-[12px] leading-[16px] max-w-[170px] block truncate">
                                                        {ruta.zona}{ruta.fecha ? ` · ${ruta.fecha}` : ''}
                                                    </span>
                                                </td>

                                                <td className="px-[16px] py-[12px] min-w-[172px]">
                                                    <div className="flex items-center justify-between mb-[4px]">
                                                        <span className="font-sans font-semibold text-[#0f172a] tabular-nums text-[14px] leading-[20px]">
                                                            {atendidas}/{totalParadas} paradas
                                                        </span>
                                                        <span className="font-sans font-semibold text-[#475569] tabular-nums text-[12px] leading-[16px]">
                                                            {porcentaje}%
                                                        </span>
                                                    </div>
                                                    <div className="w-full bg-[#e2e8f0] h-[6px] rounded-[9999px] overflow-hidden">
                                                        <div
                                                            className={`h-full transition-all duration-140 ${
                                                                ruta.estadoOficial === 'Liquidada' ? 'bg-[#059669]' : 'bg-[#0369a1]'
                                                            }`}
                                                            style={{ width: `${porcentaje}%` }}
                                                        />
                                                    </div>
                                                </td>

                                                <td className="px-[16px] py-[12px] text-right font-sans font-semibold text-[#0f172a] tabular-nums text-[16px] leading-[24px] whitespace-nowrap">
                                                    {formatearSoles(ruta.efectivoRecaudar || 0)}
                                                </td>

                                                <td className="px-[16px] py-[12px] text-center">
                                                    <StatusBadge
                                                        variant={meta.badgeVariant}
                                                        className="text-[13px] leading-[20px]"
                                                    >
                                                        {meta.label}
                                                    </StatusBadge>
                                                </td>

                                                <td className="px-[16px] py-[12px] text-right" onClick={(e) => e.stopPropagation()}>
                                                    <div className="flex items-center justify-end gap-[6px]">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDescargarHojaRuta(ruta)}
                                                            className="p-[6px] rounded-[8px] text-[#64748b] hover:bg-slate-100 transition cursor-pointer"
                                                            title="Ver información de manifiesto"
                                                        >
                                                            <img src={FIGMA_ICONS.downloadSlate} alt="" className="size-[16px]" aria-hidden="true" />
                                                        </button>

                                                        <Button
                                                            variant={ruta.estadoOficial === 'En Despacho' || ruta.estadoOficial === 'Completada' ? 'primary' : 'secondary'}
                                                            onClick={() => toggleExpand(ruta.id)}
                                                        >
                                                            {meta.accionLabel}
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>

                                            {isExpanded && (
                                                <tr>
                                                    <td colSpan={8} className="p-0 border-t border-[#e2e8f0]">
                                                        <SubpanelLiquidacionRuta
                                                            ruta={ruta}
                                                            guardando={guardandoRuta}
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

            <ModalNuevaRuta
                isOpen={modalNuevaRutaOpen}
                onClose={() => setModalNuevaRutaOpen(false)}
                onCrearRuta={handleCrearRuta}
                modoBackend={tieneRolDespacho}
                vehiculos={contextoBackend.vehiculos}
                choferes={contextoBackend.choferes}
                pedidosDisponibles={contextoBackend.pedidosDisponibles}
                fechaHoyPeru={contextoBackend.fechaHoyPeru}
                guardando={guardandoRuta}
            />
        </div>
    );
}
