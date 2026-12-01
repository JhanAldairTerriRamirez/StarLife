import React, { useState, useEffect, useMemo, useRef } from 'react';
import { AlertTriangle, ArrowUp, ArrowDown, Search, Clock } from 'lucide-react';
import ModalDialog from '../../../../components/ui/ModalDialog';
import Button from '../../../../components/ui/Button';
import { FIGMA_ICONS } from '../../../../assets/figma';
import { formatearSoles } from '../../../../utils/formatters';

const RANGOS_LLEGADA = [
    { value: '', label: 'Rango por coordinar' },
    { value: '08:00', label: '08:00 a 10:00' },
    { value: '09:00', label: '09:00 a 11:00' },
    { value: '10:00', label: '10:00 a 12:00' },
    { value: '11:00', label: '11:00 a 13:00' },
    { value: '12:00', label: '12:00 a 14:00' },
    { value: '14:00', label: '14:00 a 16:00' },
    { value: '15:00', label: '15:00 a 17:00' },
    { value: '16:00', label: '16:00 a 18:00' },
];

function pluralizar(n, singular, plural) {
    return `${n} ${n === 1 ? singular : plural}`;
}

function describirPedidoCorto(ped) {
    if (!ped) return '0 bidones';
    const recargas = Number(ped.llenosRecargas || 0);
    const nuevos = Number(ped.envasesNuevosComprados || 0);
    if (recargas > 0 && nuevos > 0) {
        return `${pluralizar(recargas, 'recarga', 'recargas')} y ${pluralizar(nuevos, 'envase nuevo', 'envases nuevos')}`;
    }
    if (nuevos > 0) {
        return pluralizar(nuevos, 'bidón nuevo', 'bidones nuevos');
    }
    return pluralizar(recargas, 'bidón', 'bidones');
}

function obtenerEtiquetaEstadoPedido(ped) {
    if (!ped) return '';
    if (ped.estadoPedido === 'Aprobado') {
        const esEfectivo = String(ped.pago?.metodoPago || '').toLowerCase().includes('efectivo');
        return esEfectivo ? 'Listo para despacho · Efectivo' : 'Pago verificado · Listo para despacho';
    }
    const esEfectivo = String(ped.pago?.metodoPago || '').toLowerCase().includes('efectivo');
    return esEfectivo ? 'Pago contra entrega' : 'Pendiente de coordinación';
}

