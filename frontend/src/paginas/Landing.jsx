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
    CalendarCheck,
    Clock,
    Sparkles,
    FileText,
    Dumbbell,
    Store,
    Briefcase,
    Mail,
    Award,
    Banknote,
    AlertCircle,
    Smartphone
} from 'lucide-react';

export default function Landing() {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    // Desplazamiento cinemático ultra fluido con requestAnimationFrame y curva easeInOutCubic
    const smoothScrollTo = (targetY) => {
        const startY = window.pageYOffset;
        const distance = targetY - startY;
        if (Math.abs(distance) < 2) return;

        // Duración generosa y perceptible para que la transición se sienta orgánica y fluida (850ms a 1150ms)
        const duration = Math.min(1150, Math.max(850, Math.sqrt(Math.abs(distance)) * 18));
        let startTime = null;

        // Curva easeInOutCubic para aceleración suave y desaceleración elegante sin frenazos
        const easeInOutCubic = (t) => {
            return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        };

        const animationStep = (currentTime) => {
            if (!startTime) startTime = currentTime;
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const ease = easeInOutCubic(progress);

            window.scrollTo(0, startY + distance * ease);

            if (progress < 1) {
                requestAnimationFrame(animationStep);
            }
        };

        requestAnimationFrame(animationStep);
    };

    const scrollToSection = (e, sectionId) => {
        if (e) e.preventDefault();
        setMobileMenuOpen(false);

        const element = document.getElementById(sectionId);
        if (!element) return;

        // Compensación exacta para el header sticky ampliado (88px + margen visual)
        const headerHeight = 92;
        const elementPosition = element.getBoundingClientRect().top;
        const targetScroll = Math.max(0, elementPosition + window.pageYOffset - headerHeight);

        smoothScrollTo(targetScroll);
    };

    return (
        <div className="min-h-screen bg-slate-50 font-sans text-slate-800 antialiased selection:bg-sky-500 selection:text-white">
            {/* Top Corporate Bar — Tonalidad cálida y cristalina */}
            <div className="bg-gradient-to-r from-sky-950 via-slate-900 to-sky-950 text-sky-100/90 text-xs py-2.5 px-4 sm:px-6 lg:px-8 border-b border-sky-900/40">
                <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2 text-center sm:text-left">
                    <div className="flex items-center gap-2">
                        <span className="inline-block w-2 h-2 rounded-full bg-amber-400 animate-pulse shadow-[0_0_8px_rgba(251,191,36,0.8)]"></span>
                        <span className="font-semibold text-white">Planta de Purificación en Chimbote:</span>
                        <span className="text-sky-200/80">Atención a partir de 5 bidones</span>
                    </div>
                    <div className="flex items-center gap-4 text-sky-200/90">
                        <a href="https://wa.me/51942909367" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-white transition">
                            <Phone className="w-3.5 h-3.5 text-sky-400" />
                            <span>WhatsApp Pedidos: 942 909 367</span>
                        </a>
                        <span className="hidden md:inline text-sky-800">|</span>
                        <span className="hidden md:flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-sky-400" />
                            Lun-Sáb: 8am-6pm | Dom: 8am-1pm
                        </span>
                    </div>
                </div>
            </div>

            {/* Navbar — Blanco Cristalino con Sombreado Muy Sutil (Sin Línea Celeste) */}
            <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/50 shadow-[0_4px_18px_-2px_rgba(15,23,42,0.06),0_1px_3px_rgba(15,23,42,0.03)] transition-all">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-[84px] sm:h-[88px]">
                        {/* Logo Prominente y Rediseñado — Tamaño ampliado para máxima notoriedad */}
                        <Link
                            to="/"
                            onClick={(e) => {
                                if (window.location.pathname === '/' || window.location.pathname === '') {
                                    e.preventDefault();
                                    smoothScrollTo(0);
                                }
                            }}
                            className="flex items-center gap-3 group py-1"
                        >
                            <img
                                src="/starlife-logo.webp"
                                alt="StarLife Logo"
                                className="h-[58px] sm:h-[66px] md:h-[72px] w-auto object-contain transition-transform group-hover:scale-105 drop-shadow-xs"
                            />
                        </Link>

                        {/* Desktop Navigation Links */}
                        <nav className="hidden lg:flex items-center gap-8">
                            <a
                                href="#beneficios"
                                onClick={(e) => scrollToSection(e, 'beneficios')}
                                className="text-sm font-semibold text-slate-700 hover:text-sky-600 transition cursor-pointer"
                            >
                                Beneficios
                            </a>
                            <a
                                href="#politica-envases"
                                onClick={(e) => scrollToSection(e, 'politica-envases')}
                                className="text-sm font-semibold text-slate-700 hover:text-sky-600 transition cursor-pointer"
                            >
                                Política de Envases
                            </a>
                            <a
                                href="#sectores"
                                onClick={(e) => scrollToSection(e, 'sectores')}
                                className="text-sm font-semibold text-slate-700 hover:text-sky-600 transition cursor-pointer"
                            >
                                Sectores
                            </a>
                            <a
                                href="#proceso"
                                onClick={(e) => scrollToSection(e, 'proceso')}
                                className="text-sm font-semibold text-slate-700 hover:text-sky-600 transition cursor-pointer"
                            >
                                Cómo Funciona
                            </a>
                            <a
                                href="#contacto"
                                onClick={(e) => scrollToSection(e, 'contacto')}
                                className="text-sm font-semibold text-slate-700 hover:text-sky-600 transition cursor-pointer"
                            >
                                Contacto
                            </a>
                        </nav>

                        {/* Desktop Action Buttons */}
                        <div className="hidden md:flex items-center gap-3">
                            <Link
                                to="/login"
                                className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-sky-700 hover:bg-slate-100 rounded-xl transition duration-150"
                            >
                                Iniciar Sesión
                            </Link>
                            <Link
                                to="/registro"
                                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-gradient-to-r from-sky-600 via-blue-600 to-sky-600 hover:from-sky-500 hover:to-blue-500 rounded-xl shadow-md shadow-sky-600/20 hover:shadow-lg hover:shadow-sky-600/30 transition transform hover:-translate-y-0.5 active:translate-y-0"
                            >
                                <span>Registrar Negocio</span>
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                        </div>

                        {/* Mobile Menu Button */}
                        <div className="flex lg:hidden items-center">
                            <button
                                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                                type="button"
                                aria-label="Abrir menú"
                                className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus:outline-none"
                            >
                                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Mobile Dropdown Menu */}
                {mobileMenuOpen && (
                    <div className="lg:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-3 shadow-xl">
                        <div className="flex flex-col space-y-2">
                            <a href="#beneficios" onClick={(e) => scrollToSection(e, 'beneficios')} className="px-3 py-2 rounded-lg text-base font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-600 cursor-pointer">Beneficios</a>
                            <a href="#politica-envases" onClick={(e) => scrollToSection(e, 'politica-envases')} className="px-3 py-2 rounded-lg text-base font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-600 cursor-pointer">Política de Envases</a>
                            <a href="#sectores" onClick={(e) => scrollToSection(e, 'sectores')} className="px-3 py-2 rounded-lg text-base font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-600 cursor-pointer">Sectores</a>
                            <a href="#proceso" onClick={(e) => scrollToSection(e, 'proceso')} className="px-3 py-2 rounded-lg text-base font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-600 cursor-pointer">Cómo Funciona</a>
                            <a href="#contacto" onClick={(e) => scrollToSection(e, 'contacto')} className="px-3 py-2 rounded-lg text-base font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-600 cursor-pointer">Contacto</a>
                        </div>
                        <div className="pt-3 border-t border-slate-100 flex flex-col gap-2.5">
                            <Link
                                to="/login"
                                onClick={() => setMobileMenuOpen(false)}
                                className="w-full text-center px-4 py-2.5 text-base font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                            >
                                Iniciar Sesión
                            </Link>
                            <Link
                                to="/registro"
                                onClick={() => setMobileMenuOpen(false)}
                                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-base font-semibold text-white bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 rounded-xl shadow-md transition"
                            >
                                <span>Registrar Negocio</span>
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                        </div>
                    </div>
                )}
            </header>

            {/* Hero Section — Luz Natural y Pureza Diurna (Blanco Nítido) */}
            <section className="relative overflow-hidden pt-12 pb-20 md:pt-20 md:pb-28 bg-white">
                {/* Decorative background glow sutil */}
                <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[350px] bg-gradient-to-tr from-sky-200/40 via-cyan-100/30 to-blue-200/30 rounded-full blur-3xl pointer-events-none -z-10" />

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
                        {/* Hero Text */}
                        <div className="text-center lg:text-left">
                            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-100/80 border border-sky-200 text-sky-800 text-xs sm:text-sm font-semibold mb-6 shadow-xs">
                                <Sparkles className="w-4 h-4 text-sky-600" />
                                <span>Distribución a partir de 5 bidones en Chimbote</span>
                            </div>

                            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-5xl xl:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.14]">
                                Abastecimiento continuo de{' '}
                                <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-600 via-cyan-600 to-blue-600">
                                    agua purificada
                                </span>{' '}
                                para tu empresa
                            </h1>

                            <p className="mt-6 text-base sm:text-lg md:text-xl text-slate-600 leading-relaxed max-w-2xl mx-auto lg:mx-0 font-normal">
                                Proveemos bidones de 20L con entregas coordinadas por volumen para gimnasios, bodegas,
                                oficinas y comercios en Chimbote y Nuevo Chimbote.
                            </p>

                            {/* Action Buttons */}
                            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                                <Link
                                    to="/registro"
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-7 py-3.5 text-base font-bold text-white bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 rounded-xl shadow-md shadow-sky-600/20 hover:shadow-lg hover:shadow-sky-600/30 transition transform hover:-translate-y-0.5 active:translate-y-0"
                                >
                                    <span>Comenzar Ahora</span>
                                    <ArrowRight className="w-4 h-4" />
                                </Link>

                                <Link
                                    to="/login"
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 text-base font-bold text-slate-700 bg-white border border-slate-300/80 hover:bg-slate-50 hover:border-slate-400 rounded-xl shadow-xs transition"
                                >
                                    <span>Acceso a Clientes</span>
                                </Link>
                            </div>

                            {/* Value checklist */}
                            <div className="mt-10 pt-8 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
                                <div className="flex items-center gap-2.5">
                                    <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
                                    <span className="text-xs sm:text-sm font-semibold text-slate-700">Canje 1x1 multimarca</span>
                                </div>
                                <div className="flex items-center gap-2.5">
                                    <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
                                    <span className="text-xs sm:text-sm font-semibold text-slate-700">Pagos en Efectivo o Yape</span>
                                </div>
                            </div>
                        </div>

                        {/* Hero Image — Sin tarjeta sobre la imagen */}
                        <div className="relative w-full h-[400px] sm:h-[500px] rounded-3xl overflow-hidden shadow-2xl shadow-sky-900/20 border-4 border-white group">
                            <img
                                src="/abstract-hero.jpg"
                                alt="Agua purificada StarLife"
                                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                            />

                            {/* Gradient Overlay & Text — Original limpio y nítido */}
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/40 to-transparent flex flex-col justify-end p-6 sm:p-10 pointer-events-none">
                                <h3 className="text-white font-extrabold text-2xl sm:text-3xl leading-tight drop-shadow-lg max-w-[85%]">
                                    Pureza y Frescura en cada Gota
                                </h3>
                                <div className="w-12 h-1.5 bg-sky-500 rounded-full mt-4 mb-3 shadow-[0_0_10px_rgba(14,165,233,0.5)]"></div>
                                <span className="text-sky-100 text-sm sm:text-base font-medium drop-shadow-md">
                                    Bidones Retornables de 20L
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Benefits Section — Fondo Celeste Cristalino Notorio con Sombra Ambiental Fluida */}
            <section id="beneficios" className="scroll-mt-24 pt-20 pb-0 bg-gradient-to-b from-[#e1eff9] via-[#edf6fd] to-[#dbeef8] relative">
                {/* Sombra ambiental fluida hacia abajo (sin línea de color) */}
                <div className="absolute top-0 left-0 right-0 h-10 bg-gradient-to-b from-slate-900/[0.08] via-slate-900/[0.02] to-transparent pointer-events-none" />

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="text-center max-w-3xl mx-auto">
                        <span className="text-xs uppercase font-extrabold tracking-wider text-sky-700 bg-white px-3.5 py-1.5 rounded-full border border-sky-200/80 shadow-xs">
                            Por qué elegir StarLife
                        </span>
                        <h2 className="mt-4 text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                            Procesos estandarizados para la mejor calidad de agua
                        </h2>
                        <p className="mt-4 text-base sm:text-lg text-slate-600 font-normal">
                            Atendemos exclusivamente requerimientos comerciales <strong>a partir de 5 bidones</strong>, garantizando un servicio eficiente y de calidad.
                        </p>
                    </div>

                    {/* 3 Main Benefit Cards con relieve tridimensional flotante */}
                    <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
                        {/* Card 1: Purificación */}
                        <div className="relative group bg-white rounded-3xl p-8 border border-slate-200/90 hover:border-sky-300 shadow-md shadow-slate-200/60 hover:shadow-2xl hover:shadow-sky-500/15 transition-all duration-300 hover:-translate-y-1.5 flex flex-col justify-between overflow-hidden">
                            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-400 via-cyan-400 to-sky-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                            <div>
                                <div className="w-14 h-14 rounded-2xl bg-sky-50 border border-sky-200/80 text-sky-600 flex items-center justify-center mb-6 shadow-xs group-hover:scale-105 group-hover:bg-sky-600 group-hover:text-white group-hover:border-sky-600 transition-all duration-300">
                                    <Droplets className="w-7 h-7" />
                                </div>
                                <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-sky-600 bg-sky-50 px-2.5 py-1 rounded-full border border-sky-200/60 mb-3">
                                    Filtración Avanzada
                                </span>
                                <h3 className="text-xl font-bold text-slate-900 group-hover:text-sky-950 transition-colors">
                                    Proceso de Purificación Real
                                </h3>
                                <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
                                    El agua pasa por múltiples etapas: ablandador con retrolavado de sal para reducir dureza/sarro, filtración por carbón activado, sistema de ósmosis inversa y desinfección final por ozonización.
                                </p>
                            </div>
                            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs font-semibold text-sky-700">
                                <CheckCircle className="w-4 h-4 text-sky-500 shrink-0" />
                                <span>Ósmosis Inversa + Ozonización</span>
                            </div>
                        </div>

                        {/* Card 2: Reposición */}
                        <div className="relative group bg-white rounded-3xl p-8 border border-slate-200/90 hover:border-blue-300 shadow-md shadow-slate-200/60 hover:shadow-2xl hover:shadow-blue-500/15 transition-all duration-300 hover:-translate-y-1.5 flex flex-col justify-between overflow-hidden">
                            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-400 via-sky-400 to-blue-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                            <div>
                                <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-200/80 text-blue-600 flex items-center justify-center mb-6 shadow-xs group-hover:scale-105 group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-600 transition-all duration-300">
                                    <Truck className="w-7 h-7" />
                                </div>
                                <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200/60 mb-3">
                                    Logística B2B
                                </span>
                                <h3 className="text-xl font-bold text-slate-900 group-hover:text-blue-950 transition-colors">
                                    Reparto Organizado
                                </h3>
                                <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
                                    Entregas en Chimbote y zonas urbanas de Nuevo Chimbote coordinadas por volumen y turno de ruta. Pedido mínimo de 5 bidones para asegurar cobertura oportuna a nuestros clientes comerciales.
                                </p>
                            </div>
                            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs font-semibold text-blue-700">
                                <CheckCircle className="w-4 h-4 text-blue-500 shrink-0" />
                                <span>A partir de 5 bidones en ruta</span>
                            </div>
                        </div>

                        {/* Card 3: Pagos y Flexibilidad */}
                        <div className="relative group bg-white rounded-3xl p-8 border border-slate-200/90 hover:border-cyan-300 shadow-md shadow-slate-200/60 hover:shadow-2xl hover:shadow-cyan-500/15 transition-all duration-300 hover:-translate-y-1.5 flex flex-col justify-between overflow-hidden">
                            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-400 via-sky-400 to-teal-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                            <div>
                                <div className="w-14 h-14 rounded-2xl bg-cyan-50 border border-cyan-200/80 text-cyan-700 flex items-center justify-center mb-6 shadow-xs group-hover:scale-105 group-hover:bg-cyan-600 group-hover:text-white group-hover:border-cyan-600 transition-all duration-300">
                                    <Banknote className="w-7 h-7" />
                                </div>
                                <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-cyan-700 bg-cyan-50 px-2.5 py-1 rounded-full border border-cyan-200/60 mb-3">
                                    Cero Comisiones
                                </span>
                                <h3 className="text-xl font-bold text-slate-900 group-hover:text-cyan-950 transition-colors">
                                    Pagos Simples
                                </h3>
                                <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
                                    Cancela tu pedido contra entrega en efectivo o mediante Yape/Transferencia. Sin comisiones bancarias ni pasarelas engorrosas; solo envías la captura por WhatsApp y listo.
                                </p>
                            </div>
                            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs font-semibold text-cyan-800">
                                <CheckCircle className="w-4 h-4 text-cyan-600 shrink-0" />
                                <span>Efectivo o Yape al recibir</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Transición Fluida: Inmersión hacia el Fondo Marino (Beneficios -> Política de Envases) */}
                <div className="w-full overflow-hidden leading-none -mb-px mt-16 text-slate-950">
                    <svg
                        className="relative block w-full h-10 sm:h-14 lg:h-18 fill-current"
                        viewBox="0 0 1440 80"
                        preserveAspectRatio="none"
                    >
                        <path d="M0,25 C320,70 540,15 760,50 C980,85 1220,30 1440,60 L1440,80 L0,80 Z" />
                    </svg>
                </div>
            </section>

            {/* Política de Envases — Fondo marino profundo con destellos cristalinos y glassmorphism */}
            <section id="politica-envases" className="scroll-mt-24 pt-16 pb-0 bg-gradient-to-b from-slate-950 via-sky-950 to-slate-950 text-white relative overflow-hidden">
                {/* Orbes de luz marina y calidez solar */}
                <div className="absolute top-1/4 right-0 w-[500px] h-[500px] bg-cyan-400/15 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute bottom-10 left-10 w-[450px] h-[450px] bg-amber-400/15 rounded-full blur-3xl pointer-events-none" />

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                        <div>
                            <span className="text-xs uppercase font-extrabold tracking-wider text-amber-300 bg-amber-400/10 px-3.5 py-1.5 rounded-full border border-amber-400/30">
                                Condiciones de Servicio
                            </span>
                            <h2 className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                                Política clara de envases retornables
                            </h2>
                            <p className="mt-4 text-sky-100/80 text-base sm:text-lg leading-relaxed">
                                En StarLife somos transparentes. Para mantener nuestros estándares de calidad en el envasado, aplicamos las siguientes políticas al momento del canje de bidones de 20L.
                            </p>

                            <div className="mt-8 space-y-6">
                                <div className="flex items-start gap-4">
                                    <div className="p-3 rounded-2xl bg-white/[0.08] backdrop-blur-md border border-white/10 text-emerald-400 shrink-0">
                                        <CheckCircle className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-white text-lg">Canje 1x1 Multimarca</h4>
                                        <p className="text-sm text-sky-100/70 mt-1 leading-relaxed">
                                            Aceptamos bidones retornables de 20L de cualquier otra marca comercial siempre y cuando se encuentren en <strong>buen estado y sin roturas</strong>.
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-4">
                                    <div className="p-3 rounded-2xl bg-white/[0.08] backdrop-blur-md border border-white/10 text-amber-400 shrink-0">
                                        <AlertCircle className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-white text-lg">Recepción de Envases</h4>
                                        <p className="text-sm text-sky-100/70 mt-1 leading-relaxed">
                                            Al momento de la entrega, el repartidor inspeccionará el envase vacío. <strong>Si el envase presenta rajaduras, agujeros o está roto, no será aceptado</strong> como canje.
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-4">
                                    <div className="p-3 rounded-2xl bg-white/[0.08] backdrop-blur-md border border-white/10 text-sky-400 shrink-0">
                                        <ShieldCheck className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-white text-lg">Clientes Sin Envases</h4>
                                        <p className="text-sm text-sky-100/70 mt-1 leading-relaxed">
                                            ¿Eres cliente nuevo y no tienes bidones vacíos? No hay problema. Durante tu pedido web puedes <strong>comprar los envases físicos</strong> necesarios y cancelarlos contra entrega junto con el agua.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Decorative Info Card con glassmorphism ultra-cristalino */}
                        <div className="bg-white/[0.08] backdrop-blur-xl rounded-3xl p-8 sm:p-10 border border-white/20 shadow-2xl shadow-sky-950/80 lg:ml-auto w-full max-w-md">
                            <h3 className="text-2xl font-bold text-white mb-2">
                                ¿Necesitas comprar envases?
                            </h3>
                            <p className="text-sm text-sky-200/80 mb-6">
                                Adquiere bidones nuevos de policarbonato al registrar tu pedido.
                            </p>

                            <div className="p-5 bg-slate-950/60 rounded-2xl border border-white/10 flex flex-col gap-3">
                                <div className="flex justify-between items-center pb-3 border-b border-white/10">
                                    <span className="text-sky-200/80 text-sm">Agua Purificada (Líquido)</span>
                                    <span className="font-bold text-white">Precio B2B</span>
                                </div>
                                <div className="flex justify-between items-center pb-3 border-b border-white/10">
                                    <span className="text-sky-200/80 text-sm">Envase Vacío 20L (Si no tienes)</span>
                                    <span className="font-bold text-white">Costo Único</span>
                                </div>
                                <div className="flex justify-between items-center pt-2">
                                    <span className="text-sky-300 font-bold">Pago Contra Entrega</span>
                                    <Banknote className="w-5 h-5 text-emerald-400" />
                                </div>
                            </div>
                            <div className="mt-6 text-center">
                                <Link
                                    to="/registro"
                                    className="inline-flex w-full items-center justify-center gap-2 px-6 py-3.5 text-sm font-bold text-white bg-gradient-to-r from-sky-500 via-blue-600 to-sky-500 hover:from-sky-400 hover:to-blue-500 rounded-xl shadow-lg shadow-sky-500/25 transition transform hover:-translate-y-0.5 active:translate-y-0"
                                >
                                    Solicitar Pedido Inicial
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Transición Fluida: Emergencia a la Superficie (Política de Envases -> Sectores) */}
                <div className="w-full overflow-hidden leading-none -mb-px mt-16 text-white">
                    <svg
                        className="relative block w-full h-10 sm:h-14 lg:h-18 fill-current"
                        viewBox="0 0 1440 80"
                        preserveAspectRatio="none"
                    >
                        <path d="M0,55 C260,15 520,70 780,25 C1040,-10 1260,55 1440,30 L1440,80 L0,80 Z" />
                    </svg>
                </div>
            </section>

            {/* Sectores que Atendemos — Fondo Blanco Puro Limpio */}
            <section id="sectores" className="scroll-mt-24 py-20 bg-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center max-w-3xl mx-auto">
                        <span className="text-xs uppercase font-extrabold tracking-wider text-sky-600 bg-white px-3.5 py-1.5 rounded-full border border-sky-200/80 shadow-2xs">
                            Soluciones por Industria
                        </span>
                        <h2 className="mt-4 text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                            Atendemos los requerimientos de tu tipo de negocio
                        </h2>
                        <p className="mt-4 text-base sm:text-lg text-slate-600 font-normal">
                            Abastecimiento adaptado a los flujos y demandas específicas de cada rubro en Chimbote.
                        </p>
                    </div>

                    <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {/* Gimnasios */}
                        <div className="relative group bg-white/95 backdrop-blur-xs p-6 rounded-2xl border border-slate-200/80 hover:border-orange-300 shadow-sm hover:shadow-xl hover:shadow-orange-500/10 transition-all duration-300 hover:-translate-y-1 overflow-hidden">
                            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-400 to-amber-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                            <div className="w-12 h-12 rounded-xl bg-orange-50 border border-orange-200/60 text-orange-600 flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110">
                                <Dumbbell className="w-6 h-6" />
                            </div>
                            <h4 className="text-lg font-bold text-slate-900">Gimnasios y Crossfit</h4>
                            <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                                Abastecimiento de alta rotación (a partir de 5 bidones) para mantener hidratados a tus deportistas.
                            </p>
                        </div>

                        {/* Bodegas */}
                        <div className="relative group bg-white/95 backdrop-blur-xs p-6 rounded-2xl border border-slate-200/80 hover:border-emerald-300 shadow-sm hover:shadow-xl hover:shadow-emerald-500/10 transition-all duration-300 hover:-translate-y-1 overflow-hidden">
                            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-400 to-teal-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                            <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200/60 text-emerald-600 flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110">
                                <Store className="w-6 h-6" />
                            </div>
                            <h4 className="text-lg font-bold text-slate-900">Bodegas y Minimarkets</h4>
                            <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                                Asegura stock constante para reventa con entregas programadas según ruta y volumen.
                            </p>
                        </div>

                        {/* Oficinas */}
                        <div className="relative group bg-white/95 backdrop-blur-xs p-6 rounded-2xl border border-slate-200/80 hover:border-sky-300 shadow-sm hover:shadow-xl hover:shadow-sky-500/10 transition-all duration-300 hover:-translate-y-1 overflow-hidden">
                            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-400 to-blue-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                            <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-200/60 text-sky-600 flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110">
                                <Briefcase className="w-6 h-6" />
                            </div>
                            <h4 className="text-lg font-bold text-slate-900">Oficinas y Consultorios</h4>
                            <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                                Dispensadores con agua fresca sin interrumpir tu jornada, despachos coordinados para empresas.
                            </p>
                        </div>

                        {/* Plantas e Industria */}
                        <div className="relative group bg-white/95 backdrop-blur-xs p-6 rounded-2xl border border-slate-200/80 hover:border-blue-300 shadow-sm hover:shadow-xl hover:shadow-blue-500/10 transition-all duration-300 hover:-translate-y-1 overflow-hidden">
                            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-400 to-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                            <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200/60 text-blue-600 flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110">
                                <Building2 className="w-6 h-6" />
                            </div>
                            <h4 className="text-lg font-bold text-slate-900">Industrias y Talleres</h4>
                            <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                                Volumen a gran escala para plantas o talleres en zonas urbanas de Chimbote y Nuevo Chimbote.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* B2B Flow Section (Cómo funciona) — Fondo Celeste Cristalino Notorio con Sombra Ambiental Fluida */}
            <section id="proceso" className="scroll-mt-24 pt-20 pb-0 bg-gradient-to-b from-[#e1eff9] via-[#edf6fd] to-[#dbeef8] relative">
                {/* Sombra ambiental fluida hacia abajo (sin línea de color) */}
                <div className="absolute top-0 left-0 right-0 h-10 bg-gradient-to-b from-slate-900/[0.08] via-slate-900/[0.02] to-transparent pointer-events-none" />

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="text-center max-w-3xl mx-auto">
                        <span className="text-xs uppercase font-extrabold tracking-wider text-sky-700 bg-white px-3.5 py-1.5 rounded-full border border-sky-200/80 shadow-xs">
                            Proceso de Compra
                        </span>
                        <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                            ¿Cómo pedir agua <span className="text-slate-900 font-extrabold">Star</span><span className="text-sky-500 font-extrabold">Life</span>?
                        </h2>
                        <p className="mt-4 text-base sm:text-lg text-slate-600 font-normal">
                            Un flujo simple y transparente sin pasarelas de pago engorrosas.
                        </p>
                    </div>

                    <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10 lg:gap-16 relative">
                        {/* Step 1 */}
                        <div className="relative z-10 bg-white hover:bg-slate-50/60 rounded-3xl p-8 border border-slate-200/90 hover:border-sky-300 shadow-md shadow-slate-200/60 hover:shadow-2xl hover:shadow-sky-500/15 transition-all duration-300 text-center flex flex-col items-center group">
                            {/* Desktop Connector 1 -> 2 (Centrado en el gap de 64px con 16px libres a cada lado) */}
                            <div className="hidden lg:flex items-center justify-center absolute top-1/2 -translate-y-1/2 -translate-x-1/2 left-[calc(100%+2rem)] z-20 pointer-events-none">
                                <div className="w-8 h-8 rounded-full bg-white border border-sky-300 shadow-md shadow-sky-500/10 text-sky-600 flex items-center justify-center">
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </div>
                            </div>

                            <div className="w-16 h-16 rounded-2xl bg-white border-2 border-sky-500 shadow-md shadow-sky-500/15 flex items-center justify-center text-xl font-extrabold text-sky-600 mb-6 group-hover:scale-105 transition-transform">
                                01
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 group-hover:text-sky-950 transition-colors">Genera tu Pedido Web</h3>
                            <p className="mt-3 text-sm text-slate-600 leading-relaxed font-normal">
                                Regístrate e ingresa tu solicitud (mínimo 5 bidones). Selecciona si requieres canje de envases o si comprarás bidones físicos nuevos en esta orden.
                            </p>
                        </div>

                        {/* Step 2 */}
                        <div className="relative z-10 bg-white hover:bg-slate-50/60 rounded-3xl p-8 border border-slate-200/90 hover:border-blue-300 shadow-md shadow-slate-200/60 hover:shadow-2xl hover:shadow-blue-500/15 transition-all duration-300 text-center flex flex-col items-center group">
                            {/* Desktop Connector 2 -> 3 (Centrado en el gap de 64px con 16px libres a cada lado) */}
                            <div className="hidden lg:flex items-center justify-center absolute top-1/2 -translate-y-1/2 -translate-x-1/2 left-[calc(100%+2rem)] z-20 pointer-events-none">
                                <div className="w-8 h-8 rounded-full bg-white border border-blue-300 shadow-md shadow-blue-500/10 text-blue-600 flex items-center justify-center">
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </div>
                            </div>

                            <div className="w-16 h-16 rounded-2xl bg-white border-2 border-blue-600 shadow-md shadow-blue-600/15 flex items-center justify-center text-xl font-extrabold text-blue-600 mb-6 group-hover:scale-105 transition-transform">
                                02
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 group-hover:text-blue-950 transition-colors">Coordina la Entrega</h3>
                            <p className="mt-3 text-sm text-slate-600 leading-relaxed font-normal">
                                Tu pedido será programado en la ruta según tu ubicación en Chimbote o Nuevo Chimbote y el volumen solicitado. Te confirmaremos el turno de reparto.
                            </p>
                        </div>

                        {/* Step 3 */}
                        <div className="relative z-10 bg-white hover:bg-slate-50/60 rounded-3xl p-8 border border-slate-200/90 hover:border-cyan-300 shadow-md shadow-slate-200/60 hover:shadow-2xl hover:shadow-cyan-500/15 transition-all duration-300 text-center flex flex-col items-center group">
                            <div className="w-16 h-16 rounded-2xl bg-white border-2 border-cyan-600 shadow-md shadow-cyan-600/15 flex items-center justify-center text-xl font-extrabold text-cyan-700 mb-6 group-hover:scale-105 transition-transform">
                                03
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 group-hover:text-cyan-950 transition-colors">Recibe y Paga</h3>
                            <p className="mt-3 text-sm text-slate-600 leading-relaxed text-left font-normal">
                                <span className="block mb-2"><strong>Efectivo:</strong> Abona directamente al repartidor al recibir tu pedido.</span>
                                <span className="block"><strong>Yape / Transferencia:</strong> Envía la captura del pago a nuestro WhatsApp indicando tu nombre o negocio para validar el pedido.</span>
                            </p>
                        </div>
                    </div>

                    <div className="mt-14 text-center">
                        <Link
                            to="/registro"
                            className="inline-flex items-center gap-3 px-8 py-3.5 text-base font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-md transition transform hover:-translate-y-0.5"
                        >
                            <span>Hacer mi primer pedido</span>
                            <ArrowRight className="w-4 h-4 text-sky-400" />
                        </Link>
                    </div>
                </div>

                {/* Transición Fluida Orgánica (Ola de Agua hacia el Fondo Marino) */}
                <div className="w-full overflow-hidden leading-none -mb-px mt-16 text-slate-950">
                    <svg
                        className="relative block w-full h-10 sm:h-16 lg:h-20 fill-current"
                        viewBox="0 0 1440 100"
                        preserveAspectRatio="none"
                    >
                        <path d="M0,32L60,42.7C120,53,240,75,360,74.7C480,75,600,53,720,48C840,43,960,53,1080,64C1200,75,1320,85,1380,90.7L1440,96L1440,100L1380,100C1320,100,1200,100,1080,100C960,100,840,100,720,100C600,100,480,100,360,100C240,100,120,100,60,100L0,100Z"></path>
                    </svg>
                </div>
            </section>

            {/* Direct Contact, Coverage & Corporate Footer — Hub B2B Simétrico y Elegante */}
            <footer id="contacto" className="scroll-mt-24 bg-gradient-to-b from-slate-950 via-sky-950 to-slate-950 text-white relative overflow-hidden pt-12 pb-10">
                {/* Reflejos de luz ambiental oceánica */}
                <div className="absolute top-10 right-20 w-80 h-80 bg-cyan-400/10 rounded-full blur-3xl pointer-events-none -z-10" />
                <div className="absolute bottom-10 left-20 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl pointer-events-none -z-10" />

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    {/* Centered Heading */}
                    <div className="text-center max-w-3xl mx-auto mb-12">
                        <span className="text-xs uppercase font-extrabold tracking-wider text-sky-300 bg-sky-500/10 px-3.5 py-1.5 rounded-full border border-sky-400/30 shadow-xs">
                            Atención Comercial & Reparto
                        </span>
                        <h2 className="mt-3.5 text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight">
                            Abastecimiento continuo para tu empresa en Chimbote
                        </h2>
                        <p className="mt-3 text-sky-100/80 text-sm sm:text-base leading-relaxed font-normal">
                            Unidades de reparto coordinadas por volumen y turnos comerciales a partir de 5 bidones retornables de 20L.
                        </p>
                    </div>

                    {/* 3 Balanced Frosted Glass Cards (Equal Height & High Symmetry) */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 items-stretch">
                        {/* Card 1: Cobertura */}
                        <div className="bg-white/[0.08] backdrop-blur-xl border border-sky-500/30 hover:border-sky-400/50 hover:bg-white/[0.11] rounded-3xl p-7 shadow-xl shadow-sky-950/40 transition-all flex flex-col justify-between relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-24 h-24 bg-sky-500/10 rounded-full blur-xl pointer-events-none" />
                            <div>
                                <div className="w-12 h-12 rounded-2xl bg-sky-500/20 text-sky-400 border border-sky-400/30 flex items-center justify-center mb-5 shadow-xs">
                                    <MapPin className="w-6 h-6" />
                                </div>
                                <h3 className="text-lg font-bold text-white mb-2">Zonas de Reparto</h3>
                                <p className="text-xs sm:text-sm text-sky-100/75 leading-relaxed font-normal">
                                    Chimbote Centro (casco urbano y comerciales) y Nuevo Chimbote (principales urbanizaciones y empresas).
                                </p>
                            </div>
                            <div className="mt-6 pt-4 border-t border-sky-400/20 flex items-center gap-2 text-xs font-semibold text-sky-300">
                                <CheckCircle className="w-4 h-4 text-sky-400 shrink-0" />
                                <span>Rutas diarias programadas</span>
                            </div>
                        </div>

                        {/* Card 2: Horarios */}
                        <div className="bg-white/[0.08] backdrop-blur-xl border border-sky-500/30 hover:border-sky-400/50 hover:bg-white/[0.11] rounded-3xl p-7 shadow-xl shadow-sky-950/40 transition-all flex flex-col justify-between relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-24 h-24 bg-sky-500/10 rounded-full blur-xl pointer-events-none" />
                            <div>
                                <div className="w-12 h-12 rounded-2xl bg-sky-500/20 text-sky-400 border border-sky-400/30 flex items-center justify-center mb-5 shadow-xs">
                                    <Clock className="w-6 h-6" />
                                </div>
                                <h3 className="text-lg font-bold text-white mb-2">Horarios de Atención</h3>
                                <div className="text-xs sm:text-sm text-sky-100/75 leading-relaxed font-normal space-y-1">
                                    <p><strong>Lunes a Sábado:</strong> 8:00 AM – 1:00 PM y 2:00 PM – 6:00 PM</p>
                                    <p><strong>Domingos:</strong> 8:00 AM – 1:00 PM</p>
                                </div>
                            </div>
                            <div className="mt-6 pt-4 border-t border-sky-400/20 flex items-center gap-2 text-xs font-semibold text-sky-300">
                                <CheckCircle className="w-4 h-4 text-sky-400 shrink-0" />
                                <span>Despacho y planta activos</span>
                            </div>
                        </div>

                        {/* Card 3: WhatsApp Action */}
                        <div className="bg-white/[0.08] backdrop-blur-xl border border-emerald-500/30 hover:border-emerald-400/50 hover:bg-white/[0.11] rounded-3xl p-7 shadow-xl shadow-sky-950/40 transition-all flex flex-col justify-between relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-xl pointer-events-none" />
                            <div>
                                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mb-5 shadow-xs">
                                    <Phone className="w-6 h-6" />
                                </div>
                                <h3 className="text-lg font-bold text-white mb-2">Canal Directo WhatsApp</h3>
                                <p className="text-xs sm:text-sm text-sky-100/75 leading-relaxed font-normal">
                                    Coordina pedidos por volumen a partir de 5 bidones o envía tu comprobante Yape para validación inmediata.
                                </p>
                            </div>
                            <div className="mt-6">
                                <a
                                    href="https://wa.me/51942909367"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 text-sm font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 rounded-xl shadow-lg shadow-emerald-500/25 transition transform hover:-translate-y-0.5 active:translate-y-0"
                                >
                                    <Phone className="w-4 h-4" />
                                    <span>WhatsApp: 942 909 367</span>
                                </a>
                            </div>
                        </div>
                    </div>

                    {/* Integrated Bottom Row: Brand, Quick Navigation & Copyright */}
                    <div className="mt-14 pt-8 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-6 text-xs text-sky-100/70">
                        {/* Brand info */}
                        <div className="flex items-center gap-3.5">
                            <div className="inline-flex items-center bg-white/95 p-1.5 rounded-lg border border-white/20 shadow-xs">
                                <img src="/starlife-logo.webp" alt="StarLife Logo" className="h-8 w-auto" />
                            </div>
                            <span className="text-sky-100/60 max-w-xs hidden sm:inline leading-snug font-normal">
                                Purificación en Chimbote. Bidones retornables 20L B2B.
                            </span>
                        </div>

                        {/* Quick Navigation Links */}
                        <nav className="flex flex-wrap justify-center gap-5 font-medium text-sky-200/80">
                            <a href="#beneficios" onClick={(e) => scrollToSection(e, 'beneficios')} className="hover:text-amber-300 transition cursor-pointer">Beneficios</a>
                            <a href="#politica-envases" onClick={(e) => scrollToSection(e, 'politica-envases')} className="hover:text-amber-300 transition cursor-pointer">Política de Envases</a>
                            <a href="#sectores" onClick={(e) => scrollToSection(e, 'sectores')} className="hover:text-amber-300 transition cursor-pointer">Sectores</a>
                            <a href="#proceso" onClick={(e) => scrollToSection(e, 'proceso')} className="hover:text-amber-300 transition cursor-pointer">Cómo Funciona</a>
                            <Link to="/login" className="hover:text-amber-300 transition">Iniciar Sesión</Link>
                            <Link to="/registro" className="text-sky-300 font-semibold hover:text-white transition">Registrar Negocio</Link>
                        </nav>

                        {/* Copyright */}
                        <div className="flex items-center gap-2 text-sky-100/50">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                            <span>© {new Date().getFullYear()} StarLife Perú</span>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
}
