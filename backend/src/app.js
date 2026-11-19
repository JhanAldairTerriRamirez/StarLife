import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './modules/auth/auth.routes.js';
import pedidosRoutes from './modules/pedidos/pedidos.routes.js';
import cajaRoutes from './modules/caja/caja.routes.js';
import reportesRoutes from './modules/reportes/reportes.routes.js';
import inventarioRoutes from './modules/inventario/inventario.routes.js';

// Cargar variables de entorno
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

// ==========================================
// MIDDLEWARES GLOBALES
// ==========================================

// Configuración de CORS flexible para permitir Vite en cualquier puerto local (5173, 5174, etc.)
app.use(cors({
    origin: (origin, callback) => {
        // Permitir peticiones sin origen (como mobile apps, curl, etc.) o desde localhost
        if (!origin || /^http:\/\/localhost:\d+$/.test(origin) || /^http:\/\/127\.0\.0\.1:\d+$/.test(origin)) {
            callback(null, true);
        } else {
            callback(new Error('Bloqueado por política CORS de StarLife'));
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-audit-test']
}));

// Nunca almacenar datos autenticados de clientes, pagos o sesiones en caché HTTP.
app.use('/api/auth', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
app.use('/api/pedidos', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
app.use('/api/caja', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
app.use('/api/inventario', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

// Parseo de cuerpo JSON y URL-encoded
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ==========================================
// RUTAS DE LA API
// ==========================================

// Ruta de comprobación de salud del servidor (Healthcheck)
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'API REST de StarLife S.A.C. Operativa',
        version: '1.0.0',
        entorno: process.env.NODE_ENV || 'development',
        timestamp: new Date().toISOString()
    });
});

// Rutas de Autenticación
app.use('/api/auth', authRoutes);

// Rutas de Gestión de Pedidos y Portal B2B
app.use('/api/pedidos', pedidosRoutes);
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
// MANEJADOR CENTRALIZADO DE ERRORES (500)
// ==========================================
app.use((err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    const message = err.message || 'Ocurrió un error inesperado en el servidor';

    // Imprimir el error en consola para diagnóstico durante el desarrollo
    if (process.env.NODE_ENV === 'development') {
        console.error(`\x1b[31m[Error ${statusCode}]\x1b[0m ${message}`);
        if (statusCode === 500 && err.stack) {
            console.error(err.stack);
        }
    }

    res.status(statusCode).json({
        success: false,
        message
    });
});

// ==========================================
// INICIO DEL SERVIDOR
// ==========================================
if (process.env.NODE_ENV !== 'test') {
    app.listen(PORT, () => {
        console.log(`\n==================================================`);
        console.log(`💧 StarLife S.A.C. - Backend API REST Activo`);
        console.log(`🚀 Servidor escuchando en: http://localhost:${PORT}`);
        console.log(`📡 Rutas Auth:           http://localhost:${PORT}/api/auth`);
        console.log(`📦 Rutas Pedidos:        http://localhost:${PORT}/api/pedidos`);
        console.log(`🩺 Healthcheck:          http://localhost:${PORT}/api/health`);
        console.log(`==================================================\n`);
    });
}

export default app;
