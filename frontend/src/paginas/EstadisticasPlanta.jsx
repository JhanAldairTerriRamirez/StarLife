import React, { useState, useMemo, useEffect } from 'react';
import {
    TrendingUp,
    DollarSign,
    Droplets,
    RefreshCw,
    ArrowUpRight,
    Users,
    AlertTriangle,
    Download,
    CheckCircle2,
    MessageCircle,
    Award,
    ShieldCheck,
    PlusCircle,
    Trash2,
    Wallet,
    Receipt,
    ArrowDownRight,
    Percent,
    Calendar,
    CalendarDays,
    Sparkles,
    Clock,
    Activity,
    Flame,
    Zap
} from 'lucide-react';
import {
    AreaChart,
    Area,
    BarChart,
    Bar,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Legend
} from 'recharts';
import {
    obtenerPedidos,
    esPedidoPagado,
    obtenerGastos,
    guardarGasto,
    eliminarGasto,
    CATEGORIAS_GASTOS
} from '../utilidades/mockPedidos';

// Paleta corporativa de StarLife para gráficos
const COLORES = {
    esmeralda: '#059669',
    celeste: '#0284c7',
    ambar: '#d97706',
    morado: '#7c3aed',
    rojo: '#f43f5e',
    fondoMalla: '#f1f5f9'
};

// Funciones de formateo limpias para los ejes Y de los gráficos (evitan duplicados y desbordes)
const formatearMonedaEje = (val) => {
    if (val === 0) return 'S/ 0';
    if (Math.abs(val) >= 1000) {
        const miles = val / 1000;
        return Number.isInteger(miles) ? `S/ ${miles}k` : `S/ ${miles.toFixed(1)}k`;
    }
    return `S/ ${val}`;
};

const formatearBidonesEje = (val) => {
    if (val === 0) return '0';
    if (val >= 1000) {
        const miles = val / 1000;
        return Number.isInteger(miles) ? `${miles}k` : `${miles.toFixed(1)}k`;
    }
    return `${val}`;
};

// Resumen general por período para las 6 tarjetas principales
const DATOS_RESUMEN = {
    hoy: {
        ingresos: 534.0,
        ingresosPrev: 480.0,
        gastos: 80.0,
        bidones: 66,
        bidonesPrev: 58,
        ticketPromedio: 89.0,
        tasaRetorno: 98.2,
        mermas: 0
    },
    semana: {
        ingresos: 3420.0,
        ingresosPrev: 2980.0,
        gastos: 955.0,
        bidones: 428,
        bidonesPrev: 370,
        ticketPromedio: 85.5,
        tasaRetorno: 97.4,
        mermas: 1
    },
    mes: {
        ingresos: 14860.0,
        ingresosPrev: 12940.0,
        gastos: 4310.0,
        bidones: 1858,
        bidonesPrev: 1618,
        ticketPromedio: 86.4,
        tasaRetorno: 96.8,
        mermas: 2
    },
    ano: {
        ingresos: 80060.0,
        ingresosPrev: 68400.0,
        gastos: 26140.0,
        bidones: 10008,
        bidonesPrev: 8550,
        ticketPromedio: 87.5,
        tasaRetorno: 96.5,
        mermas: 14
    }
};

// ========================================================
// SERIES DE TIEMPO INDEPENDIENTES PARA CADA GRÁFICA
// ========================================================

// 1. Serie: Dinero y Ventas (S/)
const SERIES_DINERO = {
    dia: [
        { etiqueta: '07:00 AM', dinero: 24, bidones: 3 },
        { etiqueta: '08:00 AM', dinero: 40, bidones: 5 },
        { etiqueta: '09:00 AM', dinero: 48, bidones: 6 },
        { etiqueta: '10:00 AM', dinero: 90, bidones: 11 },
        { etiqueta: '11:00 AM', dinero: 40, bidones: 5 },
        { etiqueta: '12:00 PM', dinero: 66, bidones: 8 },
        { etiqueta: '01:00 PM', dinero: 24, bidones: 3 },
        { etiqueta: '02:00 PM', dinero: 32, bidones: 4 },
        { etiqueta: '03:00 PM', dinero: 40, bidones: 5 },
        { etiqueta: '04:00 PM', dinero: 74, bidones: 9 },
        { etiqueta: '05:00 PM', dinero: 32, bidones: 4 },
        { etiqueta: '06:00 PM', dinero: 24, bidones: 3 }
    ],
    semana: [
        { etiqueta: 'Lun 22', dinero: 680, bidones: 85 },
        { etiqueta: 'Mar 23', dinero: 534, bidones: 66 },
        { etiqueta: 'Mié 24', dinero: 720, bidones: 90 },
        { etiqueta: 'Jue 25', dinero: 610, bidones: 76 },
        { etiqueta: 'Vie 26', dinero: 540, bidones: 68 },
        { etiqueta: 'Sáb 27', dinero: 336, bidones: 43 }
    ],
    mes: [
        { etiqueta: 'Sem 1', dinero: 3440, bidones: 430, rangoFecha: '1 al 7 de Set' },
        { etiqueta: 'Sem 2', dinero: 3760, bidones: 470, rangoFecha: '8 al 14 de Set' },
        { etiqueta: 'Sem 3', dinero: 4160, bidones: 520, rangoFecha: '15 al 21 de Set' },
        { etiqueta: 'Sem 4', dinero: 3500, bidones: 438, rangoFecha: '22 al 30 de Set' }
    ],
    ano: [
        { etiqueta: 'Abr 2026', dinero: 11200, bidones: 1400 },
        { etiqueta: 'May 2026', dinero: 12400, bidones: 1550 },
        { etiqueta: 'Jun 2026', dinero: 13100, bidones: 1640 },
        { etiqueta: 'Jul 2026', dinero: 13900, bidones: 1740 },
        { etiqueta: 'Ago 2026', dinero: 14600, bidones: 1820 },
        { etiqueta: 'Set 2026', dinero: 14860, bidones: 1858 }
    ]
};

// 2. Serie: Bidones movidos y despachados
const SERIES_BIDONES = {
    dia: [
        { etiqueta: '07:00 AM', bidones: 3, dinero: 24 },
        { etiqueta: '08:00 AM', bidones: 5, dinero: 40 },
        { etiqueta: '09:00 AM', bidones: 6, dinero: 48 },
        { etiqueta: '10:00 AM', bidones: 11, dinero: 90 },
        { etiqueta: '11:00 AM', bidones: 5, dinero: 40 },
        { etiqueta: '12:00 PM', bidones: 8, dinero: 66 },
        { etiqueta: '01:00 PM', bidones: 3, dinero: 24 },
        { etiqueta: '02:00 PM', bidones: 4, dinero: 32 },
        { etiqueta: '03:00 PM', bidones: 5, dinero: 40 },
        { etiqueta: '04:00 PM', bidones: 9, dinero: 74 },
        { etiqueta: '05:00 PM', bidones: 4, dinero: 32 },
        { etiqueta: '06:00 PM', bidones: 3, dinero: 24 }
    ],
    semana: [
        { etiqueta: 'Lun 22', bidones: 85, dinero: 680 },
        { etiqueta: 'Mar 23', bidones: 66, dinero: 534 },
        { etiqueta: 'Mié 24', bidones: 90, dinero: 720 },
        { etiqueta: 'Jue 25', bidones: 76, dinero: 610 },
        { etiqueta: 'Vie 26', bidones: 68, dinero: 540 },
        { etiqueta: 'Sáb 27', bidones: 43, dinero: 336 }
    ],
    mes: [
        { etiqueta: 'Sem 1', bidones: 430, dinero: 3440, rangoFecha: '1 al 7 de Set' },
        { etiqueta: 'Sem 2', bidones: 470, dinero: 3760, rangoFecha: '8 al 14 de Set' },
        { etiqueta: 'Sem 3', bidones: 520, dinero: 4160, rangoFecha: '15 al 21 de Set' },
        { etiqueta: 'Sem 4', bidones: 438, dinero: 3500, rangoFecha: '22 al 30 de Set' }
    ],
    ano: [
        { etiqueta: 'Abr', bidones: 1400, dinero: 11200 },
        { etiqueta: 'May', bidones: 1550, dinero: 12400 },
        { etiqueta: 'Jun', bidones: 1640, dinero: 13100 },
        { etiqueta: 'Jul', bidones: 1740, dinero: 13900 },
        { etiqueta: 'Ago', bidones: 1820, dinero: 14600 },
        { etiqueta: 'Set', bidones: 1858, dinero: 14860 }
    ]
};

