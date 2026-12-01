import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { toast } from 'sonner';
import { RefreshCw, AlertTriangle, Eye, Lock } from 'lucide-react';
import BalanceMetricStrip from './components/BalanceMetricStrip';
import InventarioSkeleton from './components/InventarioSkeleton';
import ModalLlenadoRapido from './components/ModalLlenadoRapido';
import ModalCuadreDiarioStepper from './components/ModalCuadreDiarioStepper';
import ModalRegistroMerma from './components/ModalRegistroMerma';
import TablaHistorialInventario from './components/TablaHistorialInventario';
import Button from '../../../components/ui/Button';
import ModalDialog from '../../../components/ui/ModalDialog';
import StatusBadge from '../../../components/ui/StatusBadge';
import { FIGMA_ICONS } from '../../../assets/figma';
import { useAuth } from '../../../context/AuthContext';
import { useCajaData } from '../../../context/CajaDataContext';
import {
    registrarLlenadoRapidoApi,
    registrarMermaApi,
    anularMermaApi,
    registrarCuadreDiarioApi,
} from '../../../api/inventario.api';

const STORAGE_INVENTARIO_KEY = 'starlife_inventario_stock';
const STORAGE_MOVIMIENTOS_KEY = 'starlife_inventario_movimientos';

const STOCK_DEFAULT = {
    llenos: 450,
    vacios: 320,
    enRuta: 0,
    custodia: 2180,
    mermas: 50,
    totalParque: 3000
};

const MOVIMIENTOS_INICIALES = [
    { id: 'mov-1', fecha: 'Hoy 11:30', tipo: 'LLENADO', detalle: 'Llenado turno mañana (Lote #41)', responsable: 'Juan Paredes', cantidad: 50 },
    { id: 'mov-2', fecha: 'Hoy 09:15', tipo: 'DESPACHO', detalle: 'Carga a Camioneta H2B-814 (Ruta Centro)', responsable: 'Carlos Mendoza', cantidad: 40 },
    { id: 'mov-3', fecha: 'Hoy 08:00', tipo: 'LLENADO', detalle: 'Llenado rápido apertura de jornada', responsable: 'Juan Paredes', cantidad: 80 },
    { id: 'mov-4', fecha: 'Ayer 17:45', tipo: 'CUADRE', detalle: 'Cuadre físico de cierre sin discrepancia', responsable: 'Supervisor Planta', cantidad: 450 },
    { id: 'mov-5', fecha: 'Ayer 15:20', tipo: 'MERMA', detalle: 'Fisura en base detectada en lavadora', responsable: 'Operador Lavado', cantidad: 1 }
];

function leerStockLocalPreview() {
    try {
        const data = localStorage.getItem(STORAGE_INVENTARIO_KEY);
        return data ? JSON.parse(data) : STOCK_DEFAULT;
    } catch {
        return STOCK_DEFAULT;
    }
}

function leerMovimientosLocalPreview() {
    try {
        const data = localStorage.getItem(STORAGE_MOVIMIENTOS_KEY);
        return data ? JSON.parse(data) : MOVIMIENTOS_INICIALES;
    } catch {
        return MOVIMIENTOS_INICIALES;
    }
}

