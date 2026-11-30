import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma.js';
import { getJwtSecret } from '../config/env.js';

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
        const secret = getJwtSecret();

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

        if (!decoded || !Number.isInteger(decoded.id_usuario) || decoded.id_usuario <= 0) {
            return res.status(401).json({
                success: false,
                message: 'Token de acceso inválido o alterado'
            });
        }

        // Obtener datos frescos del usuario desde la base de datos sin seleccionar password_hash
        const usuario = await prisma.usuario.findUnique({
            where: { id_usuario: decoded.id_usuario },
            select: {
                id_usuario: true,
                id_rol: true,
                email: true,
                telefono: true,
                nombre_completo: true,
                estado_activo: true,
                fecha_registro: true,
                fecha_actualizacion: true,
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

        // Inyectar el usuario autenticado en la petición (password_hash nunca es consultado)
        req.user = usuario;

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