// 3. Serie: Gastos del negocio en el tiempo (Combustible, Luz, Sueldos, Insumos)
const SERIES_GASTOS = {
    dia: [
        { etiqueta: '07:00 AM', gasto: 35, detalle: 'Gasolina inicial de ruta' },
        { etiqueta: '10:00 AM', gasto: 15, detalle: 'Precintos y tapas de repuesto' },
        { etiqueta: '01:00 PM', gasto: 20, detalle: 'Refrigerio de chofer y ayudante' },
        { etiqueta: '04:00 PM', gasto: 10, detalle: 'Artículos de limpieza y desinfección' }
    ],
    semana: [
        { etiqueta: 'Lun 22', gasto: 90, detalle: 'Gasolina y peaje ruta norte' },
        { etiqueta: 'Mar 23', gasto: 25, detalle: 'Gastos operativos menores' },
        { etiqueta: 'Mié 24', gasto: 165, detalle: 'Combustible camioneta ruta central' },
        { etiqueta: 'Jue 25', gasto: 45, detalle: 'Artículos de limpieza y desinfección' },
        { etiqueta: 'Vie 26', gasto: 450, detalle: 'Recibo mensual de luz de planta' },
        { etiqueta: 'Sáb 27', gasto: 180, detalle: 'Gasolina para entregas de fin de semana' }
    ],
    mes: [
        { etiqueta: 'Sem 1', gasto: 980, detalle: 'Combustible e insumos de embotellado', rangoFecha: '1 al 7 de Set' },
        { etiqueta: 'Sem 2', gasto: 1050, detalle: 'Mantenimiento de filtros y membrana', rangoFecha: '8 al 14 de Set' },
        { etiqueta: 'Sem 3', gasto: 1180, detalle: 'Compra de bidones nuevos y combustible', rangoFecha: '15 al 21 de Set' },
        { etiqueta: 'Sem 4', gasto: 1100, detalle: 'Recibo de luz y gasolina de ruta', rangoFecha: '22 al 30 de Set' }
    ],
    ano: [
        { etiqueta: 'Abr 2026', gasto: 4100, detalle: 'Operación, insumos y sueldos' },
        { etiqueta: 'May 2026', gasto: 4350, detalle: 'Operación, insumos y sueldos' },
        { etiqueta: 'Jun 2026', gasto: 4500, detalle: 'Mantenimiento semestral + operación' },
        { etiqueta: 'Jul 2026', gasto: 4200, detalle: 'Operación normal y combustible' },
        { etiqueta: 'Ago 2026', gasto: 4680, detalle: 'Insumos extra por alta demanda' },
        { etiqueta: 'Set 2026', gasto: 4310, detalle: 'Luz, gasolina, sueldos e insumos' }
    ]
};

// 4. Serie: Comparativa de Rentabilidad (Ingresos vs Gastos vs Ganancia limpia)
const SERIES_RENTABILIDAD = {
    dia: [
        { etiqueta: '07:00 AM', ingresos: 40, gastos: 25, ganancia: 15 },
        { etiqueta: '08:00 AM', ingresos: 40, gastos: 10, ganancia: 30 },
        { etiqueta: '09:00 AM', ingresos: 48, gastos: 24, ganancia: 24 },
        { etiqueta: '10:00 AM', ingresos: 90, gastos: 15, ganancia: 75 },
        { etiqueta: '11:00 AM', ingresos: 40, gastos: 20, ganancia: 20 },
        { etiqueta: '12:00 PM', ingresos: 66, gastos: 16, ganancia: 50 },
        { etiqueta: '01:00 PM', ingresos: 34, gastos: 22, ganancia: 12 },
        { etiqueta: '02:00 PM', ingresos: 32, gastos: 16, ganancia: 16 },
        { etiqueta: '03:00 PM', ingresos: 40, gastos: 15, ganancia: 25 },
        { etiqueta: '04:00 PM', ingresos: 74, gastos: 18, ganancia: 56 },
        { etiqueta: '05:00 PM', ingresos: 32, gastos: 20, ganancia: 12 },
        { etiqueta: '06:00 PM', ingresos: 28, gastos: 10, ganancia: 18 }
    ],
    semana: [
        { etiqueta: 'Lun 22', ingresos: 680, gastos: 180, ganancia: 500 },
        { etiqueta: 'Mar 23', ingresos: 534, gastos: 267, ganancia: 267 },
        { etiqueta: 'Mié 24', ingresos: 720, gastos: 220, ganancia: 500 },
        { etiqueta: 'Jue 25', ingresos: 610, gastos: 190, ganancia: 420 },
        { etiqueta: 'Vie 26', ingresos: 540, gastos: 380, ganancia: 160 },
        { etiqueta: 'Sáb 27', ingresos: 480, gastos: 200, ganancia: 280 }
    ],
    mes: [
        { etiqueta: 'Sem 1', ingresos: 3440, gastos: 1340, ganancia: 2100, rangoFecha: '1 al 7 de Set' },
        { etiqueta: 'Sem 2', ingresos: 3760, gastos: 1880, ganancia: 1880, rangoFecha: '8 al 14 de Set' },
        { etiqueta: 'Sem 3', ingresos: 4160, gastos: 2600, ganancia: 1560, rangoFecha: '15 al 21 de Set' },
        { etiqueta: 'Sem 4', ingresos: 3850, gastos: 1250, ganancia: 2600, rangoFecha: '22 al 30 de Set' }
    ],
    ano: [
        { etiqueta: 'Abr 2026', ingresos: 11200, gastos: 5600, ganancia: 5600 },
        { etiqueta: 'May 2026', ingresos: 12400, gastos: 4350, ganancia: 8050 },
        { etiqueta: 'Jun 2026', ingresos: 13100, gastos: 7200, ganancia: 5900 },
        { etiqueta: 'Jul 2026', ingresos: 13900, gastos: 4200, ganancia: 9700 },
        { etiqueta: 'Ago 2026', ingresos: 14600, gastos: 7600, ganancia: 7000 },
        { etiqueta: 'Set 2026', ingresos: 14860, gastos: 4310, ganancia: 10550 }
    ]
};

// 5. Serie: Patrón de Demanda (¿Cuándo se vende más?)
const SERIES_DEMANDA = {
    dia: [
        { etiqueta: '07:00 AM', bidones: 3, dinero: 24, detalle: 'Primer despacho del día' },
        { etiqueta: '08:00 AM', bidones: 5, dinero: 40, detalle: 'Despacho matutino' },
        { etiqueta: '09:00 AM', bidones: 6, dinero: 48, detalle: 'Ruta zona norte' },
        { etiqueta: '10:00 AM', bidones: 11, dinero: 90, detalle: 'Pico de pedidos de bodegas' },
        { etiqueta: '11:00 AM', bidones: 5, dinero: 40, detalle: 'Recojo y cambio de vacíos' },
        { etiqueta: '12:00 PM', bidones: 8, dinero: 66, detalle: 'Restaurantes y cevicherías' },
        { etiqueta: '01:00 PM', bidones: 3, dinero: 24, detalle: 'Turno de envasado en planta' },
        { etiqueta: '02:00 PM', bidones: 4, dinero: 32, detalle: 'Segunda ruta Nuevo Chimbote' },
        { etiqueta: '03:00 PM', bidones: 5, dinero: 40, detalle: 'Talleres y comercios locales' },
        { etiqueta: '04:00 PM', bidones: 9, dinero: 74, detalle: 'Pico de recarga de la tarde' },
        { etiqueta: '05:00 PM', bidones: 4, dinero: 32, detalle: 'Reparto exprés última hora' },
        { etiqueta: '06:00 PM', bidones: 3, dinero: 24, detalle: 'Cierre de ruta y cobros' }
    ],
    semana: [
        { etiqueta: 'Lunes', bidones: 380, dinero: 3040 },
        { etiqueta: 'Martes', bidones: 310, dinero: 2480 },
        { etiqueta: 'Miércoles', bidones: 350, dinero: 2800 },
        { etiqueta: 'Jueves', bidones: 395, dinero: 3160 },
        { etiqueta: 'Viernes', bidones: 290, dinero: 2320 },
        { etiqueta: 'Sábado', bidones: 133, dinero: 1064 }
    ],
    mes: [
        { etiqueta: '01 Set', bidones: 62, dinero: 496, diaSemana: 'Mar 01 Set • 62 bidones' },
        { etiqueta: '02 Set', bidones: 66, dinero: 528, diaSemana: 'Mié 02 Set • 66 bidones' },
        { etiqueta: '03 Set', bidones: 82, dinero: 656, diaSemana: 'Jue 03 Set • 82 bidones' },
        { etiqueta: '04 Set', bidones: 64, dinero: 512, diaSemana: 'Vie 04 Set • 64 bidones' },
        { etiqueta: '05 Set', bidones: 50, dinero: 400, diaSemana: 'Sáb 05 Set • 50 bidones' },
        { etiqueta: '06 Set', bidones: 20, dinero: 160, diaSemana: 'Dom 06 Set • 20 bidones' },
        { etiqueta: '07 Set', bidones: 80, dinero: 640, diaSemana: 'Lun 07 Set • 80 bidones' },
        { etiqueta: '08 Set', bidones: 60, dinero: 480, diaSemana: 'Mar 08 Set • 60 bidones' },
        { etiqueta: '09 Set', bidones: 68, dinero: 544, diaSemana: 'Mié 09 Set • 68 bidones' },
        { etiqueta: '10 Set', bidones: 85, dinero: 680, diaSemana: 'Jue 10 Set • 85 bidones' },
        { etiqueta: '11 Set', bidones: 66, dinero: 528, diaSemana: 'Vie 11 Set • 66 bidones' },
        { etiqueta: '12 Set', bidones: 54, dinero: 432, diaSemana: 'Sáb 12 Set • 54 bidones' },
        { etiqueta: '13 Set', bidones: 22, dinero: 176, diaSemana: 'Dom 13 Set • 22 bidones' },
        { etiqueta: '14 Set', bidones: 84, dinero: 672, diaSemana: 'Lun 14 Set • 84 bidones' },
        { etiqueta: '15 Set', bidones: 72, dinero: 576, diaSemana: 'Mar 15 Set • 72 bidones' },
        { etiqueta: '16 Set', bidones: 78, dinero: 624, diaSemana: 'Mié 16 Set • 78 bidones' },
        { etiqueta: '17 Set', bidones: 95, dinero: 760, diaSemana: 'Jue 17 Set • 95 bidones (Pico Quincena)' },
        { etiqueta: '18 Set', bidones: 88, dinero: 704, diaSemana: 'Vie 18 Set • 88 bidones' },
        { etiqueta: '19 Set', bidones: 64, dinero: 512, diaSemana: 'Sáb 19 Set • 64 bidones' },
        { etiqueta: '20 Set', bidones: 25, dinero: 200, diaSemana: 'Dom 20 Set • 25 bidones' },
        { etiqueta: '21 Set', bidones: 90, dinero: 720, diaSemana: 'Lun 21 Set • 90 bidones' },
        { etiqueta: '22 Set', bidones: 62, dinero: 496, diaSemana: 'Mar 22 Set • 62 bidones' },
        { etiqueta: '23 Set', bidones: 66, dinero: 528, diaSemana: 'Mié 23 Set • 66 bidones' },
        { etiqueta: '24 Set', bidones: 78, dinero: 624, diaSemana: 'Jue 24 Set • 78 bidones' },
        { etiqueta: '25 Set', bidones: 60, dinero: 480, diaSemana: 'Vie 25 Set • 60 bidones' },
        { etiqueta: '26 Set', bidones: 48, dinero: 384, diaSemana: 'Sáb 26 Set • 48 bidones' },
        { etiqueta: '27 Set', bidones: 18, dinero: 144, diaSemana: 'Dom 27 Set • 18 bidones' },
        { etiqueta: '28 Set', bidones: 68, dinero: 544, diaSemana: 'Lun 28 Set • 68 bidones' },
        { etiqueta: '29 Set', bidones: 42, dinero: 336, diaSemana: 'Mar 29 Set • 42 bidones' },
        { etiqueta: '30 Set', bidones: 41, dinero: 328, diaSemana: 'Mié 30 Set • 41 bidones' }
    ],
    ano: [
        { etiqueta: 'Abr', bidones: 1400, dinero: 11200 },
        { etiqueta: 'May', bidones: 1550, dinero: 12400 },
        { etiqueta: 'Jun', bidones: 1640, dinero: 13100 },
        { etiqueta: 'Jul', bidones: 1740, dinero: 13900 },
        { etiqueta: 'Ago', bidones: 1820, dinero: 14600 },
        { etiqueta: 'Set', bidones: 1858, dinero: 14860 }
    ]
};

