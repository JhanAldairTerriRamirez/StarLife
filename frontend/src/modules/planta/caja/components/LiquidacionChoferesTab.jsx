import React, { useState, useRef } from 'react';
import { Check, AlertCircle, ShieldAlert } from 'lucide-react';
import { formatearSoles } from '../../../../utils/formatters';
import StatusBadge from '../../../../components/ui/StatusBadge';
import Button from '../../../../components/ui/Button';
import ModalDialog from '../../../../components/ui/ModalDialog';

const TIPOS_FALLA_ROTURA = [
    'Fisura Cuerpo',
    'Golpe Base',
    'Rotura Boca/Asa',
    'Contaminación Química/Olor',
    'Desgaste Térmico/Luz',
];

function generarRequestIdLiq(idHojaRuta) {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return `liq-${idHojaRuta}-${crypto.randomUUID()}`;
    }
    return `liq-${idHojaRuta}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function obtenerAccionesPermitidas(inc) {
    if (!inc) return [];
    if (inc.tipoDiferencia === 'Dinero') {
        return ['Ajuste Dinero', 'Conciliado sin Ajuste Stock'];
    }
    if (inc.valorDiferencia < 0) {
        if (inc.origen === 'Cuadre Inventario') {
            return ['Baja por Pérdida', 'Conciliado sin Ajuste Stock'];
        }
        return ['Recuperado a Llenos', 'Recuperado a Vacíos', 'Baja por Pérdida', 'Conciliado sin Ajuste Stock'];
    }
    if (inc.origen === 'Entrega Ruta') {
        return ['Conciliado sin Ajuste Stock', 'Devolución a Cliente'];
    }
    return ['Alta a Vacíos', 'Alta a Llenos', 'Conciliado sin Ajuste Stock'];
}

export default function LiquidacionChoferesTab({
    choferes = [],
    incidencias = [],
    turnoAbierto = false,
    puedeResolverIncidencias = false,
    onLiquidarChofer,
    onResolverIncidencia,
    guardando = false,
}) {
    const [choferALiquidar, setChoferALiquidar] = useState(null);
    const [efectivoRecibido, setEfectivoRecibido] = useState('');
    const [llenosDevueltos, setLlenosDevueltos] = useState('0');
    const [vaciosDevueltos, setVaciosDevueltos] = useState('0');
    const [mermasAdicionales, setMermasAdicionales] = useState('0');
    const [tipoContenidoMerma, setTipoContenidoMerma] = useState('Vacío');
    const [tipoFallaMerma, setTipoFallaMerma] = useState(TIPOS_FALLA_ROTURA[0]);
    const [motivoMerma, setMotivoMerma] = useState('');
    const [observaciones, setObservaciones] = useState('');
    const requestIdRef = useRef('');

    const [incidenciaResolver, setIncidenciaResolver] = useState(null);
    const [accionResolucion, setAccionResolucion] = useState('');
    const [motivoResolucion, setMotivoResolucion] = useState('');

    const abrirModalLiquidacion = (ch) => {
        setChoferALiquidar(ch);
        setEfectivoRecibido(Number(ch.efectivoRecaudado ?? 0).toFixed(2));
        setLlenosDevueltos(String(ch.llenosDevueltosEsperados ?? 0));
        setVaciosDevueltos(String(ch.vaciosEsperados ?? ch.envasesRecogidos ?? 0));
        setMermasAdicionales('0');
        setTipoContenidoMerma('Vacío');
        setTipoFallaMerma(TIPOS_FALLA_ROTURA[0]);
        setMotivoMerma('');
        setObservaciones('');
        requestIdRef.current = generarRequestIdLiq(ch.idHojaRuta || ch.id);
    };

    const cerrarModal = () => setChoferALiquidar(null);

    const efecNum = parseFloat(efectivoRecibido);
    const efectivoValido = !Number.isNaN(efecNum) && efecNum >= 0;
    const teoricoDinero = Number(choferALiquidar?.efectivoRecaudado || 0);
    const diferenciaEfectivo = efectivoValido ? Math.round((efecNum - teoricoDinero) * 100) / 100 : 0;

    const mermasAdicNum = Math.max(0, parseInt(mermasAdicionales, 10) || 0);
    const adicLleno = tipoContenidoMerma === 'Lleno' ? mermasAdicNum : 0;
    const adicVacio = tipoContenidoMerma !== 'Lleno' ? mermasAdicNum : 0;

    const esperadosLlenos = Math.max(0, Number(choferALiquidar?.llenosDevueltosEsperados || 0) - adicLleno);
    const esperadosVacios = Math.max(0, Number(choferALiquidar?.vaciosEsperados || 0) - adicVacio);
    const llenosNum = Math.max(0, parseInt(llenosDevueltos, 10) || 0);
    const vaciosNum = Math.max(0, parseInt(vaciosDevueltos, 10) || 0);
    const difLlenos = llenosNum - esperadosLlenos;
    const difVacios = vaciosNum - esperadosVacios;

    const hayDiferencia = Math.abs(diferenciaEfectivo) >= 0.01 || difLlenos !== 0 || difVacios !== 0;
    const faltaObservacion = hayDiferencia && observaciones.trim().length < 5;
    const faltaMotivoMerma = mermasAdicNum > 0 && motivoMerma.trim().length < 5;

    const handleConfirmarLiquidacion = async (e) => {
        e.preventDefault();
        if (!choferALiquidar || !efectivoValido || faltaObservacion || faltaMotivoMerma || guardando) return;

        const ok = await onLiquidarChofer(choferALiquidar.idHojaRuta || choferALiquidar.id, {
            efectivoRendido: efecNum.toFixed(2),
            llenosDevueltos: llenosNum,
            vaciosDevueltos: vaciosNum,
            mermasAdicionales: mermasAdicNum,
            tipoContenidoMermaAdicional: tipoContenidoMerma,
            tipoFallaMerma,
            motivoMerma: motivoMerma.trim(),
            observaciones: observaciones.trim(),
            requestId: requestIdRef.current,
        });
        if (ok !== false) cerrarModal();
    };

    const abrirModalResolver = (inc) => {
        const acciones = obtenerAccionesPermitidas(inc);
        setIncidenciaResolver(inc);
        setAccionResolucion(acciones[0] || 'Conciliado sin Ajuste Stock');
        setMotivoResolucion('');
    };

    const handleConfirmarResolucion = async (e) => {
        e.preventDefault();
        if (!incidenciaResolver || motivoResolucion.trim().length < 5 || guardando) return;
        const ok = await onResolverIncidencia?.(incidenciaResolver.idIncidencia, {
            accionResolucion,
            motivoResolucion: motivoResolucion.trim(),
        });
        if (ok !== false) setIncidenciaResolver(null);
    };

    const incidenciasPendientes = incidencias.filter((i) => i.estado === 'Pendiente');

    return (
        <div className="space-y-6">
            <div className="border border-[#dce5ef] rounded-[12px] bg-white overflow-hidden shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                <div className="p-[14px] border-b border-[#e2e8f0] bg-[#f8fafc] flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h2 className="text-[14px] leading-[20px] font-bold text-[#0f172a] font-heading tracking-[-0.35px]">
                            Liquidación de Rutas y Envases
                        </h2>
                        <span className="text-[12px] leading-[16px] text-[#64748b] block">
                            Arqueo por separado de efectivo, bidones llenos devueltos, vacíos retornados y mermas adicionales.
                        </span>
                    </div>
                    {!turnoAbierto && (
                        <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md">
                            Abre un turno de caja para liquidar rutas completadas
                        </span>
                    )}
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-[#f8fafc] text-[12px] leading-[16px] font-semibold text-[#64748b] border-b border-[#e2e8f0]">
                            <tr>
                                <th className="px-[16px] py-[10px]">Unidad / Chofer</th>
                                <th className="px-[16px] py-[10px]">Ruta</th>
                                <th className="px-[16px] py-[10px] text-right">Efectivo esperado</th>
                                <th className="px-[16px] py-[10px] text-center">Llenos / Vacíos esp.</th>
                                <th className="px-[16px] py-[10px] text-center">Estado</th>
                                <th className="px-[16px] py-[10px] text-right">Acción</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e2e8f0] text-[12px]">
                            {choferes.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="text-center py-8 text-slate-500 font-medium">
                                        <p className="font-semibold text-slate-700">No hay rutas completadas o liquidadas</p>
                                        <p className="text-xs text-slate-500 mt-0.5">Cuando un chofer finalice su reparto aparecerá aquí para liquidación.</p>
                                    </td>
                                </tr>
                            ) : (
                                choferes.map((ch) => {
                                    const isLiquidado = ch.estadoRuta === 'Liquidada' || ch.estado === 'LIQUIDADO';
                                    const espL = ch.liquidacion?.llenosDevueltosEsperados ?? ch.llenosDevueltosEsperados ?? 0;
                                    const espV = ch.liquidacion?.vaciosEsperados ?? ch.vaciosEsperados ?? 0;

                                    return (
                                        <tr key={ch.idHojaRuta || ch.id} className="hover:bg-slate-50/70 transition-colors">
                                            <td className="px-[16px] py-[12px] min-w-0">
                                                <div className="flex flex-col min-w-0">
                                                    <span className="font-semibold text-[#0f172a] block text-[14px] leading-[20px] truncate">
                                                        {ch.nombre}
                                                    </span>
                                                    <span className="text-[#64748b] text-[12px] leading-[16px] truncate">
                                                        {ch.unidad}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-[16px] py-[12px] text-[#475569] max-w-[220px] truncate text-[12px] leading-[16px]">
                                                <span className="font-medium text-slate-800 block">{ch.codigoRuta}</span>
                                                <span className="text-[11px] text-slate-500">
                                                    {ch.fecha} · {ch.pedidosEntregados}/{ch.pedidosTotal} entregas
                                                </span>
                                            </td>
                                            <td className="px-[16px] py-[12px] text-right font-sans font-semibold text-[#0f172a] tabular-nums text-[14px] leading-[20px] whitespace-nowrap">
                                                {formatearSoles(ch.efectivoRecaudado)}
                                            </td>
                                            <td className="px-[16px] py-[12px] text-center tabular-nums text-[12px] leading-[16px]">
                                                <span className="font-semibold text-slate-900">{espL} L</span>
                                                <span className="text-slate-400"> · </span>
                                                <span className="font-semibold text-sky-800">{espV} V</span>
                                                {(ch.mermasRutaRegistradas || 0) > 0 && (
                                                    <span className="block text-[11px] text-rose-700 font-medium">
                                                        {ch.mermasRutaRegistradas} merma(s) en ruta
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-[16px] py-[12px] text-center">
                                                <StatusBadge
                                                    variant={
                                                        isLiquidado
                                                            ? ch.liquidacion?.estadoLiquidacion === 'Observada'
                                                                ? 'warning'
                                                                : 'success'
                                                            : 'info'
                                                    }
                                                >
                                                    {isLiquidado
                                                        ? `Liquidada (${ch.liquidacion?.estadoLiquidacion || 'Conforme'})`
                                                        : 'Lista p/ liquidar'}
                                                </StatusBadge>
                                            </td>
                                            <td className="px-[16px] py-[12px] text-right">
                                                {isLiquidado ? (
                                                    <span className="text-[#047857] font-medium text-xs inline-flex items-center gap-1">
                                                        <Check className="w-3.5 h-3.5" />
                                                        {formatearSoles(ch.liquidacion?.totalEfectivoRendido ?? ch.efectivoRecaudado)}
                                                    </span>
                                                ) : (
                                                    <Button
                                                        variant="primary"
                                                        disabled={!turnoAbierto || guardando}
                                                        onClick={() => abrirModalLiquidacion(ch)}
                                                        className="text-[12px]"
                                                    >
                                                        Liquidar
                                                    </Button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Panel de Incidencias Operativas */}
            <div className="border border-[#dce5ef] rounded-[12px] bg-white overflow-hidden shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]">
                <div className="p-[14px] border-b border-[#e2e8f0] bg-[#f8fafc] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <ShieldAlert className="size-4 text-amber-600" />
                        <div>
                            <h3 className="text-[14px] leading-[20px] font-bold text-[#0f172a] font-heading tracking-[-0.35px]">
                                Incidencias Operativas y Diferencias ({incidenciasPendientes.length} pendientes)
                            </h3>
                            <span className="text-[12px] leading-[16px] text-[#64748b] block">
                                Diferencias separadas de Dinero, Llenos o Vacíos en ruta, entregas, caja o cuadres. Solo Supervisor o Administrador puede resolver.
                            </span>
                        </div>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-[#f8fafc] text-[12px] leading-[16px] font-semibold text-[#64748b] border-b border-[#e2e8f0]">
                            <tr>
                                <th className="px-[16px] py-[10px]">Origen</th>
                                <th className="px-[16px] py-[10px]">Tipo / Diferencia</th>
                                <th className="px-[16px] py-[10px]">Detalle / Motivo</th>
                                <th className="px-[16px] py-[10px] text-center">Estado</th>
                                <th className="px-[16px] py-[10px] text-right">Resolución</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e2e8f0] text-[12px]">
                            {incidencias.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="text-center py-6 text-slate-500">
                                        Sin incidencias operativas registradas.
                                    </td>
                                </tr>
                            ) : (
                                incidencias.map((inc) => {
                                    const esDinero = inc.tipoDiferencia === 'Dinero';
                                    const difTexto = esDinero
                                        ? `${inc.valorDiferencia > 0 ? '+' : ''}${formatearSoles(inc.valorDiferencia)}`
                                        : `${inc.valorDiferencia > 0 ? '+' : ''}${Math.round(inc.valorDiferencia)} bid.`;
                                    return (
                                        <tr key={inc.idIncidencia} className="hover:bg-slate-50/60">
                                            <td className="px-[16px] py-[10px]">
                                                <span className="font-semibold text-slate-900 block">{inc.origen}</span>
                                                {inc.codigoReferencia && (
                                                    <span className="text-[11px] text-slate-500">{inc.codigoReferencia}</span>
                                                )}
                                            </td>
                                            <td className="px-[16px] py-[10px] tabular-nums">
                                                <span className="font-semibold text-slate-800">{inc.tipoDiferencia}: </span>
                                                <span className={inc.valorDiferencia < 0 ? 'font-bold text-rose-700' : 'font-bold text-amber-700'}>
                                                    {difTexto}
                                                </span>
                                            </td>
                                            <td className="px-[16px] py-[10px] text-slate-700 max-w-md">
                                                <span>{inc.motivo}</span>
                                                {inc.accionResolucion && (
                                                    <span className="block text-[11px] text-emerald-800 mt-0.5">
                                                        {inc.accionResolucion} · {inc.motivoResolucion} ({inc.autorizador || 'Supervisor'})
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-[16px] py-[10px] text-center">
                                                <StatusBadge
                                                    variant={
                                                        inc.estado === 'Pendiente'
                                                            ? 'warning'
                                                            : inc.estado === 'Aprobada'
                                                            ? 'success'
                                                            : 'danger'
                                                    }
                                                >
                                                    {inc.estado}
                                                </StatusBadge>
                                            </td>
                                            <td className="px-[16px] py-[10px] text-right">
                                                {inc.estado === 'Pendiente' && puedeResolverIncidencias ? (
                                                    <Button
                                                        variant="secondary"
                                                        onClick={() => abrirModalResolver(inc)}
                                                        disabled={guardando}
                                                        className="text-[11px]"
                                                    >
                                                        Resolver
                                                    </Button>
                                                ) : inc.estado === 'Pendiente' ? (
                                                    <span className="text-[11px] text-slate-500">Requiere Supervisor</span>
                                                ) : (
                                                    <span className="text-[11px] text-emerald-700 font-semibold">Auditada</span>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {choferALiquidar && (
                <ModalDialog
                    isOpen={Boolean(choferALiquidar)}
                    onClose={cerrarModal}
                    title={`Liquidar ${choferALiquidar.codigoRuta} · ${choferALiquidar.nombre}`}
                    maxWidth="max-w-lg"
                    footer={
                        <>
                            <Button variant="secondary" onClick={cerrarModal} disabled={guardando}>
                                Cancelar
                            </Button>
                            <Button
                                variant="primary"
                                type="submit"
                                form="form-liquidacion-chofer"
                                disabled={!efectivoValido || faltaObservacion || faltaMotivoMerma || guardando}
                            >
                                {guardando ? 'Liquidando...' : 'Confirmar liquidación'}
                            </Button>
                        </>
                    }
                >
                    <form id="form-liquidacion-chofer" onSubmit={handleConfirmarLiquidacion} className="space-y-4 text-xs">
                        <div className="p-3 bg-slate-50 border border-slate-200 rounded-[8px] space-y-1.5 tabular-nums">
                            <div className="flex justify-between text-slate-600">
                                <span>Cobranza en efectivo esperada:</span>
                                <span className="font-semibold text-slate-900">{formatearSoles(teoricoDinero)}</span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                                <span>Llenos cargados salida:</span>
                                <span className="font-semibold text-slate-900">{choferALiquidar.bidonesCargadosSalida}</span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                                <span>Llenos entregados / Vacíos recogidos:</span>
                                <span className="font-semibold text-slate-900">
                                    {choferALiquidar.llenosEntregados} L / {choferALiquidar.vaciosRecibidosRuta} V
                                </span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                                <span>Mermas ya declaradas en paradas:</span>
                                <span className="font-semibold text-rose-700">
                                    {choferALiquidar.mermasRutaRegistradas} ({choferALiquidar.mermasRutaLlenos} L, {choferALiquidar.mermasRutaVacios} V)
                                </span>
                            </div>
                            <div className="pt-1 border-t border-slate-200 flex justify-between font-bold text-slate-800">
                                <span>Esperado tras mermas adicionales:</span>
                                <span>
                                    {esperadosLlenos} Llenos · {esperadosVacios} Vacíos
                                </span>
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label htmlFor="liq-efectivo-recibido" className="font-semibold text-slate-700 block">
                                Efectivo real contado en mano (Soles)
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-semibold text-sm pointer-events-none">
                                    S/
                                </span>
                                <input
                                    id="liq-efectivo-recibido"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={efectivoRecibido}
                                    onChange={(e) => setEfectivoRecibido(e.target.value)}
                                    className="w-full h-10 pl-8 pr-3 rounded-[8px] border border-slate-200 font-sans font-bold tabular-nums text-right text-slate-900 focus:outline-none focus:border-sky-700"
                                    required
                                />
                            </div>
                            {Math.abs(diferenciaEfectivo) >= 0.01 && (
                                <span className={`text-[11px] font-semibold flex items-center gap-1 mt-1 ${diferenciaEfectivo < 0 ? 'text-rose-700' : 'text-amber-700'}`}>
                                    <AlertCircle className="w-3.5 h-3.5" />
                                    {diferenciaEfectivo < 0
                                        ? `Faltante de dinero: S/ ${Math.abs(diferenciaEfectivo).toFixed(2)}`
                                        : `Sobrante de dinero: +S/ ${diferenciaEfectivo.toFixed(2)}`}
                                </span>
                            )}
                        </div>

                        <div className="grid grid-cols-3 gap-2.5">
                            <div className="space-y-1">
                                <label htmlFor="liq-llenos" className="font-semibold text-slate-700 block">
                                    Llenos devueltos
                                </label>
                                <input
                                    id="liq-llenos"
                                    type="number"
                                    min="0"
                                    value={llenosDevueltos}
                                    onChange={(e) => setLlenosDevueltos(e.target.value)}
                                    className="w-full h-9 px-2.5 rounded-[8px] border border-slate-200 font-sans font-semibold tabular-nums text-right text-slate-900 focus:outline-none focus:border-sky-700"
                                    required
                                />
                                {difLlenos !== 0 && (
                                    <span className={`text-[11px] font-semibold block ${difLlenos < 0 ? 'text-rose-700' : 'text-amber-700'}`}>
                                        Dif: {difLlenos > 0 ? `+${difLlenos}` : difLlenos}
                                    </span>
                                )}
                            </div>

                            <div className="space-y-1">
                                <label htmlFor="liq-vacios" className="font-semibold text-slate-700 block">
                                    Vacíos devueltos
                                </label>
                                <input
                                    id="liq-vacios"
                                    type="number"
                                    min="0"
                                    value={vaciosDevueltos}
                                    onChange={(e) => setVaciosDevueltos(e.target.value)}
                                    className="w-full h-9 px-2.5 rounded-[8px] border border-slate-200 font-sans font-semibold tabular-nums text-right text-slate-900 focus:outline-none focus:border-sky-700"
                                    required
                                />
                                {difVacios !== 0 && (
                                    <span className={`text-[11px] font-semibold block ${difVacios < 0 ? 'text-rose-700' : 'text-amber-700'}`}>
                                        Dif: {difVacios > 0 ? `+${difVacios}` : difVacios}
                                    </span>
                                )}
                            </div>

                            <div className="space-y-1">
                                <label htmlFor="liq-mermas" className="font-semibold text-slate-700 block">
                                    Mermas adic.
                                </label>
                                <input
                                    id="liq-mermas"
                                    type="number"
                                    min="0"
                                    value={mermasAdicionales}
                                    onChange={(e) => setMermasAdicionales(e.target.value)}
                                    className="w-full h-9 px-2.5 rounded-[8px] border border-slate-200 font-sans font-semibold tabular-nums text-right text-rose-700 focus:outline-none focus:border-rose-500"
                                />
                            </div>
                        </div>

                        {mermasAdicNum > 0 && (
                            <div className="p-2.5 rounded-lg bg-rose-50/70 border border-rose-200 space-y-2">
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="font-semibold text-rose-900 block mb-0.5">Contenido merma adic.</label>
                                        <select
                                            value={tipoContenidoMerma}
                                            onChange={(e) => setTipoContenidoMerma(e.target.value)}
                                            className="w-full h-8 px-2 rounded border border-rose-200 bg-white text-xs"
                                        >
                                            <option value="Vacío">Vacío</option>
                                            <option value="Lleno">Lleno</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="font-semibold text-rose-900 block mb-0.5">Tipo falla</label>
                                        <select
                                            value={tipoFallaMerma}
                                            onChange={(e) => setTipoFallaMerma(e.target.value)}
                                            className="w-full h-8 px-2 rounded border border-rose-200 bg-white text-xs"
                                        >
                                            {TIPOS_FALLA_ROTURA.map((f) => (
                                                <option key={f} value={f}>{f}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                                <input
                                    type="text"
                                    value={motivoMerma}
                                    onChange={(e) => setMotivoMerma(e.target.value)}
                                    placeholder="Motivo de merma adicional al descargar (mín. 5 caracteres)..."
                                    minLength={5}
                                    maxLength={150}
                                    required
                                    className="w-full h-8 px-2.5 rounded border border-rose-200 bg-white text-xs"
                                />
                            </div>
                        )}

                        <div className="space-y-1">
                            <label htmlFor="liq-obs" className="font-semibold text-slate-700 block">
                                Observaciones {hayDiferencia ? '(obligatorio por diferencia)' : '(opcional)'}
                            </label>
                            <textarea
                                id="liq-obs"
                                rows={2}
                                value={observaciones}
                                onChange={(e) => setObservaciones(e.target.value)}
                                placeholder={hayDiferencia ? 'Explica el motivo de la diferencia (mín. 5 caracteres)...' : 'Notas de liquidación...'}
                                required={hayDiferencia}
                                minLength={hayDiferencia ? 5 : 0}
                                maxLength={255}
                                className="w-full p-2.5 rounded-[8px] border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-sky-700"
                            />
                        </div>
                    </form>
                </ModalDialog>
            )}

            {incidenciaResolver && (
                <ModalDialog
                    isOpen={Boolean(incidenciaResolver)}
                    onClose={() => setIncidenciaResolver(null)}
                    title={`Resolver incidencia #${incidenciaResolver.idIncidencia}`}
                    maxWidth="max-w-md"
                    footer={
                        <>
                            <Button variant="secondary" onClick={() => setIncidenciaResolver(null)} disabled={guardando}>
                                Cancelar
                            </Button>
                            <Button
                                variant="primary"
                                type="submit"
                                form="form-resolver-incidencia"
                                disabled={guardando || motivoResolucion.trim().length < 5}
                            >
                                {guardando ? 'Aplicando...' : 'Autorizar resolución'}
                            </Button>
                        </>
                    }
                >
                    <form id="form-resolver-incidencia" onSubmit={handleConfirmarResolucion} className="space-y-3 text-xs">
                        <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-950">
                            <strong className="block">{incidenciaResolver.origen} · {incidenciaResolver.tipoDiferencia} ({incidenciaResolver.valorDiferencia})</strong>
                            <span className="block mt-0.5">{incidenciaResolver.motivo}</span>
                        </div>
                        <div className="space-y-1">
                            <label htmlFor="inc-accion" className="font-semibold text-slate-700 block">
                                Acción autorizada
                            </label>
                            <select
                                id="inc-accion"
                                value={accionResolucion}
                                onChange={(e) => setAccionResolucion(e.target.value)}
                                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs"
                            >
                                {obtenerAccionesPermitidas(incidenciaResolver).map((acc) => (
                                    <option key={acc} value={acc}>{acc}</option>
                                ))}
                            </select>
                        </div>
                        <div className="space-y-1">
                            <label htmlFor="inc-motivo-res" className="font-semibold text-slate-700 block">
                                Sustento de autorización (mín. 5 caracteres)
                            </label>
                            <textarea
                                id="inc-motivo-res"
                                rows={3}
                                value={motivoResolucion}
                                onChange={(e) => setMotivoResolucion(e.target.value)}
                                placeholder="Ej. Bidón verificado físicamente en patio o baja aprobada"
                                minLength={5}
                                maxLength={255}
                                required
                                autoFocus
                                className="w-full p-2.5 rounded-lg border border-slate-200 text-xs"
                            />
                        </div>
                    </form>
                </ModalDialog>
            )}
        </div>
    );
}
