import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import crypto from 'node:crypto';
import { ZodError } from 'zod';
import { prisma } from '../../config/prisma.js';
import {
    getAccessTokenExpiresIn,
    getGoogleClientId,
    getJwtRefreshSecret,
    getJwtSecret,
    getRefreshTokenDays
} from '../../config/env.js';
import { validarCorreoReal } from '../../utils/emailValidator.js';
import {
    changePasswordSchema,
    googleAuthSchema,
    limpiarTexto,
    loginSchema,
    normalizarTelefono,
    registerSchema
} from './auth.schema.js';

const googleClient = new OAuth2Client(getGoogleClientId() || undefined);

// Hash Bcrypt válido (cost 10) para igualar tiempos de respuesta cuando el usuario no existe
const DUMMY_BCRYPT_HASH = '$2a$10$QpOzMMWMPQq51812cIIIaO3ZSoo8vI3SFscWRYghlpLL0BNDi.vjW';
const ERROR_CREDENCIALES_INVALIDAS = 'Credenciales inválidas. Verifique su correo/celular y contraseña.';
const GOOGLE_TIMEOUT_MS = 8000;

const USUARIO_PUBLIC_SELECT = {
    id_usuario: true,
    id_rol: true,
    email: true,
    telefono: true,
    nombre_completo: true,
    estado_activo: true,
    ultimo_login: true,
    fecha_registro: true,
    fecha_actualizacion: true,
    rol: {
        select: {
            id_rol: true,
            nombre_rol: true,
            descripcion: true,
            nivel_acceso: true
        }
    },
    cliente: {
        select: {
            id_cliente: true,
            id_usuario: true,
            tipo_documento: true,
            numero_documento: true,
            razon_social: true,
            contacto_encargado: true,
            saldo_envases_custodia: true,
            fecha_registro: true,
            fecha_actualizacion: true,
            direccion_entrega: {
                where: { es_principal: true }
            }
        }
    }
};

function crearErrorHttp(statusCode, message) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function validarConEsquema(schema, payload) {
    try {
        return schema.parse(payload ?? {});
    } catch (error) {
        if (error instanceof ZodError || error?.name === 'ZodError') {
            throw crearErrorHttp(400, error.errors?.[0]?.message || 'Datos de solicitud inválidos');
        }
        throw error;
    }
}

function signAccessToken(usuario) {
    const tokenPayload = {
        id_usuario: usuario.id_usuario,
        id_rol: usuario.id_rol,
        nombre_rol: usuario.rol.nombre_rol,
        nivel_acceso: usuario.rol.nivel_acceso,
        id_cliente: usuario.cliente?.id_cliente ?? null
    };
    return jwt.sign(tokenPayload, getJwtSecret(), { expiresIn: getAccessTokenExpiresIn() });
}

export function hashRefreshToken(rawToken) {
    return crypto
        .createHmac('sha256', getJwtRefreshSecret())
        .update(String(rawToken))
        .digest('hex');
}

function esRefreshTokenEstructuralmenteValido(rawToken) {
    return typeof rawToken === 'string'
        && rawToken.length > 0
        && rawToken.length <= 512
        && /^[A-Za-z0-9._~-]+$/.test(rawToken);
}

function sanitizarTextoSesion(valor, maxLen) {
    if (typeof valor !== 'string') return null;
    const limpio = limpiarTexto(valor);
    return limpio ? limpio.slice(0, maxLen) : null;
}

export async function crearSesionTx(tx, { idUsuario, familiaId, ipOrigen, userAgent }) {
    const rawToken = crypto.randomBytes(48).toString('base64url');
    const tokenHash = hashRefreshToken(rawToken);
    const familiaIdFinal = familiaId || crypto.randomUUID();
    const ahora = new Date();
    const expiraEn = new Date(ahora.getTime() + getRefreshTokenDays() * 86400 * 1000);

    const sesion = await tx.sesion_usuario.create({
        data: {
            id_usuario: idUsuario,
            familia_id: familiaIdFinal,
            token_hash: tokenHash,
            user_agent: sanitizarTextoSesion(userAgent, 255),
            ip_origen: sanitizarTextoSesion(ipOrigen, 64),
            expira_en: expiraEn
        }
    });

    return { rawToken, sesion };
}