export default function InventarioPage() {
    const { token, user, loading: authLoading } = useAuth();
    const cajaData = useCajaData();
    const rolUsuario = user?.rol?.nombre_rol || user?.rol || '';
    const tieneRolInventario = Boolean(token && ['ADMINISTRADOR', 'SUPERVISOR_PLANTA', 'CAJERO'].includes(rolUsuario));
    const sesionSinPermiso = Boolean(token && !tieneRolInventario);

    // Estado vista previa local (sin sesión)
    const [stockLocal, setStockLocal] = useState(leerStockLocalPreview);
    const [movimientosLocal, setMovimientosLocal] = useState(leerMovimientosLocalPreview);

    // Estado real persistente compartido vía CajaDataContext
    const estadoInventario = cajaData?.estadoInventario || {
        stock: null,
        movimientos: [],
        mermas: [],
        cuadres: [],
    };
    const stockBackend = estadoInventario.stock || null;
    const movimientosBackend = estadoInventario.movimientos || [];
    const mermasBackend = estadoInventario.mermas || [];
    const cuadresBackend = estadoInventario.cuadres || [];
    const cargandoBackend = Boolean(cajaData?.cargandoInventario);
    const cargandoInicial = Boolean(tieneRolInventario && cajaData?.cargandoInicialInventario);
    const errorBackend = cajaData?.errorInventario || null;
    const cargarEstadoInventario = cajaData?.cargarEstadoInventario;

    const [guardandoLlenado, setGuardandoLlenado] = useState(false);
    const [guardandoCuadre, setGuardandoCuadre] = useState(false);
    const operacionActivaRef = useRef(false);

    // Modales
    const [modalLlenadoOpen, setModalLlenadoOpen] = useState(false);
    const [modalCuadreOpen, setModalCuadreOpen] = useState(false);
    const [modalMermaOpen, setModalMermaOpen] = useState(false);
    const [mermaAAnular, setMermaAAnular] = useState(null);
    const [destinoAnulacion, setDestinoAnulacion] = useState('Vacíos');
    const [motivoAnulacion, setMotivoAnulacion] = useState('');
    const [anulandoMerma, setAnulandoMerma] = useState(false);

    const cargarInventarioBackend = useCallback(async () => {
        if (!token || !tieneRolInventario || !cargarEstadoInventario) return;
        await cargarEstadoInventario({ force: true });
    }, [token, tieneRolInventario, cargarEstadoInventario]);

    useEffect(() => {
        if (authLoading || !tieneRolInventario) return;
        cargarEstadoInventario?.({ soloSiFaltaOExpira: true, silencioso: true });
    }, [authLoading, tieneRolInventario, cargarEstadoInventario]);

    // Persistencia localStorage SOLO en vista previa local (sin sesión autenticada)
    useEffect(() => {
        if (authLoading || token) return;
        try {
            localStorage.setItem(STORAGE_INVENTARIO_KEY, JSON.stringify(stockLocal));
            localStorage.setItem(STORAGE_MOVIMIENTOS_KEY, JSON.stringify(movimientosLocal));
        } catch (e) {
            console.error('Error guardando inventario preview:', e);
        }
    }, [stockLocal, movimientosLocal, authLoading, token]);

    // Sincronización local SOLO cuando no hay sesión conectada
    useEffect(() => {
        if (token) return undefined;

        const handleDespacho = (e) => {
            const cant = e.detail?.bidonesDespachados || 0;
            if (cant > 0) {
                setStockLocal((prev) => {
                    const despachadosReales = Math.min(cant, prev.llenos);
                    return {
                        ...prev,
                        llenos: prev.llenos - despachadosReales,
                        custodia: prev.custodia + despachadosReales
                    };
                });
                const nuevoMov = {
                    id: `mov-${Date.now()}`,
                    fecha: 'Hoy (En ruta)',
                    tipo: 'DESPACHO',
                    detalle: `Despacho de ${cant} bidones llenos a ruta`,
                    responsable: 'Supervisor Despacho',
                    cantidad: cant
                };
                setMovimientosLocal((prev) => [nuevoMov, ...prev]);
            }
        };

        const handleRetorno = (e) => {
            const vacios = e.detail?.vaciosRetornados || 0;
            const mermas = e.detail?.mermas || 0;
            if (vacios > 0 || mermas > 0) {
                setStockLocal((prev) => ({
                    ...prev,
                    vacios: prev.vacios + vacios,
                    mermas: prev.mermas + mermas,
                    custodia: Math.max(0, prev.custodia - vacios - mermas)
                }));
                const nuevoMov = {
                    id: `mov-${Date.now()}`,
                    fecha: 'Hoy (Retorno)',
                    tipo: 'RETORNO_VACIOS',
                    detalle: `Retorno de ${vacios} envases vacíos de chofer liquidado`,
                    responsable: 'Área de Lavado',
                    cantidad: vacios
                };
                setMovimientosLocal((prev) => [nuevoMov, ...prev]);
            }
        };

        window.addEventListener('starlife_inventario_despacho', handleDespacho);
        window.addEventListener('starlife_inventario_retorno', handleRetorno);
        return () => {
            window.removeEventListener('starlife_inventario_despacho', handleDespacho);
            window.removeEventListener('starlife_inventario_retorno', handleRetorno);
        };
    }, [token]);

    const stockMostrado = useMemo(() => {
        if (tieneRolInventario) {
            return (
                stockBackend || {
                    llenos: 0,
                    vacios: 0,
                    custodia: 0,
                    mermas: 0,
                    totalParque: 0,
                }
            );
        }
        if (token) {
            return { llenos: 0, vacios: 0, custodia: 0, mermas: 0, totalParque: 0 };
        }
        return stockLocal;
    }, [tieneRolInventario, token, stockBackend, stockLocal]);

    const movimientosMostrados = useMemo(() => {
        if (tieneRolInventario) return movimientosBackend;
        if (token) return [];
        return movimientosLocal;
    }, [tieneRolInventario, token, movimientosBackend, movimientosLocal]);

    // Acción: Llenado Rápido (vacíos -> llenos)
    const handleConfirmarLlenado = useCallback(
        async ({ cantidad, responsable, requestId }) => {
            if (tieneRolInventario) {
                if (operacionActivaRef.current) return;
                operacionActivaRef.current = true;
                setGuardandoLlenado(true);
                try {
                    const resp = await registrarLlenadoRapidoApi(token, {
                        cantidad,
                        ...(requestId ? { requestId } : {}),
                    });
                    toast.success(resp?.message || `Llenado rápido registrado: +${cantidad} bidones listos.`);
                    await cargarInventarioBackend();
                    window.dispatchEvent(new CustomEvent('starlife_inventario_updated', { detail: { origen: 'inventario-local' } }));
                } finally {
                    operacionActivaRef.current = false;
                    setGuardandoLlenado(false);
                }
                return;
            }

            if (token) return;

            setStockLocal((prev) => ({
                ...prev,
                vacios: Math.max(0, prev.vacios - cantidad),
                llenos: prev.llenos + cantidad
            }));

            const nuevoMov = {
                id: `mov-${Date.now()}`,
                fecha: new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }),
                tipo: 'LLENADO',
                detalle: `Llenado rápido de ${cantidad} bidones 20L`,
                responsable,
                cantidad
            };
            setMovimientosLocal((prev) => [nuevoMov, ...prev]);
            toast.success(`Vista previa: Llenado rápido registrado (+${cantidad} bidones).`);
        },
        [tieneRolInventario, token, cargarInventarioBackend]
    );

    // Acción: Conteo Físico Cuadre Diario (5 stocks reales en BD)
    const handleConfirmarCuadre = useCallback(
        async (datos) => {
            if (tieneRolInventario) {
                if (guardandoCuadre) return false;
                setGuardandoCuadre(true);
                try {
                    const resp = await registrarCuadreDiarioApi(token, {
                        turnoAuditoria: datos.turnoAuditoria,
                        plantaLlenos: datos.plantaLlenos,
                        plantaVacios: datos.plantaVacios,
                        vehiculosLlenos: datos.vehiculosLlenos,
                        vehiculosVacios: datos.vehiculosVacios,
                        motivoDescuadre: datos.motivoDescuadre,
                    });
                    toast.success(resp?.message || 'Cuadre diario registrado.');
                    await cargarInventarioBackend();
                    window.dispatchEvent(new CustomEvent('starlife_inventario_updated', { detail: { origen: 'inventario-local' } }));
                    return true;
                } catch (err) {
                    toast.error(err?.message || 'No se pudo registrar el cuadre diario.');
                    return false;
                } finally {
                    setGuardandoCuadre(false);
                }
            }

            if (token) return false;
            const { totalFisicoLlenos, totalFisicoVacios, deltaLlenos, deltaVacios, justificacion } = datos;
            setStockLocal((prev) => ({
                ...prev,
                llenos: totalFisicoLlenos,
                vacios: totalFisicoVacios
            }));

            const nuevoMov = {
                id: `mov-${Date.now()}`,
                fecha: new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }),
                tipo: 'CUADRE',
                detalle: `Cuadre físico diario (${justificacion})`,
                responsable: 'Supervisor Planta',
                cantidad: totalFisicoLlenos + totalFisicoVacios
            };
            setMovimientosLocal((prev) => [nuevoMov, ...prev]);

            if (deltaLlenos === 0 && deltaVacios === 0) {
                toast.success('Vista previa: Cuadre diario finalizado al 100%.');
            } else {
                toast.warning(`Vista previa: Cuadre con ajuste Δ llenos (${deltaLlenos}), Δ vacíos (${deltaVacios}).`);
            }
            return true;
        },
        [tieneRolInventario, token, guardandoCuadre, cargarInventarioBackend]
    );

    // Acción: Declarar Merma en Planta
    const handleConfirmarMerma = useCallback(
        async ({ cantidad, tipoOrigen, stockOrigen, tipoContenido, motivo, observacion, requestId }) => {
            if (tieneRolInventario) {
                if (operacionActivaRef.current) return;
                operacionActivaRef.current = true;
                try {
                    const motivoBaja = (observacion && observacion.trim().length >= 5)
                        ? observacion.trim()
                        : motivo;
                    const reqIdSeguro =
                        (typeof requestId === 'string' && requestId.trim().length >= 8
                            ? requestId.trim()
                            : null) ||
                        (typeof crypto !== 'undefined' && crypto.randomUUID
                            ? crypto.randomUUID()
                            : `merma-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
                    const resp = await registrarMermaApi(token, {
                        cantidad,
                        origenMerma: tipoOrigen,
                        stockOrigen: stockOrigen || 'Vacíos',
                        tipoContenido: tipoContenido || (stockOrigen === 'Llenos' ? 'Lleno' : 'Vacío'),
                        tipoFallaRotura: motivo,
                        motivoBaja,
                        requestId: reqIdSeguro,
                    });
                    toast.success(resp?.message || `Merma declarada: ${cantidad} envase(s) dados de baja.`);
                    await cargarInventarioBackend();
                    window.dispatchEvent(new CustomEvent('starlife_inventario_updated', { detail: { origen: 'inventario-local' } }));
                } catch (err) {
                    toast.error(err?.message || 'Error al registrar la merma en planta');
                } finally {
                    operacionActivaRef.current = false;
                }
                return;
            }

            if (token) return;

            setStockLocal((prev) => {
                const nuevoVacios = Math.max(0, prev.vacios - cantidad);
                return {
                    ...prev,
                    vacios: nuevoVacios,
                    mermas: prev.mermas + cantidad
                };
            });

            const nuevoMov = {
                id: `mov-${Date.now()}`,
                fecha: new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }),
                tipo: 'MERMA',
                detalle: `Merma de ${cantidad} envase(s): ${motivo} (${observacion})`,
                responsable: 'Control de Calidad',
                cantidad
            };
            setMovimientosLocal((prev) => [nuevoMov, ...prev]);
            toast.error(`Vista previa: Merma declarada (${cantidad} envase(s)).`);
        },
        [tieneRolInventario, token, cargarInventarioBackend]
    );

    const handleConfirmarAnularMerma = async (e) => {
        e.preventDefault();
        if (!mermaAAnular || anulandoMerma) return;
        const motivoLimpio = motivoAnulacion.trim();
        if (motivoLimpio.length < 5) {
            toast.error('El motivo de anulación requiere al menos 5 caracteres.');
            return;
        }
        setAnulandoMerma(true);
        try {
            const resp = await anularMermaApi(token, mermaAAnular.idMerma, {
                stockDestino: destinoAnulacion,
                motivoAnulacion: motivoLimpio,
            });
            toast.success(resp?.message || 'Merma anulada correctamente.');
            setMermaAAnular(null);
            setMotivoAnulacion('');
            await cargarInventarioBackend();
            window.dispatchEvent(new CustomEvent('starlife_inventario_updated', { detail: { origen: 'inventario-local' } }));
        } catch (err) {
            toast.error(err?.message || 'No se pudo anular la merma.');
        } finally {
            setAnulandoMerma(false);
        }
    };

    const sinBalanceInicial = tieneRolInventario && !cargandoBackend && !errorBackend && stockBackend === null;

    if (cargandoInicial) {
        return <InventarioSkeleton />;
    }

    return (
        <div className="w-full space-y-[20px] animate-in fade-in duration-150 pb-[48px]">
            {/* Cabecera de la Sección y Botones de Acción */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-[4px] border-b border-[#e2e8f0]">
                <div className="flex flex-col gap-[4px] min-w-0">
                    <h1 className="font-heading font-bold text-[22px] sm:text-[26px] leading-[34px] tracking-[-0.45px] text-[#0f172a] flex items-center gap-[10px]">
                        <img src={FIGMA_ICONS.inventarioHeading} alt="" className="size-[20px] shrink-0" aria-hidden="true" />
                        <span>Control de Inventario y Parque de Bidones</span>
                    </h1>
                    <p className="text-[12px] leading-[16px] text-[#64748b] font-normal">
                        Monitoreo continuo de los 5 balances de envases de 20L y llenado rápido de planta.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-[8px] shrink-0">
                    {tieneRolInventario && (
                        <Button
                            variant="secondary"
                            onClick={cargarInventarioBackend}
                            disabled={cargandoBackend}
                        >
                            <RefreshCw className={`size-3.5 mr-1.5 inline ${cargandoBackend ? 'animate-spin' : ''}`} aria-hidden="true" />
                            <span>Actualizar</span>
                        </Button>
                    )}

                    <Button
                        variant="secondary"
                        onClick={() => setModalMermaOpen(true)}
                        iconSrc={FIGMA_ICONS.alertDark}
                        disabled={sesionSinPermiso || sinBalanceInicial}
                    >
                        Declarar merma
                    </Button>

                    <Button
                        variant="secondary"
                        onClick={() => setModalCuadreOpen(true)}
                        iconSrc={FIGMA_ICONS.clipboardDark}
                        disabled={sesionSinPermiso || sinBalanceInicial || guardandoCuadre}
                    >
                        Cuadre diario
                    </Button>

                    <Button
                        variant="primary"
                        onClick={() => setModalLlenadoOpen(true)}
                        iconSrc={FIGMA_ICONS.dropletsWhite}
                        disabled={sesionSinPermiso || sinBalanceInicial || guardandoLlenado}
                    >
                        Llenado rápido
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
                        <strong>Modo Vista Previa Local:</strong> Operas sobre almacenamiento local de demostración porque no hay sesión de Planta conectada. No se escriben datos en el servidor.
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
                        Tu sesión actual (rol <strong>{rolUsuario || 'invitado'}</strong>) no tiene permisos para consultar ni operar Inventario en Planta. Se requiere rol <strong>ADMINISTRADOR</strong>, <strong>SUPERVISOR_PLANTA</strong> o <strong>CAJERO</strong>.
                    </span>
                </div>
            )}

            {tieneRolInventario && (
                <div
                    role="status"
                    className="bg-sky-50/80 border border-sky-200 rounded-[12px] p-3 text-xs text-sky-950 flex items-start gap-2"
                >
                    <Lock className="size-4 shrink-0 mt-0.5 text-[#0369a1]" aria-hidden="true" />
                    <span>
                        <strong>Inventario conectado a BD (`inventario_bidon`, 5 stocks).</strong> Llenado rápido, declaración/anulación de mermas y <em>Cuadre diario</em> activos en vivo.
                    </span>
                </div>
            )}

            {sinBalanceInicial && (
                <div
                    role="alert"
                    className="bg-amber-50 border border-amber-200 rounded-[12px] p-3 text-xs text-amber-950 flex items-start gap-2"
                >
                    <AlertTriangle className="size-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
                    <span>
                        No existe ningún registro maestro en <code>inventario_bidon</code>. Ejecuta el seed inicial en el entorno correspondiente antes de operar llenados.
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
                    <Button variant="secondary" onClick={cargarInventarioBackend}>
                        Reintentar
                    </Button>
                </div>
            )}

            {/* Franja de 5 Balances de Inventario */}
            <BalanceMetricStrip
                stockLlenos={stockMostrado.llenos}
                stockVacios={stockMostrado.vacios}
                stockEnRuta={stockMostrado.enRuta ?? 0}
                stockCustodia={stockMostrado.custodia}
                stockMermas={stockMostrado.mermas}
                totalParque={stockMostrado.totalParque}
            />

            {/* Tabla Historial de Movimientos */}
            <TablaHistorialInventario movimientos={movimientosMostrados} />

            {/* Registro y Corrección de Mermas */}
            {tieneRolInventario && (
                <section className="bg-white border border-[#dce5ef] rounded-[14px] p-4 space-y-3 shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                    <div className="flex items-center justify-between gap-2">
                        <h2 className="font-heading font-bold text-[15px] text-[#0f172a]">
                            Registro y Corrección de Mermas ({mermasBackend.length})
                        </h2>
                        <span className="text-xs text-slate-500">
                            Solo personal autorizado de Planta puede anular mermas con motivo auditable.
                        </span>
                    </div>

                    {mermasBackend.length === 0 ? (
                        <p className="text-xs text-slate-500 py-2">No hay mermas registradas en planta o ruta.</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="border-b border-slate-200 text-slate-600">
                                    <tr>
                                        <th className="py-2 pr-3 font-semibold">ID</th>
                                        <th className="py-2 pr-3 font-semibold">Origen / Stock</th>
                                        <th className="py-2 pr-3 font-semibold">Falla y Motivo</th>
                                        <th className="py-2 pr-3 font-semibold">Cant.</th>
                                        <th className="py-2 pr-3 font-semibold">Estado</th>
                                        <th className="py-2 text-right font-semibold">Acción</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {mermasBackend.map((m) => (
                                        <tr key={m.idMerma}>
                                            <td className="py-2 pr-3 tabular-nums text-slate-700">#{m.idMerma}</td>
                                            <td className="py-2 pr-3">
                                                <div className="font-semibold text-slate-900">{m.origenMerma}</div>
                                                <div className="text-[11px] text-slate-500">
                                                    Stock: {m.stockOrigen || 'Sin dato previo'} · {m.tipoContenido || '—'}
                                                </div>
                                                <div className="text-[11px] text-slate-500">
                                                    Resp.: {m.responsable || (m.idUsuarioResponsable ? `Usuario #${m.idUsuarioResponsable}` : '—')} · {m.idMovimiento ? `Mov #${m.idMovimiento}` : 'Sin mov.'}
                                                </div>
                                            </td>
                                            <td className="py-2 pr-3">
                                                <div className="font-medium text-slate-900">{m.tipoFallaRotura}</div>
                                                <div className="text-[11px] text-slate-600">{m.motivoBaja}</div>
                                                {m.estadoMerma === 'Anulada' && (
                                                    <div className="text-[11px] text-amber-800 mt-0.5">
                                                        Anulada → {m.stockDestinoAnulacion}: {m.motivoAnulacion} · Anulador: {m.anulador || (m.idUsuarioAnulador ? `Usuario #${m.idUsuarioAnulador}` : '—')} {m.idMovimientoAnulacion ? `(Mov #${m.idMovimientoAnulacion})` : ''}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="py-2 pr-3 tabular-nums font-bold text-slate-900">{m.cantidadDeteriorada}</td>
                                            <td className="py-2 pr-3">
                                                <StatusBadge variant={m.estadoMerma === 'Anulada' ? 'warning' : 'danger'}>
                                                    {m.estadoMerma || 'Activa'}
                                                </StatusBadge>
                                            </td>
                                            <td className="py-2 text-right">
                                                {m.estadoMerma !== 'Anulada' ? (
                                                    <Button
                                                        variant="secondary"
                                                        onClick={() => {
                                                            setMermaAAnular(m);
                                                            setDestinoAnulacion(m.tipoContenido === 'Lleno' ? 'Llenos' : 'Vacíos');
                                                            setMotivoAnulacion('');
                                                        }}
                                                    >
                                                        Anular / Corregir
                                                    </Button>
                                                ) : (
                                                    <span className="text-[11px] text-slate-400">Anulada</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            )}

            {tieneRolInventario && cuadresBackend.length > 0 && (
                <section className="border border-[#dce5ef] rounded-[12px] bg-white overflow-hidden shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                    <div className="p-[14px] border-b border-[#e2e8f0] bg-[#f8fafc] flex items-center justify-between">
                        <div>
                            <h2 className="text-[14px] leading-[20px] font-bold text-[#0f172a] font-heading">
                                Últimos Cuadres Diarios ({cuadresBackend.length})
                            </h2>
                            <span className="text-[12px] text-[#64748b] block">
                                Conteos físicos auditados contra el balance de 5 stocks (Llenos + Vacíos + En Ruta).
                            </span>
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-[12px]">
                            <thead className="bg-[#f8fafc] text-[#64748b] font-semibold border-b border-[#e2e8f0]">
                                <tr>
                                    <th className="px-[16px] py-[10px]">Turno</th>
                                    <th className="px-[16px] py-[10px]">Auditor</th>
                                    <th className="px-[16px] py-[10px] text-center">Físico / Teórico</th>
                                    <th className="px-[16px] py-[10px] text-center">Diferencia</th>
                                    <th className="px-[16px] py-[10px]">Evaluación</th>
                                    <th className="px-[16px] py-[10px]">Estado</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#e2e8f0]">
                                {cuadresBackend.map((c) => (
                                    <tr key={c.idCuadreInv}>
                                        <td className="px-[16px] py-[10px] font-semibold text-slate-900">{c.turnoAuditoria}</td>
                                        <td className="px-[16px] py-[10px] text-slate-700">{c.auditor}</td>
                                        <td className="px-[16px] py-[10px] text-center tabular-nums">
                                            {c.conteoFisicoTotal} / {c.saldoTeoricoEsperado}
                                        </td>
                                        <td className={`px-[16px] py-[10px] text-center font-bold tabular-nums ${c.diferenciaBalance === 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                                            {c.diferenciaBalance > 0 ? `+${c.diferenciaBalance}` : c.diferenciaBalance}
                                        </td>
                                        <td className="px-[16px] py-[10px] text-slate-700">
                                            {c.resultadoEvaluacion}
                                            {c.motivoDescuadre && (
                                                <span className="block text-[11px] text-slate-500">{c.motivoDescuadre}</span>
                                            )}
                                        </td>
                                        <td className="px-[16px] py-[10px]">
                                            <StatusBadge variant={c.estadoCuadre === 'Conforme' || c.estadoCuadre === 'Autorizado' ? 'success' : c.estadoCuadre === 'Pendiente' ? 'warning' : 'outline'}>
                                                {c.estadoCuadre || 'Histórico'}
                                            </StatusBadge>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {/* Modales Desacoplados */}
            <ModalLlenadoRapido
                isOpen={modalLlenadoOpen}
                onClose={() => setModalLlenadoOpen(false)}
                stockVaciosDisponibles={stockMostrado.vacios}
                onConfirmarLlenado={handleConfirmarLlenado}
                modoBackend={tieneRolInventario}
                operadorNombre={user?.nombre_completo || rolUsuario || 'Operador Planta'}
                guardando={guardandoLlenado}
            />

            <ModalCuadreDiarioStepper
                isOpen={modalCuadreOpen}
                onClose={() => setModalCuadreOpen(false)}
                stockTeoricoLlenos={stockMostrado.llenos}
                stockTeoricoVacios={stockMostrado.vacios}
                stockTeoricoEnRuta={stockMostrado.enRuta || 0}
                guardando={guardandoCuadre}
                onConfirmarCuadre={handleConfirmarCuadre}
            />

            <ModalRegistroMerma
                isOpen={modalMermaOpen}
                onClose={() => setModalMermaOpen(false)}
                onConfirmarMerma={handleConfirmarMerma}
            />

            <ModalDialog
                isOpen={Boolean(mermaAAnular)}
                onClose={() => !anulandoMerma && setMermaAAnular(null)}
                title={mermaAAnular ? `Anular / Corregir Merma #${mermaAAnular.idMerma}` : ''}
                maxWidth="max-w-md"
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setMermaAAnular(null)} disabled={anulandoMerma}>
                            Cancelar
                        </Button>
                        <Button variant="primary" type="submit" form="form-anular-merma" disabled={anulandoMerma}>
                            {anulandoMerma ? 'Anulando...' : 'Confirmar anulación'}
                        </Button>
                    </>
                }
            >
                {mermaAAnular && (
                    <form id="form-anular-merma" onSubmit={handleConfirmarAnularMerma} className="space-y-3 text-xs">
                        <p className="text-slate-600">
                            Se devolverá(n) <strong>{mermaAAnular.cantidadDeteriorada}</strong> unidad(es) de{' '}
                            <strong>Almacén Mermas</strong> al stock físico donde se encuentra(n) actualmente.
                        </p>

                        <div className="space-y-1">
                            <label htmlFor="destino-anulacion-merma" className="font-semibold text-slate-700 block">
                                Stock físico de destino
                            </label>
                            <select
                                id="destino-anulacion-merma"
                                value={destinoAnulacion}
                                disabled={anulandoMerma}
                                onChange={(e) => setDestinoAnulacion(e.target.value)}
                                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                            >
                                <option value="Vacíos">Vacíos en Planta</option>
                                <option value="Llenos">Llenos en Planta</option>
                                {mermaAAnular.rutaEstado === 'En Despacho' && (
                                    <option value="En Ruta">En Ruta (camión aún en despacho)</option>
                                )}
                            </select>
                        </div>

                        <div className="space-y-1">
                            <label htmlFor="motivo-anulacion-merma" className="font-semibold text-slate-700 block">
                                Motivo de corrección / anulación (mín. 5 caracteres)
                            </label>
                            <input
                                id="motivo-anulacion-merma"
                                type="text"
                                minLength={5}
                                maxLength={200}
                                value={motivoAnulacion}
                                disabled={anulandoMerma}
                                onChange={(e) => setMotivoAnulacion(e.target.value)}
                                placeholder="Ej. Registro duplicado o envase recuperado en lavado"
                                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-900"
                                required
                            />
                        </div>
                    </form>
                )}
            </ModalDialog>
        </div>
    );
}
