import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import crypto from 'crypto';
import { prisma } from '../../config/prisma.js';
import { validarCorreoReal } from '../../utils/emailValidator.js';

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

/**
 * Sanitiza cadenas de texto eliminando etiquetas HTML y caracteres de inyección de scripts (Stored XSS)
 * @param {string} str Cadena a limpiar
 * @returns {string} Cadena normalizada sin tags
 */
function sanitizeInput(str) {
    if (!str || typeof str !== 'string') return '';
    return str
        .replace(/<[^>]*>?/gm, '')   // Remueve etiquetas HTML completas (<script>, <img>, etc.)
        .replace(/[<>"'`]/g, '')       // Remueve delimitadores que puedan inyectar atributos
        .trim();
}

/**
 * Servicio de Lógica de Negocio y Seguridad de Autenticación para StarLife S.A.C.
 */
class AuthService {
    /**
     * Inicia sesión permitiendo identificador por correo electrónico o celular
     * @param {Object} params
     * @param {string} params.identificador Correo electrónico o número celular
     * @param {string} params.password Contraseña en texto plano
     */
    async login({ identificador, password }) {
        if (!identificador || !password) {
            const error = new Error('Debe proporcionar el identificador (correo o celular) y la contraseña');
            error.statusCode = 400;
            throw error;
        }

        if (typeof identificador !== 'string' || typeof password !== 'string') {
            const error = new Error('Formato de credenciales inválido');
            error.statusCode = 400;
            throw error;
        }

        const limpio = sanitizeInput(identificador);
        if (!limpio || limpio.length > 255) {
            const error = new Error('Identificador inválido o excede el límite permitido');
            error.statusCode = 400;
            throw error;
        }

        // Buscar al usuario por correo o teléfono
        const usuario = await prisma.usuario.findFirst({
            where: {
                OR: [
                    { email: limpio.toLowerCase() },
                    { telefono: limpio }
                ]
            },
            include: {
                rol: true,
                cliente: {
                    include: {
                        direccion_entrega: {
                            where: { es_principal: true }
                        }
                    }
                }
            }
        });

        // Seguridad: Mensaje genérico para no filtrar si el usuario existe o no
        if (!usuario) {
            if (limpio.includes('@')) {
                const checkTypo = await validarCorreoReal(limpio, { checkDns: false });
                if (!checkTypo.isValid && checkTypo.suggestion) {
                    const error = new Error(`Credenciales incorrectas. ${checkTypo.error}`);
                    error.statusCode = 401;
                    throw error;
                }
            }
            const error = new Error('Credenciales incorrectas. Verifique su correo/celular y contraseña.');
            error.statusCode = 401;
            throw error;
        }

        // Verificar si la cuenta está habilitada
        if (!usuario.estado_activo) {
            const error = new Error('Su cuenta se encuentra inactiva. Comuníquese con la administración de StarLife S.A.C.');
            error.statusCode = 403;
            throw error;
        }

        // Comparar contraseña con el hash Bcrypt
        const passwordValida = await bcrypt.compare(password, usuario.password_hash);
        if (!passwordValida) {
            const error = new Error('Credenciales incorrectas. Verifique su correo/celular y contraseña.');
            error.statusCode = 401;
            throw error;
        }

        // Generar token JWT con información del rol y cliente
        const tokenPayload = {
            id_usuario: usuario.id_usuario,
            id_rol: usuario.id_rol,
            nombre_rol: usuario.rol.nombre_rol,
            nivel_acceso: usuario.rol.nivel_acceso,
            id_cliente: usuario.cliente?.id_cliente ?? null
        };

        const secret = process.env.JWT_SECRET || 'starlife_super_secret_jwt_key_2026_starlife';
        const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
        const token = jwt.sign(tokenPayload, secret, { expiresIn });

        // Retornar información segura (sin password_hash)
        const { password_hash, ...usuarioSeguro } = usuario;

        return {
            token,
            usuario: usuarioSeguro
        };
    }

    /**
     * Registra un nuevo Cliente B2B (Bodega, Tienda o Empresa)
     * Utiliza una transacción atómica de Prisma para crear Usuario, Cliente y Dirección principal
     * @param {Object} data Datos comerciales del cliente
     */
    async registerB2BClient(data) {
        const {
            nombre_completo,
            email,
            telefono,
            password,
            tipo_documento = 'RUC',
            numero_documento,
            razon_social,
            contacto_encargado,
            direccion_texto,
            distrito = 'Chimbote',
            referencia = null
        } = data;

        // Validaciones estrictas del lado del servidor
        if (!password || typeof password !== 'string' || password.length < 6) {
            const error = new Error('La contraseña debe tener al menos 6 caracteres');
            error.statusCode = 400;
            throw error;
        }

        if (password.length > 128) {
            const error = new Error('La contraseña no puede exceder los 128 caracteres');
            error.statusCode = 400;
            throw error;
        }

        // Sanitización y validación del nombre de negocio o titular
        const cleanNombre = sanitizeInput(nombre_completo);
        if (!cleanNombre || cleanNombre.length < 2) {
            const error = new Error('El nombre de negocio o titular debe tener al menos 2 caracteres');
            error.statusCode = 400;
            throw error;
        }
        if (cleanNombre.length > 150) {
            const error = new Error('El nombre de negocio o titular no puede exceder los 150 caracteres');
            error.statusCode = 400;
            throw error;
        }

        // Validación y normalización de métodos de contacto (celular o correo)
        let cleanTelefono = telefono && typeof telefono === 'string' ? telefono.replace(/\D/g, '') : null;
        if (cleanTelefono) {
            if (cleanTelefono.length !== 9 || cleanTelefono[0] !== '9') {
                const error = new Error('El número de celular debe ser de 9 dígitos y comenzar con 9');
                error.statusCode = 400;
                throw error;
            }
        }

        let cleanEmail = email && typeof email === 'string' ? email.toLowerCase().trim() : null;
        if (cleanEmail) {
            const validacionEmail = await validarCorreoReal(cleanEmail);
            if (!validacionEmail.isValid) {
                const error = new Error(validacionEmail.error);
                error.statusCode = 400;
                throw error;
            }
            cleanEmail = validacionEmail.cleanEmail;
        }

        if (!cleanTelefono && !cleanEmail) {
            const error = new Error('Debe proporcionar al menos un medio de contacto válido (celular de 9 dígitos o correo)');
            error.statusCode = 400;
            throw error;
        }

        // Sanitización de datos comerciales y fiscales
        const cleanRazonSocial = sanitizeInput(razon_social || cleanNombre);
        if (cleanRazonSocial.length > 150) {
            const error = new Error('La razón social no puede exceder los 150 caracteres');
            error.statusCode = 400;
            throw error;
        }

        const cleanContactoEncargado = sanitizeInput(contacto_encargado || cleanNombre);
        if (cleanContactoEncargado.length > 150) {
            const error = new Error('El nombre del contacto encargado no puede exceder los 150 caracteres');
            error.statusCode = 400;
            throw error;
        }

        const cleanDireccion = (direccion_texto && typeof direccion_texto === 'string' && direccion_texto.trim().length > 0)
            ? sanitizeInput(direccion_texto)
            : null;
        if (cleanDireccion && cleanDireccion.length > 255) {
            const error = new Error('La dirección no puede exceder los 255 caracteres');
            error.statusCode = 400;
            throw error;
        }

        const cleanDistrito = (distrito && typeof distrito === 'string')
            ? sanitizeInput(distrito)
            : 'Chimbote';
        const cleanReferencia = referencia && typeof referencia === 'string'
            ? sanitizeInput(referencia)
            : null;
        if (cleanReferencia && cleanReferencia.length > 255) {
            const error = new Error('La referencia no puede exceder los 255 caracteres');
            error.statusCode = 400;
            throw error;
        }

        // Generar o asignar documento comercial único (RUC/DNI)
        let cleanDocumento = numero_documento && typeof numero_documento === 'string' 
            ? numero_documento.replace(/\D/g, '') 
            : null;

        if (cleanDocumento) {
            if (cleanDocumento.length !== 11 && cleanDocumento.length !== 8) {
                const error = new Error('El documento comercial debe tener 11 dígitos (RUC) u 8 dígitos (DNI)');
                error.statusCode = 400;
                throw error;
            }
        } else {
            if (cleanTelefono) {
                cleanDocumento = cleanTelefono.length === 9 ? `10${cleanTelefono}` : `20${cleanTelefono.padEnd(9, '0')}`;
            } else {
                // Generar identificador de documento comercial aleatorio de 11 dígitos
                const randomPart = Math.floor(100000000 + Math.random() * 900000000).toString();
                cleanDocumento = `10${randomPart.slice(0, 9)}`;
            }
        }
        const tipoDoc = tipo_documento || (cleanDocumento.length === 11 ? 'RUC' : 'DNI');

        // 1. Validar duplicados de correo si fue provisto
        if (cleanEmail) {
            const existeEmail = await prisma.usuario.findUnique({
                where: { email: cleanEmail }
            });
            if (existeEmail) {
                const error = new Error(`El correo ${cleanEmail} ya está registrado`);
                error.statusCode = 409;
                throw error;
            }
        }

        // 2. Validar duplicados de celular si fue provisto
        if (cleanTelefono) {
            const existeTelefono = await prisma.usuario.findUnique({
                where: { telefono: cleanTelefono }
            });
            if (existeTelefono) {
                const error = new Error(`El celular ${cleanTelefono} ya está registrado`);
                error.statusCode = 409;
                throw error;
            }
        }

        // 3. Validar duplicados de documento comercial
        const existeDoc = await prisma.cliente.findUnique({
            where: { numero_documento: cleanDocumento }
        });
        if (existeDoc) {
            if (!numero_documento) {
                // Si fue autogenerado y chocó, regenerar con timestamp
                cleanDocumento = `10${Date.now().toString().slice(-9)}`;
            } else {
                const error = new Error(`El documento comercial ${cleanDocumento} ya está registrado`);
                error.statusCode = 409;
                throw error;
            }
        }

        // 4. Obtener el rol CLIENTE_B2B
        const rolCliente = await prisma.rol.findUnique({
            where: { nombre_rol: 'CLIENTE_B2B' }
        });
        if (!rolCliente) {
            const error = new Error('El rol CLIENTE_B2B no existe en la base de datos');
            error.statusCode = 500;
            throw error;
        }

        // 5. Encriptar contraseña con Bcrypt
        const passwordHash = await bcrypt.hash(password, 10);

        // 6. Transacción Atómica: Crea usuario, cliente y dirección con datos sanitizados
        const resultadoTransaccion = await prisma.$transaction(async (tx) => {
            // Paso A: Crear Usuario
            const nuevoUsuario = await tx.usuario.create({
                data: {
                    id_rol: rolCliente.id_rol,
                    email: cleanEmail,
                    telefono: cleanTelefono,
                    password_hash: passwordHash,
                    nombre_completo: cleanNombre,
                    estado_activo: true
                }
            });

            // Paso B: Crear Cliente Comercial B2B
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

            // Paso C: Crear Dirección Principal de Entrega SOLO SI el cliente la ingresó
            let direcciones = [];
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

            return {
                usuario: nuevoUsuario,
                cliente: {
                    ...nuevoCliente,
                    direccion_entrega: direcciones
                },
                rol: rolCliente
            };
        });

        // 7. Generar Token JWT de sesión inmediata
        const tokenPayload = {
            id_usuario: resultadoTransaccion.usuario.id_usuario,
            id_rol: rolCliente.id_rol,
            nombre_rol: rolCliente.nombre_rol,
            nivel_acceso: rolCliente.nivel_acceso,
            id_cliente: resultadoTransaccion.cliente.id_cliente
        };

        const secret = process.env.JWT_SECRET || 'starlife_super_secret_jwt_key_2026_starlife';
        const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
        const token = jwt.sign(tokenPayload, secret, { expiresIn });

        const { password_hash, ...usuarioSeguro } = resultadoTransaccion.usuario;

        return {
            token,
            usuario: {
                ...usuarioSeguro,
                rol: rolCliente,
                cliente: resultadoTransaccion.cliente
            }
        };
    }

    /**
     * Retorna el perfil y datos del usuario actual
     * @param {number} id_usuario
     */
    async getMe(id_usuario) {
        const usuario = await prisma.usuario.findUnique({
            where: { id_usuario },
            include: {
                rol: true,
                cliente: {
                    include: {
                        direccion_entrega: true
                    }
                }
            }
        });

        if (!usuario) {
            const error = new Error('Usuario no encontrado');
            error.statusCode = 404;
            throw error;
        }

        const { password_hash, ...usuarioSeguro } = usuario;
        return usuarioSeguro;
    }

    /**
     * Autenticación o Auto-registro comercial mediante Google OAuth 2.0
     * @param {Object} params
     * @param {string} [params.credential] Google ID Token (GIS)
     * @param {string} [params.access_token] Google OAuth Access Token
     */
    async loginWithGoogle({ credential, access_token }) {
        if (!credential && !access_token) {
            const error = new Error('No se recibió la credencial de autenticación de Google');
            error.statusCode = 400;
            throw error;
        }

        let email = '';
        let name = '';
        let picture = '';
        let emailVerified = false;

        // 1. Validar si vino un ID Token (JWT oficial de Google Identity)
        if (credential) {
            try {
                const ticket = await googleClient.verifyIdToken({
                    idToken: credential,
                    audience: process.env.GOOGLE_CLIENT_ID
                });
                const payload = ticket.getPayload();
                email = payload.email;
                name = payload.name;
                picture = payload.picture;
                emailVerified = payload.email_verified;
            } catch (err) {
                console.warn('[GoogleAuth] Falló verifyIdToken:', err.message);
                const error = new Error('El token de identidad de Google no es válido o ha expirado');
                error.statusCode = 401;
                throw error;
            }
        } 
        // 2. O validar si vino un Access Token (Google Token Client Popup)
        else if (access_token) {
            try {
                const resGoogle = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                    headers: { Authorization: `Bearer ${access_token}` }
                });
                if (!resGoogle.ok) {
                    const error = new Error('No se pudo validar el token con los servidores de Google');
                    error.statusCode = 401;
                    throw error;
                }
                const payload = await resGoogle.json();
                email = payload.email;
                name = payload.name;
                picture = payload.picture;
                emailVerified = payload.email_verified;
            } catch (err) {
                const error = new Error('Error al conectar con la API de Google');
                error.statusCode = 401;
                throw error;
            }
        }

        if (!email || !emailVerified) {
            const error = new Error('El correo electrónico de Google no está verificado.');
            error.statusCode = 400;
            throw error;
        }

        const emailNormalizado = email.toLowerCase().trim();

        // 3. Buscar si el usuario ya existe en StarLife
        let usuario = await prisma.usuario.findFirst({
            where: { email: emailNormalizado },
            include: {
                rol: true,
                cliente: {
                    include: {
                        direccion_entrega: {
                            where: { es_principal: true }
                        }
                    }
                }
            }
        });

        // 4. Si ya existe, verificar que esté activo
        if (usuario) {
            if (!usuario.estado_activo) {
                const error = new Error('Su cuenta se encuentra inactiva. Comuníquese con StarLife S.A.C.');
                error.statusCode = 403;
                throw error;
            }
        } else {
            // 5. Si no existe, crear la cuenta automáticamente con rol de CLIENTE comercial
            let rolCliente = await prisma.rol.findFirst({
                where: { nombre_rol: 'CLIENTE' }
            });

            if (!rolCliente) {
                rolCliente = await prisma.rol.create({
                    data: {
                        nombre_rol: 'CLIENTE',
                        descripcion: 'Cliente comercial B2B',
                        nivel_acceso: 1
                    }
                });
            }

            // Generar una contraseña aleatoria cifrada para la cuenta
            const randomPassword = crypto.randomUUID();
            const salt = await bcrypt.genSalt(10);
            const passwordHash = await bcrypt.hash(randomPassword, salt);
            const nombreLimpio = sanitizeInput(name) || 'Cliente Google';

            usuario = await prisma.$transaction(async (tx) => {
                const userCreated = await tx.usuario.create({
                    data: {
                        id_rol: rolCliente.id_rol,
                        email: emailNormalizado,
                        telefono: null,
                        password_hash: passwordHash,
                        nombre_completo: nombreLimpio,
                        estado_activo: true
                    }
                });

                // Generar número de documento comercial provisional
                const docProvisional = 'G' + Date.now().toString().slice(-7);

                const clienteCreated = await tx.cliente.create({
                    data: {
                        id_usuario: userCreated.id_usuario,
                        tipo_documento: 'DNI',
                        numero_documento: docProvisional,
                        razon_social: nombreLimpio,
                        contacto_encargado: nombreLimpio,
                        saldo_envases_custodia: 0
                    }
                });


                return await tx.usuario.findUnique({
                    where: { id_usuario: userCreated.id_usuario },
                    include: {
                        rol: true,
                        cliente: {
                            include: {
                                direccion_entrega: {
                                    where: { es_principal: true }
                                }
                            }
                        }
                    }
                });
            });
        }

        // 6. Generar el JWT firmado de StarLife
        const tokenPayload = {
            id_usuario: usuario.id_usuario,
            id_rol: usuario.id_rol,
            nombre_rol: usuario.rol.nombre_rol,
            nivel_acceso: usuario.rol.nivel_acceso,
            id_cliente: usuario.cliente?.id_cliente ?? null
        };

        const secret = process.env.JWT_SECRET || 'starlife_super_secret_jwt_key_2026_starlife';
        const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
        const token = jwt.sign(tokenPayload, secret, { expiresIn });

        const { password_hash, ...usuarioSeguro } = usuario;

        return {
            token,
            usuario: {
                ...usuarioSeguro,
                picture,
                cliente: usuario.cliente ? {
                    id_cliente: usuario.cliente.id_cliente,
                    razon_social: usuario.cliente.razon_social,
                    tipo_documento: usuario.cliente.tipo_documento,
                    numero_documento: usuario.cliente.numero_documento,
                    direccion_principal: usuario.cliente.direccion_entrega?.[0] || null
                } : null
            }
        };
    }
}

export const authService = new AuthService();
export default authService;