async function revocarFamiliaSesiones(db, familiaId, motivo, fecha = new Date()) {
    return db.sesion_usuario.updateMany({
        where: {
            familia_id: familiaId,
            revocada_en: null
        },
        data: {
            revocada_en: fecha,
            revocada_motivo: motivo
        }
    });
}

async function revocarSesionPorId(db, idSesion, motivo, fecha = new Date()) {
    return db.sesion_usuario.updateMany({
        where: {
            id_sesion: idSesion,
            revocada_en: null
        },
        data: {
            revocada_en: fecha,
            revocada_motivo: motivo
        }
    });
}

/**
 * Unifica la estructura segura de respuesta de usuario (sin password_hash).
 */
function formatearUsuarioRespuesta(usuario) {
    return {
        id_usuario: usuario.id_usuario,
        id_rol: usuario.id_rol,
        email: usuario.email,
        telefono: usuario.telefono,
        nombre_completo: usuario.nombre_completo,
        estado_activo: usuario.estado_activo,
        ultimo_login: usuario.ultimo_login ?? null,
        fecha_registro: usuario.fecha_registro,
        fecha_actualizacion: usuario.fecha_actualizacion,
        rol: usuario.rol
            ? {
                id_rol: usuario.rol.id_rol,
                nombre_rol: usuario.rol.nombre_rol,
                descripcion: usuario.rol.descripcion,
                nivel_acceso: usuario.rol.nivel_acceso
            }
            : null,
        cliente: usuario.cliente
            ? {
                id_cliente: usuario.cliente.id_cliente,
                id_usuario: usuario.cliente.id_usuario,
                tipo_documento: usuario.cliente.tipo_documento,
                numero_documento: usuario.cliente.numero_documento,
                razon_social: usuario.cliente.razon_social,
                contacto_encargado: usuario.cliente.contacto_encargado,
                saldo_envases_custodia: usuario.cliente.saldo_envases_custodia,
                fecha_registro: usuario.cliente.fecha_registro,
                fecha_actualizacion: usuario.cliente.fecha_actualizacion,
                direccion_entrega: Array.isArray(usuario.cliente.direccion_entrega)
                    ? usuario.cliente.direccion_entrega
                    : []
            }
            : null
    };
}

