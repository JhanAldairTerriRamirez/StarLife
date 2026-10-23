import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    Droplets,
    Store,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
    ArrowLeft,
    AlertCircle,
    Building2,
    Factory,
    Truck,
    Phone,
    X,
    Sparkles
} from 'lucide-react';

export default function Login() {
    const navigate = useNavigate();

    const [tipoAcceso, setTipoAcceso] = useState('cliente'); // 'cliente' | 'caja' | 'repartidor'
    const [identificador, setIdentificador] = useState('943000000');
    const [password, setPassword] = useState('123456');
    const [mostrarPassword, setMostrarPassword] = useState(false);
    const [recordar, setRecordar] = useState(true);
    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState('');
    const [olvidoModal, setOlvidoModal] = useState(false);

    // Cerrar modal accesible con tecla Escape
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && olvidoModal) {
                setOlvidoModal(false);
            }
        };
        if (olvidoModal) {
            window.addEventListener('keydown', handleKeyDown);
        }
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [olvidoModal]);

    // Cambiar de apartado/portal
    const cambiarApartado = (nuevoTipo) => {
        setTipoAcceso(nuevoTipo);
        setError('');
        if (nuevoTipo === 'cliente') {
            setIdentificador('943000000');
            setPassword('123456');
        } else if (nuevoTipo === 'caja') {
            setIdentificador('caja@starlife.pe');
            setPassword('123456');
        } else if (nuevoTipo === 'repartidor') {
            setIdentificador('chofer@starlife.pe');
            setPassword('123456');
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setError('');

        const idLimpio = identificador.trim();
        if (!idLimpio) {
            setError('Ingresa tus credenciales de acceso.');
            return;
        }
        if (!password.trim()) {
            setError('Ingresa tu contraseña.');
            return;
        }

        setCargando(true);

        setTimeout(() => {
            setCargando(false);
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
        }, 400);
    };

    return (
        <div className="min-h-screen w-full bg-[#f8fafc] flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans selection:bg-sky-500 selection:text-white relative overflow-hidden">
            {/* Ambient Crystalline Glow */}
            <div
                className="absolute w-[600px] h-[600px] bg-sky-200/20 rounded-full blur-3xl pointer-events-none -top-24 -left-24"
                aria-hidden="true"
            />
            <div
                className="absolute w-[400px] h-[400px] bg-cyan-100/30 rounded-full blur-3xl pointer-events-none -bottom-20 -right-20"
                aria-hidden="true"
            />

            {/* Tarjeta Principal de Login */}
            <div className="w-full max-w-4xl bg-white rounded-3xl shadow-[0_4px_24px_rgba(15,23,42,0.06)] border border-slate-200/90 overflow-hidden flex flex-col lg:flex-row min-h-[540px] relative z-10">

                {/* COLUMNA VISUAL 40% */}
                <div className="w-full lg:w-[40%] relative bg-slate-100 overflow-hidden flex flex-col justify-between p-6 sm:p-8 lg:p-10 min-h-[220px] lg:min-h-[580px] border-b lg:border-b-0 lg:border-r border-slate-200 group">
                    {/* Imagen de agua cristalina natural sin filtros oscuros */}
                    <div
                        className="absolute inset-0 bg-cover bg-center pointer-events-none transition-transform duration-700 group-hover:scale-105"
                        style={{
                            backgroundImage: `url('/crystalline-water.jpg')`
                        }}
                        aria-hidden="true"
                    />

                    {/* Logotipo Superior en Cristal Frosted Translúcido */}
                    <div className="relative z-10">
                        <Link
                            to="/"
                            className="inline-flex items-center gap-2.5 p-2 rounded-2xl bg-white/45 hover:bg-white/65 backdrop-blur-xl border border-white/50 transition-all shadow-[0_8px_20px_-4px_rgba(14,165,233,0.15)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
                        >
                            <div className="w-8 h-8 rounded-xl bg-sky-700 text-white flex items-center justify-center shadow-sm">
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

                    {/* Mensaje Editorial Inferior en Cristal Frosted Translúcido */}
                    <div className="relative z-10 mt-auto pt-6">
                        <div className="p-4 rounded-2xl bg-white/45 backdrop-blur-xl border border-white/50 shadow-[0_8px_20px_-4px_rgba(14,165,233,0.15)]">
                            <span className="text-xs font-bold text-sky-700 uppercase tracking-wider block mb-1">
                                Suministro B2B
                            </span>
                            <p className="text-xs text-slate-800 leading-relaxed font-medium">
                                Abastecimiento continuo de bidones de 20L para comercios e instituciones en Chimbote y Nuevo Chimbote.
                            </p>
                        </div>
                    </div>
                </div>

                {/* COLUMNA FORMULARIO (60%) */}
                <div className="w-full lg:w-[60%] bg-white p-6 sm:p-10 lg:p-11 flex flex-col justify-center">
                    <div className="w-full max-w-sm sm:max-w-md mx-auto flex flex-col gap-y-5">

                        {/* Botón Volver y Título */}
                        <div>
                            <Link
                                to="/"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-sky-600 transition-colors mb-3 group"
                            >
                                <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
                                <span>Volver a Inicio</span>
                            </Link>

                            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                                Iniciar Sesión
                            </h1>
                            <p className="text-xs sm:text-sm text-slate-500 mt-1">
                                Ingresa a tu módulo operativo o comercial
                            </p>
                        </div>

                        {/* Apartado de Acceso: Segmented Control Minimalista */}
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
                                    className={`py-2 px-2 rounded-lg transition-all flex items-center justify-center gap-1.5 font-semibold text-xs ${tipoAcceso === 'cliente'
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
                                    className={`py-2 px-2 rounded-lg transition-all flex items-center justify-center gap-1.5 font-semibold text-xs ${tipoAcceso === 'caja'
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
                                    className={`py-2 px-2 rounded-lg transition-all flex items-center justify-center gap-1.5 font-semibold text-xs ${tipoAcceso === 'repartidor'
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

                        {/* Error de validación */}
                        {error && (
                            <div
                                id="login-error-msg"
                                role="alert"
                                aria-live="assertive"
                                className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2"
                            >
                                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" aria-hidden="true" />
                                <span className="font-medium">{error}</span>
                            </div>
                        )}

                        {/* Formulario Principal */}
                        <form
                            id="panel-login-form"
                            onSubmit={handleSubmit}
                            className="flex flex-col gap-y-4"
                        >
                            {/* Identificador (Teléfono o Correo) */}
                            <div className="flex flex-col gap-y-1">
                                <label
                                    htmlFor="login-identificador"
                                    className="block text-xs font-semibold text-slate-700"
                                >
                                    {tipoAcceso === 'cliente'
                                        ? 'Nombre del negocio o celular'
                                        : tipoAcceso === 'caja'
                                            ? 'Correo de operador de planta'
                                            : 'Celular o código de chofer'}
                                </label>
                                <div className="relative">
                                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                                        {tipoAcceso === 'cliente' ? (
                                            <Store className="w-4 h-4" aria-hidden="true" />
                                        ) : tipoAcceso === 'caja' ? (
                                            <Factory className="w-4 h-4" aria-hidden="true" />
                                        ) : (
                                            <Truck className="w-4 h-4" aria-hidden="true" />
                                        )}
                                    </div>
                                    <input
                                        id="login-identificador"
                                        name="identificador"
                                        type="text"
                                        autoComplete="username"
                                        inputMode={tipoAcceso === 'cliente' ? 'tel' : 'email'}
                                        value={identificador}
                                        onChange={(e) => setIdentificador(e.target.value)}
                                        disabled={cargando}
                                        aria-invalid={Boolean(error)}
                                        aria-describedby={error ? "login-error-msg" : undefined}
                                        placeholder={
                                            tipoAcceso === 'cliente'
                                                ? 'Ej. 943000000 o Bodega San Martín'
                                                : tipoAcceso === 'caja'
                                                    ? 'caja@starlife.pe'
                                                    : 'chofer@starlife.pe'
                                        }
                                        className={`w-full rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-white border ${error
                                                ? 'border-rose-300 focus:border-rose-500 focus:ring-3 focus:ring-rose-500/15'
                                                : 'border-slate-200 hover:border-slate-300 focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15'
                                            } focus:outline-none transition-all duration-150 disabled:bg-slate-50`}
                                        required
                                        autoFocus
                                    />
                                </div>
                            </div>

                            {/* Contraseña */}
                            <div className="flex flex-col gap-y-1">
                                <div className="flex justify-between items-center">
                                    <label
                                        htmlFor="login-password"
                                        className="block text-xs font-semibold text-slate-700"
                                    >
                                        Contraseña
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => setOlvidoModal(true)}
                                        className="text-xs font-semibold text-sky-600 hover:text-sky-700 transition"
                                    >
                                        ¿Olvidaste tu contraseña?
                                    </button>
                                </div>
                                <div className="relative">
                                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                                        <Lock className="w-4 h-4" aria-hidden="true" />
                                    </div>
                                    <input
                                        id="login-password"
                                        name="password"
                                        type={mostrarPassword ? 'text' : 'password'}
                                        autoComplete="current-password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        disabled={cargando}
                                        aria-invalid={Boolean(error)}
                                        aria-describedby={error ? "login-error-msg" : undefined}
                                        placeholder="••••••••"
                                        className={`w-full rounded-xl pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-white border ${error
                                                ? 'border-rose-300 focus:border-rose-500 focus:ring-3 focus:ring-rose-500/15'
                                                : 'border-slate-200 hover:border-slate-300 focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15'
                                            } focus:outline-none transition-all duration-150 disabled:bg-slate-50`}
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setMostrarPassword(!mostrarPassword)}
                                        aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                                    >
                                        {mostrarPassword ? (
                                            <EyeOff className="w-4 h-4" aria-hidden="true" />
                                        ) : (
                                            <Eye className="w-4 h-4" aria-hidden="true" />
                                        )}
                                    </button>
                                </div>
                            </div>

                            {/* Recordar sesión */}
                            <div className="flex items-center gap-2 pt-0.5">
                                <input
                                    id="login-recordar"
                                    name="recordar"
                                    type="checkbox"
                                    checked={recordar}
                                    onChange={(e) => setRecordar(e.target.checked)}
                                    disabled={cargando}
                                    className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500/20 focus:ring-offset-0 cursor-pointer"
                                />
                                <label
                                    htmlFor="login-recordar"
                                    className="text-xs text-slate-600 select-none cursor-pointer"
                                >
                                    Recordar sesión en este equipo
                                </label>
                            </div>

                            {/* Botón de Ingreso */}
                            <button
                                type="submit"
                                disabled={cargando}
                                aria-busy={cargando}
                                className="group relative w-full py-3.5 bg-gradient-to-r from-sky-600 via-sky-500 to-sky-600 hover:from-sky-500 hover:to-sky-400 text-white font-bold rounded-xl shadow-lg shadow-sky-600/25 hover:shadow-sky-600/35 transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 overflow-hidden focus:outline-none focus:ring-2 focus:ring-sky-500"
                            >
                                <div className="absolute inset-0 w-1/2 h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 animate-shimmer pointer-events-none" aria-hidden="true" />
                                {cargando ? (
                                    <>
                                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden="true" />
                                        <span>Ingresando...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>
                                            Ingresar a {tipoAcceso === 'cliente' ? 'Clientes B2B' : tipoAcceso === 'caja' ? 'Planta' : 'Reparto'}
                                        </span>
                                        <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                                    </>
                                )}
                            </button>

                            {/* Registro de clientes */}
                            {tipoAcceso === 'cliente' && (
                                <p className="text-xs text-center text-slate-500 pt-1">
                                    ¿Tu negocio aún no está registrado?{' '}
                                    <Link
                                        to="/registro"
                                        className="text-sky-600 hover:text-sky-700 font-bold hover:underline"
                                    >
                                        Regístrate aquí
                                    </Link>
                                </p>
                            )}
                        </form>

                        {/* Pie de prueba / Demostración limpia */}
                        <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                            <span className="flex items-center gap-1.5 font-medium text-slate-500">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                <span>Credenciales demo activas</span>
                            </span>
                            <span className="text-slate-400 font-mono">Modo de prueba</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal Recuperar Contraseña */}
            {olvidoModal && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-recuperar-titulo"
                    className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 transition-opacity"
                >
                    <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl border border-slate-200 relative">
                        <button
                            type="button"
                            onClick={() => setOlvidoModal(false)}
                            aria-label="Cerrar modal"
                            className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100"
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
                            className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] transition-all text-center flex items-center justify-center gap-2 shadow-xs mb-2"
                        >
                            <Phone className="w-4 h-4" aria-hidden="true" />
                            <span>Contactar por WhatsApp</span>
                        </a>
                        <button
                            type="button"
                            onClick={() => setOlvidoModal(false)}
                            className="w-full py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 text-center"
                        >
                            Cerrar
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
