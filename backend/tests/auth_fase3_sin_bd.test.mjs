import { describe, it, mock, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {
    getJwtRefreshSecret,
    getAccessTokenExpiresIn,
    getRefreshTokenDays,
    validateEnvOnStartup
} from '../src/config/env.js';
import { refreshLimiter } from '../src/middlewares/rateLimiter.js';
import {
    strongPasswordSchema,
    changePasswordSchema
} from '../src/modules/auth/auth.schema.js';
import {
    authService,
    hashRefreshToken,
    crearSesionTx
} from '../src/modules/auth/auth.service.js';
import {
    authController,
    REFRESH_COOKIE_NAME
} from '../src/modules/auth/auth.controller.js';
import { prisma } from '../src/config/prisma.js';

function createMockRes() {
    return {
        statusCode: 200,
        body: null,
        cookies: {},
        clearedCookies: {},
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(payload) {
            this.body = payload;
            return this;
        },
        cookie(name, value, options) {
            this.cookies[name] = { value, options };
            return this;
        },
        clearCookie(name, options) {
            this.clearedCookies[name] = options;
            return this;
        }
    };
}

function stubProp(t, target, key, replacement) {
    const original = target[key];
    target[key] = replacement;
    t.after(() => {
        target[key] = original;
    });
}

function setTempEnv(t, key, value) {
    const prev = process.env[key];
    if (value === undefined) {
        delete process.env[key];
    } else {
        process.env[key] = value;
    }
    t.after(() => {
        if (prev === undefined) {
            delete process.env[key];
        } else {
            process.env[key] = prev;
        }
    });
}

function makeFakeUser(overrides = {}) {
    return {
        id_usuario: 7,
        id_rol: 5,
        email: 'bodega@starlife.pe',
        telefono: '943123456',
        nombre_completo: 'Bodega Estrella',
        estado_activo: true,
        ultimo_login: null,
        fecha_registro: new Date('2026-01-01T00:00:00Z'),
        fecha_actualizacion: new Date('2026-01-01T00:00:00Z'),
        rol: {
            id_rol: 5,
            nombre_rol: 'CLIENTE_B2B',
            descripcion: 'Cliente B2B',
            nivel_acceso: 1
        },
        cliente: {
            id_cliente: 15,
            id_usuario: 7,
            tipo_documento: 'RUC',
            numero_documento: '20601234567',
            razon_social: 'BODEGA ESTRELLA S.A.C.',
            contacto_encargado: 'Ana Torres',
            saldo_envases_custodia: 2,
            fecha_registro: new Date('2026-01-01T00:00:00Z'),
            fecha_actualizacion: new Date('2026-01-01T00:00:00Z'),
            direccion_entrega: []
        },
        ...overrides
    };
}

afterEach(() => {
    mock.restoreAll();
});

describe('Fase 3 Env y RateLimiter', () => {
    it('getJwtRefreshSecret valida presencia y longitud mínima en producción', (t) => {
        setTempEnv(t, 'JWT_REFRESH_SECRET', '');
        assert.throws(() => getJwtRefreshSecret(), /JWT_REFRESH_SECRET/);

        setTempEnv(t, 'NODE_ENV', 'production');
        setTempEnv(t, 'JWT_REFRESH_SECRET', 'corto_en_produccion');
        assert.throws(() => getJwtRefreshSecret(), /al menos 32/);

        const validProd = 'a'.repeat(32);
        setTempEnv(t, 'JWT_REFRESH_SECRET', validProd);
        assert.equal(getJwtRefreshSecret(), validProd);
    });

    it('getAccessTokenExpiresIn usa default 15m (ignorando JWT_EXPIRES_IN=7d) y lee JWT_ACCESS_EXPIRES_IN', (t) => {
        setTempEnv(t, 'JWT_EXPIRES_IN', '7d');
        setTempEnv(t, 'JWT_ACCESS_EXPIRES_IN', undefined);
        assert.equal(getAccessTokenExpiresIn(), '15m');

        setTempEnv(t, 'JWT_ACCESS_EXPIRES_IN', '10m');
        assert.equal(getAccessTokenExpiresIn(), '10m');
    });

    it('getRefreshTokenDays lee entero positivo o cae al default 7', (t) => {
        for (const invalid of [undefined, '', '0', '-5', '3.5', 'abc']) {
            setTempEnv(t, 'REFRESH_TOKEN_DAYS', invalid);
            assert.equal(getRefreshTokenDays(), 7);
        }
        setTempEnv(t, 'REFRESH_TOKEN_DAYS', '14');
        assert.equal(getRefreshTokenDays(), 14);
    });

    it('validateEnvOnStartup incluye jwtRefreshSecret, accessTokenExpiresIn y refreshTokenDays', (t) => {
        setTempEnv(t, 'JWT_ACCESS_EXPIRES_IN', undefined);
        setTempEnv(t, 'REFRESH_TOKEN_DAYS', undefined);
        const cfg = validateEnvOnStartup();
        assert.ok(typeof cfg.jwtRefreshSecret === 'string' && cfg.jwtRefreshSecret.length > 0);
        assert.equal(cfg.accessTokenExpiresIn, '15m');
        assert.equal(cfg.refreshTokenDays, 7);
    });

    it('refreshLimiter está exportado como middleware Express', () => {
        assert.equal(typeof refreshLimiter, 'function');
    });
});

describe('Fase 3 Zod - strongPasswordSchema y changePasswordSchema', () => {
    it('reutiliza strongPasswordSchema y valida reglas de cambio de contraseña', () => {
        assert.equal(strongPasswordSchema.parse('NuevaClave1'), 'NuevaClave1');
        assert.throws(() => strongPasswordSchema.parse('corta1'));
        assert.throws(() => strongPasswordSchema.parse('sinnumeros'));
        assert.throws(() => strongPasswordSchema.parse('12345678'));

        const valid = changePasswordSchema.parse({
            currentPassword: 'caja123',
            newPassword: 'Password2'
        });
        assert.equal(valid.currentPassword, 'caja123');
        assert.equal(valid.newPassword, 'Password2');

        assert.throws(() => changePasswordSchema.parse({
            currentPassword: '',
            newPassword: 'Password2'
        }));
        assert.throws(() => changePasswordSchema.parse({
            currentPassword: 'x'.repeat(129),
            newPassword: 'Password2'
        }));
        assert.throws(() => changePasswordSchema.parse({
            currentPassword: 'Password1',
            newPassword: 'Password1'
        }), /diferente/);
    });
});

describe('Fase 3 AuthService - Sesiones, Refresh rotatorio, Logout y Password (sin BD)', () => {
    it('hashRefreshToken usa HMAC-SHA256 con getJwtRefreshSecret', () => {
        const expected = crypto
            .createHmac('sha256', getJwtRefreshSecret())
            .update('token-de-prueba')
            .digest('hex');
        const actual = hashRefreshToken('token-de-prueba');
        assert.equal(actual, expected);
        assert.equal(actual.length, 64);
    });

    it('crearSesionTx genera token base64url, almacena hash SHA-256 y recorta ip/userAgent', async () => {
        let capturedData = null;
        const fakeTx = {
            sesion_usuario: {
                create: async ({ data }) => {
                    capturedData = data;
                    return { id_sesion: 1n, ...data };
                }
            }
        };

        const before = Date.now();
        const { rawToken, sesion } = await crearSesionTx(fakeTx, {
            idUsuario: 7,
            ipOrigen: '1'.repeat(100),
            userAgent: 'Mozilla/5.0 ' + 'x'.repeat(300)
        });

        assert.equal(rawToken.length, 64);
        assert.match(rawToken, /^[A-Za-z0-9_-]+$/);
        assert.equal(capturedData.token_hash, hashRefreshToken(rawToken));
        assert.notEqual(capturedData.token_hash, rawToken);
        assert.match(capturedData.familia_id, /^[0-9a-f-]{36}$/i);
        assert.equal(capturedData.ip_origen.length, 64);
        assert.equal(capturedData.user_agent.length, 255);
        const diffDays = (sesion.expira_en.getTime() - before) / (86400 * 1000);
        assert.ok(diffDays >= 6.99 && diffDays <= 7.01);
    });

    it('login firma Access Token de 15m, crea sesion_usuario y actualiza ultimo_login (con y sin contexto)', async (t) => {
        setTempEnv(t, 'JWT_ACCESS_EXPIRES_IN', undefined);
        const hash = await bcrypt.hash('Password1', 10);
        const fakeUser = makeFakeUser({ password_hash: hash });
        const createdSessions = [];
        let updatedUltimoLogin = null;

        stubProp(t, prisma, 'usuario', {
            findFirst: async () => ({ ...fakeUser })
        });
        stubProp(t, prisma, '$transaction', async (fn) => {
            const tx = {
                usuario: {
                    update: async ({ data }) => {
                        updatedUltimoLogin = data.ultimo_login;
                        return { ...fakeUser, ...data };
                    }
                },
                sesion_usuario: {
                    create: async ({ data }) => {
                        createdSessions.push(data);
                        return { id_sesion: BigInt(createdSessions.length), ...data };
                    }
                }
            };
            return fn(tx);
        });

        const res = await authService.login(
            { identificador: 'bodega@starlife.pe', password: 'Password1' },
            { ipOrigen: '200.1.2.3', userAgent: 'StarLifeTest/1.0' }
        );

        const decoded = jwt.decode(res.token);
        assert.equal(decoded.exp - decoded.iat, 900);
        assert.ok(updatedUltimoLogin instanceof Date);
        assert.equal(createdSessions.length, 1);
        assert.equal(createdSessions[0].token_hash, hashRefreshToken(res.refreshToken));
        assert.equal(createdSessions[0].ip_origen, '200.1.2.3');
        assert.equal(createdSessions[0].user_agent, 'StarLifeTest/1.0');

        // Llamada sin 2do argumento (retrocompatibilidad)
        const resNoCtx = await authService.login({ identificador: 'bodega@starlife.pe', password: 'Password1' });
        assert.equal(createdSessions.length, 2);
        assert.equal(createdSessions[1].ip_origen, null);
        assert.equal(createdSessions[1].user_agent, null);
        assert.ok(resNoCtx.refreshToken);
    });

    it('refreshSession rota atómicamente en la misma familia_id', async (t) => {
        const oldRaw = 'old_refresh_token_sample_12345';
        const oldHash = hashRefreshToken(oldRaw);
        const familiaId = '11111111-1111-4111-8111-111111111111';
        const fakeUser = makeFakeUser();
        let revokedOldArgs = null;
        let createdNewData = null;

        stubProp(t, prisma, 'sesion_usuario', {
            findUnique: async ({ where }) => {
                assert.equal(where.token_hash, oldHash);
                return {
                    id_sesion: 10n,
                    id_usuario: 7,
                    familia_id: familiaId,
                    token_hash: oldHash,
                    expira_en: new Date(Date.now() + 3600 * 1000),
                    revocada_en: null,
                    usuario: fakeUser
                };
            }
        });
        stubProp(t, prisma, '$transaction', async (fn) => {
            const tx = {
                sesion_usuario: {
                    updateMany: async (args) => {
                        revokedOldArgs = args;
                        return { count: 1 };
                    },
                    create: async ({ data }) => {
                        createdNewData = data;
                        return { id_sesion: 11n, ...data };
                    }
                }
            };
            return fn(tx);
        });

        const result = await authService.refreshSession({
            rawRefreshToken: oldRaw,
            ipOrigen: '10.0.0.5',
            userAgent: 'Chrome/130'
        });

        assert.equal(revokedOldArgs.where.id_sesion, 10n);
        assert.equal(revokedOldArgs.where.revocada_en, null);
        assert.equal(revokedOldArgs.data.revocada_motivo, 'rotacion');
        assert.ok(revokedOldArgs.data.ultimo_uso_en instanceof Date);
        assert.equal(createdNewData.familia_id, familiaId);
        assert.equal(createdNewData.token_hash, hashRefreshToken(result.refreshToken));
        assert.notEqual(result.refreshToken, oldRaw);
        assert.equal('password_hash' in result.usuario, false);
        assert.ok(result.token);
    });

    it('refreshSession detecta reuso de token ya revocado y revoca toda la familia', async (t) => {
        const familiaId = '22222222-2222-4222-8222-222222222222';
        let updateManyArgs = null;

        stubProp(t, prisma, 'sesion_usuario', {
            findUnique: async () => ({
                id_sesion: 20n,
                id_usuario: 7,
                familia_id: familiaId,
                expira_en: new Date(Date.now() + 3600 * 1000),
                revocada_en: new Date(Date.now() - 1000),
                revocada_motivo: 'rotacion',
                usuario: makeFakeUser()
            }),
            updateMany: async (args) => {
                updateManyArgs = args;
                return { count: 2 };
            }
        });

        await assert.rejects(
            () => authService.refreshSession({ rawRefreshToken: 'reused-token-abc' }),
            (err) => err.statusCode === 401
        );

        assert.equal(updateManyArgs.where.familia_id, familiaId);
        assert.equal(updateManyArgs.where.revocada_en, null);
        assert.equal(updateManyArgs.data.revocada_motivo, 'reuso_detectado');
    });

    it('refreshSession maneja carrera concurrente (count !== 1) revocando familia fuera de la tx abortada', async (t) => {
        const familiaId = '33333333-3333-4333-8333-333333333333';
        let familyRevokedArgs = null;

        stubProp(t, prisma, 'sesion_usuario', {
            findUnique: async () => ({
                id_sesion: 30n,
                id_usuario: 7,
                familia_id: familiaId,
                expira_en: new Date(Date.now() + 3600 * 1000),
                revocada_en: null,
                usuario: makeFakeUser()
            }),
            updateMany: async (args) => {
                familyRevokedArgs = args;
                return { count: 1 };
            }
        });
        stubProp(t, prisma, '$transaction', async (fn) => {
            const tx = {
                sesion_usuario: {
                    updateMany: async () => ({ count: 0 }),
                    create: async () => {
                        throw new Error('No debe crear nueva sesión si count !== 1');
                    }
                }
            };
            return fn(tx);
        });

        await assert.rejects(
            () => authService.refreshSession({ rawRefreshToken: 'racing-token-123' }),
            (err) => err.statusCode === 401
        );

        assert.equal(familyRevokedArgs.where.familia_id, familiaId);
        assert.equal(familyRevokedArgs.data.revocada_motivo, 'reuso_detectado');
    });

    it('refreshSession revoca por expiración y por usuario inactivo', async (t) => {
        const calls = [];
        let mode = 'expired';

        stubProp(t, prisma, 'sesion_usuario', {
            findUnique: async () => ({
                id_sesion: 40n,
                id_usuario: 7,
                familia_id: '44444444-4444-4444-8444-444444444444',
                expira_en: mode === 'expired'
                    ? new Date(Date.now() - 1000)
                    : new Date(Date.now() + 3600 * 1000),
                revocada_en: null,
                usuario: makeFakeUser({ estado_activo: mode !== 'inactive' })
            }),
            updateMany: async (args) => {
                calls.push(args);
                return { count: 1 };
            }
        });

        await assert.rejects(
            () => authService.refreshSession({ rawRefreshToken: 'expired-token' }),
            (err) => err.statusCode === 401
        );
        assert.equal(calls[0].data.revocada_motivo, 'expirada');

        mode = 'inactive';
        await assert.rejects(
            () => authService.refreshSession({ rawRefreshToken: 'inactive-token' }),
            (err) => err.statusCode === 401
        );
        assert.equal(calls[1].data.revocada_motivo, 'usuario_inactivo');

        await assert.rejects(
            () => authService.refreshSession({ rawRefreshToken: '' }),
            (err) => err.statusCode === 401
        );
    });

    it('logoutSession es idempotente y logoutAllSessions revoca todas las sesiones activas', async (t) => {
        const updateCalls = [];
        stubProp(t, prisma, 'sesion_usuario', {
            updateMany: async (args) => {
                updateCalls.push(args);
                return { count: 1 };
            }
        });

        const noop = await authService.logoutSession(undefined);
        assert.equal(noop.revocadas, 0);
        assert.equal(updateCalls.length, 0);

        const single = await authService.logoutSession('valid-token-xyz');
        assert.equal(single.revocadas, 1);
        assert.equal(updateCalls[0].where.token_hash, hashRefreshToken('valid-token-xyz'));
        assert.equal(updateCalls[0].data.revocada_motivo, 'logout');

        const all = await authService.logoutAllSessions(7);
        assert.equal(all.revocadas, 1);
        assert.equal(updateCalls[1].where.id_usuario, 7);
        assert.equal(updateCalls[1].where.revocada_en, null);
        assert.equal(updateCalls[1].data.revocada_motivo, 'logout_global');
    });

    it('changePassword valida clave actual, actualiza hash y revoca sesiones en transacción', async (t) => {
        const oldHash = await bcrypt.hash('OldPass1', 10);
        let updatedUserArgs = null;
        let revokedSessionsArgs = null;

        stubProp(t, prisma, 'usuario', {
            findUnique: async () => ({
                id_usuario: 7,
                password_hash: oldHash,
                estado_activo: true
            })
        });
        stubProp(t, prisma, '$transaction', async (fn) => {
            const tx = {
                usuario: {
                    update: async (args) => {
                        updatedUserArgs = args;
                        return args;
                    }
                },
                sesion_usuario: {
                    updateMany: async (args) => {
                        revokedSessionsArgs = args;
                        return { count: 3 };
                    }
                }
            };
            return fn(tx);
        });

        await assert.rejects(
            () => authService.changePassword(7, { currentPassword: 'Wrong1', newPassword: 'NewPass2' }),
            (err) => err.statusCode === 401
        );
        assert.equal(updatedUserArgs, null);

        await assert.rejects(
            () => authService.changePassword(7, { currentPassword: 'OldPass1', newPassword: 'OldPass1' }),
            (err) => err.statusCode === 400
        );

        const ok = await authService.changePassword(7, {
            currentPassword: 'OldPass1',
            newPassword: 'NewPass2'
        });
        assert.deepEqual(ok, { updated: true });
        assert.equal(updatedUserArgs.where.id_usuario, 7);
        assert.equal(await bcrypt.compare('NewPass2', updatedUserArgs.data.password_hash), true);
        assert.ok(updatedUserArgs.data.fecha_actualizacion instanceof Date);
        assert.equal(revokedSessionsArgs.where.id_usuario, 7);
        assert.equal(revokedSessionsArgs.where.revocada_en, null);
        assert.equal(revokedSessionsArgs.data.revocada_motivo, 'cambio_password');
    });
});

describe('Fase 3 AuthController - Cookies HttpOnly y endpoints de sesión', () => {
    it('login, register y loginWithGoogle fijan cookie HttpOnly y ocultan refreshToken en JSON', async (t) => {
        const fakeUser = makeFakeUser();
        stubProp(t, authService, 'login', async () => ({
            token: 'access.jwt.1',
            refreshToken: 'refresh-raw-1',
            usuario: fakeUser
        }));
        stubProp(t, authService, 'registerB2BClient', async () => ({
            token: 'access.jwt.2',
            refreshToken: 'refresh-raw-2',
            usuario: fakeUser
        }));
        stubProp(t, authService, 'loginWithGoogle', async () => ({
            token: 'access.jwt.3',
            refreshToken: 'refresh-raw-3',
            usuario: fakeUser
        }));

        const casos = [
            [authController.login, { identificador: 'bodega@starlife.pe', password: 'Password1' }, 200, 'refresh-raw-1'],
            [authController.register, { nombre_completo: 'Bodega', email: 'a@b.com', password: 'Password1' }, 201, 'refresh-raw-2'],
            [authController.loginWithGoogle, { access_token: 'ya29.test' }, 200, 'refresh-raw-3']
        ];

        for (const [handler, body, expectedStatus, expectedRefresh] of casos) {
            const res = createMockRes();
            await handler({ body, ip: '127.0.0.1', headers: { 'user-agent': 'NodeTest' } }, res, (err) => {
                throw err;
            });

            assert.equal(res.statusCode, expectedStatus);
            assert.equal(res.body.success, true);
            assert.equal('refreshToken' in res.body.data, false);
            assert.ok(res.body.data.token);
            const cookie = res.cookies[REFRESH_COOKIE_NAME];
            assert.equal(cookie.value, expectedRefresh);
            assert.equal(cookie.options.httpOnly, true);
            assert.equal(cookie.options.sameSite, 'lax');
            assert.equal(cookie.options.path, '/api/auth');
            assert.equal(cookie.options.maxAge, 7 * 86400 * 1000);
        }
    });

    it('refresh rota cookie en éxito y limpia cookie cuando authService falla con 401', async (t) => {
        stubProp(t, authService, 'refreshSession', async ({ rawRefreshToken }) => {
            if (rawRefreshToken === 'valid-cookie') {
                return { token: 'new.jwt', refreshToken: 'new-cookie', usuario: makeFakeUser() };
            }
            const err = new Error('Reuso detectado');
            err.statusCode = 401;
            throw err;
        });

        const resOk = createMockRes();
        await authController.refresh(
            { cookies: { [REFRESH_COOKIE_NAME]: 'valid-cookie' }, ip: '127.0.0.1', headers: {} },
            resOk,
            (err) => { throw err; }
        );
        assert.equal(resOk.statusCode, 200);
        assert.equal(resOk.cookies[REFRESH_COOKIE_NAME].value, 'new-cookie');
        assert.equal('refreshToken' in resOk.body.data, false);

        const resFail = createMockRes();
        let passedError = null;
        await authController.refresh(
            { cookies: { [REFRESH_COOKIE_NAME]: 'bad-cookie' }, ip: '127.0.0.1', headers: {} },
            resFail,
            (err) => { passedError = err; }
        );
        assert.equal(passedError.statusCode, 401);
        assert.ok(resFail.clearedCookies[REFRESH_COOKIE_NAME]);
        assert.equal(resFail.clearedCookies[REFRESH_COOKIE_NAME].path, '/api/auth');
    });

    it('logout, logoutAll y changePassword limpian cookie y responden 200', async (t) => {
        stubProp(t, authService, 'logoutSession', async () => ({ revocadas: 1 }));
        stubProp(t, authService, 'logoutAllSessions', async () => ({ revocadas: 2 }));
        stubProp(t, authService, 'changePassword', async () => ({ updated: true }));

        const resLogout = createMockRes();
        await authController.logout({ cookies: { [REFRESH_COOKIE_NAME]: 'tok' } }, resLogout, (e) => { throw e; });
        assert.equal(resLogout.statusCode, 200);
        assert.ok(resLogout.clearedCookies[REFRESH_COOKIE_NAME]);

        const resLogoutAll = createMockRes();
        await authController.logoutAll({ user: { id_usuario: 7 } }, resLogoutAll, (e) => { throw e; });
        assert.equal(resLogoutAll.statusCode, 200);
        assert.ok(resLogoutAll.clearedCookies[REFRESH_COOKIE_NAME]);

        const resPwd = createMockRes();
        await authController.changePassword(
            { user: { id_usuario: 7 }, body: { currentPassword: 'Old1', newPassword: 'NewPassword2' } },
            resPwd,
            (e) => { throw e; }
        );
        assert.equal(resPwd.statusCode, 200);
        assert.ok(resPwd.clearedCookies[REFRESH_COOKIE_NAME]);
    });
});
