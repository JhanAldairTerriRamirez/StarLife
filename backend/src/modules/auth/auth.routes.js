import { Router } from 'express';
import { authController } from './auth.controller.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { loginLimiter, refreshLimiter, registerLimiter } from '../../middlewares/rateLimiter.js';

const router = Router();

/**
 * Rutas de Autenticación de StarLife S.A.C.
 * Prefijo en el servidor: /api/auth
 */

// Iniciar sesión con correo electrónico o número celular (con protección contra fuerza bruta)
router.post('/login', loginLimiter, authController.login);

// Iniciar sesión o registro rápido con Google OAuth 2.0
router.post('/google', loginLimiter, authController.loginWithGoogle);

// Registro comercial público de nuevos clientes B2B (con protección antispam)
router.post('/register', registerLimiter, authController.register);

// Renovar Access Token usando el Refresh Token en cookie HttpOnly
router.post('/refresh', refreshLimiter, authController.refresh);

// Cerrar la sesión actual revocando el Refresh Token y limpiando la cookie
router.post('/logout', authController.logout);

// Cerrar todas las sesiones activas del usuario autenticado
router.post('/logout-all', authenticate, authController.logoutAll);

// Obtener perfil del usuario autenticado actual (Ruta protegida por JWT)
router.get('/me', authenticate, authController.getMe);

// Cambiar contraseña del usuario autenticado y revocar todas sus sesiones activas
router.patch('/password', authenticate, authController.changePassword);

export default router;
