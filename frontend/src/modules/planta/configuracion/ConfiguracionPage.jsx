import React, { useState } from 'react';
import { Save } from 'lucide-react';
import { toast } from 'sonner';
import { CATEGORIAS_GASTOS } from '../../../utils/mockPedidos';
import IconoCategoria from '../../../components/ui/IconoCategoria';
import Button from '../../../components/ui/Button';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import StatusBadge from '../../../components/ui/StatusBadge';
import { FIGMA_ICONS } from '../../../assets/figma';

const STORAGE_CONFIG_KEY = 'starlife_configuracion_planta';

const CONFIG_DEFAULT = {
    totalParque: 3000,
    umbralAlertaMerma: 5,
    tarifaRecarga20L: 12.00,
    tarifaEnvaseNuevo20L: 25.00,
    montoFianzaGarantia: 25.00,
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
    const [showResetModal, setShowResetModal] = useState(false);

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

    const handleResetClick = () => {
        setShowResetModal(true);
    };

    const handleConfirmReset = () => {
        setConfig(CONFIG_DEFAULT);
        localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(CONFIG_DEFAULT));
        setHasChanges(false);
        toast.info('Parámetros restablecidos a los valores predeterminados.');
        setShowResetModal(false);
    };

    return (
        <div className="w-full space-y-[20px] animate-in fade-in duration-150 pb-[48px]">
            {/* Cabecera de la Sección */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-[4px] border-b border-[#e2e8f0]">
                <div className="flex flex-col gap-[4px] min-w-0">
                    <h1 className="font-heading font-bold text-[22px] sm:text-[26px] leading-[34px] tracking-[-0.45px] text-[#0f172a] flex items-center gap-[10px]">
                        <img src={FIGMA_ICONS.configHeading} alt="" className="size-[20px] shrink-0" aria-hidden="true" />
                        <span>Configuración y Parámetros del Sistema de Planta</span>
                    </h1>
                    <p className="text-[12px] leading-[16px] text-[#64748b] font-normal">
                        Calibración patrimonial, tarifas B2B oficiales, turnos y personal autorizado.
                    </p>
                </div>

                <div className="flex items-center gap-[8px] shrink-0">
                    <Button
                        variant="secondary"
                        onClick={handleResetClick}
                        iconSrc={FIGMA_ICONS.rotateDark}
                    >
                        Restablecer
                    </Button>

                    <Button
                        variant="primary"
                        onClick={handleGuardar}
                        iconSrc={!hasChanges ? FIGMA_ICONS.saveMuted : null}
                        icon={hasChanges ? Save : null}
                        disabled={!hasChanges}
                    >
                        Guardar cambios
                    </Button>
                </div>
            </div>

            {/* Cuadrícula Modular 3x2 de Tarjetas */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[20px]">
                {/* Tarjeta 1: Parque Patrimonial de Envases */}
                <div className="bg-white border border-[#dce5ef] rounded-[12px] p-[20px] space-y-[16px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                    <div className="flex items-center gap-[8px] text-[12px] leading-[16px] font-bold text-[#0f172a] uppercase tracking-[0.6px] pb-[8px] border-b border-[#f1f5f9]">
                        <img src={FIGMA_ICONS.boxesBlue} alt="" className="size-[16px]" aria-hidden="true" />
                        <span>Parque Patrimonial de Envases</span>
                    </div>

                    <div className="space-y-[12px] text-[12px] leading-[16px]">
                        <div className="space-y-[4px]">
                            <label htmlFor="parque-total" className="font-semibold text-[#334155] block">
                                Parque total registrado (20L)
                            </label>
                            <input
                                id="parque-total"
                                type="number"
                                min="500"
                                max="10000"
                                value={config.totalParque}
                                onChange={(e) => handleChange('totalParque', parseInt(e.target.value, 10) || 3000)}
                                className="w-full min-h-[44px] h-[44px] px-[12px] rounded-[8px] border border-[#e2e8f0] font-sans font-semibold text-[14px] leading-[20px] tabular-nums text-[#0f172a] hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none"
                            />
                            <p className="text-[#64748b] text-[12px] leading-[16px]">
                                Base matemática para la ecuación de conservación: Llenos + Vacíos + En Ruta + Custodia + Mermas.
                            </p>
                        </div>

                        <div className="space-y-[4px]">
                            <label htmlFor="umbral-alerta" className="font-semibold text-[#334155] block">
                                Umbral de alerta por merma (%)
                            </label>
                            <input
                                id="umbral-alerta"
                                type="number"
                                min="1"
                                max="20"
                                value={config.umbralAlertaMerma}
                                onChange={(e) => handleChange('umbralAlertaMerma', parseInt(e.target.value, 10) || 5)}
                                className="w-full min-h-[44px] h-[44px] px-[12px] rounded-[8px] border border-[#e2e8f0] font-sans font-semibold text-[14px] leading-[20px] tabular-nums text-[#0f172a] hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none"
                            />
                        </div>
                    </div>
                </div>

                {/* Tarjeta 2: Matriz Tarifaria Oficial B2B */}
                <div className="bg-white border border-[#dce5ef] rounded-[12px] p-[20px] space-y-[16px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                    <div className="flex items-center gap-[8px] text-[12px] leading-[16px] font-bold text-[#0f172a] uppercase tracking-[0.6px] pb-[8px] border-b border-[#f1f5f9]">
                        <img src={FIGMA_ICONS.coinsGreen} alt="" className="size-[16px]" aria-hidden="true" />
                        <span>Matriz Tarifaria Oficial B2B</span>
                    </div>

                    <div className="space-y-[12px] text-[12px] leading-[16px]">
                        <div className="space-y-[4px]">
                            <label htmlFor="tarifa-recarga" className="font-semibold text-[#334155] block">
                                Precio Recarga 20L (con canje 1x1)
                            </label>
                            <input
                                id="tarifa-recarga"
                                type="number"
                                step="0.50"
                                value={config.tarifaRecarga20L}
                                onChange={(e) => handleChange('tarifaRecarga20L', parseFloat(e.target.value) || 12.00)}
                                className="w-full min-h-[44px] h-[44px] px-[12px] rounded-[8px] border border-[#e2e8f0] font-sans font-semibold text-[14px] leading-[20px] tabular-nums text-[#0f172a] hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none"
                            />
                        </div>

                        <div className="space-y-[4px]">
                            <label htmlFor="tarifa-envase" className="font-semibold text-[#334155] block">
                                Precio Envase Nuevo 20L (con líquido)
                            </label>
                            <input
                                id="tarifa-envase"
                                type="number"
                                step="0.50"
                                value={config.tarifaEnvaseNuevo20L}
                                onChange={(e) => handleChange('tarifaEnvaseNuevo20L', parseFloat(e.target.value) || 25.00)}
                                className="w-full min-h-[44px] h-[44px] px-[12px] rounded-[8px] border border-[#e2e8f0] font-sans font-semibold text-[14px] leading-[20px] tabular-nums text-[#0f172a] hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none"
                            />
                        </div>

                        <div className="space-y-[4px]">
                            <label htmlFor="monto-fianza" className="font-semibold text-[#334155] block">
                                Fianza en Garantía por Envase Prestado
                            </label>
                            <input
                                id="monto-fianza"
                                type="number"
                                step="0.50"
                                value={config.montoFianzaGarantia}
                                onChange={(e) => handleChange('montoFianzaGarantia', parseFloat(e.target.value) || 25.00)}
                                className="w-full min-h-[44px] h-[44px] px-[12px] rounded-[8px] border border-[#e2e8f0] font-sans font-semibold text-[14px] leading-[20px] tabular-nums text-[#0f172a] hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none"
                            />
                        </div>
                    </div>
                </div>

                {/* Tarjeta 3: Categorías de Gastos */}
                <div className="bg-white border border-[#dce5ef] rounded-[12px] p-[20px] space-y-[16px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                    <div className="flex items-center gap-[8px] text-[12px] leading-[16px] font-bold text-[#0f172a] uppercase tracking-[0.6px] pb-[8px] border-b border-[#f1f5f9]">
                        <img src={FIGMA_ICONS.receiptDark} alt="" className="size-[16px]" aria-hidden="true" />
                        <span>Categorías de Gastos (Lucide SVG)</span>
                    </div>

                    <div className="space-y-[8px] text-[12px] leading-[16px]">
                        <p className="text-[#64748b] pb-[4px]">
                            Tipificación estándar de egresos de caja chica (erradicación total de emojis).
                        </p>

                        <div className="divide-y divide-[#f1f5f9]">
                            {CATEGORIAS_GASTOS.map((cat) => (
                                <div key={cat.id} className="py-[8px] flex items-center justify-between">
                                    <div className="flex items-center gap-[8px]">
                                        <div className="size-[24px] rounded-[6px] bg-[#f1f5f9] border border-[rgba(226,232,240,0.6)] flex items-center justify-center shrink-0">
                                            <IconoCategoria categoriaId={cat.id} tone="dark" className="size-[14px]" />
                                        </div>
                                        <span className="font-medium text-[#1e293b]">{cat.nombre}</span>
                                    </div>
                                    <span className="text-[#64748b] font-sans font-semibold tabular-nums text-[12px]">
                                        {cat.id}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Tarjeta 4: Horarios de Turnos de Planta */}
                <div className="bg-white border border-[#dce5ef] rounded-[12px] p-[20px] space-y-[16px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                    <div className="flex items-center gap-[8px] text-[12px] leading-[16px] font-bold text-[#0f172a] uppercase tracking-[0.6px] pb-[8px] border-b border-[#f1f5f9]">
                        <img src={FIGMA_ICONS.clockBlue16} alt="" className="size-[16px]" aria-hidden="true" />
                        <span>Horarios de Turnos de Planta</span>
                    </div>

                    <div className="space-y-[12px] text-[12px] leading-[16px]">
                        <div className="p-[12px] bg-[#f8fafc] rounded-[8px] border border-[#e2e8f0] space-y-[8px]">
                            <span className="font-bold text-[#0f172a] block">Turno Mañana</span>
                            <div className="grid grid-cols-2 gap-[8px]">
                                <div>
                                    <label htmlFor="tm-inicio" className="text-[#64748b] block">Apertura:</label>
                                    <input
                                        id="tm-inicio"
                                        type="time"
                                        value={config.turnoMananaInicio}
                                        onChange={(e) => handleChange('turnoMananaInicio', e.target.value)}
                                        className="w-full min-h-[44px] h-[44px] px-[10px] rounded-[8px] border border-[#e2e8f0] bg-white text-[12px] text-[#0f172a] font-sans tabular-nums hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="tm-fin" className="text-[#64748b] block">Cierre:</label>
                                    <input
                                        id="tm-fin"
                                        type="time"
                                        value={config.turnoMananaFin}
                                        onChange={(e) => handleChange('turnoMananaFin', e.target.value)}
                                        className="w-full min-h-[44px] h-[44px] px-[10px] rounded-[8px] border border-[#e2e8f0] bg-white text-[12px] text-[#0f172a] font-sans tabular-nums hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="p-[12px] bg-[#f8fafc] rounded-[8px] border border-[#e2e8f0] space-y-[8px]">
                            <span className="font-bold text-[#0f172a] block">Turno Tarde</span>
                            <div className="grid grid-cols-2 gap-[8px]">
                                <div>
                                    <label htmlFor="tt-inicio" className="text-[#64748b] block">Apertura:</label>
                                    <input
                                        id="tt-inicio"
                                        type="time"
                                        value={config.turnoTardeInicio}
                                        onChange={(e) => handleChange('turnoTardeInicio', e.target.value)}
                                        className="w-full min-h-[44px] h-[44px] px-[10px] rounded-[8px] border border-[#e2e8f0] bg-white text-[12px] text-[#0f172a] font-sans tabular-nums hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="tt-fin" className="text-[#64748b] block">Cierre:</label>
                                    <input
                                        id="tt-fin"
                                        type="time"
                                        value={config.turnoTardeFin}
                                        onChange={(e) => handleChange('turnoTardeFin', e.target.value)}
                                        className="w-full min-h-[44px] h-[44px] px-[10px] rounded-[8px] border border-[#e2e8f0] bg-white text-[12px] text-[#0f172a] font-sans tabular-nums hover:border-slate-300 focus:border-[#0369a1] focus:ring-2 focus:ring-[#0369a1] focus:outline-none"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Tarjeta 5: Directorio de Personal Autorizado */}
                <div className="bg-white border border-[#dce5ef] rounded-[12px] p-[20px] space-y-[16px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] md:col-span-2 lg:col-span-2">
                    <div className="flex items-center gap-[8px] text-[12px] leading-[16px] font-bold text-[#0f172a] uppercase tracking-[0.6px] pb-[8px] border-b border-[#f1f5f9]">
                        <img src={FIGMA_ICONS.usersBlue16} alt="" className="size-[16px]" aria-hidden="true" />
                        <span>Directorio de Personal Autorizado (RBAC Nivel 1 a 5)</span>
                    </div>

                    <div className="overflow-x-auto text-[12px] leading-[16px]">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-[#f8fafc] text-[#64748b] text-[12px] border-b border-[#e2e8f0] font-bold">
                                <tr>
                                    <th className="px-[12px] py-[8px]">Colaborador</th>
                                    <th className="px-[12px] py-[8px]">Rol Asignado</th>
                                    <th className="px-[12px] py-[8px] text-center">Nivel RBAC</th>
                                    <th className="px-[12px] py-[8px] text-center">Estado</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#f1f5f9]">
                                {config.usuariosPlanta.map((u) => (
                                    <tr key={u.id} className="hover:bg-slate-50/70">
                                        <td className="px-[12px] py-[10px] font-medium text-[#0f172a]">
                                            {u.nombre}
                                        </td>
                                        <td className="px-[12px] py-[10px] text-[#475569] font-sans font-semibold">
                                            {u.rol}
                                        </td>
                                        <td className="px-[12px] py-[10px] text-center font-sans font-semibold text-[#334155] tabular-nums">
                                            Nivel {u.nivel}
                                        </td>
                                        <td className="px-[12px] py-[10px] text-center">
                                            <StatusBadge variant="outline" iconSrc={FIGMA_ICONS.checkStatus}>
                                                {u.estado}
                                            </StatusBadge>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <ConfirmDialog
                isOpen={showResetModal}
                onClose={() => setShowResetModal(false)}
                onConfirm={handleConfirmReset}
                title="Restablecer Configuración de Planta"
                message="¿Seguro que deseas restablecer todos los parámetros operativos y tarifas a los valores de fábrica? Esta acción no se puede deshacer."
                confirmLabel="Restablecer valores"
                cancelLabel="Cancelar"
                variant="danger"
            />
        </div>
    );
}
