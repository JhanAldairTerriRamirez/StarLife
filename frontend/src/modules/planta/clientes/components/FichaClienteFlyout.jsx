import React, { useState } from 'react';
import { 
    X, 
    Store, 
    Phone, 
    MapPin, 
    ExternalLink, 
    Boxes, 
    RotateCcw, 
    FileText,
    CheckCircle2,
    Clock
} from 'lucide-react';
import { formatearSoles } from '../../../../utils/formatters';
import Button from '../../../../components/ui/Button';

export default function FichaClienteFlyout({
    cliente,
    onClose,
    onRegistrarDevolucion
}) {
    const [cantDevolucion, setCantDevolucion] = useState('5');
    const [mostrarDevolucionForm, setMostrarDevolucionForm] = useState(false);

    if (!cliente) return null;

    const cupoMax = cliente.cupoMaximo || 30;
    const custodia = cliente.envasesCustodia || 0;
    const porcentaje = Math.min(100, Math.round((custodia / cupoMax) * 100));

    const semaforoColor = 
        porcentaje >= 100 ? 'text-rose-700 bg-rose-50 border-rose-200' :
        porcentaje > 80 ? 'text-amber-700 bg-amber-50 border-amber-200' :
        'text-emerald-700 bg-emerald-50 border-emerald-200';

    const handleConfirmarDevolucion = (e) => {
        e.preventDefault();
        const cant = parseInt(cantDevolucion, 10) || 0;
        if (cant <= 0) return;
        onRegistrarDevolucion(cliente.id, cant);
        setMostrarDevolucionForm(false);
    };

    return (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/40 backdrop-blur-xs flex justify-end">
            <aside 
                className="w-full sm:w-[420px] bg-white h-full shadow-xl flex flex-col border-l border-slate-200 animate-in slide-in-from-right duration-140 overflow-hidden"
                role="dialog"
                aria-modal="true"
                aria-labelledby="flyout-title"
            >
                {/* Cabecera del Flyout */}
                <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50 flex items-start justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-sky-100 text-sky-800 flex items-center justify-center shrink-0 border border-sky-200">
                            <Store className="w-5 h-5 text-sky-700" />
                        </div>
                        <div className="min-w-0">
                            <h2 id="flyout-title" className="text-base font-bold text-slate-900 truncate font-heading">
                                {cliente.razonSocial}
                            </h2>
                            <p className="text-xs text-slate-500 font-medium">
                                RUC: <span className="tabular-nums font-sans font-semibold text-slate-700">{cliente.ruc || '20601234567'}</span>
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 transition-colors cursor-pointer shrink-0"
                        aria-label="Cerrar ficha de cliente"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Cuerpo del Flyout Scrolleable */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 text-xs">
                    {/* Semáforo de Envases en Custodia */}
                    <div className="p-4 bg-white border border-slate-200 rounded-lg space-y-2.5 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900 flex items-center gap-1.5 uppercase tracking-wider">
                                <Boxes className="w-4 h-4 text-sky-700" />
                                <span>Custodia de Envases 20L</span>
                            </span>
                            <span className={`px-2 py-0.5 rounded-md font-semibold text-xs border ${semaforoColor}`}>
                                {porcentaje >= 100 ? 'Cupo Excedido' : porcentaje > 80 ? 'Alerta Cupo' : 'Normal'}
                            </span>
                        </div>

                        <div className="flex items-baseline justify-between">
                            <span className="font-sans font-bold text-2xl text-slate-900 tabular-nums">
                                {custodia} <span className="text-sm font-normal text-slate-500">de {cupoMax} un.</span>
                            </span>
                            <span className="font-sans font-semibold text-slate-600 tabular-nums">
                                {porcentaje}% del límite
                            </span>
                        </div>

                        {/* Barra visual de progreso de custodia */}
                        <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                            <div 
                                className={`h-full transition-all duration-140 ${
                                    porcentaje >= 100 ? 'bg-rose-600' : porcentaje > 80 ? 'bg-amber-600' : 'bg-emerald-600'
                                }`}
                                style={{ width: `${Math.min(100, porcentaje)}%` }}
                            />
                        </div>

                        <p className="text-slate-500 text-xs pt-1">
                            {porcentaje >= 100 
                                ? "El cliente alcanzó su cupo máximo. Requiere fianza en garantía para nuevos despachos." 
                                : `Tiene disponible un margen de ${cupoMax - custodia} envases para nuevos pedidos.`
                            }
                        </p>

                        {/* Botón y Formulario de Devolución Directa */}
                        <div className="pt-2 border-t border-slate-100">
                            {mostrarDevolucionForm ? (
                                <form onSubmit={handleConfirmarDevolucion} className="space-y-2 pt-1">
                                    <label htmlFor="cant-dev" className="font-semibold text-slate-800 block">
                                        Cantidad de vacíos devueltos a planta:
                                    </label>
                                    <div className="flex gap-2">
                                        <input
                                            id="cant-dev"
                                            type="number"
                                            min="1"
                                            max={custodia}
                                            value={cantDevolucion}
                                            onChange={(e) => setCantDevolucion(e.target.value)}
                                            className="w-24 h-8 px-2.5 rounded-lg border border-slate-200 font-sans font-semibold text-xs tabular-nums text-slate-900 focus:outline-none focus:border-sky-700"
                                            autoFocus
                                            required
                                        />
                                        <Button variant="primary" type="submit" className="text-xs h-8">
                                            Acreditar
                                        </Button>
                                        <Button variant="secondary" onClick={() => setMostrarDevolucionForm(false)} className="text-xs h-8">
                                            Cancelar
                                        </Button>
                                    </div>
                                </form>
                            ) : (
                                <Button
                                    variant="secondary"
                                    isFullWidth
                                    onClick={() => setMostrarDevolucionForm(true)}
                                    icon={RotateCcw}
                                    className="text-xs"
                                >
                                    Registrar devolución de vacíos
                                </Button>
                            )}
                        </div>
                    </div>

                    {/* Datos de Contacto y Dirección */}
                    <div className="p-4 bg-white border border-slate-200 rounded-lg space-y-2.5 shadow-2xs">
                        <span className="font-bold text-slate-900 block uppercase tracking-wider">
                            Información Comercial y Entrega
                        </span>

                        <div className="space-y-2 text-slate-600">
                            <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
                                <span className="text-slate-900">{cliente.direccion || 'Av. Bolognesi 456'}, {cliente.distrito || 'Chimbote'}</span>
                            </div>

                            <div className="flex items-center gap-2">
                                <Phone className="w-4 h-4 text-slate-500 shrink-0" />
                                <span className="font-sans font-semibold tabular-nums text-slate-900">{cliente.telefono || '942 909 367'}</span>
                                <span className="text-slate-400">· {cliente.encargado || 'Contacto comercial'}</span>
                            </div>

                            <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                                <span>Saldo deudor en cuenta:</span>
                                <strong className="font-sans font-semibold tabular-nums text-slate-900 text-sm">
                                    {formatearSoles(cliente.saldoDeudor || 0)}
                                </strong>
                            </div>

                            <div className="flex justify-between items-center">
                                <span>Último pedido realizado:</span>
                                <span className="font-medium text-slate-700">
                                    {cliente.ultimoPedidoFecha || 'Hace 4 días'} ({cliente.diasInactivo || 4} días)
                                </span>
                            </div>
                        </div>

                        {/* Enlace WhatsApp */}
                        <a
                            href={`https://wa.me/51${(cliente.telefono || '942909367').replace(/\D/g, '')}?text=${encodeURIComponent(
                                `Hola ${cliente.razonSocial}, te saludamos de StarLife Planta. Nos comunicamos para coordinar tu abastecimiento semanal de agua purificada en bidones de 20L.`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-3 w-full h-8 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold transition-colors flex items-center justify-center gap-2 shadow-2xs"
                        >
                            <ExternalLink className="w-3.5 h-3.5 text-slate-600" />
                            <span>Contactar vía WhatsApp</span>
                        </a>
                    </div>

                    {/* Historial de Pedidos Recientes */}
                    <div className="p-4 bg-white border border-slate-200 rounded-lg space-y-3 shadow-2xs">
                        <span className="font-bold text-slate-900 block uppercase tracking-wider flex items-center gap-1.5">
                            <FileText className="w-4 h-4 text-slate-600" />
                            <span>Historial de Pedidos Recientes</span>
                        </span>

                        <div className="divide-y divide-slate-100">
                            {(cliente.historialPedidos || [
                                { codigo: '#SL-7010', fecha: 'Hoy 10:55', cantidad: 5, total: 40.00, estado: 'Entregado' },
                                { codigo: '#SL-4407', fecha: '19 sep 2026', cantidad: 8, total: 64.00, estado: 'Entregado' },
                                { codigo: '#SL-1048', fecha: '12 sep 2026', cantidad: 15, total: 120.00, estado: 'Entregado' }
                            ]).map((ped, idx) => (
                                <div key={idx} className="py-2 flex items-center justify-between">
                                    <div>
                                        <div className="flex items-center gap-1.5">
                                            <span className="font-semibold text-slate-900">{ped.codigo}</span>
                                            <span className="text-slate-400">·</span>
                                            <span className="text-slate-500">{ped.fecha}</span>
                                        </div>
                                        <span className="text-slate-500 font-sans tabular-nums">{ped.cantidad} bidones</span>
                                    </div>
                                    <div className="text-right">
                                        <span className="font-sans font-semibold tabular-nums text-slate-900 block">
                                            {formatearSoles(ped.total)}
                                        </span>
                                        <span className="text-emerald-700 font-medium text-xs flex items-center gap-1 justify-end">
                                            <CheckCircle2 className="w-3 h-3" />
                                            {ped.estado}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </aside>
        </div>
    );
}
