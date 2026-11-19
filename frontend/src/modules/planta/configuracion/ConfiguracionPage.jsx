import React, { useState, useEffect } from 'react';
import { 
    Settings, 
    Boxes, 
    Receipt, 
    Coins, 
    Clock, 
    Users, 
    Save, 
    RotateCcw,
    Shield
} from 'lucide-react';
import { toast } from 'sonner';
import { CATEGORIAS_GASTOS } from '../../../utils/mockPedidos';
import IconoCategoria from '../../../components/ui/IconoCategoria';
import Button from '../../../components/ui/Button';

const STORAGE_CONFIG_KEY = 'starlife_configuracion_planta';

const CONFIG_DEFAULT = {
    totalParque: 3000,
    umbralAlertaMerma: 5, // %
    tarifaRecarga20L: 8.00,
    tarifaEnvaseNuevo20L: 25.00,
    montoFianzaGarantia: 20.00,
    turnoMananaInicio: '07:00',
    turnoMananaFin: '14:00',
    turnoTardeInicio: '14:00',
    turnoTardeFin: '21:00',
    usuariosPlanta: [
        { id: 'usr-1', nombre: 'Marcos Benites', rol: 'CAJERO', nivel: 3, estado: 'Activo' },
        { id: 'usr-2', nombre: 'Carlos Mendoza', rol: 'CHOFER', nivel: 2, estado: 'Activo' },
        { id: 'usr-3', nombre: 'Raúl Silva', rol: 'CHOFER', nivel: 2, estado: 'Activo' },
        { id: 'usr-4', nombre: 'Juan Paredes', rol: 'SUPERVISOR_PLANTA', nivel: 4, estado: 'Activo' }
    ]
};

