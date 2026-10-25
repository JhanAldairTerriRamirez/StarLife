import { authService } from './auth.service.js';

/**
 * Controlador de Autenticación para StarLife S.A.C.
 */
class AuthController {
    /**
     * Endpoint: POST /api/auth/login
     */
    async login(req, res, next) {
        try {
            const { identificador, password } = req.body;
            const resultado = await authService.login({ identificador, password });

            return res.status(200).json({
                success: true,
                message: 'Inicio de sesión exitoso',
                data: resultado
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * Endpoint: POST /api/auth/register
     */
    async register(req, res, next) {
        try {
            const resultado = await authService.registerB2BClient(req.body);

            return res.status(201).json({
                success: true,
                message: 'Registro comercial exitoso. Bienvenido a StarLife.',
                data: resultado
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * Endpoint: GET /api/auth/me
     */
    async getMe(req, res, next) {
        try {
            // req.user viene inyectado por el middleware de autenticación
            const usuario = await authService.getMe(req.user.id_usuario);

            return res.status(200).json({
                success: true,
                message: 'Perfil de usuario obtenido correctamente',
                data: usuario
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * Endpoint: POST /api/auth/google
     */
    async loginWithGoogle(req, res, next) {
        try {
            const { credential, access_token } = req.body;
            const resultado = await authService.loginWithGoogle({ credential, access_token });

            return res.status(200).json({
                success: true,
                message: 'Autenticación con Google exitosa',
                data: resultado
            });
        } catch (error) {
            next(error);
        }
    }
}

export const authController = new AuthController();
export default authController;
