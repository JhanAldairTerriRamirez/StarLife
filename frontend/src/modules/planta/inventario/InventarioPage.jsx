import React, { useState, useEffect, useCallback } from 'react';
import { 
    Boxes, 
    Droplets, 
    ClipboardCheck, 
    AlertOctagon, 
    Plus,
    RotateCcw
} from 'lucide-react';
import { toast } from 'sonner';
import BalanceMetricStrip from './components/BalanceMetricStrip';
import ModalLlenadoRapido from './components/ModalLlenadoRapido';
import ModalCuadreDiarioStepper from './components/ModalCuadreDiarioStepper';
import ModalRegistroMerma from './components/ModalRegistroMerma';
import TablaHistorialInventario from './components/TablaHistorialInventario';
import Button from '../../../components/ui/Button';

const STORAGE_INVENTARIO_KEY = 'starlife_inventario_stock';
const STORAGE_MOVIMIENTOS_KEY = 'starlife_inventario_movimientos';

const STOCK_DEFAULT = {
    llenos: 450,
    vacios: 320,
    custodia: 2180,
    mermas: 50,
    totalParque: 3000
};

const MOVIMIENTOS_INICIALES = [
    { id: 'mov-1', fecha: 'Hoy 11:30', tipo: 'LLENADO', detalle: 'Llenado rápido tanda mañana (Lote #41)', responsable: 'Juan Paredes', cantidad: 50, signo: '+' },
    { id: 'mov-2', fecha: 'Hoy 09:15', tipo: 'DESPACHO', detalle: 'Carga a Camioneta H2B-814 (Ruta Centro)', responsable: 'Carlos Mendoza', cantidad: 40, signo: '-' },
    { id: 'mov-3', fecha: 'Hoy 08:00', tipo: 'LLENADO', detalle: 'Llenado rápido apertura de jornada', responsable: 'Juan Paredes', cantidad: 80, signo: '+' },
    { id: 'mov-4', fecha: 'Ayer 17:45', tipo: 'CUADRE', detalle: 'Cuadre físico de cierre sin discrepancia', responsable: 'Supervisor Planta', cantidad: 450, signo: '=' },
    { id: 'mov-5', fecha: 'Ayer 15:20', tipo: 'MERMA', detalle: 'Fisura en base detectada en lavadora', responsable: 'Operador Lavado', cantidad: 1, signo: '-' }
];

