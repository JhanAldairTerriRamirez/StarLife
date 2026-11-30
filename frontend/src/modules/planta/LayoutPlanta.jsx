import React, { useState, useEffect, useMemo } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Menu, ChevronRight, X, LogOut, LogIn } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import RelojDigitalHeader from './components/RelojDigitalHeader';
import BackgroundOndasAgua from '../../components/ui/BackgroundOndasAgua';
import { obtenerPedidos, esPedidoResuelto } from '../../utils/mockPedidos';
import { FIGMA_ICONS } from '../../assets/figma';
import { useAuth } from '../../context/AuthContext';
import { getPagosDigitalesApi, getTurnoActivoApi } from '../../api/caja.api';

function obtenerInicialesNombre(nombre = '') {
    const partes = String(nombre).trim().split(/\s+/).filter(Boolean);
    if (partes.length === 0) return 'SP';
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

export default function LayoutPlanta() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, token, logout } = useAuth();
    const [sidebarAbiertoMovil, setSidebarAbiertoMovil] = useState(false);

    const rolUsuario = user?.rol?.nombre_rol || user?.rol || '';
    const nombreOperador = user?.nombre_completo || 'Planta Central';
    const inicialesOperador = token ? obtenerInicialesNombre(nombreOperador) : 'SP';

    const [menuExpandido, setMenuExpandido] = useState(() => {
        try {
            return localStorage.getItem('starlife_planta_sidebar_fijado') === 'true';
        } catch {
            return false;
        }
    });

    const estaExpandido = menuExpandido || sidebarAbiertoMovil;

    const [pedidos, setPedidos] = useState(() => (token ? [] : obtenerPedidos()));
    const [yapePendientesReal, setYapePendientesReal] = useState(0);
    const [turnoActivo, setTurnoActivo] = useState(() => {
        if (token) return null;
        try {
            const data = localStorage.getItem('starlife_caja_turno_activo');
            return data ? JSON.parse(data) : { estado: 'ABIERTO' };
        } catch {
            return { estado: 'ABIERTO' };
        }
    });

    useEffect(() => {
        if (token) {
            let activo = true;
            const sincronizarPlanta = async () => {
                try {
                    const [resPagos, resTurno] = await Promise.all([
                        getPagosDigitalesApi(token).catch(() => null),
                        getTurnoActivoApi(token).catch(() => null),
                    ]);
                    if (!activo) return;
                    if (Array.isArray(resPagos?.pendientes)) {
                        setYapePendientesReal(resPagos.pendientes.length);
                    }
                    if (resTurno?.turno) {
                        setTurnoActivo({ estado: resTurno.turno.estado || 'CERRADO' });
                    } else if (resTurno) {
                        setTurnoActivo({ estado: 'CERRADO' });
                    }
                } catch {
                    // Silencioso en sidebar; Caja muestra errores detallados
                }
            };

            sincronizarPlanta();
            const interval = setInterval(sincronizarPlanta, 30000);
            window.addEventListener('starlife_caja_digitales_actualizados', sincronizarPlanta);
            window.addEventListener('starlife_caja_updated', sincronizarPlanta);
            return () => {
                activo = false;
                clearInterval(interval);
                window.removeEventListener('starlife_caja_digitales_actualizados', sincronizarPlanta);
                window.removeEventListener('starlife_caja_updated', sincronizarPlanta);
            };
        }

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
    }, [token]);

    const yapePendientes = useMemo(() => {
        if (token) return yapePendientesReal;
        return pedidos.filter(
            (p) => p.metodoPago === 'Yape / Transferencia' && !esPedidoResuelto(p)
        ).length;
    }, [pedidos, token, yapePendientesReal]);

    const toggleSidebarMenu = (e) => {
        e?.stopPropagation();
        setMenuExpandido((prev) => {
            const nuevo = !prev;
            try {
                localStorage.setItem('starlife_planta_sidebar_fijado', String(nuevo));
            } catch {
                // Ignore localStorage errors
            }
            return nuevo;
        });
    };

    const grupoOperaciones = useMemo(() => {
        const items = [
            {
                to: '/planta/caja',
                label: 'Caja',
                iconIdle: FIGMA_ICONS.cajaIdle,
                iconActive: FIGMA_ICONS.cajaActive,
                badgeCount: yapePendientes,
            },
        ];

        // Despacho e Inventario requieren ADMINISTRADOR o SUPERVISOR_PLANTA según backend
        if (rolUsuario !== 'CAJERO') {
            items.push(
                {
                    to: '/planta/despacho',
                    label: 'Despacho',
                    iconIdle: FIGMA_ICONS.despachoIdle,
                    iconActive: FIGMA_ICONS.despachoActive,
                    badgeCount: 0,
                },
                {
                    to: '/planta/inventario',
                    label: 'Inventario',
                    iconIdle: FIGMA_ICONS.inventarioIdle,
                    iconActive: FIGMA_ICONS.inventarioActive,
                    badgeCount: 0,
                }
            );
        }

        return items;
    }, [yapePendientes, rolUsuario]);

    const grupoGestion = useMemo(
        () => [
            {
                to: '/planta/clientes',
                label: 'Clientes',
                iconIdle: FIGMA_ICONS.clientesIdle,
                iconActive: FIGMA_ICONS.clientesActive,
                badgeCount: 0,
            },
            {
                to: '/planta/reportes',
                label: 'Reportes',
                iconIdle: FIGMA_ICONS.reportesIdle,
                iconActive: FIGMA_ICONS.reportesActive,
                badgeCount: 0,
            },
            {
                to: '/planta/configuracion',
                label: 'Configuración',
                iconIdle: FIGMA_ICONS.configIdle,
                iconActive: FIGMA_ICONS.configActive,
                badgeCount: 0,
            },
        ],
        []
    );

    const isTurnoAbierto = turnoActivo?.estado === 'ABIERTO';

    const renderNavItem = (enlace) => {
        const isActive = location.pathname.startsWith(enlace.to);
        const iconSrc = isActive ? enlace.iconActive : enlace.iconIdle;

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
                    <img src={iconSrc} alt="" className="size-[16px] shrink-0" aria-hidden="true" />
                    {enlace.badgeCount > 0 && (
                        <span
                            className="absolute left-[11px] top-[-6px] min-w-[17px] size-[17px] px-[4px] bg-[#2563eb] text-white text-[10px] leading-[15px] font-bold rounded-[9999px] flex items-center justify-center shadow-[0px_0px_0px_2px_white,0px_1px_2px_0px_rgba(0,0,0,0.05)] tabular-nums"
                            title={`${enlace.badgeCount} comprobantes pendientes`}
                        >
                            {enlace.badgeCount}
                        </span>
                    )}
                </div>

                <span
                    style={{
                        transitionProperty: 'opacity',
                        transitionDuration: estaExpandido ? '240ms' : '110ms',
                        transitionDelay: estaExpandido ? '70ms' : '0ms',
                        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                    className={`text-[14px] leading-[20px] whitespace-nowrap ${
                        estaExpandido ? 'opacity-100' : 'opacity-0 pointer-events-none'
                    } ${isActive ? 'font-semibold text-[#0369a1]' : 'font-medium text-[#475569]'}`}
                >
                    {enlace.label}
                </span>
            </button>
        );
    };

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

            {/* Espaciador del flujo de página en Desktop (88px colapsado / 208px expandido) */}
            <div
                style={easeSidebar}
                className={`hidden lg:block shrink-0 transition-[width] will-change-[width] ${
                    menuExpandido ? 'w-[208px]' : 'w-[88px]'
                }`}
            />

            {/* Sidebar Lateral Flotante: expande exclusivamente hacia la derecha con pestaña orgánica integrada */}
            <aside
                aria-label="Navegación principal de planta"
                style={easeSidebar}
                className={`fixed top-[14px] bottom-[14px] left-[14px] z-40 transition-[width,transform] will-change-[width] select-none ${
                    sidebarAbiertoMovil
                        ? 'translate-x-0 w-[220px]'
                        : '-translate-x-[120%] lg:translate-x-0'
                } ${menuExpandido ? 'lg:w-[192px]' : 'lg:w-[72px]'}`}
            >
                {/* Pestaña curva orgánica integrada al borde derecho del Sidebar (Desktop) */}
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

                {/* Superficie visual del Sidebar con clipping horizontal fluido */}
                <div
                    style={easeSidebar}
                    className={`w-full h-full bg-white border border-[rgba(226,232,240,0.85)] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] flex flex-col justify-between overflow-hidden transition-[border-radius] rounded-[24px] ${
                        menuExpandido ? 'lg:rounded-[24px]' : 'lg:rounded-[36px]'
                    }`}
                >
                    {/* Parte superior: SP + Navegación */}
                    <div className="flex flex-col flex-1 min-h-0">
                        {/* 1. Cabecera Avatar Operador / Planta */}
                        <div className="h-[64px] flex items-center justify-between px-[16px] shrink-0 bg-white">
                            <div className="flex items-center gap-[10px] min-w-0">
                                <div
                                    title={token ? `${nombreOperador} (${rolUsuario})` : 'Modo Vista Previa Local'}
                                    className="size-[40px] rounded-full bg-[#e0f2fe] border-2 border-white shadow-[0px_1px_1px_0px_rgba(0,0,0,0.05)] flex items-center justify-center font-bold text-[12px] leading-[16px] text-[#075985] shrink-0"
                                >
                                    {inicialesOperador}
                                </div>
                                <div
                                    style={labelFadeStyle(estaExpandido)}
                                    className={`min-w-0 leading-[18px] overflow-hidden whitespace-nowrap ${
                                        estaExpandido ? 'opacity-100' : 'opacity-0 pointer-events-none'
                                    }`}
                                >
                                    <p className="text-[13px] font-semibold text-[#0f172a] truncate max-w-[116px]">
                                        {nombreOperador}
                                    </p>
                                    <p className="text-[11px] font-normal text-[#64748b] truncate max-w-[116px]">
                                        {token ? (rolUsuario || 'Planta') : 'Vista previa local'}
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

                        {/* 2. Enlaces de Navegación + Indicador de Estado */}
                        <nav className="flex-1 overflow-y-auto overflow-x-hidden px-[12px] pt-[12px] pb-[8px] flex flex-col justify-between min-h-0">
                            <div>
                                <div className="flex flex-col gap-[8px]">
                                    {grupoOperaciones.map(renderNavItem)}
                                </div>

                                {/* Divisor */}
                                <div className="flex items-center justify-start px-[8px] py-[16px]">
                                    <div className="bg-[#e2e8f0] h-px w-full" />
                                </div>

                                <div className="flex flex-col gap-[8px]">
                                    {grupoGestion.map(renderNavItem)}
                                </div>
                            </div>

                            {/* Indicador Sesión / Turno */}
                            <div className="flex items-start justify-start max-h-[56px] pt-[16px] pb-[8px] shrink-0 w-full">
                                <div
                                    title={
                                        token
                                            ? `Sesión autenticada (${rolUsuario})`
                                            : isTurnoAbierto
                                              ? 'Vista previa local · Turno abierto'
                                              : 'Vista previa local · Turno cerrado'
                                    }
                                    className={`border shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] flex items-center justify-start gap-[8px] h-[32px] w-full px-[19px] rounded-[8px] overflow-hidden ${
                                        token
                                            ? 'bg-[#ecfdf5] border-[rgba(167,243,208,0.8)]'
                                            : 'bg-amber-50 border-amber-200'
                                    }`}
                                >
                                    <span
                                        className={`rounded-full size-[8px] shrink-0 ${
                                            token
                                                ? 'bg-[#10b981]'
                                                : isTurnoAbierto
                                                  ? 'bg-amber-500'
                                                  : 'bg-slate-400'
                                        }`}
                                    />
                                    <span
                                        style={labelFadeStyle(estaExpandido)}
                                        className={`text-[12px] leading-[18px] font-medium whitespace-nowrap ${
                                            token ? 'text-[#047857]' : 'text-amber-900'
                                        } ${
                                            estaExpandido ? 'opacity-100' : 'opacity-0 pointer-events-none'
                                        }`}
                                    >
                                        {token
                                            ? rolUsuario || 'Conectado'
                                            : isTurnoAbierto
                                              ? 'Preview · Abierto'
                                              : 'Preview · Cerrado'}
                                    </span>
                                </div>
                            </div>
                        </nav>
                    </div>

                    {/* 3. Barra Inferior: Sesión y Apariencia */}
                    <div className="shrink-0 bg-white border-t border-[rgba(241,245,249,0.9)] px-[12px] py-[12px] flex flex-col gap-[8px] w-full">
                        {token ? (
                            <button
                                type="button"
                                onClick={async () => {
                                    await logout();
                                    navigate('/login', { replace: true });
                                }}
                                className="bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-700 border border-slate-200 h-[38px] w-full px-[11px] rounded-[999px] flex items-center justify-start gap-[10px] overflow-hidden transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
                                title="Cerrar sesión"
                                aria-label="Cerrar sesión"
                            >
                                <LogOut className="size-[16px] shrink-0" aria-hidden="true" />
                                <span
                                    style={labelFadeStyle(estaExpandido)}
                                    className={`text-[13px] leading-[20px] font-medium whitespace-nowrap ${
                                        estaExpandido ? 'opacity-100' : 'opacity-0 pointer-events-none'
                                    }`}
                                >
                                    Cerrar sesión
                                </span>
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={() => navigate('/login')}
                                className="bg-slate-100 hover:bg-sky-50 hover:text-[#0369a1] text-slate-700 border border-slate-200 h-[38px] w-full px-[11px] rounded-[999px] flex items-center justify-start gap-[10px] overflow-hidden transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
                                title="Iniciar sesión"
                                aria-label="Iniciar sesión"
                            >
                                <LogIn className="size-[16px] shrink-0" aria-hidden="true" />
                                <span
                                    style={labelFadeStyle(estaExpandido)}
                                    className={`text-[13px] leading-[20px] font-medium whitespace-nowrap ${
                                        estaExpandido ? 'opacity-100' : 'opacity-0 pointer-events-none'
                                    }`}
                                >
                                    Iniciar sesión
                                </span>
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => toast.info('Apariencia oscura configurada en Figma (vista actual: Modo Claro)')}
                            className="bg-[#2563eb] hover:bg-blue-700 active:scale-[0.98] text-white shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] h-[38px] w-full px-[11px] rounded-[999px] flex items-center justify-start gap-[10px] overflow-hidden transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
                            title="Apariencia"
                            aria-label="Cambiar apariencia"
                        >
                            <img src={FIGMA_ICONS.moon} alt="" className="size-[16px] shrink-0" aria-hidden="true" />
                            <span
                                style={labelFadeStyle(estaExpandido)}
                                className={`text-[14px] leading-[20px] font-medium whitespace-nowrap ${
                                    estaExpandido ? 'opacity-100' : 'opacity-0 pointer-events-none'
                                }`}
                            >
                                Apariencia
                            </span>
                        </button>
                    </div>
                </div>
            </aside>

            {/* Contenido Principal */}
            <div className="flex-1 min-h-screen lg:h-full flex flex-col min-w-0 lg:overflow-y-auto relative z-10">
                {/* Header Persistente alineado verticalmente al mismo max-w-[1280px] del contenido */}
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

                            {/* Cápsula Flotante 1: Planta Central Chimbote */}
                            <div className="flex items-center gap-[12px] px-[14px] py-[8px] rounded-[16px] bg-white border border-[rgba(226,232,240,0.8)] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] min-w-0">
                                <div className="size-[32px] rounded-[8px] bg-[#f0f9ff] border border-[#e0f2fe] hidden sm:flex items-center justify-center shrink-0">
                                    <img src={FIGMA_ICONS.factoryHeader} alt="" className="size-[16px]" aria-hidden="true" />
                                </div>
                                <div className="min-w-0">
                                    <h1 className="text-[14px] leading-[20px] font-bold text-[#0f172a] tracking-[-0.35px] flex items-center gap-[6px] font-heading whitespace-nowrap">
                                        <span>Planta Central Chimbote</span>
                                        <span
                                            className="inline-block size-[8px] rounded-full bg-[#10b981] shrink-0"
                                            title="Sede en línea activa"
                                            aria-label="Sede activa"
                                        />
                                    </h1>
                                    <p className="text-[11px] leading-[16.5px] text-[#64748b] font-normal truncate">
                                        Control operativo, logístico y patrimonial
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Cápsula Flotante 2: Estado de Sesión/Turno y Reloj */}
                        <div className="flex items-center gap-[12px] px-[14px] py-[8px] rounded-[16px] bg-white border border-[rgba(226,232,240,0.8)] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] text-[12px] leading-[16px] font-medium text-[#334155] shrink-0">
                            <div className="flex items-center gap-[8px] select-none whitespace-nowrap">
                                <span
                                    className={`size-[6px] rounded-full shrink-0 ${
                                        token
                                            ? 'bg-[#10b981]'
                                            : isTurnoAbierto
                                              ? 'bg-amber-500'
                                              : 'bg-slate-400'
                                    }`}
                                />
                                <span>
                                    {token
                                        ? `Conectado · ${rolUsuario || 'Planta'}`
                                        : `Vista previa · ${isTurnoAbierto ? 'Abierto' : 'Cerrado'}`}
                                </span>
                            </div>
                            <span className="text-[#e2e8f0] hidden md:inline">|</span>
                            <RelojDigitalHeader />
                        </div>
                    </div>
                </header>

                {/* Lienzo Principal */}
                <main className="flex-1 bg-transparent px-4 sm:px-6 lg:px-[32px] pb-[48px] pt-[16px] min-w-0 flex flex-col items-center">
                    <div className="w-full max-w-[1280px]">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    );
}
