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
    PanelLeftOpen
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
        <div className="h-screen w-full bg-[#f4f7fb] flex overflow-hidden font-sans">
            {/* Overlay para móvil (< 1024px) */}
            {sidebarAbiertoMovil && (
                <div
                    onClick={() => setSidebarAbiertoMovil(false)}
                    className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 lg:hidden transition-opacity"
                    aria-hidden="true"
                />
            )}

            {/* Sidebar Luminous B2B Corporativo (Light Clean Slate) */}
            <aside
                className={`fixed lg:static inset-y-0 left-0 z-50 lg:z-auto h-full bg-[#fbfcfd] text-slate-700 border-r border-slate-200/80 shadow-[1px_0_12px_rgba(15,23,42,0.02)] flex flex-col justify-between transition-[width,transform] duration-200 ease-out select-none shrink-0 overflow-hidden ${
                    sidebarAbiertoMovil ? 'translate-x-0 w-64 shadow-xl' : '-translate-x-full lg:translate-x-0'
                } ${sidebarColapsado ? 'lg:w-20' : 'lg:w-64'}`}
            >
                {/* Parte Superior del Sidebar */}
                <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
                    {/* Header del Sidebar */}
                    <div
                        className={`h-18 sm:h-20 flex items-center border-b border-slate-100 shrink-0 px-3.5 ${
                            sidebarColapsado ? 'lg:justify-center' : 'justify-between'
                        }`}
                    >
                        {/* Botón Logo */}
                        <button
                            onClick={() => navigate('/cliente')}
                            aria-label="Ir a panel principal StarLife"
                            className="flex items-center gap-3 text-left outline-none cursor-pointer group min-w-0 active:scale-[0.98] transition-transform duration-150"
                        >
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-sky-600 text-white flex items-center justify-center shrink-0 shadow-xs group-hover:from-sky-600 group-hover:to-sky-700 transition-all duration-150">
                                <Droplets className="w-5 h-5" />
                            </div>

                            {!sidebarColapsado && (
                                <div className="leading-tight truncate">
                                    <span className="text-lg font-black tracking-tight text-slate-900 block">
                                        Star<span className="text-sky-600">Life</span>
                                    </span>
                                    <span className="inline-flex items-center text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-100 px-1.5 py-0.5 rounded-md uppercase tracking-wider">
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
                                className="hidden lg:flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 active:scale-[0.95] transition-[transform,background-color,color] duration-150 ease-out cursor-pointer"
                            >
                                <PanelLeftClose className="w-4 h-4" />
                            </button>
                        )}

                        {/* Botón Cerrar en móvil */}
                        <button
                            onClick={() => setSidebarAbiertoMovil(false)}
                            aria-label="Cerrar menú de navegación"
                            className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 active:scale-[0.95] transition-[transform,background-color,color] duration-150 ease-out"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Botón para expandir cuando está colapsado en desktop */}
                    {sidebarColapsado && (
                        <div className="hidden lg:flex justify-center pt-3 pb-1">
                            <button
                                onClick={toggleSidebar}
                                aria-label="Expandir barra lateral"
                                title="Expandir barra lateral"
                                className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 active:scale-[0.95] transition-[transform,background-color,color] duration-150 ease-out cursor-pointer"
                            >
                                <PanelLeftOpen className="w-4 h-4" />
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
                                            ? 'bg-white text-slate-900 font-bold border border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.06),0_1px_2px_rgba(15,23,42,0.04)] ring-1 ring-sky-500/10'
                                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 font-medium border border-transparent'
                                    }`}
                                >
                                    <div
                                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all duration-150 ${
                                            isActive
                                                ? 'bg-sky-600 text-white shadow-xs shadow-sky-600/30'
                                                : 'text-slate-400 group-hover:text-slate-700 group-hover:bg-slate-100'
                                        }`}
                                    >
                                        <Icon className="w-4 h-4 shrink-0" />
                                    </div>

                                    {!sidebarColapsado && (
                                        <div className="min-w-0 flex-1 truncate">
                                            <p className={`text-xs sm:text-sm font-bold truncate ${isActive ? 'text-slate-900' : 'text-slate-700 group-hover:text-slate-900'}`}>
                                                {enlace.label}
                                            </p>
                                            <p className={`text-[11px] font-medium truncate ${isActive ? 'text-sky-700' : 'text-slate-400 group-hover:text-slate-500'}`}>
                                                {enlace.description}
                                            </p>
                                        </div>
                                    )}
                                </button>
                            );
                        })}
                    </nav>
                </div>

                {/* Sección Inferior: Usuario y Salida Integrados en Superficie Limpia */}
                <div className="p-3 border-t border-slate-100 space-y-2 shrink-0 bg-white">
                    {/* Perfil del Cliente */}
                    <div
                        className={`flex items-center rounded-xl bg-slate-50/90 border border-slate-200/70 p-2 ${
                            sidebarColapsado ? 'justify-center' : 'gap-3'
                        }`}
                    >
                        <div
                            className="w-9 h-9 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center shrink-0 border border-sky-200/60 font-bold"
                            title={usuarioSanitizado.razonSocial}
                        >
                            {usuarioSanitizado.iniciales ? (
                                <span className="text-xs font-bold">{usuarioSanitizado.iniciales}</span>
                            ) : (
                                <Building2 className="w-4 h-4 text-sky-600" />
                            )}
                        </div>

                        {!sidebarColapsado && (
                            <div className="min-w-0 flex-1 truncate">
                                <p className="text-xs font-bold text-slate-900 truncate">
                                    {usuarioSanitizado.razonSocial}
                                </p>
                                <p className="text-[11px] text-slate-500 font-medium truncate">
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
                        className={`w-full flex items-center rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50/80 active:scale-[0.98] transition-[transform,background-color,color] duration-150 ease-out cursor-pointer text-xs font-semibold ${
                            sidebarColapsado ? 'justify-center p-2.5' : 'gap-2.5 px-3 py-2 text-left'
                        }`}
                    >
                        <LogOut className="w-4 h-4 shrink-0" />
                        {!sidebarColapsado && <span>Cerrar Sesión</span>}
                    </button>
                </div>
            </aside>

            {/* Contenedor Principal: Header + Canvas */}
            <div className="flex-1 min-w-0 flex flex-col h-full overflow-y-auto bg-[#f4f7fb] relative">
                {/* Aura Ambiental Superior Criterio StarLife (Agua Pura) */}
                <div
                    className="fixed top-0 left-0 right-0 h-96 bg-[radial-gradient(ellipse_80%_50%_at_50%_-15%,rgba(14,165,233,0.09),transparent_70%)] pointer-events-none z-0"
                    aria-hidden="true"
                />

                {/* Navbar / Cabecera Superior con Vidrio Esmerilado */}
                <header
                    role="banner"
                    className="sticky top-0 z-20 shrink-0 h-18 sm:h-20 bg-white/80 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between shadow-[0_1px_4px_rgba(15,23,42,0.02)]"
                >
                    <div className="flex items-center gap-3">
                        {/* Botón menú móvil */}
                        <button
                            onClick={() => setSidebarAbiertoMovil(true)}
                            aria-label="Abrir menú de navegación"
                            className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 active:scale-[0.95] transition-[transform,background-color,color] duration-150 ease-out"
                        >
                            <Menu className="w-5 h-5" />
                        </button>

                        <div className="flex items-center gap-3">
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                                        {usuarioSanitizado.razonSocial}
                                    </span>
                                    <span className="text-slate-300 font-normal">/</span>
                                    <span className="text-xs font-medium text-slate-500">
                                        {usuarioSanitizado.distrito || 'Chimbote'}
                                    </span>
                                </div>
                                <p className="text-[11px] text-slate-500 font-medium">
                                    Recepción: <span className="text-slate-700 font-semibold">{usuarioSanitizado.encargado}</span> · RUC {usuarioSanitizado.ruc}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                        {/* Indicador de conexión telemétrica con Planta (Sin píldora pastel) */}
                        <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-md text-[11px] font-medium text-slate-600 bg-slate-50 border border-slate-200/70">
                            <span className="relative flex h-1.5 w-1.5">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                            </span>
                            <span>Ruta Chimbote Activa</span>
                        </div>

                        {/* Botón WhatsApp Planta como Utilidad Secundaria Elegante */}
                        <a
                            href="https://wa.me/51942909367?text=Hola%20StarLife,%20me%20comunico%20desde%20el%20portal%20B2B%20para%20consultas%20de%20mi%20cuenta."
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Contactar a Planta StarLife por WhatsApp"
                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200/90 shadow-2xs active:scale-[0.98] transition-[transform,background-color,border-color] duration-150 ease-out cursor-pointer group"
                        >
                            <Phone className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600 transition-colors" />
                            <span className="hidden md:inline">WhatsApp Planta</span>
                        </a>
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
