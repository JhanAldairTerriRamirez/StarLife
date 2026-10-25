import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
    Droplets,
    LayoutDashboard,
    LogOut,
    Phone,
    Menu,
    X,
    PlusCircle,
    Truck,
    Building2,
    PanelLeftClose,
    PanelLeftOpen,
    Sun,
    Moon,
    Bell
} from 'lucide-react';
import { sanitizarUsuario } from '../../utils/clienteUtils';

export default function LayoutCliente() {
    const navigate = useNavigate();
    const location = useLocation();
    const [sidebarAbiertoMovil, setSidebarAbiertoMovil] = useState(false);

    // Estado colapsado / expandido persistido en localStorage (sin hover desincronizado)
    const [sidebarColapsado, setSidebarColapsado] = useState(() => {
        return localStorage.getItem('starlife_sidebar_colapsado') === 'true';
    });

    const [usuario, setUsuario] = useState(() => {
        try {
            const stored = localStorage.getItem('starlife_usuario');
            return stored ? JSON.parse(stored) : null;
        } catch (e) {
            console.error(e);
            return null;
        }
    });

    // Modo Claro / Oscuro persistido en localStorage (default dark for high-tech glassmorphism)
    const [esModoOscuro, setEsModoOscuro] = useState(() => {
        if (typeof window !== 'undefined') {
            const guardado = localStorage.getItem('starlife_theme');
            if (guardado) return guardado === 'dark';
            return true;
        }
        return true;
    });

    useEffect(() => {
        const root = document.documentElement;
        if (esModoOscuro) {
            root.classList.add('dark');
            localStorage.setItem('starlife_theme', 'dark');
        } else {
            root.classList.remove('dark');
            localStorage.setItem('starlife_theme', 'light');
        }
    }, [esModoOscuro]);

    const toggleModo = () => {
        setEsModoOscuro((prev) => {
            const next = !prev;
            const root = document.documentElement;
            if (next) {
                root.classList.add('dark');
                localStorage.setItem('starlife_theme', 'dark');
            } else {
                root.classList.remove('dark');
                localStorage.setItem('starlife_theme', 'light');
            }
            return next;
        });
    };

    useEffect(() => {
        const stored = localStorage.getItem('starlife_usuario');
        if (stored) {
            try {
                const parsed = JSON.parse(stored);
                setUsuario((prev) => ({ ...prev, ...parsed }));
            } catch (e) {
                console.error(e);
            }
        }
    }, []);

    const toggleSidebar = (e) => {
        e.stopPropagation();
        setSidebarColapsado((prev) => {
            const nuevo = !prev;
            localStorage.setItem('starlife_sidebar_colapsado', String(nuevo));
            return nuevo;
        });
    };

    const handleCerrarSesion = () => {
        localStorage.removeItem('starlife_usuario');
        localStorage.removeItem('starlife_token');
        navigate('/login');
    };

    const usuarioSanitizado = sanitizarUsuario(usuario);

    const enlacesNav = [
        {
            to: '/cliente',
            end: true,
            label: 'Panel Principal',
            description: 'Resumen de abastecimiento',
            icon: LayoutDashboard
        },
        {
            to: '/cliente/nuevo-pedido',
            end: false,
            label: 'Solicitar Pedido',
            description: 'Bidones 20L y recargas',
            icon: PlusCircle
        },
        {
            to: '/cliente/historial',
            end: false,
            label: 'Mis Pedidos',
            description: 'Historial y estado en ruta',
            icon: Truck
        }
    ];

    return (
        <div className="relative h-screen w-full flex overflow-hidden font-sans bg-[#f8fafc] dark:bg-[#070d18] text-slate-800 dark:text-slate-100 transition-colors duration-200">
            {/* Superficie Ambiental Arquitectónica (Lavado sutil cenital sin orbes flotantes de IA) */}
            <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,rgba(14,165,233,0.12),transparent_70%)] dark:bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,rgba(14,165,233,0.07),transparent_70%)]" />
                <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_0%,rgba(241,245,249,0.4)_100%)] dark:bg-[linear-gradient(to_bottom,transparent_0%,rgba(3,7,18,0.5)_100%)]" />
            </div>

            {/* Overlay para móvil (< 1024px) */}
            {sidebarAbiertoMovil && (
                <div
                    onClick={() => setSidebarAbiertoMovil(false)}
                    className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 lg:hidden transition-opacity"
                    aria-hidden="true"
                />
            )}

            {/* Sidebar Luminous B2B Corporativo (Glassmorphism Traslúcido) */}
            <aside
                className={`fixed lg:static inset-y-0 left-0 z-50 lg:z-30 h-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl text-slate-700 dark:text-slate-200 border-r border-slate-200/80 dark:border-slate-800/80 shadow-[1px_0_12px_rgba(0,0,0,0.02)] flex flex-col justify-between transition-[width,transform] duration-200 ease-out select-none shrink-0 overflow-hidden ${
                    sidebarAbiertoMovil ? 'translate-x-0 w-64 shadow-xl' : '-translate-x-full lg:translate-x-0'
                } ${sidebarColapsado ? 'lg:w-20' : 'lg:w-64'}`}
            >
                {/* Parte Superior del Sidebar */}
                <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
                    {/* Header del Sidebar */}
                    <div
                        className={`h-18 sm:h-20 flex items-center border-b border-slate-100 dark:border-slate-800/80 shrink-0 px-3.5 ${
                            sidebarColapsado ? 'lg:justify-center' : 'justify-between'
                        }`}
                    >
                        {/* Botón Logo */}
                        <button
                            onClick={() => navigate('/cliente')}
                            aria-label="Ir a panel principal StarLife"
                            className="flex items-center gap-3 text-left outline-none cursor-pointer group min-w-0 active:scale-[0.98] transition-transform duration-150"
                        >
                            <div className="w-10 h-10 rounded-xl bg-sky-500 text-white flex items-center justify-center shrink-0 shadow-xs group-hover:bg-sky-600 transition-colors duration-150 ring-1 ring-sky-400/30">
                                <Droplets className="w-5 h-5 stroke-[1.75]" />
                            </div>

                            {!sidebarColapsado && (
                                <div className="leading-tight truncate">
                                    <span className="text-lg font-black tracking-tight text-slate-900 dark:text-white block">
                                        Star<span className="text-sky-600 dark:text-sky-400">Life</span>
                                    </span>
                                    <span className="inline-flex items-center text-[10px] font-bold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60 border border-sky-100 dark:border-sky-800 px-1.5 py-0.5 rounded-md uppercase tracking-wider">
                                        Portal B2B
                                    </span>
                                </div>
                            )}
                        </button>

                        {/* Botón para colapsar en escritorio */}
                        {!sidebarColapsado && (
                            <button
                                onClick={toggleSidebar}
                                aria-label="Colapsar barra lateral"
                                title="Colapsar barra lateral"
                                className="hidden lg:flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-[0.98] transition-[transform,background-color,color] duration-150 ease-out cursor-pointer"
                            >
                                <PanelLeftClose className="w-4 h-4 stroke-[1.75]" />
                            </button>
                        )}

                        {/* Botón Cerrar en móvil */}
                        <button
                            onClick={() => setSidebarAbiertoMovil(false)}
                            aria-label="Cerrar menú de navegación"
                            className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-[0.98] transition-[transform,background-color,color] duration-150 ease-out"
                        >
                            <X className="w-5 h-5 stroke-[1.75]" />
                        </button>
                    </div>

                    {/* Botón para expandir cuando está colapsado en desktop */}
                    {sidebarColapsado && (
                        <div className="hidden lg:flex justify-center pt-3 pb-1">
                            <button
                                onClick={toggleSidebar}
                                aria-label="Expandir barra lateral"
                                title="Expandir barra lateral"
                                className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-sky-50 dark:hover:bg-slate-800 active:scale-[0.98] transition-[transform,background-color,color] duration-150 ease-out cursor-pointer"
                            >
                                <PanelLeftOpen className="w-4 h-4 stroke-[1.75]" />
                            </button>
                        </div>
                    )}

                    {/* Menú de Enlaces */}
                    <nav className="space-y-1.5 p-3 overflow-y-auto no-scrollbar flex-1">
                        {enlacesNav.map((enlace) => {
                            const Icon = enlace.icon;
                            const isActive = enlace.end
                                ? location.pathname === enlace.to
                                : location.pathname.startsWith(enlace.to);

                            return (
                                <button
                                    key={enlace.to}
                                    onClick={() => {
                                        navigate(enlace.to);
                                        setSidebarAbiertoMovil(false);
                                    }}
                                    aria-label={enlace.label}
                                    title={sidebarColapsado ? enlace.label : undefined}
                                    className={`w-full group flex items-center rounded-xl transition-[transform,background-color,color,border-color,box-shadow] duration-150 ease-out outline-none cursor-pointer active:scale-[0.98] ${
                                        sidebarColapsado
                                            ? 'justify-center p-2.5 h-11'
                                            : 'gap-3 px-3 py-2.5 text-left'
                                    } ${
                                        isActive
                                            ? 'bg-sky-500 text-white font-bold shadow-sm border border-sky-400/40 ring-1 ring-sky-300/30'
                                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60 font-medium border border-transparent'
                                    }`}
                                >
                                    <div
                                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all duration-150 ${
                                            isActive
                                                ? 'bg-white/20 text-white shadow-xs'
                                                : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-200 group-hover:bg-slate-100 dark:group-hover:bg-slate-800'
                                        }`}
                                    >
                                        <Icon className="w-4 h-4 shrink-0 stroke-[1.75]" />
                                    </div>

                                    {!sidebarColapsado && (
                                        <div className="min-w-0 flex-1 truncate">
                                            <p className={`text-xs sm:text-sm font-bold truncate ${isActive ? 'text-white' : 'text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white'}`}>
                                                {enlace.label}
                                            </p>
                                            <p className={`text-[11px] font-medium truncate ${isActive ? 'text-sky-100' : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-500 dark:group-hover:text-slate-400'}`}>
                                                {enlace.description}
                                            </p>
                                        </div>
                                    )}
                                </button>
                            );
                        })}
                    </nav>

                    {/* Switch de Modo Oscuro con botón circular deslizante */}
                    <div className="p-3 border-t border-slate-100 dark:border-slate-800/80">
                        <button
                            type="button"
                            onClick={toggleModo}
                            aria-label={esModoOscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
                            title={esModoOscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
                            className={`w-full flex items-center rounded-xl p-2 transition-all duration-150 cursor-pointer active:scale-[0.98] ${
                                sidebarColapsado ? 'justify-center h-10 w-10 mx-auto' : 'justify-between'
                            } bg-slate-50/90 dark:bg-slate-800/60 hover:bg-slate-100/90 dark:hover:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/60 text-slate-700 dark:text-slate-200`}
                        >
                            <div className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-white dark:bg-slate-900 shadow-2xs border border-slate-200/60 dark:border-slate-700/60">
                                    {esModoOscuro ? (
                                        <Moon className="w-3.5 h-3.5 text-sky-400 stroke-[1.75]" />
                                    ) : (
                                        <Sun className="w-3.5 h-3.5 text-amber-500 stroke-[1.75]" />
                                    )}
                                </div>
                                {!sidebarColapsado && (
                                    <span className="text-xs font-semibold">
                                        {esModoOscuro ? 'Modo Oscuro' : 'Modo Claro'}
                                    </span>
                                )}
                            </div>
                            {!sidebarColapsado && (
                                <span className="text-[10px] font-mono uppercase tracking-wider font-semibold px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-700/60 text-slate-500 dark:text-slate-400">
                                    {esModoOscuro ? 'Oscuro' : 'Claro'}
                                </span>
                            )}
                        </button>
                    </div>
                </div>

                {/* Sección Inferior: Usuario y Salida Integrados en Superficie de Cristal */}
                <div className="p-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2 shrink-0 bg-white/60 dark:bg-slate-900/60 backdrop-blur-md">
                    {/* Perfil del Cliente */}
                    <div
                        className={`flex items-center rounded-xl bg-slate-50/90 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/60 p-2 ${
                            sidebarColapsado ? 'justify-center' : 'gap-3'
                        }`}
                    >
                        <div
                            className="w-9 h-9 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0 border border-sky-200/60 dark:border-sky-800/60 font-bold"
                            title={usuarioSanitizado.razonSocial}
                        >
                            {usuarioSanitizado.iniciales ? (
                                <span className="text-xs font-bold">{usuarioSanitizado.iniciales}</span>
                            ) : (
                                <Building2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                            )}
                        </div>

                        {!sidebarColapsado && (
                            <div className="min-w-0 flex-1 truncate">
                                <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                                    {usuarioSanitizado.razonSocial}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
                                    {usuarioSanitizado.telefonoFormateado
                                        ? `Tel: ${usuarioSanitizado.telefonoFormateado}`
                                        : `RUC: ${usuarioSanitizado.ruc}`}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Botón Cerrar Sesión */}
                    <button
                        onClick={handleCerrarSesion}
                        aria-label="Cerrar sesión"
                        title={sidebarColapsado ? 'Cerrar sesión' : undefined}
                        className={`w-full flex items-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50/80 dark:hover:bg-rose-950/40 active:scale-[0.98] transition-[transform,background-color,color] duration-150 ease-out cursor-pointer text-xs font-semibold ${
                            sidebarColapsado ? 'justify-center p-2.5' : 'gap-2.5 px-3 py-2 text-left'
                        }`}
                    >
                        <LogOut className="w-4 h-4 shrink-0" />
                        {!sidebarColapsado && <span>Cerrar Sesión</span>}
                    </button>
                </div>
            </aside>

            {/* Contenedor Principal: Header + Canvas */}
            <div className="flex-1 min-w-0 flex flex-col h-full overflow-y-auto relative z-10">
                {/* Navbar / Cabecera Superior con Vidrio Esmerilado */}
                <header
                    role="banner"
                    className="sticky top-0 z-20 shrink-0 h-18 sm:h-20 bg-white/75 dark:bg-slate-900/75 backdrop-blur-xl border-b border-white/70 dark:border-slate-800/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between shadow-[0_2px_12px_rgba(2,132,199,0.04)] transition-colors duration-200"
                >
                    <div className="flex items-center gap-3">
                        {/* Botón menú móvil */}
                        <button
                            onClick={() => setSidebarAbiertoMovil(true)}
                            aria-label="Abrir menú de navegación"
                            className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-[0.95] transition-[transform,background-color,color] duration-150 ease-out"
                        >
                            <Menu className="w-5 h-5" />
                        </button>

                        <div className="flex items-center gap-3 min-w-0">
                            <div className="min-w-0">
                                <div className="flex items-center gap-2 min-w-0">
                                    <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight truncate max-w-[140px] xs:max-w-[180px] sm:max-w-xs md:max-w-none">
                                        {usuarioSanitizado.razonSocial}
                                    </span>
                                    <span className="text-slate-300 dark:text-slate-600 font-normal shrink-0">/</span>
                                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">
                                        {usuarioSanitizado.distrito || 'Chimbote'}
                                    </span>
                                </div>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
                                    Recepción: <span className="text-slate-700 dark:text-slate-300 font-semibold">{usuarioSanitizado.encargado}</span> · RUC {usuarioSanitizado.ruc}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5 sm:gap-3">
                        {/* Indicador de conexión telemétrica con Planta */}
                        <div className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-white/60 dark:bg-slate-800/60 border border-white/80 dark:border-slate-700/70 shadow-2xs">
                            <span className="relative flex h-1.5 w-1.5">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                            </span>
                            <span>Ruta Chimbote Activa</span>
                        </div>

                        {/* Botón WhatsApp Planta */}
                        <a
                            href="https://wa.me/51942909367?text=Hola%20StarLife,%20me%20comunico%20desde%20el%20portal%20B2B%20para%20consultas%20de%20mi%20cuenta."
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Contactar a Planta StarLife por WhatsApp"
                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white bg-white/80 dark:bg-slate-800/80 hover:bg-white dark:hover:bg-slate-700/80 border border-white/90 dark:border-slate-700/80 shadow-2xs active:scale-[0.98] transition-[transform,background-color,border-color] duration-150 ease-out cursor-pointer group"
                        >
                            <Phone className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-500 transition-colors" />
                            <span className="hidden md:inline">WhatsApp Planta</span>
                        </a>

                        {/* Campana de Notificaciones de Telemetría */}
                        <button
                            type="button"
                            aria-label="Notificaciones del portal"
                            title="Notificaciones activas"
                            className="relative p-2.5 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-white/80 dark:bg-slate-800/80 hover:bg-white dark:hover:bg-slate-700/80 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs transition-all duration-150 active:scale-[0.98] cursor-pointer"
                        >
                            <Bell className="w-4 h-4 stroke-[1.75]" />
                            <span className="absolute top-2 right-2 flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500" />
                            </span>
                        </button>

                        {/* Avatar Circular del Usuario */}
                        <div
                            className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold flex items-center justify-center text-xs border border-white/60 dark:border-slate-700 shadow-2xs shrink-0 select-none"
                            title={usuarioSanitizado.razonSocial}
                        >
                            {usuarioSanitizado.iniciales || 'SM'}
                        </div>
                    </div>
                </header>

                {/* Lienzo Principal con Contraste Nítido y Navegación Fluida */}
                <main className="flex-1 p-4 sm:p-6 lg:p-8 min-h-full relative z-10">
                    <div key={location.pathname} className="relative z-10 animate-content-fade">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    );
}