export default function InventarioPage() {
    const [stock, setStock] = useState(() => {
        try {
            const data = localStorage.getItem(STORAGE_INVENTARIO_KEY);
            return data ? JSON.parse(data) : STOCK_DEFAULT;
        } catch {
            return STOCK_DEFAULT;
        }
    });

    const [movimientos, setMovimientos] = useState(() => {
        try {
            const data = localStorage.getItem(STORAGE_MOVIMIENTOS_KEY);
            return data ? JSON.parse(data) : MOVIMIENTOS_INICIALES;
        } catch {
            return MOVIMIENTOS_INICIALES;
        }
    });

    // Modales
    const [modalLlenadoOpen, setModalLlenadoOpen] = useState(false);
    const [modalCuadreOpen, setModalCuadreOpen] = useState(false);
    const [modalMermaOpen, setModalMermaOpen] = useState(false);

    // Persistencia
    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_INVENTARIO_KEY, JSON.stringify(stock));
            localStorage.setItem(STORAGE_MOVIMIENTOS_KEY, JSON.stringify(movimientos));
        } catch (e) {
            console.error('Error guardando inventario:', e);
        }
    }, [stock, movimientos]);

    // Sincronización reactiva con Despacho
    useEffect(() => {
        const handleDespacho = (e) => {
            const cant = e.detail?.bidonesDespachados || 0;
            if (cant > 0) {
                setStock((prev) => ({
                    ...prev,
                    llenos: Math.max(0, prev.llenos - cant)
                }));
                const nuevoMov = {
                    id: `mov-${Date.now()}`,
                    fecha: 'Hoy (En ruta)',
                    tipo: 'DESPACHO',
                    detalle: `Despacho de ${cant} bidones llenos a ruta`,
                    responsable: 'Supervisor Despacho',
                    cantidad: cant,
                    signo: '-'
                };
                setMovimientos((prev) => [nuevoMov, ...prev]);
            }
        };

        const handleRetorno = (e) => {
            const vacios = e.detail?.vaciosRetornados || 0;
            const mermas = e.detail?.mermas || 0;
            if (vacios > 0 || mermas > 0) {
                setStock((prev) => ({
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
                    responsable: 'Patio de Lavado',
                    cantidad: vacios,
                    signo: '+'
                };
                setMovimientos((prev) => [nuevoMov, ...prev]);
            }
        };

        window.addEventListener('starlife_inventario_despacho', handleDespacho);
        window.addEventListener('starlife_inventario_retorno', handleRetorno);
        return () => {
            window.removeEventListener('starlife_inventario_despacho', handleDespacho);
            window.removeEventListener('starlife_inventario_retorno', handleRetorno);
        };
    }, []);

    // Acción: Llenado Rápido (vacíos -> llenos)
    const handleConfirmarLlenado = useCallback(({ cantidad, responsable }) => {
        setStock((prev) => ({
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
            cantidad,
            signo: '+'
        };
        setMovimientos((prev) => [nuevoMov, ...prev]);
        toast.success(`Llenado rápido registrado: +${cantidad} bidones listos.`);
    }, []);

    // Acción: Conteo Físico Cuadre Diario
    const handleConfirmarCuadre = useCallback(({ totalFisicoLlenos, totalFisicoVacios, deltaLlenos, deltaVacios, justificacion }) => {
        setStock((prev) => ({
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
            cantidad: totalFisicoLlenos + totalFisicoVacios,
            signo: '='
        };
        setMovimientos((prev) => [nuevoMov, ...prev]);

        if (deltaLlenos === 0 && deltaVacios === 0) {
            toast.success('Cuadre diario finalizado: inventario cuadrado al 100%.');
        } else {
            toast.warning(`Cuadre diario registrado con ajuste: Δ llenos (${deltaLlenos}), Δ vacíos (${deltaVacios}).`);
        }
    }, []);

    // Acción: Declarar Merma
    const handleConfirmarMerma = useCallback(({ cantidad, tipoOrigen, motivo, observacion }) => {
        setStock((prev) => {
            const nuevoVacios = tipoOrigen === 'planta' ? Math.max(0, prev.vacios - cantidad) : prev.vacios;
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
            cantidad,
            signo: '-'
        };
        setMovimientos((prev) => [nuevoMov, ...prev]);
        toast.error(`Merma declarada: ${cantidad} envase(s) dado(s) de baja.`);
    }, []);

    return (
        <div className="max-w-7xl mx-auto space-y-5 animate-in fade-in duration-150 pb-12">
            {/* Cabecera de la Sección y Botones de Acción */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-slate-200">
                <div>
                    <h1 className="text-lg font-bold text-slate-900 tracking-tight font-heading flex items-center gap-2">
                        <Boxes className="w-5 h-5 text-sky-700" />
                        <span>Control de Inventario y Parque de Bidones</span>
                    </h1>
                    <p className="text-xs text-slate-500 font-normal">
                        Monitoreo continuo de los 4 balances de envases de 20L, llenado rápido y cuadre diario.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        variant="secondary"
                        onClick={() => setModalMermaOpen(true)}
                        icon={AlertOctagon}
                        className="text-xs text-rose-700 hover:text-rose-800 hover:bg-rose-50"
                    >
                        Declarar merma
                    </Button>

                    <Button
                        variant="secondary"
                        onClick={() => setModalCuadreOpen(true)}
                        icon={ClipboardCheck}
                        className="text-xs"
                    >
                        Cuadre diario
                    </Button>

                    <Button
                        variant="primary"
                        onClick={() => setModalLlenadoOpen(true)}
                        icon={Droplets}
                        className="text-xs"
                    >
                        Llenado rápido
                    </Button>
                </div>
            </div>

            {/* Franja de 4 Balances de Inventario */}
            <BalanceMetricStrip
                stockLlenos={stock.llenos}
                stockVacios={stock.vacios}
                stockCustodia={stock.custodia}
                stockMermas={stock.mermas}
                totalParque={stock.totalParque}
            />

            {/* Tabla Historial de Movimientos */}
            <TablaHistorialInventario movimientos={movimientos} />

            {/* Modales Desacoplados */}
            <ModalLlenadoRapido
                isOpen={modalLlenadoOpen}
                onClose={() => setModalLlenadoOpen(false)}
                stockVaciosDisponibles={stock.vacios}
                onConfirmarLlenado={handleConfirmarLlenado}
            />

            <ModalCuadreDiarioStepper
                isOpen={modalCuadreOpen}
                onClose={() => setModalCuadreOpen(false)}
                stockTeoricoLlenos={stock.llenos}
                stockTeoricoVacios={stock.vacios}
                onConfirmarCuadre={handleConfirmarCuadre}
            />

            <ModalRegistroMerma
                isOpen={modalMermaOpen}
                onClose={() => setModalMermaOpen(false)}
                onConfirmarMerma={handleConfirmarMerma}
            />
        </div>
    );
}