function generarDocumentoProvisional() {
    return `TMP-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
}

async function obtenerRolClienteB2B() {
    const rolCliente = await prisma.rol.findUnique({
        where: { nombre_rol: 'CLIENTE_B2B' }
    });
    if (!rolCliente) {
        throw crearErrorHttp(500, 'El rol CLIENTE_B2B no existe en la base de datos');
    }
    return rolCliente;
}

function mapearErrorUnicidadPrisma(error) {
    if (error?.code !== 'P2002') {
        return error;
    }

    const target = Array.isArray(error.meta?.target)
        ? error.meta.target.join(',')
        : String(error.meta?.target || '');

    let mensaje = 'Ya existe una cuenta registrada con los datos proporcionados.';
    if (target.includes('email')) {
        mensaje = 'El correo electrónico ya está registrado';
    } else if (target.includes('telefono')) {
        mensaje = 'El número de celular ya está registrado';
    } else if (target.includes('numero_documento')) {
        mensaje = 'El documento comercial ya está registrado';
    }

    return crearErrorHttp(409, mensaje);
}

/**
 * Valida la credencial o access_token de Google contra los servidores oficiales de Google.
 * Exige que la audiencia (aud/azp) coincida con GOOGLE_CLIENT_ID del servidor.
 */
async function verificarCredencialGoogle({ credential, access_token, googleClientId }) {
    if (credential) {
        try {
            const ticket = await googleClient.verifyIdToken({
                idToken: credential,
                audience: googleClientId
            });
            const payload = ticket.getPayload();
            return {
                email: payload?.email || '',
                name: payload?.name || '',
                picture: payload?.picture || '',
                emailVerified: Boolean(payload?.email_verified)
            };
        } catch (err) {
            console.warn('[GoogleAuth] Falló verifyIdToken:', err.message);
            throw crearErrorHttp(401, 'El token de identidad de Google no es válido o ha expirado');
        }
    }

    try {
        const resTokenInfo = await fetch('https://www.googleapis.com/oauth2/v3/tokeninfo', {
            headers: { Authorization: `Bearer ${access_token}` },
            signal: AbortSignal.timeout(GOOGLE_TIMEOUT_MS)
        });

        if (!resTokenInfo.ok) {
            throw crearErrorHttp(401, 'El token de acceso de Google no es válido o ha expirado');
        }

        const tokenInfo = await resTokenInfo.json();
        const audienceValida = tokenInfo?.aud === googleClientId || tokenInfo?.azp === googleClientId;
        if (!audienceValida) {
            throw crearErrorHttp(401, 'El token de Google no pertenece a esta aplicación');
        }

        if (tokenInfo?.expires_in !== undefined && Number(tokenInfo.expires_in) <= 0) {
            throw crearErrorHttp(401, 'El token de acceso de Google ha expirado');
        }

        const resUserInfo = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${access_token}` },
            signal: AbortSignal.timeout(GOOGLE_TIMEOUT_MS)
        });

        if (!resUserInfo.ok) {
            throw crearErrorHttp(401, 'No se pudo validar el token con los servidores de Google');
        }

        const userInfo = await resUserInfo.json();

        if (
            tokenInfo?.email &&
            userInfo?.email &&
            tokenInfo.email.toLowerCase() !== userInfo.email.toLowerCase()
        ) {
            throw crearErrorHttp(401, 'Los datos del token de Google no son consistentes');
        }

        return {
            email: userInfo?.email || tokenInfo?.email || '',
            name: userInfo?.name || '',
            picture: userInfo?.picture || '',
            emailVerified:
                userInfo?.email_verified === true ||
                userInfo?.email_verified === 'true' ||
                tokenInfo?.email_verified === true ||
                tokenInfo?.email_verified === 'true'
        };
    } catch (err) {
        if (err?.statusCode) {
            throw err;
        }
        throw crearErrorHttp(401, 'Error al conectar con la API de Google');
    }
}

async function registrarLoginConSesion(idUsuario, contexto = {}) {
    return prisma.$transaction(async (tx) => {
        const ahora = new Date();
        await tx.usuario.update({
            where: { id_usuario: idUsuario },
            data: { ultimo_login: ahora }
        });
        const { rawToken } = await crearSesionTx(tx, {
            idUsuario,
            ipOrigen: contexto?.ipOrigen,
            userAgent: contexto?.userAgent
        });
        return { refreshToken: rawToken, ultimoLogin: ahora };
    });
}

/**
 * Servicio de Lógica de Negocio y Seguridad de Autenticación para StarLife S.A.C.
 */
class AuthService {
    /**
     * Inicia sesión permitiendo identificador por correo electrónico o celular.
     * Aplica protección estricta contra enumeración de usuarios y tiempos constantes con Bcrypt.
     */
    async login(rawParams, contexto = {}) {
        const { identificador, password } = validarConEsquema(loginSchema, rawParams);
        const limpio = limpiarTexto(identificador);
        const telefonoNormalizado = normalizarTelefono(limpio);

        const whereOr = [{ email: limpio.toLowerCase() }];
        if (telefonoNormalizado) {
            whereOr.push({ telefono: telefonoNormalizado });
        } else if (!limpio.includes('@')) {
            whereOr.push({ telefono: limpio });
        }

        const usuario = await prisma.usuario.findFirst({
            where: { OR: whereOr },
            select: {
                ...USUARIO_PUBLIC_SELECT,
                password_hash: true
            }
        });

        // Ejecutar siempre bcrypt.compare (incluso si el usuario no existe) para evitar timing attacks
        const hashObjetivo = usuario?.password_hash || DUMMY_BCRYPT_HASH;
        const passwordValida = await bcrypt.compare(password, hashObjetivo);

        // Respuesta idéntica 401 ante usuario inexistente, clave inválida o cuenta inactiva
        if (!usuario || !passwordValida || !usuario.estado_activo) {
            throw crearErrorHttp(401, ERROR_CREDENCIALES_INVALIDAS);
        }

        const { refreshToken, ultimoLogin } = await registrarLoginConSesion(usuario.id_usuario, contexto);
        usuario.ultimo_login = ultimoLogin;

        return {
            token: signAccessToken(usuario),
            refreshToken,
            usuario: formatearUsuarioRespuesta(usuario)
        };
    }

