/**
 * Obtiene y valida la clave secreta JWT desde variables de entorno.
 * Nunca utiliza valores de respaldo escritos en código fuente.
 */
export function getJwtSecret() {
    const secret = typeof process.env.JWT_SECRET === 'string' ? process.env.JWT_SECRET.trim() : '';
    if (!secret) {
        throw new Error(
            'FATAL: Falta la variable de entorno JWT_SECRET. Defínela en backend/.env antes de iniciar el servidor.'
        );
    }
    return secret;
}
