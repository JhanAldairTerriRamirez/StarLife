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

        if (!nombre.trim()) { setError('Ingresa el nombre de tu negocio o nombre personal.'); return; }
        if (!/^\d{9}$/.test(celular)) { setError('El celular debe tener exactamente 9 dígitos.'); return; }
        if (password.length < 6) { setError('La contraseña debe tener al menos 6 caracteres.'); return; }
        if (password !== confirmarPassword) { setError('Las contraseñas no coinciden.'); return; }
        if (!aceptar) { setError('Debes aceptar los Términos y Condiciones.'); return; }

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
        if (password.length < 8) return { porcentaje: 75, texto: 'Buena', color: 'bg-sky-500' };
        return { porcentaje: 100, texto: 'Fuerte', color: 'bg-emerald-500' };
    };

    const fuerza = fortalezaPassword();

    return (
        <div className="min-h-screen w-full bg-gradient-to-br from-slate-50 via-sky-50/50 to-slate-100/90 flex items-center justify-center p-4 sm:p-6 lg:p-8 relative overflow-hidden font-sans selection:bg-sky-500 selection:text-white">
            {/* 1. Malla arquitectónica Dot Matrix con máscara radial suave */}
            <div className="absolute inset-0 bg-dot-matrix [mask-image:radial-gradient(ellipse_60%_60%_at_50%_50%,#000_40%,transparent_100%)] opacity-70 pointer-events-none"></div>

            {/* 2. Malla sutil de líneas geométricas */}
            <div className="absolute inset-0 bg-grid-mesh [mask-image:radial-gradient(ellipse_70%_70%_at_50%_50%,#000_30%,transparent_90%)] opacity-40 pointer-events-none"></div>

            {/* 3. Orbe de luz flotante 1 (Top-Left: Cyan / Sky) */}
            <div className="absolute -top-32 -left-32 w-80 sm:w-[520px] h-80 sm:h-[520px] rounded-full bg-gradient-to-tr from-sky-400/25 via-cyan-300/15 to-transparent blur-3xl animate-float-slow pointer-events-none"></div>

            {/* 4. Orbe de luz flotante 2 (Bottom-Right: Cobalt / Indigo) */}
            <div className="absolute -bottom-32 -right-32 w-80 sm:w-[500px] h-80 sm:h-[500px] rounded-full bg-gradient-to-bl from-blue-500/20 via-sky-400/15 to-transparent blur-3xl animate-float-reverse pointer-events-none"></div>

            {/* 5. Halo de luz central que da soporte a la tarjeta */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] sm:w-[650px] h-[260px] sm:h-[450px] rounded-full bg-sky-200/35 blur-3xl animate-pulse-aura pointer-events-none"></div>

            {/* 6. Ondas concéntricas de agua en el fondo (Identidad de pureza StarLife) */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] sm:w-[850px] h-[550px] sm:h-[850px] rounded-full border border-sky-400/15 animate-water-wave pointer-events-none"></div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] sm:w-[650px] h-[400px] sm:h-[650px] rounded-full border border-sky-300/10 animate-water-wave pointer-events-none" style={{ animationDelay: '-6s' }}></div>

            {/* Tarjeta Contenedora con animación de entrada profesional */}
            <div className="w-full max-w-5xl bg-white/95 backdrop-blur-md rounded-3xl shadow-[0_25px_60px_-15px_rgba(14,165,233,0.16),0_10px_30px_-5px_rgba(15,23,42,0.06)] border border-white/80 ring-1 ring-slate-900/5 overflow-hidden flex flex-col lg:flex-row min-h-[640px] animate-card-entrance relative z-10 transition-all duration-300">

                {/* COLUMNA VISUAL 40% — Estilo Luminoso y Cristalino (Pureza y Frescura) */}
                <div className="w-full lg:w-[40%] relative bg-sky-50 overflow-hidden flex flex-col justify-between p-6 sm:p-8 lg:p-10 min-h-[240px] lg:min-h-[640px] border-b lg:border-b-0 lg:border-r border-sky-100/80 group">
                    {/* Imagen de agua cristalina diurna en alta luminosidad */}
                    <div
                        className="absolute inset-0 bg-cover bg-center pointer-events-none transition-transform duration-1000 ease-out group-hover:scale-105"
                        style={{
                            backgroundImage: `url('/crystalline-water.jpg')`
                        }}
                    ></div>
                    {/* Overlay sutil de luz y brillo cristalino sin tonos negros */}
                    <div className="absolute inset-0 bg-gradient-to-t from-sky-950/15 via-transparent to-transparent pointer-events-none"></div>

                    {/* Logotipo Superior con máxima transparencia */}
                    <div className="relative z-10">
                        <Link to="/" className="inline-flex items-center gap-2.5 p-1.5 rounded-2xl bg-white/[0.04] hover:bg-white/15 backdrop-blur-[1px] border border-white/30 group/logo transition-all duration-200 shadow-xs">
                            <div className="w-8 h-8 rounded-xl bg-sky-600/90 text-white flex items-center justify-center shadow-xs">
                                <Droplets className="w-4.5 h-4.5 text-white" />
                            </div>
                            <div className="pr-2">
                                <span className="text-lg font-black tracking-tight text-slate-900 block leading-none drop-shadow-[0_1px_2px_rgba(255,255,255,0.8)]">
                                    Star<span className="text-sky-600">Life</span>
                                </span>
                                <span className="text-[9px] uppercase tracking-widest text-sky-950 font-extrabold block mt-0.5 drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)]">
                                    Agua Purificada
                                </span>
                            </div>
                        </Link>
                    </div>

                    {/* Mensaje Editorial Inferior ultra transparente (prácticamente cristal puro) */}
                    <div className="relative z-10 mt-auto pt-6">
                        <div className="p-3.5 sm:p-4 rounded-2xl bg-white/[0.04] backdrop-blur-[1px] border border-white/25 shadow-xs">
                            <div className="inline-block px-2.5 py-0.5 rounded-full bg-sky-500/10 border border-sky-500/25 text-sky-950 text-[10px] font-extrabold uppercase tracking-wider mb-2">
                                Pureza y Frescura Garantizada
                            </div>
                            <div className="space-y-1.5">
                                <div className="flex items-center gap-2 text-slate-800 text-xs font-normal drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)]">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                                    <span>Registro en menos de 30 segundos</span>
                                </div>
                                <div className="flex items-center gap-2 text-slate-800 text-xs font-normal drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)]">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                                    <span>Pedidos ilimitados desde tu celular</span>
                                </div>
                                <div className="flex items-center gap-2 text-slate-800 text-xs font-normal drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)]">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                                    <span>Despacho directo en Chimbote</span>
                                </div>
                            </div>
                            <p className="text-[11px] text-slate-700 mt-2 font-normal drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)]">
                                Empieza hoy
                            </p>
                        </div>
                    </div>
                </div>

                {/* COLUMNA FORMULARIO 60% */}
                <div className="w-full lg:w-[60%] bg-white p-8 sm:p-10 flex flex-col justify-center overflow-y-auto">
                    <div className="w-full max-w-md mx-auto">
                        {/* Botón Volver atrás */}
                        <Link
                            to="/"
                            className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-sky-600 transition-colors py-1.5 px-3 -ml-3 rounded-xl hover:bg-slate-100/80 w-fit mb-4 group"
                        >
                            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1 text-slate-400 group-hover:text-sky-600" />
                            <span>Volver atrás</span>
                        </Link>

                        {/* Encabezado */}
                        <h1 className="text-3xl font-black text-slate-900 tracking-tight">
                            Crea tu Cuenta
                        </h1>
                        <p className="text-sm text-slate-500 mt-1 mb-6">
                            Regístrate y empieza a pedir bidones al por mayor.
                        </p>

                        {/* Error */}
                        {error && (
                            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2.5 animate-card-entrance">
                                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                                <div className="font-medium">{error}</div>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            {/* Nombre */}
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                    Nombre de tu negocio o personal <span className="text-rose-500">*</span>
                                </label>
                                <div className="relative group">
                                    <Store className="w-5 h-5 text-slate-400 group-focus-within:text-sky-600 transition-colors duration-200 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                    <input
                                        type="text"
                                        value={nombre}
                                        onChange={(e) => setNombre(e.target.value)}
                                        placeholder="Ej. Bodega San Martín o Juan Pérez"
                                        className="w-full bg-slate-50/50 hover:bg-white focus:bg-white rounded-xl border border-slate-300/80 hover:border-slate-400 focus:border-sky-500 pl-11 pr-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10 shadow-xs focus:shadow-md transition-all duration-200"
                                        required
                                        autoFocus
                                    />
                                </div>
                            </div>

                            {/* Celular */}
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                    Celular / WhatsApp <span className="text-rose-500">*</span>
                                </label>
                                <div className="relative group">
                                    <Phone className="w-5 h-5 text-slate-400 group-focus-within:text-sky-600 transition-colors duration-200 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                    <input
                                        type="tel"
                                        value={celular}
                                        onChange={(e) => setCelular(e.target.value.replace(/\D/g, '').slice(0, 9))}
                                        placeholder="943 000 000"
                                        className="w-full bg-slate-50/50 hover:bg-white focus:bg-white rounded-xl border border-slate-300/80 hover:border-slate-400 focus:border-sky-500 pl-11 pr-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10 shadow-xs focus:shadow-md transition-all duration-200"
                                        required
                                        maxLength={9}
                                    />
                                </div>
                                <p className="text-[11px] text-slate-400 mt-1 pl-1">
                                    Este será tu identificador para iniciar sesión.
                                </p>
                            </div>

                            {/* Contraseña y confirmar — en 2 columnas en sm+ */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                        Contraseña <span className="text-rose-500">*</span>
                                    </label>
                                    <div className="relative group">
                                        <Lock className="w-5 h-5 text-slate-400 group-focus-within:text-sky-600 transition-colors duration-200 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                        <input
                                            type={mostrarPassword ? 'text' : 'password'}
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="Mín. 6 caracteres"
                                            className="w-full bg-slate-50/50 hover:bg-white focus:bg-white rounded-xl border border-slate-300/80 hover:border-slate-400 focus:border-sky-500 pl-11 pr-10 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10 shadow-xs focus:shadow-md transition-all duration-200"
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setMostrarPassword(!mostrarPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition p-0.5 cursor-pointer"
                                            tabIndex={-1}
                                        >
                                            {mostrarPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                        Confirmar <span className="text-rose-500">*</span>
                                    </label>
                                    <div className="relative group">
                                        <Lock className="w-5 h-5 text-slate-400 group-focus-within:text-sky-600 transition-colors duration-200 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                        <input
                                            type={mostrarPassword ? 'text' : 'password'}
                                            value={confirmarPassword}
                                            onChange={(e) => setConfirmarPassword(e.target.value)}
                                            placeholder="Repite contraseña"
                                            className="w-full bg-slate-50/50 hover:bg-white focus:bg-white rounded-xl border border-slate-300/80 hover:border-slate-400 focus:border-sky-500 pl-11 pr-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10 shadow-xs focus:shadow-md transition-all duration-200"
                                            required
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Barra de fortaleza */}
                            {password && (
                                <div className="flex items-center gap-2 transition-all duration-300">
                                    <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                        <div
                                            className={`h-full rounded-full transition-all duration-500 ease-out ${fuerza.color}`}
                                            style={{ width: `${fuerza.porcentaje}%` }}
                                        ></div>
                                    </div>
                                    <span className="text-[11px] font-semibold text-slate-500">{fuerza.texto}</span>
                                </div>
                            )}

                            {/* Correo Opcional */}
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                    Correo electrónico <span className="text-slate-400 font-normal normal-case">(opcional)</span>
                                </label>
                                <div className="relative group">
                                    <Mail className="w-5 h-5 text-slate-400 group-focus-within:text-sky-600 transition-colors duration-200 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                    <input
                                        type="email"
                                        value={correo}
                                        onChange={(e) => setCorreo(e.target.value)}
                                        placeholder="correo@ejemplo.com"
                                        className="w-full bg-slate-50/50 hover:bg-white focus:bg-white rounded-xl border border-slate-300/80 hover:border-slate-400 focus:border-sky-500 pl-11 pr-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10 shadow-xs focus:shadow-md transition-all duration-200"
                                    />
                                </div>
                            </div>

                            {/* RUC colapsable */}
                            <div>
                                <button
                                    type="button"
                                    onClick={() => setMostrarRuc(!mostrarRuc)}
                                    className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-sky-600 transition font-semibold cursor-pointer group/ruc"
                                >
                                    <FileText className="w-3.5 h-3.5 group-hover/ruc:text-sky-600 transition" />
                                    <span>¿Necesitas factura? Agrega tu RUC</span>
                                    {mostrarRuc ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                </button>
                                {mostrarRuc && (
                                    <div className="mt-2 animate-card-entrance">
                                        <div className="relative group">
                                            <FileText className="w-5 h-5 text-slate-400 group-focus-within:text-sky-600 transition-colors duration-200 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                            <input
                                                type="text"
                                                value={ruc}
                                                onChange={(e) => setRuc(e.target.value.replace(/\D/g, '').slice(0, 11))}
                                                placeholder="20XXXXXXXXX o 10XXXXXXXXX"
                                                className="w-full bg-slate-50/50 hover:bg-white focus:bg-white rounded-xl border border-slate-300/80 hover:border-slate-400 focus:border-sky-500 pl-11 pr-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10 shadow-xs focus:shadow-md transition-all duration-200"
                                                maxLength={11}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Términos */}
                            <label className="flex items-start gap-2.5 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={aceptar}
                                    onChange={(e) => setAceptar(e.target.checked)}
                                    className="w-4 h-4 mt-0.5 rounded text-sky-600 focus:ring-sky-500 border-slate-300 cursor-pointer"
                                />
                                <span className="text-xs text-slate-600 leading-relaxed">
                                    Acepto los{' '}
                                    <a href="#" className="text-sky-600 hover:underline font-semibold">Términos de Servicio</a>{' '}
                                    y la{' '}
                                    <a href="#" className="text-sky-600 hover:underline font-semibold">Política de Privacidad</a>.
                                </span>
                            </label>

                            {/* Botón con micro-interacción y efecto shimmer */}
                            <button
                                type="submit"
                                disabled={cargando}
                                className="group relative w-full py-3.5 bg-gradient-to-r from-sky-600 via-sky-500 to-sky-600 hover:from-sky-500 hover:to-sky-400 text-white font-bold rounded-xl shadow-lg shadow-sky-600/25 hover:shadow-sky-600/35 transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 overflow-hidden"
                            >
                                {/* Destello continuo suave de shimmer */}
                                <div className="absolute inset-0 w-1/2 h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 animate-shimmer pointer-events-none"></div>

                                {cargando ? (
                                    <>
                                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                        <span>Creando cuenta...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Crear mi Cuenta Comercial</span>
                                        <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                                    </>
                                )}
                            </button>

                            {/* Enlace a Login */}
                            <p className="text-sm text-center text-slate-500 font-medium mt-3">
                                ¿Ya tienes una cuenta comercial?{' '}
                                <Link to="/login" className="text-sky-600 hover:text-sky-700 font-bold hover:underline transition">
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
