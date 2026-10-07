import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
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
    // Total de Envases de StarLife (Configurable por el empleado)
    const [parqueTotalEmpresa, setParqueTotalEmpresa] = useState(() => {
        const guardado = localStorage.getItem('starlife_parque_total_bidones');
        return guardado ? parseInt(guardado) : 500;
    });

    // Stock Físico Activo (Totalmente dinámico según el total o conteo del empleado)
    const [stockFisico, setStockFisico] = useState(() => {
        const guardadoStock = localStorage.getItem('starlife_stock_fisico_planta');
        if (guardadoStock) {
            try {
                const data = JSON.parse(guardadoStock);
                const suma = (data.llenos || 0) + (data.vacios || 0) + (data.enCustodia || 0) + (data.mermas || 0);
                if (suma === parqueTotalEmpresa) {
                    return data;
                }
            } catch (e) {
                console.error(e);
            }
        }
        return calcularDistribucionSegunTotal(parqueTotalEmpresa);
    });

    // Modal Ajustar Total y Distribución
    const [modalEditarParque, setModalEditarParque] = useState(false);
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

    // Persistir stock físico en localStorage
    useEffect(() => {
        localStorage.setItem('starlife_stock_fisico_planta', JSON.stringify(stockFisico));
    }, [stockFisico]);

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
        setNuevoParqueTotalInput(parqueTotalEmpresa);
        setEdicionStock({ ...stockFisico });
        setModalEditarParque(true);
    };

    // Auto-recalcular distribución proporcional en el modal de parque total
    const handleRecalcularDistribucion = (totalTarget) => {
        const target = parseInt(totalTarget) || 0;
        if (target <= 0) return;
        const dist = calcularDistribucionSegunTotal(target);
        setEdicionStock(dist);
    };

    // Guardar parque total configurado y sincronizar stock
    const handleGuardarParqueTotal = (e) => {
        e.preventDefault();
        const valor = parseInt(nuevoParqueTotalInput) || 0;
        if (valor <= 0) return;

        // Comprobamos si la suma de edicionStock coincide con el nuevo total
        const sumaEditada =
            (parseInt(edicionStock.llenos) || 0) +
            (parseInt(edicionStock.vacios) || 0) +
            (parseInt(edicionStock.enCustodia) || 0) +
            (parseInt(edicionStock.mermas) || 0);

        let stockFinal = edicionStock;
        if (sumaEditada !== valor) {
            stockFinal = calcularDistribucionSegunTotal(valor);
        }

        setParqueTotalEmpresa(valor);
        setStockFisico(stockFinal);
        localStorage.setItem('starlife_parque_total_bidones', String(valor));
        localStorage.setItem('starlife_stock_fisico_planta', JSON.stringify(stockFinal));
        setModalEditarParque(false);
        setToast({
            tipo: 'exito',
            mensaje: `Total de bidones actualizado a ${valor} bidones. Las cantidades se sincronizaron dinámicamente.`
        });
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

    // Estado del Camión Único de Reparto (Sincronizado con el repartidor)
    // Estados posibles: 'esperando_carga', 'en_ruta', 'retornando'
    const [estadoRepartidor, setEstadoRepartidor] = useState('en_ruta');

    const camionData = {
        unidad: 'Unidad 01 · Camioneta StarLife',
        placa: 'H2B-814',
        chofer: 'Marcos Benites',
        telefono: '942 909 367',
        capacidadMax: Math.min(50, parqueTotalEmpresa),
        bidonesEnViaje: Math.min(35, Math.max(5, Math.floor(parqueTotalEmpresa * 0.3))),
        rutaActual: 'Chimbote Centro y Zona Industrial',
        horaSalida: '09:15 AM',
        horaEstimadaRetorno: '01:30 PM',
        pedidosAsignados: [
            { codigo: '#SL-1052', cliente: 'Bodega San Martín', cantidad: 5, pago: 'Cancelado Yape' },
            { codigo: '#SL-1048', cliente: 'Minimarket Don Pepe', cantidad: 15, pago: 'Efectivo en destino' },
            { codigo: '#SL-1041', cliente: 'Restaurante El Puerto', cantidad: 15, pago: 'Cancelado Yape' }
        ]
    };

    // Historial de Auditorías Diarias de Fin de Día
    const [auditorias, setAuditorias] = useState(() => {
        const guardadas = localStorage.getItem('starlife_auditorias_planta');
        if (guardadas) {
            try {
                return JSON.parse(guardadas);
            } catch (e) {
                console.error(e);
            }
        }
        return [
            {
                id: 'aud-03',
                fecha: 'Ayer, 07:45 PM',
                fechaCorta: '27 Set 2026',
                esCoherente: true,
                diferencia: 0,
                llenos: 145,
                vacios: 62,
                enCustodia: 285,
                mermas: 8,
                totalCalculado: 500,
                parqueTotal: 500,
                motivo: 'Cuadre perfecto',
                observacion: 'Cierre del día sin incidencias. Todos los canjes retornaron en la unidad de reparto.',
                responsable: 'Admin Planta'
            },
            {
                id: 'aud-02',
                fecha: '26 Set 2026, 08:10 PM',
                fechaCorta: '26 Set 2026',
                esCoherente: false,
                diferencia: -2,
                llenos: 140,
                vacios: 65,
                enCustodia: 285,
                mermas: 8,
                totalCalculado: 498,
                parqueTotal: 500,
                motivo: 'Canjes pendientes por recoger',
                observacion: 'En Minimarket Don Pepe no tenían los 2 envases vacíos a mano. Chofer coordinó recogerlos en la primera ruta del día hábil siguiente.',
                responsable: 'Admin Planta'
            },
            {
                id: 'aud-01',
                fecha: '25 Set 2026, 07:30 PM',
                fechaCorta: '25 Set 2026',
                esCoherente: true,
                diferencia: 0,
                llenos: 155,
                vacios: 52,
                enCustodia: 285,
                mermas: 8,
                totalCalculado: 500,
                parqueTotal: 500,
                motivo: 'Cuadre perfecto',
                observacion: 'Cierre de semana completo. Total de bidones cuadrado en físico.',
                responsable: 'Admin Planta'
            }
        ];
    });

    // Guardar auditorías en localStorage
    useEffect(() => {
        localStorage.setItem('starlife_auditorias_planta', JSON.stringify(auditorias));
    }, [auditorias]);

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
    const balanceEnVivoCoherente = totalEnVivo === parqueTotalEmpresa;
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

    // Guardar Cuadre de Bidones de Hoy
    const handleGuardarAuditoria = (e) => {
        e.preventDefault();

        const hora = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
        const fecha = new Date().toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: 'numeric' });

        const motivoEncontrado = OPCIONES_DESCUADRE.find((op) => op.id === motivoDescuadre)?.label || 'Observación operativa manual';
        const motivoTexto = esCoherenteFormulario ? 'Cuadre perfecto' : motivoEncontrado;

        const nuevaAuditoria = {
            id: `aud-${Date.now()}`,
            fecha: `Hoy, ${hora}`,
            fechaCorta: fecha,
            esCoherente: esCoherenteFormulario,
            diferencia: diferenciaFormulario,
            llenos: parseInt(conteoLlenos) || 0,
            vacios: parseInt(conteoVacios) || 0,
            enCustodia: parseInt(conteoEnCustodia) || 0,
            mermas: parseInt(conteoMermas) || 0,
            totalCalculado: totalFormulario,
            parqueTotal: parqueTotalEmpresa,
            motivo: motivoTexto,
            observacion: observacionEmpleado.trim() || (esCoherenteFormulario ? 'Cierre de jornada balanceado sin observaciones.' : 'Sin detalle adicional especificado.'),
            responsable: 'Admin Planta'
        };

        // Actualizar el stock físico activo con los números finales auditados
        setStockFisico({
            llenos: nuevaAuditoria.llenos,
            vacios: nuevaAuditoria.vacios,
            enCustodia: nuevaAuditoria.enCustodia,
            mermas: nuevaAuditoria.mermas
        });

        setAuditorias([nuevaAuditoria, ...auditorias]);
        setModalAuditoria(false);

        setToast({
            tipo: esCoherenteFormulario ? 'exito' : 'aviso',
            mensaje: esCoherenteFormulario
                ? `¡Cuadre Confirmado! El balance de ${parqueTotalEmpresa} bidones cuadró al 100%.`
                : `Cuadre registrado con observación (${diferenciaFormulario > 0 ? `+${diferenciaFormulario}` : diferenciaFormulario} envases). Quedó archivado para inspección.`
        });
    };

    // Handler de Llenado Rápido (para pasar envases de vacíos a llenos)
    const handleConfirmarLlenado = (e) => {
        e.preventDefault();
        const cant = parseInt(cantidadLlenar) || 0;
        if (cant <= 0) return;

        setStockFisico((prev) => ({
            ...prev,
            llenos: prev.llenos + cant,
            vacios: Math.max(0, prev.vacios - cant)
        }));
        setModalLlenadoRapido(false);

        setToast({
            tipo: 'exito',
            mensaje: `¡Lote ingresado! Se pasaron +${cant} envases de vacíos a llenos disponibles.`
        });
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
                        Monitoreo de envases en planta, camioneta de reparto y cuadre de fin de turno.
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
                            className="ml-1 p-1 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition cursor-pointer"
                            title="Cambiar la cantidad total de bidones que posee StarLife"
                        >
                            <Edit2 className="w-3 h-3" />
                        </button>
                    </div>

                    <button
                        onClick={() => setModalLlenadoRapido(true)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl font-bold text-xs sm:text-sm text-slate-700 bg-white hover:bg-slate-50 border border-slate-200/90 shadow-2xs transition cursor-pointer"
                    >
                        <Plus className="w-4 h-4 text-emerald-600" />
                        <span>Llenar Bidones</span>
                    </button>

                    <button
                        onClick={() => {
                            setConteoLlenos(stockFisico.llenos);
                            setConteoVacios(stockFisico.vacios);
                            setConteoEnCustodia(stockFisico.enCustodia);
                            setConteoMermas(stockFisico.mermas);
                            setObservacionEmpleado('');
                            setMotivoDescuadre('canje_pendiente');
                            setModalAuditoria(true);
                        }}
                        className="inline-flex items-center gap-2 px-4.5 py-2.5 rounded-2xl font-bold text-white text-xs sm:text-sm bg-emerald-600 hover:bg-emerald-700 shadow-xs transition cursor-pointer"
                    >
                        <FileCheck className="w-4 h-4 text-emerald-100" />
                        <span>Cuadrar Bidones de Hoy</span>
                    </button>
                </div>
            </div>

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

            {/* 4 Tarjetas de Métricas Físicas */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {/* 1. Bidones Llenos Listos */}
                <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Llenos en Planta
                            </span>
                            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                                <CheckCircle2 className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3">
                            <div className="text-3xl font-black text-slate-900 tracking-tight flex items-baseline gap-1.5">
                                {stockFisico.llenos}
                                <span className="text-xs font-bold text-slate-400">bidones</span>
                            </div>
                        </div>
                    </div>
                    <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                        <span className="text-xs font-medium text-emerald-700">Listos para despacho</span>
                    </div>
                </div>

                {/* 2. Vacíos para Lavado */}
                <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Vacíos en Planta
                            </span>
                            <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                                <RefreshCw className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3">
                            <div className="text-3xl font-black text-slate-900 tracking-tight flex items-baseline gap-1.5">
                                {stockFisico.vacios}
                                <span className="text-xs font-bold text-slate-400">bidones</span>
                            </div>
                        </div>
                    </div>
                    <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0"></span>
                        <span className="text-xs font-medium text-amber-700">Para desinfección y llenado</span>
                    </div>
                </div>

                {/* 3. Bidones en Custodia de Clientes */}
                <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                En Clientes (Canjes)
                            </span>
                            <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
                                <Truck className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3">
                            <div className="text-3xl font-black text-slate-900 tracking-tight flex items-baseline gap-1.5">
                                {stockFisico.enCustodia}
                                <span className="text-xs font-bold text-slate-400">bidones</span>
                            </div>
                        </div>
                    </div>
                    <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-sky-500 shrink-0"></span>
                        <span className="text-xs font-medium text-sky-700">En rotación comercial</span>
                    </div>
                </div>

                {/* 4. Mermas / Rotos */}
                <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Mermas / Rotos
                            </span>
                            <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                                <AlertTriangle className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3">
                            <div className="text-3xl font-black text-slate-900 tracking-tight flex items-baseline gap-1.5">
                                {stockFisico.mermas}
                                <span className="text-xs font-bold text-slate-400">bidones</span>
                            </div>
                        </div>
                    </div>
                    <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0"></span>
                        <span className="text-xs font-medium text-rose-700">Bajas acumuladas</span>
                    </div>
                </div>
            </div>

            {/* Banner Informativo de Coherencia en Tiempo Real */}
            <div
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
            </div>

            {/* SECCIÓN 1: Monitoreo Intuitivo del Camión de Reparto (Con Alto UX) */}
            <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-xs space-y-6">
                {/* Cabecera de la Movilidad */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-500 via-cyan-500 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-sky-500/25">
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
                            href={`https://wa.me/51${camionData.telefono.replace(/\s+/g, '')}?text=Hola%20Marcos,%20te%20escribimos%20desde%20planta%20para%20coordinar%20el%20reparto.`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-emerald-700 bg-slate-100 hover:bg-emerald-50 border border-slate-200 transition"
                        >
                            <Phone className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Llamar Chofer</span>
                        </a>
                    </div>
                </div>

                {/* STEPPER VISUAL INTUITIVO (3 Etapas de la Movilidad) */}
                <div className="bg-slate-50/80 p-5 rounded-3xl border border-slate-100 space-y-4">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                        <span className="uppercase tracking-wider">Estado de la Unidad en Tiempo Real</span>
                        <span className="text-[11px] font-normal text-slate-400">
                            Sincronizado con la ruta del chofer
                        </span>
                    </div>

                    {/* Línea visual de 3 pasos */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {/* Paso 1: Cargando en Planta */}
                        <div
                            onClick={() => setEstadoRepartidor('esperando_carga')}
                            className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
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
                            onClick={() => setEstadoRepartidor('en_ruta')}
                            className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                                estadoRepartidor === 'en_ruta'
                                    ? 'bg-sky-50 border-sky-300 shadow-xs ring-2 ring-sky-400/20'
                                    : 'bg-white border-slate-200/80 hover:bg-slate-50'
                            }`}
                        >
                            <div className="flex items-center gap-3">
                                <div
                                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                        estadoRepartidor === 'en_ruta'
                                            ? 'bg-sky-600 text-white animate-pulse'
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
                            onClick={() => setEstadoRepartidor('retornando')}
                            className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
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
                                    <strong>En Reparto Activo:</strong> El chofer Marcos Benites salió a las <strong>{camionData.horaSalida}</strong> con {camionData.bidonesEnViaje} bidones para entregar en {camionData.rutaActual}. Retorno estimado a planta: <strong>{camionData.horaEstimadaRetorno}</strong>.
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

            {/* SECCIÓN 2: Historial de Cuadres Diarios de Fin de Turno */}
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden space-y-4">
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
                                                {aud.id} · {aud.responsable}
                                            </span>
                                        </td>

                                        {/* Diagnóstico */}
                                        <td className="px-6 py-4">
                                            {aud.esCoherente ? (
                                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                                    Cuadre Exacto ({aud.totalCalculado} / {aud.parqueTotal || parqueTotalEmpresa})
                                                </span>
                                            ) : (
                                                <div>
                                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                                                        Descuadre ({aud.diferencia > 0 ? `+${aud.diferencia}` : aud.diferencia} envases)
                                                    </span>
                                                    <span className="block text-[11px] text-slate-400 font-normal mt-0.5">
                                                        Total contado: {aud.totalCalculado} de {aud.parqueTotal || parqueTotalEmpresa}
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

            {/* MODAL: Ajustar Total de Bidones y Distribución */}
            {modalEditarParque && createPortal(
                <div className="fixed inset-0 z-[9999] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
                    <div 
                        className="bg-white rounded-3xl p-5 sm:p-7 max-w-lg w-full shadow-2xl border border-slate-200/90 animate-in zoom-in-95 duration-200 space-y-5 max-h-[92vh] overflow-y-auto no-scrollbar"
                        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                    >
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-2.5">
                                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                                    <Boxes className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-black text-slate-900">
                                        Total de Bidones de StarLife
                                    </h3>
                                    <p className="text-xs text-slate-500 font-medium">
                                        Configura el total de envases registrados y su distribución.
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setModalEditarParque(false)}
                                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleGuardarParqueTotal} className="space-y-4">
                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                                        Cantidad Total de Bidones de la Empresa:
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => handleRecalcularDistribucion(nuevoParqueTotalInput)}
                                        className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 hover:underline flex items-center gap-1 cursor-pointer"
                                    >
                                        <RotateCcw className="w-3 h-3" />
                                        <span>Auto-distribuir</span>
                                    </button>
                                </div>
                                <input
                                    type="number"
                                    min={1}
                                    value={nuevoParqueTotalInput}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setNuevoParqueTotalInput(val);
                                        if (val && parseInt(val) > 0) {
                                            handleRecalcularDistribucion(val);
                                        }
                                    }}
                                    placeholder="Ej. 120"
                                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 text-slate-900 font-black text-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                                    required
                                />
                                <span className="text-[11px] text-slate-500 font-medium mt-1.5 block">
                                    Al cambiar este número, las 4 categorías se sincronizan automáticamente para que la suma sea coherente.
                                </span>
                            </div>

                            {/* Desglose editable de los 4 tipos de bidones */}
                            <div className="bg-slate-50/80 p-4 rounded-2xl border border-slate-100 space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                                        Distribución de Bidones:
                                    </span>
                                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                                        (parseInt(edicionStock.llenos) || 0) +
                                        (parseInt(edicionStock.vacios) || 0) +
                                        (parseInt(edicionStock.enCustodia) || 0) +
                                        (parseInt(edicionStock.mermas) || 0) === (parseInt(nuevoParqueTotalInput) || 0)
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : 'bg-amber-100 text-amber-800'
                                    }`}>
                                        Suma: {(parseInt(edicionStock.llenos) || 0) +
                                        (parseInt(edicionStock.vacios) || 0) +
                                        (parseInt(edicionStock.enCustodia) || 0) +
                                        (parseInt(edicionStock.mermas) || 0)} / {nuevoParqueTotalInput || 0}
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-3 text-xs">
                                    <div className="bg-white p-2.5 rounded-xl border border-emerald-200/80 shadow-2xs">
                                        <label className="text-[11px] font-bold text-emerald-800 block mb-1">
                                            Llenos en Planta
                                        </label>
                                        <input
                                            type="number"
                                            min={0}
                                            value={edicionStock.llenos}
                                            onChange={(e) => setEdicionStock({ ...edicionStock, llenos: Math.max(0, parseInt(e.target.value) || 0) })}
                                            className="w-full font-black text-slate-900 text-base bg-emerald-50/40 px-2 py-1 rounded-lg border border-emerald-100 focus:outline-none focus:bg-white"
                                        />
                                    </div>

                                    <div className="bg-white p-2.5 rounded-xl border border-amber-200/80 shadow-2xs">
                                        <label className="text-[11px] font-bold text-amber-800 block mb-1">
                                            Vacíos en Planta
                                        </label>
                                        <input
                                            type="number"
                                            min={0}
                                            value={edicionStock.vacios}
                                            onChange={(e) => setEdicionStock({ ...edicionStock, vacios: Math.max(0, parseInt(e.target.value) || 0) })}
                                            className="w-full font-black text-slate-900 text-base bg-amber-50/40 px-2 py-1 rounded-lg border border-amber-100 focus:outline-none focus:bg-white"
                                        />
                                    </div>

                                    <div className="bg-white p-2.5 rounded-xl border border-sky-200/80 shadow-2xs">
                                        <label className="text-[11px] font-bold text-sky-800 block mb-1">
                                            En Clientes (Canjes)
                                        </label>
                                        <input
                                            type="number"
                                            min={0}
                                            value={edicionStock.enCustodia}
                                            onChange={(e) => setEdicionStock({ ...edicionStock, enCustodia: Math.max(0, parseInt(e.target.value) || 0) })}
                                            className="w-full font-black text-slate-900 text-base bg-sky-50/40 px-2 py-1 rounded-lg border border-sky-100 focus:outline-none focus:bg-white"
                                        />
                                    </div>

                                    <div className="bg-white p-2.5 rounded-xl border border-rose-200/80 shadow-2xs">
                                        <label className="text-[11px] font-bold text-rose-800 block mb-1">
                                            Mermas / Rotos
                                        </label>
                                        <input
                                            type="number"
                                            min={0}
                                            value={edicionStock.mermas}
                                            onChange={(e) => setEdicionStock({ ...edicionStock, mermas: Math.max(0, parseInt(e.target.value) || 0) })}
                                            className="w-full font-black text-slate-900 text-base bg-rose-50/40 px-2 py-1 rounded-lg border border-rose-100 focus:outline-none focus:bg-white"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="pt-2 flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setModalEditarParque(false)}
                                    className="flex-1 py-3 px-4 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 py-3 px-4 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-600/20 transition cursor-pointer"
                                >
                                    Guardar Total y Stock
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            {/* MODAL: Llenado Rápido de Bidones */}
            {modalLlenadoRapido && createPortal(
                <div className="fixed inset-0 z-[9999] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
                    <div 
                        className="bg-white rounded-3xl p-5 sm:p-8 max-w-md w-full shadow-2xl border border-slate-200/90 animate-in zoom-in-95 duration-200 space-y-5 max-h-[92vh] overflow-y-auto no-scrollbar"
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
                                    max={stockFisico.vacios || 500}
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
                                    type="submit"
                                    className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-600/20 transition cursor-pointer"
                                >
                                    Confirmar Llenado
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            {/* MODAL: Cuadre y Conciliación de Turno (Diseño Profesional, Intuitivo y Ergonómico) */}
            {modalAuditoria && createPortal(
                <div className="fixed inset-0 z-[9999] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
                    <div 
                        className="bg-white rounded-3xl p-4 sm:p-5 max-w-2xl w-full shadow-2xl border border-slate-200/90 animate-in zoom-in-95 duration-200 space-y-3.5 max-h-[92vh] overflow-y-auto overflow-x-hidden no-scrollbar"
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
                                            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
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
                            {/* 4 Tarjetas de Conteo Operativo con anclaje visual sutil */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 min-w-0">
                                {/* Tarjeta 1: Llenos en Planta */}
                                <div className="bg-white rounded-2xl border border-slate-200/90 hover:border-slate-300 p-3 shadow-2xs hover:shadow-xs transition-all relative overflow-hidden space-y-2 min-w-0">
                                    <div className="w-1 absolute left-0 top-0 bottom-0 bg-emerald-500" />
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <div className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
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
                                    <div className="w-1 absolute left-0 top-0 bottom-0 bg-amber-400" />
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <div className="w-6 h-6 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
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
                                    <div className="w-1 absolute left-0 top-0 bottom-0 bg-sky-500" />
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <div className="w-6 h-6 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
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
                                    <div className="w-1 absolute left-0 top-0 bottom-0 bg-rose-500" />
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <div className="w-6 h-6 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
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
                                    placeholder="Observación o nota operativa de cierre (opcional)..."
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
                                    className={`px-5 py-2.5 rounded-xl text-xs font-bold text-white transition-all shadow-md flex items-center gap-2 cursor-pointer ${
                                        esCoherenteFormulario
                                            ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20 active:scale-98'
                                            : 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/20 active:scale-98'
                                    }`}
                                >
                                    {esCoherenteFormulario ? (
                                        <CheckCircle2 className="w-4 h-4 text-emerald-100" />
                                    ) : (
                                        <AlertTriangle className="w-4 h-4 text-amber-100" />
                                    )}
                                    <span>
                                        {esCoherenteFormulario
                                            ? 'Confirmar Cuadre'
                                            : 'Guardar con Observación'}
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
                        className="bg-white rounded-3xl p-5 sm:p-7 max-w-md w-full shadow-2xl border border-slate-200/90 animate-in zoom-in-95 duration-200 space-y-4 max-h-[90vh] overflow-y-auto no-scrollbar"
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
                                <p className="text-xs text-slate-500 font-medium">{auditoriaDetalle.fecha}</p>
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
                                        ? `Cuadre Exacto (${auditoriaDetalle.totalCalculado} de ${auditoriaDetalle.parqueTotal || parqueTotalEmpresa})`
                                        : `Descuadre de ${auditoriaDetalle.diferencia > 0 ? `+${auditoriaDetalle.diferencia}` : auditoriaDetalle.diferencia} envases (${auditoriaDetalle.totalCalculado} de ${auditoriaDetalle.parqueTotal || parqueTotalEmpresa})`}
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
                                {auditoriaDetalle.observacion}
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
