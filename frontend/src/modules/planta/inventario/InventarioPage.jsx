import React, { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import BalanceMetricStrip from './components/BalanceMetricStrip';
import ModalLlenadoRapido from './components/ModalLlenadoRapido';
import ModalCuadreDiarioStepper from './components/ModalCuadreDiarioStepper';
import ModalRegistroMerma from './components/ModalRegistroMerma';
import TablaHistorialInventario from './components/TablaHistorialInventario';
import Button from '../../../components/ui/Button';
import { FIGMA_ICONS } from '../../../assets/figma';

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
    { id: 'mov-1', fecha: 'Hoy 11:30', tipo: 'LLENADO', detalle: 'Llenado rápido tanda mañana (Lote #41)', responsable: 'Juan Paredes', cantidad: 50 },
    { id: 'mov-2', fecha: 'Hoy 09:15', tipo: 'DESPACHO', detalle: 'Carga a Camioneta H2B-814 (Ruta Centro)', responsable: 'Carlos Mendoza', cantidad: 40 },
    { id: 'mov-3', fecha: 'Hoy 08:00', tipo: 'LLENADO', detalle: 'Llenado rápido apertura de jornada', responsable: 'Juan Paredes', cantidad: 80 },
    { id: 'mov-4', fecha: 'Ayer 17:45', tipo: 'CUADRE', detalle: 'Cuadre físico de cierre sin discrepancia', responsable: 'Supervisor Planta', cantidad: 450 },
    { id: 'mov-5', fecha: 'Ayer 15:20', tipo: 'MERMA', detalle: 'Fisura en base detectada en lavadora', responsable: 'Operador Lavado', cantidad: 1 }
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
                setStock((prev) => {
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
                    cantidad: vacios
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
            cantidad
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
            cantidad: totalFisicoLlenos + totalFisicoVacios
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
            let nuevoVacios = prev.vacios;
            let nuevoCustodia = prev.custodia;
            if (tipoOrigen === 'Ruta Reparto' || tipoOrigen === 'ruta') {
                nuevoCustodia = Math.max(0, prev.custodia - cantidad);
            } else {
                nuevoVacios = Math.max(0, prev.vacios - cantidad);
            }
            return {
                ...prev,
                vacios: nuevoVacios,
                custodia: nuevoCustodia,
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
        setMovimientos((prev) => [nuevoMov, ...prev]);
        toast.error(`Merma declarada: ${cantidad} envase(s) dado(s) de baja.`);
    }, []);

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
                        Monitoreo continuo de los 4 balances de envases de 20L, llenado rápido y cuadre diario.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-[8px] shrink-0">
                    <Button
                        variant="secondary"
                        onClick={() => setModalMermaOpen(true)}
                        iconSrc={FIGMA_ICONS.alertDark}
                    >
                        Declarar merma
                    </Button>

                    <Button
                        variant="secondary"
                        onClick={() => setModalCuadreOpen(true)}
                        iconSrc={FIGMA_ICONS.clipboardDark}
                    >
                        Cuadre diario
                    </Button>

                    <Button
                        variant="primary"
                        onClick={() => setModalLlenadoOpen(true)}
                        iconSrc={FIGMA_ICONS.dropletsWhite}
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
