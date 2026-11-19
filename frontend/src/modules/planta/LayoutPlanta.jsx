import React, { useState, useEffect, useMemo } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
    Factory,
    Boxes,
    Wallet,
    BarChart3,
    Truck,
    Store,
    Settings,
    LogOut,
    Menu,
    X,
    Calendar,
    Clock,
    Pin,
    User
} from 'lucide-react';
import { Toaster } from 'sonner';
import { obtenerPedidos, esPedidoResuelto } from '../../utils/mockPedidos';

export default function LayoutPlanta() {
    const navigate = useNavigate();
    const location = useLocation();
    const [sidebarAbiertoMovil, setSidebarAbiertoMovil] = useState(false);
    const [horaActual, setHoraActual] = useState(new Date());

    // Modo fijado del sidebar: 80px colapsado o 280px expandido persistente
    const [menuFijado, setMenuFijado] = useState(() => {
        try {
            return localStorage.getItem('starlife_planta_sidebar_fijado') === 'true';
        } catch {
            return false;
        }
    });

    // Auto-expansión al pasar el mouse por encima
    const [hoverActivo, setHoverActivo] = useState(false);
    const estaExpandido = menuFijado || hoverActivo;

    // Reloj digital en vivo
    useEffect(() => {
        const timer = setInterval(() => setHoraActual(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    // Conteo en vivo de pedidos pendientes de validación Yape
    const [pedidos, setPedidos] = useState(() => obtenerPedidos());
    const [turnoActivo, setTurnoActivo] = useState(() => {
        try {
            const data = localStorage.getItem('starlife_caja_turno_activo');
            return data ? JSON.parse(data) : { estado: 'ABIERTO' };
        } catch {
            return { estado: 'ABIERTO' };
        }
    });

    useEffect(() => {
        const cargar = () => {
            setPedidos(obtenerPedidos());
            try {
                const data = localStorage.getItem('starlife_caja_turno_activo');
                if (data) setTurnoActivo(JSON.parse(data));
            } catch {
                // Ignore parse errors
            }
        };

        window.addEventListener('starlife_pedidos_updated', cargar);
        window.addEventListener('starlife_caja_updated', cargar);
        window.addEventListener('storage', cargar);
        return () => {
            window.removeEventListener('starlife_pedidos_updated', cargar);
            window.removeEventListener('starlife_caja_updated', cargar);
            window.removeEventListener('storage', cargar);
        };
    }, []);

    const yapePendientes = useMemo(() => {
        return pedidos.filter(
            (p) => p.metodoPago === 'Yape / Transferencia' && !esPedidoResuelto(p)
        ).length;
    }, [pedidos]);

    const toggleFijarMenu = (e) => {
        e.stopPropagation();
        setMenuFijado((prev) => {
            const nuevo = !prev;
            try {
                localStorage.setItem('starlife_planta_sidebar_fijado', String(nuevo));
            } catch {
                // Ignore localStorage errors
            }
            return nuevo;
        });
    };

    const handleCerrarSesion = () => {
        try {
            localStorage.removeItem('starlife_usuario');
            localStorage.removeItem('starlife_token');
        } catch {
            // Ignore
        }
        navigate('/login');
    };

    // Navegación 5+1 de Planta (5 operativas + 1 de configuración)
    const enlacesNav = [
        {
            to: '/planta/caja',
            label: 'Caja y Finanzas',
            description: 'Vouchers Yape/Plin, gastos y arqueo',
            icon: Wallet,
            badgeCount: yapePendientes
        },
        {
            to: '/planta/despacho',
            label: 'Despacho y Rutas',
            description: 'Monitoreo de choferes y liquidación',
            icon: Truck,
            badgeCount: 0
        },
        {
            to: '/planta/inventario',
            label: 'Inventario de Bidones',
            description: '4 balances, llenado rápido y cuadre',
            icon: Boxes,
            badgeCount: 0
        },
        {
            to: '/planta/clientes',
            label: 'Clientes B2B',
            description: 'Directorio, cupos y balance custodia',
            icon: Store,
            badgeCount: 0
        },
        {
            to: '/planta/reportes',
            label: 'Reportes y Métricas',
            description: 'Métricas ejecutivas y curvas planas',
            icon: BarChart3,
            badgeCount: 0
        }
    ];

    const enlaceConfig = {
        to: '/planta/configuracion',
        label: 'Configuración',
        description: 'Parque, tarifas, turnos y personal',
        icon: Settings
    };

    const fechaFormateada = horaActual.toLocaleDateString('es-PE', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });

    const horaFormateada = horaActual.toLocaleTimeString('es-PE', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });

    const isTurnoAbierto = turnoActivo?.estado === 'ABIERTO';

    return (
        <div className="h-screen w-full bg-slate-50 flex overflow-hidden font-sans">
            {/* Toaster global de Sonner montado en el layout raíz */}
            <Toaster position="top-right" richColors />

            {/* Overlay para pantallas móviles (<1024px) */}
            {sidebarAbiertoMovil && (
                <div
                    onClick={() => setSidebarAbiertoMovil(false)}
                    className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-40 lg:hidden"
                    aria-hidden="true"
                />
            )}

            {/* Espaciador del flujo de página (Desktop) */}
            <div
                className={`hidden lg:block shrink-0 transition-[width] duration-140 ease-out ${
                    menuFijado ? 'w-[280px]' : 'w-[80px]'
                }`}
            />

            {/* Sidebar Lateral Adaptable 5+1:
                - Colapsado: 80px
                - Expandido: 280px
                - Persistencia: localStorage 'starlife_planta_sidebar_fijado'
            */}
            <aside
                onMouseEnter={() => setHoverActivo(true)}
                onMouseLeave={() => setHoverActivo(false)}
                className={`fixed inset-y-0 left-0 z-40 h-full bg-white border-r border-slate-200 flex flex-col justify-between transition-[width] duration-140 ease-out select-none will-change-[width] overflow-hidden ${
                    sidebarAbiertoMovil ? 'translate-x-0 w-72' : '-translate-x-full lg:translate-x-0'
                } ${estaExpandido ? 'lg:w-[280px]' : 'lg:w-[80px]'}`}
            >
                {/* Parte Superior del Sidebar */}
                <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
                    {/* Header del Sidebar */}
                    <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200 shrink-0">
                        {/* Botón Logo */}
                        <button
                            type="button"
                            onClick={() => navigate('/planta/caja')}
                            className="flex items-center gap-3 group text-left cursor-pointer outline-none min-w-0"
                        >
                            <div className="w-9 h-9 rounded-lg bg-sky-700 text-white flex items-center justify-center shrink-0 shadow-2xs">
                                <Factory className="w-5 h-5 text-white" />
                            </div>

                            {/* Marca textual con transición */}
                            <div
                                className={`leading-tight whitespace-nowrap overflow-hidden transition-all duration-140 ${
                                    estaExpandido
                                        ? 'max-w-[150px] opacity-100 translate-x-0'
                                        : 'max-w-0 opacity-0 -translate-x-2 pointer-events-none'
                                }`}
                            >
                                <span className="text-base font-bold tracking-tight text-slate-900 block font-heading">
                                    Star<span className="text-sky-700">Life</span>
                                </span>
                                <span className="text-xs text-slate-500 font-medium block">
                                    Portal de Planta
                                </span>
                            </div>
                        </button>

                        {/* Botón Pin para Fijar Menú */}
                        <div
                            className={`hidden lg:flex items-center overflow-hidden transition-all duration-140 ${
                                estaExpandido
                                    ? 'max-w-[80px] opacity-100 scale-100'
                                    : 'max-w-0 opacity-0 scale-75 pointer-events-none'
                            }`}
                        >
                            <button
                                type="button"
                                onClick={toggleFijarMenu}
                                aria-label={menuFijado ? 'Desfijar menú' : 'Fijar menú'}
                                className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0 border ${
                                    menuFijado
                                        ? 'bg-slate-900 text-white border-slate-900'
                                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border-slate-200'
                                }`}
                            >
                                <Pin
                                    className={`w-3.5 h-3.5 transition-transform ${
                                        menuFijado ? 'fill-white text-white -rotate-45' : 'text-slate-600'
                                    }`}
                                />
                                <span className="text-xs">
                                    {menuFijado ? 'Fijo' : 'Fijar'}
                                </span>
                            </button>
                        </div>

                        {/* Botón Cerrar en móvil */}
                        <button
                            type="button"
                            onClick={() => setSidebarAbiertoMovil(false)}
                            className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                            aria-label="Cerrar navegación"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Menú de Enlaces Operativos (5 Rutas) */}
                    <nav className="space-y-1 pt-3 px-3 pb-2 overflow-y-auto overflow-x-hidden no-scrollbar flex-1">
                        {enlacesNav.map((enlace) => {
                            const Icon = enlace.icon;
                            const isActive = location.pathname.startsWith(enlace.to);

                            return (
                                <button
                                    key={enlace.to}
                                    type="button"
                                    onClick={() => {
                                        navigate(enlace.to);
                                        setSidebarAbiertoMovil(false);
                                    }}
                                    className={`w-full group flex items-center gap-3 px-2.5 py-2 rounded-lg transition-colors outline-none cursor-pointer h-11 ${
                                        isActive
                                            ? 'bg-sky-700 text-white font-semibold shadow-2xs'
                                            : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100 font-medium'
                                    }`}
                                >
                                    {/* Icono con contenedor fijo */}
                                    <div className="relative shrink-0">
                                        <div
                                            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                                                isActive
                                                    ? 'bg-sky-800 text-white'
                                                    : 'bg-slate-100 text-slate-600 group-hover:bg-slate-200 group-hover:text-slate-900'
                                            }`}
                                        >
                                            <Icon className="w-4 h-4 shrink-0" />
                                        </div>

                                        {/* Micro-badge reactivo de caja en modo colapsado (●3) */}
                                        {!estaExpandido && enlace.badgeCount > 0 && (
                                            <span 
                                                className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-amber-600 text-white text-xs font-bold rounded-full flex items-center justify-center border-2 border-white tabular-nums"
                                                title={`${enlace.badgeCount} comprobantes pendientes`}
                                            >
                                                {enlace.badgeCount}
                                            </span>
                                        )}
                                    </div>

                                    {/* Texto descriptivo en modo expandido */}
                                    <div
                                        className={`min-w-0 flex-1 text-left whitespace-nowrap overflow-hidden transition-all duration-140 ${
                                            estaExpandido
                                                ? 'max-w-[190px] opacity-100 translate-x-0'
                                                : 'max-w-0 opacity-0 -translate-x-2 pointer-events-none'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-1">
                                            <p className={`text-xs truncate ${isActive ? 'text-white font-semibold' : 'text-slate-900 font-semibold'}`}>
                                                {enlace.label}
                                            </p>
                                            {/* Micro-badge de caja en modo expandido (●3) */}
                                            {enlace.badgeCount > 0 && (
                                                <span className={`px-1.5 py-0.5 rounded-full text-xs font-semibold tabular-nums shrink-0 ${
                                                    isActive ? 'bg-amber-500 text-white' : 'bg-amber-100 text-amber-900 border border-amber-300'
                                                }`}>
                                                    ●{enlace.badgeCount}
                                                </span>
                                            )}
                                        </div>
                                        <p className={`text-xs truncate ${isActive ? 'text-sky-100' : 'text-slate-500'}`}>
                                            {enlace.description}
                                        </p>
                                    </div>
                                </button>
                            );
                        })}

                        {/* Separador de configuración */}
                        <div className="pt-2 pb-1">
                            <div className="h-px bg-slate-200" />
                        </div>

                        {/* +1 Enlace de Configuración del Sistema */}
                        {(() => {
                            const Icon = enlaceConfig.icon;
                            const isActive = location.pathname.startsWith(enlaceConfig.to);
                            return (
                                <button
                                    type="button"
                                    onClick={() => {
                                        navigate(enlaceConfig.to);
                                        setSidebarAbiertoMovil(false);
                                    }}
                                    className={`w-full group flex items-center gap-3 px-2.5 py-2 rounded-lg transition-colors outline-none cursor-pointer h-11 ${
                                        isActive
                                            ? 'bg-sky-700 text-white font-semibold shadow-2xs'
                                            : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100 font-medium'
                                    }`}
                                >
                                    <div className="relative shrink-0">
                                        <div
                                            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                                                isActive
                                                    ? 'bg-sky-800 text-white'
                                                    : 'bg-slate-100 text-slate-600 group-hover:bg-slate-200 group-hover:text-slate-900'
                                            }`}
                                        >
                                            <Icon className="w-4 h-4 shrink-0" />
                                        </div>
                                    </div>
                                    <div
                                        className={`min-w-0 flex-1 text-left whitespace-nowrap overflow-hidden transition-all duration-140 ${
                                            estaExpandido
                                                ? 'max-w-[190px] opacity-100 translate-x-0'
                                                : 'max-w-0 opacity-0 -translate-x-2 pointer-events-none'
                                        }`}
                                    >
                                        <p className={`text-xs truncate ${isActive ? 'text-white font-semibold' : 'text-slate-900 font-semibold'}`}>
                                            {enlaceConfig.label}
                                        </p>
                                        <p className={`text-xs truncate ${isActive ? 'text-sky-100' : 'text-slate-500'}`}>
                                            {enlaceConfig.description}
                                        </p>
                                    </div>
                                </button>
                            );
                        })()}
                    </nav>
                </div>

                {/* Sección Inferior: Usuario Activo y Cerrar Sesión */}
                <div className="p-3 border-t border-slate-200 space-y-1 shrink-0 overflow-hidden bg-slate-50/50">
                    {/* Chip de Usuario Activo */}
                    <div className="flex items-center gap-2.5 p-1.5 rounded-lg bg-white border border-slate-200 overflow-hidden shadow-2xs">
                        <div className="w-8 h-8 rounded-full bg-sky-100 text-sky-800 font-semibold flex items-center justify-center shrink-0">
                            <User className="w-4 h-4" />
                        </div>

                        <div
                            className={`min-w-0 flex-1 whitespace-nowrap overflow-hidden transition-all duration-140 ${
                                estaExpandido
                                    ? 'max-w-[190px] opacity-100 translate-x-0'
                                    : 'max-w-0 opacity-0 -translate-x-2 pointer-events-none'
                            }`}
                        >
                            <p className="text-xs font-semibold text-slate-900 truncate">
                                Supervisor Planta
                            </p>
                            <p className="text-xs text-slate-500 truncate">
                                Chimbote · Planta Central
                            </p>
                        </div>
                    </div>

                    {/* Botón Cerrar Sesión */}
                    <button
                        type="button"
                        onClick={handleCerrarSesion}
                        className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg text-slate-600 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer overflow-hidden"
                    >
                        <div className="w-8 h-8 flex items-center justify-center shrink-0">
                            <LogOut className="w-4 h-4" />
                        </div>
                        <span
                            className={`text-xs font-semibold text-left whitespace-nowrap overflow-hidden transition-all duration-140 ${
                                estaExpandido
                                    ? 'max-w-[190px] opacity-100 translate-x-0'
                                    : 'max-w-0 opacity-0 -translate-x-2 pointer-events-none'
                            }`}
                        >
                            Cerrar sesión
                        </span>
                    </button>
                </div>
            </aside>

            {/* Contenido Principal con Header Persistente */}
            <div className="flex-1 h-full flex flex-col min-w-0 overflow-y-auto">
                {/* Header Persistente de Planta */}
                <header className="sticky top-0 z-30 shrink-0 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between shadow-2xs">
                    <div className="flex items-center gap-3">
                        {/* Botón para abrir menú en móvil */}
                        <button
                            type="button"
                            onClick={() => setSidebarAbiertoMovil(true)}
                            className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                            aria-label="Abrir menú de navegación"
                        >
                            <Menu className="w-5 h-5" />
                        </button>

                        {/* Estatus de Planta: Chimbote punto verde */}
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 hidden sm:flex items-center justify-center shrink-0">
                                <Factory className="w-4 h-4 text-sky-700" />
                            </div>
                            <div>
                                <h1 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2 font-heading">
                                    <span>Planta Central Chimbote</span>
                                    <span 
                                        className="inline-block w-2 h-2 rounded-full bg-emerald-600" 
                                        title="Sede en línea activa"
                                        aria-label="Sede activa"
                                    />
                                </h1>
                                <p className="text-xs text-slate-500 font-normal">
                                    Control operativo, logístico y patrimonial
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Chip de Estado de Turno (Abierto / Cerrado) */}
                        <div className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold select-none ${
                            isTurnoAbierto 
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                                : 'bg-slate-100 border-slate-200 text-slate-700'
                        }`}>
                            <span className={`w-2 h-2 rounded-full shrink-0 ${
                                isTurnoAbierto ? 'bg-emerald-600' : 'bg-slate-400'
                            }`} />
                            <span>{isTurnoAbierto ? 'Turno abierto' : 'Turno cerrado'}</span>
                        </div>

                        {/* Reloj Digital en vivo con tabular-nums */}
                        <div className="hidden md:flex items-center gap-3 text-xs text-slate-600 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg">
                            <span className="flex items-center gap-1.5 capitalize font-medium">
                                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                                {fechaFormateada}
                            </span>
                            <span className="text-slate-300">|</span>
                            <span className="flex items-center gap-1.5 font-sans font-semibold tabular-nums text-slate-900">
                                <Clock className="w-3.5 h-3.5 text-slate-500" />
                                {horaFormateada}
                            </span>
                        </div>
                    </div>
                </header>

                {/* Lienzo Principal de Trabajo */}
                <main className="flex-1 bg-slate-50 p-4 sm:p-6 lg:p-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