export default function ConfiguracionPage() {
    const [config, setConfig] = useState(() => {
        try {
            const data = localStorage.getItem(STORAGE_CONFIG_KEY);
            return data ? JSON.parse(data) : CONFIG_DEFAULT;
        } catch {
            return CONFIG_DEFAULT;
        }
    });

    const [hasChanges, setHasChanges] = useState(false);

    const handleChange = (field, value) => {
        setConfig((prev) => ({
            ...prev,
            [field]: value
        }));
        setHasChanges(true);
    };

    const handleGuardar = (e) => {
        e.preventDefault();
        try {
            localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
            // Actualizar stock total en inventario si se modificó el parque
            const inventarioData = localStorage.getItem('starlife_inventario_stock');
            if (inventarioData) {
                const inv = JSON.parse(inventarioData);
                inv.totalParque = config.totalParque;
                localStorage.setItem('starlife_inventario_stock', JSON.stringify(inv));
            }
            setHasChanges(false);
            toast.success('Parámetros de planta guardados y calibrados correctamente.');
        } catch (err) {
            console.error(err);
            toast.error('Ocurrió un error al persistir la configuración.');
        }
    };

    const handleReset = () => {
        if (window.confirm('¿Seguro que deseas restablecer todos los parámetros a los valores de fábrica?')) {
            setConfig(CONFIG_DEFAULT);
            localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(CONFIG_DEFAULT));
            setHasChanges(false);
            toast.info('Parámetros restablecidos a los valores predeterminados.');
        }
    };

    return (
        <div className="max-w-7xl mx-auto space-y-5 animate-in fade-in duration-150 pb-12">
            {/* Cabecera de la Sección y Botón Primario */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-slate-200">
                <div>
                    <h1 className="text-lg font-bold text-slate-900 tracking-tight font-heading flex items-center gap-2">
                        <Settings className="w-5 h-5 text-sky-700" />
                        <span>Configuración y Parámetros del Sistema de Planta</span>
                    </h1>
                    <p className="text-xs text-slate-500 font-normal">
                        Calibración patrimonial, tarifas B2B oficiales, turnos y personal autorizado.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        variant="secondary"
                        onClick={handleReset}
                        icon={RotateCcw}
                        className="text-xs"
                    >
                        Restablecer
                    </Button>

                    <Button
                        variant="primary"
                        onClick={handleGuardar}
                        icon={Save}
                        className="text-xs"
                        disabled={!hasChanges}
                    >
                        Guardar cambios
                    </Button>
                </div>
            </div>

            {/* Cuadrícula Modular de Tarjetas Temáticas (Zero Tarjetas Anidadas) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {/* Tarjeta 1: Calibración del Parque de Envases */}
                <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4 shadow-2xs">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900 uppercase tracking-wider pb-2 border-b border-slate-100">
                        <Boxes className="w-4 h-4 text-sky-700" />
                        <span>Parque Patrimonial de Envases</span>
                    </div>

                    <div className="space-y-3 text-xs">
                        <div className="space-y-1">
                            <label htmlFor="parque-total" className="font-semibold text-slate-700 block">
                                Parque total registrado (20L)
                            </label>
                            <input
                                id="parque-total"
                                type="number"
                                min="500"
                                max="10000"
                                value={config.totalParque}
                                onChange={(e) => handleChange('totalParque', parseInt(e.target.value, 10) || 3000)}
                                className="w-full h-9 px-3 rounded-lg border border-slate-200 font-sans font-semibold text-xs tabular-nums text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                            />
                            <p className="text-slate-500 text-xs">
                                Base matemática para la ecuación de conservación: Llenos + Vacíos + Custodia + Mermas.
                            </p>
                        </div>

                        <div className="space-y-1">
                            <label htmlFor="umbral-alerta" className="font-semibold text-slate-700 block">
                                Umbral de alerta por merma (%)
                            </label>
                            <input
                                id="umbral-alerta"
                                type="number"
                                min="1"
                                max="20"
                                value={config.umbralAlertaMerma}
                                onChange={(e) => handleChange('umbralAlertaMerma', parseInt(e.target.value, 10) || 5)}
                                className="w-full h-9 px-3 rounded-lg border border-slate-200 font-sans font-semibold text-xs tabular-nums text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                            />
                        </div>
                    </div>
                </div>

                {/* Tarjeta 2: Matriz Tarifaria B2B */}
                <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4 shadow-2xs">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900 uppercase tracking-wider pb-2 border-b border-slate-100">
                        <Coins className="w-4 h-4 text-emerald-700" />
                        <span>Matriz Tarifaria Oficial B2B</span>
                    </div>

                    <div className="space-y-3 text-xs">
                        <div className="space-y-1">
                            <label htmlFor="tarifa-recarga" className="font-semibold text-slate-700 block">
                                Precio Recarga 20L (con canje 1x1)
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-semibold text-xs pointer-events-none">
                                    S/
                                </span>
                                <input
                                    id="tarifa-recarga"
                                    type="number"
                                    step="0.50"
                                    value={config.tarifaRecarga20L}
                                    onChange={(e) => handleChange('tarifaRecarga20L', parseFloat(e.target.value) || 8.00)}
                                    className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 font-sans font-semibold text-xs tabular-nums text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                                />
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label htmlFor="tarifa-envase" className="font-semibold text-slate-700 block">
                                Precio Envase Nuevo 20L (con líquido)
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-semibold text-xs pointer-events-none">
                                    S/
                                </span>
                                <input
                                    id="tarifa-envase"
                                    type="number"
                                    step="0.50"
                                    value={config.tarifaEnvaseNuevo20L}
                                    onChange={(e) => handleChange('tarifaEnvaseNuevo20L', parseFloat(e.target.value) || 25.00)}
                                    className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 font-sans font-semibold text-xs tabular-nums text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                                />
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label htmlFor="monto-fianza" className="font-semibold text-slate-700 block">
                                Fianza en Garantía por Envase Prestado
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-semibold text-xs pointer-events-none">
                                    S/
                                </span>
                                <input
                                    id="monto-fianza"
                                    type="number"
                                    step="0.50"
                                    value={config.montoFianzaGarantia}
                                    onChange={(e) => handleChange('montoFianzaGarantia', parseFloat(e.target.value) || 20.00)}
                                    className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 font-sans font-semibold text-xs tabular-nums text-slate-900 hover:border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-700 focus:outline-none"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Tarjeta 3: Categorías de Gastos (Cero Emojis) */}
                <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4 shadow-2xs">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900 uppercase tracking-wider pb-2 border-b border-slate-100">
                        <Receipt className="w-4 h-4 text-slate-700" />
                        <span>Categorías de Gastos (Lucide SVG)</span>
                    </div>

                    <div className="space-y-2 text-xs">
                        <p className="text-slate-500 pb-1">
                            Tipificación estándar de egresos de caja chica (erradicación total de emojis).
                        </p>

                        <div className="divide-y divide-slate-100">
                            {CATEGORIAS_GASTOS.map((cat) => (
                                <div key={cat.id} className="py-2 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className="w-6 h-6 rounded-md bg-slate-100 flex items-center justify-center shrink-0">
                                            <IconoCategoria categoriaId={cat.id} className="w-3.5 h-3.5 text-slate-600" />
                                        </div>
                                        <span className="font-medium text-slate-800">{cat.nombre}</span>
                                    </div>
                                    <span className="text-slate-500 font-sans font-semibold tabular-nums text-xs">
                                        {cat.id}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Tarjeta 4: Horarios y Turnos Operativos */}
                <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4 shadow-2xs">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900 uppercase tracking-wider pb-2 border-b border-slate-100">
                        <Clock className="w-4 h-4 text-sky-700" />
                        <span>Horarios de Turnos de Planta</span>
                    </div>

                    <div className="space-y-3 text-xs">
                        <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                            <span className="font-bold text-slate-900 block">Turno Mañana</span>
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label htmlFor="tm-inicio" className="text-slate-500 block">Apertura:</label>
                                    <input
                                        id="tm-inicio"
                                        type="time"
                                        value={config.turnoMananaInicio}
                                        onChange={(e) => handleChange('turnoMananaInicio', e.target.value)}
                                        className="w-full h-8 px-2 rounded border border-slate-200 text-xs text-slate-900 font-sans tabular-nums"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="tm-fin" className="text-slate-500 block">Cierre:</label>
                                    <input
                                        id="tm-fin"
                                        type="time"
                                        value={config.turnoMananaFin}
                                        onChange={(e) => handleChange('turnoMananaFin', e.target.value)}
                                        className="w-full h-8 px-2 rounded border border-slate-200 text-xs text-slate-900 font-sans tabular-nums"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                            <span className="font-bold text-slate-900 block">Turno Tarde</span>
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label htmlFor="tt-inicio" className="text-slate-500 block">Apertura:</label>
                                    <input
                                        id="tt-inicio"
                                        type="time"
                                        value={config.turnoTardeInicio}
                                        onChange={(e) => handleChange('turnoTardeInicio', e.target.value)}
                                        className="w-full h-8 px-2 rounded border border-slate-200 text-xs text-slate-900 font-sans tabular-nums"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="tt-fin" className="text-slate-500 block">Cierre:</label>
                                    <input
                                        id="tt-fin"
                                        type="time"
                                        value={config.turnoTardeFin}
                                        onChange={(e) => handleChange('turnoTardeFin', e.target.value)}
                                        className="w-full h-8 px-2 rounded border border-slate-200 text-xs text-slate-900 font-sans tabular-nums"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Tarjeta 5: Personal y Permisos RBAC */}
                <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4 shadow-2xs lg:col-span-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900 uppercase tracking-wider pb-2 border-b border-slate-100">
                        <Users className="w-4 h-4 text-sky-700" />
                        <span>Directorio de Personal Autorizado (RBAC Nivel 1 a 5)</span>
                    </div>

                    <div className="space-y-3 text-xs">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-slate-50 text-slate-500 text-xs border-b border-slate-200 font-semibold">
                                    <tr>
                                        <th className="px-3 py-2">Colaborador</th>
                                        <th className="px-3 py-2">Rol Asignado</th>
                                        <th className="px-3 py-2 text-center">Nivel RBAC</th>
                                        <th className="px-3 py-2 text-center">Estado</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {config.usuariosPlanta.map((u) => (
                                        <tr key={u.id} className="hover:bg-slate-50/70">
                                            <td className="px-3 py-2 font-medium text-slate-900">
                                                {u.nombre}
                                            </td>
                                            <td className="px-3 py-2 text-slate-600 font-sans font-semibold">
                                                {u.rol}
                                            </td>
                                            <td className="px-3 py-2 text-center font-sans font-semibold text-slate-700 tabular-nums">
                                                Nivel {u.nivel}
                                            </td>
                                            <td className="px-3 py-2 text-center">
                                                <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                    {u.estado}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
