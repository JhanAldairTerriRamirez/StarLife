import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma.js';

/**
 * Middleware para validar el Token JWT y autenticar las peticiones
 */
export async function authenticate(req, res, next) {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'No autorizado: Se requiere un token de acceso válido (Bearer token)'
            });
        }

        const token = authHeader.split(' ')[1];
        const secret = process.env.JWT_SECRET || 'starlife_super_secret_jwt_key_2026_starlife';

        let decoded;
        try {
            decoded = jwt.verify(token, secret);
        } catch (jwtError) {
            if (jwtError.name === 'TokenExpiredError') {
                return res.status(401).json({
                    success: false,
                    message: 'Su sesión ha expirado. Por favor, vuelva a iniciar sesión.'
                });
            }
            return res.status(401).json({
                success: false,
                message: 'Token de acceso inválido o alterado'
            });
        }

        // Obtener datos frescos del usuario desde la base de datos
        const usuario = await prisma.usuario.findUnique({
            where: { id_usuario: decoded.id_usuario },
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
            return res.status(401).json({
                success: false,
                message: 'El usuario asociado a esta sesión ya no existe en el sistema'
            });
        }

        if (!usuario.estado_activo) {
            return res.status(403).json({
                success: false,
                message: 'Cuenta inactiva: Acceso deshabilitado por administración'
            });
        }

        // Inyectar el usuario autenticado en la petición (sin exponer hash)
        const { password_hash, ...usuarioSeguro } = usuario;
        req.user = usuarioSeguro;

        next();
    } catch (error) {
        next(error);
    }
}

/**
 * Middleware para autorizar por nombres de rol específicos (RBAC)
 * @param  {...string} rolesPermitidos Ej: requireRole('ADMINISTRADOR', 'CAJERO')
 */
export function requireRole(...rolesPermitidos) {
    return (req, res, next) => {
        if (!req.user || !req.user.rol) {
            return res.status(403).json({
                success: false,
                message: 'Acceso denegado: Usuario no autenticado'
            });
        }

        const rolUsuario = req.user.rol.nombre_rol;

        if (!rolesPermitidos.includes(rolUsuario)) {
            return res.status(403).json({
                success: false,
                message: `Acceso restringido: Se requiere uno de los roles [${rolesPermitidos.join(', ')}]. Su rol actual es ${rolUsuario}.`
            });
        }

        next();
    };
}
