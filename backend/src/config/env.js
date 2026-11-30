import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ENV_PATH = path.resolve(__dirname, '../../.env');
const MIN_PRODUCTION_JWT_LENGTH = 32;

let envLoaded = false;

/**
 * Carga las variables de entorno desde backend/.env una sola vez por proceso.
 * Respeta cualquier variable de entorno ya establecida explícitamente.
 */
export function loadEnv() {
    if (!envLoaded) {
        dotenv.config({ path: ENV_PATH });
        envLoaded = true;
    }
}

loadEnv();

export function getNodeEnv() {
    const env = typeof process.env.NODE_ENV === 'string' ? process.env.NODE_ENV.trim() : '';
    return env || 'development';
}

export function isProduction() {
    return getNodeEnv() === 'production';
}

export function getPort() {
    const parsed = Number(process.env.PORT);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : 3000;
}

function readRequiredSecret(envKey) {
    const secret = typeof process.env[envKey] === 'string'
        ? process.env[envKey].trim()
        : '';

    if (!secret) {
        throw new Error(
            `Error de configuración: falta definir ${envKey} en las variables de entorno o en backend/.env.`
        );
    }

    if (
        isProduction()
        && (secret.length < MIN_PRODUCTION_JWT_LENGTH || Buffer.byteLength(secret, 'utf8') < MIN_PRODUCTION_JWT_LENGTH)
    ) {
        throw new Error(
            `Error de configuración en producción: ${envKey} debe tener al menos ${MIN_PRODUCTION_JWT_LENGTH} caracteres.`
        );
    }

    return secret;
}

export function getJwtSecret() {
    return readRequiredSecret('JWT_SECRET');
}

export function getJwtRefreshSecret() {
    return readRequiredSecret('JWT_REFRESH_SECRET');
}

export function getJwtExpiresIn() {
    const expiresIn = typeof process.env.JWT_EXPIRES_IN === 'string'
        ? process.env.JWT_EXPIRES_IN.trim()
        : '';
    return expiresIn || '7d';
}

export function getAccessTokenExpiresIn() {
    const expiresIn = typeof process.env.JWT_ACCESS_EXPIRES_IN === 'string'
        ? process.env.JWT_ACCESS_EXPIRES_IN.trim()
        : '';
    return expiresIn || '15m';
}

export function getRefreshTokenDays() {
    const raw = typeof process.env.REFRESH_TOKEN_DAYS === 'string'
        ? process.env.REFRESH_TOKEN_DAYS.trim()
        : '';
    if (!raw) {
        return 7;
    }
    const parsed = Number(raw);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : 7;
}

export function getGoogleClientId() {
    const clientId = typeof process.env.GOOGLE_CLIENT_ID === 'string'
        ? process.env.GOOGLE_CLIENT_ID.trim()
        : '';

    if (isProduction() && !clientId) {
        throw new Error(
            'Error de configuración en producción: falta definir GOOGLE_CLIENT_ID.'
        );
    }

    return clientId;
}

export function getCorsOrigins() {
    const raw = (process.env.CORS_ORIGINS || process.env.CORS_ORIGIN || '').trim();
    if (!raw) {
        if (isProduction()) {
            throw new Error(
                'Error de configuración en producción: falta definir CORS_ORIGINS.'
            );
        }
        return [];
    }

    const origins = raw
        .split(',')
        .map((origin) => origin.trim().replace(/\/+$/, ''))
        .filter(Boolean);

    if (isProduction() && origins.length === 0) {
        throw new Error(
            'Error de configuración en producción: CORS_ORIGINS debe incluir al menos un origen válido.'
        );
    }

    return origins;
}

/**
 * Valida todas las variables críticas al iniciar el servidor (fail-fast).
 */
export function validateEnvOnStartup() {
    loadEnv();

    const jwtSecret = getJwtSecret();
    const jwtRefreshSecret = getJwtRefreshSecret();
    const googleClientId = getGoogleClientId();
    const corsOrigins = getCorsOrigins();

    return {
        nodeEnv: getNodeEnv(),
        port: getPort(),
        jwtSecret,
        jwtRefreshSecret,
        jwtExpiresIn: getJwtExpiresIn(),
        accessTokenExpiresIn: getAccessTokenExpiresIn(),
        refreshTokenDays: getRefreshTokenDays(),
        googleClientId,
        corsOrigins
    };
}