    /**
     * Registra un nuevo Cliente B2B (Bodega, Tienda o Empresa).
     * Utiliza una transacción atómica de Prisma para crear Usuario, Cliente y Dirección principal.
     */
    async registerB2BClient(rawData, contexto = {}) {
        const {
            nombre_completo,
            email,
            telefono,
            password,
            tipo_documento,
            numero_documento,
            razon_social,
            contacto_encargado,
            direccion_texto,
            distrito,
            referencia
        } = validarConEsquema(registerSchema, rawData);

        let cleanEmail = email || null;
        if (cleanEmail) {
            const validacionEmail = await validarCorreoReal(cleanEmail);
            if (!validacionEmail.isValid) {
                throw crearErrorHttp(400, validacionEmail.error);
            }
            cleanEmail = validacionEmail.cleanEmail;
        }

        const cleanTelefono = telefono || null;
        const cleanNombre = nombre_completo.slice(0, 100);
        const cleanRazonSocial = (razon_social || cleanNombre).slice(0, 120);
        const cleanContactoEncargado = (contacto_encargado || cleanNombre).slice(0, 80);
        const cleanDireccion = direccion_texto || null;
        const cleanDistrito = distrito || 'Chimbote';
        const cleanReferencia = referencia || null;

        // 1. Validar duplicados de correo y celular si fueron provistos
        if (cleanEmail) {
            const existeEmail = await prisma.usuario.findUnique({
                where: { email: cleanEmail },
                select: { id_usuario: true }
            });
            if (existeEmail) {
                throw crearErrorHttp(409, `El correo ${cleanEmail} ya está registrado`);
            }
        }

        if (cleanTelefono) {
            const existeTelefono = await prisma.usuario.findUnique({
                where: { telefono: cleanTelefono },
                select: { id_usuario: true }
            });
            if (existeTelefono) {
                throw crearErrorHttp(409, `El celular ${cleanTelefono} ya está registrado`);
            }
        }

        // 2. Determinar documento comercial o generar identificador provisional TMP-* seguro
        let cleanDocumento = numero_documento || null;
        let tipoDoc = tipo_documento;

        if (cleanDocumento) {
            tipoDoc = tipoDoc || (cleanDocumento.length === 11 ? 'RUC' : 'DNI');
            const existeDoc = await prisma.cliente.findUnique({
                where: { numero_documento: cleanDocumento },
                select: { id_cliente: true }
            });
            if (existeDoc) {
                throw crearErrorHttp(409, `El documento comercial ${cleanDocumento} ya está registrado`);
            }
        } else {
            tipoDoc = 'DNI';
            for (let intento = 0; intento < 3; intento += 1) {
                const candidato = generarDocumentoProvisional();
                const existeDoc = await prisma.cliente.findUnique({
                    where: { numero_documento: candidato },
                    select: { id_cliente: true }
                });
                if (!existeDoc) {
                    cleanDocumento = candidato;
                    break;
                }
            }
            if (!cleanDocumento) {
                cleanDocumento = generarDocumentoProvisional();
            }
        }

        // 3. Obtener el rol oficial CLIENTE_B2B
        const rolCliente = await obtenerRolClienteB2B();

        // 4. Encriptar contraseña con Bcrypt
        const passwordHash = await bcrypt.hash(password, 10);

        // 5. Transacción atómica creando usuario, cliente, dirección y sesión (sin devolver password_hash)
        let resultadoTx;
        try {
            resultadoTx = await prisma.$transaction(async (tx) => {
                const ahora = new Date();
                const nuevoUsuario = await tx.usuario.create({
                    data: {
                        id_rol: rolCliente.id_rol,
                        email: cleanEmail,
                        telefono: cleanTelefono,
                        password_hash: passwordHash,
                        nombre_completo: cleanNombre,
                        estado_activo: true,
                        ultimo_login: ahora
                    },
                    select: {
                        id_usuario: true,
                        id_rol: true,
                        email: true,
                        telefono: true,
                        nombre_completo: true,
                        estado_activo: true,
                        ultimo_login: true,
                        fecha_registro: true,
                        fecha_actualizacion: true
                    }
                });

                const nuevoCliente = await tx.cliente.create({
                    data: {
                        id_usuario: nuevoUsuario.id_usuario,
                        tipo_documento: tipoDoc,
                        numero_documento: cleanDocumento,
                        razon_social: cleanRazonSocial,
                        contacto_encargado: cleanContactoEncargado,
                        saldo_envases_custodia: 0
                    }
                });

                const direcciones = [];
                if (cleanDireccion) {
                    const nuevaDireccion = await tx.direccion_entrega.create({
                        data: {
                            id_cliente: nuevoCliente.id_cliente,
                            direccion_texto: cleanDireccion,
                            distrito: cleanDistrito,
                            referencia: cleanReferencia,
                            es_principal: true
                        }
                    });
                    direcciones.push(nuevaDireccion);
                }

                const { rawToken } = await crearSesionTx(tx, {
                    idUsuario: nuevoUsuario.id_usuario,
                    ipOrigen: contexto?.ipOrigen,
                    userAgent: contexto?.userAgent
                });

                return {
                    refreshToken: rawToken,
                    usuario: {
                        ...nuevoUsuario,
                        rol: rolCliente,
                        cliente: {
                            ...nuevoCliente,
                            direccion_entrega: direcciones
                        }
                    }
                };
            });
        } catch (error) {
            throw mapearErrorUnicidadPrisma(error);
        }

        return {
            token: signAccessToken(resultadoTx.usuario),
            refreshToken: resultadoTx.refreshToken,
            usuario: formatearUsuarioRespuesta(resultadoTx.usuario)
        };
    }

