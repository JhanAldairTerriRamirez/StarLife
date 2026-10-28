import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Droplets,
    Truck,
    ShieldCheck,
    ArrowRight,
    Phone,
    CheckCircle,
    MapPin,
    Menu,
    X,
    Building2,
    Clock,
    Dumbbell,
    Store,
    Briefcase,
    Banknote,
    AlertCircle
} from 'lucide-react';

export default function Landing() {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const handleNavClick = (e, sectionId) => {
        if (e) e.preventDefault();
        setMobileMenuOpen(false);
        const element = document.getElementById(sectionId);
        if (element) {
            const header = document.querySelector('header');
            const headerHeight = header ? header.getBoundingClientRect().height : (window.innerWidth >= 640 ? 72 : 64);
            const elementPosition = element.getBoundingClientRect().top;
            const targetScroll = Math.max(0, elementPosition + window.pageYOffset - headerHeight);

            window.scrollTo({
                top: targetScroll,
                behavior: 'smooth'
            });
            window.history.pushState(null, '', `#${sectionId}`);
        }
    };

    const handleLogoClick = (e) => {
        if (window.location.pathname === '/' || window.location.pathname === '') {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
            setMobileMenuOpen(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 font-sans text-slate-800 antialiased selection:bg-sky-700 selection:text-white">
            {/* Top Corporate Bar */}
            <div className="bg-slate-950 text-slate-200 text-xs py-2.5 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
                <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2 text-center sm:text-left">
                    <div className="flex items-center gap-2">
                        <span className="inline-block w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />
                        <span className="font-semibold text-white">Planta de Purificación en Chimbote:</span>
                        <span className="text-slate-300">Atención a partir de 5 bidones</span>
                    </div>
                    <div className="flex items-center gap-4 text-slate-300">
                        <a
                            href="https://wa.me/51942909367"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 hover:text-white rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 transition-colors"
                        >
                            <Phone className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                            <span>WhatsApp Pedidos: 942 909 367</span>
                        </a>
                        <span className="hidden md:inline text-slate-700" aria-hidden="true">|</span>
                        <span className="hidden md:flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                            <span>Lun-Sáb: 8am-6pm | Dom: 8am-1pm</span>
                        </span>
                    </div>
                </div>
            </div>

            {/* Navbar */}
            <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16 sm:h-18">
                        {/* Logo */}
                        <Link
                            to="/"
                            onClick={handleLogoClick}
                            className="flex items-center gap-3 group py-1 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
                        >
                            <img
                                src="/starlife-logo.webp"
                                alt="StarLife Logo"
                                width="140"
                                height="36"
                                className="h-7 sm:h-8 lg:h-8.5 max-h-9 w-auto object-contain object-left transition-transform duration-150 hover:opacity-95"
                            />
                        </Link>

                        {/* Desktop Navigation Links */}
                        <nav className="hidden lg:flex items-center gap-7" aria-label="Navegación principal">
                            <a
                                href="#beneficios"
                                onClick={(e) => handleNavClick(e, 'beneficios')}
                                className="text-sm font-semibold text-slate-700 hover:text-sky-800 hover:underline underline-offset-4 rounded-lg px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 transition-colors"
                            >
                                Beneficios
                            </a>
                            <a
                                href="#politica-envases"
                                onClick={(e) => handleNavClick(e, 'politica-envases')}
                                className="text-sm font-semibold text-slate-700 hover:text-sky-800 hover:underline underline-offset-4 rounded-lg px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 transition-colors"
                            >
                                Política de Envases
                            </a>
                            <a
                                href="#sectores"
                                onClick={(e) => handleNavClick(e, 'sectores')}
                                className="text-sm font-semibold text-slate-700 hover:text-sky-800 hover:underline underline-offset-4 rounded-lg px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 transition-colors"
                            >
                                Sectores
                            </a>
                            <a
                                href="#proceso"
                                onClick={(e) => handleNavClick(e, 'proceso')}
                                className="text-sm font-semibold text-slate-700 hover:text-sky-800 hover:underline underline-offset-4 rounded-lg px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 transition-colors"
                            >
                                Cómo Funciona
                            </a>
                            <a
                                href="#contacto"
                                onClick={(e) => handleNavClick(e, 'contacto')}
                                className="text-sm font-semibold text-slate-700 hover:text-sky-800 hover:underline underline-offset-4 rounded-lg px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 transition-colors"
                            >
                                Contacto
                            </a>
                        </nav>

                        {/* Desktop Action Buttons */}
                        <div className="hidden md:flex items-center gap-3">
                            <Link
                                to="/login"
                                className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-sky-800 hover:bg-slate-100 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2 transition-colors"
                            >
                                Iniciar Sesión
                            </Link>
                            <Link
                                to="/registro"
                                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 rounded-lg shadow-sm hover:shadow-md transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2 antialiased"
                            >
                                <span>Registrar Negocio</span>
                                <ArrowRight className="w-4 h-4" aria-hidden="true" />
                            </Link>
                        </div>

                        {/* Mobile Menu Button */}
                        <div className="flex lg:hidden items-center">
                            <button
                                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                                type="button"
                                aria-expanded={mobileMenuOpen}
                                aria-controls="mobile-navigation-menu"
                                aria-label={mobileMenuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
                                className="min-w-[44px] min-h-[44px] p-2.5 inline-flex items-center justify-center rounded-xl text-slate-700 hover:text-slate-900 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
                            >
                                {mobileMenuOpen ? (
                                    <X className="w-6 h-6" aria-hidden="true" />
                                ) : (
                                    <Menu className="w-6 h-6" aria-hidden="true" />
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Mobile Dropdown Menu */}
                {mobileMenuOpen && (
                    <div
                        id="mobile-navigation-menu"
                        className="lg:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 flex flex-col gap-3 shadow-xl"
                    >
                        <nav className="flex flex-col gap-1" aria-label="Navegación móvil">
                            <a
                                href="#beneficios"
                                onClick={(e) => handleNavClick(e, 'beneficios')}
                                className="min-h-[44px] inline-flex items-center px-3 py-2 rounded-lg text-base font-semibold text-slate-700 hover:bg-slate-100 hover:text-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
                            >
                                Beneficios
                            </a>
                            <a
                                href="#politica-envases"
                                onClick={(e) => handleNavClick(e, 'politica-envases')}
                                className="min-h-[44px] inline-flex items-center px-3 py-2 rounded-lg text-base font-semibold text-slate-700 hover:bg-slate-100 hover:text-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
                            >
                                Política de Envases
                            </a>
                            <a
                                href="#sectores"
                                onClick={(e) => handleNavClick(e, 'sectores')}
                                className="min-h-[44px] inline-flex items-center px-3 py-2 rounded-lg text-base font-semibold text-slate-700 hover:bg-slate-100 hover:text-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
                            >
                                Sectores
                            </a>
                            <a
                                href="#proceso"
                                onClick={(e) => handleNavClick(e, 'proceso')}
                                className="min-h-[44px] inline-flex items-center px-3 py-2 rounded-lg text-base font-semibold text-slate-700 hover:bg-slate-100 hover:text-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
                            >
                                Cómo Funciona
                            </a>
                            <a
                                href="#contacto"
                                onClick={(e) => handleNavClick(e, 'contacto')}
                                className="min-h-[44px] inline-flex items-center px-3 py-2 rounded-lg text-base font-semibold text-slate-700 hover:bg-slate-100 hover:text-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
                            >
                                Contacto
                            </a>
                        </nav>
                        <div className="pt-3 border-t border-slate-100 flex flex-col gap-2.5">
                            <Link
                                to="/login"
                                onClick={() => setMobileMenuOpen(false)}
                                className="w-full text-center px-4 py-2.5 min-h-[44px] inline-flex items-center justify-center text-base font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2 transition-colors"
                            >
                                Iniciar Sesión
                            </Link>
                            <Link
                                to="/registro"
                                onClick={() => setMobileMenuOpen(false)}
                                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-base font-bold text-white bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 rounded-lg shadow-sm hover:shadow-md transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2 antialiased"
                            >
                                <span>Registrar Negocio</span>
                                <ArrowRight className="w-4 h-4" aria-hidden="true" />
                            </Link>
                        </div>
                    </div>
                )}
            </header>

            {/* Hero Section */}
            <section className="relative overflow-hidden min-h-[calc(100vh-4rem)] sm:min-h-[calc(100vh-4.5rem)] flex flex-col justify-center pt-12 pb-20 md:pt-20 md:pb-28 bg-white" aria-labelledby="hero-title">
                <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
                        {/* Hero Text (58% de ancho de cuadrícula) */}
                        <div className="lg:col-span-7 text-center lg:text-left">
                            <span className="text-xs font-bold tracking-wider text-slate-700 uppercase block mb-4">
                                Planta Embotelladora & Distribución B2B · Chimbote
                            </span>

                            <h1
                                id="hero-title"
                                style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
                                className="font-heading text-3xl sm:text-4xl md:text-5xl lg:text-5xl xl:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.14]"
                            >
                                Abastecimiento continuo de{' '}
                                <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-600 via-cyan-600 to-blue-600">
                                    agua purificada
                                </span>{' '}
                                para tu empresa
                            </h1>

                            <p className="mt-6 text-base sm:text-lg md:text-xl text-slate-600 leading-relaxed max-w-2xl mx-auto lg:mx-0 font-normal">
                                Proveemos bidones de 20L con entregas coordinadas por volumen para gimnasios, bodegas, oficinas e industrias en Chimbote y Nuevo Chimbote.
                            </p>

                            {/* Action Buttons */}
                            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                                <Link
                                    to="/registro"
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-3.5 text-base font-bold text-white bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 rounded-xl shadow-sm hover:shadow-md transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2 antialiased"
                                >
                                    <span>Comenzar Ahora</span>
                                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                                </Link>

                                <Link
                                    to="/login"
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 text-base font-bold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 hover:border-slate-400 rounded-xl shadow-sm transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
                                >
                                    <span>Acceso a Clientes</span>
                                </Link>
                            </div>

                            {/* Value checklist */}
                            <ul className="mt-6 pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left" aria-label="Garantías del servicio">
                                <li className="flex items-center gap-2.5">
                                    <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
                                    <span className="text-sm font-semibold text-slate-700">Canje 1x1 multimarca</span>
                                </li>
                                <li className="flex items-center gap-2.5">
                                    <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
                                    <span className="text-sm font-semibold text-slate-700">Pagos en Efectivo o Yape</span>
                                </li>
                            </ul>
                        </div>

                        {/* Hero Image (42% de ancho de cuadrícula) */}
                        <div className="lg:col-span-5 relative w-full h-[400px] sm:h-[480px] rounded-3xl overflow-hidden shadow-xl border-4 border-white group">
                            <img
                                src="/abstract-hero.jpg"
                                alt="Línea de purificación y envasado de agua StarLife en Chimbote"
                                width="640"
                                height="480"
                                loading="eager"
                                fetchPriority="high"
                                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                            />

                            {/* Gradient Overlay & Text */}
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent flex flex-col justify-end p-6 sm:p-10 pointer-events-none">
                                <h2 className="text-white font-extrabold text-2xl sm:text-3xl leading-tight max-w-[85%]">
                                    Pureza y Frescura en cada Gota
                                </h2>
                                <div className="w-12 h-1 bg-sky-400 rounded-full mt-3 mb-2.5" aria-hidden="true" />
                                <span className="text-slate-100 text-sm sm:text-base font-semibold">
                                    Bidones Retornables de 20L
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Benefits Section */}
            <section id="beneficios" className="scroll-mt-24 pt-20 pb-0 bg-gradient-to-b from-sky-50/80 via-slate-50 to-sky-50/70 relative" aria-labelledby="beneficios-title">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="text-center max-w-3xl mx-auto">
                        <h2 id="beneficios-title" className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                            Procesos estandarizados para la mejor calidad de agua
                        </h2>
                        <p className="mt-4 text-base sm:text-lg text-slate-600">
                            Atendemos exclusivamente requerimientos comerciales <strong className="text-slate-800">a partir de 5 bidones</strong>, garantizando un servicio eficiente y de calidad.
                        </p>
                    </div>

                    {/* 3 Main Benefit Cards */}
                    <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
                        {/* Card 1: Purificación */}
                        <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm flex flex-col justify-between">
                            <div className="flex flex-col gap-y-3">
                                <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-100 text-sky-700 flex items-center justify-center">
                                    <Droplets className="w-6 h-6" aria-hidden="true" />
                                </div>
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                                    Filtración Avanzada
                                </span>
                                <h3 className="text-xl font-bold text-slate-900">
                                    Proceso de Purificación Real
                                </h3>
                                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                                    El agua pasa por múltiples etapas: ablandador con retrolavado de sal para reducir dureza/sarro, filtración por carbón activado, sistema de ósmosis inversa y desinfección final por ozonización.
                                </p>
                            </div>
                            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs font-semibold text-slate-700">
                                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                                <span>Ósmosis Inversa + Ozonización</span>
                            </div>
                        </div>

                        {/* Card 2: Reposición */}
                        <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm flex flex-col justify-between">
                            <div className="flex flex-col gap-y-3">
                                <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-100 text-sky-700 flex items-center justify-center">
                                    <Truck className="w-6 h-6" aria-hidden="true" />
                                </div>
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                                    Logística B2B
                                </span>
                                <h3 className="text-xl font-bold text-slate-900">
                                    Reparto Organizado
                                </h3>
                                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                                    Entregas en Chimbote y zonas urbanas de Nuevo Chimbote coordinadas por volumen y turno de ruta. Pedido mínimo de 5 bidones para asegurar cobertura oportuna a nuestros clientes comerciales.
                                </p>
                            </div>
                            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs font-semibold text-slate-700">
                                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                                <span>A partir de 5 bidones en ruta</span>
                            </div>
                        </div>

                        {/* Card 3: Pagos y Flexibilidad */}
                        <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm flex flex-col justify-between">
                            <div className="flex flex-col gap-y-3">
                                <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-100 text-sky-700 flex items-center justify-center">
                                    <Banknote className="w-6 h-6" aria-hidden="true" />
                                </div>
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                                    Cero Comisiones
                                </span>
                                <h3 className="text-xl font-bold text-slate-900">
                                    Pagos Simples
                                </h3>
                                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                                    Cancela tu pedido contra entrega en efectivo o mediante Yape/Transferencia. Sin comisiones bancarias ni pasarelas engorrosas; solo envías la captura por WhatsApp y listo.
                                </p>
                            </div>
                            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs font-semibold text-slate-700">
                                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                                <span>Efectivo o Yape al recibir</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Transición hacia Política de Envases */}
                <div className="w-full overflow-hidden leading-none mt-16 -mb-px text-slate-900" aria-hidden="true" role="presentation">
                    <svg
                        className="relative block w-full h-12 sm:h-16 lg:h-20 fill-current"
                        viewBox="0 0 1440 80"
                        preserveAspectRatio="none"
                    >
                        <path d="M0,25 C320,70 540,15 760,50 C980,85 1220,30 1440,60 L1440,82 L0,82 Z" />
                    </svg>
                </div>
            </section>

            {/* Política de Envases */}
            <section id="politica-envases" className="scroll-mt-24 pt-16 pb-0 bg-slate-900 text-white relative" aria-labelledby="politica-title">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                        <div>
                            <span className="text-xs uppercase font-bold tracking-wider text-amber-400 block mb-3">
                                Condiciones de Servicio
                            </span>
                            <h2 id="politica-title" className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                                Política clara de envases retornables
                            </h2>
                            <p className="mt-4 text-slate-300 text-base sm:text-lg leading-relaxed">
                                En StarLife somos transparentes. Para mantener nuestros estándares de calidad en el envasado, aplicamos las siguientes políticas al momento del canje de bidones de 20L.
                            </p>

                            <div className="mt-8 flex flex-col gap-y-4">
                                <div className="flex items-start gap-4 p-4 rounded-xl bg-slate-800/80 border border-slate-700">
                                    <div className="p-2.5 rounded-lg bg-emerald-500/15 text-emerald-400 shrink-0">
                                        <CheckCircle className="w-5 h-5" aria-hidden="true" />
                                    </div>
                                    <div className="flex flex-col gap-y-1">
                                        <h3 className="font-bold text-white text-base">Canje 1x1 Multimarca</h3>
                                        <p className="text-sm text-slate-300 leading-relaxed">
                                            Aceptamos bidones retornables de 20L de cualquier otra marca comercial siempre y cuando se encuentren en <strong className="text-white">buen estado y sin roturas</strong>.
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-4 p-4 rounded-xl bg-slate-800/80 border border-slate-700">
                                    <div className="p-2.5 rounded-lg bg-amber-500/15 text-amber-400 shrink-0">
                                        <AlertCircle className="w-5 h-5" aria-hidden="true" />
                                    </div>
                                    <div className="flex flex-col gap-y-1">
                                        <h3 className="font-bold text-white text-base">Recepción de Envases</h3>
                                        <p className="text-sm text-slate-300 leading-relaxed">
                                            Al momento de la entrega, el repartidor inspeccionará el envase vacío. <strong className="text-white">Si el envase presenta rajaduras, agujeros o está roto, no será aceptado</strong> como canje.
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-4 p-4 rounded-xl bg-slate-800/80 border border-slate-700">
                                    <div className="p-2.5 rounded-lg bg-sky-500/15 text-sky-400 shrink-0">
                                        <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                                    </div>
                                    <div className="flex flex-col gap-y-1">
                                        <h3 className="font-bold text-white text-base">Clientes Sin Envases</h3>
                                        <p className="text-sm text-slate-300 leading-relaxed">
                                            ¿Eres cliente nuevo y no tienes bidones vacíos? No hay problema. Durante tu pedido web puedes <strong className="text-white">comprar los envases físicos</strong> necesarios y cancelarlos contra entrega junto con el agua.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Order info card */}
                        <div className="bg-slate-800/95 rounded-2xl p-8 border border-slate-700 shadow-xl lg:ml-auto w-full max-w-md">
                            <h3 className="text-xl font-bold text-white mb-2">
                                ¿Necesitas comprar envases?
                            </h3>
                            <p className="text-sm text-slate-300 mb-6">
                                Adquiere bidones nuevos de policarbonato al registrar tu pedido.
                            </p>

                            <div className="p-5 bg-slate-900 rounded-xl border border-slate-800 flex flex-col gap-3">
                                <div className="flex justify-between items-center pb-3 border-b border-slate-800">
                                    <span className="text-slate-300 text-sm">Agua Purificada (Líquido)</span>
                                    <span className="font-bold text-white">Precio B2B</span>
                                </div>
                                <div className="flex justify-between items-center pb-3 border-b border-slate-800">
                                    <span className="text-slate-300 text-sm">Envase Vacío 20L (Si no tienes)</span>
                                    <span className="font-bold text-white">Costo Único</span>
                                </div>
                                <div className="flex justify-between items-center pt-2">
                                    <span className="text-sky-300 font-bold">Pago Contra Entrega</span>
                                    <Banknote className="w-5 h-5 text-emerald-400" aria-hidden="true" />
                                </div>
                            </div>
                            <div className="mt-6 text-center">
                                <Link
                                    to="/registro"
                                    className="inline-flex w-full items-center justify-center gap-2 px-6 py-3.5 text-sm font-bold text-white bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 rounded-xl shadow-sm hover:shadow-md transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 antialiased"
                                >
                                    Solicitar Pedido Inicial
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Transición hacia Sectores */}
                <div className="w-full overflow-hidden leading-none mt-16 -mb-px text-white" aria-hidden="true" role="presentation">
                    <svg
                        className="relative block w-full h-12 sm:h-16 lg:h-20 fill-current"
                        viewBox="0 0 1440 80"
                        preserveAspectRatio="none"
                    >
                        <path d="M0,55 C260,15 520,70 780,25 C1040,-10 1260,55 1440,30 L1440,82 L0,82 Z" />
                    </svg>
                </div>
            </section>

            {/* Sectores que Atendemos */}
            <section
                id="sectores"
                className="scroll-mt-24 py-20 bg-white"
                aria-labelledby="sectores-title"
            >
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center max-w-3xl mx-auto pt-[28px]">
                        <h2 id="sectores-title" className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                            Atendemos los requerimientos de tu tipo de negocio
                        </h2>
                        <p className="mt-4 text-base sm:text-lg text-slate-600">
                            Abastecimiento adaptado a los flujos y demandas específicas de cada rubro comercial en Chimbote.
                        </p>
                    </div>

                    <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
                        {/* Bodegas y Minimarkets */}
                        <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
                            <div className="flex flex-col gap-y-3">
                                <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-100 text-sky-700 flex items-center justify-center">
                                    <Store className="w-6 h-6" aria-hidden="true" />
                                </div>
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                                    Comercio & Reventa
                                </span>
                                <h3 className="text-xl font-bold text-slate-900">
                                    Bodegas y Minimarkets
                                </h3>
                                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                                    Asegura stock constante de bidones retornables de 20L para reventa a tus vecinos. Entregas programadas según ruta comercial y reposición rápida para que tu negocio nunca se quede sin agua.
                                </p>
                            </div>
                            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs font-semibold text-slate-700">
                                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                                <span>Rutas diarias con reposición comercial</span>
                            </div>
                        </div>

                        {/* Oficinas y Consultorios */}
                        <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
                            <div className="flex flex-col gap-y-3">
                                <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-100 text-sky-700 flex items-center justify-center">
                                    <Briefcase className="w-6 h-6" aria-hidden="true" />
                                </div>
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                                    Ambientes de Trabajo
                                </span>
                                <h3 className="text-xl font-bold text-slate-900">
                                    Oficinas y Consultorios
                                </h3>
                                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                                    Dispensadores abastecidos con agua purificada y fresca para colaboradores, clientes y salas de espera. Despachos coordinados para que tu equipo trabaje con total comodidad sin interrupciones.
                                </p>
                            </div>
                            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs font-semibold text-slate-700">
                                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                                <span>Puntualidad e higiene para tus instalaciones</span>
                            </div>
                        </div>

                        {/* Industrias y Talleres */}
                        <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
                            <div className="flex flex-col gap-y-3">
                                <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-100 text-sky-700 flex items-center justify-center">
                                    <Building2 className="w-6 h-6" aria-hidden="true" />
                                </div>
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                                    Operaciones & Gran Consumo
                                </span>
                                <h3 className="text-xl font-bold text-slate-900">
                                    Industrias y Talleres
                                </h3>
                                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                                    Suministro de alto volumen para plantas operativas, constructoras y talleres en Chimbote y Nuevo Chimbote. Capacidad de respuesta con logística programada a partir de 5 unidades por entrega.
                                </p>
                            </div>
                            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs font-semibold text-slate-700">
                                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                                <span>Despacho por volumen y canje multimarca</span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* B2B Flow Section (Cómo funciona) */}
            <section id="proceso" className="scroll-mt-24 pt-20 pb-0 bg-gradient-to-b from-sky-50/80 via-slate-50 to-sky-50/70 relative" aria-labelledby="proceso-title">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="text-center max-w-3xl mx-auto">
                        <h2 id="proceso-title" className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                            ¿Cómo pedir agua StarLife?
                        </h2>
                        <p className="mt-4 text-base sm:text-lg text-slate-600">
                            Un flujo simple y transparente sin pasarelas de pago engorrosas.
                        </p>
                    </div>

                    <ol className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8" aria-label="Pasos para realizar un pedido">
                        {/* Step 1 */}
                        <li className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm text-center flex flex-col items-center">
                            <div className="w-11 h-11 rounded-xl bg-sky-100 text-sky-800 flex items-center justify-center text-sm font-extrabold mb-5" aria-hidden="true">
                                01
                            </div>
                            <h3 className="text-xl font-bold text-slate-900">Genera tu Pedido Web</h3>
                            <p className="mt-3 text-sm text-slate-600 leading-relaxed text-center">
                                Regístrate e ingresa tu solicitud (mínimo 5 bidones). Selecciona si requieres canje de envases o si comprarás bidones físicos nuevos en esta orden.
                            </p>
                        </li>

                        {/* Step 2 */}
                        <li className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm text-center flex flex-col items-center">
                            <div className="w-11 h-11 rounded-xl bg-sky-100 text-sky-800 flex items-center justify-center text-sm font-extrabold mb-5" aria-hidden="true">
                                02
                            </div>
                            <h3 className="text-xl font-bold text-slate-900">Coordina la Entrega</h3>
                            <p className="mt-3 text-sm text-slate-600 leading-relaxed text-center">
                                Tu pedido será programado en la ruta según tu ubicación en Chimbote o Nuevo Chimbote y el volumen solicitado. Te confirmaremos el turno de reparto.
                            </p>
                        </li>

                        {/* Step 3 */}
                        <li className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm text-center flex flex-col items-center">
                            <div className="w-11 h-11 rounded-xl bg-sky-100 text-sky-800 flex items-center justify-center text-sm font-extrabold mb-5" aria-hidden="true">
                                03
                            </div>
                            <h3 className="text-xl font-bold text-slate-900">Recibe y Paga</h3>
                            <p className="mt-3 text-sm text-slate-600 leading-relaxed text-center">
                                Cancela tu pedido al momento de la entrega en efectivo directo al repartidor o mediante Yape/Transferencia enviando tu constancia por WhatsApp.
                            </p>
                        </li>
                    </ol>

                    <div className="mt-14 text-center">
                        <Link
                            to="/registro"
                            className="inline-flex items-center gap-3 px-8 py-3.5 text-base font-bold text-white bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 rounded-xl shadow-sm hover:shadow-md transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2 antialiased"
                        >
                            <span>Hacer mi primer pedido</span>
                            <ArrowRight className="w-4 h-4 text-white" aria-hidden="true" />
                        </Link>
                    </div>
                </div>

                {/* Transición hacia Footer */}
                <div className="w-full overflow-hidden leading-none mt-16 -mb-px text-slate-950" aria-hidden="true" role="presentation">
                    <svg
                        className="relative block w-full h-12 sm:h-16 lg:h-20 fill-current"
                        viewBox="0 0 1440 100"
                        preserveAspectRatio="none"
                    >
                        <path d="M0,32L60,42.7C120,53,240,75,360,74.7C480,75,600,53,720,48C840,43,960,53,1080,64C1200,75,1320,85,1380,90.7L1440,96L1440,102L1380,102C1320,102,1200,102,1080,102C960,102,840,102,720,102C600,102,480,102,360,102C240,102,120,102,60,102L0,102Z" />
                    </svg>
                </div>
            </section>

            {/* Direct Contact, Coverage & Corporate Footer */}
            <footer id="contacto" className="scroll-mt-24 bg-slate-950 text-white relative pt-12 pb-5" aria-labelledby="footer-title">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    {/* Centered Heading */}
                    <div className="text-center max-w-3xl mx-auto mb-12">
                        <h2 id="footer-title" className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight">
                            Abastecimiento continuo para tu empresa en Chimbote
                        </h2>
                        <p className="mt-3 text-slate-300 text-sm sm:text-base leading-relaxed">
                            Unidades de reparto coordinadas por volumen y turnos comerciales a partir de 5 bidones retornables de 20L.
                        </p>
                    </div>

                    {/* 3 Balanced Solid Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 items-stretch">
                        {/* Card 1: Cobertura */}
                        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-7 shadow-lg flex flex-col justify-between">
                            <div className="flex flex-col gap-y-2">
                                <div className="w-12 h-12 rounded-xl bg-sky-500/15 text-sky-400 border border-sky-500/20 flex items-center justify-center mb-3">
                                    <MapPin className="w-6 h-6" aria-hidden="true" />
                                </div>
                                <h3 className="text-lg font-bold text-white">Zonas de Reparto</h3>
                                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                                    Chimbote Centro (casco urbano y comerciales) y Nuevo Chimbote (principales urbanizaciones y empresas).
                                </p>
                            </div>
                            <div className="mt-6 pt-4 border-t border-slate-800 flex items-center gap-2 text-xs font-semibold text-sky-300">
                                <CheckCircle className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                                <span>Rutas diarias programadas</span>
                            </div>
                        </div>

                        {/* Card 2: Horarios */}
                        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-7 shadow-lg flex flex-col justify-between">
                            <div className="flex flex-col gap-y-2">
                                <div className="w-12 h-12 rounded-xl bg-sky-500/15 text-sky-400 border border-sky-500/20 flex items-center justify-center mb-3">
                                    <Clock className="w-6 h-6" aria-hidden="true" />
                                </div>
                                <h3 className="text-lg font-bold text-white">Horarios de Atención</h3>
                                <div className="text-xs sm:text-sm text-slate-300 leading-relaxed space-y-1">
                                    <p><strong className="text-white">Lunes a Sábado:</strong> 8:00 AM – 1:00 PM y 2:00 PM – 6:00 PM</p>
                                    <p><strong className="text-white">Domingos:</strong> 8:00 AM – 1:00 PM</p>
                                </div>
                            </div>
                            <div className="mt-6 pt-4 border-t border-slate-800 flex items-center gap-2 text-xs font-semibold text-sky-300">
                                <CheckCircle className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                                <span>Despacho y planta activos</span>
                            </div>
                        </div>

                        {/* Card 3: WhatsApp Action */}
                        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-7 shadow-lg flex flex-col justify-between">
                            <div className="flex flex-col gap-y-2">
                                <div className="w-12 h-12 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 flex items-center justify-center mb-3">
                                    <Phone className="w-6 h-6" aria-hidden="true" />
                                </div>
                                <h3 className="text-lg font-bold text-white">Canal Directo WhatsApp</h3>
                                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                                    Coordina pedidos por volumen a partir de 5 bidones o envía tu comprobante Yape para validación inmediata.
                                </p>
                            </div>
                            <div className="mt-6">
                                <a
                                    href="https://wa.me/51942909367"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3.5 text-sm font-bold text-white bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-900 rounded-xl shadow-sm shadow-emerald-950/20 transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                                >
                                    <Phone className="w-4 h-4" aria-hidden="true" />
                                    <span>WhatsApp: 942 909 367</span>
                                </a>
                            </div>
                        </div>
                    </div>

                    {/* Integrated Bottom Row */}
                    <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-6 text-xs text-slate-400">
                        {/* Brand info */}
                        <div className="flex items-center gap-3.5">
                            <div className="inline-flex items-center bg-white p-1.5 rounded-lg shadow-xs">
                                <img src="/starlife-logo.webp" alt="StarLife Logo" width="96" height="32" className="h-8 w-auto" />
                            </div>
                            <span className="text-slate-300 max-w-xs hidden sm:inline leading-snug">
                                Purificación en Chimbote. Bidones retornables 20L B2B.
                            </span>
                        </div>

                        {/* Quick Navigation Links */}
                        <nav className="flex flex-wrap justify-center gap-5 font-medium text-slate-300" aria-label="Navegación secundaria de pie de página">
                            <a href="#beneficios" onClick={(e) => handleNavClick(e, 'beneficios')} className="hover:text-sky-300 hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded transition-colors">Beneficios</a>
                            <a href="#politica-envases" onClick={(e) => handleNavClick(e, 'politica-envases')} className="hover:text-sky-300 hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded transition-colors">Política de Envases</a>
                            <a href="#sectores" onClick={(e) => handleNavClick(e, 'sectores')} className="hover:text-sky-300 hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded transition-colors">Sectores</a>
                            <a href="#proceso" onClick={(e) => handleNavClick(e, 'proceso')} className="hover:text-sky-300 hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded transition-colors">Cómo Funciona</a>
                            <Link to="/login" className="hover:text-sky-300 hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded transition-colors">Iniciar Sesión</Link>
                            <Link to="/registro" className="text-sky-400 font-semibold hover:text-white hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded transition-colors">Registrar Negocio</Link>
                        </nav>

                        {/* Copyright */}
                        <div className="flex items-center gap-2 text-slate-300">
                            <span className="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />
                            <span>© {new Date().getFullYear()} StarLife Perú</span>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
}
