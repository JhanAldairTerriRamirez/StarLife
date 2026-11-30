import React, { useState, useEffect, useRef } from 'react';
import { Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import {
    LayoutDashboard,
    PlusCircle,
    Truck,
    LogOut,
    Phone,
    Menu,
    X,
    Sun,
    Moon,
    Bell,
    ChevronDown
} from 'lucide-react';
import { sanitizarUsuario } from '../../utils/clienteUtils';
import { useAuth } from '../../context/AuthContext';
import { ClienteDataProvider, useClienteData } from '../../context/ClienteDataContext';

function LayoutClienteContenido() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, logout } = useAuth();
    const clienteData = useClienteData();
    const prefetchRuta = (ruta) => clienteData?.prefetchPorRuta?.(ruta);

    // Estados de navegación móvil y menús desplegables
    const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);
    const [perfilAbierto, setPerfilAbierto] = useState(false);
    const [notificacionesAbiertas, setNotificacionesAbiertas] = useState(false);

    const perfilRef = useRef(null);
    const notifRef = useRef(null);

    // Modo Claro / Oscuro persistido en localStorage (default claro corporativo)
    const [esModoOscuro, setEsModoOscuro] = useState(() => {
        if (typeof window !== 'undefined') {
            const guardado = localStorage.getItem('starlife_theme');
            return guardado === 'dark';
        }
        return false;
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
        setEsModoOscuro((prev) => !prev);
    };

    // Cierre de dropdowns al hacer clic fuera
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (perfilRef.current && !perfilRef.current.contains(event.target)) {
                setPerfilAbierto(false);
            }
            if (notifRef.current && !notifRef.current.contains(event.target)) {
                setNotificacionesAbiertas(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Cierre accesible con tecla Escape
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                setPerfilAbierto(false);
                setNotificacionesAbiertas(false);
                setMenuMovilAbierto(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const handleCerrarSesion = async () => {
        await logout();
        navigate('/login');
    };

    const usuarioSanitizado = sanitizarUsuario(user);

    // Enlaces de navegación horizontal principal
    const enlacesNav = [
        {
            to: '/cliente',
            end: true,
            label: 'Inicio',
            icon: LayoutDashboard
        },
        {
            to: '/cliente/nuevo-pedido',
            end: false,
            label: 'Solicitar pedido',
            icon: PlusCircle
        },
        {
            to: '/cliente/historial',
            end: false,
            label: 'Mis pedidos',
            icon: Truck
        }
    ];

    return (
        <div className="min-h-screen w-full flex flex-col bg-slate-50 dark:bg-[#0B132B] text-slate-800 dark:text-slate-100 font-sans antialiased transition-colors duration-150">
            {/* ============================================================== */}
            {/* ENCABEZADO GLOBAL CONTINUO CON NAVEGACIÓN HORIZONTAL            */}
            {/* ============================================================== */}
            <header
                role="banner"
                className="sticky top-0 z-40 w-full h-16 sm:h-18 bg-[var(--superficie)] border-b border-[var(--borde)] shadow-none transition-colors duration-150"
            >
                <div className="w-full max-w-[1200px] mx-auto h-full px-4 sm:px-6 md:px-8 flex lg:grid lg:grid-cols-3 items-center justify-between">
                    {/* ZONA 1 (IZQUIERDA): Logotipo oficial de StarLife */}
                    <div className="flex items-center justify-start">
                        {/* Botón de menú para móvil (< lg) */}
                        <button
                            type="button"
                            onClick={() => setMenuMovilAbierto(!menuMovilAbierto)}
                            aria-label={menuMovilAbierto ? "Cerrar menú de navegación" : "Abrir menú de navegación"}
                            className="lg:hidden p-2 mr-2 rounded-lg text-[var(--texto-secundario)] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                            {menuMovilAbierto ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                        </button>

                        {/* Logotipo oficial de StarLife — Proporción reducida elegante y armónica */}
                        <Link
                            to="/cliente"
                            aria-label="Ir al inicio de StarLife B2B"
                            className="flex items-center outline-none focus-visible:ring-2 focus-visible:ring-[var(--azul-marca)] rounded-lg shrink-0"
                        >
                            <img
                                src="/starlife-logo.webp"
                                alt="Agua StarLife"
                                className="h-7 sm:h-8 lg:h-8.5 max-h-9 w-auto object-contain object-left transition-transform duration-150 hover:opacity-95"
                            />
                        </Link>
                    </div>

                    {/* ZONA 2 (CENTRO): Navegación centrada matemáticamente en el espacio disponible */}
                    <nav className="hidden lg:flex items-center justify-center gap-2 h-full" aria-label="Navegación principal">
                        {enlacesNav.map((enlace) => {
                            const isActive = enlace.end
                                ? location.pathname === enlace.to
                                : location.pathname.startsWith(enlace.to);

                            return (
                                <Link
                                    key={enlace.to}
                                    to={enlace.to}
                                    onMouseEnter={() => prefetchRuta(enlace.to)}
                                    onFocus={() => prefetchRuta(enlace.to)}
                                    onTouchStart={() => prefetchRuta(enlace.to)}
                                    className={`relative h-full flex items-center px-4 text-sm transition-colors ${isActive
                                            ? 'text-[var(--azul-marca)] font-bold'
                                            : 'text-[var(--texto-secundario)] hover:text-[var(--texto)] font-medium'
                                        }`}
                                >
                                    <span>{enlace.label}</span>
                                    {/* Indicador inferior sutil para el enlace activo */}
                                    {isActive && (
                                        <span
                                            className="absolute bottom-0 left-3 right-3 h-0.5 bg-[var(--azul-marca)] rounded-full"
                                            aria-hidden="true"
                                        />
                                    )}
                                </Link>
                            );
                        })}
                    </nav>

                    {/* ZONA 3 (DERECHA): Notificaciones y Menú de Perfil alineados al borde derecho */}
                    <div className="flex items-center justify-end gap-4">
                        {/* Notificaciones desplegables */}
                        <div className="relative" ref={notifRef}>
                            <button
                                type="button"
                                onClick={() => setNotificacionesAbiertas(!notificacionesAbiertas)}
                                aria-label="Notificaciones del portal"
                                title="Notificaciones"
                                className="relative w-9 h-9 flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 transition-colors cursor-pointer"
                            >
                                <Bell className="w-4 h-4 stroke-[1.8]" />
                                {/* Dot solo si hay notificaciones reales — por ahora estático con datos mock */}
                            </button>

                            {/* Panel flotante de notificaciones */}
                            {notificacionesAbiertas && (
                                <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg py-3 z-50 text-xs">
                                    <div className="px-4 pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                                        <span className="font-semibold text-slate-800 dark:text-slate-200">Notificaciones</span>
                                        <span className="text-[11px] text-[#087FB9] dark:text-sky-400 font-medium">StarLife B2B</span>
                                    </div>
                                    <div className="p-3 space-y-2">
                                        <div className="p-2.5 rounded-lg bg-sky-50/60 dark:bg-sky-950/30 border border-sky-100 dark:border-sky-900/40">
                                            <p className="font-semibold text-slate-800 dark:text-slate-200">Pedido #SL-7010 registrado</p>
                                            <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">En proceso de validación en planta.</p>
                                        </div>
                                        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                                            <p className="font-semibold text-slate-800 dark:text-slate-200">Ruta Chimbote Activa</p>
                                            <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">Turno regular en reparto sin incidencias.</p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Menú de Perfil / Cuenta del Cliente */}
                        <div className="relative" ref={perfilRef}>
                            <button
                                type="button"
                                onClick={() => setPerfilAbierto(!perfilAbierto)}
                                aria-label="Menú de cuenta y perfil"
                                aria-expanded={perfilAbierto}
                                className="flex items-center gap-2 p-1.5 pr-0 sm:pl-3 sm:pr-0 sm:py-2 rounded-xl hover:bg-slate-100/80 dark:hover:bg-slate-800/80 border border-transparent hover:border-slate-200/80 dark:hover:border-slate-700 transition-colors cursor-pointer"
                            >
                                <div className="w-9 h-9 rounded-full bg-[#152C40] text-white font-bold flex items-center justify-center text-xs select-none shrink-0 shadow-2xs">
                                    {usuarioSanitizado.iniciales || 'CL'}
                                </div>
                                <div className="hidden sm:flex flex-col text-left min-w-0 max-w-[160px]">
                                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate leading-tight">
                                        {usuarioSanitizado.razonSocial}
                                    </span>
                                </div>
                                <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-slate-400" />
                            </button>

                            {/* Dropdown de Perfil y Configuración */}
                            {perfilAbierto && (
                                <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg p-2 z-50 text-xs">
                                    {/* Cabecera del usuario */}
                                    <div className="px-3 py-2.5 border-b border-slate-100 dark:border-slate-800">
                                        <p className="font-bold text-slate-900 dark:text-white truncate">
                                            {usuarioSanitizado.razonSocial}
                                        </p>
                                        {usuarioSanitizado.ruc && (
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                                RUC: {usuarioSanitizado.ruc}
                                            </p>
                                        )}
                                        <p className="text-[11px] text-slate-400 dark:text-slate-500">
                                            Recepción: {usuarioSanitizado.encargado} {usuarioSanitizado.distrito ? `· ${usuarioSanitizado.distrito}` : ''}
                                        </p>
                                    </div>

                                    {/* Opciones */}
                                    <div className="py-1.5 space-y-1">
                                        {/* Alternar Tema */}
                                        <button
                                            type="button"
                                            onClick={toggleModo}
                                            className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                        >
                                            <span className="flex items-center gap-2">
                                                {esModoOscuro ? (
                                                    <Sun className="w-3.5 h-3.5 text-amber-500" />
                                                ) : (
                                                    <Moon className="w-3.5 h-3.5 text-sky-400" />
                                                )}
                                                <span>{esModoOscuro ? 'Tema claro' : 'Tema oscuro'}</span>
                                            </span>
                                            <span className="text-[10px] uppercase font-semibold text-slate-400">
                                                {esModoOscuro ? 'Oscuro' : 'Claro'}
                                            </span>
                                        </button>

                                        {/* WhatsApp Planta */}
                                        <a
                                            href="https://wa.me/51942909367?text=Hola%20StarLife,%20me%20comunico%20desde%20el%20portal%20B2B%20para%20consultas%20de%20mi%20cuenta."
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                        >
                                            <Phone className="w-3.5 h-3.5 text-emerald-600" />
                                            <span>WhatsApp Planta (942 909 367)</span>
                                        </a>
                                    </div>

                                    {/* Cierre de sesión */}
                                    <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800">
                                        <button
                                            type="button"
                                            onClick={handleCerrarSesion}
                                            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors font-medium text-left"
                                        >
                                            <LogOut className="w-3.5 h-3.5" />
                                            <span>Cerrar sesión</span>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* MENÚ MÓVIL DESPLEGABLE (< lg) */}
                {menuMovilAbierto && (
                    <div className="lg:hidden absolute top-16 left-0 right-0 bg-white dark:bg-[#0F172A] border-b border-slate-200 dark:border-slate-800 shadow-xl p-4 space-y-3 z-50">
                        <nav className="space-y-1">
                            {enlacesNav.map((enlace) => {
                                const isActive = enlace.end
                                    ? location.pathname === enlace.to
                                    : location.pathname.startsWith(enlace.to);

                                return (
                                    <Link
                                        key={enlace.to}
                                        to={enlace.to}
                                        onMouseEnter={() => prefetchRuta(enlace.to)}
                                        onFocus={() => prefetchRuta(enlace.to)}
                                        onTouchStart={() => prefetchRuta(enlace.to)}
                                        onClick={() => setMenuMovilAbierto(false)}
                                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive
                                                ? 'bg-sky-50 dark:bg-sky-950/50 text-[#087FB9] dark:text-sky-300 font-semibold'
                                                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                                            }`}
                                    >
                                        <enlace.icon className="w-4 h-4" />
                                        <span>{enlace.label}</span>
                                    </Link>
                                );
                            })}
                        </nav>

                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                            <div>
                                <p className="font-bold text-slate-800 dark:text-slate-200">{usuarioSanitizado.razonSocial}</p>
                                {usuarioSanitizado.ruc && <p>RUC: {usuarioSanitizado.ruc}</p>}
                            </div>
                            <button
                                type="button"
                                onClick={handleCerrarSesion}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-rose-600 bg-rose-50 dark:bg-rose-950/40 font-medium"
                            >
                                <LogOut className="w-3.5 h-3.5" />
                                <span>Salir</span>
                            </button>
                        </div>
                    </div>
                )}
            </header>

            {/* ============================================================== */}
            {/* ÁREA DE CONTENIDO PRINCIPAL (Sin barra lateral, contenedor unificado) */}
            {/* ============================================================== */}
            <main className={`flex-1 w-full flex flex-col ${location.pathname === '/cliente' || location.pathname === '/cliente/' ? '' : 'max-w-[1200px] mx-auto px-4 sm:px-6 md:px-8 py-7 sm:py-9'}`}>
                <Outlet />
            </main>
        </div>
    );
}

export default function LayoutCliente() {
    return (
        <ClienteDataProvider>
            <LayoutClienteContenido />
        </ClienteDataProvider>
    );
}
