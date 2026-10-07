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
    Store,
    Truck,
    Pin
} from 'lucide-react';

export default function LayoutCliente() {
    const navigate = useNavigate();
    const location = useLocation();
    const [sidebarAbiertoMovil, setSidebarAbiertoMovil] = useState(false);

    // Modo fijado: si el cliente quiere que el menú esté SIEMPRE abierto en ancho completo
    const [menuFijado, setMenuFijado] = useState(() => {
        const guardado = localStorage.getItem('starlife_sidebar_fijado');
        return guardado === 'true';
    });

    // Auto-expansión al pasar el mouse por encima
    const [hoverActivo, setHoverActivo] = useState(false);

    // El sidebar se expande si está fijado o si el usuario pasa el cursor por encima
    const estaExpandido = menuFijado || hoverActivo;

    const [usuario, setUsuario] = useState({
        razonSocial: 'Bodega San Martín',
        ruc: '20601234567',
        encargado: 'Carlos Ramírez',
        distrito: 'Chimbote'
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

    const toggleFijarMenu = (e) => {
        e.stopPropagation();
        setMenuFijado((prev) => {
            const nuevo = !prev;
            localStorage.setItem('starlife_sidebar_fijado', String(nuevo));
            return nuevo;
        });
    };

    const handleCerrarSesion = () => {
        localStorage.removeItem('starlife_usuario');
        navigate('/login');
    };

    // Enlaces de navegación con iconos ultra claros
    const enlacesNav = [
        {
            to: '/cliente',
            end: true,
            label: 'Panel Principal',
            description: 'Resumen y cuenta comercial',
            icon: LayoutDashboard
        },
        {
            to: '/cliente/nuevo-pedido',
            end: false,
            label: 'Solicitar Pedido',
            description: 'Bidones de 20L y recargas',
            icon: PlusCircle
        },
        {
            to: '/cliente/historial',
            end: false,
            label: 'Mis Pedidos',
            description: 'En camino y pedidos anteriores',
            icon: Truck
        }
    ];

    // Obtener iniciales para el avatar
    const iniciales = (usuario.razonSocial || 'SM')
        .split(' ')
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();

    return (
        <div className="h-screen w-full bg-[#f4f7fb] flex overflow-hidden font-sans">
            {/* Overlay para móvil */}
            {sidebarAbiertoMovil && (
                <div
                    onClick={() => setSidebarAbiertoMovil(false)}
                    className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-40 lg:hidden"
                />
            )}

            {/* Espaciador del flujo de página (Desktop):
                Cuando no está fijado, mantiene un ancho reservado constante (84px).
                Al pasar el mouse, el menú flota suavemente sobre el lienzo SIN mover ni recalcular la página.
                Si se hace clic en 'Fijar', el espaciador se amplía a 290px de forma fluida.
            */}
            <div
                className={`hidden lg:block shrink-0 transition-[width] duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${
                    menuFijado ? 'w-[290px]' : 'w-[84px]'
                }`}
            />

            {/* Sidebar Lateral Flotante Ultra-Fluido:
                - Sin parpadeos ni desmontaje de DOM: todos los textos permanecen montados y se deslizan con opacidad y ancho CSS.
                - Iconos con posición y tamaño 100% fijos sin saltos verticales ni cambios de flex-direction.
                - Sombra ambiental difuminada y aceleración por GPU.
            */}
            <aside
                onMouseEnter={() => setHoverActivo(true)}
                onMouseLeave={() => setHoverActivo(false)}
                style={{
                    boxShadow: estaExpandido
                        ? '12px 0 35px -5px rgba(15, 23, 42, 0.08), 1px 0 0 0 rgba(226, 232, 240, 0.9)'
                        : '4px 0 16px -4px rgba(15, 23, 42, 0.03), 1px 0 0 0 rgba(226, 232, 240, 0.8)'
                }}
                className={`fixed inset-y-0 left-0 z-40 h-full bg-white flex flex-col justify-between transition-[width,box-shadow] duration-300 ease-[cubic-bezier(0.2,0,0,1)] select-none will-change-[width] overflow-hidden ${
                    sidebarAbiertoMovil ? 'translate-x-0 w-72' : '-translate-x-full lg:translate-x-0'
                } ${estaExpandido ? 'lg:w-[290px]' : 'lg:w-[84px]'}`}
            >
                {/* Parte Superior del Sidebar */}
                <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
                    {/* Header del Sidebar: Logo y Control de Anclaje */}
                    <div className="h-20 flex items-center justify-between px-5 border-b border-slate-100/90 shrink-0">
                        {/* Botón Logo */}
                        <button
                            onClick={() => navigate('/cliente')}
                            className="flex items-center gap-3.5 group text-left cursor-pointer outline-none min-w-0"
                        >
                            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-sky-500 via-cyan-500 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-sky-500/25 group-hover:scale-105 transition-transform duration-200">
                                <Droplets className="w-6 h-6 text-white" />
                            </div>

                            {/* Marca con transición fluida de revelación */}
                            <div
                                className={`leading-tight whitespace-nowrap overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${
                                    estaExpandido
                                        ? 'max-w-[150px] opacity-100 translate-x-0'
                                        : 'max-w-0 opacity-0 -translate-x-3 pointer-events-none'
                                }`}
                            >
                                <span className="text-xl font-black tracking-tight text-slate-900 block">
                                    Star<span className="text-sky-600">Life</span>
                                </span>
                                <div className="flex items-center mt-0.5">
                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200/90 text-[10px] font-black tracking-wider uppercase shadow-2xs">
                                        <span className="w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0"></span>
                                        Portal Clientes
                                    </span>
                                </div>
                            </div>
                        </button>

                        {/* Botón para Fijar el Menú Abierto */}
                        <div
                            className={`hidden lg:flex items-center overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${
                                estaExpandido
                                    ? 'max-w-[80px] opacity-100 scale-100'
                                    : 'max-w-0 opacity-0 scale-75 pointer-events-none'
                            }`}
                        >
                            <button
                                onClick={toggleFijarMenu}
                                aria-label={menuFijado ? 'Desfijar menú' : 'Fijar menú'}
                                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 shadow-2xs ${
                                    menuFijado
                                        ? 'bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-300'
                                        : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100 border border-slate-200'
                                }`}
                            >
                                <Pin
                                    className={`w-3.5 h-3.5 transition-transform ${
                                        menuFijado ? 'fill-sky-600 text-sky-600 -rotate-45' : 'text-slate-500'
                                    }`}
                                />
                                <span className="text-[10px] uppercase font-black tracking-wider">
                                    {menuFijado ? 'Fijo' : 'Fijar'}
                                </span>
                            </button>
                        </div>

                        {/* Botón Cerrar en móvil */}
                        <button
                            onClick={() => setSidebarAbiertoMovil(false)}
                            className="lg:hidden p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Menú de Enlaces — Íconos fijos y textos con revelado suave horizontal */}
                    <nav className="space-y-2 pt-4 px-3.5 pb-2 overflow-y-auto overflow-x-hidden no-scrollbar flex-1">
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
                                    className={`w-full group flex items-center gap-3.5 px-2.5 py-2 rounded-2xl transition-colors duration-150 outline-none cursor-pointer h-[54px] ${
                                        isActive
                                            ? 'bg-sky-50 text-sky-900 border border-sky-300/90 shadow-2xs font-bold'
                                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 border border-transparent font-medium'
                                    }`}
                                >
                                    {/* Icono con contenedor fijo (Nunca cambia de posición) */}
                                    <div
                                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-150 ${
                                            isActive
                                                ? 'bg-sky-600 text-white shadow-xs'
                                                : 'bg-slate-100 text-slate-600 group-hover:bg-sky-50 group-hover:text-sky-700'
                                        }`}
                                    >
                                        <Icon className="w-5 h-5 shrink-0" />
                                    </div>

                                    {/* Texto deslizable sin desmontaje ni saltos */}
                                    <div
                                        className={`min-w-0 flex-1 text-left whitespace-nowrap overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${
                                            estaExpandido
                                                ? 'max-w-[190px] opacity-100 translate-x-0'
                                                : 'max-w-0 opacity-0 -translate-x-3 pointer-events-none'
                                        }`}
                                    >
                                        <p className="text-sm font-bold text-slate-900 truncate leading-tight">
                                            {enlace.label}
                                        </p>
                                        <p className="text-xs text-slate-500 font-normal truncate mt-0.5">
                                            {enlace.description}
                                        </p>
                                    </div>
                                </button>
                            );
                        })}
                    </nav>
                </div>

                {/* Sección Inferior: Usuario y Salida */}
                <div className="p-3.5 border-t border-slate-100/90 space-y-2 shrink-0 overflow-hidden">
                    {/* Tarjeta de Usuario / Negocio */}
                    <div className="flex items-center gap-3 p-1.5 rounded-2xl bg-slate-50/80 border border-slate-200/80 overflow-hidden">
                        <div className="relative w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-100 to-blue-100 text-sky-900 font-bold flex items-center justify-center shrink-0 border border-sky-200">
                            <span className="text-xs font-black">{iniciales}</span>
                            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-white ring-1 ring-emerald-400/40" />
                        </div>

                        {/* Datos del cliente que se revelan suavemente */}
                        <div
                            className={`min-w-0 flex-1 whitespace-nowrap overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${
                                estaExpandido
                                    ? 'max-w-[190px] opacity-100 translate-x-0'
                                    : 'max-w-0 opacity-0 -translate-x-3 pointer-events-none'
                            }`}
                        >
                            <p className="text-xs font-bold text-slate-900 truncate">
                                {usuario.razonSocial || 'Bodega San Martín'}
                            </p>
                            <p className="text-[11px] text-slate-500 font-normal truncate mt-0.5">
                                RUC: {usuario.ruc || '20601234567'}
                            </p>
                        </div>
                    </div>

                    {/* Botón Cerrar Sesión */}
                    <button
                        onClick={handleCerrarSesion}
                        className="w-full flex items-center gap-3.5 px-2.5 py-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors duration-150 cursor-pointer overflow-hidden"
                    >
                        <div className="w-10 h-10 flex items-center justify-center shrink-0">
                            <LogOut className="w-4.5 h-4.5" />
                        </div>
                        <span
                            className={`text-xs font-semibold text-left whitespace-nowrap overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${
                                estaExpandido
                                    ? 'max-w-[190px] opacity-100 translate-x-0'
                                    : 'max-w-0 opacity-0 -translate-x-3 pointer-events-none'
                            }`}
                        >
                            Cerrar Sesión
                        </span>
                    </button>
                </div>
            </aside>

            {/* Contenido Principal con Header */}
            <div className="flex-1 h-full flex flex-col min-w-0 overflow-y-auto">
                {/* Navbar / Cabecera Superior con Elevación y Sombra Suave */}
                <header
                    style={{
                        boxShadow: '0 4px 22px -3px rgba(15, 23, 42, 0.05), 0 1px 4px -1px rgba(15, 23, 42, 0.02)'
                    }}
                    className="sticky top-0 z-30 shrink-0 h-20 bg-white/95 backdrop-blur-md border-b border-slate-200/70 px-4 sm:px-6 lg:px-8 flex items-center justify-between"
                >
                    <div className="flex items-center gap-3.5">
                        {/* Botón para abrir menú en móvil */}
                        <button
                            onClick={() => setSidebarAbiertoMovil(true)}
                            className="lg:hidden p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition"
                        >
                            <Menu className="w-6 h-6" />
                        </button>

                        {/* Saludo y Nombre Comercial */}
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-100 text-sky-600 hidden sm:flex items-center justify-center shrink-0">
                                <Store className="w-5 h-5" />
                            </div>
                            <div>
                                <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
                                    <span>Hola, {usuario.razonSocial || 'Bodega San Martín'}</span>
                                    <span className="hidden sm:inline-block w-2 h-2 rounded-full bg-emerald-500" />
                                </h1>
                                <p className="text-xs text-slate-500 font-normal">
                                    Portal de Pedidos y Abastecimiento de Agua Purificada
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Píldora de Estado B2B */}
                        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50/90 text-emerald-800 border border-emerald-200/90 text-xs font-semibold shadow-2xs">
                            <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                            </span>
                            <span>Cliente Activo / Reparto Chimbote</span>
                        </div>

                        {/* Botón WhatsApp Planta */}
                        <a
                            href="https://wa.me/51942909367?text=Hola%20StarLife,%20me%20comunico%20desde%20el%20portal%20B2B%20para%20consultas%20de%20mi%20cuenta."
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:from-emerald-500 hover:to-teal-500 shadow-md shadow-emerald-600/20 hover:shadow-xl hover:shadow-emerald-600/30 transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0 group"
                        >
                            <Phone className="w-4 h-4 transition-transform group-hover:rotate-12" />
                            <span className="hidden sm:inline">WhatsApp Planta</span>
                        </a>
                    </div>
                </header>

                {/* Lienzo General de Trabajo con Fondo Suave */}
                <main className="flex-1 bg-[#f4f7fb] p-4 sm:p-6 lg:p-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
