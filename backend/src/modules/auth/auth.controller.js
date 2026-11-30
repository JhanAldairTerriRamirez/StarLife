import { ZodError } from 'zod';
import { getRefreshTokenDays, isProduction } from '../../config/env.js';
import { authService } from './auth.service.js';
import {
    changePasswordSchema,
    googleAuthSchema,
    loginSchema,
    registerSchema
} from './auth.schema.js';

export const REFRESH_COOKIE_NAME = 'starlife_refresh_token';

function getRefreshCookieBaseOptions() {
    return {
        httpOnly: true,
        secure: isProduction(),
        sameSite: 'lax',
        path: '/api/auth'
    };
}

function setRefreshCookie(res, refreshToken) {
    if (!refreshToken || typeof res?.cookie !== 'function') {
        return;
    }
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
        ...getRefreshCookieBaseOptions(),
        maxAge: getRefreshTokenDays() * 86400 * 1000
    });
}

function clearRefreshCookie(res) {
    if (typeof res?.clearCookie !== 'function') {
        return;
    }
    res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieBaseOptions());
}

function extraerContextoSesion(req) {
    const userAgent = typeof req?.get === 'function'
        ? req.get('user-agent')
        : req?.headers?.['user-agent'];

    return {
        ipOrigen: req?.ip || req?.socket?.remoteAddress || null,
        userAgent: userAgent || null
    };
}

function handleAuthError(error, res, next) {
    if (error instanceof ZodError || error?.name === 'ZodError') {
        return res.status(400).json({
            success: false,
            message: error.errors?.[0]?.message || 'Datos de solicitud inválidos'
        });
    }
    return next(error);
}

/* Controlador de Autenticación para StarLife */
class AuthController {
    /* Endpoint: POST /api/auth/login */
    async login(req, res, next) {
        try {
            const datosValidados = loginSchema.parse(req.body ?? {});
            const { token, refreshToken, usuario } = await authService.login(
                datosValidados,
                extraerContextoSesion(req)
            );

            setRefreshCookie(res, refreshToken);

            return res.status(200).json({
                success: true,
                message: 'Inicio de sesión exitoso',
                data: { token, usuario }
            });
        } catch (error) {
            return handleAuthError(error, res, next);
        }
    }

    /* Endpoint: POST /api/auth/register */
    async register(req, res, next) {
        try {
            const datosValidados = registerSchema.parse(req.body ?? {});
            const { token, refreshToken, usuario } = await authService.registerB2BClient(
                datosValidados,
                extraerContextoSesion(req)
            );

            setRefreshCookie(res, refreshToken);

            return res.status(201).json({
                success: true,
                message: 'Registro comercial exitoso. Bienvenido a StarLife.',
                data: { token, usuario }
            });
        } catch (error) {
            return handleAuthError(error, res, next);
        }
    }

    /**
     * Endpoint: GET /api/auth/me
     */
    async getMe(req, res, next) {
        try {
            if (!req.user) {
                return res.status(401).json({
                    success: false,
                    message: 'No autorizado'
                });
            }

            // req.user ya fue consultado y saneado (sin password_hash) por authenticate
            return res.status(200).json({
                success: true,
                message: 'Perfil de usuario obtenido correctamente',
                data: req.user
            });
        } catch (error) {
            return next(error);
        }
    }

    /**
     * Endpoint: POST /api/auth/google
     */
    async loginWithGoogle(req, res, next) {
        try {
            const datosValidados = googleAuthSchema.parse(req.body ?? {});
            const { token, refreshToken, usuario } = await authService.loginWithGoogle(
                datosValidados,
                extraerContextoSesion(req)
            );

            setRefreshCookie(res, refreshToken);

            return res.status(200).json({
                success: true,
                message: 'Autenticación con Google exitosa',
                data: { token, usuario }
            });
        } catch (error) {
            return handleAuthError(error, res, next);
        }
    }

    /**
     * Endpoint: POST /api/auth/refresh
     */
    async refresh(req, res, next) {
        try {
            const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
            const { token, refreshToken, usuario } = await authService.refreshSession({
                rawRefreshToken,
                ...extraerContextoSesion(req)
            });

            setRefreshCookie(res, refreshToken);

            return res.status(200).json({
                success: true,
                message: 'Sesión renovada correctamente',
                data: { token, usuario }
            });
        } catch (error) {
            if (error?.statusCode === 401) {
                clearRefreshCookie(res);
            }
            return handleAuthError(error, res, next);
        }
    }

    /**
     * Endpoint: POST /api/auth/logout
     */
    async logout(req, res, next) {
        try {
            const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
            await authService.logoutSession(rawRefreshToken);
            clearRefreshCookie(res);

            return res.status(200).json({
                success: true,
                message: 'Sesión cerrada correctamente'
            });
        } catch (error) {
            return next(error);
        }
    }

    /**
     * Endpoint: POST /api/auth/logout-all
     */
    async logoutAll(req, res, next) {
        try {
            if (!req.user?.id_usuario) {
                return res.status(401).json({
                    success: false,
                    message: 'No autorizado'
                });
            }

            const resultado = await authService.logoutAllSessions(req.user.id_usuario);
            clearRefreshCookie(res);

            return res.status(200).json({
                success: true,
                message: 'Todas las sesiones activas han sido cerradas',
                data: resultado
            });
        } catch (error) {
            return next(error);
        }
    }

    /**
     * Endpoint: PATCH /api/auth/password
     */
    async changePassword(req, res, next) {
        try {
            if (!req.user?.id_usuario) {
                return res.status(401).json({
                    success: false,
                    message: 'No autorizado'
                });
            }

            const datosValidados = changePasswordSchema.parse(req.body ?? {});
            await authService.changePassword(req.user.id_usuario, datosValidados);
            clearRefreshCookie(res);

            return res.status(200).json({
                success: true,
                message: 'Contraseña actualizada correctamente'
            });
        } catch (error) {
            return handleAuthError(error, res, next);
        }
    }
}

export const authController = new AuthController();
export default authController;