export default function ModalNuevaRuta({
    isOpen,
    onClose,
    onCrearRuta,
    modoBackend = false,
    vehiculos = [],
    choferes = [],
    pedidosDisponibles = [],
    fechaHoyPeru = '',
    guardando = false,
}) {
    // Estados Modo Vista Previa Local (sin backend)
    const [choferLocal, setChoferLocal] = useState('Carlos Mendoza');
    const [vehiculoLocal, setVehiculoLocal] = useState('Camioneta H2B-814 (Cap: 120 bidones)');
    const [zonaLocal, setZonaLocal] = useState('Chimbote Centro y Malecón');
    const [bidonesLocal, setBidonesLocal] = useState('60');

    // Estados Modo Backend Real
    const [idUsuarioChofer, setIdUsuarioChofer] = useState('');
    const [idVehiculo, setIdVehiculo] = useState('');
    const [fechaDespacho, setFechaDespacho] = useState('');
    const [turnoDespacho, setTurnoDespacho] = useState('Mañana');
    const [bidonesBackend, setBidonesBackend] = useState('');
    const [cargaEditadaManual, setCargaEditadaManual] = useState(false);
    const [seleccionados, setSeleccionados] = useState([]);
    const [busquedaPedido, setBusquedaPedido] = useState('');

    const [errorForm, setErrorForm] = useState('');
    const enviandoRef = useRef(false);

    useEffect(() => {
        if (!isOpen) {
            enviandoRef.current = false;
            setErrorForm('');
            return;
        }
        setErrorForm('');
        if (!modoBackend) return;

        const primerChofer = choferes[0]?.idUsuario ? String(choferes[0].idUsuario) : '';
        const primerVehiculoOperativo =
            vehiculos.find(
                (v) => v.estadoOperativo !== 'En Mantenimiento' && v.estadoOperativo !== 'Fuera de Servicio'
            ) || vehiculos[0];
        const hoy = fechaHoyPeru || new Date().toISOString().slice(0, 10);

        setIdUsuarioChofer(primerChofer);
        setIdVehiculo(primerVehiculoOperativo ? String(primerVehiculoOperativo.idVehiculo) : '');
        setFechaDespacho(hoy);
        setTurnoDespacho('Mañana');
        setSeleccionados([]);
        setBidonesBackend('');
        setCargaEditadaManual(false);
        setBusquedaPedido('');
    }, [isOpen, modoBackend, choferes, vehiculos, fechaHoyPeru]);

    const vehiculoActivo = useMemo(
        () => vehiculos.find((v) => String(v.idVehiculo) === String(idVehiculo)) || null,
        [vehiculos, idVehiculo]
    );

    const capacidadMaxBackend = Number(vehiculoActivo?.capacidadBidones || 0);
    const capacidadMaxLocal =
        vehiculoLocal.toLowerCase().includes('moto') ||
        vehiculoLocal.toLowerCase().includes('wanxin') ||
        /Cap:\s*20\b/.test(vehiculoLocal)
            ? 20
            : 120;

    const mapaPedidos = useMemo(() => {
        const m = new Map();
        for (const p of pedidosDisponibles) m.set(p.idPedido, p);
        return m;
    }, [pedidosDisponibles]);

    const totalLlenosRequeridos = useMemo(
        () =>
            seleccionados.reduce((acc, item) => {
                const ped = mapaPedidos.get(item.idPedido);
                return acc + Number(ped?.llenosRecargas || 0);
            }, 0),
        [seleccionados, mapaPedidos]
    );

    const pedidosFiltrados = useMemo(() => {
        const q = busquedaPedido.trim().toLowerCase();
        if (!q) return pedidosDisponibles;
        return pedidosDisponibles.filter(
            (p) =>
                String(p.codigoPedido || '').toLowerCase().includes(q) ||
                String(p.cliente?.razonSocial || '').toLowerCase().includes(q) ||
                String(p.direccion?.distrito || '').toLowerCase().includes(q)
        );
    }, [pedidosDisponibles, busquedaPedido]);

    if (!isOpen) return null;

    const handleVehiculoLocalChange = (e) => {
        const nuevoVehiculo = e.target.value;
        setVehiculoLocal(nuevoVehiculo);
        const nuevaCap =
            nuevoVehiculo.toLowerCase().includes('moto') ||
            nuevoVehiculo.toLowerCase().includes('wanxin') ||
            /Cap:\s*20\b/.test(nuevoVehiculo)
                ? 20
                : 120;
        if (parseInt(bidonesLocal, 10) > nuevaCap) {
            setBidonesLocal(String(nuevaCap));
        }
        setErrorForm('');
    };

    const togglePedido = (pedido) => {
        setErrorForm('');
        setSeleccionados((prev) => {
            const yaExiste = prev.some((s) => s.idPedido === pedido.idPedido);
            const next = yaExiste
                ? prev.filter((s) => s.idPedido !== pedido.idPedido)
                : [...prev, { idPedido: pedido.idPedido, horaEstimadaLlegada: '' }];

            if (!cargaEditadaManual) {
                const suma = next.reduce(
                    (acc, item) => acc + Number(mapaPedidos.get(item.idPedido)?.llenosRecargas || 0),
                    0
                );
                setBidonesBackend(suma > 0 ? String(suma) : '');
            }
            return next;
        });
    };

    const moverParada = (index, delta) => {
        setSeleccionados((prev) => {
            const targetIdx = index + delta;
            if (targetIdx < 0 || targetIdx >= prev.length) return prev;
            const copia = [...prev];
            [copia[index], copia[targetIdx]] = [copia[targetIdx], copia[index]];
            return copia;
        });
    };

    const actualizarHoraParada = (idPedido, valor) => {
        setSeleccionados((prev) =>
            prev.map((s) => (s.idPedido === idPedido ? { ...s, horaEstimadaLlegada: valor } : s))
        );
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (guardando || enviandoRef.current) return;

        if (!modoBackend) {
            const cant = parseInt(bidonesLocal, 10) || 0;
            if (cant <= 0) {
                setErrorForm('La cantidad de bidones debe ser mayor a 0.');
                return;
            }
            if (cant > capacidadMaxLocal) {
                setErrorForm(
                    `La cantidad ingresada (${cant}) supera la capacidad física máxima del vehículo seleccionado (${capacidadMaxLocal} unidades).`
                );
                return;
            }
            setErrorForm('');
            onCrearRuta({
                chofer: choferLocal,
                vehiculo: vehiculoLocal,
                zona: zonaLocal,
                bidonesCargados: cant,
            });
            onClose();
            return;
        }

        if (!idUsuarioChofer || !idVehiculo) {
            setErrorForm('Debes seleccionar un chofer activo y una unidad vehicular.');
            return;
        }
        if (
            vehiculoActivo?.estadoOperativo === 'En Mantenimiento' ||
            vehiculoActivo?.estadoOperativo === 'Fuera de Servicio'
        ) {
            setErrorForm(`La unidad ${vehiculoActivo.placaRodaje} se encuentra "${vehiculoActivo.estadoOperativo}".`);
            return;
        }
        if (seleccionados.length === 0) {
            setErrorForm('Selecciona al menos un pedido pendiente para armar la hoja de ruta.');
            return;
        }
        const cant = parseInt(bidonesBackend, 10) || 0;
        if (cant <= 0) {
            setErrorForm('La carga de salida debe ser mayor a 0 bidones.');
            return;
        }
        if (cant > capacidadMaxBackend) {
            setErrorForm(
                `La carga (${cant} bid.) supera la capacidad del vehículo (${capacidadMaxBackend} bid.).`
            );
            return;
        }
        if (cant < totalLlenosRequeridos) {
            setErrorForm(
                `La carga declarada (${cant} bid.) es menor al total de recargas requeridas por las paradas (${totalLlenosRequeridos} bid.).`
            );
            return;
        }

        setErrorForm('');
        enviandoRef.current = true;
        try {
            const primerPedido = seleccionados.length > 0 ? mapaPedidos.get(seleccionados[0].idPedido) : null;
            const fechaDerivada =
                primerPedido?.fechaProgramada && /^\d{4}-\d{2}-\d{2}$/.test(primerPedido.fechaProgramada)
                    ? primerPedido.fechaProgramada
                    : fechaDespacho || fechaHoyPeru || new Date().toISOString().slice(0, 10);

            await onCrearRuta({
                idVehiculo: Number(idVehiculo),
                idUsuarioChofer: Number(idUsuarioChofer),
                fechaDespacho: fechaDerivada,
                turnoDespacho,
                bidonesCargadosSalida: cant,
                paradas: seleccionados.map((s) => ({
                    idPedido: s.idPedido,
                    ...(s.horaEstimadaLlegada ? { horaEstimadaLlegada: s.horaEstimadaLlegada } : {}),
                })),
            });
            onClose();
        } catch (err) {
            setErrorForm(err?.message || 'No se pudo programar la hoja de ruta.');
        } finally {
            enviandoRef.current = false;
        }
    };

    const handleSafeClose = () => {
        if (!guardando) onClose();
    };

    const primerSeleccionado = seleccionados.length > 0 ? mapaPedidos.get(seleccionados[0].idPedido) : null;
    const textoResumenSeleccion =
        seleccionados.length === 1 && primerSeleccionado
            ? `el pedido ${primerSeleccionado.codigoPedido} de ${primerSeleccionado.cliente?.razonSocial}`
            : `las ${seleccionados.length} paradas seleccionadas`;

    return (
        <ModalDialog
            isOpen={isOpen}
            onClose={handleSafeClose}
            title="Nueva hoja de ruta"
            maxWidth={modoBackend ? 'max-w-2xl' : 'max-w-[512px]'}
            roundedClass="sm:rounded-[16px] rounded-t-[16px]"
            footer={
                <>
                    <Button variant="secondary" onClick={handleSafeClose} disabled={guardando}>
                        Cancelar
                    </Button>
                    <Button variant="primary" type="submit" form="form-nueva-ruta" disabled={guardando}>
                        {guardando ? 'Programando ruta...' : 'Programar ruta'}
                    </Button>
                </>
            }
        >
            <form id="form-nueva-ruta" onSubmit={handleSubmit} className="space-y-[16px] text-[14px] leading-[20px]">
                {errorForm && (
                    <div
                        role="alert"
                        className="p-3 rounded-[8px] bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-start gap-2"
                    >
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" aria-hidden="true" />
                        <span>{errorForm}</span>
                    </div>
                )}

                {!modoBackend ? (
                    <>
                        <div className="space-y-[6px]">
                            <label htmlFor="chofer-select" className="font-semibold text-[#334155] block">
                                Chofer asignado
                            </label>
                            <div className="relative">
                                <select
                                    id="chofer-select"
                                    value={choferLocal}
                                    onChange={(e) => setChoferLocal(e.target.value)}
                                    className="appearance-none w-full h-[40px] pl-[12px] pr-[36px] rounded-[8px] border border-[#e2e8f0] text-[14px] leading-[20px] text-[#0f172a] bg-white hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none cursor-pointer"
                                >
                                    <option value="Carlos Mendoza">Carlos Mendoza (Lic. A-IIb · Cel: 943 120 934)</option>
                                    <option value="Raúl Silva">Raúl Silva (Lic. A-IIb · Cel: 942 811 502)</option>
                                    <option value="Jorge Zavaleta">Jorge Zavaleta (Lic. B-IIc · Moto Furgón)</option>
                                </select>
                                <img
                                    src={FIGMA_ICONS.selectChevron}
                                    alt=""
                                    className="w-[10px] h-[6px] absolute right-[13px] top-1/2 -translate-y-1/2 pointer-events-none"
                                    aria-hidden="true"
                                />
                            </div>
                        </div>

                        <div className="space-y-[6px]">
                            <label htmlFor="vehiculo-select" className="font-semibold text-[#334155] block">
                                Unidad vehicular y capacidad
                            </label>
                            <div className="relative">
                                <select
                                    id="vehiculo-select"
                                    value={vehiculoLocal}
                                    onChange={handleVehiculoLocalChange}
                                    className="appearance-none w-full h-[40px] pl-[12px] pr-[36px] rounded-[8px] border border-[#e2e8f0] text-[14px] leading-[20px] text-[#0f172a] bg-white hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none cursor-pointer"
                                >
                                    <option value="Camioneta H2B-814 (Cap: 120 bidones)">Camioneta Toyota Hilux H2B-814 (Cap: 120 bidones)</option>
                                    <option value="Furgón T4K-921 (Cap: 120 bidones)">Furgón Hyundai H-100 T4K-921 (Cap: 120 bidones)</option>
                                    <option value="Moto Furgón M-01 (Cap: 20 bidones)">Moto Furgón Wanxin M-01 (Cap: 20 bidones)</option>
                                </select>
                                <img
                                    src={FIGMA_ICONS.selectChevron}
                                    alt=""
                                    className="w-[10px] h-[6px] absolute right-[13px] top-1/2 -translate-y-1/2 pointer-events-none"
                                    aria-hidden="true"
                                />
                            </div>
                        </div>

                        <div className="space-y-[6px]">
                            <label htmlFor="zona-ruta" className="font-semibold text-[#334155] block">
                                Zona o cuadrante de distribución
                            </label>
                            <input
                                id="zona-ruta"
                                type="text"
                                value={zonaLocal}
                                onChange={(e) => setZonaLocal(e.target.value)}
                                className="w-full h-[40px] px-[12px] rounded-[8px] border border-[#e2e8f0] text-[14px] leading-[20px] text-[#0f172a] hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none"
                                required
                            />
                        </div>

                        <div className="space-y-[6px]">
                            <div className="flex items-center justify-between gap-2">
                                <label htmlFor="bidones-cargados" className="font-semibold text-[#334155] block">
                                    Cantidad de bidones 20L cargados para salida
                                </label>
                                <span className="text-[11px] leading-[16.5px] text-[#64748b] font-medium shrink-0">
                                    Máx: {capacidadMaxLocal} bidones
                                </span>
                            </div>
                            <input
                                id="bidones-cargados"
                                type="number"
                                min="1"
                                max={capacidadMaxLocal}
                                value={bidonesLocal}
                                onChange={(e) => {
                                    setBidonesLocal(e.target.value);
                                    if (errorForm) setErrorForm('');
                                }}
                                className="w-full h-[40px] px-[12px] rounded-[8px] border border-[#e2e8f0] font-sans font-semibold text-[14px] leading-[20px] tabular-nums text-[#0f172a] hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none"
                                required
                            />
                            <p className="text-[#64748b] text-[12px] leading-[16px]">
                                Modo vista previa local: simulación de ruta sin escritura en base de datos.
                            </p>
                        </div>
                    </>
                ) : (
                    <>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="space-y-[6px]">
                                <label htmlFor="chofer-backend" className="font-semibold text-[#334155] block text-xs">
                                    Repartidor asignado
                                </label>
                                <select
                                    id="chofer-backend"
                                    value={idUsuarioChofer}
                                    disabled={guardando}
                                    onChange={(e) => setIdUsuarioChofer(e.target.value)}
                                    className="w-full h-[40px] px-[12px] rounded-[8px] border border-[#e2e8f0] text-[13px] text-[#0f172a] bg-white focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none"
                                    required
                                >
                                    {choferes.length === 0 && <option value="">Sin repartidores activos</option>}
                                    {choferes.map((c) => (
                                        <option key={c.idUsuario} value={String(c.idUsuario)}>
                                            {c.nombreCompleto}{c.telefono ? ` · ${c.telefono}` : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-[6px]">
                                <label htmlFor="vehiculo-backend" className="font-semibold text-[#334155] block text-xs">
                                    Vehículo asignado
                                </label>
                                <select
                                    id="vehiculo-backend"
                                    value={idVehiculo}
                                    disabled={guardando}
                                    onChange={(e) => {
                                        setIdVehiculo(e.target.value);
                                        setErrorForm('');
                                    }}
                                    className="w-full h-[40px] px-[12px] rounded-[8px] border border-[#e2e8f0] text-[13px] text-[#0f172a] bg-white focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none"
                                    required
                                >
                                    {vehiculos.length === 0 && <option value="">Sin vehículos disponibles</option>}
                                    {vehiculos.map((v) => {
                                        const bloqueado =
                                            v.estadoOperativo === 'En Mantenimiento' ||
                                            v.estadoOperativo === 'Fuera de Servicio';
                                        return (
                                            <option key={v.idVehiculo} value={String(v.idVehiculo)} disabled={bloqueado}>
                                                {v.marcaModelo} · {v.placaRodaje} · {v.capacidadBidones} bidones{bloqueado ? ` · ${v.estadoOperativo}` : ''}
                                            </option>
                                        );
                                    })}
                                </select>
                            </div>

                            <div className="space-y-[6px]">
                                <label htmlFor="turno-despacho" className="font-semibold text-[#334155] block text-xs">
                                    Turno de salida
                                </label>
                                <select
                                    id="turno-despacho"
                                    value={turnoDespacho}
                                    disabled={guardando}
                                    onChange={(e) => setTurnoDespacho(e.target.value)}
                                    className="w-full h-[40px] px-[12px] rounded-[8px] border border-[#e2e8f0] text-[13px] text-[#0f172a] bg-white focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none"
                                >
                                    <option value="Mañana">Turno mañana</option>
                                    <option value="Tarde">Turno tarde</option>
                                </select>
                            </div>
                        </div>

                        {/* Selección de pedidos disponibles */}
                        <div className="border border-slate-200 rounded-[12px] p-3 space-y-2.5 bg-slate-50/60">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-slate-900">
                                        Pedidos disponibles para asignar
                                    </span>
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white border border-slate-200 text-slate-600 tabular-nums">
                                        {pluralizar(pedidosDisponibles.length, 'disponible', 'disponibles')}
                                    </span>
                                </div>
                                <div className="relative w-full sm:w-56">
                                    <Search className="size-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                                    <input
                                        type="text"
                                        value={busquedaPedido}
                                        onChange={(e) => setBusquedaPedido(e.target.value)}
                                        placeholder="Buscar código, cliente o distrito"
                                        aria-label="Buscar pedido disponible"
                                        className="w-full h-[32px] pl-8 pr-2.5 rounded-[8px] border border-slate-200 bg-white text-xs text-slate-900 focus:border-[#0369a1] focus:outline-none"
                                    />
                                </div>
                            </div>

                            {pedidosFiltrados.length === 0 ? (
                                <p className="text-xs text-slate-500 py-2">
                                    No hay pedidos pendientes o aprobados disponibles para programar.
                                </p>
                            ) : (
                                <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                                    {pedidosFiltrados.map((ped) => {
                                        const marcado = seleccionados.some((s) => s.idPedido === ped.idPedido);
                                        return (
                                            <label
                                                key={ped.idPedido}
                                                className={`flex items-start justify-between gap-3 p-2.5 rounded-[8px] border cursor-pointer text-xs transition-colors ${
                                                    marcado
                                                        ? 'bg-sky-50 border-sky-300'
                                                        : 'bg-white border-slate-200 hover:bg-slate-50'
                                                }`}
                                            >
                                                <div className="flex items-start gap-2.5 min-w-0">
                                                    <input
                                                        type="checkbox"
                                                        checked={marcado}
                                                        disabled={guardando}
                                                        onChange={() => togglePedido(ped)}
                                                        className="mt-0.5 rounded border-slate-300 text-[#0369a1]"
                                                    />
                                                    <div className="min-w-0 space-y-0.5">
                                                        <p className="font-semibold text-slate-900 truncate">
                                                            {ped.codigoPedido} · {ped.cliente?.razonSocial}
                                                        </p>
                                                        <p className="text-[11px] text-slate-600 truncate">
                                                            {ped.direccion?.distrito} · {ped.direccion?.direccionTexto}
                                                        </p>
                                                        <p className="text-[11px] text-slate-500 truncate">
                                                            {obtenerEtiquetaEstadoPedido(ped)}
                                                            {ped.turnoEntrega ? ` · Horario solicitado: ${ped.turnoEntrega}` : ''}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="text-right shrink-0 tabular-nums">
                                                    <p className="font-bold text-slate-900">{describirPedidoCorto(ped)}</p>
                                                    <p className="text-[11px] text-slate-500">{formatearSoles(ped.montoTotal)}</p>
                                                </div>
                                            </label>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Orden de visitas seleccionadas */}
                        {seleccionados.length > 0 && (
                            <div className="border border-slate-200 rounded-[12px] p-3 space-y-2.5 bg-white">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-xs font-bold text-slate-900">
                                        Orden de entrega
                                    </p>
                                    <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                                        {pluralizar(seleccionados.length, 'parada', 'paradas')} · mínimo {pluralizar(totalLlenosRequeridos, 'bidón', 'bidones')}
                                    </span>
                                </div>
                                <ul className="space-y-2 max-h-40 overflow-y-auto pr-1">
                                    {seleccionados.map((item, idx) => {
                                        const ped = mapaPedidos.get(item.idPedido);
                                        return (
                                            <li
                                                key={item.idPedido}
                                                className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-[8px] px-3 py-2 text-xs"
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <p className="font-semibold text-slate-900 truncate">
                                                        {idx + 1}. {ped?.codigoPedido} · {ped?.cliente?.razonSocial}
                                                    </p>
                                                    <p className="text-[11px] text-slate-500 truncate">
                                                        {describirPedidoCorto(ped)} · {ped?.direccion?.distrito}
                                                    </p>
                                                </div>
                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    <div className="relative flex items-center">
                                                        <Clock className="size-3.5 text-slate-400 absolute left-2 pointer-events-none" aria-hidden="true" />
                                                        <select
                                                            aria-label={`Rango aproximado de llegada parada ${idx + 1}`}
                                                            value={item.horaEstimadaLlegada}
                                                            disabled={guardando}
                                                            onChange={(e) => actualizarHoraParada(item.idPedido, e.target.value)}
                                                            className="h-[30px] pl-7 pr-2 rounded-[6px] border border-slate-200 bg-white text-[11px] font-medium text-slate-700 tabular-nums focus:border-[#0369a1] focus:outline-none cursor-pointer"
                                                        >
                                                            {RANGOS_LLEGADA.map((rango) => (
                                                                <option key={rango.value || 'none'} value={rango.value}>
                                                                    {rango.label}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => moverParada(idx, -1)}
                                                        disabled={guardando || idx === 0}
                                                        aria-label="Subir parada"
                                                        className="size-[30px] rounded-[6px] border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center cursor-pointer"
                                                    >
                                                        <ArrowUp className="size-3.5" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => moverParada(idx, 1)}
                                                        disabled={guardando || idx === seleccionados.length - 1}
                                                        aria-label="Bajar parada"
                                                        className="size-[30px] rounded-[6px] border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center cursor-pointer"
                                                    >
                                                        <ArrowDown className="size-3.5" />
                                                    </button>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        )}

                        <div className="space-y-[6px]">
                            <div className="flex items-center justify-between gap-2">
                                <label htmlFor="bidones-backend" className="font-semibold text-[#334155] block text-xs">
                                    Bidones llenos cargados en la unidad
                                </label>
                                <span className="text-[11px] leading-[16.5px] text-[#64748b] font-medium shrink-0 tabular-nums">
                                    Mínimo {totalLlenosRequeridos} · Capacidad {capacidadMaxBackend} bidones
                                </span>
                            </div>
                            <input
                                id="bidones-backend"
                                type="number"
                                min="1"
                                max={capacidadMaxBackend || 1000}
                                value={bidonesBackend}
                                disabled={guardando}
                                onChange={(e) => {
                                    setBidonesBackend(e.target.value);
                                    setCargaEditadaManual(true);
                                    if (errorForm) setErrorForm('');
                                }}
                                placeholder="Ej. 10"
                                className="w-full h-[40px] px-[12px] rounded-[8px] border border-[#e2e8f0] font-sans font-semibold text-[14px] leading-[20px] tabular-nums text-[#0f172a] focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none"
                                required
                            />
                            <p className="text-[#64748b] text-[12px] leading-[16px]">
                                {seleccionados.length > 0
                                    ? `Se programará ${textoResumenSeleccion} en el turno ${turnoDespacho.toLowerCase()} con rango horario aproximado. La planta avisará al cliente cuando la unidad esté por llegar.`
                                    : 'Selecciona uno o más pedidos para armar la ruta y definir el rango aproximado de llegada.'}
                            </p>
                        </div>
                    </>
                )}
            </form>
        </ModalDialog>
    );
}