// Clientes top
const CLIENTES_TOP = [
    { nombre: 'Bodega San Martín', pedidos: 28, bidones: 340, total: 2720.0, frecuencia: 'Cada 2 días', zona: 'Av. Bolognesi' },
    { nombre: 'Restaurante El Puerto Chimbotano', pedidos: 22, bidones: 260, total: 2080.0, frecuencia: 'Semanal', zona: 'Malecón Grau' },
    { nombre: 'Taller Mecánico Chimbote', pedidos: 16, bidones: 180, total: 1440.0, frecuencia: 'Cada 4 días', zona: 'Av. Meiggs' },
    { nombre: 'Minimarket Las Palmeras', pedidos: 14, bidones: 150, total: 1200.0, frecuencia: 'Semanal', zona: 'Nuevo Chimbote' },
    { nombre: 'Hostal Costa Bella', pedidos: 11, bidones: 120, total: 960.0, frecuencia: 'Quincenal', zona: 'Centro Chimbote' }
];

// Clientes inactivos en alerta
const CLIENTES_ALERTA = [
    { nombre: 'Cevichería Don Fernando', diasSinPedir: 11, ultimoPedido: '18 Set 2026', bidonesPromedio: 12, telefono: '943 112 334' },
    { nombre: 'Panadería La Espiga Dorada', diasSinPedir: 9, ultimoPedido: '20 Set 2026', bidonesPromedio: 8, telefono: '943 554 221' }
];

// Componente selector de tiempo reusable e independiente para cada gráfico
function SelectorTiempo({ valor, onChange, opciones = ['dia', 'semana', 'mes', 'ano'], colorActivo = 'sky' }) {
    const etiquetas = {
        dia: 'Día',
        semana: 'Semana',
        mes: 'Mes',
        ano: 'Año'
    };

    const colores = {
        sky: 'bg-sky-600 text-white shadow-2xs font-bold',
        emerald: 'bg-emerald-600 text-white shadow-2xs font-bold',
        rose: 'bg-rose-600 text-white shadow-2xs font-bold',
        purple: 'bg-purple-600 text-white shadow-2xs font-bold'
    };

    return (
        <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80 text-xs font-bold shrink-0">
            {opciones.map((opc) => (
                <button
                    key={opc}
                    type="button"
                    onClick={() => onChange(opc)}
                    className={`px-2.5 sm:px-3 py-1 rounded-lg transition cursor-pointer ${
                        valor === opc
                            ? colores[colorActivo] || colores.sky
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                    }`}
                >
                    {etiquetas[opc] || opc}
                </button>
            ))}
        </div>
    );
}

