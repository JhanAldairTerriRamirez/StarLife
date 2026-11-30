import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { validarCorreoFrontend } from '../../utils/emailValidator';
import {
    Droplets,
    Droplet,
    Building2,
    Lock,
    Eye,
    EyeOff,
    ArrowLeft,
    AlertCircle,
    Phone,
    Mail,
    User,
    X,
    ShieldCheck,
    Truck,
} from 'lucide-react';

export default function Auth({ modoInicial }) {
    const navigate = useNavigate();
    const location = useLocation();
    const { login, register, loginWithGoogle } = useAuth();

    const modo = location.pathname.includes('registro') ? 'registro' : (modoInicial || 'login');
    const ir = (m) => navigate(m === 'registro' ? '/registro' : '/login');

    // ── LOGIN ──────────────────────────────────────────────────────────────
    const [identificador, setIdentificador] = useState('');
    const [passLogin, setPassLogin] = useState('');
    const [verPassLogin, setVerPassLogin] = useState(false);
    const [recordar, setRecordar] = useState(false);
    const [loadingLogin, setLoadingLogin] = useState(false);
    const [loadingGoogle, setLoadingGoogle] = useState(false);
    const [errLogin, setErrLogin] = useState('');
    const [modalRecuperar, setModalRecuperar] = useState(false);
    const [avisoGoogle, setAvisoGoogle] = useState(false);

    // ── REGISTRO ───────────────────────────────────────────────────────────
    const [nombre, setNombre] = useState('');
    const [contacto, setContacto] = useState('');
    const [passReg, setPassReg] = useState('');
    const [passConfirm, setPassConfirm] = useState('');
    const [verPassReg, setVerPassReg] = useState(false);
    const [terminos, setTerminos] = useState(false);
    const [loadingReg, setLoadingReg] = useState(false);
    const [errReg, setErrReg] = useState('');
    const [erroresReg, setErroresReg] = useState({});

    // Limpia el error de un campo individual al escribir
    const limpiarErrorCampo = (campo) => {
        if (erroresReg[campo]) {
            setErroresReg((prev) => {
                const next = { ...prev };
                delete next[campo];
                return next;
            });
        }
    };

    useEffect(() => {
        if (!errReg) return;
        const timer = setTimeout(() => {
            setErrReg('');
        }, 5000);
        return () => clearTimeout(timer);
    }, [errReg]);

    useEffect(() => {
        if (!errLogin) return;
        const timer = setTimeout(() => {
            setErrLogin('');
        }, 5000);
        return () => clearTimeout(timer);
    }, [errLogin]);

    // Escape cierra modales activos
    useEffect(() => {
        if (!modalRecuperar && !avisoGoogle) return;
        const h = (e) => {
            if (e.key === 'Escape') {
                setModalRecuperar(false);
                setAvisoGoogle(false);
            }
        };
        window.addEventListener('keydown', h);
        return () => window.removeEventListener('keydown', h);
    }, [modalRecuperar, avisoGoogle]);

    const resolverRutaDestino = (usuario) => {
        const rol = usuario?.rol?.nombre_rol;
        const fromPath = location.state?.from?.pathname;
        if (fromPath) {
            if (fromPath.startsWith('/planta') && ['ADMINISTRADOR', 'CAJERO', 'SUPERVISOR_PLANTA'].includes(rol)) {
                return `${fromPath}${location.state?.from?.search || ''}`;
            }
            if (fromPath.startsWith('/reparto') && ['CHOFER', 'ADMINISTRADOR'].includes(rol)) {
                return `${fromPath}${location.state?.from?.search || ''}`;
            }
            if (fromPath.startsWith('/cliente') && ['CLIENTE_B2B', 'ADMINISTRADOR'].includes(rol)) {
                return `${fromPath}${location.state?.from?.search || ''}`;
            }
        }
        if (rol === 'ADMINISTRADOR') return '/planta';
        if (rol === 'SUPERVISOR_PLANTA') return '/planta/inventario';
        if (rol === 'CAJERO') return '/planta/caja';
        if (rol === 'CHOFER') return '/reparto';
        return '/cliente';
    };

    // ── SUBMIT LOGIN ───────────────────────────────────────────────────────
    const submitLogin = async (e) => {
        e.preventDefault();
        setErrLogin('');
        const id = identificador.trim();
        if (!id) return setErrLogin('Ingresa tu celular o correo.');
        if (!passLogin) return setErrLogin('Ingresa tu contraseña.');

        // Validación inteligente de tipografía en el correo
        if (id.includes('@')) {
            const checkCorreo = validarCorreoFrontend(id);
            if (!checkCorreo.isValid && checkCorreo.suggestion) {
                setErrLogin(`El correo parece tener un error tipográfico. ¿Quisiste decir ${checkCorreo.suggestion}?`);
                return;
            }
        }

        setLoadingLogin(true);
        try {
            const u = await login(id, passLogin, recordar);
            navigate(resolverRutaDestino(u), { replace: true });
        } catch (err) {
            setErrLogin(err.message || 'No se pudo iniciar sesión. Verifica tus datos.');
        } finally {
            setLoadingLogin(false);
        }
    };

    // ── LOGIN CON GOOGLE (OAuth 2.0 con Popup Oficial de Google) ───────────
    const handleGoogleLogin = () => {
        const setErrorMsg = (msg) => {
            if (modo === 'registro') setErrReg(msg);
            else setErrLogin(msg);
        };

        if (modo === 'registro') setErrReg('');
        else setErrLogin('');

        const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
        if (!googleClientId) {
            setAvisoGoogle(true);
            return;
        }

        // Activación inmediata del estado de carga con spinner circular animado
        setLoadingGoogle(true);

        if (window.google?.accounts?.oauth2) {
            try {
                const tokenClient = window.google.accounts.oauth2.initTokenClient({
                    client_id: googleClientId,
                    scope: 'email profile openid',
                    error_callback: (error) => {
                        console.warn('[GoogleAuth] Error o ventana emergente cerrada:', error);
                        setLoadingGoogle(false);
                        if (error?.type !== 'popup_closed') {
                            setErrorMsg('No se pudo abrir la ventana de Google o fue bloqueada.');
                        }
                    },
                    callback: async (tokenResponse) => {
                        if (tokenResponse.error) {
                            console.warn('[GoogleAuth] Cancelación o error de token:', tokenResponse.error);
                            setLoadingGoogle(false);
                            setErrorMsg('Inicio de sesión con Google cancelado.');
                            return;
                        }
                        try {
                            const user = await loginWithGoogle({ access_token: tokenResponse.access_token });
                            navigate(resolverRutaDestino(user), { replace: true });
                        } catch (err) {
                            setErrorMsg(err.message || 'Error al autenticar con Google. Intente nuevamente.');
                        } finally {
                            setLoadingGoogle(false);
                        }
                    }
                });
                tokenClient.requestAccessToken();
            } catch (err) {
                console.error('[GoogleAuth] Error al solicitar acceso:', err);
                setLoadingGoogle(false);
                setErrorMsg('No se pudo abrir la ventana de Google. Por favor intenta de nuevo.');
            }
        } else {
            setLoadingGoogle(false);
            setErrorMsg('El servicio de Google se está conectando. Por favor reintenta en un instante.');
        }
    };

    // ── SUBMIT REGISTRO (Validación profesional por campo) ───────────────────
    const submitRegistro = async (e) => {
        e.preventDefault();
        setErrReg('');
        const nuevosErrores = {};
        const nombreLimpio = nombre.trim();
        const contactoLimpio = contacto.trim();

        if (!nombreLimpio) {
            nuevosErrores.nombre = 'Ingresa el nombre de tu negocio o titular';
        } else if (nombreLimpio.length < 2) {
            nuevosErrores.nombre = 'El nombre debe tener al menos 2 caracteres';
        }

        if (!contactoLimpio) {
            nuevosErrores.contacto = 'Ingresa tu celular o correo';
        } else if (contactoLimpio.includes('@')) {
            const validacionEmail = validarCorreoFrontend(contactoLimpio);
            if (!validacionEmail.isValid) {
                nuevosErrores.contacto = validacionEmail.error;
            }
        } else {
            const d = contactoLimpio.replace(/\D/g, '');
            if (d.length !== 9 || d[0] !== '9') {
                nuevosErrores.contacto = 'Debe ser de 9 dígitos y empezar con 9 (ej. 943 000 000)';
            }
        }

        const passBytes = new TextEncoder().encode(passReg).length;
        if (!passReg || passReg.length < 8) {
            nuevosErrores.passReg = 'Mín. 8 caracteres, con letra y número';
        } else if (passReg.length > 72 || passBytes > 72) {
            nuevosErrores.passReg = 'Máx. 72 caracteres';
        } else if (!/[A-Za-z]/.test(passReg)) {
            nuevosErrores.passReg = 'Debe incluir al menos 1 letra';
        } else if (!/\d/.test(passReg)) {
            nuevosErrores.passReg = 'Debe incluir al menos 1 número';
        }
        if (!passConfirm) {
            nuevosErrores.passConfirm = 'Confirma tu contraseña';
        } else if (passReg !== passConfirm) {
            nuevosErrores.passConfirm = 'Las contraseñas no coinciden';
        }

        if (!terminos) {
            nuevosErrores.terminos = 'Debes aceptar los Términos y Condiciones para continuar';
        }

        if (Object.keys(nuevosErrores).length > 0) {
            setErroresReg(nuevosErrores);
            setErrReg(Object.values(nuevosErrores)[0]);
            return;
        }

        setErroresReg({});
        setLoadingReg(true);
        try {
            let datosContacto = {};
            if (contactoLimpio.includes('@')) {
                datosContacto = { email: contactoLimpio.toLowerCase() };
            } else {
                datosContacto = { telefono: contactoLimpio.replace(/\D/g, '') };
            }

            await register({
                nombre_completo: nombreLimpio,
                razon_social: nombreLimpio,
                ...datosContacto,
                password: passReg,
            });
            navigate('/cliente');
        } catch (err) {
            setErrReg(err.message || 'No se pudo crear la cuenta. Intenta de nuevo.');
        } finally {
            setLoadingReg(false);
        }
    };

    // Indicador de fortaleza alineado con strongPasswordSchema del backend (>=8, letra + número, <=72)
    const fortaleza = (() => {
        if (!passReg) return null;
        const passBytes = new TextEncoder().encode(passReg).length;
        if (passReg.length > 72 || passBytes > 72) {
            return { w: '100%', color: 'bg-rose-500', label: 'Máx. 72 caracteres' };
        }
        if (passReg.length < 8) {
            return { w: '25%', color: 'bg-rose-500', label: 'Mín. 8 caracteres' };
        }
        if (!/[A-Za-z]/.test(passReg) || !/\d/.test(passReg)) {
            return { w: '50%', color: 'bg-amber-400', label: 'Falta letra o número' };
        }
        if (passReg.length < 10) {
            return { w: '75%', color: 'bg-sky-500', label: 'Aceptable' };
        }
        return { w: '100%', color: 'bg-emerald-500', label: 'Segura' };
    })();

    // ── Clases compartidas ─────────────────────────────────────────────────
    const inputBase =
        'w-full h-11 rounded-xl pl-11 pr-4 text-[14.5px] text-slate-900 ' +
        'placeholder:text-[13.5px] placeholder:text-slate-400 focus:placeholder-transparent ' +
        'bg-white border border-slate-300 ' +
        'hover:border-slate-400 focus:border-sky-500 ' +
        'outline-none focus:outline-none focus:ring-0 focus-visible:outline-none ' +
        'transition-colors duration-150 ease-out ' +
        'disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed';

    const inputCompact =
        'w-full h-10 rounded-xl pl-11 pr-4 text-[14px] text-slate-900 ' +
        'placeholder:text-[13px] placeholder:text-slate-400 focus:placeholder-transparent ' +
        'bg-white border border-slate-300 ' +
        'hover:border-slate-400 focus:border-sky-500 ' +
        'outline-none focus:outline-none focus:ring-0 focus-visible:outline-none ' +
        'transition-colors duration-150 ease-out ' +
        'disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed';

    const labelClass = 'block text-[14px] font-semibold text-slate-700 font-sans';

    const btnPrimary =
        'w-full h-11 bg-sky-600 hover:bg-sky-500 active:scale-[0.99] ' +
        'text-white text-[15.5px] font-semibold rounded-xl ' +
        'shadow-xs hover:shadow-sm ' +
        'transition-all duration-150 ' +
        'flex items-center justify-center gap-2 cursor-pointer ' +
        'disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2';

    return (
        <div className="min-h-[100dvh] w-full flex items-center justify-center bg-[#f4f7fa] p-4 sm:p-6 font-sans">

            {/* ────────────── CARD PRINCIPAL DE DOS PANELES ─────────────── */}
            <div className="w-full max-w-[880px] bg-white rounded-2xl shadow-[0_16px_40px_-12px_rgba(15,23,42,0.08),0_2px_6px_rgba(15,23,42,0.04)] border border-slate-200/90 overflow-hidden flex flex-col lg:flex-row">

                {/* ── PANEL IZQUIERDO: VISUAL Y COMUNICACIÓN (42%) ───────── */}
                <div
                    className="w-full lg:w-[42%] relative flex flex-col justify-between p-6 sm:p-7 min-h-[220px] lg:min-h-[500px] shrink-0 overflow-hidden bg-[#032b49]"
                >
                    {/* Fotografía original de agua en movimiento */}
                    <div
                        className="absolute inset-0 bg-cover bg-center pointer-events-none"
                        style={{ backgroundImage: `url('/abstract-water.jpg')` }}
                        aria-hidden="true"
                    />
                    {/* Capa de contraste con degradado vertical continuo:
                        - Superior: azul oceánico traslúcido (~30%) que revela textura y frescura del agua
                        - Central: transición progresiva hacia azul profundo (~65%)
                        - Inferior: azul marino oscuro (~94%) para máxima legibilidad del texto blanco */}
                    <div
                        className="absolute inset-0 bg-gradient-to-b from-[#03446a]/30 via-[#032b49]/65 to-[#021526]/95 pointer-events-none"
                        aria-hidden="true"
                    />

                    {/* Identidad visual StarLife: Símbolo de la gota en celeste armónico y nombre en blanco */}
                    <div className="relative z-10 flex items-center">
                        <Link
                            to="/"
                            className="inline-flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded-lg group"
                            title="Ir al inicio de StarLife"
                        >
                            {/* Símbolo de la gota con fondo celeste armónico, sin apariencia de botón flotante */}
                            <div className="w-8 h-8 rounded-lg bg-sky-400/20 text-sky-200 flex items-center justify-center shrink-0 transition-colors group-hover:bg-sky-400/30">
                                <Droplet className="w-4 h-4 text-sky-200 fill-sky-200/30" aria-hidden="true" />
                            </div>
                            {/* Nombre StarLife en blanco puro para máxima legibilidad (21–22 px) */}
                            <span className="font-heading text-[21px] sm:text-[22px] font-bold text-white tracking-tight leading-none">
                                StarLife
                            </span>
                        </Link>
                    </div>

                    {/* Bloque comercial inferior integrado */}
                    <div className="relative z-10 mt-auto pt-8 hidden sm:block">
                        <div>
                            {modo === 'login' ? (
                                <div key="login-editorial" className="animate-content-fade">
                                    <h2 className="text-white text-[26px] sm:text-[28px] font-bold leading-[1.2] tracking-tight font-heading max-w-[340px]">
                                        Distribución directa para tu negocio
                                    </h2>
                                    <p className="mt-2.5 text-sky-100/90 text-[14px] sm:text-[14.5px] font-normal leading-[1.5] font-sans max-w-[340px]">
                                        Atención rápida para bodegas, restaurantes y oficinas en Chimbote y Nuevo Chimbote con despacho en ruta programada.
                                    </p>
                                </div>
                            ) : (
                                <div key="reg-editorial" className="animate-content-fade">
                                    <h2 className="text-white text-[26px] sm:text-[28px] font-bold leading-[1.2] tracking-tight font-heading max-w-[340px]">
                                        Precios mayoristas y canje
                                    </h2>
                                    <p className="mt-2.5 text-sky-100/90 text-[14px] sm:text-[14.5px] font-normal leading-[1.5] font-sans max-w-[340px]">
                                        Tarifa preferencial desde 5 bidones. Recibimos envases de cualquier marca comercial en buen estado, sin contratos forzosos.
                                    </p>
                                </div>
                            )}

                            {/* Ventajas del servicio con espacio holgado arriba y separador sutil */}
                            <div className="mt-8 pt-6 border-t border-white/20 flex items-center gap-6 text-[13.5px] text-white/95 font-semibold font-sans">
                                <span className="inline-flex items-center gap-2">
                                    <ShieldCheck className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
                                    Calidad certificada
                                </span>
                                <span className="inline-flex items-center gap-2">
                                    <Truck className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
                                    Reparto puntual
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ── PANEL DERECHO: FORMULARIO (58%) ───────────────────── */}
                <div className="w-full lg:w-[58%] p-6 sm:p-7 lg:py-6 lg:px-8 flex flex-col justify-center bg-white">
                    <div key={modo} className="w-full max-w-[390px] mx-auto animate-content-fade">

                        {/* Enlace «Volver al inicio» a la izquierda */}
                        <div className="flex items-center justify-start mb-2.5 sm:mb-3">
                            <Link
                                to="/"
                                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-500 hover:text-sky-600 transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-md px-1 py-0.5"
                            >
                                <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" aria-hidden="true" />
                                Volver al inicio
                            </Link>
                        </div>

                        {/* ══════════════════════════════════════════════════
                            MODO LOGIN
                        ══════════════════════════════════════════════════ */}
                        {modo === 'login' ? (
                            <div className="flex flex-col">

                                <div>
                                    <h1 className="font-heading text-[30px] sm:text-[32px] font-bold text-slate-900 leading-tight tracking-tight">
                                        Ingresa a tu cuenta
                                    </h1>
                                    <p className="mt-2 text-[15px] font-normal text-slate-500 leading-normal font-sans">
                                        Usa tu celular o correo registrado.
                                    </p>
                                </div>

                                {/* Error inline */}
                                {errLogin && (
                                    <div
                                        id="err-login"
                                        role="alert"
                                        aria-live="assertive"
                                        className="mt-4 flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-[13.5px] font-medium"
                                    >
                                        <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" aria-hidden="true" />
                                        {errLogin}
                                    </div>
                                )}

                                <form id="form-login" onSubmit={submitLogin} className={`flex flex-col ${errLogin ? 'mt-4' : 'mt-6'}`} noValidate>

                                    {/* Campo: celular o correo */}
                                    <div className="flex flex-col gap-y-2">
                                        <label htmlFor="login-id" className={labelClass}>
                                            Celular o correo
                                        </label>
                                        <div className="relative group">
                                            <User className="w-4 h-4 text-slate-400 group-focus-within:text-sky-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                                            <input
                                                id="login-id"
                                                name="identificador"
                                                type="text"
                                                autoComplete="username"
                                                value={identificador}
                                                onChange={(e) => {
                                                    setIdentificador(e.target.value);
                                                    if (errLogin) setErrLogin('');
                                                }}
                                                disabled={loadingLogin}
                                                aria-invalid={Boolean(errLogin)}
                                                aria-describedby={errLogin ? 'err-login' : undefined}
                                                placeholder="Ingresa tu celular o correo"
                                                className={`${inputBase} ${errLogin ? '!border-rose-500 focus:!border-rose-500' : ''}`}
                                                required
                                            />
                                        </div>
                                    </div>

                                    {/* Campo: contraseña */}
                                    <div className="mt-5 flex flex-col gap-y-2">
                                        <label htmlFor="login-pass" className={labelClass}>
                                            Contraseña
                                        </label>
                                        <div className="relative group">
                                            <Lock className="w-4 h-4 text-slate-400 group-focus-within:text-sky-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                                            <input
                                                id="login-pass"
                                                name="password"
                                                type={verPassLogin ? 'text' : 'password'}
                                                autoComplete="current-password"
                                                value={passLogin}
                                                onChange={(e) => {
                                                    setPassLogin(e.target.value);
                                                    if (errLogin) setErrLogin('');
                                                }}
                                                disabled={loadingLogin}
                                                placeholder="Ingresa tu contraseña"
                                                className={`${inputBase.replace('pr-4', 'pr-11')} ${errLogin ? '!border-rose-500 focus:!border-rose-500' : ''}`}
                                                required
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setVerPassLogin(!verPassLogin)}
                                                aria-label={verPassLogin ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                                                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-lg transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                                            >
                                                {verPassLogin
                                                    ? <EyeOff className="w-4 h-4" aria-hidden="true" />
                                                    : <Eye className="w-4 h-4" aria-hidden="true" />}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Fila: Recordarme y ¿Olvidaste tu contraseña? */}
                                    <div className="flex items-center justify-between gap-3 mt-3.5">
                                        <label htmlFor="login-recordar" className="inline-flex items-center gap-2 cursor-pointer select-none group">
                                            <input
                                                id="login-recordar"
                                                name="recordar"
                                                type="checkbox"
                                                checked={recordar}
                                                onChange={(e) => setRecordar(e.target.checked)}
                                                disabled={loadingLogin}
                                                className="w-4 h-4 rounded border-slate-300 text-sky-600 accent-sky-600 focus:ring-2 focus:ring-sky-500/20 focus:ring-offset-0 transition-all duration-150 cursor-pointer"
                                            />
                                            <span className="text-[13.5px] text-slate-600 group-hover:text-slate-900 transition-colors font-sans">
                                                Recordarme
                                            </span>
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => setModalRecuperar(true)}
                                            className="text-[13.5px] text-sky-600 hover:text-sky-700 font-semibold hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded px-0.5 cursor-pointer"
                                        >
                                            ¿Olvidaste tu contraseña?
                                        </button>
                                    </div>

                                    {/* Botón principal azul: Ingresar */}
                                    <button
                                        type="submit"
                                        disabled={loadingLogin || loadingGoogle}
                                        aria-busy={loadingLogin}
                                        className={btnPrimary + ' mt-5'}
                                    >
                                        {loadingLogin ? (
                                            <>
                                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden="true" />
                                                <span>Ingresando…</span>
                                            </>
                                        ) : (
                                            <span>Ingresar</span>
                                        )}
                                    </button>

                                    {/* Separador horizontal: O continuar con */}
                                    <div className="flex items-center gap-3 my-5" aria-hidden="true">
                                        <div className="h-px flex-1 bg-slate-200" />
                                        <span className="text-[13px] font-medium text-slate-400 select-none px-1">
                                            O continuar con
                                        </span>
                                        <div className="h-px flex-1 bg-slate-200" />
                                    </div>

                                    {/* Botón secundario: Continuar con Google */}
                                    <button
                                        id="btn-google-login"
                                        type="button"
                                        onClick={handleGoogleLogin}
                                        disabled={loadingLogin || loadingGoogle}
                                        aria-busy={loadingGoogle}
                                        className="w-full h-11 bg-white hover:bg-slate-50/90 active:bg-slate-100 text-slate-700 text-[14.5px] font-medium rounded-xl border border-slate-200 hover:border-slate-300 shadow-xs transition-all duration-150 flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
                                    >
                                        {loadingGoogle ? (
                                            <>
                                                <div className="w-4 h-4 border-2 border-sky-600 border-t-transparent rounded-full animate-spin" aria-hidden="true" />
                                                <span>Conectando con Google…</span>
                                            </>
                                        ) : (
                                            <>
                                                {/* Icono vectorial oficial de Google (4 colores estándar) */}
                                                <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                                                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                                                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                                                </svg>
                                                <span>Continuar con Google</span>
                                            </>
                                        )}
                                    </button>

                                    {/* Mensaje de registro */}
                                    <p className="text-[14px] text-center text-slate-500 font-sans mt-5">
                                        ¿Tu negocio aún no tiene cuenta?{' '}
                                        <button
                                            type="button"
                                            onClick={() => ir('registro')}
                                            className="text-sky-600 hover:text-sky-700 font-semibold hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded px-1 cursor-pointer"
                                        >
                                            Regístrate
                                        </button>
                                    </p>
                                </form>
                            </div>

                        ) : (
                            /* ══════════════════════════════════════════════════
                                MODO REGISTRO
                            ══════════════════════════════════════════════════ */
                            <div className="flex flex-col">

                                <div>
                                    <h1 className="font-heading text-[30px] sm:text-[32px] font-bold text-slate-900 leading-tight tracking-tight">
                                        Crea tu cuenta
                                    </h1>
                                    <p className="mt-2 text-[15px] font-normal text-slate-500 leading-normal font-sans">
                                        Para bodegas, minimarkets y negocios en Chimbote.
                                    </p>
                                </div>

                                {/* Error inline general */}
                                {errReg && (
                                    <div
                                        id="err-reg"
                                        role="alert"
                                        aria-live="assertive"
                                        className="mt-3.5 flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-[13px] font-medium"
                                    >
                                        <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" aria-hidden="true" />
                                        {errReg}
                                    </div>
                                )}

                                <form id="form-registro" onSubmit={submitRegistro} className={`flex flex-col gap-y-3.5 ${errReg ? 'mt-3.5' : 'mt-5'}`} noValidate>

                                    {/* 1. Nombre del negocio o titular */}
                                    <div className="flex flex-col gap-y-1.5">
                                        <label htmlFor="reg-nombre" className={labelClass}>
                                            Nombre de tu negocio o titular
                                        </label>
                                        <div className="relative group">
                                            <Building2 className="w-4 h-4 text-slate-400 group-focus-within:text-sky-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                                            <input
                                                id="reg-nombre"
                                                name="nombre"
                                                type="text"
                                                autoComplete="organization"
                                                value={nombre}
                                                onChange={(e) => {
                                                    setNombre(e.target.value);
                                                    limpiarErrorCampo('nombre');
                                                }}
                                                disabled={loadingReg}
                                                placeholder="Nombre completo o razón social"
                                                className={`${inputCompact} ${erroresReg.nombre ? '!border-rose-500 focus:!border-rose-500' : ''}`}
                                            />
                                        </div>
                                        {erroresReg.nombre && (
                                            <p className="text-[12px] text-rose-600 font-medium text-left flex items-start gap-1 mt-0.5" role="alert">
                                                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                                                <span>{erroresReg.nombre}</span>
                                            </p>
                                        )}
                                    </div>

                                    {/* 2. Celular o correo (Unificado como en Login) */}
                                    <div className="flex flex-col gap-y-1.5">
                                        <label htmlFor="reg-contacto" className={labelClass}>
                                            Celular o correo
                                        </label>
                                        <div className="relative group">
                                            <User className="w-4 h-4 text-slate-400 group-focus-within:text-sky-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                                            <input
                                                id="reg-contacto"
                                                name="contacto"
                                                type="text"
                                                autoComplete="username"
                                                value={contacto}
                                                onChange={(e) => {
                                                    setContacto(e.target.value);
                                                    limpiarErrorCampo('contacto');
                                                }}
                                                disabled={loadingReg}
                                                placeholder="Ingresa tu celular o correo"
                                                className={`${inputCompact} ${erroresReg.contacto ? '!border-rose-500 focus:!border-rose-500' : ''}`}
                                            />
                                        </div>
                                        {erroresReg.contacto && (
                                            <p className="text-[12px] text-rose-600 font-medium text-left flex items-start gap-1 mt-0.5" role="alert">
                                                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                                                <span>{erroresReg.contacto}</span>
                                            </p>
                                        )}
                                    </div>

                                    {/* 3. Contraseña y Confirmación (Alineadas perfectamente sin deformar la fila) */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
                                        <div className="flex flex-col gap-y-1.5">
                                            <label htmlFor="reg-pass" className={labelClass}>
                                                Contraseña
                                            </label>
                                            <div className="relative group">
                                                <Lock className="w-4 h-4 text-slate-400 group-focus-within:text-sky-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                                                <input
                                                    id="reg-pass"
                                                    name="password"
                                                    type={verPassReg ? 'text' : 'password'}
                                                    autoComplete="new-password"
                                                    value={passReg}
                                                    onChange={(e) => {
                                                        setPassReg(e.target.value);
                                                        limpiarErrorCampo('passReg');
                                                    }}
                                                    disabled={loadingReg}
                                                    maxLength={72}
                                                    placeholder="••••••••"
                                                    className={`${inputCompact.replace('pr-4', 'pr-10')} ${erroresReg.passReg ? '!border-rose-500 focus:!border-rose-500' : ''}`}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setVerPassReg(!verPassReg)}
                                                    aria-label={verPassReg ? 'Ocultar contraseña' : 'Ver contraseña'}
                                                    className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-lg transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                                                >
                                                    {verPassReg
                                                        ? <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                                                        : <Eye className="w-3.5 h-3.5" aria-hidden="true" />}
                                                </button>
                                            </div>
                                            {erroresReg.passReg && (
                                                <p className="text-[12px] text-rose-600 font-medium text-left flex items-start gap-1 mt-0.5" role="alert">
                                                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                                                    <span>{erroresReg.passReg}</span>
                                                </p>
                                            )}
                                        </div>

                                        <div className="flex flex-col gap-y-1.5">
                                            <label htmlFor="reg-pass-confirm" className={labelClass}>
                                                Repetir contraseña
                                            </label>
                                            <div className="relative group">
                                                <Lock className="w-4 h-4 text-slate-400 group-focus-within:text-sky-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                                                <input
                                                    id="reg-pass-confirm"
                                                    name="confirmPassword"
                                                    type={verPassReg ? 'text' : 'password'}
                                                    autoComplete="new-password"
                                                    value={passConfirm}
                                                    onChange={(e) => {
                                                        setPassConfirm(e.target.value);
                                                        limpiarErrorCampo('passConfirm');
                                                    }}
                                                    disabled={loadingReg}
                                                    maxLength={72}
                                                    placeholder="••••••••"
                                                    className={`${inputCompact} ${erroresReg.passConfirm ? '!border-rose-500 focus:!border-rose-500' : ''}`}
                                                />
                                            </div>
                                            {erroresReg.passConfirm && (
                                                <p className="text-[12px] text-rose-600 font-medium text-left flex items-start gap-1 mt-0.5" role="alert">
                                                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                                                    <span>{erroresReg.passConfirm}</span>
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <p className="text-[11.5px] text-slate-500 font-sans -mt-1.5">
                                        Mínimo 8 caracteres, incluye letras y números.
                                    </p>

                                    {/* Indicador de fortaleza */}
                                    {fortaleza && (
                                        <div className="flex items-center gap-2 -mt-1 pt-0.5">
                                            <div className="flex-1 h-[3px] bg-slate-100 rounded-full overflow-hidden">
                                                <div
                                                    className={`h-full rounded-full transition-[width,background-color] duration-200 ${fortaleza.color}`}
                                                    style={{ width: fortaleza.w }}
                                                />
                                            </div>
                                            <span className="text-[11.5px] text-slate-500 font-sans shrink-0">{fortaleza.label}</span>
                                        </div>
                                    )}

                                    {/* Aceptación de Términos y Condiciones */}
                                    <div className="flex flex-col gap-y-1 pt-0.5">
                                        <label htmlFor="reg-terminos" className="flex items-start gap-2.5 cursor-pointer select-none group">
                                            <input
                                                id="reg-terminos"
                                                name="terminos"
                                                type="checkbox"
                                                checked={terminos}
                                                onChange={(e) => {
                                                    setTerminos(e.target.checked);
                                                    limpiarErrorCampo('terminos');
                                                }}
                                                disabled={loadingReg}
                                                className={`w-4 h-4 mt-0.5 rounded text-sky-600 accent-sky-600 transition-colors duration-150 cursor-pointer shrink-0 ${erroresReg.terminos ? '!border-rose-500' : 'border-slate-300'}`}
                                            />
                                            <span className="text-[13px] sm:text-[13.5px] text-slate-600 group-hover:text-slate-800 font-sans leading-snug">
                                                Acepto los <span className="font-semibold text-slate-800">Términos y Condiciones</span> del servicio StarLife.
                                            </span>
                                        </label>
                                        {erroresReg.terminos && (
                                            <p className="text-[12px] text-rose-600 font-medium text-left flex items-start gap-1 mt-0.5 pl-6" role="alert">
                                                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                                                <span>{erroresReg.terminos}</span>
                                            </p>
                                        )}
                                    </div>

                                    {/* 6. Acción principal: Crear cuenta comercial */}
                                    <button
                                        type="submit"
                                        disabled={loadingReg || loadingGoogle}
                                        aria-busy={loadingReg}
                                        className={`${btnPrimary} mt-0.5`}
                                    >
                                        {loadingReg ? (
                                            <>
                                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden="true" />
                                                <span>Creando cuenta…</span>
                                            </>
                                        ) : (
                                            <span>Crear cuenta</span>
                                        )}
                                    </button>

                                    {/* Separador horizontal: O registrarse con */}
                                    <div className="flex items-center gap-3 my-1" aria-hidden="true">
                                        <div className="h-px flex-1 bg-slate-200" />
                                        <span className="text-[12.5px] font-medium text-slate-400 select-none px-1">
                                            O registrarse con
                                        </span>
                                        <div className="h-px flex-1 bg-slate-200" />
                                    </div>

                                    {/* Botón secundario: Continuar con Google */}
                                    <button
                                        id="btn-google-registro"
                                        type="button"
                                        onClick={handleGoogleLogin}
                                        disabled={loadingReg || loadingGoogle}
                                        aria-busy={loadingGoogle}
                                        className="w-full h-11 bg-white hover:bg-slate-50/90 active:bg-slate-100 text-slate-700 text-[14px] font-medium rounded-xl border border-slate-200 hover:border-slate-300 shadow-xs transition-all duration-150 flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
                                    >
                                        {loadingGoogle ? (
                                            <>
                                                <div className="w-4 h-4 border-2 border-sky-600 border-t-transparent rounded-full animate-spin" aria-hidden="true" />
                                                <span>Conectando con Google…</span>
                                            </>
                                        ) : (
                                            <>
                                                <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                                                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                                                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                                                </svg>
                                                <span>Continuar con Google</span>
                                            </>
                                        )}
                                    </button>

                                    {/* 7. Enlace para iniciar sesión */}
                                    <p className="text-[13.5px] text-center text-slate-500 pt-0.5 mt-1 font-sans">
                                        ¿Ya tienes cuenta?{' '}
                                        <button
                                            type="button"
                                            onClick={() => ir('login')}
                                            className="text-sky-600 hover:text-sky-700 font-semibold hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded px-1 cursor-pointer"
                                        >
                                            Inicia sesión
                                        </button>
                                    </p>
                                </form>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* ── MODAL RECUPERAR CONTRASEÑA ────────────────────────────── */}
            {modalRecuperar && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-titulo"
                    className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 animate-in fade-in duration-150"
                >
                    <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl border border-slate-200 relative animate-in zoom-in-95 duration-150">
                        <button
                            type="button"
                            onClick={() => setModalRecuperar(false)}
                            aria-label="Cerrar"
                            className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer focus:outline-none"
                        >
                            <X className="w-4 h-4" aria-hidden="true" />
                        </button>

                        <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center mb-3">
                            <Phone className="w-5 h-5 text-sky-600" aria-hidden="true" />
                        </div>

                        <h2 id="modal-titulo" className="font-heading text-[1.1rem] font-bold text-slate-900 mb-1">
                            Restablecer contraseña
                        </h2>
                        <p className="text-[13px] text-slate-600 mb-4 leading-relaxed font-sans">
                            Escríbenos por WhatsApp con tu número o correo registrado. Nuestro equipo te asistirá en minutos.
                        </p>

                        <a
                            href="https://wa.me/51943000000?text=Hola%20StarLife,%20necesito%20restablecer%20mi%20contrase%C3%B1a."
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full py-2.5 px-4 rounded-xl text-[14px] font-bold text-white bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] transition-[background-color,transform] duration-150 text-center flex items-center justify-center gap-2 cursor-pointer mb-2 focus:outline-none"
                        >
                            <Phone className="w-4 h-4" aria-hidden="true" />
                            Contactar por WhatsApp
                        </a>
                        <button
                            type="button"
                            onClick={() => setModalRecuperar(false)}
                            className="w-full py-2 rounded-xl text-[13px] font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer focus:outline-none"
                        >
                            Cerrar
                        </button>
                    </div>
                </div>
            )}

            {/* ── MODAL AVISO GOOGLE OAUTH ─────────────────────────────────── */}
            {avisoGoogle && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-google-titulo"
                    className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 animate-in fade-in duration-150"
                >
                    <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl border border-slate-200 relative animate-in zoom-in-95 duration-150">
                        <button
                            type="button"
                            onClick={() => setAvisoGoogle(false)}
                            aria-label="Cerrar"
                            className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer focus:outline-none"
                        >
                            <X className="w-4 h-4" aria-hidden="true" />
                        </button>

                        <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center mb-3">
                            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                            </svg>
                        </div>

                        <h2 id="modal-google-titulo" className="font-heading text-[1.1rem] font-bold text-slate-900 mb-1.5">
                            Acceso con Google en preparación
                        </h2>
                        <p className="text-[13px] text-slate-600 mb-4 leading-relaxed font-sans">
                            La autenticación comercial con Google requiere vincular credenciales OAuth autorizadas en Google Cloud. Por el momento, ingresa con tu celular o correo registrado.
                        </p>

                        <button
                            type="button"
                            onClick={() => setAvisoGoogle(false)}
                            className="w-full py-2.5 px-4 rounded-xl text-[13.5px] font-bold text-white bg-sky-600 hover:bg-sky-500 active:scale-[0.98] transition-all cursor-pointer focus:outline-none"
                        >
                            Entendido
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
