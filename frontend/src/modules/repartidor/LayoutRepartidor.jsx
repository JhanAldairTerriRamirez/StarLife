import React, { useState, useMemo } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
    Menu,
    X,
    ChevronRight,
    Truck,
    ClipboardCheck,
    Phone,
    LogOut,
    LogIn,
} from 'lucide-react';
import { Toaster } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import BackgroundOndasAgua from '../../components/ui/BackgroundOndasAgua';
import StatusBadge from '../../components/ui/StatusBadge';
import RelojDigitalHeader from '../planta/components/RelojDigitalHeader';
import { useRutaRepartidor } from './hooks/useRutaRepartidor';
import { obtenerIniciales } from './utils/rutaHelpers';
import { obtenerBadgeRutaConIcono } from './utils/estadoBadges';

const STORAGE_SIDEBAR_KEY = 'starlife_repartidor_sidebar_expandido';
const TELEFONO_CENTRAL = 'tel:943000000';

export default function LayoutRepartidor() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, token, logout } = useAuth();
    const rutaState = useRutaRepartidor();

    const [sidebarAbiertoMovil, setSidebarAbiertoMovil] = useState(false);
    const [menuExpandido, setMenuExpandido] = useState(() => {
        try {
            return localStorage.getItem(STORAGE_SIDEBAR_KEY) === 'true';
        } catch {
            return false;
        }
    });

    const estaExpandido = menuExpandido || sidebarAbiertoMovil;

    const toggleSidebarMenu = (e) => {
        e?.stopPropagation();
        setMenuExpandido((prev) => {
            const nuevo = !prev;
            try {
                localStorage.setItem(STORAGE_SIDEBAR_KEY, String(nuevo));
            } catch {
                // Ignore localStorage failures
            }
            return nuevo;
        });
    };

    const handleCerrarSesion = async () => {
        await logout();
        navigate('/login', { replace: true });
    };

    const rutaActiva = rutaState.rutaActiva;
    const paradasPendientes = rutaActiva?.resumen?.paradasPendientes || 0;
    const estadoBadge = rutaActiva ? obtenerBadgeRutaConIcono(rutaActiva.estadoRuta) : null;
    const esVistaRendicion = location.pathname.startsWith('/reparto/rendicion');

    const nombreUsuario = user?.nombre_completo || rutaActiva?.chofer?.nombreCompleto || 'Chofer StarLife';
    const iniciales = obtenerIniciales(nombreUsuario);
    const placaTexto = rutaActiva?.vehiculo?.placaRodaje
        ? `Unidad ${rutaActiva.vehiculo.placaRodaje}`
        : user?.telefono || 'Reparto Móvil';

    const enlacesNav = useMemo(
        () => [
            {
                to: '/reparto',
                label: 'Ruta del Turno',
                exact: true,
                icon: Truck,
                badgeCount: paradasPendientes,
            },
            {
                to: '/reparto/rendicion',
                label: 'Mi Rendición',
                exact: false,
                icon: ClipboardCheck,
                badgeCount: 0,
            },
        ],
        [paradasPendientes]
    );

    const isRutaActivaPath = (enlace) =>
        enlace.exact ? location.pathname === enlace.to : location.pathname.startsWith(enlace.to);

    const easeSidebar = {
        transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
        transitionDuration: '380ms',
    };

    const labelFadeStyle = (visible) => ({
        transitionProperty: 'opacity',
        transitionDuration: visible ? '240ms' : '110ms',
        transitionDelay: visible ? '70ms' : '0ms',
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
    });

    return (
        <div className="relative min-h-screen lg:h-screen w-full flex overflow-x-hidden lg:overflow-hidden font-sans">
            <BackgroundOndasAgua />
            <Toaster position="top-right" richColors />

            {/* Overlay móvil (<1024px) */}
            {sidebarAbiertoMovil && (
                <div
                    onClick={() => setSidebarAbiertoMovil(false)}
                    className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px] z-40 lg:hidden"
                    aria-hidden="true"
                />
            )}

            {/* Espaciador de flujo en Desktop */}
            <div
                style={easeSidebar}
                className={`hidden lg:block shrink-0 transition-[width] will-change-[width] ${
                    menuExpandido ? 'w-[224px]' : 'w-[88px]'
                }`}
            />

            {/* Sidebar flotante con expansión explícita hacia la derecha (sin hover trap) */}
            <aside
                aria-label="Navegación del módulo de reparto"
                style={easeSidebar}
                className={`fixed top-[14px] bottom-[14px] left-[14px] z-40 transition-[width,transform] will-change-[width] select-none ${
                    sidebarAbiertoMovil
                        ? 'translate-x-0 w-[236px]'
                        : '-translate-x-[120%] lg:translate-x-0'
                } ${menuExpandido ? 'lg:w-[208px]' : 'lg:w-[72px]'}`}
            >
                {/* Pestaña orgánica integrada al borde derecho (Desktop) */}
                <button
                    type="button"
                    onClick={toggleSidebarMenu}
                    aria-label={menuExpandido ? 'Colapsar menú lateral' : 'Expandir menú lateral'}
                    aria-expanded={menuExpandido}
                    title={menuExpandido ? 'Cerrar menú' : 'Abrir menú'}
                    className="hidden lg:flex items-center justify-center group absolute top-[40px] -right-[21px] w-[24px] h-[52px] z-50 cursor-pointer focus:outline-none"
                >
                    <svg
                        viewBox="0 0 24 52"
                        className="absolute inset-0 w-[24px] h-[52px] block overflow-visible pointer-events-none"
                        aria-hidden="true"
                    >
                        <path
                            d="M 2.8 7 C 7.5 14, 21.8 16.5, 21.8 26.5 C 21.8 36.5, 7.5 39, 2.8 46"
                            fill="none"
                            stroke="rgba(15, 23, 42, 0.045)"
                            strokeWidth="2"
                        />
                        <path
                            d="M 0 0 L 2.5 0 C 2.5 11, 21.5 14.5, 21.5 26 C 21.5 37.5, 2.5 41, 2.5 52 L 0 52 Z"
                            className="fill-white transition-colors duration-150 group-hover:fill-[#f8fbff]"
                        />
                        <path
                            d="M 2.5 0 C 2.5 11, 21.5 14.5, 21.5 26 C 21.5 37.5, 2.5 41, 2.5 52"
                            fill="none"
                            stroke="rgba(226, 232, 240, 0.85)"
                            strokeWidth="1"
                            className="transition-colors duration-150 group-hover:stroke-[#bfdbfe]"
                        />
                    </svg>
                    <ChevronRight
                        style={{ transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
                        className={`relative z-10 ml-[3px] size-[13px] stroke-[2.25] text-[#64748b] group-hover:text-[#0369a1] transition-transform duration-300 ${
                            menuExpandido ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                    />
                </button>

                <div
                    style={easeSidebar}
                    className={`w-full h-full bg-white border border-[rgba(226,232,240,0.85)] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] flex flex-col justify-between overflow-hidden transition-[border-radius] rounded-[24px] ${
                        menuExpandido ? 'lg:rounded-[24px]' : 'lg:rounded-[36px]'
                    }`}
                >
                    <div className="flex flex-col flex-1 min-h-0">
                        {/* Cabecera Perfil Chofer */}
                        <div className="h-[64px] flex items-center justify-between px-[16px] shrink-0 bg-white">
                            <div className="flex items-center gap-[10px] min-w-0">
                                <div className="size-[40px] rounded-full bg-[#e0f2fe] border-2 border-white shadow-[0px_1px_1px_0px_rgba(0,0,0,0.05)] flex items-center justify-center font-bold text-[12px] leading-[16px] text-[#075985] shrink-0">
                                    {iniciales}
                                </div>
                                <div
                                    style={labelFadeStyle(estaExpandido)}
                                    className={`min-w-0 leading-[18px] overflow-hidden whitespace-nowrap ${
                                        estaExpandido ? 'opacity-100' : 'opacity-0 pointer-events-none'
                                    }`}
                                >
                                    <p className="text-[13px] font-semibold text-[#0f172a] truncate max-w-[125px]">
                                        {nombreUsuario}
                                    </p>
                                    <p className="text-[12px] font-normal text-[#64748b] truncate max-w-[125px]">
                                        {placaTexto}
                                    </p>
                                </div>
                            </div>

                            {sidebarAbiertoMovil && (
                                <button
                                    type="button"
                                    onClick={() => setSidebarAbiertoMovil(false)}
                                    className="lg:hidden p-1.5 rounded-full text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition shrink-0"
                                    aria-label="Cerrar menú móvil"
                                >
                                    <X className="size-[16px]" />
                                </button>
                            )}
                        </div>

                        {/* Navegación principal (solo 2 vistas necesarias + Central Planta) */}
                        <nav className="flex-1 overflow-y-auto overflow-x-hidden px-[12px] pt-[12px] pb-[8px] flex flex-col justify-between min-h-0">
                            <div className="flex flex-col gap-[8px]">
                                {enlacesNav.map((enlace) => {
                                    const Icon = enlace.icon;
                                    const isActive = isRutaActivaPath(enlace);
                                    return (
                                        <button
                                            key={enlace.to}
                                            type="button"
                                            onClick={() => {
                                                navigate(enlace.to);
                                                setSidebarAbiertoMovil(false);
                                            }}
                                            title={!estaExpandido ? enlace.label : undefined}
                                            className={`group flex items-center justify-start w-full h-[44px] px-[14px] gap-[10px] rounded-[999px] transition-colors duration-150 outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-sky-700 ${
                                                isActive
                                                    ? 'bg-[rgba(239,246,255,0.9)] border border-[rgba(219,234,254,0.6)] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)]'
                                                    : 'border border-transparent hover:bg-slate-100/70'
                                            }`}
                                        >
                                            <div className="relative flex items-center justify-center shrink-0 size-[20px]">
                                                <Icon
                                                    className={`size-[17px] shrink-0 ${
                                                        isActive ? 'text-[#0369a1]' : 'text-[#64748b]'
                                                    }`}
                                                    aria-hidden="true"
                                                />
                                                {enlace.badgeCount > 0 && (
                                                    <span
                                                        className="absolute left-[11px] top-[-6px] min-w-[17px] size-[17px] px-[4px] bg-[#0369a1] text-white text-[10px] leading-[15px] font-bold rounded-full flex items-center justify-center shadow-[0px_0px_0px_2px_white] tabular-nums"
                                                        title={`${enlace.badgeCount} paradas pendientes`}
                                                    >
                                                        {enlace.badgeCount}
                                                    </span>
                                                )}
                                            </div>
                                            <span
                                                style={labelFadeStyle(estaExpandido)}
                                                className={`text-[14px] leading-[20px] whitespace-nowrap ${
                                                    estaExpandido ? 'opacity-100' : 'opacity-0 pointer-events-none'
                                                } ${isActive ? 'font-semibold text-[#0369a1]' : 'font-medium text-[#475569]'}`}
                                            >
                                                {enlace.label}
                                            </span>
                                        </button>
                                    );
                                })}

                                <div className="flex items-center justify-start px-[8px] py-[8px]">
                                    <div className="bg-[#e2e8f0] h-px w-full" />
                                </div>

                                <a
                                    href={TELEFONO_CENTRAL}
                                    onClick={() => setSidebarAbiertoMovil(false)}
                                    title={!estaExpandido ? 'Llamar a Central de Planta' : undefined}
                                    className="group flex items-center justify-start w-full h-[44px] px-[14px] gap-[10px] rounded-[999px] border border-transparent hover:bg-slate-100/70 transition-colors duration-150 outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-sky-700"
                                >
                                    <div className="flex items-center justify-center shrink-0 size-[20px]">
                                        <Phone className="size-[16px] text-[#64748b]" aria-hidden="true" />
                                    </div>
                                    <span
                                        style={labelFadeStyle(estaExpandido)}
                                        className={`text-[14px] leading-[20px] font-medium text-[#475569] whitespace-nowrap ${
                                            estaExpandido ? 'opacity-100' : 'opacity-0 pointer-events-none'
                                        }`}
                                    >
                                        Central Planta
                                    </span>
                                </a>
                            </div>
                        </nav>
                    </div>

                    {/* Pie: Sesión */}
                    <div className="shrink-0 bg-white border-t border-[rgba(241,245,249,0.9)] px-[12px] py-[12px] flex items-center">
                        {token ? (
                            <button
                                type="button"
                                onClick={handleCerrarSesion}
                                title={!estaExpandido ? 'Cerrar Sesión' : undefined}
                                aria-label="Cerrar Sesión"
                                className="flex items-center justify-start w-full h-[40px] px-[14px] gap-[10px] rounded-[999px] text-slate-600 hover:text-rose-700 hover:bg-rose-50 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
                            >
                                <div className="flex items-center justify-center shrink-0 size-[20px]">
                                    <LogOut className="size-[16px] shrink-0" aria-hidden="true" />
                                </div>
                                <span
                                    style={labelFadeStyle(estaExpandido)}
                                    className={`text-[13px] leading-[18px] font-semibold whitespace-nowrap ${
                                        estaExpandido ? 'opacity-100' : 'opacity-0 pointer-events-none'
                                    }`}
                                >
                                    Cerrar Sesión
                                </span>
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={() => navigate('/login')}
                                title={!estaExpandido ? 'Iniciar Sesión' : undefined}
                                aria-label="Iniciar Sesión"
                                className="flex items-center justify-start w-full h-[40px] px-[14px] gap-[10px] rounded-[999px] text-slate-600 hover:text-[#0369a1] hover:bg-sky-50 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
                            >
                                <div className="flex items-center justify-center shrink-0 size-[20px]">
                                    <LogIn className="size-[16px] shrink-0" aria-hidden="true" />
                                </div>
                                <span
                                    style={labelFadeStyle(estaExpandido)}
                                    className={`text-[13px] leading-[18px] font-semibold whitespace-nowrap ${
                                        estaExpandido ? 'opacity-100' : 'opacity-0 pointer-events-none'
                                    }`}
                                >
                                    Iniciar Sesión
                                </span>
                            </button>
                        )}
                    </div>
                </div>
            </aside>

            {/* Contenido Principal */}
            <div className="flex-1 min-h-screen lg:h-full flex flex-col min-w-0 lg:overflow-y-auto relative z-10">
                {/* Header Persistente */}
                <header className="shrink-0 pt-[14px] pb-[10px] px-4 sm:px-6 lg:px-[32px] bg-transparent w-full flex justify-center">
                    <div className="w-full max-w-[1280px] flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                            <button
                                type="button"
                                onClick={() => setSidebarAbiertoMovil(true)}
                                className="lg:hidden p-2 rounded-[8px] text-slate-600 hover:text-slate-900 bg-white border border-slate-200/80 shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] transition cursor-pointer shrink-0"
                                aria-label="Abrir menú de navegación"
                            >
                                <Menu className="w-5 h-5" />
                            </button>

                            <div className="flex items-center gap-[12px] px-[14px] py-[8px] rounded-[16px] bg-white border border-[rgba(226,232,240,0.8)] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] min-w-0">
                                <div className="size-[32px] rounded-[8px] bg-[#f0f9ff] border border-[#e0f2fe] hidden sm:flex items-center justify-center shrink-0">
                                    <Truck className="size-[16px] text-[#0369a1]" aria-hidden="true" />
                                </div>
                                <div className="min-w-0">
                                    <h1 className="text-[14px] leading-[20px] font-bold text-[#0f172a] tracking-[-0.35px] flex items-center gap-[6px] font-heading whitespace-nowrap">
                                        <span>{esVistaRendicion ? 'Mi Rendición · StarLife' : 'Ruta del Turno · StarLife'}</span>
                                    </h1>
                                    <p className="text-xs leading-[16.5px] text-[#64748b] font-normal truncate">
                                        <span className="lg:hidden">{nombreUsuario} · </span>
                                        <span>{placaTexto}</span>
                                        {rutaActiva?.codigoRuta ? ` · ${rutaActiva.codigoRuta}` : ''}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-[10px] shrink-0">
                            {estadoBadge && (
                                <StatusBadge variant={estadoBadge.variant} icon={estadoBadge.icon}>
                                    {estadoBadge.label}
                                </StatusBadge>
                            )}
                            <RelojDigitalHeader />
                        </div>
                    </div>
                </header>

                {/* Lienzo Principal (espacio extra inferior en móvil para barra rápida) */}
                <main className="flex-1 bg-transparent px-4 sm:px-6 lg:px-[32px] pb-[88px] lg:pb-[48px] pt-[12px] min-w-0 flex flex-col items-center">
                    <div className="w-full max-w-[1280px]">
                        <Outlet context={rutaState} />
                    </div>
                </main>
            </div>

            {/* Navegación rápida inferior en móvil/tablet (<1024px) para operar con una sola mano */}
            <nav
                aria-label="Navegación móvil de reparto"
                className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-2 flex items-center justify-around gap-2 shadow-[0_-4px_16px_rgba(15,23,42,0.06)]"
            >
                {enlacesNav.map((enlace) => {
                    const Icon = enlace.icon;
                    const isActive = isRutaActivaPath(enlace);
                    return (
                        <button
                            key={enlace.to}
                            type="button"
                            onClick={() => navigate(enlace.to)}
                            className={`flex-1 flex items-center justify-center gap-2 min-h-[44px] px-3 rounded-[10px] text-xs font-semibold transition-colors cursor-pointer ${
                                isActive
                                    ? 'bg-[#eff6ff] text-[#0369a1] border border-[#bfdbfe]'
                                    : 'text-slate-600 hover:bg-slate-50 border border-transparent'
                            }`}
                        >
                            <Icon className="size-[16px] shrink-0" aria-hidden="true" />
                            <span>{enlace.label}</span>
                            {enlace.badgeCount > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full bg-[#0369a1] text-white text-[10px] font-bold tabular-nums">
                                    {enlace.badgeCount}
                                </span>
                            )}
                        </button>
                    );
                })}
            </nav>
        </div>
    );
}
