import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

// Cargar variables de entorno del archivo .env
dotenv.config();

/**
 * ====================================================================
 * Instancia Singleton de PrismaClient para StarLife S.A.C.
 * ====================================================================
 * 
 * ¿Por qué este patrón?
 * En entorno de desarrollo (con herramientas como nodemon), cada vez que guardas
 * un archivo el servidor se recarga. Si hiciéramos simplemente `new PrismaClient()`,
 * cada recarga abriría un nuevo pool de conexiones a Supabase (PostgreSQL),
 * agotando el límite máximo de conexiones concurrentes en cuestión de minutos.
 * 
 * Al almacenar la instancia en `globalThis`, garantizamos que solo exista
 * UNA única conexión compartida durante todo el ciclo de vida del proceso.
 */

const globalForPrisma = globalThis;

/**
 * Función fábrica para instanciar y configurar el cliente de Prisma.
 * Configura los logs de eventos SQL según el entorno de ejecución.
 */
function createPrismaClient() {
    const isDev = process.env.NODE_ENV === 'development';

    const client = new PrismaClient({
        log: isDev
            ? [
                { emit: 'event', level: 'query' },
                { emit: 'stdout', level: 'error' },
                { emit: 'stdout', level: 'warn' }
            ]
            : ['error']
    });

    // En desarrollo, escuchar cada consulta SQL y mostrarla en consola con su duración en milisegundos
    if (isDev) {
        client.$on('query', (e) => {
            console.log(`\x1b[36m[Prisma Query]\x1b[0m ${e.query} \x1b[33m(${e.duration}ms)\x1b[0m`);
        });
    }

    return client;
}

// Si ya existe una instancia en el entorno global la reutilizamos, sino creamos una nueva
export const prisma = globalForPrisma.prisma ?? createPrismaClient();

// En desarrollo persistimos la instancia en globalThis para sobrevivir a recargas de nodemon
if (process.env.NODE_ENV === 'development') {
    globalForPrisma.prisma = prisma;
}

export default prisma;