    /**
     * Retorna el perfil y datos del usuario actual sin seleccionar password_hash
     * @param {number} id_usuario
     */
    async getMe(id_usuario) {
        const usuario = await prisma.usuario.findUnique({
            where: { id_usuario },
            select: USUARIO_PUBLIC_SELECT
        });

        if (!usuario) {
            throw crearErrorHttp(404, 'Usuario no encontrado');
        }

        return formatearUsuarioRespuesta(usuario);
    }

    /**
     * Autenticación o auto-registro comercial mediante Google OAuth 2.0
     */
    async loginWithGoogle(rawParams, contexto = {}) {
        const { credential, access_token } = validarConEsquema(googleAuthSchema, rawParams);

        const googleClientId = getGoogleClientId();
        if (!googleClientId) {
            throw crearErrorHttp(500, 'La autenticación con Google no está configurada en el servidor');
        }

        const { email, name, picture, emailVerified } = await verificarCredencialGoogle({
            credential,
            access_token,
            googleClientId
        });

        if (!email || !emailVerified) {
            throw crearErrorHttp(400, 'El correo electrónico de Google no está verificado.');
        }

        const emailNormalizado = limpiarTexto(email).toLowerCase();
        if (emailNormalizado.length > 100) {
            throw crearErrorHttp(400, 'El correo electrónico de Google excede los 100 caracteres permitidos');
        }

        let usuario = await prisma.usuario.findFirst({
            where: { email: emailNormalizado },
            select: USUARIO_PUBLIC_SELECT
        });

        let refreshToken;

        if (usuario) {
            if (!usuario.estado_activo) {
                throw crearErrorHttp(403, 'Su cuenta se encuentra inactiva. Comuníquese con StarLife S.A.C.');
            }
            const loginTx = await registrarLoginConSesion(usuario.id_usuario, contexto);
            usuario.ultimo_login = loginTx.ultimoLogin;
            refreshToken = loginTx.refreshToken;
        } else {
            const rolCliente = await obtenerRolClienteB2B();
            const randomPassword = crypto.randomBytes(32).toString('hex');
            const passwordHash = await bcrypt.hash(randomPassword, 10);
            const nombreLimpio = (limpiarTexto(name) || 'Cliente Google').slice(0, 100);
            const razonSocialLimpia = nombreLimpio.slice(0, 120);
            const contactoLimpio = nombreLimpio.slice(0, 80);
            const docProvisional = generarDocumentoProvisional();

            try {
                const creadoTx = await prisma.$transaction(async (tx) => {
                    const ahora = new Date();
                    const creado = await tx.usuario.create({
                        data: {
                            id_rol: rolCliente.id_rol,
                            email: emailNormalizado,
                            telefono: null,
                            password_hash: passwordHash,
                            nombre_completo: nombreLimpio,
                            estado_activo: true,
                            ultimo_login: ahora,
                            cliente: {
                                create: {
                                    tipo_documento: 'DNI',
                                    numero_documento: docProvisional,
                                    razon_social: razonSocialLimpia,
                                    contacto_encargado: contactoLimpio,
                                    saldo_envases_custodia: 0
                                }
                            }
                        },
                        select: USUARIO_PUBLIC_SELECT
                    });

                    const { rawToken } = await crearSesionTx(tx, {
                        idUsuario: creado.id_usuario,
                        ipOrigen: contexto?.ipOrigen,
                        userAgent: contexto?.userAgent
                    });

                    return { usuario: creado, refreshToken: rawToken };
                });

                usuario = creadoTx.usuario;
                refreshToken = creadoTx.refreshToken;
            } catch (error) {
                throw mapearErrorUnicidadPrisma(error);
            }
        }

        const usuarioFormateado = formatearUsuarioRespuesta(usuario);
        if (picture) {
            usuarioFormateado.picture = picture;
        }

        return {
            token: signAccessToken(usuario),
            refreshToken,
            usuario: usuarioFormateado
        };
    }

