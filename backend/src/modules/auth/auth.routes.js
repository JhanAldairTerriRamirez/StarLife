import { Router } from 'express';
import { authController } from './auth.controller.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { loginLimiter, registerLimiter } from '../../middlewares/rateLimiter.js';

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

// Obtener perfil del usuario autenticado actual (Ruta protegida por JWT)
router.get('/me', authenticate, authController.getMe);

export default router;
