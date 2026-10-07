import React, { useState } from 'react';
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
    X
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
        }, 500);
    };

    const handleAccesoDemo = (tipo) => {
        const demos = {
            cliente: { identificador: '943000000', telefono: '943000000', nombre: 'Bodega San Martín', razonSocial: 'Bodega San Martín', rol: 'cliente_b2b', esDemo: true },
            caja: { identificador: 'caja@starlife.pe', nombre: 'Empleado de Caja y Planta', rol: 'planta_operador', esDemo: true },
            repartidor: { identificador: 'chofer@starlife.pe', nombre: 'Repartidor en Ruta (Unidad 01)', rol: 'repartidor_ruta', esDemo: true }
        };
        const rutas = { cliente: '/cliente', caja: '/planta/caja', repartidor: '/reparto' };
        localStorage.setItem('starlife_usuario', JSON.stringify(demos[tipo]));
        navigate(rutas[tipo]);
    };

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
            <div className="w-full max-w-5xl bg-white/95 backdrop-blur-md rounded-3xl shadow-[0_25px_60px_-15px_rgba(14,165,233,0.16),0_10px_30px_-5px_rgba(15,23,42,0.06)] border border-white/80 ring-1 ring-slate-900/5 overflow-hidden flex flex-col lg:flex-row min-h-[600px] animate-card-entrance relative z-10 transition-all duration-300">

                {/* COLUMNA VISUAL 40% — Estilo Luminoso y Cristalino (Pureza y Frescura) */}
                <div className="w-full lg:w-[40%] relative bg-sky-50 overflow-hidden flex flex-col justify-between p-6 sm:p-8 lg:p-10 min-h-[240px] lg:min-h-[600px] border-b lg:border-b-0 lg:border-r border-sky-100/80 group">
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
                                Agua Purificada & Mineralizada
                            </div>
                            <p className="text-xs text-slate-800 leading-relaxed font-normal drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)]">
                                Abastecimiento puntual de bidones de 20L para tu negocio en Chimbote.
                            </p>
                            <p className="text-[11px] text-slate-700 mt-1.5 font-normal drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)]">
                                Chimbote y Nuevo Chimbote
                            </p>
                        </div>
                    </div>
                </div>

                {/* COLUMNA FORMULARIO 60% */}
                <div className="w-full lg:w-[60%] bg-white p-8 sm:p-12 flex flex-col justify-center">
                    <div className="w-full max-w-md mx-auto">
                        {/* Botón Volver atrás */}
                        <Link
                            to="/"
                            className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-sky-600 transition-colors py-1.5 px-3 -ml-3 rounded-xl hover:bg-slate-100/80 w-fit mb-5 group"
                        >
                            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1 text-slate-400 group-hover:text-sky-600" />
                            <span>Volver atrás</span>
                        </Link>

                        {/* Encabezado */}
                        <h1 className="text-3xl font-black text-slate-900 tracking-tight">
                            Iniciar Sesión
                        </h1>
                        <p className="text-sm text-slate-500 mt-1 mb-6">
                            Accede al apartado correspondiente según tu función.
                        </p>

                        {/* Selector de Apartado Independiente (Cliente vs Empleado de Caja vs Repartidor) */}
                        <div className="mb-6">
                            <span className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-2">
                                Apartado de Acceso:
                            </span>
                            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-2xl border border-slate-200/80 text-xs font-bold">
                                <button
                                    type="button"
                                    onClick={() => cambiarApartado('cliente')}
                                    className={`py-2 px-1.5 rounded-xl transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
                                        tipoAcceso === 'cliente'
                                            ? 'bg-white text-sky-700 shadow-xs font-black ring-1 ring-slate-200'
                                            : 'text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    <Store className="w-4 h-4 text-sky-600" />
                                    <span className="truncate text-[11px]">Cliente B2B</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => cambiarApartado('caja')}
                                    className={`py-2 px-1.5 rounded-xl transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
                                        tipoAcceso === 'caja'
                                            ? 'bg-white text-blue-700 shadow-xs font-black ring-1 ring-slate-200'
                                            : 'text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    <Factory className="w-4 h-4 text-blue-600" />
                                    <span className="truncate text-[11px]">Empleado Caja</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => cambiarApartado('repartidor')}
                                    className={`py-2 px-1.5 rounded-xl transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
                                        tipoAcceso === 'repartidor'
                                            ? 'bg-white text-emerald-700 shadow-xs font-black ring-1 ring-slate-200'
                                            : 'text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    <Truck className="w-4 h-4 text-emerald-600" />
                                    <span className="truncate text-[11px]">Repartidor</span>
                                </button>
                            </div>
                        </div>

                        {/* Mensaje descriptivo del apartado activo */}
                        {tipoAcceso === 'cliente' && (
                            <div className="p-3 rounded-2xl bg-sky-50/70 border border-sky-200/80 text-xs text-sky-900 mb-5 flex items-center gap-2.5">
                                <Store className="w-4 h-4 text-sky-600 shrink-0" />
                                <span><strong>Portal Clientes B2B:</strong> Realiza pedidos de bidones de 20L y consulta tu historial.</span>
                            </div>
                        )}
                        {tipoAcceso === 'caja' && (
                            <div className="p-3 rounded-2xl bg-blue-50/70 border border-blue-200/80 text-xs text-blue-900 mb-5 flex items-center gap-2.5">
                                <Factory className="w-4 h-4 text-blue-600 shrink-0" />
                                <span><strong>Portal Empleado de Caja:</strong> Validación de Yape, control de caja de planta y stock.</span>
                            </div>
                        )}
                        {tipoAcceso === 'repartidor' && (
                            <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 text-xs text-emerald-900 mb-5 flex items-center gap-2.5">
                                <Truck className="w-4 h-4 text-emerald-600 shrink-0" />
                                <span><strong>Portal Repartidor en Ruta:</strong> Hoja de ruta móvil, entregas, mapa GPS y canje 1x1.</span>
                            </div>
                        )}

                        {/* Error */}
                        {error && (
                            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2.5 animate-card-entrance">
                                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                                <div className="font-medium">{error}</div>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-5">
                            {/* Identificador adaptado al rol */}
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                                    {tipoAcceso === 'cliente'
                                        ? 'Nombre del negocio o celular'
                                        : tipoAcceso === 'caja'
                                        ? 'Correo o usuario de Empleado de Caja'
                                        : 'Código o celular de Chofer / Repartidor'}
                                </label>
                                <div className="relative group">
                                    {tipoAcceso === 'cliente' ? (
                                        <Store className="w-5 h-5 text-slate-400 group-focus-within:text-sky-600 transition-colors duration-200 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                    ) : tipoAcceso === 'caja' ? (
                                        <Factory className="w-5 h-5 text-slate-400 group-focus-within:text-blue-600 transition-colors duration-200 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                    ) : (
                                        <Truck className="w-5 h-5 text-slate-400 group-focus-within:text-emerald-600 transition-colors duration-200 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                    )}
                                    <input
                                        type="text"
                                        value={identificador}
                                        onChange={(e) => setIdentificador(e.target.value)}
                                        placeholder={
                                            tipoAcceso === 'cliente'
                                                ? 'Ej. Bodega San Martín o 943 000 000'
                                                : tipoAcceso === 'caja'
                                                ? 'caja@starlife.pe o operador_caja'
                                                : 'chofer@starlife.pe o unidad01'
                                        }
                                        className="w-full bg-slate-50/50 hover:bg-white focus:bg-white rounded-xl border border-slate-300/80 hover:border-slate-400 focus:border-sky-500 pl-11 pr-4 py-3 text-sm sm:text-base text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10 shadow-xs focus:shadow-md transition-all duration-200"
                                        required
                                        autoFocus
                                    />
                                </div>
                            </div>

                            {/* Contraseña */}
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                                        Contraseña
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => setOlvidoModal(true)}
                                        className="text-xs font-semibold text-sky-600 hover:text-sky-700 hover:underline transition cursor-pointer"
                                    >
                                        ¿Olvidaste tu contraseña?
                                    </button>
                                </div>
                                <div className="relative group">
                                    <Lock className="w-5 h-5 text-slate-400 group-focus-within:text-sky-600 transition-colors duration-200 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                    <input
                                        type={mostrarPassword ? 'text' : 'password'}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="••••••••"
                                        className="w-full bg-slate-50/50 hover:bg-white focus:bg-white rounded-xl border border-slate-300/80 hover:border-slate-400 focus:border-sky-500 pl-11 pr-11 py-3 text-sm sm:text-base text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10 shadow-xs focus:shadow-md transition-all duration-200"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setMostrarPassword(!mostrarPassword)}
                                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition p-0.5 cursor-pointer"
                                        tabIndex={-1}
                                    >
                                        {mostrarPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                                    </button>
                                </div>
                            </div>

                            {/* Recordar sesión */}
                            <label className="flex items-center gap-2 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={recordar}
                                    onChange={(e) => setRecordar(e.target.checked)}
                                    className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500 border-slate-300 cursor-pointer"
                                />
                                <span className="text-xs text-slate-600 font-medium">Recordar sesión en este equipo</span>
                            </label>

                            {/* Botón con micro-interacción y efecto shimmer */}
                            <button
                                type="submit"
                                disabled={cargando}
                                className="group relative w-full py-3.5 bg-gradient-to-r from-sky-600 via-sky-500 to-sky-600 hover:from-sky-500 hover:to-sky-400 text-white font-bold rounded-xl shadow-lg shadow-sky-600/25 hover:shadow-sky-600/35 transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 overflow-hidden"
                            >
                                <div className="absolute inset-0 w-1/2 h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 animate-shimmer pointer-events-none"></div>

                                {cargando ? (
                                    <>
                                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                        <span>Ingresando...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Ingresar a {tipoAcceso === 'cliente' ? 'Clientes B2B' : tipoAcceso === 'caja' ? 'Caja y Planta' : 'Ruta Reparto'}</span>
                                        <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                                    </>
                                )}
                            </button>

                            {/* Enlace a Registro solo si es cliente */}
                            {tipoAcceso === 'cliente' && (
                                <p className="text-sm text-center text-slate-500 font-medium mt-4">
                                    ¿Tu negocio aún no está registrado?{' '}
                                    <Link to="/registro" className="text-sky-600 hover:text-sky-700 font-bold hover:underline transition">
                                        Regístrate aquí
                                    </Link>
                                </p>
                            )}
                        </form>

                        {/* Accesos Demo Claramente Separados */}
                        <div className="mt-8 pt-5 border-t border-slate-100 space-y-2">
                            <span className="block text-[11px] font-bold text-slate-400 text-center uppercase tracking-wider">
                                Accesos rápidos de prueba (Portales independientes):
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                                <button
                                    type="button"
                                    onClick={() => handleAccesoDemo('cliente')}
                                    className="p-2.5 rounded-xl bg-slate-50 hover:bg-sky-50 text-slate-700 hover:text-sky-800 border border-slate-200 transition text-center flex items-center justify-center gap-1.5 cursor-pointer font-bold shadow-2xs"
                                >
                                    <Building2 className="w-3.5 h-3.5 text-sky-600" />
                                    <span>Cliente B2B</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleAccesoDemo('caja')}
                                    className="p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-800 border border-slate-200 transition text-center flex items-center justify-center gap-1.5 cursor-pointer font-bold shadow-2xs"
                                >
                                    <Factory className="w-3.5 h-3.5 text-blue-600" />
                                    <span>Empleado Caja</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleAccesoDemo('repartidor')}
                                    className="p-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-200 transition text-center flex items-center justify-center gap-1.5 cursor-pointer font-bold shadow-2xs"
                                >
                                    <Truck className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>Repartidor</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal Recuperar Contraseña */}
            {olvidoModal && (
                <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl border border-slate-200 relative animate-in zoom-in-95 duration-200">
                        <button type="button" onClick={() => setOlvidoModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-100 transition cursor-pointer">
                            <X className="w-4 h-4" />
                        </button>
                        <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center mb-3">
                            <Phone className="w-5 h-5" />
                        </div>
                        <h3 className="text-base font-bold text-slate-900 mb-1">Recuperar Contraseña</h3>
                        <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                            Contáctanos por WhatsApp con tu número registrado para restablecer tu acceso:
                        </p>
                        <a
                            href="https://wa.me/51943000000?text=Hola%20StarLife,%20necesito%20recuperar%20mi%20contrase%C3%B1a%20B2B"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 transition text-center flex items-center justify-center gap-2 shadow-sm mb-2"
                        >
                            <Phone className="w-4 h-4" />Contactar por WhatsApp
                        </a>
                        <button type="button" onClick={() => setOlvidoModal(false)} className="w-full py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition text-center cursor-pointer">
                            Cerrar
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
