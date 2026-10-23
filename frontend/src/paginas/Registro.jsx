import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    Droplets,
    Store,
    Phone,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
    ArrowLeft,
    AlertCircle,
    Mail,
    ChevronDown,
    ChevronUp,
    FileText,
    CheckCircle2
} from 'lucide-react';

export default function Registro() {
    const navigate = useNavigate();

    const [nombre, setNombre] = useState('');
    const [celular, setCelular] = useState('');
    const [password, setPassword] = useState('');
    const [confirmarPassword, setConfirmarPassword] = useState('');
    const [mostrarPassword, setMostrarPassword] = useState(false);
    const [correo, setCorreo] = useState('');
    const [ruc, setRuc] = useState('');
    const [mostrarRuc, setMostrarRuc] = useState(false);
    const [aceptar, setAceptar] = useState(false);
    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        setError('');

        if (!nombre.trim()) {
            setError('Ingresa el nombre de tu negocio o nombre personal.');
            return;
        }
        if (!/^\d{9}$/.test(celular)) {
            setError('El celular debe tener exactamente 9 dígitos numéricos.');
            return;
        }
        if (password.length < 6) {
            setError('La contraseña debe tener al menos 6 caracteres.');
            return;
        }
        if (password !== confirmarPassword) {
            setError('Las contraseñas no coinciden.');
            return;
        }
        if (!aceptar) {
            setError('Debes aceptar los Términos de Servicio y la Política de Privacidad.');
            return;
        }

        setCargando(true);

        setTimeout(() => {
            setCargando(false);
            const nuevoUsuario = {
                nombre: nombre.trim(),
                razonSocial: nombre.trim(),
                telefono: celular,
                email: correo.trim() || null,
                ruc: ruc.trim() || null,
                rol: 'cliente_b2b',
                registroAt: new Date().toISOString()
            };
            localStorage.setItem('starlife_usuario', JSON.stringify(nuevoUsuario));
            navigate('/cliente');
        }, 500);
    };

    const fortalezaPassword = () => {
        if (!password) return { porcentaje: 0, texto: '', color: 'bg-slate-200' };
        if (password.length < 4) return { porcentaje: 25, texto: 'Débil', color: 'bg-rose-500' };
        if (password.length < 6) return { porcentaje: 50, texto: 'Regular', color: 'bg-amber-500' };
        if (password.length < 8) return { porcentaje: 75, texto: 'Buena', color: 'bg-sky-600' };
        return { porcentaje: 100, texto: 'Fuerte', color: 'bg-emerald-600' };
    };

    const fuerza = fortalezaPassword();

    return (
        <div className="min-h-screen w-full bg-gradient-to-br from-slate-100 via-sky-50/40 to-slate-200/70 flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans selection:bg-sky-700 selection:text-white relative overflow-hidden">
            {/* Orbe de Luz Trasera Cristalina (Ambient Backlight Glow) */}
            <div
                className="absolute w-[540px] h-[540px] bg-sky-200/40 rounded-full blur-3xl pointer-events-none -top-20 -left-20 sm:w-[700px] sm:h-[700px] sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2"
                aria-hidden="true"
            />
            {/* Segundo orbe ambiental sutil para balancear la composición */}
            <div
                className="absolute w-[360px] h-[360px] bg-cyan-100/50 rounded-full blur-3xl pointer-events-none -bottom-16 -right-16"
                aria-hidden="true"
            />

            {/* Tarjeta Contenedora B2B */}
            <div className="w-full max-w-4xl bg-white rounded-3xl shadow-[0_4px_24px_rgba(15,23,42,0.06)] border border-slate-200/90 overflow-hidden flex flex-col lg:flex-row min-h-[600px] relative z-10">

                {/* COLUMNA VISUAL 40% */}
                <div className="w-full lg:w-[40%] relative bg-slate-100 overflow-hidden flex flex-col justify-between p-6 sm:p-8 lg:p-10 min-h-[220px] lg:min-h-[640px] border-b lg:border-b-0 lg:border-r border-slate-200 group">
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
                            <span className="text-xs font-bold text-sky-700 uppercase tracking-wider block mb-2">
                                Beneficios Comerciales
                            </span>
                            <ul className="flex flex-col gap-y-2 text-xs text-slate-800 font-medium" aria-label="Garantías del registro">
                                <li className="flex items-center gap-2">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                                    <span>Registro en menos de 30 segundos</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                                    <span>Pedidos desde tu celular (mín. 5 bidones)</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                                    <span>Canje 1x1 multimarca contra entrega</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>

                {/* COLUMNA FORMULARIO 60% */}
                <div className="w-full lg:w-[60%] bg-white p-6 sm:p-10 lg:p-11 flex flex-col justify-center overflow-y-auto">
                    <div className="w-full max-w-sm sm:max-w-md mx-auto flex flex-col gap-y-5">
                        {/* Botón Volver atrás */}
                        <Link
                            to="/"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-sky-600 transition-colors w-fit group focus-visible:outline-none"
                        >
                            <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5 text-slate-400 group-hover:text-sky-600" aria-hidden="true" />
                            <span>Volver a Inicio</span>
                        </Link>

                        {/* Encabezado */}
                        <div>
                            <h1 className="text-3xl font-black text-slate-900 tracking-tight">
                                Crea tu Cuenta
                            </h1>
                            <p className="text-sm text-slate-600 mt-1">
                                Regístrate y empieza a pedir bidones al por mayor.
                            </p>
                        </div>

                        {/* Error de validación accesible */}
                        {error && (
                            <div
                                id="registro-error-msg"
                                role="alert"
                                aria-live="assertive"
                                className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-sm flex items-start gap-2.5"
                            >
                                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" aria-hidden="true" />
                                <span className="font-semibold">{error}</span>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="flex flex-col gap-y-4">
                            {/* Nombre */}
                            <div className="flex flex-col gap-y-1">
                                <label
                                    htmlFor="reg-nombre"
                                    className="block text-xs font-semibold text-slate-700"
                                >
                                    Nombre de tu negocio o personal <span className="text-rose-600">*</span>
                                </label>
                                <div className="relative group">
                                    <Store className="w-5 h-5 text-slate-500 group-focus-within:text-sky-700 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                                    <input
                                        id="reg-nombre"
                                        name="nombre"
                                        type="text"
                                        autoComplete="name"
                                        value={nombre}
                                        onChange={(e) => setNombre(e.target.value)}
                                        disabled={cargando}
                                        aria-invalid={Boolean(error)}
                                        aria-describedby={error ? "registro-error-msg" : undefined}
                                        placeholder="Ej. Bodega San Martín o Juan Pérez"
                                        className={`w-full rounded-xl pl-11 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-white shadow-xs transition-all duration-150 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed border ${
                                            error
                                                ? 'border-rose-300 focus:border-rose-500 focus:ring-3 focus:ring-rose-500/15'
                                                : 'border-slate-200 hover:border-slate-300 focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15'
                                        } focus:outline-none`}
                                        required
                                        autoFocus
                                    />
                                </div>
                            </div>

                            {/* Celular */}
                            <div className="flex flex-col gap-y-1">
                                <label
                                    htmlFor="reg-celular"
                                    className="block text-xs font-semibold text-slate-700"
                                >
                                    Celular / WhatsApp <span className="text-rose-600">*</span>
                                </label>
                                <div className="relative group">
                                    <Phone className="w-5 h-5 text-slate-500 group-focus-within:text-sky-700 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                                    <input
                                        id="reg-celular"
                                        name="celular"
                                        type="tel"
                                        autoComplete="tel"
                                        inputMode="numeric"
                                        maxLength={9}
                                        value={celular}
                                        onChange={(e) => setCelular(e.target.value.replace(/\D/g, '').slice(0, 9))}
                                        disabled={cargando}
                                        aria-invalid={Boolean(error)}
                                        aria-describedby={error ? "registro-error-msg" : "reg-celular-help"}
                                        placeholder="943000000"
                                        className={`w-full rounded-xl pl-11 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-white shadow-xs transition-all duration-150 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed border ${
                                            error
                                                ? 'border-rose-300 focus:border-rose-500 focus:ring-3 focus:ring-rose-500/15'
                                                : 'border-slate-200 hover:border-slate-300 focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15'
                                        } focus:outline-none`}
                                        required
                                    />
                                </div>
                                <p id="reg-celular-help" className="text-xs text-slate-500 mt-0.5 pl-1">
                                    Este será tu identificador para iniciar sesión.
                                </p>
                            </div>

                            {/* Contraseña y confirmar */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="flex flex-col gap-y-1">
                                    <label
                                        htmlFor="reg-password"
                                        className="block text-xs font-semibold text-slate-700"
                                    >
                                        Contraseña <span className="text-rose-600">*</span>
                                    </label>
                                    <div className="relative group">
                                        <Lock className="w-5 h-5 text-slate-500 group-focus-within:text-sky-700 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                                        <input
                                            id="reg-password"
                                            name="password"
                                            type={mostrarPassword ? 'text' : 'password'}
                                            autoComplete="new-password"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            disabled={cargando}
                                            aria-invalid={Boolean(error)}
                                            aria-describedby={error ? "registro-error-msg" : undefined}
                                            placeholder="Mín. 6 caracteres"
                                            className={`w-full rounded-xl pl-11 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-white shadow-xs transition-all duration-150 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed border ${
                                                error
                                                    ? 'border-rose-300 focus:border-rose-500 focus:ring-3 focus:ring-rose-500/15'
                                                    : 'border-slate-200 hover:border-slate-300 focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15'
                                            } focus:outline-none`}
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setMostrarPassword(!mostrarPassword)}
                                            aria-label={mostrarPassword ? 'Ocultar contraseñas' : 'Mostrar contraseñas'}
                                            aria-pressed={mostrarPassword}
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 transition-colors"
                                        >
                                            {mostrarPassword ? (
                                                <EyeOff className="w-4 h-4" aria-hidden="true" />
                                            ) : (
                                                <Eye className="w-4 h-4" aria-hidden="true" />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                <div className="flex flex-col gap-y-1">
                                    <label
                                        htmlFor="reg-confirm-password"
                                        className="block text-xs font-semibold text-slate-700"
                                    >
                                        Confirmar contraseña <span className="text-rose-600">*</span>
                                    </label>
                                    <div className="relative group">
                                        <Lock className="w-5 h-5 text-slate-500 group-focus-within:text-sky-700 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                                        <input
                                            id="reg-confirm-password"
                                            name="confirmarPassword"
                                            type={mostrarPassword ? 'text' : 'password'}
                                            autoComplete="new-password"
                                            value={confirmarPassword}
                                            onChange={(e) => setConfirmarPassword(e.target.value)}
                                            disabled={cargando}
                                            aria-invalid={Boolean(error)}
                                            aria-describedby={error ? "registro-error-msg" : undefined}
                                            placeholder="Repite contraseña"
                                            className={`w-full rounded-xl pl-11 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-white shadow-xs transition-all duration-150 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed border ${
                                                error
                                                    ? 'border-rose-300 focus:border-rose-500 focus:ring-3 focus:ring-rose-500/15'
                                                    : 'border-slate-200 hover:border-slate-300 focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15'
                                            } focus:outline-none`}
                                            required
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Barra de fortaleza accesible */}
                            {password && (
                                <div
                                    role="progressbar"
                                    aria-label="Fortaleza de la contraseña"
                                    aria-valuenow={fuerza.porcentaje}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuetext={fuerza.texto}
                                    className="flex items-center gap-2"
                                >
                                    <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden" aria-hidden="true">
                                        <div
                                            className={`h-full rounded-full transition-all duration-300 ${fuerza.color}`}
                                            style={{ width: `${fuerza.porcentaje}%` }}
                                        />
                                    </div>
                                    <span className="text-xs font-bold text-slate-700">{fuerza.texto}</span>
                                </div>
                            )}

                            {/* Correo Opcional */}
                            <div className="flex flex-col gap-y-1">
                                <label
                                    htmlFor="reg-correo"
                                    className="block text-xs font-semibold text-slate-700"
                                >
                                    Correo electrónico <span className="text-slate-400 font-normal">(opcional)</span>
                                </label>
                                <div className="relative group">
                                    <Mail className="w-5 h-5 text-slate-500 group-focus-within:text-sky-700 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                                    <input
                                        id="reg-correo"
                                        name="correo"
                                        type="email"
                                        autoComplete="email"
                                        value={correo}
                                        onChange={(e) => setCorreo(e.target.value)}
                                        disabled={cargando}
                                        aria-invalid={Boolean(error)}
                                        aria-describedby={error ? "registro-error-msg" : undefined}
                                        placeholder="correo@ejemplo.com"
                                        className={`w-full rounded-xl pl-11 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-white shadow-xs transition-all duration-150 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed border ${
                                            error
                                                ? 'border-rose-300 focus:border-rose-500 focus:ring-3 focus:ring-rose-500/15'
                                                : 'border-slate-200 hover:border-slate-300 focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15'
                                        } focus:outline-none`}
                                    />
                                </div>
                            </div>

                            {/* RUC colapsable */}
                            <div className="flex flex-col gap-y-2">
                                <button
                                    type="button"
                                    onClick={() => setMostrarRuc(!mostrarRuc)}
                                    aria-expanded={mostrarRuc}
                                    aria-controls="seccion-reg-ruc"
                                    className="flex items-center gap-1.5 text-xs text-slate-600 hover:text-sky-700 font-semibold rounded p-1 w-fit focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 transition-colors"
                                >
                                    <FileText className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                                    <span>¿Necesitas factura? Agrega tu RUC</span>
                                    {mostrarRuc ? (
                                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                                    ) : (
                                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                                    )}
                                </button>
                                {mostrarRuc && (
                                    <div id="seccion-reg-ruc" className="flex flex-col gap-y-1">
                                        <label
                                            htmlFor="reg-ruc"
                                            className="block text-xs font-semibold text-slate-700"
                                        >
                                            Número de RUC (11 dígitos)
                                        </label>
                                        <div className="relative group">
                                            <FileText className="w-5 h-5 text-slate-500 group-focus-within:text-sky-700 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                                            <input
                                                id="reg-ruc"
                                                name="ruc"
                                                type="text"
                                                inputMode="numeric"
                                                pattern="[0-9]{11}"
                                                maxLength={11}
                                                value={ruc}
                                                onChange={(e) => setRuc(e.target.value.replace(/\D/g, '').slice(0, 11))}
                                                disabled={cargando}
                                                placeholder="20XXXXXXXXX o 10XXXXXXXXX"
                                                className={`w-full rounded-xl pl-11 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-white shadow-xs transition-all duration-150 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed border ${
                                                    error
                                                        ? 'border-rose-300 focus:border-rose-500 focus:ring-3 focus:ring-rose-500/15'
                                                        : 'border-slate-200 hover:border-slate-300 focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15'
                                                } focus:outline-none`}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Términos y Condiciones */}
                            <div className="flex items-start gap-2.5">
                                <input
                                    id="reg-terminos"
                                    name="terminos"
                                    type="checkbox"
                                    checked={aceptar}
                                    onChange={(e) => setAceptar(e.target.checked)}
                                    disabled={cargando}
                                    aria-required="true"
                                    className="w-4 h-4 mt-0.5 rounded text-sky-600 border-slate-300 focus:ring-sky-500 cursor-pointer"
                                />
                                <label
                                    htmlFor="reg-terminos"
                                    className="text-xs text-slate-600 leading-relaxed select-none"
                                >
                                    Acepto los{' '}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            alert(
                                                'Términos de Servicio StarLife:\n- Pedidos mínimos a partir de 5 bidones retornables de 20L.\n- Canje 1x1 multimarca contra entrega en buen estado.\n- Cobertura sujeta a ruta en Chimbote y Nuevo Chimbote.'
                                            )
                                        }
                                        className="text-sky-600 hover:text-sky-700 hover:underline font-semibold rounded focus-visible:outline-none cursor-pointer"
                                    >
                                        Términos de Servicio
                                    </button>{' '}
                                    y la{' '}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            alert(
                                                'Política de Privacidad StarLife:\n- Sus datos comerciales se utilizan exclusivamente para coordinar entregas y emitir comprobantes de pago.'
                                            )
                                        }
                                        className="text-sky-600 hover:text-sky-700 hover:underline font-semibold rounded focus-visible:outline-none cursor-pointer"
                                    >
                                        Política de Privacidad
                                    </button>.
                                </label>
                            </div>

                            {/* Botón de envío */}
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
                                        <span>Creando cuenta...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Crear mi Cuenta Comercial</span>
                                        <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                                    </>
                                )}
                            </button>

                            {/* Enlace a Login */}
                            <p className="text-sm text-center text-slate-500 font-medium mt-1">
                                ¿Ya tienes una cuenta comercial?{' '}
                                <Link
                                    to="/login"
                                    className="text-sky-600 hover:text-sky-700 font-bold hover:underline transition-colors focus-visible:outline-none"
                                >
                                    Inicia sesión aquí
                                </Link>
                            </p>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
