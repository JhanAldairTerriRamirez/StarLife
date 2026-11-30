import React from 'react';
import { Banknote, ArrowRight, Sparkles, TrendingDown, ArrowDownRight, CheckCircle2 } from 'lucide-react';
import { formatearSoles } from '../../../utils/formatters';

export default function CatalogoKpiShowcase() {
    const kpiData = {
        label: "Efectivo en Gaveta",
        amount: -12330,
        subtext: "Físico disponible en gaveta"
    };

    return (
        <div className="space-y-6 max-w-7xl mx-auto pb-16">
            {/* Cabecera del Catálogo */}
            <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-sky-100 text-sky-800 flex items-center justify-center shrink-0">
                        <Sparkles className="w-5 h-5 text-[#004e82]" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                            9 Opciones de Fondo para Tarjetas KPI (StarLife)
                        </h1>
                        <p className="text-xs text-slate-500 font-normal">
                            Tu misma tarjeta actual pero con el fondo enriquecido para eliminar la sensación de vacío. Elige tu favorito.
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                        Fondo Blanco · Paleta Oficial StarLife
                    </span>
                </div>
            </div>

            {/* Grid 3x3 de los 9 Modelos */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

                {/* ========================================================
                    OPCIÓN 1: Ghost Sparkline Onda Fluida (Stripe Sigma)
                   ======================================================== */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs px-1">
                        <span className="font-bold text-slate-900">Opción 1: Sparkline Onda Fluida</span>
                        <span className="text-[10px] text-sky-800 bg-sky-100/70 border border-sky-200 px-2 py-0.5 rounded-full font-semibold">Stripe Sigma</span>
                    </div>
                    <div className="relative rounded-lg border border-[#dce8f2] bg-[#f8fbfe] shadow-2xs overflow-hidden flex flex-col justify-between group hover:border-sky-300 transition-all">
                        {/* Gráfica de área SVG suave de fondo */}
                        <div className="absolute bottom-10 left-0 right-0 h-16 pointer-events-none overflow-hidden">
                            <svg className="w-full h-full" viewBox="0 0 290 60" preserveAspectRatio="none" fill="none">
                                <path 
                                    d="M 0,45 Q 40,50 80,30 T 160,18 T 230,35 T 290,10 L 290,60 L 0,60 Z" 
                                    fill="#0284c7" 
                                    fillOpacity="0.08" 
                                />
                                <path 
                                    d="M 0,45 Q 40,50 80,30 T 160,18 T 230,35 T 290,10" 
                                    stroke="#0284c7" 
                                    strokeWidth="1.5" 
                                    strokeOpacity="0.25" 
                                />
                            </svg>
                        </div>

                        {/* Cuerpo Principal */}
                        <div className="relative z-10 p-5 space-y-1">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{kpiData.label}</span>
                                <div className="w-8 h-8 rounded-lg bg-[#004e82] text-white flex items-center justify-center shadow-2xs shrink-0">
                                    <Banknote className="w-4 h-4 text-white" />
                                </div>
                            </div>
                            <div className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums pt-1">
                                {formatearSoles(kpiData.amount)}
                            </div>
                        </div>

                        {/* Franja Inferior */}
                        <div className="relative z-10 bg-[#edf5fb] border-t border-[#dce8f2] px-5 py-2.5 flex items-center justify-between text-xs text-slate-600">
                            <span>{kpiData.subtext}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-[#004e82]" />
                        </div>
                    </div>
                    <p className="text-[11px] text-slate-500 px-1">Curva fluida que llena los 45px inferiores con un sutil pulso de telemetría financiera.</p>
                </div>

                {/* ========================================================
                    OPCIÓN 2: Sparkline Escalón Financiero (Mercury Bank)
                   ======================================================== */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs px-1">
                        <span className="font-bold text-slate-900">Opción 2: Escalón Contable</span>
                        <span className="text-[10px] text-sky-800 bg-sky-100/70 border border-sky-200 px-2 py-0.5 rounded-full font-semibold">Mercury Bank</span>
                    </div>
                    <div className="relative rounded-lg border border-[#dce8f2] bg-[#f8fbfe] shadow-2xs overflow-hidden flex flex-col justify-between group hover:border-sky-300 transition-all">
                        {/* Gráfica escalonada en fondo */}
                        <div className="absolute bottom-10 left-0 right-0 h-16 pointer-events-none overflow-hidden">
                            <svg className="w-full h-full" viewBox="0 0 290 60" preserveAspectRatio="none" fill="none">
                                <path 
                                    d="M 0,50 L 50,50 L 50,38 L 110,38 L 110,24 L 180,24 L 180,32 L 230,32 L 230,12 L 290,12 L 290,60 L 0,60 Z" 
                                    fill="#004e82" 
                                    fillOpacity="0.06" 
                                />
                                <path 
                                    d="M 0,50 L 50,50 L 50,38 L 110,38 L 110,24 L 180,24 L 180,32 L 230,32 L 230,12 L 290,12" 
                                    stroke="#004e82" 
                                    strokeWidth="1.2" 
                                    strokeOpacity="0.22" 
                                />
                            </svg>
                        </div>

                        <div className="relative z-10 p-5 space-y-1">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{kpiData.label}</span>
                                <div className="w-8 h-8 rounded-lg bg-[#004e82] text-white flex items-center justify-center shadow-2xs shrink-0">
                                    <Banknote className="w-4 h-4 text-white" />
                                </div>
                            </div>
                            <div className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums pt-1">
                                {formatearSoles(kpiData.amount)}
                            </div>
                        </div>

                        <div className="relative z-10 bg-[#edf5fb] border-t border-[#dce8f2] px-5 py-2.5 flex items-center justify-between text-xs text-slate-600">
                            <span>{kpiData.subtext}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-[#004e82]" />
                        </div>
                    </div>
                    <p className="text-[11px] text-slate-500 px-1">Línea escalonada de balance que refleja los momentos de ingresos y egresos de caja.</p>
                </div>

                {/* ========================================================
                    OPCIÓN 3: Micro-Barras de Volumen (Revolut Business)
                   ======================================================== */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs px-1">
                        <span className="font-bold text-slate-900">Opción 3: Micro-Barras de Flujo</span>
                        <span className="text-[10px] text-sky-800 bg-sky-100/70 border border-sky-200 px-2 py-0.5 rounded-full font-semibold">Revolut Business</span>
                    </div>
                    <div className="relative rounded-lg border border-[#dce8f2] bg-[#f8fbfe] shadow-2xs overflow-hidden flex flex-col justify-between group hover:border-sky-300 transition-all">
                        {/* Micro-barras verticales en fondo */}
                        <div className="absolute bottom-11 right-4 flex items-end gap-1.5 h-12 pointer-events-none opacity-20">
                            <div className="w-2.5 h-4 bg-[#004e82] rounded-xs" />
                            <div className="w-2.5 h-7 bg-[#004e82] rounded-xs" />
                            <div className="w-2.5 h-5 bg-[#004e82] rounded-xs" />
                            <div className="w-2.5 h-10 bg-[#004e82] rounded-xs" />
                            <div className="w-2.5 h-6 bg-[#004e82] rounded-xs" />
                            <div className="w-2.5 h-11 bg-[#004e82] rounded-xs" />
                            <div className="w-2.5 h-8 bg-[#004e82] rounded-xs" />
                            <div className="w-2.5 h-12 bg-[#004e82] rounded-xs" />
                        </div>

                        <div className="relative z-10 p-5 space-y-1">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{kpiData.label}</span>
                                <div className="w-8 h-8 rounded-lg bg-[#004e82] text-white flex items-center justify-center shadow-2xs shrink-0">
                                    <Banknote className="w-4 h-4 text-white" />
                                </div>
                            </div>
                            <div className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums pt-1">
                                {formatearSoles(kpiData.amount)}
                            </div>
                        </div>

                        <div className="relative z-10 bg-[#edf5fb] border-t border-[#dce8f2] px-5 py-2.5 flex items-center justify-between text-xs text-slate-600">
                            <span>{kpiData.subtext}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-[#004e82]" />
                        </div>
                    </div>
                    <p className="text-[11px] text-slate-500 px-1">Columnas translúcidas que transmiten densidad de transacciones sin estorbar la lectura.</p>
                </div>

                {/* ========================================================
                    OPCIÓN 4: Ondas Concéntricas de Agua (Identidad StarLife)
                   ======================================================== */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs px-1">
                        <span className="font-bold text-slate-900">Opción 4: Ondas de Agua Pura</span>
                        <span className="text-[10px] text-sky-800 bg-sky-100/70 border border-sky-200 px-2 py-0.5 rounded-full font-semibold">Agua StarLife</span>
                    </div>
                    <div className="relative rounded-lg border border-[#dce8f2] bg-[#f8fbfe] shadow-2xs overflow-hidden flex flex-col justify-between group hover:border-sky-300 transition-all">
                        {/* Ondas concéntricas de agua saliendo desde el icono */}
                        <svg className="absolute -top-6 -right-6 w-44 h-44 pointer-events-none text-sky-500 opacity-15" viewBox="0 0 160 160" fill="none" stroke="currentColor" strokeWidth="1.2">
                            <circle cx="140" cy="20" r="30" />
                            <circle cx="140" cy="20" r="60" />
                            <circle cx="140" cy="20" r="90" />
                            <circle cx="140" cy="20" r="120" />
                        </svg>

                        <div className="relative z-10 p-5 space-y-1">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{kpiData.label}</span>
                                <div className="w-8 h-8 rounded-lg bg-[#004e82] text-white flex items-center justify-center shadow-2xs shrink-0">
                                    <Banknote className="w-4 h-4 text-white" />
                                </div>
                            </div>
                            <div className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums pt-1">
                                {formatearSoles(kpiData.amount)}
                            </div>
                        </div>

                        <div className="relative z-10 bg-[#edf5fb] border-t border-[#dce8f2] px-5 py-2.5 flex items-center justify-between text-xs text-slate-600">
                            <span>{kpiData.subtext}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-[#004e82]" />
                        </div>
                    </div>
                    <p className="text-[11px] text-slate-500 px-1">Ondulaciones de agua que nacen del badge, alineadas al giro de negocio de bidones de agua.</p>
                </div>

                {/* ========================================================
                    OPCIÓN 5: Malla de Telemetría + Resplandor (Linear App)
                   ======================================================== */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs px-1">
                        <span className="font-bold text-slate-900">Opción 5: Telemetría & Luz Suave</span>
                        <span className="text-[10px] text-sky-800 bg-sky-100/70 border border-sky-200 px-2 py-0.5 rounded-full font-semibold">Linear App</span>
                    </div>
                    <div className="relative rounded-lg border border-[#dce8f2] bg-[#f8fbfe] shadow-2xs overflow-hidden flex flex-col justify-between group hover:border-sky-300 transition-all">
                        {/* Resplandor ambiental suave en esquina */}
                        <div className="absolute -top-6 -right-6 w-28 h-28 rounded-full bg-sky-300/35 blur-xl pointer-events-none" />
                        {/* Micro-puntos SVG */}
                        <div className="absolute top-2 right-2 w-32 h-20 pointer-events-none opacity-25">
                            <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                                <defs>
                                    <pattern id="dot-pat-opt5" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
                                        <circle cx="2" cy="2" r="1.2" fill="#004e82" />
                                    </pattern>
                                </defs>
                                <rect width="100%" height="100%" fill="url(#dot-pat-opt5)" />
                            </svg>
                        </div>

                        <div className="relative z-10 p-5 space-y-1">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{kpiData.label}</span>
                                <div className="w-8 h-8 rounded-lg bg-[#004e82] text-white flex items-center justify-center shadow-2xs shrink-0">
                                    <Banknote className="w-4 h-4 text-white" />
                                </div>
                            </div>
                            <div className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums pt-1">
                                {formatearSoles(kpiData.amount)}
                            </div>
                        </div>

                        <div className="relative z-10 bg-[#edf5fb] border-t border-[#dce8f2] px-5 py-2.5 flex items-center justify-between text-xs text-slate-600">
                            <span>{kpiData.subtext}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-[#004e82]" />
                        </div>
                    </div>
                    <p className="text-[11px] text-slate-500 px-1">Luz celestial en la esquina superior derecha combinada con micro-matriz de telemetría.</p>
                </div>

                {/* ========================================================
                    OPCIÓN 6: Trama Guilloche de Seguridad (BCRP / Finanzas)
                   ======================================================== */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs px-1">
                        <span className="font-bold text-slate-900">Opción 6: Trama de Seguridad</span>
                        <span className="text-[10px] text-sky-800 bg-sky-100/70 border border-sky-200 px-2 py-0.5 rounded-full font-semibold">Seguridad BCRP</span>
                    </div>
                    <div className="relative rounded-lg border border-[#dce8f2] bg-[#f8fbfe] shadow-2xs overflow-hidden flex flex-col justify-between group hover:border-sky-300 transition-all">
                        {/* Micro-guilloche sinusoidal de seguridad bancaria */}
                        <div className="absolute inset-0 pointer-events-none opacity-20">
                            <svg className="w-full h-full" viewBox="0 0 290 120" preserveAspectRatio="none" fill="none">
                                <path d="M 0,20 Q 70,5 145,25 T 290,15" stroke="#004e82" strokeWidth="0.8" />
                                <path d="M 0,40 Q 75,55 145,35 T 290,45" stroke="#004e82" strokeWidth="0.8" />
                                <path d="M 0,60 Q 70,75 145,55 T 290,65" stroke="#004e82" strokeWidth="0.8" />
                                <path d="M 0,80 Q 75,65 145,85 T 290,75" stroke="#004e82" strokeWidth="0.8" />
                            </svg>
                        </div>

                        <div className="relative z-10 p-5 space-y-1">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{kpiData.label}</span>
                                <div className="w-8 h-8 rounded-lg bg-[#004e82] text-white flex items-center justify-center shadow-2xs shrink-0">
                                    <Banknote className="w-4 h-4 text-white" />
                                </div>
                            </div>
                            <div className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums pt-1">
                                {formatearSoles(kpiData.amount)}
                            </div>
                        </div>

                        <div className="relative z-10 bg-[#edf5fb] border-t border-[#dce8f2] px-5 py-2.5 flex items-center justify-between text-xs text-slate-600">
                            <span>{kpiData.subtext}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-[#004e82]" />
                        </div>
                    </div>
                    <p className="text-[11px] text-slate-500 px-1">Líneas onduladas de seguridad inspiradas en los sellos y billetes oficiales del BCRP.</p>
                </div>

                {/* ========================================================
                    OPCIÓN 7: Blueprint de Planta & Mira Técnica
                   ======================================================== */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs px-1">
                        <span className="font-bold text-slate-900">Opción 7: Blueprint de Planta</span>
                        <span className="text-[10px] text-sky-800 bg-sky-100/70 border border-sky-200 px-2 py-0.5 rounded-full font-semibold">Ingeniería</span>
                    </div>
                    <div className="relative rounded-lg border border-[#dce8f2] bg-[#f8fbfe] shadow-2xs overflow-hidden flex flex-col justify-between group hover:border-sky-300 transition-all">
                        {/* Malla cuadrada con mira técnica + */}
                        <div className="absolute inset-0 pointer-events-none opacity-25">
                            <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                                <defs>
                                    <pattern id="grid-opt7" x="0" y="0" width="22" height="22" patternUnits="userSpaceOnUse">
                                        <path d="M 22 0 L 0 0 0 22" fill="none" stroke="#64748b" strokeWidth="0.6" />
                                    </pattern>
                                </defs>
                                <rect width="100%" height="100%" fill="url(#grid-opt7)" />
                            </svg>
                        </div>
                        <div className="absolute top-2 right-2 text-slate-400/50 pointer-events-none text-[10px] font-bold">
                            +
                        </div>

                        <div className="relative z-10 p-5 space-y-1">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{kpiData.label}</span>
                                <div className="w-8 h-8 rounded-lg bg-[#004e82] text-white flex items-center justify-center shadow-2xs shrink-0">
                                    <Banknote className="w-4 h-4 text-white" />
                                </div>
                            </div>
                            <div className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums pt-1">
                                {formatearSoles(kpiData.amount)}
                            </div>
                        </div>

                        <div className="relative z-10 bg-[#edf5fb] border-t border-[#dce8f2] px-5 py-2.5 flex items-center justify-between text-xs text-slate-600">
                            <span>{kpiData.subtext}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-[#004e82]" />
                        </div>
                    </div>
                    <p className="text-[11px] text-slate-500 px-1">Retícula de plano técnico con coordenadas de precisión que remite a la planta industrial.</p>
                </div>

                {/* ========================================================
                    OPCIÓN 8: Chip de Variación & Relieve (Apple Card)
                   ======================================================== */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs px-1">
                        <span className="font-bold text-slate-900">Opción 8: Métrica con Chip Dinámico</span>
                        <span className="text-[10px] text-sky-800 bg-sky-100/70 border border-sky-200 px-2 py-0.5 rounded-full font-semibold">Apple Dashboard</span>
                    </div>
                    <div className="relative rounded-lg border border-[#dce8f2] bg-[#f8fbfe] shadow-2xs overflow-hidden flex flex-col justify-between group hover:border-sky-300 transition-all">
                        {/* Glow muy sutil y chip comparativo */}
                        <div className="absolute -bottom-6 -right-6 w-24 h-24 rounded-full bg-sky-100/60 blur-xl pointer-events-none" />

                        <div className="relative z-10 p-5 space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{kpiData.label}</span>
                                <div className="w-8 h-8 rounded-lg bg-[#004e82] text-white flex items-center justify-center shadow-2xs shrink-0">
                                    <Banknote className="w-4 h-4 text-white" />
                                </div>
                            </div>
                            <div className="flex items-baseline justify-between">
                                <div className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                                    {formatearSoles(kpiData.amount)}
                                </div>
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200/80 px-2 py-0.5 rounded-full">
                                    <TrendingDown className="w-3 h-3 text-rose-600" />
                                    Déficit
                                </span>
                            </div>
                        </div>

                        <div className="relative z-10 bg-[#edf5fb] border-t border-[#dce8f2] px-5 py-2.5 flex items-center justify-between text-xs text-slate-600">
                            <span>{kpiData.subtext}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-[#004e82]" />
                        </div>
                    </div>
                    <p className="text-[11px] text-slate-500 px-1">Añade un micro-chip comparativo que llena el espacio horizontal y clarifica el estado de caja.</p>
                </div>

                {/* ========================================================
                    OPCIÓN 9: Bicolor Asimétrico con Doble Bisel (Swiss Design)
                   ======================================================== */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs px-1">
                        <span className="font-bold text-slate-900">Opción 9: Bicolor Suizo con Doble Bisel</span>
                        <span className="text-[10px] text-sky-800 bg-sky-100/70 border border-sky-200 px-2 py-0.5 rounded-full font-semibold">Diseño Suizo</span>
                    </div>
                    <div className="relative rounded-lg border border-[#dce8f2] bg-[#f8fbfe] shadow-2xs overflow-hidden flex flex-col justify-between group hover:border-sky-300 transition-all">
                        {/* Columna lateral derecha de acento con textura */}
                        <div className="absolute top-0 right-0 bottom-0 w-16 bg-[#edf5fb] border-l border-[#dce8f2] pointer-events-none" />

                        <div className="relative z-10 p-5 space-y-1">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{kpiData.label}</span>
                                <div className="w-8 h-8 rounded-lg bg-[#004e82] text-white flex items-center justify-center shadow-2xs shrink-0 mr-1">
                                    <Banknote className="w-4 h-4 text-white" />
                                </div>
                            </div>
                            <div className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums pt-1">
                                {formatearSoles(kpiData.amount)}
                            </div>
                        </div>

                        <div className="relative z-10 bg-[#edf5fb] border-t border-[#dce8f2] px-5 py-2.5 flex items-center justify-between text-xs text-slate-600">
                            <span>{kpiData.subtext}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-[#004e82]" />
                        </div>
                    </div>
                    <p className="text-[11px] text-slate-500 px-1">División arquitectónica limpia donde el icono se aloja en un nicho de color propio.</p>
                </div>

            </div>
        </div>
    );
}
