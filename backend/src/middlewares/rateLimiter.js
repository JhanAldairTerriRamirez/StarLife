import rateLimit from 'express-rate-limit';

/**
 * Limitador de intentos para prevención de ataques de fuerza bruta en Login
 * Máximo 10 intentos por IP cada 15 minutos
 */
export const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'production' ? 10 : 500,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => process.env.NODE_ENV !== 'production' && (req.ip === '127.0.0.1' || req.ip === '::1' || req.ip === '::ffff:127.0.0.1' || req.headers['x-audit-test'] === 'true'),
    message: {
        success: false,
        message: 'Demasiados intentos de acceso fallidos desde esta dirección IP. Por seguridad, intente nuevamente en 15 minutos.'
    }
});

/**
 * Limitador de peticiones para prevención de abuso / spam en Registro
 * Máximo 10 registros por IP cada hora
 */
export const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => process.env.NODE_ENV !== 'production' && req.headers['x-audit-test'] === 'true',
    message: {
        success: false,
        message: 'Ha superado el límite de solicitudes de registro permitidas. Por favor intente más tarde.'
    }
});
