import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
    Droplets,
    Store,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
    ArrowLeft,
    AlertCircle,
    Factory,
    Truck,
    Phone,
    X,
    ChevronDown,
    ChevronUp,
    FileText,
    CheckCircle2
} from 'lucide-react';

export default function Auth({ modoInicial }) {
    const navigate = useNavigate();
    const location = useLocation();

    // Determinar modo activo según la ruta actual ('login' | 'registro')
    const rutaModo = location.pathname.includes('registro') ? 'registro' : 'login';
    const [modo, setModo] = useState(modoInicial || rutaModo);
    const [fase, setFase] = useState('idle'); // 'idle' | 'exiting' | 'entering'
    const [direccion, setDireccion] = useState('forward'); // 'forward' (login->reg) | 'backward' (reg->login)
    const timeoutRef = useRef(null);

    // ==========================================
    // ESTADOS DE LOGIN
    // ==========================================
    const [tipoAcceso, setTipoAcceso] = useState('cliente'); // 'cliente' | 'caja' | 'repartidor'
    const [identificadorLogin, setIdentificadorLogin] = useState('943000000');
    const [passwordLogin, setPasswordLogin] = useState('123456');
    const [mostrarPasswordLogin, setMostrarPasswordLogin] = useState(false);
    const [cargandoLogin, setCargandoLogin] = useState(false);
    const [errorLogin, setErrorLogin] = useState('');
    const [olvidoModal, setOlvidoModal] = useState(false);

    // ==========================================
    // ESTADOS DE REGISTRO
    // ==========================================
    const [nombreReg, setNombreReg] = useState('');
    const [celularReg, setCelularReg] = useState('');
    const [passwordReg, setPasswordReg] = useState('');
    const [confirmarPasswordReg, setConfirmarPasswordReg] = useState('');
    const [mostrarPasswordReg, setMostrarPasswordReg] = useState(false);
    const [rucReg, setRucReg] = useState('');
    const [mostrarRucReg, setMostrarRucReg] = useState(false);
    const [aceptarTerminos, setAceptarTerminos] = useState(false);
    const [cargandoReg, setCargandoReg] = useState(false);
    const [errorReg, setErrorReg] = useState('');

    // Sincronizar si el usuario navega con botones Adelante/Atrás del navegador
    useEffect(() => {
        if (rutaModo !== modo) {
            const nuevaDir = rutaModo === 'registro' ? 'forward' : 'backward';
            setDireccion(nuevaDir);
            setFase('exiting');
            timeoutRef.current = setTimeout(() => {
                setModo(rutaModo);
                setFase('entering');
                requestAnimationFrame(() => {
                    timeoutRef.current = setTimeout(() => {
                        setFase('idle');
                    }, 20);
                });
            }, 140);
        }
        return () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, [rutaModo]);

    // Transición fluida in-place de Emil Kowalski
    const transicionarA = (nuevoModo) => {
        if (nuevoModo === modo || fase !== 'idle') return;

        const nuevaDir = nuevoModo === 'registro' ? 'forward' : 'backward';
        setDireccion(nuevaDir);
        setFase('exiting');

        timeoutRef.current = setTimeout(() => {
            setModo(nuevoModo);
            navigate(nuevoModo === 'registro' ? '/registro' : '/login', { replace: false });
            setFase('entering');

            requestAnimationFrame(() => {
                timeoutRef.current = setTimeout(() => {
                    setFase('idle');
                }, 20);
            });
        }, 140);
    };

    // Accesibilidad: Tecla Escape para cerrar modal de recuperación
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && olvidoModal) {
                setOlvidoModal(false);
            }
        };
        if (olvidoModal) window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [olvidoModal]);

    // Selector de acceso rápido en Login
    const cambiarApartado = (nuevoTipo) => {
        setTipoAcceso(nuevoTipo);
        setErrorLogin('');
        if (nuevoTipo === 'cliente') {
            setIdentificadorLogin('943000000');
            setPasswordLogin('123456');
        } else if (nuevoTipo === 'caja') {
            setIdentificadorLogin('caja@starlife.pe');
            setPasswordLogin('123456');
        } else if (nuevoTipo === 'repartidor') {
            setIdentificadorLogin('chofer@starlife.pe');
            setPasswordLogin('123456');
        }
    };

    // ==========================================
    // SUBMIT: LOGIN
    // ==========================================
    const handleSubmitLogin = (e) => {
        e.preventDefault();
        setErrorLogin('');

        const idLimpio = identificadorLogin.trim();
        if (!idLimpio) {
            setErrorLogin('Ingresa tus credenciales de acceso.');
            return;
        }
        if (!passwordLogin.trim()) {
            setErrorLogin('Ingresa tu contraseña.');
            return;
        }

        setCargandoLogin(true);

        setTimeout(() => {
            setCargandoLogin(false);
            const lower = idLimpio.toLowerCase();
            let rol = 'cliente_b2b';
            let destino = '/cliente';
            let nombreUsuario = idLimpio.length > 2 ? idLimpio : 'Cliente StarLife';

            if (tipoAcceso === 'caja' || lower.includes('caja') || lower.includes('planta')) {
                rol = 'planta_operador';
                destino = '/planta/caja';
                nombreUsuario = 'Empleado de Caja y Planta';
            } else if (tipoAcceso === 'repartidor' || lower.includes('chofer') || lower.includes('repartidor')) {
                rol = 'repartidor_ruta';
                destino = '/reparto';
                nombreUsuario = 'Repartidor en Ruta';
            }

            const usuarioAutenticado = {
                identificador: idLimpio,
                telefono: /^\d{9}$/.test(idLimpio) ? idLimpio : '',
                email: idLimpio.includes('@') ? idLimpio : '',
                nombre: nombreUsuario,
                razonSocial: nombreUsuario,
                rol,
                loginAt: new Date().toISOString()
            };
            localStorage.setItem('starlife_usuario', JSON.stringify(usuarioAutenticado));
            navigate(destino);
        }, 350);
    };

    // ==========================================
    // SUBMIT: REGISTRO
    // ==========================================
    const handleSubmitRegistro = (e) => {
        e.preventDefault();
        setErrorReg('');

        if (!nombreReg.trim()) {
            setErrorReg('Ingresa el nombre de tu negocio o nombre personal.');
            return;
        }
        if (!/^\d{9}$/.test(celularReg)) {
            setErrorReg('El celular debe tener exactamente 9 dígitos numéricos.');
            return;
        }
        if (passwordReg.length < 6) {
            setErrorReg('La contraseña debe tener al menos 6 caracteres.');
            return;
        }
        if (passwordReg !== confirmarPasswordReg) {
            setErrorReg('Las contraseñas no coinciden.');
            return;
        }
        if (!aceptarTerminos) {
            setErrorReg('Debes aceptar los Términos de Servicio y la Política de Privacidad.');
            return;
        }

        setCargandoReg(true);

        setTimeout(() => {
            setCargandoReg(false);
            const nuevoUsuario = {
                nombre: nombreReg.trim(),
                razonSocial: nombreReg.trim(),
                telefono: celularReg,
                email: '',
                ruc: rucReg.trim() || null,
                rol: 'cliente_b2b',
                registroAt: new Date().toISOString()
            };
            localStorage.setItem('starlife_usuario', JSON.stringify(nuevoUsuario));
            navigate('/cliente');
        }, 400);
    };

    // Indicador de fortaleza de contraseña
    const fortalezaPassword = () => {
        if (!passwordReg) return { porcentaje: 0, texto: '', color: 'bg-slate-200' };
        if (passwordReg.length < 4) return { porcentaje: 25, texto: 'Débil', color: 'bg-rose-500' };
        if (passwordReg.length < 6) return { porcentaje: 50, texto: 'Regular', color: 'bg-amber-500' };
        if (passwordReg.length < 8) return { porcentaje: 75, texto: 'Buena', color: 'bg-sky-600' };
        return { porcentaje: 100, texto: 'Fuerte', color: 'bg-emerald-600' };
    };
    const fuerza = fortalezaPassword();

    // Dinámica de clases de transición Emil Kowalski
    // Opacidad + TranslateX + Micro-blur(2px)
    let formTransitionClass = 'opacity-100 translate-x-0 filter-none transition-[transform,opacity,filter] duration-200 ease-out';
    if (fase === 'exiting') {
        const xOffset = direccion === 'forward' ? '-translate-x-3' : 'translate-x-3';
        formTransitionClass = `opacity-0 ${xOffset} blur-[2px] transition-[transform,opacity,filter] duration-140 ease-in`;
    } else if (fase === 'entering') {
        const xOffset = direccion === 'forward' ? 'translate-x-3' : '-translate-x-3';
        formTransitionClass = `opacity-0 ${xOffset} blur-[2px] transition-none`;
    }

    return (
        <div className="min-h-screen w-full bg-[#f8fafc] flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans selection:bg-sky-600 selection:text-white relative overflow-hidden">
            {/* Iluminación Ambiental Crystalline Constante (Zero Flicker) */}
            <div
                className="absolute w-[600px] h-[600px] bg-sky-200/20 rounded-full blur-3xl pointer-events-none -top-24 -left-24"
                aria-hidden="true"
            />
            <div
                className="absolute w-[450px] h-[450px] bg-cyan-100/30 rounded-full blur-3xl pointer-events-none -bottom-20 -right-20"
                aria-hidden="true"
            />

            {/* Contenedor Compartido de Autenticación (Shared Architectural Shell) */}
            <div className="w-full max-w-4xl bg-white rounded-3xl shadow-[0_4px_24px_rgba(15,23,42,0.06)] border border-slate-200/90 overflow-hidden flex flex-col lg:flex-row relative z-10 transition-[min-height] duration-250 ease-out">

                {/* COLUMNA VISUAL FIJA 40% (Permanece 100% estable sin destruirse ni parpadear) */}
                <div className="w-full lg:w-[40%] relative bg-slate-100 overflow-hidden flex flex-col justify-between p-6 sm:p-8 lg:p-10 min-h-[220px] lg:min-h-[580px] border-b lg:border-b-0 lg:border-r border-slate-200 group shrink-0">
                    {/* Imagen de fondo de agua natural */}
                    <div
                        className="absolute inset-0 bg-cover bg-center pointer-events-none transition-transform duration-700 group-hover:scale-105"
                        style={{ backgroundImage: `url('/crystalline-water.jpg')` }}
                        aria-hidden="true"
                    />

                    {/* Logotipo Superior en Vidrio Frosted Translúcido */}
                    <div className="relative z-10">
                        <Link
                            to="/"
                            className="inline-flex items-center gap-2.5 p-2 rounded-2xl bg-white/45 hover:bg-white/65 backdrop-blur-xl border border-white/50 transition-[background-color,transform] active:scale-[0.98] shadow-[0_8px_20px_-4px_rgba(14,165,233,0.15)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
                        >
                            <div className="w-8 h-8 rounded-xl bg-sky-700 text-white flex items-center justify-center shadow-xs">
                                <Droplets className="w-5 h-5 text-white" aria-hidden="true" />
                            </div>
                            <div className="pr-2">
                                <span className="text-lg font-black tracking-tight text-slate-900 block leading-none">
                                    Star<span className="text-sky-600">Life</span>
                                </span>
                                <span className="text-[9px] uppercase tracking-widest text-sky-800 font-bold block mt-0.5">
                                    Agua Purificada
                                </span>
                            </div>
                        </Link>
                    </div>

                    {/* Mensaje Editorial Inferior: Crossfade suave in-place */}
                    <div className="relative z-10 mt-auto pt-6">
                        <div className="p-4 rounded-2xl bg-white/45 backdrop-blur-xl border border-white/50 shadow-[0_8px_20px_-4px_rgba(14,165,233,0.15)] transition-[opacity,transform] duration-200 ease-out">
                            {modo === 'login' ? (
                                <div className="space-y-1 animate-in fade-in duration-200">
                                    <span className="text-xs font-bold text-sky-700 uppercase tracking-wider block">
                                        Suministro B2B
                                    </span>
                                    <p className="text-xs text-slate-800 leading-relaxed font-medium">
                                        Abastecimiento continuo de bidones de 20L para comercios e instituciones en Chimbote y Nuevo Chimbote.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-2 animate-in fade-in duration-200">
                                    <span className="text-xs font-bold text-sky-700 uppercase tracking-wider block">
                                        Garantías Comerciales
                                    </span>
                                    <ul className="flex flex-col gap-y-1.5 text-xs text-slate-800 font-medium">
                                        <li className="flex items-center gap-2">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                                            <span>Registro en 30 segundos</span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                                            <span>Pedidos desde celular (mín. 5)</span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                                            <span>Canje 1x1 multimarca</span>
                                        </li>
                                    </ul>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* COLUMNA FORMULARIO DINÁMICO 60% (Con Morphing Direccional y Blur Bridge) */}
                <div className="w-full lg:w-[60%] bg-white p-6 sm:p-10 lg:p-11 flex flex-col justify-center overflow-hidden relative">
                    <div className={`w-full max-w-sm sm:max-w-md mx-auto ${formTransitionClass}`}>

                        {/* ========================================================= */}
                        {/* MODO LOGIN                                                */}
                        {/* ========================================================= */}
                        {modo === 'login' ? (
                            <div className="flex flex-col gap-y-5">
                                {/* Botón Volver y Título */}
                                <div>
                                    <Link
                                        to="/"
                                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-sky-600 transition-colors mb-3 group"
                                    >
                                        <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" aria-hidden="true" />
                                        <span>Volver a Inicio</span>
                                    </Link>

                                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                                        Iniciar Sesión
                                    </h1>
                                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                                        Ingresa a tu módulo operativo o comercial
                                    </p>
                                </div>

                                {/* Segmented Control de Roles */}
                                <div className="flex flex-col gap-y-1.5">
                                    <div
                                        role="tablist"
                                        aria-label="Portal de acceso"
                                        className="grid grid-cols-3 p-1 bg-slate-100 rounded-xl border border-slate-200/70 text-xs gap-1"
                                    >
                                        <button
                                            type="button"
                                            role="tab"
                                            id="tab-cliente"
                                            aria-selected={tipoAcceso === 'cliente'}
                                            aria-controls="panel-login-form"
                                            onClick={() => cambiarApartado('cliente')}
                                            className={`py-2 px-2 rounded-lg transition-[transform,background-color,color] duration-150 ease-out flex items-center justify-center gap-1.5 font-semibold text-xs active:scale-[0.98] ${
                                                tipoAcceso === 'cliente'
                                                    ? 'bg-white text-slate-900 shadow-xs border border-slate-200/60 font-bold'
                                                    : 'text-slate-500 hover:text-slate-900'
                                            }`}
                                        >
                                            <Store className={`w-3.5 h-3.5 ${tipoAcceso === 'cliente' ? 'text-sky-600' : 'text-slate-400'}`} aria-hidden="true" />
                                            <span>Cliente B2B</span>
                                        </button>

                                        <button
                                            type="button"
                                            role="tab"
                                            id="tab-caja"
                                            aria-selected={tipoAcceso === 'caja'}
                                            aria-controls="panel-login-form"
                                            onClick={() => cambiarApartado('caja')}
                                            className={`py-2 px-2 rounded-lg transition-[transform,background-color,color] duration-150 ease-out flex items-center justify-center gap-1.5 font-semibold text-xs active:scale-[0.98] ${
                                                tipoAcceso === 'caja'
                                                    ? 'bg-white text-slate-900 shadow-xs border border-slate-200/60 font-bold'
                                                    : 'text-slate-500 hover:text-slate-900'
                                            }`}
                                        >
                                            <Factory className={`w-3.5 h-3.5 ${tipoAcceso === 'caja' ? 'text-sky-600' : 'text-slate-400'}`} aria-hidden="true" />
                                            <span>Planta</span>
                                        </button>

                                        <button
                                            type="button"
                                            role="tab"
                                            id="tab-repartidor"
                                            aria-selected={tipoAcceso === 'repartidor'}
                                            aria-controls="panel-login-form"
                                            onClick={() => cambiarApartado('repartidor')}
                                            className={`py-2 px-2 rounded-lg transition-[transform,background-color,color] duration-150 ease-out flex items-center justify-center gap-1.5 font-semibold text-xs active:scale-[0.98] ${
                                                tipoAcceso === 'repartidor'
                                                    ? 'bg-white text-slate-900 shadow-xs border border-slate-200/60 font-bold'
                                                    : 'text-slate-500 hover:text-slate-900'
                                            }`}
                                        >
                                            <Truck className={`w-3.5 h-3.5 ${tipoAcceso === 'repartidor' ? 'text-sky-600' : 'text-slate-400'}`} aria-hidden="true" />
                                            <span>Reparto</span>
                                        </button>
                                    </div>

                                    <p className="text-[11px] text-slate-500 font-normal px-0.5">
                                        {tipoAcceso === 'cliente' && 'Pedidos de bidones 20L y consulta de consumo.'}
                                        {tipoAcceso === 'caja' && 'Validación de vouchers Yape y control de inventario.'}
                                        {tipoAcceso === 'repartidor' && 'Hoja de ruta móvil, entregas del día y canje 1x1.'}
                                    </p>
                                </div>

                                {/* Alerta de error */}
                                {errorLogin && (
                                    <div
                                        id="login-error-msg"
                                        role="alert"
                                        aria-live="assertive"
                                        className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs sm:text-sm flex items-start gap-2.5"
                                    >
                                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" aria-hidden="true" />
                                        <span className="font-semibold">{errorLogin}</span>
                                    </div>
                                )}

                                {/* Formulario Login */}
                                <form
                                    id="panel-login-form"
                                    role="tabpanel"
                                    aria-labelledby={`tab-${tipoAcceso}`}
                                    onSubmit={handleSubmitLogin}
                                    className="flex flex-col gap-y-4"
                                >
                                    {/* Identificador */}
                                    <div className="flex flex-col gap-y-1">
                                        <label
                                            htmlFor="login-identificador"
                                            className="block text-xs font-semibold text-slate-700"
                                        >
                                            {tipoAcceso === 'cliente' ? 'Celular / WhatsApp registrado' : 'Correo institucional o usuario'}
                                        </label>
                                        <div className="relative group">
                                            {tipoAcceso === 'cliente' ? (
                                                <Phone className="w-5 h-5 text-slate-500 group-focus-within:text-sky-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                                            ) : (
                                                <Store className="w-5 h-5 text-slate-500 group-focus-within:text-sky-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                                            )}
                                            <input
                                                id="login-identificador"
                                                name="identificador"
                                                type={tipoAcceso === 'cliente' ? 'tel' : 'text'}
                                                autoComplete="username"
                                                value={identificadorLogin}
                                                onChange={(e) => setIdentificadorLogin(e.target.value)}
                                                disabled={cargandoLogin}
                                                aria-invalid={Boolean(errorLogin)}
                                                aria-describedby={errorLogin ? 'login-error-msg' : undefined}
                                                placeholder={tipoAcceso === 'cliente' ? 'Ej. 943000000' : 'usuario@starlife.pe'}
                                                className={`w-full rounded-xl pl-11 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-white shadow-xs transition-all duration-150 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed border ${
                                                    errorLogin
                                                        ? 'border-rose-300 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15'
                                                        : 'border-slate-200 hover:border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15'
                                                } focus:outline-none`}
                                                required
                                            />
                                        </div>
                                    </div>

                                    {/* Contraseña */}
                                    <div className="flex flex-col gap-y-1">
                                        <div className="flex items-center justify-between">
                                            <label
                                                htmlFor="login-password"
                                                className="block text-xs font-semibold text-slate-700"
                                            >
                                                Contraseña
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => setOlvidoModal(true)}
                                                className="text-xs text-sky-600 hover:text-sky-700 font-semibold hover:underline focus:outline-none cursor-pointer"
                                            >
                                                ¿Olvidaste tu contraseña?
                                            </button>
                                        </div>
                                        <div className="relative group">
                                            <Lock className="w-5 h-5 text-slate-500 group-focus-within:text-sky-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                                            <input
                                                id="login-password"
                                                name="password"
                                                type={mostrarPasswordLogin ? 'text' : 'password'}
                                                autoComplete="current-password"
                                                value={passwordLogin}
                                                onChange={(e) => setPasswordLogin(e.target.value)}
                                                disabled={cargandoLogin}
                                                aria-invalid={Boolean(errorLogin)}
                                                aria-describedby={errorLogin ? 'login-error-msg' : undefined}
                                                placeholder="••••••••"
                                                className={`w-full rounded-xl pl-11 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-white shadow-xs transition-all duration-150 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed border ${
                                                    errorLogin
                                                        ? 'border-rose-300 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15'
                                                        : 'border-slate-200 hover:border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15'
                                                } focus:outline-none`}
                                                required
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setMostrarPasswordLogin(!mostrarPasswordLogin)}
                                                aria-label={mostrarPasswordLogin ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                                                aria-pressed={mostrarPasswordLogin}
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 transition-colors cursor-pointer"
                                            >
                                                {mostrarPasswordLogin ? (
                                                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                                                ) : (
                                                    <Eye className="w-4 h-4" aria-hidden="true" />
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Botón de Ingreso Táctil */}
                                    <button
                                        type="submit"
                                        disabled={cargandoLogin}
                                        aria-busy={cargandoLogin}
                                        className="w-full py-3 bg-sky-600 hover:bg-sky-500 active:scale-[0.98] text-white font-bold rounded-xl shadow-xs hover:shadow-sm transition-[transform,background-color,box-shadow] duration-150 ease-out flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 focus:outline-none focus:ring-2 focus:ring-sky-500 mt-1"
                                    >
                                        {cargandoLogin ? (
                                            <>
                                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden="true" />
                                                <span>Ingresando...</span>
                                            </>
                                        ) : (
                                            <>
                                                <span>
                                                    Ingresar a {tipoAcceso === 'cliente' ? 'Clientes B2B' : tipoAcceso === 'caja' ? 'Planta' : 'Reparto'}
                                                </span>
                                                <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
                                            </>
                                        )}
                                    </button>

                                    {/* Alternar a Registro con Transición Fluida */}
                                    {tipoAcceso === 'cliente' && (
                                        <p className="text-xs text-center text-slate-500 pt-1">
                                            ¿Tu negocio aún no está registrado?{' '}
                                            <button
                                                type="button"
                                                onClick={() => transicionarA('registro')}
                                                className="text-sky-600 hover:text-sky-700 font-bold hover:underline cursor-pointer focus:outline-none"
                                            >
                                                Regístrate aquí
                                            </button>
                                        </p>
                                    )}
                                </form>

                                {/* Pie Sobrio de Entorno Seguro */}
                                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                                    <span className="flex items-center gap-1.5 font-medium">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                        <span>Credenciales demo preconfiguradas</span>
                                    </span>
                                    <span className="font-mono text-slate-400">StarLife v2.4</span>
                                </div>
                            </div>
                        ) : (
                            /* ========================================================= */
                            /* MODO REGISTRO                                             */
                            /* ========================================================= */
                            <div className="flex flex-col gap-y-4">
                                {/* Botón Volver y Encabezado */}
                                <div>
                                    <Link
                                        to="/"
                                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-sky-600 transition-colors mb-2 group focus-visible:outline-none"
                                    >
                                        <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" aria-hidden="true" />
                                        <span>Volver a Inicio</span>
                                    </Link>

                                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                                        Crea tu Cuenta Comercial
                                    </h1>
                                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                                        Empieza a abastecer tu local de agua purificada
                                    </p>
                                </div>

                                {/* Alerta de error accesible */}
                                {errorReg && (
                                    <div
                                        id="reg-error-msg"
                                        role="alert"
                                        aria-live="assertive"
                                        className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs sm:text-sm flex items-start gap-2.5"
                                    >
                                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" aria-hidden="true" />
                                        <span className="font-semibold">{errorReg}</span>
                                    </div>
                                )}

                                {/* Formulario Registro */}
                                <form onSubmit={handleSubmitRegistro} className="flex flex-col gap-y-3.5">
                                    {/* Nombre */}
                                    <div className="flex flex-col gap-y-1">
                                        <label htmlFor="reg-nombre" className="block text-xs font-semibold text-slate-700">
                                            Razón Social o Nombre <span className="text-rose-600">*</span>
                                        </label>
                                        <div className="relative group">
                                            <Store className="w-5 h-5 text-slate-500 group-focus-within:text-sky-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                                            <input
                                                id="reg-nombre"
                                                name="nombre"
                                                type="text"
                                                autoComplete="name"
                                                value={nombreReg}
                                                onChange={(e) => setNombreReg(e.target.value)}
                                                disabled={cargandoReg}
                                                placeholder="Ej. Bodega San Martín o Juan Pérez"
                                                className="w-full rounded-xl pl-11 pr-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 bg-white shadow-xs border border-slate-200 hover:border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 focus:outline-none transition-all duration-150 disabled:bg-slate-100"
                                                required
                                            />
                                        </div>
                                    </div>

                                    {/* Celular */}
                                    <div className="flex flex-col gap-y-1">
                                        <label htmlFor="reg-celular" className="block text-xs font-semibold text-slate-700">
                                            Celular / WhatsApp <span className="text-rose-600">*</span>
                                        </label>
                                        <div className="relative group">
                                            <Phone className="w-5 h-5 text-slate-500 group-focus-within:text-sky-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                                            <input
                                                id="reg-celular"
                                                name="celular"
                                                type="tel"
                                                autoComplete="tel"
                                                inputMode="numeric"
                                                maxLength={9}
                                                value={celularReg}
                                                onChange={(e) => setCelularReg(e.target.value.replace(/\D/g, '').slice(0, 9))}
                                                disabled={cargandoReg}
                                                placeholder="943000000"
                                                className="w-full rounded-xl pl-11 pr-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 bg-white shadow-xs border border-slate-200 hover:border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 focus:outline-none transition-all duration-150 disabled:bg-slate-100"
                                                required
                                            />
                                        </div>
                                    </div>

                                    {/* Contraseña y Confirmación */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div className="flex flex-col gap-y-1">
                                            <label htmlFor="reg-password" className="block text-xs font-semibold text-slate-700">
                                                Contraseña <span className="text-rose-600">*</span>
                                            </label>
                                            <div className="relative group">
                                                <Lock className="w-4 h-4 text-slate-500 group-focus-within:text-sky-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                                                <input
                                                    id="reg-password"
                                                    name="password"
                                                    type={mostrarPasswordReg ? 'text' : 'password'}
                                                    autoComplete="new-password"
                                                    value={passwordReg}
                                                    onChange={(e) => setPasswordReg(e.target.value)}
                                                    disabled={cargandoReg}
                                                    placeholder="Mín. 6 car."
                                                    className="w-full rounded-xl pl-10 pr-9 py-2 text-sm text-slate-900 placeholder:text-slate-400 bg-white shadow-xs border border-slate-200 hover:border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 focus:outline-none transition-all duration-150 disabled:bg-slate-100"
                                                    required
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setMostrarPasswordReg(!mostrarPasswordReg)}
                                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                                                >
                                                    {mostrarPasswordReg ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                                </button>
                                            </div>
                                        </div>

                                        <div className="flex flex-col gap-y-1">
                                            <label htmlFor="reg-confirmar" className="block text-xs font-semibold text-slate-700">
                                                Confirmar <span className="text-rose-600">*</span>
                                            </label>
                                            <div className="relative group">
                                                <Lock className="w-4 h-4 text-slate-500 group-focus-within:text-sky-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                                                <input
                                                    id="reg-confirmar"
                                                    name="confirmarPassword"
                                                    type={mostrarPasswordReg ? 'text' : 'password'}
                                                    autoComplete="new-password"
                                                    value={confirmarPasswordReg}
                                                    onChange={(e) => setConfirmarPasswordReg(e.target.value)}
                                                    disabled={cargandoReg}
                                                    placeholder="Repetir"
                                                    className="w-full rounded-xl pl-10 pr-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 bg-white shadow-xs border border-slate-200 hover:border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 focus:outline-none transition-all duration-150 disabled:bg-slate-100"
                                                    required
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Fortaleza de contraseña */}
                                    {passwordReg && (
                                        <div className="flex items-center gap-2">
                                            <div className="flex-1 h-1 bg-slate-200 rounded-full overflow-hidden">
                                                <div
                                                    className={`h-full rounded-full transition-all duration-200 ${fuerza.color}`}
                                                    style={{ width: `${fuerza.porcentaje}%` }}
                                                />
                                            </div>
                                            <span className="text-[10px] font-bold text-slate-500">{fuerza.texto}</span>
                                        </div>
                                    )}

                                    {/* RUC Opcional Colapsable */}
                                    <div>
                                        <button
                                            type="button"
                                            onClick={() => setMostrarRucReg(!mostrarRucReg)}
                                            className="flex items-center gap-1.5 text-xs text-slate-600 hover:text-sky-700 font-semibold cursor-pointer"
                                        >
                                            <FileText className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                                            <span>¿Deseas factura? Agrega tu RUC</span>
                                            {mostrarRucReg ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                                        </button>
                                        {mostrarRucReg && (
                                            <div className="mt-1.5 animate-in fade-in duration-150">
                                                <input
                                                    type="text"
                                                    inputMode="numeric"
                                                    maxLength={11}
                                                    value={rucReg}
                                                    onChange={(e) => setRucReg(e.target.value.replace(/\D/g, '').slice(0, 11))}
                                                    disabled={cargandoReg}
                                                    placeholder="RUC de 11 dígitos"
                                                    className="w-full rounded-xl px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 bg-white shadow-xs border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 focus:outline-none"
                                                />
                                            </div>
                                        )}
                                    </div>

                                    {/* Términos y Condiciones */}
                                    <div className="flex items-start gap-2 pt-0.5">
                                        <input
                                            id="reg-check-terminos"
                                            type="checkbox"
                                            checked={aceptarTerminos}
                                            onChange={(e) => setAceptarTerminos(e.target.checked)}
                                            disabled={cargandoReg}
                                            className="w-4 h-4 mt-0.5 rounded text-sky-600 border-slate-300 focus:ring-sky-500 cursor-pointer"
                                        />
                                        <label htmlFor="reg-check-terminos" className="text-xs text-slate-600 select-none leading-relaxed">
                                            Acepto las condiciones comerciales de reparto y canje de bidones 1x1 StarLife.
                                        </label>
                                    </div>

                                    {/* Botón Submit Registro */}
                                    <button
                                        type="submit"
                                        disabled={cargandoReg}
                                        aria-busy={cargandoReg}
                                        className="w-full py-3 bg-sky-600 hover:bg-sky-500 active:scale-[0.98] text-white font-bold rounded-xl shadow-xs hover:shadow-sm transition-[transform,background-color,box-shadow] duration-150 ease-out flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 focus:outline-none focus:ring-2 focus:ring-sky-500 mt-1"
                                    >
                                        {cargandoReg ? (
                                            <>
                                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden="true" />
                                                <span>Creando cuenta...</span>
                                            </>
                                        ) : (
                                            <>
                                                <span>Crear mi Cuenta Comercial</span>
                                                <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
                                            </>
                                        )}
                                    </button>

                                    {/* Alternar a Login con Transición Fluida */}
                                    <p className="text-xs text-center text-slate-500 pt-1">
                                        ¿Ya tienes una cuenta comercial?{' '}
                                        <button
                                            type="button"
                                            onClick={() => transicionarA('login')}
                                            className="text-sky-600 hover:text-sky-700 font-bold hover:underline cursor-pointer focus:outline-none"
                                        >
                                            Inicia sesión aquí
                                        </button>
                                    </p>
                                </form>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Modal Recuperar Contraseña Accesible */}
            {olvidoModal && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-recuperar-titulo"
                    className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150 ease-out"
                >
                    <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-slate-200 relative animate-in zoom-in-95 duration-150 ease-out">
                        <button
                            type="button"
                            onClick={() => setOlvidoModal(false)}
                            aria-label="Cerrar modal"
                            className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
                        >
                            <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center mb-3">
                            <Phone className="w-5 h-5" aria-hidden="true" />
                        </div>
                        <h2 id="modal-recuperar-titulo" className="text-base font-bold text-slate-900 mb-1">
                            Recuperar Contraseña
                        </h2>
                        <p className="text-xs text-slate-600 mb-4 leading-relaxed">
                            Contáctanos por WhatsApp con tu número registrado para restablecer tu acceso:
                        </p>
                        <a
                            href="https://wa.me/51943000000?text=Hola%20StarLife,%20necesito%20recuperar%20mi%20contrase%C3%B1a%20B2B"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] transition-[transform,background-color] duration-150 ease-out text-center flex items-center justify-center gap-2 shadow-xs mb-2 cursor-pointer"
                        >
                            <Phone className="w-4 h-4" aria-hidden="true" />
                            <span>Contactar por WhatsApp</span>
                        </a>
                        <button
                            type="button"
                            onClick={() => setOlvidoModal(false)}
                            className="w-full py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 text-center cursor-pointer transition-colors"
                        >
                            Cerrar
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
