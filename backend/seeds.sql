-- ====================================================================
-- SISTEMA DE GESTIÓN STARLIFE S.A.C.
-- Script de Datos Maestros e Iniciales (seeds.sql)
-- Adaptado con contraseñas fáciles por rol y stock inicial 100% vacíos
-- ====================================================================

-- 1. ROLES DEL SISTEMA (RBAC)
INSERT INTO rol (id_rol, nombre_rol, descripcion, nivel_acceso) VALUES
(1, 'ADMINISTRADOR', 'Control total y reportes gerenciales de StarLife', 5),
(2, 'SUPERVISOR_PLANTA', 'Control de producción, inventario y balance de bidones', 4),
(3, 'CAJERO', 'Apertura/cierre de turnos de caja y validación de pagos', 3),
(4, 'CHOFER', 'Módulo de reparto móvil y entregas en ruta', 2),
(5, 'CLIENTE_B2B', 'Portal corporativo para emisión de pedidos y canje 1x1', 1)
ON CONFLICT (nombre_rol) DO UPDATE 
SET descripcion = EXCLUDED.descripcion, nivel_acceso = EXCLUDED.nivel_acceso;

-- Ajustar la secuencia de roles para futuros inserts
SELECT setval('rol_id_rol_seq', (SELECT MAX(id_rol) FROM rol));

-- 2. USUARIOS INICIALES CON CONTRASEÑA FÁCIL POR ROL
-- Todas las contraseñas se encriptan con el algoritmo nativo Bcrypt (pgcrypto)
INSERT INTO usuario (id_rol, email, telefono, password_hash, nombre_completo, estado_activo) VALUES
-- 1. Administrador (Clave: admin123)
(1, 'admin@starlife.pe', '943000001', crypt('admin123', gen_salt('bf', 10)), 'Administrador General', true),

-- 2. Supervisor de Planta (Clave: planta123)
(2, 'planta@starlife.pe', '943000004', crypt('planta123', gen_salt('bf', 10)), 'Supervisor de Planta y Llenado', true),

-- 3. Encargado de Caja (Clave: caja123)
(3, 'caja@starlife.pe', '943000002', crypt('caja123', gen_salt('bf', 10)), 'Operador de Caja y Planta', true),

-- 4. Repartidor / Chofer (Clave: chofer123)
(4, 'chofer@starlife.pe', '943000003', crypt('chofer123', gen_salt('bf', 10)), 'Chofer de Reparto Móvil', true),

-- 5. Cliente B2B Demo (Clave: cliente123)
(5, 'cliente@starlife.pe', '943000000', crypt('cliente123', gen_salt('bf', 10)), 'Bodega San Martín (Juan Pérez)', true)
ON CONFLICT (email) DO NOTHING;

-- 3. PERFIL COMERCIAL DEL CLIENTE B2B DEMO
INSERT INTO cliente (id_usuario, tipo_documento, numero_documento, razon_social, contacto_encargado, saldo_envases_custodia)
SELECT 
    u.id_usuario,
    'RUC',
    '20608912345',
    'BODEGA SAN MARTÍN S.A.C.',
    'Juan Carlos Pérez',
    0 -- Inicia en 0 porque todos los 69 bidones están en planta
FROM usuario u
WHERE u.email = 'cliente@starlife.pe'
ON CONFLICT (id_usuario) DO NOTHING;

-- Dirección de entrega del cliente demo en Chimbote
INSERT INTO direccion_entrega (id_cliente, direccion_texto, referencia, distrito, es_principal)
SELECT 
    c.id_cliente,
    'Av. José Pardo 450, Centro',
    'A media cuadra del Mercado Central',
    'Chimbote',
    true
FROM cliente c
JOIN usuario u ON c.id_usuario = u.id_usuario
WHERE u.email = 'cliente@starlife.pe'
ON CONFLICT DO NOTHING;

-- 4. CATÁLOGO COMERCIAL DE PRODUCTOS
-- Regla de Negocio: ÚNICAMENTE 2 ÍTEMS (Bidón con agua purificada y Bidón vacío)
INSERT INTO producto (codigo_producto, nombre_producto, descripcion, precio_base_b2b, es_retornable, estado_activo) VALUES
-- 1. Bidón con Agua Purificada (Líquido + canje de envase 1x1)
('BID-20L-PUR', 'Bidón 20L Agua Purificada StarLife', 'Agua de mesa purificada mediante triple filtración, ósmosis inversa, luz ultravioleta y ozono.', 12.00, true, true),

-- 2. Bidón Vacío de Policarbonato (Para compra de envase nuevo sin canje)
('ENV-20L-VACIO', 'Bidón 20L Vacío Policarbonato', 'Envase retornable de alta resistencia con asa ergonómica (venta de envase físico).', 25.00, false, true)
ON CONFLICT (codigo_producto) DO UPDATE
SET precio_base_b2b = EXCLUDED.precio_base_b2b,
    nombre_producto = EXCLUDED.nombre_producto,
    descripcion = EXCLUDED.descripcion;

-- 5. VEHÍCULO DE REPARTO
-- Capacidad real de la camioneta: 40 bidones
INSERT INTO vehiculo (placa_rodaje, marca_modelo, capacidad_bidones, estado_operativo) VALUES
('H1-902', 'Camioneta de Reparto StarLife', 40, 'Disponible')
ON CONFLICT (placa_rodaje) DO UPDATE
SET capacidad_bidones = EXCLUDED.capacidad_bidones;

-- 6. BALANCE PATRIMONIAL INICIAL DE BIDONES
-- Regla: TODOS LOS 100 BIDONES DE LA PLANTA ESTÁN VACÍOS
-- 0 Llenos + 100 Vacíos en planta + 0 en clientes + 0 mermas = 100 Total
INSERT INTO inventario_bidon (stock_llenos_planta, stock_vacios_planta, stock_clientes_custodia, stock_mermas_bajas, total_parque_empresa)
VALUES (0, 100, 0, 0, 100);