    /**
     * Rota de manera atómica un Refresh Token opaco en cookie HttpOnly y detecta reuso de tokens rotados.
     */
    async refreshSession({ rawRefreshToken, ipOrigen, userAgent } = {}) {
        if (!esRefreshTokenEstructuralmenteValido(rawRefreshToken)) {
            throw crearErrorHttp(401, 'Sesión inválida o no encontrada');
        }

        const tokenHash = hashRefreshToken(rawRefreshToken);
        const sesion = await prisma.sesion_usuario.findUnique({
            where: { token_hash: tokenHash },
            include: {
                usuario: {
                    select: USUARIO_PUBLIC_SELECT
                }
            }
        });

        if (!sesion) {
            throw crearErrorHttp(401, 'Sesión inválida o expirada');
        }

        if (sesion.revocada_en !== null) {
            await revocarFamiliaSesiones(prisma, sesion.familia_id, 'reuso_detectado');
            throw crearErrorHttp(401, 'Sesión revocada por detección de reuso. Por seguridad, inicie sesión nuevamente.');
        }

        const ahora = new Date();
        if (sesion.expira_en <= ahora) {
            await revocarSesionPorId(prisma, sesion.id_sesion, 'expirada', ahora);
            throw crearErrorHttp(401, 'Su sesión ha expirado. Por favor, inicie sesión nuevamente.');
        }

        if (!sesion.usuario || !sesion.usuario.estado_activo) {
            await revocarSesionPorId(prisma, sesion.id_sesion, 'usuario_inactivo', ahora);
            throw crearErrorHttp(401, 'Su cuenta se encuentra inactiva o no disponible.');
        }

        const rotacion = await prisma.$transaction(async (tx) => {
            const momento = new Date();
            const updated = await tx.sesion_usuario.updateMany({
                where: {
                    id_sesion: sesion.id_sesion,
                    revocada_en: null
                },
                data: {
                    revocada_en: momento,
                    revocada_motivo: 'rotacion',
                    ultimo_uso_en: momento
                }
            });

            if (updated.count !== 1) {
                return { conflict: true };
            }

            const { rawToken: nuevaRaw } = await crearSesionTx(tx, {
                idUsuario: sesion.usuario.id_usuario,
                familiaId: sesion.familia_id,
                ipOrigen,
                userAgent
            });

            return { conflict: false, nuevaRaw };
        });

        if (rotacion.conflict) {
            await revocarFamiliaSesiones(prisma, sesion.familia_id, 'reuso_detectado');
            throw crearErrorHttp(401, 'Sesión revocada por detección de reuso. Por seguridad, inicie sesión nuevamente.');
        }

        return {
            token: signAccessToken(sesion.usuario),
            refreshToken: rotacion.nuevaRaw,
            usuario: formatearUsuarioRespuesta(sesion.usuario)
        };
    }

