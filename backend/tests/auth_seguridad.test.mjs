import { describe, it, before, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { spawnSync, spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import prisma from '../src/config/prisma.js';
import { getGoogleClientId, getJwtSecret } from '../src/config/env.js';
import { hashRefreshToken } from '../src/modules/auth/auth.service.js';
import { REFRESH_COOKIE_NAME } from '../src/modules/auth/auth.controller.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ENV_MODULE_URL = pathToFileURL(path.resolve(__dirname, '../src/config/env.js')).href;
const APP_MODULE_URL = pathToFileURL(path.resolve(__dirname, '../src/app.js')).href;
const AUTH_SERVICE_MODULE_URL = pathToFileURL(path.resolve(__dirname, '../src/modules/auth/auth.service.js')).href;

const PROD_BASE_ENV = {
    ...process.env,
    NODE_ENV: 'production',
    PORT: '0',
    JWT_SECRET: 'prod_test_jwt_secret_key_32_characters_minimum_01',
    JWT_REFRESH_SECRET: 'prod_test_refresh_secret_key_32_chars_minimum_02',
    CORS_ORIGINS: 'https://app.starlife.pe',
    CORS_ORIGIN: '',
    GOOGLE_CLIENT_ID: 'prod-test-client-id.apps.googleusercontent.com'
};

function runEnvValidationSubprocess(envOverrides = {}) {
    return spawnSync(
        process.execPath,
        [
            '--input-type=module',
            '-e',
            `import { validateEnvOnStartup } from ${JSON.stringify(ENV_MODULE_URL)}; validateEnvOnStartup();`
        ],
        {
            env: {
                ...PROD_BASE_ENV,
                ...envOverrides
            },
            encoding: 'utf8',
            timeout: 15000
        }
    );
}

async function startProductionHttpServer() {
    const childScript = `
        import app from ${JSON.stringify(APP_MODULE_URL)};
        import { authService } from ${JSON.stringify(AUTH_SERVICE_MODULE_URL)};

        const originalLogoutSession = authService.logoutSession.bind(authService);
        authService.logoutSession = async (rawRefreshToken) => {
            if (rawRefreshToken === '__trigger_500_mask_test__') {
                throw new Error('INTERNAL_STACK_SECRET_DB_URI=postgres://admin:supersecret@db.internal:5432/prod');
            }
            return originalLogoutSession(rawRefreshToken);
        };

        const server = app.listen(0, '127.0.0.1', () => {
            const addr = server.address();
            process.stdout.write(JSON.stringify({ port: addr.port }) + '\\n');
        });
    `;

    const child = spawn(
        process.execPath,
        ['--input-type=module', '-e', childScript],
        {
            env: PROD_BASE_ENV,
            stdio: ['ignore', 'pipe', 'pipe']
        }
    );

    let stderrBuffer = '';
    child.stderr.on('data', (chunk) => {
        stderrBuffer += chunk.toString();
    });

    const port = await new Promise((resolve, reject) => {
        let stdoutBuffer = '';
        const timer = setTimeout(() => {
            reject(new Error(`Timeout iniciando servidor HTTP en producción. stderr: ${stderrBuffer}`));
        }, 15000);

        child.stdout.on('data', (chunk) => {
            stdoutBuffer += chunk.toString();
            const lines = stdoutBuffer.split(/\r?\n/);
            for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed.startsWith('{')) continue;
                try {
                    const parsed = JSON.parse(trimmed);
                    if (typeof parsed.port === 'number') {
                        clearTimeout(timer);
                        resolve(parsed.port);
                        return;
                    }
                } catch {
                    // Continuar esperando línea JSON completa
                }
            }
        });

        child.once('exit', (code) => {
            clearTimeout(timer);
            reject(new Error(`Subproceso HTTP producción terminó prematuramente (code=${code}). stderr: ${stderrBuffer}`));
        });
    });

    return {
        baseUrl: `http://127.0.0.1:${port}`,
        stop: async () => {
            if (child.exitCode === null && !child.killed) {
                child.kill();
                await new Promise((resolve) => {
                    const timer = setTimeout(resolve, 3000);
                    child.once('exit', () => {
                        clearTimeout(timer);
                        resolve();
                    });
                });
            }
        }
    };
}

function extractRefreshCookie(res) {
    const cookies = res.headers.getSetCookie();
    const target = cookies.find((c) => c.startsWith(`${REFRESH_COOKIE_NAME}=`));
    assert.ok(target, `Debe incluir Set-Cookie para ${REFRESH_COOKIE_NAME}`);
    const [pair, ...attrs] = target.split(';').map((s) => s.trim());
    const value = pair.slice(`${REFRESH_COOKIE_NAME}=`.length);
    return { rawHeader: target, cookiePair: pair, value, attrs };
}

