import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { obtenerInventarioApi, registrarLlenadoApi, registrarCuadreApi, registrarAjusteParqueApi } from '../../api/inventario.api.js';
import {
    Boxes,
    CheckCircle2,
    RefreshCw,
    Truck,
    AlertTriangle,
    Plus,
    Minus,
    X,
    Filter,
    Clock,
    Check,
    Navigation,
    PackageCheck,
    FileCheck,
    FileText,
    HelpCircle,
    Eye,
    Phone,
    Edit2,
    Info,
    RotateCcw
} from 'lucide-react';

// Opciones predefinidas con icono para explicar descuadres en planta
const OPCIONES_DESCUADRE = [
    { id: 'canje_pendiente', label: 'Canjes pendientes por recoger en clientes', icono: Truck },
    { id: 'extraviado', label: 'Envase retenido o pendiente con cliente', icono: Clock },
    { id: 'merma', label: 'Envase roto o fisurado en ruta (Merma)', icono: AlertTriangle },
    { id: 'compra_nueva', label: 'Ingreso o compra de bidones nuevos', icono: Plus },
    { id: 'otro', label: 'Por verificar en el primer turno de mañana', icono: HelpCircle }
];

// Función matemática de distribución proporcional según el total de bidones de StarLife
export const calcularDistribucionSegunTotal = (total) => {
    const totalNum = Math.max(1, parseInt(total) || 1);
    const mermas = totalNum >= 50 ? Math.max(1, Math.min(Math.round(totalNum * 0.015), 8)) : 0;
    const enCustodia = Math.round((totalNum - mermas) * 0.57);
    const vacios = Math.round((totalNum - mermas) * 0.16);
    const llenos = Math.max(0, totalNum - mermas - enCustodia - vacios);
    return { llenos, vacios, enCustodia, mermas };
};

