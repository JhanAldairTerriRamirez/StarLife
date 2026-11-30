import { describe, it, mock, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {
    limpiarTexto,
    normalizarTelefono,
    loginSchema,
    registerSchema,
    googleAuthSchema
} from '../src/modules/auth/auth.schema.js';
import { authController } from '../src/modules/auth/auth.controller.js';
import { authService } from '../src/modules/auth/auth.service.js';
import { authenticate } from '../src/middlewares/auth.middleware.js';
import { prisma } from '../src/config/prisma.js';
import { getJwtSecret } from '../src/config/env.js';

function createMockRes() {
    return {
        statusCode: 200,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(payload) {
            this.body = payload;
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

afterEach(() => {
    mock.restoreAll();
});

describe('Fase 2 Auth - Esquemas Zod y Helpers (sin BD)', () => {
    it('limpiarTexto conserva apóstrofes y comillas y remueve caracteres de control', () => {
        assert.equal(limpiarTexto("  Bodega D'Onofrio\u0000\n\t "), "Bodega D'Onofrio");
        assert.equal(limpiarTexto(' Distribuidora "El Sol" \u007F '), 'Distribuidora "El Sol"');
    });

    it('normalizarTelefono normaliza formatos peruanos válidos y rechaza inválidos o emails', () => {
        assert.equal(normalizarTelefono('943000001'), '943000001');
        assert.equal(normalizarTelefono('943 000 001'), '943000001');
        assert.equal(normalizarTelefono('+51943000001'), '943000001');
        assert.equal(normalizarTelefono('+51 943 000 001'), '943000001');
        assert.equal(normalizarTelefono('51943000001'), '943000001');
        assert.equal(normalizarTelefono('51 943-000-001'), '943000001');
        assert.equal(normalizarTelefono('843000001'), null);
        assert.equal(normalizarTelefono('51843000001'), null);
        assert.equal(normalizarTelefono('94300000'), null);
        assert.equal(normalizarTelefono('admin@starlife.pe'), null);
        assert.equal(normalizarTelefono('user51943000001@gmail.com'), null);
    });

    it('loginSchema acepta contraseñas seed de 7 chars y valida longitudes', () => {
        const ok = loginSchema.parse({ identificador: '  943 000 001  ', password: 'caja123' });
        assert.equal(ok.identificador, '943 000 001');
        assert.equal(ok.password, 'caja123');

        assert.throws(() => loginSchema.parse({ identificador: 'ab', password: 'caja123' }));
        assert.throws(() => loginSchema.parse({ identificador: 'a'.repeat(256), password: 'caja123' }));
        assert.throws(() => loginSchema.parse({ identificador: 'caja@starlife.pe', password: '' }));
        assert.throws(() => loginSchema.parse({ identificador: 'caja@starlife.pe', password: 'x'.repeat(129) }));
    });

    it('registerSchema exige complejidad de clave y límite UTF-8 de 72 bytes para Bcrypt', () => {
        const valido = registerSchema.parse({
            nombre_completo: "Bodega D'Onofrio",
            email: '  BODEGA@StarLife.PE ',
            password: 'Password1'
        });
        assert.equal(valido.nombre_completo, "Bodega D'Onofrio");
        assert.equal(valido.email, 'bodega@starlife.pe');
        assert.equal(valido.distrito, 'Chimbote');

        // Sin email ni teléfono
        assert.throws(() => registerSchema.parse({
            nombre_completo: 'Bodega Prueba',
            password: 'Password1'
        }));

        // Clave sin dígito, sin letra o < 8 chars
        assert.throws(() => registerSchema.parse({
            nombre_completo: 'Bodega Prueba',
            email: 'bodega@starlife.pe',
            password: 'Password'
        }));
        assert.throws(() => registerSchema.parse({
            nombre_completo: 'Bodega Prueba',
            email: 'bodega@starlife.pe',
            password: '12345678'
        }));
        assert.throws(() => registerSchema.parse({
            nombre_completo: 'Bodega Prueba',
            email: 'bodega@starlife.pe',
            password: 'Pass1'
        }));

        // Clave <= 72 chars en JS pero > 72 bytes UTF-8
        const claveMultiByte = 'A1' + 'á'.repeat(40); // length 42, byteLength 82
        assert.equal(claveMultiByte.length, 42);
        assert.ok(Buffer.byteLength(claveMultiByte, 'utf8') > 72);
        assert.throws(() => registerSchema.parse({
            nombre_completo: 'Bodega Prueba',
            email: 'bodega@starlife.pe',
            password: claveMultiByte
        }), /72 bytes/);
    });

    it('registerSchema valida consistencia e inferencia de tipo_documento y numero_documento', () => {
        const conRucInferido = registerSchema.parse({
            nombre_completo: 'Distribuidora "El Sol"',
            telefono: '+51 943 111 222',
            password: 'Password1',
            numero_documento: '20608912345'
        });
        assert.equal(conRucInferido.telefono, '943111222');
        assert.equal(conRucInferido.tipo_documento, 'RUC');
        assert.equal(conRucInferido.numero_documento, '20608912345');

        const conDniInferido = registerSchema.parse({
            nombre_completo: 'Juan Pérez',
            telefono: '943111222',
            password: 'Password1',
            numero_documento: '12345678'
        });
        assert.equal(conDniInferido.tipo_documento, 'DNI');

        // Inconsistente: RUC con 8 dígitos
        assert.throws(() => registerSchema.parse({
            nombre_completo: 'Empresa Test',
            email: 'test@starlife.pe',
            password: 'Password1',
            tipo_documento: 'RUC',
            numero_documento: '12345678'
        }), /11 dígitos/);

        // Inconsistente: DNI con 11 dígitos
        assert.throws(() => registerSchema.parse({
            nombre_completo: 'Empresa Test',
            email: 'test@starlife.pe',
            password: 'Password1',
            tipo_documento: 'DNI',
            numero_documento: '20608912345'
        }), /8 dígitos/);

        // Vacío -> null
        const sinDoc = registerSchema.parse({
            nombre_completo: 'Empresa Test',
            email: 'test@starlife.pe',
            password: 'Password1',
            tipo_documento: 'RUC',
            numero_documento: '   ',
            direccion_texto: ''
        });
        assert.equal(sinDoc.numero_documento, null);
        assert.equal(sinDoc.tipo_documento, undefined);
        assert.equal(sinDoc.direccion_texto, null);
    });

    it('registerSchema valida longitudes máximas de Prisma y dirección opcional', () => {
        assert.throws(() => registerSchema.parse({
            nombre_completo: 'x'.repeat(101),
            email: 'test@starlife.pe',
            password: 'Password1'
        }));
        assert.throws(() => registerSchema.parse({
            nombre_completo: 'Test',
            email: 'test@starlife.pe',
            password: 'Password1',
            contacto_encargado: 'x'.repeat(81)
        }));
        assert.throws(() => registerSchema.parse({
            nombre_completo: 'Test',
            email: 'test@starlife.pe',
            password: 'Password1',
            direccion_texto: 'abc'
        }));
    });

    it('googleAuthSchema exige credential o access_token no vacío hasta 4096 chars', () => {
        assert.deepEqual(googleAuthSchema.parse({ access_token: ' ya29.token ' }), {
            access_token: 'ya29.token'
        });
        assert.throws(() => googleAuthSchema.parse({}));
        assert.throws(() => googleAuthSchema.parse({ credential: '   ' }));
        assert.throws(() => googleAuthSchema.parse({ access_token: 'a'.repeat(4097) }));
    });
});

describe('Fase 2 Auth - Controlador (Zod 400 y getMe sin doble consulta)', () => {
    it('responde 400 ante ZodError en login, register y loginWithGoogle', async () => {
        for (const [handler, body] of [
            [authController.login, { identificador: 'a', password: '' }],
            [authController.register, { nombre_completo: 'A', password: '123' }],
            [authController.loginWithGoogle, {}]
        ]) {
            const res = createMockRes();
            let nextCalled = false;
            await handler({ body }, res, () => { nextCalled = true; });
            assert.equal(nextCalled, false);
            assert.equal(res.statusCode, 400);
            assert.equal(res.body.success, false);
            assert.ok(typeof res.body.message === 'string' && res.body.message.length > 0);
        }
    });

    it('getMe reutiliza req.user directamente sin consultar la base de datos', async (t) => {
        const spyGetMe = mock.method(authService, 'getMe', async () => {
            throw new Error('No debía llamarse a authService.getMe');
        });
        let prismaLlamado = false;
        stubProp(t, prisma, 'usuario', {
            findUnique: async () => {
                prismaLlamado = true;
                return null;
            }
        });

        const fakeUser = { id_usuario: 10, email: 'cliente@starlife.pe', rol: { nombre_rol: 'CLIENTE_B2B' } };
        const res = createMockRes();
        await authController.getMe({ user: fakeUser }, res, () => {});

        assert.equal(res.statusCode, 200);
        assert.equal(res.body.success, true);
        assert.deepEqual(res.body.data, fakeUser);
        assert.equal(spyGetMe.mock.calls.length, 0);
        assert.equal(prismaLlamado, false);
    });
});

describe('Fase 2 Auth - Middleware authenticate sin seleccionar password_hash', () => {
    it('usa select explícito sin password_hash en prisma.usuario.findUnique', async (t) => {
        let queryArgs = null;
        stubProp(t, prisma, 'usuario', {
            findUnique: async (args) => {
                queryArgs = args;
                return {
                    id_usuario: 5,
                    id_rol: 5,
                    email: 'cliente@starlife.pe',
                    telefono: '943000000',
                    nombre_completo: 'Bodega Demo',
                    estado_activo: true,
                    fecha_registro: new Date(),
                    fecha_actualizacion: new Date(),
                    rol: { id_rol: 5, nombre_rol: 'CLIENTE_B2B', descripcion: 'Cliente', nivel_acceso: 1 },
                    cliente: { id_cliente: 1, direccion_entrega: [] }
                };
            }
        });

        const token = jwt.sign({ id_usuario: 5 }, getJwtSecret(), { expiresIn: '5m' });
        const req = { headers: { authorization: `Bearer ${token}` } };
        const res = createMockRes();
        let nextCalled = false;

        await authenticate(req, res, () => { nextCalled = true; });

        assert.equal(nextCalled, true);
        assert.ok(queryArgs.select, 'Debe usar select explícito');
        assert.equal('password_hash' in queryArgs.select, false, 'Nunca debe seleccionar password_hash');
        assert.equal(queryArgs.select.id_usuario, true);
        assert.equal(queryArgs.select.rol, true);
        assert.deepEqual(queryArgs.select.cliente, { include: { direccion_entrega: true } });
        assert.equal('password_hash' in req.user, false);
    });
});

describe('Fase 2 Auth - Servicio: Anti-enumeración, Registro y Google OAuth', () => {
    it('login normaliza teléfono (+51 / espacios) en la consulta Prisma', async (t) => {
        const hashValido = await bcrypt.hash('cliente123', 10);
        const queries = [];

        stubProp(t, prisma, 'usuario', {
            findFirst: async (args) => {
                queries.push(args);
                return {
                    id_usuario: 5,
                    id_rol: 5,
                    email: 'cliente@starlife.pe',
                    telefono: '943000000',
                    password_hash: hashValido,
                    nombre_completo: 'Bodega San Martín',
                    estado_activo: true,
                    fecha_registro: new Date(),
                    fecha_actualizacion: new Date(),
                    rol: { id_rol: 5, nombre_rol: 'CLIENTE_B2B', descripcion: 'B2B', nivel_acceso: 1 },
                    cliente: {
                        id_cliente: 1,
                        id_usuario: 5,
                        tipo_documento: 'RUC',
                        numero_documento: '20608912345',
                        razon_social: 'BODEGA SAN MARTÍN S.A.C.',
                        contacto_encargado: 'Juan Pérez',
                        saldo_envases_custodia: 0,
                        fecha_registro: new Date(),
                        fecha_actualizacion: new Date(),
                        direccion_entrega: []
                    }
                };
            }
        });

        stubProp(t, prisma, '$transaction', async (fn) => {
            const tx = {
                usuario: {
                    update: async ({ where, data }) => ({ id_usuario: where.id_usuario, ...data })
                },
                sesion_usuario: {
                    create: async ({ data }) => ({ id_sesion: 1n, ...data })
                }
            };
            return fn(tx);
        });

        const res1 = await authService.login({ identificador: '+51 943 000 000', password: 'cliente123' });
        const res2 = await authService.login({ identificador: '943 000 000', password: 'cliente123' });

        assert.ok(queries[0].where.OR.some((c) => c.telefono === '943000000'));
        assert.ok(queries[1].where.OR.some((c) => c.telefono === '943000000'));
        assert.equal('password_hash' in res1.usuario, false);
        assert.ok(typeof res1.refreshToken === 'string' && res1.refreshToken.length > 0);
        assert.equal(res2.usuario.cliente.numero_documento, '20608912345');
    });

    it('login aplica anti-enumeración idéntica (401 + bcrypt dummy) para inexistente, clave mala e inactivo', async (t) => {
        const hashValido = await bcrypt.hash('cliente123', 10);
        const origCompare = bcrypt.compare;
        const compareCalls = [];
        stubProp(t, bcrypt, 'compare', async (plain, hash) => {
            compareCalls.push(hash);
            return origCompare(plain, hash);
        });

        // 1. Usuario inexistente (incluso con typo @gmai.com -> sin sugerencia de dominio)
        let modoUsuario = 'inexistente';
        stubProp(t, prisma, 'usuario', {
            findFirst: async () => {
                if (modoUsuario === 'inexistente') return null;
                return {
                    id_usuario: 9,
                    id_rol: 5,
                    email: 'test@starlife.pe',
                    telefono: null,
                    password_hash: hashValido,
                    nombre_completo: 'Usuario Prueba',
                    estado_activo: modoUsuario === 'activo',
                    fecha_registro: new Date(),
                    fecha_actualizacion: new Date(),
                    rol: { id_rol: 5, nombre_rol: 'CLIENTE_B2B', descripcion: 'B2B', nivel_acceso: 1 },
                    cliente: null
                };
            }
        });

        await assert.rejects(
            () => authService.login({ identificador: 'noexiste@gmai.com', password: 'Password1' }),
            (err) => err.statusCode === 401 && err.message === 'Credenciales inválidas. Verifique su correo/celular y contraseña.'
        );
        assert.equal(compareCalls.length, 1);
        assert.match(compareCalls[0], /^\$2[aby]\$10\$/);

        // 2. Usuario inactivo -> mismo 401 (no 403) y también ejecuta bcrypt
        modoUsuario = 'inactivo';
        await assert.rejects(
            () => authService.login({ identificador: 'test@starlife.pe', password: 'cliente123' }),
            (err) => err.statusCode === 401 && err.message === 'Credenciales inválidas. Verifique su correo/celular y contraseña.'
        );
        assert.equal(compareCalls.length, 2);

        // 3. Contraseña incorrecta -> mismo 401
        modoUsuario = 'activo';
        await assert.rejects(
            () => authService.login({ identificador: 'test@starlife.pe', password: 'otraClave' }),
            (err) => err.statusCode === 401 && err.message === 'Credenciales inválidas. Verifique su correo/celular y contraseña.'
        );
        assert.equal(compareCalls.length, 3);
    });

    it('registerB2BClient conserva D\'Onofrio, genera TMP-* sin falsificar RUC y mapea P2002 a 409', async (t) => {
        let clienteCreateData = null;
        let usuarioCreateData = null;

        stubProp(t, prisma, 'usuario', { findUnique: async () => null });
        stubProp(t, prisma, 'cliente', { findUnique: async () => null });
        stubProp(t, prisma, 'rol', {
            findUnique: async ({ where }) => {
                assert.equal(where.nombre_rol, 'CLIENTE_B2B');
                return { id_rol: 5, nombre_rol: 'CLIENTE_B2B', descripcion: 'B2B', nivel_acceso: 1 };
            }
        });

        let simularP2002 = false;
        stubProp(t, prisma, '$transaction', async (fn) => {
            if (simularP2002) {
                const err = new Error('Unique constraint failed');
                err.code = 'P2002';
                err.meta = { target: ['email'] };
                throw err;
            }
            const tx = {
                usuario: {
                    create: async ({ data }) => {
                        usuarioCreateData = data;
                        return {
                            id_usuario: 99,
                            id_rol: data.id_rol,
                            email: data.email,
                            telefono: data.telefono,
                            nombre_completo: data.nombre_completo,
                            estado_activo: true,
                            fecha_registro: new Date(),
                            fecha_actualizacion: new Date()
                        };
                    }
                },
                cliente: {
                    create: async ({ data }) => {
                        clienteCreateData = data;
                        return {
                            id_cliente: 55,
                            ...data,
                            fecha_registro: new Date(),
                            fecha_actualizacion: new Date()
                        };
                    }
                },
                direccion_entrega: {
                    create: async ({ data }) => ({ id_direccion: 10, id_cliente: 55, ...data })
                },
                sesion_usuario: {
                    create: async ({ data }) => ({ id_sesion: 2n, ...data })
                }
            };
            return fn(tx);
        });

        const res = await authService.registerB2BClient({
            nombre_completo: "Bodega D'Onofrio",
            razon_social: 'Distribuidora "El Sol" S.A.C.',
            email: 'donofrio@starlife.pe',
            password: 'Password1'
        });

        assert.equal(usuarioCreateData.nombre_completo, "Bodega D'Onofrio");
        assert.equal(clienteCreateData.razon_social, 'Distribuidora "El Sol" S.A.C.');
        assert.equal(clienteCreateData.tipo_documento, 'DNI');
        assert.match(clienteCreateData.numero_documento, /^TMP-[0-9A-F]{10}$/);
        assert.equal('password_hash' in res.usuario, false);
        assert.deepEqual(res.usuario.cliente.direccion_entrega, []);

        // Rechaza correo desechable con validarCorreoReal activo
        await assert.rejects(
            () => authService.registerB2BClient({
                nombre_completo: 'Test Temporal',
                email: 'prueba@yopmail.com',
                password: 'Password1'
            }),
            (err) => err.statusCode === 400
        );

        // Concurrencia P2002 -> 409
        simularP2002 = true;
        await assert.rejects(
            () => authService.registerB2BClient({
                nombre_completo: 'Bodega Concurrente',
                email: 'concurrente@starlife.pe',
                password: 'Password1'
            }),
            (err) => err.statusCode === 409
        );
    });

    it('loginWithGoogle valida access_token con tokeninfo (aud/azp), asigna CLIENTE_B2B y unifica formato', async (t) => {
        const prevClientId = process.env.GOOGLE_CLIENT_ID;
        process.env.GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';
        t.after(() => {
            if (prevClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
            else process.env.GOOGLE_CLIENT_ID = prevClientId;
        });

        let audienciaMock = 'otra-app.apps.googleusercontent.com';
        stubProp(t, globalThis, 'fetch', async (url) => {
            if (String(url).includes('/tokeninfo')) {
                return {
                    ok: true,
                    json: async () => ({
                        aud: audienciaMock,
                        azp: audienciaMock,
                        email: 'bodega.google@gmail.com',
                        email_verified: 'true',
                        expires_in: '3500'
                    })
                };
            }
            if (String(url).includes('/userinfo')) {
                return {
                    ok: true,
                    json: async () => ({
                        email: 'bodega.google@gmail.com',
                        email_verified: true,
                        name: "Bodega D'Onofrio Google",
                        picture: 'https://lh3.googleusercontent.com/avatar.png'
                    })
                };
            }
            throw new Error(`Unexpected fetch URL: ${url}`);
        });

        // 1. Token perteneciente a otra app -> 401
        await assert.rejects(
            () => authService.loginWithGoogle({ access_token: 'ya29.foreign' }),
            (err) => err.statusCode === 401
        );

        // 2. Token válido -> crea usuario con CLIENTE_B2B y TMP-* y formato unificado
        audienciaMock = 'test-client-id.apps.googleusercontent.com';
        let rolConsultado = null;
        let createPayload = null;

        stubProp(t, prisma, 'usuario', { findFirst: async () => null });
        stubProp(t, prisma, 'rol', {
            findUnique: async ({ where }) => {
                rolConsultado = where.nombre_rol;
                return { id_rol: 5, nombre_rol: 'CLIENTE_B2B', descripcion: 'B2B', nivel_acceso: 1 };
            }
        });

        stubProp(t, prisma, '$transaction', async (fn) => {
            const tx = {
                usuario: {
                    create: async ({ data }) => {
                        createPayload = data;
                        return {
                            id_usuario: 120,
                            id_rol: 5,
                            email: data.email,
                            telefono: null,
                            nombre_completo: data.nombre_completo,
                            estado_activo: true,
                            ultimo_login: data.ultimo_login ?? new Date(),
                            fecha_registro: new Date(),
                            fecha_actualizacion: new Date(),
                            rol: { id_rol: 5, nombre_rol: 'CLIENTE_B2B', descripcion: 'B2B', nivel_acceso: 1 },
                            cliente: {
                                id_cliente: 88,
                                id_usuario: 120,
                                ...data.cliente.create,
                                fecha_registro: new Date(),
                                fecha_actualizacion: new Date(),
                                direccion_entrega: []
                            }
                        };
                    }
                },
                sesion_usuario: {
                    create: async ({ data }) => ({ id_sesion: 3n, ...data })
                }
            };
            return fn(tx);
        });

        const res = await authService.loginWithGoogle({ access_token: 'ya29.valid' });

        assert.equal(rolConsultado, 'CLIENTE_B2B');
        assert.equal(createPayload.nombre_completo, "Bodega D'Onofrio Google");
        assert.equal(createPayload.cliente.create.tipo_documento, 'DNI');
        assert.match(createPayload.cliente.create.numero_documento, /^TMP-[0-9A-F]{10}$/);
        assert.equal('password_hash' in res.usuario, false);
        assert.equal(res.usuario.rol.nombre_rol, 'CLIENTE_B2B');
        assert.equal(res.usuario.cliente.saldo_envases_custodia, 0);
        assert.deepEqual(res.usuario.cliente.direccion_entrega, []);
        assert.equal('direccion_principal' in res.usuario.cliente, false);
        assert.equal(res.usuario.picture, 'https://lh3.googleusercontent.com/avatar.png');
    });
});