    /**
     * Cierra únicamente la sesión asociada al Refresh Token provisto (operación idempotente).
     */
    async logoutSession(rawRefreshToken) {
        if (!esRefreshTokenEstructuralmenteValido(rawRefreshToken)) {
            return { revocadas: 0 };
        }

        const tokenHash = hashRefreshToken(rawRefreshToken);
        const result = await prisma.sesion_usuario.updateMany({
            where: {
                token_hash: tokenHash,
                revocada_en: null
            },
            data: {
                revocada_en: new Date(),
                revocada_motivo: 'logout'
            }
        });

        return { revocadas: result?.count ?? 0 };
    }

    /**
     * Cierra todas las sesiones activas de un usuario autenticado.
     */
    async logoutAllSessions(idUsuario) {
        if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
            throw crearErrorHttp(401, 'No autorizado');
        }

        const result = await prisma.sesion_usuario.updateMany({
            where: {
                id_usuario: idUsuario,
                revocada_en: null
            },
            data: {
                revocada_en: new Date(),
                revocada_motivo: 'logout_global'
            }
        });

        return { revocadas: result?.count ?? 0 };
    }

    /**
     * Actualiza la contraseña del usuario autenticado y revoca todas sus sesiones activas en una transacción.
     */
    async changePassword(idUsuario, rawBody) {
        if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
            throw crearErrorHttp(401, 'No autorizado');
        }

        const { currentPassword, newPassword } = validarConEsquema(changePasswordSchema, rawBody);

        const usuario = await prisma.usuario.findUnique({
            where: { id_usuario: idUsuario },
            select: {
                id_usuario: true,
                password_hash: true,
                estado_activo: true
            }
        });

        if (!usuario) {
            throw crearErrorHttp(404, 'Usuario no encontrado');
        }

        if (!usuario.estado_activo) {
            throw crearErrorHttp(403, 'Cuenta inactiva: Acceso deshabilitado por administración');
        }

        const passwordValida = await bcrypt.compare(
            currentPassword,
            usuario.password_hash || DUMMY_BCRYPT_HASH
        );

        if (!passwordValida) {
            throw crearErrorHttp(401, 'La contraseña actual es incorrecta.');
        }

        const newPasswordHash = await bcrypt.hash(newPassword, 10);
        const ahora = new Date();

        await prisma.$transaction(async (tx) => {
            await tx.usuario.update({
                where: { id_usuario: idUsuario },
                data: {
                    password_hash: newPasswordHash,
                    fecha_actualizacion: ahora
                }
            });

            await tx.sesion_usuario.updateMany({
                where: {
                    id_usuario: idUsuario,
                    revocada_en: null
                },
                data: {
                    revocada_en: ahora,
                    revocada_motivo: 'cambio_password'
                }
            });
        });

        return { updated: true };
    }
}

export const authService = new AuthService();
export default authService;