export default function EstadisticasPlanta() {
    // 1. Selector exclusivo para las 6 tarjetas de resumen general
    const [periodoResumen, setPeriodoResumen] = useState('mes');
    const [descargaNotif, setDescargaNotif] = useState(false);

    // 2. Selector independiente para Gráfica 1: Dinero / Ventas
    const [filtroDinero, setFiltroDinero] = useState('mes');

    // 3. Selector independiente para Gráfica 2: Bidones vendidos
    const [filtroBidones, setFiltroBidones] = useState('mes');

    // 4. Selector independiente para Gráfica 3: Gastos en el tiempo
    const [filtroGastos, setFiltroGastos] = useState('mes');

    // 5. Selector independiente para Gráfica 4: Rentabilidad (Entró vs Gastó vs Quedó)
    const [filtroRentabilidad, setFiltroRentabilidad] = useState('mes');
    const [lineasVisibles, setLineasVisibles] = useState({
        ingresos: true,
        gastos: true,
        ganancia: true
    });

    const toggleLinea = (clave) => {
        setLineasVisibles(prev => {
            const activas = Object.values(prev).filter(Boolean).length;
            if (activas === 1 && prev[clave]) return prev;
            return { ...prev, [clave]: !prev[clave] };
        });
    };

    // 6. Selector independiente para Gráfica 5: Patrón de Demanda
    const [filtroDemanda, setFiltroDemanda] = useState('semana');
    const [metricaDemanda, setMetricaDemanda] = useState('bidones'); // 'bidones' | 'dinero'

    // Estado para gastos registrados por el usuario
    const [gastos, setGastos] = useState([]);
    const [mostrarFormGasto, setMostrarFormGasto] = useState(false);
    const [nuevoGasto, setNuevoGasto] = useState({
        categoriaId: 'gasolina',
        descripcion: '',
        monto: '',
        fecha: new Date().toISOString().split('T')[0]
    });

    useEffect(() => {
        setGastos(obtenerGastos());
        const handleGastosUpdate = () => setGastos(obtenerGastos());
        window.addEventListener('starlife_gastos_updated', handleGastosUpdate);
        return () => window.removeEventListener('starlife_gastos_updated', handleGastosUpdate);
    }, []);

    // Resumen actual según filtro de tarjetas
    const resumen = useMemo(() => {
        return DATOS_RESUMEN[periodoResumen] || DATOS_RESUMEN.mes;
    }, [periodoResumen]);

    // Gastos totales cargados en sistema
    const totalGastosMes = useMemo(() => {
        return gastos.reduce((sum, g) => sum + g.monto, 0);
    }, [gastos]);

    const gananciaNeta = resumen.ingresos - totalGastosMes;
    const margenGanancia = resumen.ingresos > 0 ? ((gananciaNeta / resumen.ingresos) * 100).toFixed(1) : '0.0';
    const variacionIngresos = ((resumen.ingresos - resumen.ingresosPrev) / resumen.ingresosPrev * 100).toFixed(1);
    const variacionBidones = ((resumen.bidones - resumen.bidonesPrev) / resumen.bidonesPrev * 100).toFixed(1);

    // Gastos agrupados por categoría para el desglose visual
    const gastosPorCategoria = useMemo(() => {
        const agrupados = {};
        gastos.forEach(g => {
            if (!agrupados[g.categoriaId]) agrupados[g.categoriaId] = 0;
            agrupados[g.categoriaId] += g.monto;
        });
        return CATEGORIAS_GASTOS.map(cat => ({
            ...cat,
            total: agrupados[cat.id] || 0
        })).filter(cat => cat.total > 0);
    }, [gastos]);

    // Series activas para cada gráfica
    const datosDinero = useMemo(() => SERIES_DINERO[filtroDinero] || SERIES_DINERO.mes, [filtroDinero]);
    const datosBidones = useMemo(() => SERIES_BIDONES[filtroBidones] || SERIES_BIDONES.mes, [filtroBidones]);
    const datosGastos = useMemo(() => SERIES_GASTOS[filtroGastos] || SERIES_GASTOS.mes, [filtroGastos]);
    const datosRentabilidad = useMemo(() => SERIES_RENTABILIDAD[filtroRentabilidad] || SERIES_RENTABILIDAD.mes, [filtroRentabilidad]);
    const datosDemanda = useMemo(() => SERIES_DEMANDA[filtroDemanda] || SERIES_DEMANDA.semana, [filtroDemanda]);

    // Totales calculados por gráfico para mostrar estadísticas al pie
    const totalDineroPeriodo = useMemo(() => datosDinero.reduce((sum, d) => sum + d.dinero, 0), [datosDinero]);
    const totalBidonesPeriodo = useMemo(() => datosBidones.reduce((sum, d) => sum + d.bidones, 0), [datosBidones]);
    const totalGastosPeriodo = useMemo(() => datosGastos.reduce((sum, d) => sum + d.gasto, 0), [datosGastos]);
    const totalIngresosRentPeriodo = useMemo(() => datosRentabilidad.reduce((sum, d) => sum + d.ingresos, 0), [datosRentabilidad]);
    const totalGastosRentPeriodo = useMemo(() => datosRentabilidad.reduce((sum, d) => sum + d.gastos, 0), [datosRentabilidad]);
    const totalGananciaRentPeriodo = useMemo(() => datosRentabilidad.reduce((sum, d) => sum + d.ganancia, 0), [datosRentabilidad]);

    // Tooltips
    const TooltipDinero = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            const data = payload[0]?.payload;
            const titulo = data?.rangoFecha ? `${label} (${data.rangoFecha})` : label;
            return (
                <div className="bg-white/95 backdrop-blur-md p-3.5 rounded-2xl border border-slate-200/90 shadow-lg text-xs space-y-1.5 min-w-[170px]">
                    <p className="font-bold text-slate-800 pb-1 border-b border-slate-100">{titulo}</p>
                    <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-1.5 text-slate-500 font-medium">
                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            Dinero cobrado:
                        </span>
                        <span className="font-black text-emerald-600">S/ {data?.dinero?.toLocaleString('es-PE', { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-1.5 text-slate-500 font-medium">
                            <span className="w-2 h-2 rounded-full bg-sky-500"></span>
                            Bidones entregados:
                        </span>
                        <span className="font-bold text-sky-700">{data?.bidones} unid.</span>
                    </div>
                </div>
            );
        }
        return null;
    };

    const TooltipBidones = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            const data = payload[0]?.payload;
            const titulo = data?.rangoFecha ? `${label} (${data.rangoFecha})` : label;
            return (
                <div className="bg-white/95 backdrop-blur-md p-3.5 rounded-2xl border border-slate-200/90 shadow-lg text-xs space-y-1.5 min-w-[170px]">
                    <p className="font-bold text-slate-800 pb-1 border-b border-slate-100">{titulo}</p>
                    <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-1.5 text-slate-500 font-medium">
                            <span className="w-2 h-2 rounded-full bg-sky-500"></span>
                            Bidones movidos:
                        </span>
                        <span className="font-black text-sky-700">{data?.bidones} unid.</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-1.5 text-slate-500 font-medium">
                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            Equivalente en dinero:
                        </span>
                        <span className="font-bold text-emerald-600">S/ {data?.dinero?.toLocaleString('es-PE')}</span>
                    </div>
                </div>
            );
        }
        return null;
    };

    const TooltipGastos = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            const data = payload[0]?.payload;
            const titulo = data?.rangoFecha ? `${label} (${data.rangoFecha})` : label;
            return (
                <div className="bg-white/95 backdrop-blur-md p-3.5 rounded-2xl border border-slate-200/90 shadow-lg text-xs space-y-1.5 min-w-[190px]">
                    <p className="font-bold text-slate-800 pb-1 border-b border-slate-100">{titulo}</p>
                    <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-1.5 text-slate-500 font-medium">
                            <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                            Lo que se gastó:
                        </span>
                        <span className="font-black text-rose-600">- S/ {data?.gasto?.toLocaleString('es-PE', { minimumFractionDigits: 2 })}</span>
                    </div>
                    {data?.detalle && (
                        <p className="text-[11px] text-slate-600 font-medium pt-1 border-t border-slate-100">
                            🏷️ {data.detalle}
                        </p>
                    )}
                </div>
            );
        }
        return null;
    };

    const TooltipRentabilidad = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            const datos = payload[0]?.payload;
            const titulo = datos?.rangoFecha ? `${label} (${datos.rangoFecha})` : label;
            const margen = datos?.ingresos > 0 ? ((datos.ganancia / datos.ingresos) * 100).toFixed(1) : '0';
            return (
                <div className="bg-white/95 backdrop-blur-md p-3.5 rounded-2xl border border-slate-200/90 shadow-lg text-xs space-y-2 min-w-[200px]">
                    <p className="font-bold text-slate-800 pb-1 border-b border-slate-100 flex items-center justify-between">
                        <span>{titulo}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {margen}% ganancia
                        </span>
                    </p>
                    <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-1.5 text-slate-600 font-medium">
                            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500"></span>
                            Entró:
                        </span>
                        <span className="font-black text-emerald-600">S/ {datos?.ingresos?.toLocaleString('es-PE')}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-1.5 text-slate-600 font-medium">
                            <span className="w-2.5 h-2.5 rounded-sm bg-rose-500"></span>
                            Se gastó:
                        </span>
                        <span className="font-black text-rose-500">- S/ {datos?.gastos?.toLocaleString('es-PE')}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-100">
                        <span className="flex items-center gap-1.5 font-bold text-slate-800">
                            <span className="w-2.5 h-2.5 rounded-sm bg-sky-600"></span>
                            Quedó libre:
                        </span>
                        <span className="font-black text-sky-700">S/ {datos?.ganancia?.toLocaleString('es-PE')}</span>
                    </div>
                </div>
            );
        }
        return null;
    };

    const TooltipDemanda = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            const data = payload[0]?.payload;
            const titulo = data?.diaSemana || (data?.rangoFecha ? `${label} (${data.rangoFecha})` : label);
            return (
                <div className="bg-white/95 backdrop-blur-md p-3.5 rounded-2xl border border-slate-200/90 shadow-lg text-xs space-y-1.5 min-w-[185px]">
                    <p className="font-bold text-slate-800 pb-1 border-b border-slate-100">{titulo}</p>
                    <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-1.5 text-slate-500 font-medium">
                            <span className="w-2 h-2 rounded-full bg-sky-500"></span>
                            Bidones pedidos:
                        </span>
                        <span className="font-black text-sky-700">{data?.bidones} unid.</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-1.5 text-slate-500 font-medium">
                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            Dinero generado:
                        </span>
                        <span className="font-black text-emerald-600">S/ {data?.dinero?.toLocaleString('es-PE')}</span>
                    </div>
                    {data?.detalle && (
                        <p className="text-[11px] text-slate-500 font-medium pt-1 border-t border-slate-100">
                            🚚 {data.detalle}
                        </p>
                    )}
                </div>
            );
        }
        return null;
    };

    const handleDescargarReporte = () => {
        setDescargaNotif(true);
        setTimeout(() => setDescargaNotif(false), 4000);
        window.print();
    };

    const handleAgregarGasto = () => {
        if (!nuevoGasto.descripcion.trim() || !nuevoGasto.monto || Number(nuevoGasto.monto) <= 0) return;

        guardarGasto({
            categoriaId: nuevoGasto.categoriaId,
            descripcion: nuevoGasto.descripcion.trim(),
            monto: Number(nuevoGasto.monto),
            fecha: nuevoGasto.fecha
        });
        setGastos(obtenerGastos());
        setNuevoGasto({
            categoriaId: 'gasolina',
            descripcion: '',
            monto: '',
            fecha: new Date().toISOString().split('T')[0]
        });
        setMostrarFormGasto(false);
    };

    const handleEliminarGasto = (id) => {
        eliminarGasto(id);
        setGastos(obtenerGastos());
    };

    const obtenerCategoriaInfo = (categoriaId) => {
        return CATEGORIAS_GASTOS.find(c => c.id === categoriaId) || { nombre: 'Otro', icono: '📋' };
    };

    return (
        <div className="max-w-7xl mx-auto space-y-8 pb-10">
            {/* Cabecera Principal y Filtro del Resumen */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                        Estadísticas y Reportes de Planta
                    </h1>
                    <p className="text-sm text-slate-500 font-medium mt-1">
                        Control de ingresos, flujo de gastos, movimiento de bidones y rentabilidad neta con filtros independientes por gráfico.
                    </p>
                </div>

                <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
                    {/* Selector de Período para las Tarjetas de Resumen */}
                    <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-2xl border border-slate-200/90 shadow-2xs">
                        <span className="text-xs font-bold text-slate-400">Resumen:</span>
                        <SelectorTiempo
                            valor={periodoResumen}
                            onChange={setPeriodoResumen}
                            opciones={['hoy', 'semana', 'mes', 'ano']}
                            colorActivo="sky"
                        />
                    </div>

                    {/* Botón Imprimir */}
                    <button
                        onClick={handleDescargarReporte}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl font-bold text-xs sm:text-sm text-slate-700 bg-white hover:bg-slate-50 border border-slate-200/90 shadow-2xs transition cursor-pointer"
                        title="Imprimir o guardar como PDF"
                    >
                        <Download className="w-4 h-4 text-sky-600" />
                        <span>Imprimir</span>
                    </button>
                </div>
            </div>

            {/* Notificación de Impresión */}
            {descargaNotif && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-950 rounded-2xl flex items-center justify-between text-xs font-semibold shadow-xs animate-in fade-in">
                    <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Generando vista para imprimir reporte...</span>
                    </div>
                </div>
            )}

            {/* 6 Tarjetas Principales: Finanzas y Rentabilidad + Ventas y Comercial */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {/* 1. Dinero que ha entrado */}
                <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Dinero que ha entrado
                            </span>
                            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                                <DollarSign className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3">
                            <div className="text-3xl font-black text-emerald-600 tracking-tight flex items-baseline gap-1">
                                S/ {resumen.ingresos.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                            </div>
                        </div>
                    </div>
                    <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/70">
                            <ArrowUpRight className="w-3.5 h-3.5" />
                            +{variacionIngresos}%
                        </span>
                        <span className="text-slate-400 font-medium">vs período anterior</span>
                    </div>
                </div>

                {/* 2. Gastos del negocio */}
                <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Gastos del negocio
                            </span>
                            <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200 text-rose-500 flex items-center justify-center shrink-0">
                                <Wallet className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3">
                            <div className="text-3xl font-black text-rose-600 tracking-tight flex items-baseline gap-1">
                                S/ {totalGastosMes.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                            </div>
                        </div>
                    </div>
                    <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1 font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200/70">
                            <ArrowDownRight className="w-3.5 h-3.5" />
                            {gastos.length} gastos
                        </span>
                        <span className="text-slate-400 font-medium">luz, gasolina, sueldos, insumos</span>
                    </div>
                </div>

                {/* 3. Ganancia limpia (neta) */}
                <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Ganancia limpia (neta)
                            </span>
                            <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
                                <Receipt className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3">
                            <div className="text-3xl font-black text-sky-700 tracking-tight flex items-baseline gap-1">
                                S/ {gananciaNeta.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                            </div>
                        </div>
                    </div>
                    <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1 font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200/70">
                            <Percent className="w-3.5 h-3.5" />
                            {margenGanancia}% margen
                        </span>
                        <span className="text-slate-400 font-medium">dinero libre para la empresa</span>
                    </div>
                </div>

                {/* 4. Bidones vendidos */}
                <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Bidones vendidos
                            </span>
                            <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
                                <Droplets className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3">
                            <div className="text-3xl font-black text-slate-900 tracking-tight flex items-baseline gap-1.5">
                                {resumen.bidones.toLocaleString('es-PE')}
                                <span className="text-xs font-bold text-slate-400">bidones</span>
                            </div>
                        </div>
                    </div>
                    <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1 font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200/70">
                            <ArrowUpRight className="w-3.5 h-3.5" />
                            +{variacionBidones}%
                        </span>
                        <span className="text-slate-400 font-medium">más que antes</span>
                    </div>
                </div>

                {/* 5. Cobro promedio por pedido */}
                <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Cobro promedio por pedido
                            </span>
                            <div className="w-9 h-9 rounded-xl bg-purple-50 border border-purple-200 text-purple-600 flex items-center justify-center shrink-0">
                                <Users className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3">
                            <div className="text-3xl font-black text-purple-700 tracking-tight flex items-baseline gap-1">
                                S/ {resumen.ticketPromedio.toFixed(2)}
                            </div>
                        </div>
                    </div>
                    <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-purple-500 shrink-0"></span>
                        <span className="text-xs font-medium text-purple-700">Lo que paga cada cliente en promedio</span>
                    </div>
                </div>

                {/* 6. Bidones que regresaron */}
                <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Bidones que regresaron
                            </span>
                            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                                <RefreshCw className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3">
                            <div className="text-3xl font-black text-slate-900 tracking-tight flex items-baseline gap-1.5">
                                {resumen.tasaRetorno}%
                                <span className="text-xs font-bold text-slate-400">devueltos</span>
                            </div>
                        </div>
                    </div>
                    <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                        <span className="text-xs font-medium text-emerald-700">Bidones dados de baja o rotos: {resumen.mermas}</span>
                    </div>
                </div>
            </div>

            {/* ========================================================
                BLOQUE 1: VENTAS Y MOVIMIENTO DE BIDONES EN EL TIEMPO
                (Dos gráficas con sus propios selectores: Día, Semana, Mes, Año)
            ======================================================== */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* GRÁFICA A: Dinero que ha entrado (Ventas en Soles) */}
                <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-xs flex flex-col justify-between space-y-4">
                    <div>
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                            <div>
                                <div className="flex items-center gap-2">
                                    <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                                        <DollarSign className="w-4 h-4" />
                                    </div>
                                    <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                                        Dinero que ha entrado (S/)
                                    </h2>
                                </div>
                                <p className="text-xs text-slate-500 font-medium mt-1">
                                    Total cobrado por ventas en el tiempo.
                                </p>
                            </div>

                            {/* Selector individual de Día, Semana, Mes, Año */}
                            <SelectorTiempo
                                valor={filtroDinero}
                                onChange={setFiltroDinero}
                                opciones={['dia', 'semana', 'mes', 'ano']}
                                colorActivo="emerald"
                            />
                        </div>

                        <div className="w-full h-64 mt-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={datosDinero} margin={{ top: 12, right: 16, left: 10, bottom: 5 }}>
                                    <defs>
                                        <linearGradient id="gradienteDinero" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor={COLORES.esmeralda} stopOpacity={0.28} />
                                            <stop offset="95%" stopColor={COLORES.esmeralda} stopOpacity={0.0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                                    <XAxis dataKey="etiqueta" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={{ stroke: '#e2e8f0' }} />
                                    <YAxis
                                        stroke="#94a3b8"
                                        fontSize={11}
                                        tickLine={false}
                                        axisLine={false}
                                        width={56}
                                        domain={[0, 'auto']}
                                        tickFormatter={formatearMonedaEje}
                                    />
                                    <Tooltip content={<TooltipDinero />} />
                                    <Area
                                        type="monotone"
                                        dataKey="dinero"
                                        stroke={COLORES.esmeralda}
                                        strokeWidth={3}
                                        fillOpacity={1}
                                        fill="url(#gradienteDinero)"
                                        activeDot={{ r: 6, fill: COLORES.esmeralda, stroke: '#fff', strokeWidth: 2 }}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 bg-emerald-50/50 p-3 rounded-2xl border border-emerald-100/60">
                        <span className="flex items-center gap-1.5 font-bold text-emerald-800">
                            <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                            Total en {filtroDinero}: S/ {totalDineroPeriodo.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                        </span>
                        <span className="text-slate-500 font-medium">
                            Promedio: S/ {(totalDineroPeriodo / (datosDinero.length || 1)).toFixed(2)}
                        </span>
                    </div>
                </div>

                {/* GRÁFICA B: Bidones vendidos y movidos */}
                <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-xs flex flex-col justify-between space-y-4">
                    <div>
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                            <div>
                                <div className="flex items-center gap-2">
                                    <div className="w-7 h-7 rounded-lg bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
                                        <Droplets className="w-4 h-4" />
                                    </div>
                                    <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                                        Bidones vendidos y movidos
                                    </h2>
                                </div>
                                <p className="text-xs text-slate-500 font-medium mt-1">
                                    Cantidad física de bidones de 20L despachados.
                                </p>
                            </div>

                            {/* Selector individual de Día, Semana, Mes, Año */}
                            <SelectorTiempo
                                valor={filtroBidones}
                                onChange={setFiltroBidones}
                                opciones={['dia', 'semana', 'mes', 'ano']}
                                colorActivo="sky"
                            />
                        </div>

                        <div className="w-full h-64 mt-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={datosBidones} margin={{ top: 12, right: 16, left: 10, bottom: 5 }}>
                                    <defs>
                                        <linearGradient id="gradienteBidonesInd" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor={COLORES.celeste} stopOpacity={0.3} />
                                            <stop offset="95%" stopColor={COLORES.celeste} stopOpacity={0.0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                                    <XAxis dataKey="etiqueta" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={{ stroke: '#e2e8f0' }} />
                                    <YAxis
                                        stroke="#94a3b8"
                                        fontSize={11}
                                        tickLine={false}
                                        axisLine={false}
                                        width={48}
                                        domain={[0, 'auto']}
                                        tickFormatter={formatearBidonesEje}
                                    />
                                    <Tooltip content={<TooltipBidones />} />
                                    <Area
                                        type="monotone"
                                        dataKey="bidones"
                                        stroke={COLORES.celeste}
                                        strokeWidth={3}
                                        fillOpacity={1}
                                        fill="url(#gradienteBidonesInd)"
                                        activeDot={{ r: 6, fill: COLORES.celeste, stroke: '#fff', strokeWidth: 2 }}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 bg-sky-50/50 p-3 rounded-2xl border border-sky-100/60">
                        <span className="flex items-center gap-1.5 font-bold text-sky-800">
                            <Droplets className="w-3.5 h-3.5 text-sky-600" />
                            Total en {filtroBidones}: {totalBidonesPeriodo.toLocaleString('es-PE')} bidones
                        </span>
                        <span className="text-slate-500 font-medium">
                            Promedio: {Math.round(totalBidonesPeriodo / (datosBidones.length || 1))} bidones
                        </span>
                    </div>
                </div>
            </div>

            {/* ========================================================
                BLOQUE 2: FINANZAS, GASTOS EN EL TIEMPO Y RENTABILIDAD
                (Gastos en el tiempo + Comparativa Entró vs Gastó vs Quedó)
            ======================================================== */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* GRÁFICA C: Gastos del negocio en el tiempo (NUEVA) */}
                <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-xs flex flex-col justify-between space-y-4">
                    <div>
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                            <div>
                                <div className="flex items-center gap-2">
                                    <div className="w-7 h-7 rounded-lg bg-rose-50 border border-rose-200 text-rose-500 flex items-center justify-center shrink-0">
                                        <Wallet className="w-4 h-4" />
                                    </div>
                                    <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                                        Gastos del negocio en el tiempo
                                    </h2>
                                </div>
                                <p className="text-xs text-slate-500 font-medium mt-1">
                                    Dinero que sale para gasolina, luz, sueldos e insumos.
                                </p>
                            </div>

                            {/* Selector individual de Día, Semana, Mes, Año */}
                            <SelectorTiempo
                                valor={filtroGastos}
                                onChange={setFiltroGastos}
                                opciones={['dia', 'semana', 'mes', 'ano']}
                                colorActivo="rose"
                            />
                        </div>

                        <div className="w-full h-64 mt-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={datosGastos} margin={{ top: 12, right: 16, left: 10, bottom: 5 }}>
                                    <defs>
                                        <linearGradient id="gradienteGastos" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor={COLORES.rojo} stopOpacity={0.25} />
                                            <stop offset="95%" stopColor={COLORES.rojo} stopOpacity={0.0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                                    <XAxis dataKey="etiqueta" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={{ stroke: '#e2e8f0' }} />
                                    <YAxis
                                        stroke="#94a3b8"
                                        fontSize={11}
                                        tickLine={false}
                                        axisLine={false}
                                        width={56}
                                        domain={[0, 'auto']}
                                        tickFormatter={formatearMonedaEje}
                                    />
                                    <Tooltip content={<TooltipGastos />} />
                                    <Area
                                        type="monotone"
                                        dataKey="gasto"
                                        stroke={COLORES.rojo}
                                        strokeWidth={3}
                                        fillOpacity={1}
                                        fill="url(#gradienteGastos)"
                                        activeDot={{ r: 6, fill: COLORES.rojo, stroke: '#fff', strokeWidth: 2 }}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 bg-rose-50/50 p-3 rounded-2xl border border-rose-100/60">
                        <span className="flex items-center gap-1.5 font-bold text-rose-800">
                            <ArrowDownRight className="w-3.5 h-3.5 text-rose-600" />
                            Total gastado en {filtroGastos}: S/ {totalGastosPeriodo.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                        </span>
                        <span className="text-slate-500 font-medium">
                            {filtroGastos === 'dia' && 'Compras y gasolina del día'}
                            {filtroGastos === 'semana' && 'Mayor gasto: Luz el Viernes (S/ 450)'}
                            {filtroGastos === 'mes' && 'Semana pico: Sem 3 (S/ 1,180 en compra de bidones)'}
                            {filtroGastos === 'ano' && 'Promedio mensual: S/ 4,356'}
                        </span>
                    </div>
                </div>

                {/* GRÁFICA D: Comparativa de Rentabilidad (Entró vs Gastó vs Quedó) */}
                <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-xs flex flex-col justify-between space-y-4">
                    <div>
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                            <div>
                                <div className="flex items-center gap-2">
                                    <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                                        <Receipt className="w-4 h-4" />
                                    </div>
                                    <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                                        ¿Cuánto dinero le queda al negocio?
                                    </h2>
                                </div>
                                <p className="text-xs text-slate-500 font-medium mt-1">
                                    Compara lo que entra, lo que se gasta y la ganancia limpia.
                                </p>
                            </div>

                            {/* Selector individual de Día, Semana, Mes, Año */}
                            <SelectorTiempo
                                valor={filtroRentabilidad}
                                onChange={setFiltroRentabilidad}
                                opciones={['dia', 'semana', 'mes', 'ano']}
                                colorActivo="sky"
                            />
                        </div>

                        {/* Historial interactivo para diferenciar las 3 líneas que se intersectan */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-4">
                            {/* Línea 1: Ingresos */}
                            <button
                                type="button"
                                onClick={() => toggleLinea('ingresos')}
                                className={`p-3 rounded-2xl border text-left transition-all flex items-center justify-between group cursor-pointer ${
                                    lineasVisibles.ingresos
                                        ? 'bg-emerald-50/70 border-emerald-200/90 shadow-xs ring-1 ring-emerald-300/40'
                                        : 'bg-slate-50 border-slate-200/70 opacity-45'
                                }`}
                                title="Clic para mostrar u ocultar la línea de ingresos"
                            >
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="w-5 h-1 rounded-full bg-emerald-500 shrink-0"></div>
                                    <div className="min-w-0">
                                        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider truncate">
                                            Línea 1 · Entró
                                        </p>
                                        <p className="text-sm font-black text-emerald-700 truncate">
                                            S/ {totalIngresosRentPeriodo.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                                        </p>
                                    </div>
                                </div>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                    lineasVisibles.ingresos ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                                }`}>
                                    {lineasVisibles.ingresos ? 'Visible' : 'Oculta'}
                                </span>
                            </button>

                            {/* Línea 2: Gastos */}
                            <button
                                type="button"
                                onClick={() => toggleLinea('gastos')}
                                className={`p-3 rounded-2xl border text-left transition-all flex items-center justify-between group cursor-pointer ${
                                    lineasVisibles.gastos
                                        ? 'bg-rose-50/70 border-rose-200/90 shadow-xs ring-1 ring-rose-300/40'
                                        : 'bg-slate-50 border-slate-200/70 opacity-45'
                                }`}
                                title="Clic para mostrar u ocultar la línea de gastos"
                            >
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="w-5 border-b-2 border-dashed border-rose-500 shrink-0"></div>
                                    <div className="min-w-0">
                                        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider truncate">
                                            Línea 2 · Se gastó
                                        </p>
                                        <p className="text-sm font-black text-rose-600 truncate">
                                            - S/ {totalGastosRentPeriodo.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                                        </p>
                                    </div>
                                </div>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                    lineasVisibles.gastos ? 'bg-rose-100 text-rose-800' : 'bg-slate-200 text-slate-600'
                                }`}>
                                    {lineasVisibles.gastos ? 'Visible' : 'Oculta'}
                                </span>
                            </button>

                            {/* Línea 3: Ganancia limpia */}
                            <button
                                type="button"
                                onClick={() => toggleLinea('ganancia')}
                                className={`p-3 rounded-2xl border text-left transition-all flex items-center justify-between group cursor-pointer ${
                                    lineasVisibles.ganancia
                                        ? 'bg-sky-50/70 border-sky-200/90 shadow-xs ring-1 ring-sky-300/40'
                                        : 'bg-slate-50 border-slate-200/70 opacity-45'
                                }`}
                                title="Clic para mostrar u ocultar la línea de ganancia"
                            >
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="w-5 h-1.5 rounded-full bg-sky-600 shrink-0"></div>
                                    <div className="min-w-0">
                                        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider truncate">
                                            Línea 3 · Quedó libre
                                        </p>
                                        <p className="text-sm font-black text-sky-700 truncate">
                                            S/ {totalGananciaRentPeriodo.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                                        </p>
                                    </div>
                                </div>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                    lineasVisibles.ganancia ? 'bg-sky-100 text-sky-800' : 'bg-slate-200 text-slate-600'
                                }`}>
                                    {lineasVisibles.ganancia ? 'Visible' : 'Oculta'}
                                </span>
                            </button>
                        </div>

                        {/* Gráfico de 3 líneas que se intersectan */}
                        <div className="w-full h-72 mt-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={datosRentabilidad} margin={{ top: 14, right: 16, left: 10, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                                    <XAxis
                                        dataKey="etiqueta"
                                        stroke="#94a3b8"
                                        fontSize={11}
                                        tickLine={false}
                                        axisLine={{ stroke: '#e2e8f0' }}
                                    />
                                    <YAxis
                                        stroke="#94a3b8"
                                        fontSize={11}
                                        tickLine={false}
                                        axisLine={false}
                                        width={56}
                                        domain={[0, 'auto']}
                                        tickFormatter={formatearMonedaEje}
                                    />
                                    <Tooltip content={<TooltipRentabilidad />} />

                                    {/* 1. Línea Entró (Ingresos) - Verde esmeralda sólido con nodos circulares */}
                                    {lineasVisibles.ingresos && (
                                        <Line
                                            type="monotone"
                                            dataKey="ingresos"
                                            name="Entró (Ventas)"
                                            stroke={COLORES.esmeralda}
                                            strokeWidth={2.5}
                                            dot={{ r: 4, fill: '#ffffff', stroke: COLORES.esmeralda, strokeWidth: 2 }}
                                            activeDot={{ r: 6, fill: COLORES.esmeralda, stroke: '#ffffff', strokeWidth: 2 }}
                                        />
                                    )}

                                    {/* 2. Línea Se gastó (Gastos) - Rojo punteado para distinguirse con facilidad en los cruces */}
                                    {lineasVisibles.gastos && (
                                        <Line
                                            type="monotone"
                                            dataKey="gastos"
                                            name="Se gastó (Costos)"
                                            stroke={COLORES.rojo}
                                            strokeWidth={2.5}
                                            strokeDasharray="6 4"
                                            dot={{ r: 4, fill: '#ffffff', stroke: COLORES.rojo, strokeWidth: 2 }}
                                            activeDot={{ r: 6, fill: COLORES.rojo, stroke: '#ffffff', strokeWidth: 2 }}
                                        />
                                    )}

                                    {/* 3. Línea Quedó libre (Ganancia neta) - Celeste cristalino destacado */}
                                    {lineasVisibles.ganancia && (
                                        <Line
                                            type="monotone"
                                            dataKey="ganancia"
                                            name="Quedó libre (Ganancia)"
                                            stroke={COLORES.celeste}
                                            strokeWidth={3.5}
                                            dot={{ r: 4.5, fill: '#ffffff', stroke: COLORES.celeste, strokeWidth: 2.5 }}
                                            activeDot={{ r: 7, fill: COLORES.celeste, stroke: '#ffffff', strokeWidth: 2 }}
                                        />
                                    )}
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-2.5">
                        <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                            <div className="flex items-center gap-4 flex-wrap text-slate-600">
                                <span className="flex items-center gap-1.5 font-medium">
                                    <span className="w-4 h-1 rounded-full" style={{ backgroundColor: COLORES.esmeralda }}></span>
                                    <strong>Línea verde:</strong> Entró (Total facturado)
                                </span>
                                <span className="flex items-center gap-1.5 font-medium">
                                    <span className="w-4 border-b-2 border-dashed border-rose-500"></span>
                                    <strong>Línea roja punteada:</strong> Se gastó (Costos)
                                </span>
                                <span className="flex items-center gap-1.5 font-medium">
                                    <span className="w-4 h-1.5 rounded-full" style={{ backgroundColor: COLORES.celeste }}></span>
                                    <strong>Línea celeste sólida:</strong> Quedó libre (Ganancia)
                                </span>
                            </div>
                            <span className="text-[11px] text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-md font-medium">
                                💡 Haz clic en los botones de arriba para aislar cualquier línea
                            </span>
                        </div>

                        <div className="p-3 rounded-2xl bg-gradient-to-r from-sky-50/70 via-slate-50 to-emerald-50/60 border border-slate-200/80 text-xs text-slate-600 flex items-start gap-2.5">
                            <span className="text-base shrink-0">🔀</span>
                            <div className="space-y-0.5">
                                <p className="font-bold text-slate-800">
                                    Cómo interpretar las intersecciones de las 3 líneas:
                                </p>
                                <p className="text-[11px] text-slate-500 leading-relaxed">
                                    • <strong>Cruce Ganador:</strong> Cuando la <strong>línea celeste</strong> (Ganancia) cruza hacia arriba y se despega de la <strong>línea roja</strong> (Gastos), el negocio genera excelente utilidad limpia.
                                    <br />
                                    • <strong>Punto de Cruce de Costos:</strong> Si en algún día o semana la <strong>línea roja punteada</strong> se cruza por encima o iguala a la celeste, refleja pagos de luz, sueldos o insumos que absorbieron momentáneamente la liquidez disponible.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ========================================================
                BLOQUE 3: ¿CUÁNDO SE VENDE MÁS? (DEMANDA Y REPARTOS)
                (Con su propio selector: Día, Semana, Mes, Año y switch Bidones/Dinero)
            ======================================================== */}
            <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-xs flex flex-col justify-between space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                    <div>
                        <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
                                <Activity className="w-4 h-4" />
                            </div>
                            <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                                ¿Cuándo se vende más? (Curva de Demanda en el Tiempo)
                            </h2>
                        </div>
                        <p className="text-xs text-slate-500 font-medium mt-1">
                            Curva continua de horarios, días y semanas para anticipar la preparación de bidones y repartos.
                        </p>
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">
                        {/* Selector de tiempo de la gráfica */}
                        <SelectorTiempo
                            valor={filtroDemanda}
                            onChange={setFiltroDemanda}
                            opciones={['dia', 'semana', 'mes', 'ano']}
                            colorActivo="sky"
                        />

                        {/* Switch entre Bidones y Dinero */}
                        <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80 text-xs font-bold">
                            <button
                                onClick={() => setMetricaDemanda('bidones')}
                                className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                                    metricaDemanda === 'bidones'
                                        ? 'bg-white text-sky-700 shadow-2xs'
                                        : 'text-slate-500 hover:text-slate-800'
                                }`}
                            >
                                Bidones
                            </button>
                            <button
                                onClick={() => setMetricaDemanda('dinero')}
                                className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                                    metricaDemanda === 'dinero'
                                        ? 'bg-white text-emerald-700 shadow-2xs'
                                        : 'text-slate-500 hover:text-slate-800'
                                }`}
                            >
                                Dinero (S/)
                            </button>
                        </div>
                    </div>
                </div>

                <div className="w-full h-64 mt-2">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={datosDemanda} margin={{ top: 12, right: 16, left: 10, bottom: 5 }}>
                            <defs>
                                <linearGradient id="gradienteDemandaBidones" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={COLORES.celeste} stopOpacity={0.32} />
                                    <stop offset="95%" stopColor={COLORES.celeste} stopOpacity={0.0} />
                                </linearGradient>
                                <linearGradient id="gradienteDemandaDinero" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={COLORES.esmeralda} stopOpacity={0.28} />
                                    <stop offset="95%" stopColor={COLORES.esmeralda} stopOpacity={0.0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                            <XAxis
                                dataKey="etiqueta"
                                stroke="#94a3b8"
                                fontSize={11}
                                tickLine={false}
                                axisLine={{ stroke: '#e2e8f0' }}
                                interval={filtroDemanda === 'mes' ? 2 : 0}
                            />
                            <YAxis
                                stroke="#94a3b8"
                                fontSize={11}
                                tickLine={false}
                                axisLine={false}
                                width={54}
                                domain={[0, 'auto']}
                                tickFormatter={(val) => metricaDemanda === 'dinero' ? formatearMonedaEje(val) : formatearBidonesEje(val)}
                            />
                            <Tooltip content={<TooltipDemanda />} />
                            <Area
                                type="monotone"
                                dataKey={metricaDemanda}
                                stroke={metricaDemanda === 'dinero' ? COLORES.esmeralda : COLORES.celeste}
                                strokeWidth={3}
                                fillOpacity={1}
                                fill={`url(#${metricaDemanda === 'dinero' ? 'gradienteDemandaDinero' : 'gradienteDemandaBidones'})`}
                                activeDot={{
                                    r: 6,
                                    fill: metricaDemanda === 'dinero' ? COLORES.esmeralda : COLORES.celeste,
                                    stroke: '#fff',
                                    strokeWidth: 2
                                }}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                <div className="mt-4 pt-3.5 border-t border-slate-100 text-xs text-slate-600 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/70">
                    {filtroDemanda === 'dia' && (
                        <p className="flex items-start gap-2">
                            <span className="text-sky-600 font-bold shrink-0">⭐</span>
                            <span><strong>Horarios pico del día:</strong> A las <strong>10:00 AM (11 bidones)</strong> y las <strong>04:00 PM (9 bidones)</strong> se concentran las mayores cargas. Las primeras entregas inician a las 07:00 AM y el cierre de ruta es a las 06:00 PM.</span>
                        </p>
                    )}
                    {filtroDemanda === 'semana' && (
                        <p className="flex items-start gap-2">
                            <span className="text-amber-500 font-bold shrink-0">⭐</span>
                            <span><strong>Días más fuertes de la semana:</strong> Los <strong>Jueves (395 bidones)</strong> y <strong>Lunes (380 bidones)</strong> son los días de mayor despacho porque las bodegas y restaurantes reabastecen su stock. Se recomienda tener la camioneta cargada temprano.</span>
                        </p>
                    )}
                    {filtroDemanda === 'mes' && (
                        <p className="flex items-start gap-2">
                            <span className="text-sky-500 font-bold shrink-0">⭐</span>
                            <span><strong>Demanda diaria del mes:</strong> El día pico fue el <strong>Jueves 17 de Setiembre (95 bidones / S/ 760)</strong> por quincena comercial. Los domingos son los días de menor salida (promedio 20 bidones).</span>
                        </p>
                    )}
                    {filtroDemanda === 'ano' && (
                        <p className="flex items-start gap-2">
                            <span className="text-emerald-500 font-bold shrink-0">⭐</span>
                            <span><strong>Crecimiento a largo plazo:</strong> De 1,400 bidones en Abril a 1,858 en Septiembre (+32.7% en 6 meses). Se ganan clientes fijos mes a mes de forma constante.</span>
                        </p>
                    )}
                </div>
            </div>

            {/* ========================================================
                BLOQUE 4: GESTIÓN Y REGISTRO DE GASTOS DE LA EMPRESA
            ======================================================== */}
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
                <div className="p-6 sm:p-7 border-b border-slate-100">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200 text-rose-500 flex items-center justify-center shrink-0">
                                <Wallet className="w-5 h-5" />
                            </div>
                            <div>
                                <h2 className="text-lg font-black text-slate-900 tracking-tight">
                                    Gastos Operativos de la Empresa
                                </h2>
                                <p className="text-xs text-slate-500 font-medium">
                                    Registra aquí todo lo que se gasta: gasolina, luz, sueldos, insumos y compras de bidones.
                                </p>
                            </div>
                        </div>

                        <button
                            onClick={() => setMostrarFormGasto(!mostrarFormGasto)}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl font-bold text-xs sm:text-sm text-white bg-sky-600 hover:bg-sky-700 shadow-xs transition cursor-pointer"
                        >
                            <PlusCircle className="w-4 h-4" />
                            <span>Agregar Gasto</span>
                        </button>
                    </div>
                </div>

                {/* Formulario para registrar un gasto */}
                {mostrarFormGasto && (
                    <div className="p-6 sm:p-7 border-b border-slate-100 bg-slate-50/50">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1.5">¿En qué se gastó?</label>
                                <select
                                    value={nuevoGasto.categoriaId}
                                    onChange={(e) => setNuevoGasto({ ...nuevoGasto, categoriaId: e.target.value })}
                                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 transition"
                                >
                                    {CATEGORIAS_GASTOS.map(cat => (
                                        <option key={cat.id} value={cat.id}>
                                            {cat.icono} {cat.nombre}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1.5">Descripción corta</label>
                                <input
                                    type="text"
                                    placeholder="Ej: Gasolina de la semana"
                                    value={nuevoGasto.descripcion}
                                    onChange={(e) => setNuevoGasto({ ...nuevoGasto, descripcion: e.target.value })}
                                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 transition"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1.5">¿Cuánto se gastó? (S/)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    placeholder="0.00"
                                    value={nuevoGasto.monto}
                                    onChange={(e) => setNuevoGasto({ ...nuevoGasto, monto: e.target.value })}
                                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 transition"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1.5">Fecha del gasto</label>
                                <input
                                    type="date"
                                    value={nuevoGasto.fecha}
                                    onChange={(e) => setNuevoGasto({ ...nuevoGasto, fecha: e.target.value })}
                                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 transition"
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-3 mt-4">
                            <button
                                onClick={handleAgregarGasto}
                                disabled={!nuevoGasto.descripcion.trim() || !nuevoGasto.monto || Number(nuevoGasto.monto) <= 0}
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                                <CheckCircle2 className="w-4 h-4" />
                                Guardar Gasto
                            </button>
                            <button
                                onClick={() => setMostrarFormGasto(false)}
                                className="px-4 py-2.5 rounded-xl font-bold text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                            >
                                Cancelar
                            </button>
                        </div>
                    </div>
                )}

                {/* Resumen: Ingresos - Gastos = Ganancia */}
                <div className="p-6 sm:p-7 border-b border-slate-100">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200/80">
                            <div className="flex items-center gap-2 mb-1">
                                <ArrowUpRight className="w-4 h-4 text-emerald-600" />
                                <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Dinero que entró</span>
                            </div>
                            <div className="text-2xl font-black text-emerald-700">
                                S/ {resumen.ingresos.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                            </div>
                            <p className="text-[11px] text-emerald-700 font-medium mt-1">
                                Ventas cobradas en el período
                            </p>
                        </div>

                        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200/80">
                            <div className="flex items-center gap-2 mb-1">
                                <ArrowDownRight className="w-4 h-4 text-rose-500" />
                                <span className="text-xs font-bold text-rose-800 uppercase tracking-wider">Lo que se gastó</span>
                            </div>
                            <div className="text-2xl font-black text-rose-600">
                                - S/ {totalGastosMes.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                            </div>
                            <p className="text-[11px] text-rose-700 font-medium mt-1">
                                Luz, gasolina, sueldos e insumos
                            </p>
                        </div>

                        <div className={`p-4 rounded-2xl border ${gananciaNeta >= 0 ? 'bg-sky-50 border-sky-200/80' : 'bg-red-50 border-red-200/80'}`}>
                            <div className="flex items-center gap-2 mb-1">
                                <Receipt className="w-4 h-4 text-sky-600" />
                                <span className="text-xs font-bold uppercase tracking-wider text-sky-800">
                                    Ganancia limpia (en caja)
                                </span>
                            </div>
                            <div className="text-2xl font-black text-sky-700">
                                S/ {gananciaNeta.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                            </div>
                            <p className="text-[11px] text-slate-500 font-medium mt-1">
                                Dinero libre que le queda a la empresa tras cubrir todos los costos
                            </p>
                        </div>
                    </div>
                </div>

                {/* Gastos por categoría */}
                {gastosPorCategoria.length > 0 && (
                    <div className="p-6 sm:p-7 border-b border-slate-100">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h3 className="text-sm font-black text-slate-800">¿En qué se va el dinero del negocio?</h3>
                                <p className="text-xs text-slate-500 font-medium">Desglose de gastos del mes ordenados por categoría.</p>
                            </div>
                            <span className="text-xs font-bold text-slate-400">Total: S/ {totalGastosMes.toLocaleString('es-PE', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                            {gastosPorCategoria.map((cat) => {
                                const porcentaje = totalGastosMes > 0 ? ((cat.total / totalGastosMes) * 100).toFixed(0) : '0';
                                return (
                                    <div key={cat.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-slate-300 transition flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-xl shrink-0 shadow-2xs">
                                            {cat.icono}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="text-xs font-bold text-slate-700 truncate">{cat.nombre}</div>
                                            <div className="flex items-baseline justify-between gap-1 mt-0.5">
                                                <span className="text-sm font-black text-rose-600">
                                                    S/ {cat.total.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                                                </span>
                                                <span className="text-[11px] font-bold text-slate-400">
                                                    {porcentaje}%
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Lista de gastos registrados */}
                <div className="p-6 sm:p-7">
                    <h3 className="text-sm font-black text-slate-800 mb-3">Últimos gastos registrados</h3>
                    {gastos.length === 0 ? (
                        <div className="text-center py-8 text-slate-400 text-sm font-medium">
                            Todavía no hay gastos registrados. Usa el botón "Agregar Gasto" para empezar.
                        </div>
                    ) : (
                        <div className="space-y-2 max-h-80 overflow-y-auto">
                            {gastos.slice(0, 15).map((gasto) => {
                                const catInfo = obtenerCategoriaInfo(gasto.categoriaId);
                                return (
                                    <div
                                        key={gasto.id}
                                        className="flex items-center justify-between p-3 rounded-xl bg-slate-50/80 border border-slate-200/70 hover:border-slate-300 transition"
                                    >
                                        <div className="flex items-center gap-3">
                                            <span className="text-lg">{catInfo.icono}</span>
                                            <div>
                                                <div className="text-xs font-bold text-slate-900">{gasto.descripcion}</div>
                                                <div className="text-[11px] text-slate-500 font-medium">
                                                    {catInfo.nombre} · {new Date(gasto.fecha).toLocaleDateString('es-PE', {
                                                        day: '2-digit',
                                                        month: 'short',
                                                        year: 'numeric'
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span className="text-sm font-black text-rose-600">
                                                - S/ {gasto.monto.toFixed(2)}
                                            </span>
                                            <button
                                                onClick={() => handleEliminarGasto(gasto.id)}
                                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition cursor-pointer"
                                                title="Eliminar este gasto"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* ========================================================
                BLOQUE 5: CLIENTES CLAVE Y ALERTAS DE RECOMPRA
            ======================================================== */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Los 5 clientes que más compran */}
                <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
                    <div className="p-6 sm:p-7 border-b border-slate-100 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                                <Award className="w-5 h-5" />
                            </div>
                            <div>
                                <h3 className="text-base font-black text-slate-900 tracking-tight">
                                    Los 5 clientes que más compran
                                </h3>
                                <p className="text-xs text-slate-500 font-medium">
                                    Negocios con mayor frecuencia y facturación para StarLife.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-slate-700">
                            <thead className="bg-slate-50/80 text-xs uppercase font-bold tracking-wider text-slate-500 border-b border-slate-200/80">
                                <tr>
                                    <th className="px-6 py-3.5">Nombre del negocio</th>
                                    <th className="px-6 py-3.5">Zona</th>
                                    <th className="px-6 py-3.5 text-center">Frecuencia</th>
                                    <th className="px-6 py-3.5 text-center">Bidones</th>
                                    <th className="px-6 py-3.5 text-right">Monto pagado</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {CLIENTES_TOP.map((c, idx) => (
                                    <tr key={idx} className="hover:bg-slate-50/60 transition">
                                        <td className="px-6 py-4 font-bold text-slate-900 flex items-center gap-2.5">
                                            <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 text-xs font-black flex items-center justify-center shrink-0">
                                                {idx + 1}
                                            </span>
                                            <span>{c.nombre}</span>
                                        </td>
                                        <td className="px-6 py-4 text-xs font-medium text-slate-500">{c.zona}</td>
                                        <td className="px-6 py-4 text-xs font-semibold text-slate-700 text-center">
                                            <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-100">
                                                {c.frecuencia}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 font-black text-slate-900 text-center">
                                            {c.bidones} <span className="text-[11px] font-normal text-slate-400">bid.</span>
                                        </td>
                                        <td className="px-6 py-4 font-black text-emerald-600 text-right">
                                            S/ {c.total.toFixed(2)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Clientes que llevan días sin pedir */}
                <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-xs flex flex-col justify-between">
                    <div className="space-y-4">
                        <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
                            <div className="flex items-center gap-2">
                                <AlertTriangle className="w-5 h-5 text-amber-500" />
                                <h3 className="text-base font-black text-slate-900 tracking-tight">
                                    Clientes sin pedir
                                </h3>
                            </div>
                            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                                {CLIENTES_ALERTA.length} en alerta
                            </span>
                        </div>

                        <p className="text-xs text-slate-500 font-medium">
                            Clientes habituales que llevan varios días sin pedir. Conviene contactarlos por WhatsApp para coordinar su recarga.
                        </p>

                        <div className="space-y-3 pt-1">
                            {CLIENTES_ALERTA.map((cl, i) => (
                                <div key={i} className="p-3.5 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="font-bold text-slate-900 text-xs">{cl.nombre}</span>
                                        <span className="text-[11px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">
                                            {cl.diasSinPedir} días sin pedir
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-xs text-slate-500">
                                        <span>Normalmente pide ~{cl.bidonesPromedio} bidones</span>
                                        <a
                                            href={`https://wa.me/51${cl.telefono.replace(/\s+/g, '')}?text=Hola,%20te%20saludamos%20de%20StarLife.%20¿Deseas%20que%20coordinemos%20tu%20recarga%20de%20agua%20purificada?`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 text-emerald-700 font-bold hover:underline"
                                        >
                                            <MessageCircle className="w-3.5 h-3.5" />
                                            <span>WhatsApp</span>
                                        </a>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100">
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs text-slate-600 flex items-center gap-2">
                            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>El 92% de los clientes se mantiene fiel cuando se les llama antes de que se queden sin agua.</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