export default function InventarioPlanta() {
    const { token, user } = useAuth();
    const rolActual = user?.rol?.nombre_rol || user?.nombre_rol || user?.rol_nombre;
    const puedeModificarInventario = ['ADMINISTRADOR', 'SUPERVISOR_PLANTA'].includes(rolActual);
    const esAdministrador = rolActual === 'ADMINISTRADOR';
    const [parqueTotalEmpresa, setParqueTotalEmpresa] = useState(0);
    const [stockFisico, setStockFisico] = useState({llenos:0,vacios:0,enCustodia:0,mermas:0});
    const [inventarioDisponible, setInventarioDisponible] = useState(false);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [errorInventario, setErrorInventario] = useState('');
    const [rutasReales, setRutasReales] = useState([]);
    const [movimientos, setMovimientos] = useState([]);
    const refrescarInventario = async () => {
        if (!token) {setInventarioDisponible(false);setCargando(false);return;}
        setCargando(true);setErrorInventario('');
        try {
            const data = await obtenerInventarioApi(token);
            setInventarioDisponible(Boolean(data.inventario));
            const actual = data.inventario || {llenos:0,vacios:0,enCustodia:0,mermas:0,total:0};
            setParqueTotalEmpresa(actual.total);
            setStockFisico({llenos:actual.llenos,vacios:actual.vacios,enCustodia:actual.enCustodia,mermas:actual.mermas});
            setRutasReales(data.rutas || []);
            setMovimientos(data.movimientos || []);
            const auditoriasReales = (data.cuadres || []).map(c=>({
                id:String(c.id),fecha:new Date(c.fecha).toLocaleString('es-PE'),fechaCorta:new Date(c.fecha).toLocaleDateString('es-PE'),turno:c.turno,
                esCoherente:c.diferencia === 0,diferencia:c.diferencia,llenos:'—',vacios:'—',enCustodia:'—',mermas:'—',
                totalCalculado:c.totalCalculado,parqueTotal:c.parqueTotal,motivo:c.motivo || c.resultado,
                observacion:'El esquema histórico actual no conserva el detalle por categoría.',responsable:c.responsable
            }));
            setAuditorias(auditoriasReales);
        } catch(e) {
            setInventarioDisponible(false);
            setParqueTotalEmpresa(0);
            setStockFisico({llenos:0,vacios:0,enCustodia:0,mermas:0});
            setRutasReales([]);setMovimientos([]);setAuditorias([]);
            setErrorInventario(e.message || 'No se pudo consultar inventario');
        }
        finally {setCargando(false);}
    };
    useEffect(()=>{refrescarInventario();},[token]);

    // Modal Ajustar Total y Distribución
    const [modalEditarParque, setModalEditarParque] = useState(false);
    const [tipoAjuste, setTipoAjuste] = useState('Alta');
    const [cantidadAjuste, setCantidadAjuste] = useState(1);
    const [motivoAjuste, setMotivoAjuste] = useState('');
    const [nuevoParqueTotalInput, setNuevoParqueTotalInput] = useState(parqueTotalEmpresa);
    const [edicionStock, setEdicionStock] = useState({ ...stockFisico });

    // Modales de Acción
    const [modalAuditoria, setModalAuditoria] = useState(false);
    const [auditoriaDetalle, setAuditoriaDetalle] = useState(null);
    const [modalLlenadoRapido, setModalLlenadoRapido] = useState(false);
    const [cantidadLlenar, setCantidadLlenar] = useState(30);

    // Toast de Notificación
    const [toast, setToast] = useState(null);

    // Formulario de Cuadre de Hoy
    const [conteoLlenos, setConteoLlenos] = useState(stockFisico.llenos);
    const [conteoVacios, setConteoVacios] = useState(stockFisico.vacios);
    const [conteoEnCustodia, setConteoEnCustodia] = useState(stockFisico.enCustodia);
    const [conteoMermas, setConteoMermas] = useState(stockFisico.mermas);
    const [motivoDescuadre, setMotivoDescuadre] = useState('canje_pendiente');
    const [observacionEmpleado, setObservacionEmpleado] = useState('');
    const [turnoCuadre, setTurnoCuadre] = useState('Manana');

    // Ciclo de vida y auto-cierre seguro de notificaciones toast
    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(() => {
            setToast(null);
        }, 4500);
        return () => clearTimeout(timer);
    }, [toast]);

    // Accesibilidad por teclado: Cerrar cualquier modal abierto al presionar Escape
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                if (auditoriaDetalle) setAuditoriaDetalle(null);
                else if (modalAuditoria) setModalAuditoria(false);
                else if (modalEditarParque) setModalEditarParque(false);
                else if (modalLlenadoRapido) setModalLlenadoRapido(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [auditoriaDetalle, modalAuditoria, modalEditarParque, modalLlenadoRapido]);

    // Cuando el usuario abre el modal de ajustar parque
    const handleAbrirEditarParque = () => {
        setTipoAjuste('Alta');
        setCantidadAjuste(1);
        setMotivoAjuste('');
        setModalEditarParque(true);
    };

    // Auto-recalcular distribución proporcional en el modal de parque total
    const handleRecalcularDistribucion = (totalTarget) => {
        const target = parseInt(totalTarget) || 0;
        if (target <= 0) return;
        const dist = calcularDistribucionSegunTotal(target);
        setEdicionStock(dist);
    };

    const handleGuardarParqueTotal = async (e) => {
        e.preventDefault();
        if (guardando || !esAdministrador) return;
        setGuardando(true);
        try {
            await registrarAjusteParqueApi(token, {tipo:tipoAjuste,cantidad:Number(cantidadAjuste),motivo:motivoAjuste});
            setModalEditarParque(false);
            await refrescarInventario();
            setToast({tipo:'exito',mensaje:'Ajuste registrado con comprobante de auditoría.'});
        } catch(err) {setToast({tipo:'error',mensaje:err.message});}
        finally {setGuardando(false);}
    };

    // Ajustadores para los steppers del modal de cuadre
    const ajustarConteo = (categoria, delta) => {
        if (categoria === 'llenos') setConteoLlenos((prev) => Math.max(0, (parseInt(prev) || 0) + delta));
        if (categoria === 'vacios') setConteoVacios((prev) => Math.max(0, (parseInt(prev) || 0) + delta));
        if (categoria === 'enCustodia') setConteoEnCustodia((prev) => Math.max(0, (parseInt(prev) || 0) + delta));
        if (categoria === 'mermas') setConteoMermas((prev) => Math.max(0, (parseInt(prev) || 0) + delta));
    };

    // Helper para recargar conteo en el modal con el stock actual
    const handleCargarStockActual = () => {
        setConteoLlenos(stockFisico.llenos);
        setConteoVacios(stockFisico.vacios);
        setConteoEnCustodia(stockFisico.enCustodia);
        setConteoMermas(stockFisico.mermas);
        setToast({
            tipo: 'exito',
            mensaje: 'Cantidades restablecidas según el stock actual en planta.'
        });
    };

    // Filtro de la Tabla de Auditorías Históricas
    const [filtroAuditorias, setFiltroAuditorias] = useState('todas'); // 'todas', 'descuadre', 'coherentes'

    // El estado de la ruta procede exclusivamente de PostgreSQL.
    const rutaActual = rutasReales[0] || null;
    const estadoRepartidor = !rutaActual ? 'sin_ruta' : rutaActual.estado === 'Planificada' ? 'esperando_carga' : rutaActual.estado === 'Completada' ? 'retornando' : 'en_ruta';
    const camionData = {
        unidad:rutaActual?.unidad || 'Sin ruta asignada',
        placa:rutaActual?.placa || '—',chofer:rutaActual?.chofer || '—',telefono:rutaActual?.telefono || '',
        capacidadMax:rutaActual?.capacidad || 0,bidonesEnViaje:rutaActual?.bidonesSalida || 0,
        rutaActual:rutaActual?.codigo || 'Sin ruta',horaSalida:'—',horaEstimadaRetorno:'—',
        pedidosAsignados:(rutaActual?.pedidos || []).map(p=>({codigo:p.codigo,cliente:'Pedido asignado',cantidad:'—',pago:p.estado}))
    };

    // Historial de Auditorías Diarias de Fin de Día
    const [auditorias, setAuditorias] = useState([]);

    // Bloquear el scroll de la página principal cuando cualquier modal esté activo
    useEffect(() => {
        const algunModalAbierto = modalAuditoria || modalEditarParque || modalLlenadoRapido || !!auditoriaDetalle;
        if (algunModalAbierto) {
            const scrollBarWidth = window.innerWidth - document.documentElement.clientWidth;
            document.body.style.overflow = 'hidden';
            if (scrollBarWidth > 0) {
                document.body.style.paddingRight = `${scrollBarWidth}px`;
            }
        } else {
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
        }
        return () => {
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
        };
    }, [modalAuditoria, modalEditarParque, modalLlenadoRapido, auditoriaDetalle]);

    // Cálculo en vivo del balance actual
    const totalEnVivo =
        (stockFisico.llenos || 0) +
        (stockFisico.vacios || 0) +
        (stockFisico.enCustodia || 0) +
        (stockFisico.mermas || 0);
    const balanceEnVivoCoherente = inventarioDisponible && !cargando && !errorInventario && totalEnVivo === parqueTotalEmpresa;
    const diferenciaEnVivo = totalEnVivo - parqueTotalEmpresa;

    // Cálculo en vivo del modal de auditoría
    const totalFormulario =
        (parseInt(conteoLlenos) || 0) +
        (parseInt(conteoVacios) || 0) +
        (parseInt(conteoEnCustodia) || 0) +
        (parseInt(conteoMermas) || 0);
    const diferenciaFormulario = totalFormulario - parqueTotalEmpresa;
    const esCoherenteFormulario = diferenciaFormulario === 0;

    // Porcentajes operativos para visualización ejecutiva en vivo
    const totalBaseParaPct = Math.max(1, totalFormulario || parqueTotalEmpresa);
    const pctLlenos = (((parseInt(conteoLlenos) || 0) / totalBaseParaPct) * 100).toFixed(1);
    const pctVacios = (((parseInt(conteoVacios) || 0) / totalBaseParaPct) * 100).toFixed(1);
    const pctEnCustodia = (((parseInt(conteoEnCustodia) || 0) / totalBaseParaPct) * 100).toFixed(1);
    const pctMermas = (((parseInt(conteoMermas) || 0) / totalBaseParaPct) * 100).toFixed(1);

    // Solo persiste el total y la justificación: el esquema actual no conserva el desglose.
    const handleGuardarAuditoria = async (e) => {
        e.preventDefault();
        if (!puedeModificarInventario || !inventarioDisponible || guardando) return;
        const datos = {llenos:Number(conteoLlenos),vacios:Number(conteoVacios),
            enCustodia:Number(conteoEnCustodia),mermas:Number(conteoMermas),
            turno:turnoCuadre,motivo:esCoherenteFormulario?'':motivoDescuadre,
            observacion:observacionEmpleado.trim()};
        if (Object.values(datos).slice(0,4).some(n => !Number.isSafeInteger(n) || n < 0)) {
            setToast({tipo:'aviso',mensaje:'Ingresa cantidades enteras y no negativas.'});return;
        }
        if (!esCoherenteFormulario && datos.observacion.length < 5) {
            setToast({tipo:'aviso',mensaje:'Explica el descuadre con al menos 5 caracteres.'});return;
        }
        setGuardando(true);
        try {
            await registrarCuadreApi(token,datos);
            await refrescarInventario();
            setModalAuditoria(false);
            setToast({tipo:'exito',mensaje:'Cuadre total registrado en PostgreSQL; el desglose por categoría no se almacena en el esquema actual.'});
        } catch (error) {
            setToast({tipo:'aviso',mensaje:error.message || 'No se registró el cuadre.'});
        } finally {setGuardando(false);}
    };

    // Transferencia real y atómica: vacíos -> llenos, con movimiento persistido.
    const handleConfirmarLlenado = async (e) => {
        e.preventDefault();
        const cant = Number(cantidadLlenar);
        if (!puedeModificarInventario || !Number.isSafeInteger(cant) || cant <= 0 || cant > stockFisico.vacios || !inventarioDisponible || guardando) {
            setToast({tipo:'aviso',mensaje:'Cantidad no válida o stock insuficiente.'});return;
        }
        setGuardando(true);
        try {
            await registrarLlenadoApi(token,cant);
            setModalLlenadoRapido(false);
            await refrescarInventario();
            setToast({tipo:'exito',mensaje:`Se registró el llenado de ${cant} bidones en PostgreSQL.`});
        } catch(e) {setToast({tipo:'aviso',mensaje:e.message});}
        finally {setGuardando(false);}
    };

    // Filtrar auditorías históricas memoizadas
    const auditoriasFiltradas = useMemo(() => {
        return auditorias.filter((a) => {
            if (filtroAuditorias === 'descuadre') return !a.esCoherente;
            if (filtroAuditorias === 'coherentes') return a.esCoherente;
            return true;
        });
    }, [auditorias, filtroAuditorias]);

    return (
        <div className="max-w-7xl mx-auto space-y-8 pb-10">
            {/* Header de la Pantalla */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                        Control y Cuadre de Bidones
                    </h1>
                    <p className="text-sm text-slate-500 font-medium mt-1">
                        Consulta de existencias y rutas reales; llenado registrado en PostgreSQL.
                    </p>
                </div>

                <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
                    {/* Badge del Total de Bidones con control de ajuste integrado */}
                    <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white border border-slate-200/90 text-slate-700 text-xs font-bold shadow-2xs">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                        <span>
                            Total: <strong className="text-slate-900 font-black">{parqueTotalEmpresa}</strong> bidones
                        </span>
                        <button
                            onClick={handleAbrirEditarParque}
                            disabled={!esAdministrador || !inventarioDisponible || cargando}
                            title="Ajuste especial de parque: exclusivo para Administrador"
                            className="ml-1 p-1 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition cursor-pointer disabled:opacity-40"
                        >
                            <Edit2 className="w-3 h-3" />
                        </button>
                    </div>

                    <button
                        onClick={() => setModalLlenadoRapido(true)}
                        disabled={!puedeModificarInventario || !inventarioDisponible || cargando || stockFisico.vacios === 0}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl font-bold text-xs sm:text-sm text-slate-700 bg-white hover:bg-slate-50 border border-slate-200/90 shadow-2xs transition cursor-pointer"
                    >
                        <Plus className="w-4 h-4 text-emerald-600" />
                        <span>Llenar Bidones</span>
                    </button>

                    <button
                        disabled={!puedeModificarInventario || !inventarioDisponible || cargando || guardando}
                        title={!puedeModificarInventario ? 'Solo supervisión y administración pueden registrar cuadres' : 'Registrar conteo total del turno'}
                        onClick={() => {
                            setConteoLlenos(stockFisico.llenos);
                            setConteoVacios(stockFisico.vacios);
                            setConteoEnCustodia(stockFisico.enCustodia);
                            setConteoMermas(stockFisico.mermas);
                            setObservacionEmpleado('');
                            setTurnoCuadre('Manana');
                            setMotivoDescuadre('canje_pendiente');
                            setModalAuditoria(true);
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl font-bold text-white text-xs sm:text-sm bg-emerald-600 hover:bg-emerald-700 shadow-xs transition cursor-pointer"
                    >
                        <FileCheck className="w-4 h-4 text-emerald-100" />
                        <span>Cuadrar Bidones de Hoy</span>
                    </button>
                </div>
            </div>

            {(cargando || errorInventario || !inventarioDisponible) && (
                <div role="status" className={`p-4 rounded-xl border text-sm font-semibold ${errorInventario ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
                    {cargando ? 'Consultando existencias reales…' : errorInventario ? `Error al consultar inventario: ${errorInventario}` : 'No existe inventario inicial registrado en PostgreSQL. No se muestran cantidades ficticias.'}
                    {!cargando && <button type="button" onClick={refrescarInventario} className="ml-4 underline font-bold">Reintentar</button>}
                </div>
            )}
            {!cargando && !errorInventario && inventarioDisponible && <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 p-3 rounded-xl">Existencias sincronizadas con PostgreSQL. {puedeModificarInventario ? 'El llenado registra movimientos reales.' : 'Tu cuenta tiene acceso de consulta; los movimientos requieren supervisión.'} El cuadre total por turno está disponible para supervisión; el desglose histórico por categoría sigue pendiente. Los ajustes de parque necesitan migración aprobada.</div>}
            {/* Toast de Notificación Automática */}
            {toast && (
                <div
                    className={`p-4 rounded-2xl border flex items-center justify-between shadow-xs animate-in fade-in ${
                        toast.tipo === 'aviso'
                            ? 'bg-amber-50 border-amber-200 text-amber-950'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    }`}
                >
                    <div className="flex items-center gap-3">
                        <div
                            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                                toast.tipo === 'aviso'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-100 text-emerald-700'
                            }`}
                        >
                            {toast.tipo === 'aviso' ? <AlertTriangle className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
                        </div>
                        <span className="text-xs sm:text-sm font-semibold">{toast.mensaje}</span>
                    </div>
                    <button
                        onClick={() => setToast(null)}
                        className="text-xs font-bold px-2 py-1 rounded-lg hover:bg-black/5 transition cursor-pointer"
                    >
                        Cerrar
                    </button>
                </div>
            )}

            {/* Panel de Balance Físico de Flota (Ecuación de Conservación de Masa: Llenos + Vacíos + Custodia + Mermas = Total) */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
                    <div>
                        <div className="flex items-center gap-2">
                            <Boxes className="w-5 h-5 text-sky-700" />
                            <h2 className="text-base sm:text-lg font-black text-slate-900">
                                Balance Físico de la Flota de Bidones
                            </h2>
                        </div>
                        <p className="text-xs text-slate-500 font-medium mt-0.5">
                            Ecuación de inventario en tiempo real sobre el parque de envases StarLife.
                        </p>
                    </div>

                    <div className="inline-flex items-center gap-2 font-mono text-xs font-bold px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-800 shadow-2xs self-start sm:self-auto">
                        <span className="text-slate-400">Total Flota:</span>
                        <span className="text-sm font-black text-slate-900">{totalEnVivo}</span>
                        <span className="text-slate-400">/</span>
                        <span className="text-slate-600">{parqueTotalEmpresa}</span>
                    </div>
                </div>

                <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* 1. Llenos */}
                    <div className="p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                1. Llenos en Planta
                            </span>
                            <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                                <CheckCircle2 className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="mt-3">
                            <div className="text-3xl font-black text-slate-900 tracking-tight">
                                {stockFisico.llenos}
                                <span className="text-xs font-semibold text-slate-400 ml-1">bidones</span>
                            </div>
                            <p className="text-xs text-emerald-700 font-medium mt-1">
                                Aptos para despacho inmediato
                            </p>
                        </div>
                    </div>

                    {/* 2. Vacíos */}
                    <div className="p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                2. Vacíos en Planta
                            </span>
                            <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
                                <RefreshCw className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="mt-3">
                            <div className="text-3xl font-black text-slate-900 tracking-tight">
                                {stockFisico.vacios}
                                <span className="text-xs font-semibold text-slate-400 ml-1">bidones</span>
                            </div>
                            <p className="text-xs text-amber-700 font-medium mt-1">
                                En patio para lavado y llenado
                            </p>
                        </div>
                    </div>

                    {/* 3. En Custodia */}
                    <div className="p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                3. En Clientes (Canjes)
                            </span>
                            <div className="w-8 h-8 rounded-lg bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center shrink-0">
                                <Truck className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="mt-3">
                            <div className="text-3xl font-black text-slate-900 tracking-tight">
                                {stockFisico.enCustodia}
                                <span className="text-xs font-semibold text-slate-400 ml-1">bidones</span>
                            </div>
                            <p className="text-xs text-sky-700 font-medium mt-1">
                                En rotación en comercios
                            </p>
                        </div>
                    </div>

                    {/* 4. Mermas */}
                    <div className="p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                4. Mermas / Rotos
                            </span>
                            <div className="w-8 h-8 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center shrink-0">
                                <AlertTriangle className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="mt-3">
                            <div className="text-3xl font-black text-slate-900 tracking-tight">
                                {stockFisico.mermas}
                                <span className="text-xs font-semibold text-slate-400 ml-1">bidones</span>
                            </div>
                            <p className="text-xs text-rose-700 font-medium mt-1">
                                Bajas acumuladas por fisura
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Banner Informativo de Coherencia en Tiempo Real */}
            {!cargando && !errorInventario && inventarioDisponible && <div
                className={`p-3.5 rounded-2xl border flex items-center justify-between transition-colors ${
                    balanceEnVivoCoherente
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                        : 'bg-amber-50/70 border-amber-200 text-amber-900'
                }`}
            >
                <div className="flex items-center gap-2.5 text-xs font-medium">
                    {balanceEnVivoCoherente ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    )}
                    <span>
                        {balanceEnVivoCoherente ? (
                            <>
                                <strong>Balance en Planta Coherente:</strong> La suma de llenos ({stockFisico.llenos}), vacíos ({stockFisico.vacios}), en clientes ({stockFisico.enCustodia}) y mermas ({stockFisico.mermas}) da exactamente <strong>{parqueTotalEmpresa} bidones</strong>.
                            </>
                        ) : (
                            <>
                                <strong>Diferencia del Turno:</strong> La suma actual ({totalEnVivo}) difiere en {diferenciaEnVivo > 0 ? `+${diferenciaEnVivo}` : diferenciaEnVivo} envases respecto al total registrado ({parqueTotalEmpresa}). Se conciliará al cuadrar el turno.
                            </>
                        )}
                    </span>
                </div>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-white/80 border border-black/5">
                    {totalEnVivo} / {parqueTotalEmpresa}
                </span>
            </div>}

            {!cargando && !errorInventario && inventarioDisponible && !rutaActual && <div className="p-5 rounded-2xl border border-slate-200 bg-white text-sm text-slate-600">No hay rutas pendientes o en reparto registradas en PostgreSQL.</div>}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
                <h2 className="font-black text-slate-900">Últimos movimientos de inventario</h2>
                {movimientos.length === 0 ? <p className="text-sm text-slate-500">No hay movimientos registrados.</p> : movimientos.slice(0,8).map(m=><div key={m.id} className="flex justify-between gap-4 text-xs py-2 border-b border-slate-100"><span>{m.tipo}: {m.cantidad} bidones · {m.origen} → {m.destino}</span><span className="text-slate-500">{new Date(m.fecha).toLocaleString('es-PE')}</span></div>)}
            </section>
            {/* SECCIÓN 1: Monitoreo del Camión de Reparto */}
            {rutaActual && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 shadow-xs space-y-6">
                {/* Cabecera de la Movilidad */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center shrink-0">
                            <Truck className="w-6 h-6" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2.5">
                                <h2 className="text-lg font-black text-slate-900 tracking-tight">
                                    {camionData.unidad}
                                </h2>
                                <span className="font-mono text-xs font-bold bg-slate-100 px-2 py-0.5 rounded-md text-slate-700 border border-slate-200">
                                    {camionData.placa}
                                </span>
                            </div>
                            <p className="text-xs text-slate-500 font-medium mt-0.5">
                                Chofer: <strong className="text-slate-800">{camionData.chofer}</strong> · Celular: {camionData.telefono}
                            </p>
                        </div>
                    </div>

                    {/* Acceso Rápido al Chofer */}
                    <div className="flex items-center gap-2">
                        <a
                            href={camionData.telefono ? `https://wa.me/51${camionData.telefono.replace(/\D/g, '')}?text=Hola,%20te%20escribimos%20desde%20planta.` : undefined}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-emerald-700 bg-slate-100 hover:bg-emerald-50 border border-slate-200 transition"
                        >
                            <Phone className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Llamar Chofer</span>
                        </a>
                    </div>
                </div>

                {/* STEPPER VISUAL (3 Etapas de la Movilidad) */}
                <div className="bg-slate-50/80 p-5 rounded-2xl border border-slate-100 space-y-4">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                        <span className="uppercase tracking-wider">Estado de la Unidad en Tiempo Real</span>
                        <span className="text-[11px] font-normal text-slate-400">
                            Estado registrado en la hoja de ruta
                        </span>
                    </div>

                    {/* Línea visual de 3 pasos */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {/* Paso 1: Cargando en Planta */}
                        <div

                            className={`p-3.5 rounded-2xl border transition-all ${
                                estadoRepartidor === 'esperando_carga'
                                    ? 'bg-amber-50 border-amber-300 shadow-xs ring-2 ring-amber-400/20'
                                    : 'bg-white border-slate-200/80 hover:bg-slate-50'
                            }`}
                        >
                            <div className="flex items-center gap-3">
                                <div
                                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                        estadoRepartidor === 'esperando_carga'
                                            ? 'bg-amber-500 text-white'
                                            : 'bg-slate-100 text-slate-500'
                                    }`}
                                >
                                    <PackageCheck className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                    <span className="text-xs font-bold text-slate-900 block truncate">
                                        1. Cargando en Planta
                                    </span>
                                    <span className="text-[11px] text-slate-500 block truncate">
                                        Preparando {camionData.bidonesEnViaje} bidones
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Paso 2: Ya Salió a Ruta */}
                        <div

                            className={`p-3.5 rounded-2xl border transition-all ${
                                estadoRepartidor === 'en_ruta'
                                    ? 'bg-sky-50 border-sky-300 shadow-xs ring-2 ring-sky-400/20'
                                    : 'bg-white border-slate-200/80 hover:bg-slate-50'
                            }`}
                        >
                            <div className="flex items-center gap-3">
                                <div
                                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                        estadoRepartidor === 'en_ruta'
                                            ? 'bg-sky-700 text-white'
                                            : 'bg-slate-100 text-slate-500'
                                    }`}
                                >
                                    <Navigation className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                    <span className="text-xs font-bold text-slate-900 block truncate">
                                        2. Ya Salió a Ruta
                                    </span>
                                    <span className="text-[11px] text-slate-500 block truncate">
                                        Entregando pedidos activos
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Paso 3: Retornando a Planta */}
                        <div

                            className={`p-3.5 rounded-2xl border transition-all ${
                                estadoRepartidor === 'retornando'
                                    ? 'bg-emerald-50 border-emerald-300 shadow-xs ring-2 ring-emerald-400/20'
                                    : 'bg-white border-slate-200/80 hover:bg-slate-50'
                            }`}
                        >
                            <div className="flex items-center gap-3">
                                <div
                                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                        estadoRepartidor === 'retornando'
                                            ? 'bg-emerald-600 text-white'
                                            : 'bg-slate-100 text-slate-500'
                                    }`}
                                >
                                    <RefreshCw className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                    <span className="text-xs font-bold text-slate-900 block truncate">
                                        3. Volviendo a Planta
                                    </span>
                                    <span className="text-[11px] text-slate-500 block truncate">
                                        Con envases vacíos de canje
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Explicación Contextual de Alto UX para el Empleado de Planta */}
                    <div className="p-3 bg-white rounded-2xl border border-slate-200/70 text-xs text-slate-600 flex items-start gap-2.5">
                        <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                        <div>
                            {estadoRepartidor === 'esperando_carga' && (
                                <span>
                                    <strong>En Planta:</strong> La camioneta está en el área de carga de la planta. El personal debe subir los <strong>{camionData.bidonesEnViaje} bidones</strong> listos para que el chofer pueda partir a ruta.
                                </span>
                            )}
                            {estadoRepartidor === 'en_ruta' && (
                                <span>
                                    <strong>En Reparto Activo:</strong> El chofer {camionData.chofer} salió a las <strong>{camionData.horaSalida}</strong> con {camionData.bidonesEnViaje} bidones para entregar en {camionData.rutaActual}. Retorno estimado a planta: <strong>{camionData.horaEstimadaRetorno}</strong>.
                                </span>
                            )}
                            {estadoRepartidor === 'retornando' && (
                                <span>
                                    <strong>En Camino de Retorno:</strong> El chofer terminó de entregar los pedidos y está volviendo a planta con los envases de canje. El área de lavado debe tener lista la línea de desinfección.
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Pedidos que lleva en el viaje */}
                <div className="space-y-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                        Pedidos en Tránsito en esta Salida ({camionData.pedidosAsignados.length}):
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {camionData.pedidosAsignados.map((p, i) => (
                            <div key={i} className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/70 flex items-center justify-between text-xs">
                                <div>
                                    <span className="font-mono font-bold text-slate-700 block">{p.codigo}</span>
                                    <span className="font-bold text-slate-900">{p.cliente}</span>
                                </div>
                                <div className="text-right">
                                    <span className="font-black text-slate-900 text-sm block">{p.cantidad} bidones</span>
                                    <span className="text-[10px] font-bold text-slate-500">{p.pago}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            )}
            {/* SECCIÓN 2: Historial de Cuadres Diarios de Fin de Turno */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden space-y-4">
                <div className="p-6 sm:p-7 border-b border-slate-100 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <div className="flex items-center gap-2">
                                <FileCheck className="w-5 h-5 text-emerald-600" />
                                <h3 className="text-lg font-black text-slate-900">
                                    Historial de Cuadres Diarios
                                </h3>
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                    {auditorias.length} cuadres registrados
                                </span>
                            </div>
                            <p className="text-xs text-slate-500 font-medium mt-1">
                                Registro de cierres para comprobar si el conteo de bidones cuadró exacto o si hubo faltantes.
                            </p>
                        </div>

                        {/* Filtros de Cuadre */}
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setFiltroAuditorias('todas')}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                                    filtroAuditorias === 'todas'
                                        ? 'bg-sky-600 text-white shadow-xs'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                            >
                                Todos ({auditorias.length})
                            </button>
                            <button
                                onClick={() => setFiltroAuditorias('descuadre')}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                                    filtroAuditorias === 'descuadre'
                                        ? 'bg-amber-500 text-white'
                                        : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                                }`}
                            >
                                <AlertTriangle className="w-3.5 h-3.5" />
                                <span>Con Descuadre ({auditorias.filter((a) => !a.esCoherente).length})</span>
                            </button>
                            <button
                                onClick={() => setFiltroAuditorias('coherentes')}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                                    filtroAuditorias === 'coherentes'
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                                }`}
                            >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Cuadre Exacto ({auditorias.filter((a) => a.esCoherente).length})</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Tabla de Cierres de Fin de Día */}
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-slate-700">
                        <thead className="bg-slate-50 text-xs uppercase font-semibold tracking-wider text-slate-500 border-b border-slate-200">
                            <tr>
                                <th className="px-6 py-3.5">Fecha y Turno</th>
                                <th className="px-6 py-3.5">Resultado del Cuadre</th>
                                <th className="px-6 py-3.5">Conteo de Envases</th>
                                <th className="px-6 py-3.5">Motivo / Observación</th>
                                <th className="px-6 py-3.5 text-right">Detalle</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {auditoriasFiltradas.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-8 text-center text-xs text-slate-400">
                                        No hay cuadres registrados con el filtro seleccionado.
                                    </td>
                                </tr>
                            ) : (
                                auditoriasFiltradas.map((aud) => (
                                    <tr key={aud.id} className="hover:bg-slate-50/70 transition">
                                        {/* Fecha */}
                                        <td className="px-6 py-4 font-bold text-slate-900 text-xs">
                                            <div>{aud.fecha}</div>
                                            <span className="font-mono text-[10px] text-slate-400 font-normal">
                                                {aud.id} · {aud.turno || "Turno no disponible"} · {aud.responsable}
                                            </span>
                                        </td>

                                        {/* Diagnóstico */}
                                        <td className="px-6 py-4">
                                            {aud.esCoherente ? (
                                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                                    Cuadre Exacto ({aud.totalCalculado} / {aud.parqueTotal ?? parqueTotalEmpresa})
                                                </span>
                                            ) : (
                                                <div>
                                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                                                        Descuadre ({aud.diferencia > 0 ? `+${aud.diferencia}` : aud.diferencia} envases)
                                                    </span>
                                                    <span className="block text-[11px] text-slate-400 font-normal mt-0.5">
                                                        Total contado: {aud.totalCalculado} de {aud.parqueTotal ?? parqueTotalEmpresa}
                                                    </span>
                                                </div>
                                            )}
                                        </td>

                                        {/* Desglose */}
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                                                <span className="text-emerald-700 font-bold">{aud.llenos} llenos</span>
                                                <span>·</span>
                                                <span className="text-amber-700 font-bold">{aud.vacios} vacíos</span>
                                                <span>·</span>
                                                <span className="text-sky-700 font-bold">{aud.enCustodia} clientes</span>
                                                <span>·</span>
                                                <span className="text-rose-700 font-bold">{aud.mermas} mermas</span>
                                            </div>
                                        </td>

                                        {/* Motivo y Observación */}
                                        <td className="px-6 py-4 max-w-sm">
                                            <div className="font-bold text-slate-900 text-xs">
                                                {aud.motivo}
                                            </div>
                                            <p className="text-xs text-slate-500 font-normal truncate mt-0.5" title={aud.observacion}>
                                                {aud.observacion}
                                            </p>
                                        </td>

                                        {/* Acción Ver Detalle */}
                                        <td className="px-6 py-4 text-right">
                                            <button
                                                onClick={() => setAuditoriaDetalle(aud)}
                                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
                                            >
                                                <Eye className="w-3.5 h-3.5 text-slate-500" />
                                                <span>Ver Cuadre</span>
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* MODAL: Alta o baja auditable del parque, sin redistribución ficticia. */}
            {modalEditarParque && createPortal(
                <div className="fixed inset-0 z-[9999] bg-slate-900/65 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-black text-slate-900">Ajuste del parque de bidones</h3>
                            <button type="button" onClick={() => setModalEditarParque(false)} disabled={guardando}><X className="w-5 h-5" /></button>
                        </div>
                        <p className="text-xs text-slate-600">Solo altas y bajas físicas de bidones vacíos en planta. Cada ajuste requiere un motivo y un comprobante en PostgreSQL. No se redistribuyen automáticamente existencias entre categorías.</p>
                        {!esAdministrador && <p className="text-xs text-amber-700">Solo el Administrador puede realizar ajustes del parque.</p>}
                        <form className="space-y-4" onSubmit={handleGuardarParqueTotal}>
                            <div className="grid grid-cols-2 gap-3">
                                <label className="text-xs font-bold text-slate-700">Operación
                                    <select value={tipoAjuste} onChange={e=>setTipoAjuste(e.target.value)} className="mt-1 w-full border rounded-lg p-2">
                                        <option value="Alta">Alta</option><option value="Baja">Baja</option>
                                    </select>
                                </label>
                                <label className="text-xs font-bold text-slate-700">Cantidad
                                    <input type="number" min="1" max="100000" step="1" required value={cantidadAjuste} onChange={e=>setCantidadAjuste(e.target.value)} className="mt-1 w-full border rounded-lg p-2" />
                                </label>
                            </div>
                            <p className="text-xs text-slate-600">Parque actual: <strong>{parqueTotalEmpresa}</strong> · Vacíos disponibles para baja: <strong>{stockFisico.vacios}</strong></p>
                            <label className="block text-xs font-bold text-slate-700">Motivo de ajuste
                                <textarea required minLength={10} maxLength={250} rows={3} value={motivoAjuste} onChange={e=>setMotivoAjuste(e.target.value)} placeholder="Ej.: Compra documentada de bidones vacíos" className="mt-1 w-full border rounded-lg p-3" />
                            </label>
                            <div className="flex gap-3">
                                <button type="button" onClick={() => setModalEditarParque(false)} disabled={guardando} className="flex-1 p-3 rounded-xl bg-slate-100 text-slate-700 font-bold">Cancelar</button>
                                <button type="submit" disabled={guardando || !esAdministrador || !Number.isSafeInteger(Number(cantidadAjuste)) || Number(cantidadAjuste)<1 || motivoAjuste.trim().length<10} className="flex-1 p-3 rounded-xl bg-emerald-600 text-white font-bold disabled:opacity-50">{guardando?'Guardando...':'Registrar ajuste'}</button>
                            </div>
                        </form>
                    </div>
                </div>, document.body
            )}

            {/* MODAL: Llenado Rápido de Bidones */}
            {modalLlenadoRapido && createPortal(
                <div className="fixed inset-0 z-[9999] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
                    <div
                        className="bg-white rounded-2xl p-5 sm:p-8 max-w-md w-full shadow-xl border border-slate-200 animate-in zoom-in-95 duration-200 space-y-5 max-h-[92vh] overflow-y-auto no-scrollbar"
                        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                    >
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <div>
                                <h3 className="text-lg font-black text-slate-900">
                                    Llenado de Bidones 20L
                                </h3>
                                <p className="text-xs text-slate-500 font-medium">
                                    Traslada envases de vacíos en planta hacia llenos listos.
                                </p>
                            </div>
                            <button
                                onClick={() => setModalLlenadoRapido(false)}
                                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleConfirmarLlenado} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                    Cantidad de Envases Llenados:
                                </label>
                                <input
                                    type="number"
                                    min={1}
                                    max={stockFisico.vacios}
                                    value={cantidadLlenar}
                                    onChange={(e) => setCantidadLlenar(e.target.value)}
                                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 text-slate-900 font-black text-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                                    required
                                />
                                <span className="text-[11px] text-slate-500 font-medium mt-1.5 block">
                                    Actualmente hay {stockFisico.vacios} envases vacíos disponibles en planta.
                                </span>
                            </div>

                            <div className="pt-2 flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setModalLlenadoRapido(false)}
                                    className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit" disabled={guardando || !inventarioDisponible}
                                    className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs transition cursor-pointer"
                                >
                                    Confirmar Llenado
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            {/* MODAL: Cuadre y Conciliación de Turno */}
            {modalAuditoria && createPortal(
                <div className="fixed inset-0 z-[9999] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
                    <div
                        className="bg-white rounded-2xl p-4 sm:p-5 max-w-2xl w-full shadow-xl border border-slate-200 animate-in zoom-in-95 duration-200 space-y-3.5 max-h-[92vh] overflow-y-auto overflow-x-hidden no-scrollbar"
                        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                    >
                        {/* Header Ejecutivo del Modal */}
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200/80 flex items-center justify-center shrink-0 shadow-2xs">
                                    <FileCheck className="w-5 h-5 text-emerald-600" />
                                </div>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                                            Cuadre y Conciliación de Turno
                                        </h3>
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200 shrink-0">
                                            Turno Activo
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 font-medium">
                                        Balance operativo físico · Parque total: <strong className="text-slate-800 font-bold">{parqueTotalEmpresa} bidones</strong>
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={handleCargarStockActual}
                                    title="Cargar las cantidades registradas actualmente en planta"
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition cursor-pointer"
                                >
                                    <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                                    <span className="hidden sm:inline">Cargar Actual</span>
                                </button>
                                <button
                                    onClick={() => setModalAuditoria(false)}
                                    className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        {/* Panel de Estado y Distribución Operativa (Stacked Progress Bar) */}
                        <div className="bg-slate-50/80 border border-slate-200/90 rounded-2xl p-3.5 space-y-2.5 shadow-2xs">
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2 min-w-0">
                                    {esCoherenteFormulario ? (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100/90 text-emerald-800 border border-emerald-300 shrink-0">
                                            <span className="w-2 h-2 rounded-full bg-emerald-600" />
                                            Cuadre Conciliado (100%)
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100/90 text-amber-900 border border-amber-300 shrink-0">
                                            <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                                            Descuadre ({diferenciaFormulario > 0 ? `+${diferenciaFormulario}` : diferenciaFormulario} envases)
                                        </span>
                                    )}

                                    <span className="text-xs text-slate-600 font-medium truncate hidden sm:inline">
                                        {esCoherenteFormulario
                                            ? 'Todos los envases están balanceados con el inventario de StarLife.'
                                            : diferenciaFormulario < 0
                                            ? `Faltan ${Math.abs(diferenciaFormulario)} envases para completar los ${parqueTotalEmpresa} registrados.`
                                            : `Hay ${diferenciaFormulario} envases en exceso respecto al parque total registrado.`}
                                    </span>
                                </div>

                                <div className="shrink-0 text-right">
                                    <span className="text-xl font-black font-mono tracking-tight text-slate-900">
                                        {totalFormulario}
                                    </span>
                                    <span className="text-xs text-slate-400 font-bold ml-1">
                                        / {parqueTotalEmpresa}
                                    </span>
                                </div>
                            </div>

                            {/* Barra Segmentada de Distribución en Porcentajes */}
                            <div className="space-y-1.5">
                                <div className="h-2 w-full bg-slate-200/80 rounded-full flex overflow-hidden shadow-inner">
                                    <div
                                        style={{ width: `${Math.min(100, Math.max(0, ((parseInt(conteoLlenos) || 0) / totalBaseParaPct) * 100))}%` }}
                                        className="bg-emerald-500 transition-all duration-300"
                                        title={`Llenos en Planta: ${conteoLlenos} (${pctLlenos}%)`}
                                    />
                                    <div
                                        style={{ width: `${Math.min(100, Math.max(0, ((parseInt(conteoVacios) || 0) / totalBaseParaPct) * 100))}%` }}
                                        className="bg-amber-400 transition-all duration-300"
                                        title={`Vacíos en Planta: ${conteoVacios} (${pctVacios}%)`}
                                    />
                                    <div
                                        style={{ width: `${Math.min(100, Math.max(0, ((parseInt(conteoEnCustodia) || 0) / totalBaseParaPct) * 100))}%` }}
                                        className="bg-sky-500 transition-all duration-300"
                                        title={`En Clientes: ${conteoEnCustodia} (${pctEnCustodia}%)`}
                                    />
                                    <div
                                        style={{ width: `${Math.min(100, Math.max(0, ((parseInt(conteoMermas) || 0) / totalBaseParaPct) * 100))}%` }}
                                        className="bg-rose-500 transition-all duration-300"
                                        title={`Mermas / Rotos: ${conteoMermas} (${pctMermas}%)`}
                                    />
                                </div>

                                <div className="flex flex-wrap items-center justify-between text-[11px] font-medium text-slate-600 gap-y-1">
                                    <div className="flex items-center gap-1.5">
                                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                                        <span className="font-bold text-slate-800">{conteoLlenos}</span>
                                        <span className="text-slate-500">Llenos ({pctLlenos}%)</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                                        <span className="font-bold text-slate-800">{conteoVacios}</span>
                                        <span className="text-slate-500">Vacíos ({pctVacios}%)</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <span className="w-2 h-2 rounded-full bg-sky-500 shrink-0" />
                                        <span className="font-bold text-slate-800">{conteoEnCustodia}</span>
                                        <span className="text-slate-500">Clientes ({pctEnCustodia}%)</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                                        <span className="font-bold text-slate-800">{conteoMermas}</span>
                                        <span className="text-slate-500">Mermas ({pctMermas}%)</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <form onSubmit={handleGuardarAuditoria} className="space-y-3">
                            <div className="text-xs rounded-xl p-3 bg-sky-50 text-sky-900 border border-sky-200">
                                Se guardarán el total físico, la diferencia, el turno y la observación. El desglose por categoría solo sirve para calcular el total; la tabla actual no puede conservarlo históricamente. Este registro no modifica el stock.
                            </div>
                            <label className="block text-xs font-bold text-slate-700">Turno del conteo
                                <select value={turnoCuadre} onChange={e=>setTurnoCuadre(e.target.value)} className="ml-3 px-3 py-2 border rounded-lg bg-white">
                                    <option value="Manana">Mañana</option><option value="Tarde">Tarde</option><option value="Noche">Noche</option>
                                </select>
                            </label>
                            {/* 4 Tarjetas de Conteo Operativo con anclaje visual sutil */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 min-w-0">
                                {/* Tarjeta 1: Llenos en Planta */}
                                <div className="bg-white rounded-2xl border border-slate-200/90 hover:border-slate-300 p-3 shadow-2xs hover:shadow-xs transition-all relative overflow-hidden space-y-2 min-w-0">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <div className="w-6 h-6 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                                                <CheckCircle2 className="w-3.5 h-3.5" />
                                            </div>
                                            <div className="min-w-0">
                                                <span className="text-xs font-bold text-slate-900 block truncate">
                                                    Llenos en Planta
                                                </span>
                                                <span className="text-[10px] text-slate-400 font-medium block">
                                                    Disponibles para despacho
                                                </span>
                                            </div>
                                        </div>
                                        <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-md">
                                            {pctLlenos}%
                                        </span>
                                    </div>

                                    <div className="pt-0.5">
                                        <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50/60 p-0.5 shadow-2xs">
                                            <button
                                                type="button"
                                                onClick={() => ajustarConteo('llenos', -1)}
                                                className="w-8 h-8 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white flex items-center justify-center transition active:scale-95 cursor-pointer shadow-2xs"
                                                title="Restar 1"
                                            >
                                                <Minus className="w-4 h-4" />
                                            </button>
                                            <input
                                                type="number"
                                                min={0}
                                                value={conteoLlenos}
                                                onChange={(e) => setConteoLlenos(Math.max(0, parseInt(e.target.value) || 0))}
                                                className="flex-1 text-center font-black font-mono text-xl text-slate-900 bg-transparent focus:outline-none focus:bg-white rounded-md py-0.5 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                                required
                                            />
                                            <button
                                                type="button"
                                                onClick={() => ajustarConteo('llenos', 1)}
                                                className="w-8 h-8 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white flex items-center justify-center transition active:scale-95 cursor-pointer shadow-2xs"
                                                title="Sumar 1"
                                            >
                                                <Plus className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {/* Tarjeta 2: Vacíos en Planta */}
                                <div className="bg-white rounded-2xl border border-slate-200/90 hover:border-slate-300 p-3 shadow-2xs hover:shadow-xs transition-all relative overflow-hidden space-y-2 min-w-0">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <div className="w-6 h-6 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                                                <RefreshCw className="w-3.5 h-3.5" />
                                            </div>
                                            <div className="min-w-0">
                                                <span className="text-xs font-bold text-slate-900 block truncate">
                                                    Vacíos en Planta
                                                </span>
                                                <span className="text-[10px] text-slate-400 font-medium block">
                                                    Lavado y desinfección
                                                </span>
                                            </div>
                                        </div>
                                        <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-md">
                                            {pctVacios}%
                                        </span>
                                    </div>

                                    <div className="pt-0.5">
                                        <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50/60 p-0.5 shadow-2xs">
                                            <button
                                                type="button"
                                                onClick={() => ajustarConteo('vacios', -1)}
                                                className="w-8 h-8 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white flex items-center justify-center transition active:scale-95 cursor-pointer shadow-2xs"
                                                title="Restar 1"
                                            >
                                                <Minus className="w-4 h-4" />
                                            </button>
                                            <input
                                                type="number"
                                                min={0}
                                                value={conteoVacios}
                                                onChange={(e) => setConteoVacios(Math.max(0, parseInt(e.target.value) || 0))}
                                                className="flex-1 text-center font-black font-mono text-xl text-slate-900 bg-transparent focus:outline-none focus:bg-white rounded-md py-0.5 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                                required
                                            />
                                            <button
                                                type="button"
                                                onClick={() => ajustarConteo('vacios', 1)}
                                                className="w-8 h-8 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white flex items-center justify-center transition active:scale-95 cursor-pointer shadow-2xs"
                                                title="Sumar 1"
                                            >
                                                <Plus className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {/* Tarjeta 3: En Clientes (Canjes) */}
                                <div className="bg-white rounded-2xl border border-slate-200/90 hover:border-slate-300 p-3 shadow-2xs hover:shadow-xs transition-all relative overflow-hidden space-y-2 min-w-0">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <div className="w-6 h-6 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                                                <Truck className="w-3.5 h-3.5" />
                                            </div>
                                            <div className="min-w-0">
                                                <span className="text-xs font-bold text-slate-900 block truncate">
                                                    En Clientes (Canjes)
                                                </span>
                                                <span className="text-[10px] text-slate-400 font-medium block">
                                                    En rotación comercial
                                                </span>
                                            </div>
                                        </div>
                                        <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-md">
                                            {pctEnCustodia}%
                                        </span>
                                    </div>

                                    <div className="pt-0.5">
                                        <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50/60 p-0.5 shadow-2xs">
                                            <button
                                                type="button"
                                                onClick={() => ajustarConteo('enCustodia', -1)}
                                                className="w-8 h-8 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white flex items-center justify-center transition active:scale-95 cursor-pointer shadow-2xs"
                                                title="Restar 1"
                                            >
                                                <Minus className="w-4 h-4" />
                                            </button>
                                            <input
                                                type="number"
                                                min={0}
                                                value={conteoEnCustodia}
                                                onChange={(e) => setConteoEnCustodia(Math.max(0, parseInt(e.target.value) || 0))}
                                                className="flex-1 text-center font-black font-mono text-xl text-slate-900 bg-transparent focus:outline-none focus:bg-white rounded-md py-0.5 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                                required
                                            />
                                            <button
                                                type="button"
                                                onClick={() => ajustarConteo('enCustodia', 1)}
                                                className="w-8 h-8 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white flex items-center justify-center transition active:scale-95 cursor-pointer shadow-2xs"
                                                title="Sumar 1"
                                            >
                                                <Plus className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {/* Tarjeta 4: Mermas / Rotos */}
                                <div className="bg-white rounded-2xl border border-slate-200/90 hover:border-slate-300 p-3 shadow-2xs hover:shadow-xs transition-all relative overflow-hidden space-y-2 min-w-0">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <div className="w-6 h-6 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                                                <AlertTriangle className="w-3.5 h-3.5" />
                                            </div>
                                            <div className="min-w-0">
                                                <span className="text-xs font-bold text-slate-900 block truncate">
                                                    Mermas / Rotos
                                                </span>
                                                <span className="text-[10px] text-slate-400 font-medium block">
                                                    Envases dados de baja
                                                </span>
                                            </div>
                                        </div>
                                        <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-md">
                                            {pctMermas}%
                                        </span>
                                    </div>

                                    <div className="pt-0.5">
                                        <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50/60 p-0.5 shadow-2xs">
                                            <button
                                                type="button"
                                                onClick={() => ajustarConteo('mermas', -1)}
                                                className="w-8 h-8 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white flex items-center justify-center transition active:scale-95 cursor-pointer shadow-2xs"
                                                title="Restar 1"
                                            >
                                                <Minus className="w-4 h-4" />
                                            </button>
                                            <input
                                                type="number"
                                                min={0}
                                                value={conteoMermas}
                                                onChange={(e) => setConteoMermas(Math.max(0, parseInt(e.target.value) || 0))}
                                                className="flex-1 text-center font-black font-mono text-xl text-slate-900 bg-transparent focus:outline-none focus:bg-white rounded-md py-0.5 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                                required
                                            />
                                            <button
                                                type="button"
                                                onClick={() => ajustarConteo('mermas', 1)}
                                                className="w-8 h-8 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white flex items-center justify-center transition active:scale-95 cursor-pointer shadow-2xs"
                                                title="Sumar 1"
                                            >
                                                <Plus className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Justificación Operativa en caso de Descuadre */}
                            {!esCoherenteFormulario && (
                                <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2 animate-in fade-in">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                                            Motivo operativo de la diferencia detectada:
                                        </span>
                                        <span className="text-[11px] font-bold text-amber-800">
                                            {diferenciaFormulario > 0 ? `+${diferenciaFormulario}` : diferenciaFormulario} envases
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                        {OPCIONES_DESCUADRE.map((op) => {
                                            const IconoOp = op.icono;
                                            const activo = motivoDescuadre === op.id;
                                            return (
                                                <button
                                                    key={op.id}
                                                    type="button"
                                                    onClick={() => setMotivoDescuadre(op.id)}
                                                    className={`p-2 rounded-xl border text-left flex items-center gap-2 transition cursor-pointer ${
                                                        activo
                                                            ? 'bg-white border-amber-500 text-amber-950 font-bold shadow-2xs ring-1 ring-amber-500'
                                                            : 'bg-white/80 border-slate-200/90 text-slate-700 hover:bg-white text-xs font-medium'
                                                    }`}
                                                >
                                                    <IconoOp className={`w-3.5 h-3.5 shrink-0 ${activo ? 'text-amber-700' : 'text-slate-400'}`} />
                                                    <span className="text-xs leading-tight truncate">{op.label}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Observación Opcional */}
                            <div>
                                <input
                                    type="text"
                                    value={observacionEmpleado}
                                    onChange={(e) => setObservacionEmpleado(e.target.value)}
                                    placeholder={esCoherenteFormulario ? 'Observación opcional (máximo 75 caracteres)' : 'Describe la diferencia (mínimo 5 caracteres)'}
                                    maxLength={75}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 shadow-2xs transition"
                                />
                            </div>

                            {/* Botones de Acción */}
                            <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setModalAuditoria(false)}
                                    className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={guardando || !puedeModificarInventario}
                                    className={`px-5 py-2.5 rounded-xl text-xs font-bold text-white transition-all shadow-xs flex items-center gap-2 cursor-pointer ${
                                        esCoherenteFormulario
                                            ? 'bg-emerald-600 hover:bg-emerald-700 active:scale-98'
                                            : 'bg-amber-600 hover:bg-amber-700 active:scale-98'
                                    }`}
                                >
                                    {esCoherenteFormulario ? (
                                        <CheckCircle2 className="w-4 h-4 text-emerald-100" />
                                    ) : (
                                        <AlertTriangle className="w-4 h-4 text-amber-100" />
                                    )}
                                    <span>
                                        {guardando ? 'Guardando…' : esCoherenteFormulario ? 'Confirmar Cuadre' : 'Guardar con Observación'}
                                    </span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            {/* MODAL: Inspección de Detalle de Auditoría Pasada */}
            {auditoriaDetalle && createPortal(
                <div className="fixed inset-0 z-[9999] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
                    <div
                        className="bg-white rounded-2xl p-5 sm:p-7 max-w-md w-full shadow-xl border border-slate-200 animate-in zoom-in-95 duration-200 space-y-4 max-h-[90vh] overflow-y-auto no-scrollbar"
                        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                    >
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <div>
                                <span className="font-mono text-xs font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                                    {auditoriaDetalle.id}
                                </span>
                                <h3 className="text-lg font-black text-slate-900 mt-1">
                                    Detalle del Cuadre de Bidones
                                </h3>
                                <p className="text-xs text-slate-500 font-medium">{auditoriaDetalle.fecha} · {auditoriaDetalle.turno || 'Turno no disponible'}</p>
                            </div>
                            <button
                                onClick={() => setAuditoriaDetalle(null)}
                                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Estado */}
                        <div
                            className={`p-3.5 rounded-2xl border flex items-center gap-3 ${
                                auditoriaDetalle.esCoherente
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                    : 'bg-amber-50 border-amber-300 text-amber-900'
                            }`}
                        >
                            {auditoriaDetalle.esCoherente ? (
                                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                            ) : (
                                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                            )}
                            <div className="text-xs">
                                <span className="font-bold block">
                                    {auditoriaDetalle.esCoherente
                                        ? `Cuadre Exacto (${auditoriaDetalle.totalCalculado} de ${auditoriaDetalle.parqueTotal ?? parqueTotalEmpresa})`
                                        : `Descuadre de ${auditoriaDetalle.diferencia > 0 ? `+${auditoriaDetalle.diferencia}` : auditoriaDetalle.diferencia} envases (${auditoriaDetalle.totalCalculado} de ${auditoriaDetalle.parqueTotal ?? parqueTotalEmpresa})`}
                                </span>
                                <span className="opacity-80 font-medium">{auditoriaDetalle.motivo}</span>
                            </div>
                        </div>

                        {/* Desglose */}
                        <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 space-y-2 text-xs">
                            <div className="flex justify-between font-medium">
                                <span className="text-slate-600">Llenos en Planta:</span>
                                <span className="font-bold text-slate-900">{auditoriaDetalle.llenos}</span>
                            </div>
                            <div className="flex justify-between font-medium">
                                <span className="text-slate-600">Vacíos en Planta:</span>
                                <span className="font-bold text-slate-900">{auditoriaDetalle.vacios}</span>
                            </div>
                            <div className="flex justify-between font-medium">
                                <span className="text-slate-600">En Custodia de Clientes:</span>
                                <span className="font-bold text-slate-900">{auditoriaDetalle.enCustodia}</span>
                            </div>
                            <div className="flex justify-between font-medium">
                                <span className="text-slate-600">Mermas / Rotos:</span>
                                <span className="font-bold text-slate-900">{auditoriaDetalle.mermas}</span>
                            </div>
                            <div className="border-t border-slate-200 pt-2 flex justify-between font-black text-sm">
                                <span className="text-slate-900">Total Físico Contado:</span>
                                <span className="text-slate-900">{auditoriaDetalle.totalCalculado}</span>
                            </div>
                        </div>

                        {/* Observación del Empleado */}
                        <div className="space-y-1">
                            <span className="text-xs font-bold text-slate-700 block">Detalle u Observación Registrada:</span>
                            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 text-xs text-slate-700 leading-relaxed font-medium">
                                {auditoriaDetalle.motivo || 'Sin observación'}
                            </div>
                        </div>

                        <div className="pt-2">
                            <button
                                onClick={() => setAuditoriaDetalle(null)}
                                className="w-full py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
                            >
                                Cerrar Detalle
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}
