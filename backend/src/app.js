import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    validateEnvOnStartup,
    getCorsOrigins,
    getNodeEnv,
    getPort,
    isProduction
} from './config/env.js';
import { apiLimiter } from './middlewares/rateLimiter.js';
import authRoutes from './modules/auth/auth.routes.js';
import pedidosRoutes from './modules/pedidos/pedidos.routes.js';
import logisticaRoutes from './modules/logistica/logistica.routes.js';
import cajaRoutes from './modules/caja/caja.routes.js';
import reportesRoutes from './modules/reportes/reportes.routes.js';
import inventarioRoutes from './modules/inventario/inventario.routes.js';

// Validar variables críticas al arrancar (fail-fast)
validateEnvOnStartup();

const app = express();
const PORT = getPort();
const LOCAL_ORIGIN_REGEX = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/;

/**
 * Verifica si un encabezado Origin está autorizado por la política CORS.
 */
function isAllowedOrigin(origin) {
    const normalizedOrigin = origin.trim().replace(/\/+$/, '');
    const allowedOrigins = getCorsOrigins();

    if (allowedOrigins.includes(normalizedOrigin)) {
        return true;
    }

    if (!isProduction() && LOCAL_ORIGIN_REGEX.test(normalizedOrigin)) {
        return true;
    }

    return false;
}

/**
 * Mapea errores de Express/body-parser, CORS y Prisma a respuestas HTTP seguras.
 */
function resolveHttpError(err) {
    if (err?.type === 'entity.too.large' || err?.status === 413 || err?.statusCode === 413) {
        return {
            statusCode: 413,
            message: 'El cuerpo de la solicitud excede el límite permitido.',
            isServerError: false
        };
    }

    if ((err instanceof SyntaxError && err.status === 400 && 'body' in err) || err?.type === 'entity.parse.failed') {
        return {
            statusCode: 400,
            message: 'El formato JSON del cuerpo de la solicitud es inválido.',
            isServerError: false
        };
    }

    if (err?.name === 'CorsError') {
        return {
            statusCode: 403,
            message: err.message || 'Bloqueado por política CORS de StarLife',
            isServerError: false
        };
    }

    if (err?.code === 'P2002') {
        return {
            statusCode: 409,
            message: 'Ya existe un registro con los datos proporcionados.',
            isServerError: false
        };
    }

    if (err?.code === 'P2003') {
        return {
            statusCode: 400,
            message: 'Referencia inválida: el registro relacionado no existe.',
            isServerError: false
        };
    }

    if (err?.code === 'P2025') {
        return {
            statusCode: 404,
            message: 'El registro solicitado no fue encontrado.',
            isServerError: false
        };
    }

    if (err?.code === 'P2028') {
        return {
            statusCode: 503,
            message: 'La operación tardó demasiado en responder. Por favor intenta nuevamente.',
            isServerError: true
        };
    }

    const esErrorPrismaInterno = Boolean(
        err?.name?.startsWith('PrismaClient') ||
        (typeof err?.code === 'string' && /^P\d{4}$/.test(err.code))
    );
    if (esErrorPrismaInterno) {
        return {
            statusCode: 500,
            message: 'Error interno del servidor',
            isServerError: true
        };
    }

    const rawStatus = err?.statusCode ?? err?.status;
    if (typeof rawStatus === 'number' && rawStatus >= 400 && rawStatus < 500) {
        return {
            statusCode: rawStatus,
            message: err?.message || 'Solicitud inválida.',
            isServerError: false
        };
    }

    const statusCode = typeof rawStatus === 'number' && rawStatus >= 500 && rawStatus < 600
        ? rawStatus
        : 500;

    return {
        statusCode,
        message: 'Error interno del servidor',
        isServerError: true
    };
}

// ==========================================
// MIDDLEWARES GLOBALES DE SEGURIDAD
// ==========================================

app.set('trust proxy', 1);
app.use(helmet());
app.use(cookieParser());

// CORS estricto por lista blanca
app.use(cors({
    origin: (origin, callback) => {
        if (!origin) {
            // En desarrollo/test permite peticiones sin Origin (fetch en tests, Postman).
            // En producción no emite cabeceras CORS ni bloquea healthchecks sin Origin.
            return callback(null, !isProduction());
        }

        if (isAllowedOrigin(origin)) {
            return callback(null, true);
        }

        const corsError = new Error('Bloqueado por política CORS de StarLife');
        corsError.statusCode = 403;
        corsError.name = 'CorsError';
        return callback(corsError);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-codigo-operacion'],
    maxAge: 86400
}));

// Nunca almacenar datos autenticados de clientes, pagos, reportes o sesiones en caché HTTP.
const noStore = (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
};
app.use(['/api/auth', '/api/pedidos', '/api/caja', '/api/reportes', '/api/inventario', '/api/logistica'], noStore);

// Limitador general para las rutas bajo /api
app.use('/api', apiLimiter);

// Parseo de cuerpo JSON y URL-encoded con límite de tamaño
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// ==========================================
// RUTAS DE LA API
// ==========================================

// Ruta de comprobación de salud del servidor (Healthcheck)
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'API REST de StarLife S.A.C. Operativa',
        version: '1.0.0',
        entorno: getNodeEnv(),
        timestamp: new Date().toISOString()
    });
});

// Rutas de Autenticación
app.use('/api/auth', authRoutes);

// Rutas de Gestión de Pedidos y Portal B2B
app.use('/api/pedidos', pedidosRoutes);
app.use('/api/logistica', logisticaRoutes);
app.use('/api/caja', cajaRoutes);
app.use('/api/reportes', reportesRoutes);
app.use('/api/inventario', inventarioRoutes);

// Manejo de rutas inexistentes (404)
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `La ruta solicitada [${req.method} ${req.originalUrl}] no existe en este servidor`
    });
});

// ==========================================
// MANEJADOR CENTRALIZADO DE ERRORES
// ==========================================
app.use((err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    const { statusCode, message, isServerError } = resolveHttpError(err);
    const nodeEnv = getNodeEnv();

    if (nodeEnv === 'development') {
        console.error(`\x1b[31m[Error ${statusCode}]\x1b[0m ${err?.message || message}`);
        if (isServerError && err?.stack) {
            console.error(err.stack);
        }
    } else if (isServerError && nodeEnv !== 'test') {
        console.error(`[Error ${statusCode}] ${err?.message || 'Error interno del servidor'}`);
    }

    return res.status(statusCode).json({
        success: false,
        message
    });
});

// ==========================================
// INICIO DEL SERVIDOR
// ==========================================
const esArchivoPrincipal = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (esArchivoPrincipal && process.env.NODE_ENV !== 'test') {
    app.listen(PORT, () => {
        console.log(`\n==================================================`);
        console.log(`💧 StarLife S.A.C. - Backend API REST Activo`);
        console.log(`🚀 Servidor escuchando en: http://localhost:${PORT}`);
        console.log(`📡 Rutas Auth:           http://localhost:${PORT}/api/auth`);
        console.log(`📦 Rutas Pedidos:        http://localhost:${PORT}/api/pedidos`);
        console.log(`🚚 Rutas Logística:      http://localhost:${PORT}/api/logistica`);
        console.log(`🩺 Healthcheck:          http://localhost:${PORT}/api/health`);
        console.log(`==================================================\n`);
    });
}

export default app;
