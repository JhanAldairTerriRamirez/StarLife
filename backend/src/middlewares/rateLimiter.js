import rateLimit from 'express-rate-limit';
import { getNodeEnv, isProduction } from '../config/env.js';

const LOOPBACK_IPS = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

/**
 * En producción nunca se omite el rate limit.
 * Solo en entorno test o tráfico loopback de desarrollo se eximen las peticiones
 * para no interferir con pruebas locales.
 */
function shouldSkipInLocal(req) {
    if (isProduction()) {
        return false;
    }

    if (getNodeEnv() === 'test') {
        return true;
    }

    return LOOPBACK_IPS.has(req.ip);
}

function createRateLimiter({ windowMs, prodLimit, devLimit, message }) {
    return rateLimit({
        windowMs,
        limit: () => (isProduction() ? prodLimit : devLimit),
        standardHeaders: true,
        legacyHeaders: false,
        skip: shouldSkipInLocal,
        message: {
            success: false,
            message
        }
    });
}

/**
 * Limitador general para las rutas bajo /api
 * Máximo 150 peticiones por minuto por IP en producción
 */
export const apiLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    prodLimit: 150,
    devLimit: 1000,
    message: 'Demasiadas solicitudes desde esta dirección IP. Por favor, intente nuevamente en un minuto.'
});

/**
 * Limitador de intentos para prevención de ataques de fuerza bruta en Login
 * Máximo 10 intentos por IP cada 15 minutos en producción
 */
export const loginLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    prodLimit: 10,
    devLimit: 500,
    message: 'Demasiados intentos de acceso fallidos desde esta dirección IP. Por seguridad, intente nuevamente en 15 minutos.'
});

/**
 * Limitador de peticiones para prevención de abuso / spam en Registro
 * Máximo 10 registros por IP cada hora en producción
 */
export const registerLimiter = createRateLimiter({
    windowMs: 60 * 60 * 1000,
    prodLimit: 10,
    devLimit: 100,
    message: 'Ha superado el límite de solicitudes de registro permitidas. Por favor intente más tarde.'
});

/**
 * Limitador para renovación de sesión (/api/auth/refresh)
 * Máximo 60 peticiones por IP cada 15 minutos en producción (500 en dev/test)
 */
export const refreshLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    prodLimit: 60,
    devLimit: 500,
    message: 'Demasiadas solicitudes de renovación de sesión desde esta dirección IP. Por favor, intente nuevamente en unos minutos.'
});