function assertRefreshCookieCleared(res) {
    const { rawHeader, value } = extractRefreshCookie(res);
    assert.equal(value, '', 'La cookie de refresh debe quedar vacía al limpiarse');
    assert.match(rawHeader, /Path=\/api\/auth/i);
    assert.match(rawHeader, /(Expires=Thu, 01 Jan 1970|Max-Age=0)/i);
}

describe('Fase 5 Seguridad Auth - Configuración fail-fast y HTTP en producción', () => {
    let prodServer;

    before(async () => {
        prodServer = await startProductionHttpServer();
    });

    after(async () => {
        if (prodServer) {
            await prodServer.stop();
        }
    });

    it('arranca correctamente en NODE_ENV=production cuando todas las variables críticas son válidas', () => {
        const res = runEnvValidationSubprocess();
        assert.equal(res.status, 0, `Debe validar sin errores en producción: ${res.stderr}`);
    });

    it('fail-fast en producción ante JWT_SECRET faltante o menor a 32 caracteres', () => {
        const sinSecret = runEnvValidationSubprocess({ JWT_SECRET: '' });
        assert.notEqual(sinSecret.status, 0);
        assert.match(sinSecret.stderr, /JWT_SECRET/);

        const secretCorto = runEnvValidationSubprocess({ JWT_SECRET: 'secreto_corto_menor_a_32' });
        assert.notEqual(secretCorto.status, 0);
        assert.match(secretCorto.stderr, /32/);
    });

    it('fail-fast en producción ante JWT_REFRESH_SECRET faltante o menor a 32 caracteres', () => {
        const sinRefresh = runEnvValidationSubprocess({ JWT_REFRESH_SECRET: '' });
        assert.notEqual(sinRefresh.status, 0);
        assert.match(sinRefresh.stderr, /JWT_REFRESH_SECRET/);

        const refreshCorto = runEnvValidationSubprocess({ JWT_REFRESH_SECRET: 'refresh_corto_123' });
        assert.notEqual(refreshCorto.status, 0);
        assert.match(refreshCorto.stderr, /32/);
    });

    it('fail-fast en producción ante GOOGLE_CLIENT_ID faltante', () => {
        const sinGoogle = runEnvValidationSubprocess({ GOOGLE_CLIENT_ID: '' });
        assert.notEqual(sinGoogle.status, 0);
        assert.match(sinGoogle.stderr, /GOOGLE_CLIENT_ID/);
    });

    it('fail-fast en producción ante CORS_ORIGINS faltante', () => {
        const sinCors = runEnvValidationSubprocess({ CORS_ORIGINS: '', CORS_ORIGIN: '' });
        assert.notEqual(
            sinCors.status,
            0,
            'validateEnvOnStartup() debe fallar en NODE_ENV=production cuando falta CORS_ORIGINS'
        );
    });

    it('aplica cabeceras Helmet, Secure en cookies y Cache-Control: no-store en /api/auth', async () => {
        const resAuthMe = await fetch(`${prodServer.baseUrl}/api/auth/me`);
        assert.equal(resAuthMe.status, 401);
        assert.equal(resAuthMe.headers.get('x-powered-by'), null);
        assert.equal(resAuthMe.headers.get('x-content-type-options'), 'nosniff');
        assert.ok(resAuthMe.headers.get('x-frame-options'), 'Debe incluir cabecera X-Frame-Options');
        assert.equal(resAuthMe.headers.get('cache-control'), 'no-store');

        const resLogout = await fetch(`${prodServer.baseUrl}/api/auth/logout`, {
            method: 'POST'
        });
        assert.equal(resLogout.status, 200);
        assert.equal(resLogout.headers.get('cache-control'), 'no-store');
        const { rawHeader } = extractRefreshCookie(resLogout);
        assert.match(rawHeader, /HttpOnly/i);
        assert.match(rawHeader, /Secure/i);
        assert.match(rawHeader, /SameSite=Lax/i);
        assert.match(rawHeader, /Path=\/api\/auth/i);
    });

    it('aplica política CORS whitelist en producción y bloquea orígenes no permitidos con 403', async () => {
        const resPermitido = await fetch(`${prodServer.baseUrl}/api/health`, {
            headers: { Origin: 'https://app.starlife.pe' }
        });
        assert.equal(resPermitido.status, 200);
        assert.equal(resPermitido.headers.get('access-control-allow-origin'), 'https://app.starlife.pe');
        assert.equal(resPermitido.headers.get('access-control-allow-credentials'), 'true');

        const resMalicioso = await fetch(`${prodServer.baseUrl}/api/health`, {
            headers: { Origin: 'https://evil.example.com' }
        });
        assert.equal(resMalicioso.status, 403);
        assert.equal(resMalicioso.headers.get('access-control-allow-origin'), null);
        const bodyMalicioso = await resMalicioso.json();
        assert.equal(bodyMalicioso.success, false);
        assert.match(bodyMalicioso.message, /CORS/i);

        const resPreflightMalicioso = await fetch(`${prodServer.baseUrl}/api/auth/login`, {
            method: 'OPTIONS',
            headers: {
                Origin: 'https://evil.example.com',
                'Access-Control-Request-Method': 'POST'
            }
        });
        assert.equal(resPreflightMalicioso.status, 403);
        assert.equal(resPreflightMalicioso.headers.get('access-control-allow-origin'), null);
    });

    it('protege todos los endpoints sensibles en producción contra accesos sin token o con JWT alterado', async () => {
        const endpointsProtegidos = [
            '/api/auth/me',
            '/api/pedidos/activo',
            '/api/caja/turno-activo',
            '/api/reportes/resumen',
            '/api/inventario/estado',
            '/api/logistica/mi-ruta',
            '/api/logistica/despacho/contexto'
        ];

        for (const ruta of endpointsProtegidos) {
            const resSinToken = await fetch(`${prodServer.baseUrl}${ruta}`);
            assert.equal(resSinToken.status, 401, `${ruta} debe exigir autenticación (401)`);
            assert.equal(resSinToken.headers.get('cache-control'), 'no-store');
        }

        const tokenForjado = jwt.sign({ id_usuario: 1 }, 'clave_incorrecta_no_valida_para_firma', { expiresIn: '5m' });
        const resTokenInvalido = await fetch(`${prodServer.baseUrl}/api/caja/turno-activo`, {
            headers: { Authorization: `Bearer ${tokenForjado}` }
        });
        assert.equal(resTokenInvalido.status, 401);
    });

    it('enmascara errores internos 500 en producción sin exponer stack ni detalles internos', async () => {
        const res = await fetch(`${prodServer.baseUrl}/api/auth/logout`, {
            method: 'POST',
            headers: {
                Cookie: `${REFRESH_COOKIE_NAME}=__trigger_500_mask_test__`
            }
        });
        assert.equal(res.status, 500);
        const body = await res.json();
        assert.equal(body.success, false);
        assert.equal(body.message, 'Error interno del servidor');
        assert.equal('stack' in body, false);
        const serialized = JSON.stringify(body);
        assert.equal(serialized.includes('INTERNAL_STACK_SECRET'), false);
        assert.equal(serialized.includes('postgres://'), false);
    });

    it('rechaza payloads JSON mayores a 100kb en POST /api/auth/login con HTTP 413', async () => {
        const payloadGrande = JSON.stringify({
            identificador: 'a'.repeat(115 * 1024),
            password: 'Password1'
        });

        const res = await fetch(`${prodServer.baseUrl}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: payloadGrande
        });
        assert.equal(res.status, 413);
        const body = await res.json();
        assert.equal(body.success, false);
    });

    it('aplica rate limit 429 en POST /api/auth/login tras 10 intentos incluso enviando x-audit-test', async () => {
        for (let intento = 1; intento <= 10; intento += 1) {
            const res = await fetch(`${prodServer.baseUrl}/api/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-audit-test': '1'
                },
                body: JSON.stringify({ identificador: 'x', password: '' })
            });
            assert.equal(res.status, 400, `Intento ${intento} debe llegar a Zod (400) sin saltarse el limiter`);
            assert.equal(res.headers.get('ratelimit-limit'), '10');
        }

        const resBloqueado = await fetch(`${prodServer.baseUrl}/api/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-audit-test': '1'
            },
            body: JSON.stringify({ identificador: 'x', password: '' })
        });
        assert.equal(resBloqueado.status, 429);
        const bodyBloqueado = await resBloqueado.json();
        assert.equal(bodyBloqueado.success, false);
        assert.match(bodyBloqueado.message, /Demasiados intentos/i);
    });

    it('permite preflight CORS OPTIONS con cabecera x-codigo-operacion en subida de comprobantes', async () => {
        const res = await fetch(`${prodServer.baseUrl}/api/pedidos/1/comprobante/archivo`, {
            method: 'OPTIONS',
            headers: {
                Origin: 'https://app.starlife.pe',
                'Access-Control-Request-Method': 'POST',
                'Access-Control-Request-Headers': 'authorization,content-type,x-codigo-operacion'
            }
        });
        assert.equal(res.status, 204);
        const allowed = (res.headers.get('access-control-allow-headers') || '').toLowerCase();
        assert.ok(allowed.includes('x-codigo-operacion'), `Header x-codigo-operacion faltante en CORS: ${allowed}`);
    });
});

describe('Fase 5 Seguridad Auth - Validaciones Zod, Anti-enumeración, Google OAuth y Sesiones Reales', () => {
    let server;
    let baseUrl;

    const createdUserIds = new Set();
    const createdEmails = new Set();

    function uniqueEmail(tag) {
        const suffix = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
        const email = `sec-test-${tag}-${suffix}@starlife.pe`;
        createdEmails.add(email);
        return email;
    }

    async function uniquePhone() {
        for (let i = 0; i < 15; i += 1) {
            const phone = `9${crypto.randomInt(10000000, 99999999)}`;
            const existing = await prisma.usuario.findUnique({
                where: { telefono: phone },
                select: { id_usuario: true }
            });
            if (!existing) {
                return phone;
            }
        }
        throw new Error('No se pudo generar un celular único para pruebas');
    }

    async function cleanupTestRecords() {
        const emailList = [...createdEmails];
        const residualUsers = await prisma.usuario.findMany({
            where: {
                OR: [
                    ...(createdUserIds.size > 0 ? [{ id_usuario: { in: [...createdUserIds] } }] : []),
                    ...(emailList.length > 0 ? [{ email: { in: emailList } }] : []),
                    { email: { startsWith: 'sec-test-' } },
                    { nombre_completo: { startsWith: 'sec-test-' } }
                ]
            },
            select: { id_usuario: true }
        });

        const ids = [...new Set([...createdUserIds, ...residualUsers.map((u) => u.id_usuario)])];
        if (ids.length === 0) {
            return;
        }

        // Limpieza obligatoria en orden inverso de FK:
        // sesion_usuario -> direccion_entrega -> cliente -> usuario
        await prisma.sesion_usuario.deleteMany({ where: { id_usuario: { in: ids } } });
        await prisma.direccion_entrega.deleteMany({ where: { cliente: { id_usuario: { in: ids } } } });
        await prisma.cliente.deleteMany({ where: { id_usuario: { in: ids } } });
        await prisma.usuario.deleteMany({ where: { id_usuario: { in: ids } } });

        createdUserIds.clear();
        createdEmails.clear();
    }

    before(async () => {
        await cleanupTestRecords();

        await new Promise((resolve) => {
            server = app.listen(0, '127.0.0.1', () => {
                const { port } = server.address();
                baseUrl = `http://127.0.0.1:${port}/api`;
                resolve();
            });
        });
    });

    after(async () => {
        try {
            await cleanupTestRecords();
            const residualCount = await prisma.usuario.count({
                where: {
                    OR: [
                        { email: { startsWith: 'sec-test-' } },
                        { nombre_completo: { startsWith: 'sec-test-' } }
                    ]
                }
            });
            assert.equal(residualCount, 0, 'No deben quedar usuarios sec-test- residuales en PostgreSQL');
        } finally {
            mock.restoreAll();
            if (server) {
                await new Promise((resolve) => server.close(resolve));
            }
            await prisma.$disconnect();
        }
    });

    it('POST /api/auth/register rechaza con 400 todas las entradas inválidas de Zod', async () => {
        const casosInvalidos = [
            { nombre_completo: 'sec-test-Corta', email: 'sec-test-z1@starlife.pe', password: 'Pass1' },
            { nombre_completo: 'sec-test-SinLetra', email: 'sec-test-z2@starlife.pe', password: '12345678' },
            { nombre_completo: 'sec-test-SinNumero', email: 'sec-test-z3@starlife.pe', password: 'PasswordSinNumero' },
            { nombre_completo: 'sec-test-Utf8', email: 'sec-test-z4@starlife.pe', password: 'Aa1' + 'ñ'.repeat(35) },
            { nombre_completo: 'sec-test-SinContacto', password: 'Password1' },
            { nombre_completo: 'sec-test-TelInvalido', telefono: '812345678', password: 'Password1' },
            { nombre_completo: 'sec-test-EmailInvalido', email: 'correo-sin-arroba', password: 'Password1' }
        ];

        for (const payload of casosInvalidos) {
            const res = await fetch(`${baseUrl}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            assert.equal(res.status, 400, `Debe rechazar con 400 payload: ${JSON.stringify(payload)}`);
            const body = await res.json();
            assert.equal(body.success, false);
            assert.ok(typeof body.message === 'string' && body.message.length > 0);
        }
    });

    it('POST /api/auth/login aplica anti-enumeración exacta (401 + mismo mensaje) para inexistente, clave mala e inactivo', async () => {
        const testEmail = uniqueEmail('enum');
        const testPhone = await uniquePhone();
        let userId = null;

        try {
            // 1. Usuario inexistente
            const resInexistente = await fetch(`${baseUrl}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    identificador: `no-existe-${Date.now()}@starlife.pe`,
                    password: 'Password1'
                })
            });
            assert.equal(resInexistente.status, 401);
            const bodyInexistente = await resInexistente.json();

            // Registrar usuario real de prueba
            const resReg = await fetch(`${baseUrl}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    nombre_completo: 'sec-test-Anti Enumeracion',
                    email: testEmail,
                    telefono: testPhone,
                    password: 'Password1'
                })
            });
            assert.equal(resReg.status, 201);
            const bodyReg = await resReg.json();
            userId = bodyReg.data.usuario.id_usuario;
            createdUserIds.add(userId);
            const tokenAntesInactivar = bodyReg.data.token;
            const { cookiePair: cookieAntesInactivar } = extractRefreshCookie(resReg);

            // 2. Contraseña incorrecta
            const resClaveMala = await fetch(`${baseUrl}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    identificador: testEmail,
                    password: 'ClaveIncorrecta99'
                })
            });
            assert.equal(resClaveMala.status, 401);
            const bodyClaveMala = await resClaveMala.json();
            assert.deepEqual(bodyClaveMala, bodyInexistente);

            // 3. Usuario inactivo (estado_activo: false en BD) con contraseña correcta
            await prisma.usuario.update({
                where: { id_usuario: userId },
                data: { estado_activo: false }
            });

            const resInactivo = await fetch(`${baseUrl}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    identificador: testEmail,
                    password: 'Password1'
                })
            });
            assert.equal(resInactivo.status, 401);
            const bodyInactivo = await resInactivo.json();
            assert.deepEqual(bodyInactivo, bodyInexistente);

            // Además: authenticate rechaza con 403 al usuario inactivo y refresh revoca sesión por usuario_inactivo
            const resMeInactivo = await fetch(`${baseUrl}/auth/me`, {
                headers: { Authorization: `Bearer ${tokenAntesInactivar}` }
            });
            assert.equal(resMeInactivo.status, 403);

            const resRefreshInactivo = await fetch(`${baseUrl}/auth/refresh`, {
                method: 'POST',
                headers: { Cookie: cookieAntesInactivar }
            });
            assert.equal(resRefreshInactivo.status, 401);
            assertRefreshCookieCleared(resRefreshInactivo);
        } finally {
            await cleanupTestRecords();
        }
    });

    it('POST /api/auth/google rechaza credential inválida, rechaza access_token de otro aud y crea CLIENTE_B2B válido', async (t) => {
        const prevClientId = process.env.GOOGLE_CLIENT_ID;
        const activeClientId = getGoogleClientId() || 'sec-test-google-client.apps.googleusercontent.com';
        if (!process.env.GOOGLE_CLIENT_ID) {
            process.env.GOOGLE_CLIENT_ID = activeClientId;
            t.after(() => {
                if (prevClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
                else process.env.GOOGLE_CLIENT_ID = prevClientId;
            });
        }

        const googleEmail = `sec-test-google-${Date.now()}-${crypto.randomBytes(3).toString('hex')}@gmail.com`;
        const foreignEmail = `sec-test-foreign-${Date.now()}@gmail.com`;
        createdEmails.add(googleEmail);
        createdEmails.add(foreignEmail);

        const originalFetch = globalThis.fetch;
        let mockAudience = 'otra-app-ajena.apps.googleusercontent.com';
        let mockEmail = foreignEmail;

        globalThis.fetch = async (url, init) => {
            const urlStr = String(url);
            if (urlStr.startsWith('https://www.googleapis.com/oauth2/v3/tokeninfo')) {
                return {
                    ok: true,
                    json: async () => ({
                        aud: mockAudience,
                        azp: mockAudience,
                        email: mockEmail,
                        email_verified: 'true',
                        expires_in: '3600'
                    })
                };
            }
            if (urlStr.startsWith('https://www.googleapis.com/oauth2/v3/userinfo')) {
                return {
                    ok: true,
                    json: async () => ({
                        email: mockEmail,
                        email_verified: true,
                        name: 'sec-test-Cliente Google B2B',
                        picture: 'https://lh3.googleusercontent.com/sec-test.png'
                    })
                };
            }
            return originalFetch(url, init);
        };

        try {
            // 1. Credential inválida -> 401
            const resCredInvalida = await originalFetch(`${baseUrl}/auth/google`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ credential: 'token-google-invalido' })
            });
            assert.equal(resCredInvalida.status, 401);

            // 2. access_token con aud/azp ajeno -> 401 sin crear usuario en BD
            const resAudAjeno = await originalFetch(`${baseUrl}/auth/google`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ access_token: 'ya29.foreign-app-token' })
            });
            assert.equal(resAudAjeno.status, 401);
            const bodyAudAjeno = await resAudAjeno.json();
            assert.equal(bodyAudAjeno.success, false);
            assert.equal(await prisma.usuario.findUnique({ where: { email: foreignEmail } }), null);

            // 3. access_token válido -> 200, crea CLIENTE_B2B con TMP-* y cookie HttpOnly
            mockAudience = activeClientId;
            mockEmail = googleEmail;

            const resGoogleOk = await originalFetch(`${baseUrl}/auth/google`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ access_token: 'ya29.valid-starlife-token' })
            });
            assert.equal(resGoogleOk.status, 200);
            const bodyGoogleOk = await resGoogleOk.json();
            assert.equal(bodyGoogleOk.success, true);
            assert.equal('refreshToken' in bodyGoogleOk.data, false);
            assert.equal('password_hash' in bodyGoogleOk.data.usuario, false);
            assert.equal(bodyGoogleOk.data.usuario.rol.nombre_rol, 'CLIENTE_B2B');
            assert.equal(bodyGoogleOk.data.usuario.cliente.tipo_documento, 'DNI');
            assert.match(bodyGoogleOk.data.usuario.cliente.numero_documento, /^TMP-[0-9A-F]{10}$/);
            createdUserIds.add(bodyGoogleOk.data.usuario.id_usuario);

            const { rawHeader } = extractRefreshCookie(resGoogleOk);
            assert.match(rawHeader, /HttpOnly/i);
            assert.match(rawHeader, /Path=\/api\/auth/i);
        } finally {
            globalThis.fetch = originalFetch;
            await cleanupTestRecords();
        }
    });

    it('ciclo E2E completo contra PostgreSQL: registro, JWT 15m, rotación, detección de reuso, login, cambio de clave, logout-all y logout', async () => {
        const testEmail = uniqueEmail('e2e');
        const testPhone = await uniquePhone();
        const secondPhone = await uniquePhone();
        const passwordInicial = 'Password1';
        const passwordNueva = 'Password2New';

        try {
            // 1. POST /api/auth/register -> 201, JWT 15m, sin password_hash, TMP-*, cookie HttpOnly
            const resReg = await fetch(`${baseUrl}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': 'StarLife-SecTest-E2E/1.0'
                },
                body: JSON.stringify({
                    nombre_completo: 'sec-test-Bodega E2E',
                    email: testEmail,
                    telefono: testPhone,
                    password: passwordInicial,
                    direccion_texto: 'Av. Pardo 1234 SecTest',
                    distrito: 'Chimbote'
                })
            });
            assert.equal(resReg.status, 201);
            const bodyReg = await resReg.json();
            assert.equal(bodyReg.success, true);
            assert.equal('refreshToken' in bodyReg.data, false);
            assert.equal('password_hash' in bodyReg.data.usuario, false);
            assert.equal(bodyReg.data.usuario.rol.nombre_rol, 'CLIENTE_B2B');
            assert.equal(bodyReg.data.usuario.cliente.tipo_documento, 'DNI');
            assert.match(bodyReg.data.usuario.cliente.numero_documento, /^TMP-[0-9A-F]{10}$/);

            const userId = bodyReg.data.usuario.id_usuario;
            createdUserIds.add(userId);

            const decodedAccess1 = jwt.verify(bodyReg.data.token, getJwtSecret());
            assert.equal(decodedAccess1.exp - decodedAccess1.iat, 900);
            assert.equal(decodedAccess1.nombre_rol, 'CLIENTE_B2B');

            const cookie1 = extractRefreshCookie(resReg);
            assert.match(cookie1.rawHeader, /HttpOnly/i);
            assert.match(cookie1.rawHeader, /SameSite=Lax/i);
            assert.match(cookie1.rawHeader, /Path=\/api\/auth/i);

            const sesion1Inicial = await prisma.sesion_usuario.findUnique({
                where: { token_hash: hashRefreshToken(cookie1.value) }
            });
            assert.ok(sesion1Inicial);
            assert.equal(sesion1Inicial.revocada_en, null);

            // 2. Registro duplicado con el mismo correo -> 409
            const resDup = await fetch(`${baseUrl}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    nombre_completo: 'sec-test-Duplicado',
                    email: testEmail,
                    telefono: secondPhone,
                    password: passwordInicial
                })
            });
            assert.equal(resDup.status, 409);

            // 3. GET /api/auth/me con Access Token -> 200 sin password_hash (+ RBAC 403 en ruta de planta)
            const resMe = await fetch(`${baseUrl}/auth/me`, {
                headers: { Authorization: `Bearer ${bodyReg.data.token}` }
            });
            assert.equal(resMe.status, 200);
            assert.equal(resMe.headers.get('cache-control'), 'no-store');
            const bodyMe = await resMe.json();
            assert.equal(bodyMe.success, true);
            assert.equal(bodyMe.data.email, testEmail);
            assert.equal('password_hash' in bodyMe.data, false);

            const resCajaForbidden = await fetch(`${baseUrl}/caja/turno-activo`, {
                headers: { Authorization: `Bearer ${bodyReg.data.token}` }
            });
            assert.equal(resCajaForbidden.status, 403);

            const resDespachoForbidden = await fetch(`${baseUrl}/logistica/despacho/contexto`, {
                headers: { Authorization: `Bearer ${bodyReg.data.token}` }
            });
            assert.equal(resDespachoForbidden.status, 403);

            const resMiRutaForbidden = await fetch(`${baseUrl}/logistica/mi-ruta`, {
                headers: { Authorization: `Bearer ${bodyReg.data.token}` }
            });
            assert.equal(resMiRutaForbidden.status, 403);

            // 4. GET /api/auth/me con token manipulado -> 401
            const resMeTampered = await fetch(`${baseUrl}/auth/me`, {
                headers: { Authorization: `Bearer ${bodyReg.data.token}tampered` }
            });
            assert.equal(resMeTampered.status, 401);

            // 5. POST /api/auth/refresh con cookie1 -> 200, rota token y revoca sesión anterior
            const resRefresh1 = await fetch(`${baseUrl}/auth/refresh`, {
                method: 'POST',
                headers: { Cookie: cookie1.cookiePair }
            });
            assert.equal(resRefresh1.status, 200);
            const bodyRefresh1 = await resRefresh1.json();
            assert.equal(bodyRefresh1.success, true);
            assert.equal('refreshToken' in bodyRefresh1.data, false);
            assert.ok(bodyRefresh1.data.token);

            const cookie2 = extractRefreshCookie(resRefresh1);
            assert.notEqual(cookie2.value, cookie1.value);

            const sesion1Rotada = await prisma.sesion_usuario.findUnique({
                where: { id_sesion: sesion1Inicial.id_sesion }
            });
            assert.ok(sesion1Rotada.revocada_en instanceof Date);
            assert.equal(sesion1Rotada.revocada_motivo, 'rotacion');
            assert.ok(sesion1Rotada.ultimo_uso_en instanceof Date);

            const sesion2Activa = await prisma.sesion_usuario.findUnique({
                where: { token_hash: hashRefreshToken(cookie2.value) }
            });
            assert.ok(sesion2Activa);
            assert.equal(sesion2Activa.familia_id, sesion1Inicial.familia_id);
            assert.equal(sesion2Activa.revocada_en, null);

            // 6. Ataque de reuso con cookie1 (ya rotada) -> 401, revoca toda la familia y cookie2 deja de funcionar
            const resReuso = await fetch(`${baseUrl}/auth/refresh`, {
                method: 'POST',
                headers: { Cookie: cookie1.cookiePair }
            });
            assert.equal(resReuso.status, 401);
            assertRefreshCookieCleared(resReuso);

            const sesion2TrasReuso = await prisma.sesion_usuario.findUnique({
                where: { id_sesion: sesion2Activa.id_sesion }
            });
            assert.ok(sesion2TrasReuso.revocada_en instanceof Date);
            assert.equal(sesion2TrasReuso.revocada_motivo, 'reuso_detectado');

            const resCookie2Bloqueada = await fetch(`${baseUrl}/auth/refresh`, {
                method: 'POST',
                headers: { Cookie: cookie2.cookiePair }
            });
            assert.equal(resCookie2Bloqueada.status, 401);
            assertRefreshCookieCleared(resCookie2Bloqueada);

            // 7. POST /api/auth/login -> 200, actualiza ultimo_login y emite nueva sesión y cookie
            const usuarioAntesLogin = await prisma.usuario.findUnique({
                where: { id_usuario: userId },
                select: { ultimo_login: true }
            });
            await new Promise((resolve) => setTimeout(resolve, 25));

            const resLogin1 = await fetch(`${baseUrl}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    identificador: testEmail,
                    password: passwordInicial
                })
            });
            assert.equal(resLogin1.status, 200);
            const bodyLogin1 = await resLogin1.json();
            assert.equal('refreshToken' in bodyLogin1.data, false);
            assert.equal('password_hash' in bodyLogin1.data.usuario, false);
            const cookie3 = extractRefreshCookie(resLogin1);

            const usuarioDespuesLogin = await prisma.usuario.findUnique({
                where: { id_usuario: userId },
                select: { ultimo_login: true }
            });
            assert.ok(usuarioDespuesLogin.ultimo_login instanceof Date);
            assert.ok(
                usuarioDespuesLogin.ultimo_login.getTime() > usuarioAntesLogin.ultimo_login.getTime(),
                'ultimo_login debe actualizarse en cada login exitoso'
            );

            // 8. PATCH /api/auth/password (fallo con clave incorrecta + éxito revocando sesiones)
            const resPwdMala = await fetch(`${baseUrl}/auth/password`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${bodyLogin1.data.token}`
                },
                body: JSON.stringify({
                    currentPassword: 'ClaveIncorrecta1',
                    newPassword: passwordNueva
                })
            });
            assert.equal(resPwdMala.status, 401);

            // La contraseña anterior sigue funcionando tras el intento fallido
            const resLoginSigueValido = await fetch(`${baseUrl}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    identificador: testPhone,
                    password: passwordInicial
                })
            });
            assert.equal(resLoginSigueValido.status, 200);

            // Cambio exitoso de contraseña
            const resPwdOk = await fetch(`${baseUrl}/auth/password`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${bodyLogin1.data.token}`
                },
                body: JSON.stringify({
                    currentPassword: passwordInicial,
                    newPassword: passwordNueva
                })
            });
            assert.equal(resPwdOk.status, 200);
            assertRefreshCookieCleared(resPwdOk);

            const activasTrasCambioPwd = await prisma.sesion_usuario.count({
                where: { id_usuario: userId, revocada_en: null }
            });
            assert.equal(activasTrasCambioPwd, 0);

            const sesion3TrasCambioPwd = await prisma.sesion_usuario.findUnique({
                where: { token_hash: hashRefreshToken(cookie3.value) }
            });
            assert.equal(sesion3TrasCambioPwd.revocada_motivo, 'cambio_password');

            // Clave anterior ya no inicia sesión; nueva clave sí
            const resLoginViejaFalla = await fetch(`${baseUrl}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    identificador: testEmail,
                    password: passwordInicial
                })
            });
            assert.equal(resLoginViejaFalla.status, 401);

            const resLoginNuevaA = await fetch(`${baseUrl}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    identificador: testEmail,
                    password: passwordNueva
                })
            });
            assert.equal(resLoginNuevaA.status, 200);
            const bodyLoginNuevaA = await resLoginNuevaA.json();
            const cookie4 = extractRefreshCookie(resLoginNuevaA);

            // 9. POST /api/auth/logout-all con Access Token -> 200, revoca todas las sesiones y limpia cookie
            const resLoginNuevaB = await fetch(`${baseUrl}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    identificador: testEmail,
                    password: passwordNueva
                })
            });
            assert.equal(resLoginNuevaB.status, 200);
            const cookie5 = extractRefreshCookie(resLoginNuevaB);

            const resLogoutAll = await fetch(`${baseUrl}/auth/logout-all`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${bodyLoginNuevaA.data.token}` }
            });
            assert.equal(resLogoutAll.status, 200);
            assertRefreshCookieCleared(resLogoutAll);
            const bodyLogoutAll = await resLogoutAll.json();
            assert.ok(bodyLogoutAll.data.revocadas >= 2);

            const activasTrasLogoutAll = await prisma.sesion_usuario.count({
                where: { id_usuario: userId, revocada_en: null }
            });
            assert.equal(activasTrasLogoutAll, 0);

            for (const staleCookie of [cookie4.cookiePair, cookie5.cookiePair]) {
                const resStale = await fetch(`${baseUrl}/auth/refresh`, {
                    method: 'POST',
                    headers: { Cookie: staleCookie }
                });
                assert.equal(resStale.status, 401);
            }

            // 10. POST /api/auth/login seguido de POST /api/auth/logout -> revoca sesión y limpia cookie
            const resLoginFinal = await fetch(`${baseUrl}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    identificador: testEmail,
                    password: passwordNueva
                })
            });
            assert.equal(resLoginFinal.status, 200);
            const cookie6 = extractRefreshCookie(resLoginFinal);

            const resLogout = await fetch(`${baseUrl}/auth/logout`, {
                method: 'POST',
                headers: { Cookie: cookie6.cookiePair }
            });
            assert.equal(resLogout.status, 200);
            assertRefreshCookieCleared(resLogout);

            const sesion6TrasLogout = await prisma.sesion_usuario.findUnique({
                where: { token_hash: hashRefreshToken(cookie6.value) }
            });
            assert.ok(sesion6TrasLogout.revocada_en instanceof Date);
            assert.equal(sesion6TrasLogout.revocada_motivo, 'logout');

            const resReusoLogout = await fetch(`${baseUrl}/auth/refresh`, {
                method: 'POST',
                headers: { Cookie: cookie6.cookiePair }
            });
            assert.equal(resReusoLogout.status, 401);
        } finally {
            await cleanupTestRecords();
        }
    });
});
