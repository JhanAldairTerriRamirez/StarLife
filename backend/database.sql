-- ====================================================================
-- SISTEMA DE GESTIÓN STARLIFE S.A.C.
-- Script DDL para PostgreSQL 15+ / Supabase (Versión Corregida y Auditada)
-- Estructura: 18 Tablas Normalizadas (3FN), Restricciones e Índices
-- ====================================================================

-- Habilitar extensión pgcrypto para funciones criptográficas
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Limpieza preventiva de tablas previas (en orden inverso de dependencia)
DROP TABLE IF EXISTS movimiento_inventario CASCADE;
DROP TABLE IF EXISTS cuadre_diario_inventario CASCADE;
DROP TABLE IF EXISTS inventario_bidon CASCADE;
DROP TABLE IF EXISTS registro_merma CASCADE;
DROP TABLE IF EXISTS parada_ruta CASCADE;
DROP TABLE IF EXISTS hoja_ruta CASCADE;
DROP TABLE IF EXISTS vehiculo CASCADE;
DROP TABLE IF EXISTS pago CASCADE;
DROP TABLE IF EXISTS gasto_operativo CASCADE;
DROP TABLE IF EXISTS caja_turno CASCADE;
DROP TABLE IF EXISTS intercambio_envases CASCADE;
DROP TABLE IF EXISTS detalle_pedido CASCADE;
DROP TABLE IF EXISTS pedido CASCADE;
DROP TABLE IF EXISTS producto CASCADE;
DROP TABLE IF EXISTS direccion_entrega CASCADE;
DROP TABLE IF EXISTS cliente CASCADE;
DROP TABLE IF EXISTS usuario CASCADE;
DROP TABLE IF EXISTS rol CASCADE;

-- ====================================================================
-- MÓDULO 1: SEGURIDAD, AUTENTICACIÓN Y ROLES DE ACCESO
-- ====================================================================

-- 1.1 Tabla: ROL
CREATE TABLE rol (
    id_rol SERIAL PRIMARY KEY,
    nombre_rol VARCHAR(50) NOT NULL UNIQUE,
    descripcion VARCHAR(150),
    nivel_acceso INTEGER NOT NULL DEFAULT 1
);

-- 1.2 Tabla: USUARIO (Soporta Login/Registro por Email o Celular)
CREATE TABLE usuario (
    id_usuario SERIAL PRIMARY KEY,
    id_rol INTEGER NOT NULL,
    email VARCHAR(100) UNIQUE,
    telefono VARCHAR(20) UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    nombre_completo VARCHAR(100) NOT NULL,
    estado_activo BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_registro TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_usuario_rol 
        FOREIGN KEY (id_rol) REFERENCES rol(id_rol) 
        ON UPDATE CASCADE ON DELETE RESTRICT,

    -- Exige obligatoriamente al menos correo o celular para autenticación
    CONSTRAINT chk_usuario_contacto 
        CHECK (email IS NOT NULL OR telefono IS NOT NULL)
);

-- ====================================================================
-- MÓDULO 2: GESTIÓN COMERCIAL, CLIENTES B2B Y VENTAS
-- ====================================================================

-- 2.1 Tabla: CLIENTE
CREATE TABLE cliente (
    id_cliente SERIAL PRIMARY KEY,
    id_usuario INTEGER NOT NULL UNIQUE,
    tipo_documento VARCHAR(10) NOT NULL DEFAULT 'RUC',
    numero_documento VARCHAR(15) NOT NULL UNIQUE,
    razon_social VARCHAR(120) NOT NULL,
    contacto_encargado VARCHAR(80) NOT NULL,
    saldo_envases_custodia INTEGER NOT NULL DEFAULT 0,
    fecha_registro TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_cliente_usuario 
        FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) 
        ON UPDATE CASCADE ON DELETE RESTRICT,

    CONSTRAINT chk_tipo_documento 
        CHECK (tipo_documento IN ('RUC', 'DNI')),

    CONSTRAINT chk_saldo_custodia 
        CHECK (saldo_envases_custodia >= 0)
);

-- 2.2 Tabla: DIRECCION_ENTREGA
CREATE TABLE direccion_entrega (
    id_direccion SERIAL PRIMARY KEY,
    id_cliente INTEGER NOT NULL,
    direccion_texto VARCHAR(200) NOT NULL,
    referencia VARCHAR(150),
    distrito VARCHAR(50) NOT NULL,
    coordenadas_gps VARCHAR(60),
    es_principal BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_registro TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_direccion_cliente 
        FOREIGN KEY (id_cliente) REFERENCES cliente(id_cliente) 
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- 2.3 Tabla: PRODUCTO
CREATE TABLE producto (
    id_producto SERIAL PRIMARY KEY,
    codigo_producto VARCHAR(20) NOT NULL UNIQUE,
    nombre_producto VARCHAR(100) NOT NULL,
    descripcion VARCHAR(200),
    precio_base_b2b DECIMAL(10, 2) NOT NULL,
    es_retornable BOOLEAN NOT NULL DEFAULT TRUE,
    estado_activo BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_precio_producto 
        CHECK (precio_base_b2b > 0)
);

-- 2.4 Tabla: PEDIDO
CREATE TABLE pedido (
    id_pedido SERIAL PRIMARY KEY,
    codigo_pedido VARCHAR(20) NOT NULL UNIQUE,
    id_cliente INTEGER NOT NULL,
    id_direccion INTEGER NOT NULL,
    fecha_emision TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_programada DATE NOT NULL,
    turno_entrega VARCHAR(30) NOT NULL,
    monto_total DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    estado_pedido VARCHAR(30) NOT NULL DEFAULT 'Pendiente',
    observaciones VARCHAR(200),
    fecha_actualizacion TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_pedido_cliente 
        FOREIGN KEY (id_cliente) REFERENCES cliente(id_cliente) 
        ON UPDATE CASCADE ON DELETE RESTRICT,

    CONSTRAINT fk_pedido_direccion 
        FOREIGN KEY (id_direccion) REFERENCES direccion_entrega(id_direccion) 
        ON UPDATE CASCADE ON DELETE RESTRICT,

    CONSTRAINT chk_monto_total 
        CHECK (monto_total >= 0),

    CONSTRAINT chk_estado_pedido 
        CHECK (estado_pedido IN ('Pendiente', 'Aprobado', 'En Ruta', 'Entregado', 'Cancelado'))
);

-- 2.5 Tabla: DETALLE_PEDIDO (CORREGIDO: Permite venta de accesorios individuales y subtotal autocalculado)
CREATE TABLE detalle_pedido (
    id_detalle SERIAL PRIMARY KEY,
    id_pedido INTEGER NOT NULL,
    id_producto INTEGER NOT NULL,
    cantidad INTEGER NOT NULL,
    precio_unitario DECIMAL(10, 2) NOT NULL,
    subtotal DECIMAL(10, 2) GENERATED ALWAYS AS (cantidad * precio_unitario) STORED,

    CONSTRAINT fk_detalle_pedido 
        FOREIGN KEY (id_pedido) REFERENCES pedido(id_pedido) 
        ON UPDATE CASCADE ON DELETE CASCADE,

    CONSTRAINT fk_detalle_producto 
        FOREIGN KEY (id_producto) REFERENCES producto(id_producto) 
        ON UPDATE CASCADE ON DELETE RESTRICT,

    -- Validación de ítem individual (permite comprar 1 dispensador o 1 accesorio)
    CONSTRAINT chk_cantidad_positiva 
        CHECK (cantidad > 0),

    CONSTRAINT chk_precio_unitario 
        CHECK (precio_unitario > 0),

    -- Evita duplicar el mismo producto en una misma orden
    CONSTRAINT uq_pedido_producto 
        UNIQUE (id_pedido, id_producto)
);

-- 2.6 Tabla: INTERCAMBIO_ENVASES (Control de canje 1x1)
CREATE TABLE intercambio_envases (
    id_intercambio SERIAL PRIMARY KEY,
    id_pedido INTEGER NOT NULL UNIQUE,
    bidones_entregados_llenos INTEGER NOT NULL,
    bidones_recibidos_vacios INTEGER NOT NULL DEFAULT 0,
    bidones_nuevos_comprados INTEGER NOT NULL DEFAULT 0,
    diferencia_canje INTEGER NOT NULL,
    fecha_registro TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_intercambio_pedido 
        FOREIGN KEY (id_pedido) REFERENCES pedido(id_pedido) 
        ON UPDATE CASCADE ON DELETE CASCADE,

    CONSTRAINT chk_llenos_entregados 
        CHECK (bidones_entregados_llenos >= 0),

    CONSTRAINT chk_vacios_recibidos 
        CHECK (bidones_recibidos_vacios >= 0),

    CONSTRAINT chk_nuevos_comprados 
        CHECK (bidones_nuevos_comprados >= 0)
);

-- ====================================================================
-- MÓDULO 3: GESTIÓN FINANCIERA, CAJA Y LIQUIDACIÓN
-- ====================================================================

-- 3.1 Tabla: CAJA_TURNO
CREATE TABLE caja_turno (
    id_caja_turno SERIAL PRIMARY KEY,
    id_usuario_cajero INTEGER NOT NULL,
    fecha_apertura TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    turno VARCHAR(20) NOT NULL,
    monto_apertura DECIMAL(10, 2) NOT NULL DEFAULT 100.00,
    total_efectivo_caja DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    total_digital_validado DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    monto_cierre_real DECIMAL(10, 2),
    fecha_cierre TIMESTAMPTZ,
    estado_caja VARCHAR(20) NOT NULL DEFAULT 'Abierta',

    CONSTRAINT fk_caja_usuario 
        FOREIGN KEY (id_usuario_cajero) REFERENCES usuario(id_usuario) 
        ON UPDATE CASCADE ON DELETE RESTRICT,

    CONSTRAINT chk_caja_turno 
        CHECK (turno IN ('Mañana', 'Tarde')),

    CONSTRAINT chk_estado_caja 
        CHECK (estado_caja IN ('Abierta', 'Cerrada', 'Cuadrada', 'Descuadrada')),

    CONSTRAINT chk_monto_apertura 
        CHECK (monto_apertura >= 0)
);

-- 3.2 Tabla: GASTO_OPERATIVO
CREATE TABLE gasto_operativo (
    id_gasto SERIAL PRIMARY KEY,
    id_caja_turno INTEGER NOT NULL,
    categoria_gasto VARCHAR(50) NOT NULL,
    descripcion_motivo VARCHAR(200) NOT NULL,
    monto_gasto DECIMAL(10, 2) NOT NULL,
    fecha_registro TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_gasto_caja 
        FOREIGN KEY (id_caja_turno) REFERENCES caja_turno(id_caja_turno) 
        ON UPDATE CASCADE ON DELETE RESTRICT,

    CONSTRAINT chk_monto_gasto 
        CHECK (monto_gasto > 0)
);

-- 3.3 Tabla: PAGO (CORREGIDO: Permite creación pendiente por clientes B2B sin validador asignado inicialmente)
CREATE TABLE pago (
    id_pago SERIAL PRIMARY KEY,
    id_pedido INTEGER NOT NULL,
    id_caja_turno INTEGER,
    id_usuario_validador INTEGER, -- NULL al momento que el cliente sube su voucher
    monto_pagado DECIMAL(10, 2) NOT NULL,
    metodo_pago VARCHAR(30) NOT NULL,
    codigo_operacion VARCHAR(50),
    voucher_url VARCHAR(255),
    estado_pago VARCHAR(30) NOT NULL DEFAULT 'Pendiente',
    fecha_pago TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_pago_pedido 
        FOREIGN KEY (id_pedido) REFERENCES pedido(id_pedido) 
        ON UPDATE CASCADE ON DELETE RESTRICT,

    CONSTRAINT fk_pago_caja 
        FOREIGN KEY (id_caja_turno) REFERENCES caja_turno(id_caja_turno) 
        ON UPDATE CASCADE ON DELETE SET NULL,

    CONSTRAINT fk_pago_validador 
        FOREIGN KEY (id_usuario_validador) REFERENCES usuario(id_usuario) 
        ON UPDATE CASCADE ON DELETE RESTRICT,

    CONSTRAINT chk_monto_pagado 
        CHECK (monto_pagado > 0),

    CONSTRAINT chk_metodo_pago 
        CHECK (metodo_pago IN ('Efectivo', 'Yape', 'Plin', 'Transferencia BCP', 'Transferencia Interbank', 'Crédito')),

    CONSTRAINT chk_estado_pago 
        CHECK (estado_pago IN ('Pendiente', 'Validado', 'Observado', 'Rechazado')),

    -- Restricción Condicional: Exige validador únicamente cuando el pago es formalmente Validado
    CONSTRAINT chk_validador_requerido 
        CHECK (
            (estado_pago = 'Validado' AND id_usuario_validador IS NOT NULL) OR
            (estado_pago IN ('Pendiente', 'Observado', 'Rechazado'))
        )
);

-- ====================================================================
-- MÓDULO 4: LOGÍSTICA, RUTAS Y TRANSPORTE
-- ====================================================================

-- 4.1 Tabla: VEHICULO
CREATE TABLE vehiculo (
    id_vehiculo SERIAL PRIMARY KEY,
    placa_rodaje VARCHAR(15) NOT NULL UNIQUE,
    marca_modelo VARCHAR(60) NOT NULL,
    capacidad_bidones INTEGER NOT NULL,
    estado_operativo VARCHAR(25) NOT NULL DEFAULT 'Disponible',

    CONSTRAINT chk_capacidad_vehiculo 
        CHECK (capacidad_bidones > 0),

    CONSTRAINT chk_estado_vehiculo 
        CHECK (estado_operativo IN ('Disponible', 'En Ruta', 'En Mantenimiento', 'Fuera de Servicio'))
);

-- 4.2 Tabla: HOJA_RUTA
CREATE TABLE hoja_ruta (
    id_hoja_ruta SERIAL PRIMARY KEY,
    codigo_ruta VARCHAR(20) NOT NULL UNIQUE,
    id_vehiculo INTEGER NOT NULL,
    id_usuario_chofer INTEGER NOT NULL,
    fecha_despacho DATE NOT NULL,
    turno_despacho VARCHAR(20) NOT NULL,
    bidones_cargados_salida INTEGER NOT NULL,
    bidones_retornados_vacios INTEGER NOT NULL DEFAULT 0,
    total_efectivo_rendido DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    estado_ruta VARCHAR(25) NOT NULL DEFAULT 'Planificada',
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_hoja_vehiculo 
        FOREIGN KEY (id_vehiculo) REFERENCES vehiculo(id_vehiculo) 
        ON UPDATE CASCADE ON DELETE RESTRICT,

    CONSTRAINT fk_hoja_chofer 
        FOREIGN KEY (id_usuario_chofer) REFERENCES usuario(id_usuario) 
        ON UPDATE CASCADE ON DELETE RESTRICT,

    CONSTRAINT chk_turno_despacho 
        CHECK (turno_despacho IN ('Mañana', 'Tarde')),

    CONSTRAINT chk_bidones_salida 
        CHECK (bidones_cargados_salida >= 0),

    CONSTRAINT chk_bidones_retorno 
        CHECK (bidones_retornados_vacios >= 0),

    CONSTRAINT chk_efectivo_rendido 
        CHECK (total_efectivo_rendido >= 0),

    CONSTRAINT chk_estado_ruta 
        CHECK (estado_ruta IN ('Planificada', 'En Despacho', 'Completada', 'Liquidada'))
);

-- 4.3 Tabla: PARADA_RUTA
CREATE TABLE parada_ruta (
    id_parada SERIAL PRIMARY KEY,
    id_hoja_ruta INTEGER NOT NULL,
    id_pedido INTEGER NOT NULL,
    numero_orden_visita INTEGER NOT NULL,
    hora_estimada_llegada TIME,
    hora_visita_real TIME,
    estado_visita VARCHAR(25) NOT NULL DEFAULT 'Pendiente',
    cobranza_realizada DECIMAL(10, 2) NOT NULL DEFAULT 0.00,

    CONSTRAINT fk_parada_hoja 
        FOREIGN KEY (id_hoja_ruta) REFERENCES hoja_ruta(id_hoja_ruta) 
        ON UPDATE CASCADE ON DELETE CASCADE,

    CONSTRAINT fk_parada_pedido 
        FOREIGN KEY (id_pedido) REFERENCES pedido(id_pedido) 
        ON UPDATE CASCADE ON DELETE RESTRICT,

    CONSTRAINT chk_orden_visita 
        CHECK (numero_orden_visita >= 1),

    CONSTRAINT chk_cobranza_parada 
        CHECK (cobranza_realizada >= 0),

    CONSTRAINT chk_estado_visita 
        CHECK (estado_visita IN ('Pendiente', 'Visitado y Entregado', 'Cliente Ausente', 'Reprogramado', 'Cancelado'))
);

-- 4.4 Tabla: REGISTRO_MERMA (CORREGIDO: Permite registrar mermas tanto en planta como en ruta)
CREATE TABLE registro_merma (
    id_merma SERIAL PRIMARY KEY,
    id_parada INTEGER, -- NULL para mermas detectadas dentro de planta
    origen_merma VARCHAR(30) NOT NULL DEFAULT 'Ruta Reparto',
    cantidad_deteriorada INTEGER NOT NULL,
    tipo_falla_rotura VARCHAR(50) NOT NULL,
    motivo_baja VARCHAR(150) NOT NULL,
    fecha_registro TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_merma_parada 
        FOREIGN KEY (id_parada) REFERENCES parada_ruta(id_parada) 
        ON UPDATE CASCADE ON DELETE SET NULL,

    CONSTRAINT chk_origen_merma 
        CHECK (origen_merma IN ('Ruta Reparto', 'Lavado Planta', 'Llenado Producción', 'Almacén')),

    CONSTRAINT chk_cantidad_merma 
        CHECK (cantidad_deteriorada > 0),

    CONSTRAINT chk_falla_rotura 
        CHECK (tipo_falla_rotura IN (
            'Fisura Cuerpo', 
            'Golpe Base', 
            'Rotura Boca/Asa', 
            'Contaminación Química/Olor', 
            'Desgaste Térmico/Luz'
        ))
);

-- ====================================================================
-- MÓDULO 5: CONTROL DE INVENTARIO, PLANTA Y AUDITORÍA DE ENVASES
-- ====================================================================

-- 5.1 Tabla: INVENTARIO_BIDON (Balance permanente del parque de envases)
CREATE TABLE inventario_bidon (
    id_inventario SERIAL PRIMARY KEY,
    stock_llenos_planta INTEGER NOT NULL,
    stock_vacios_planta INTEGER NOT NULL,
    stock_clientes_custodia INTEGER NOT NULL,
    stock_mermas_bajas INTEGER NOT NULL DEFAULT 0,
    total_parque_empresa INTEGER NOT NULL DEFAULT 69,
    fecha_balance TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_stock_llenos CHECK (stock_llenos_planta >= 0),
    CONSTRAINT chk_stock_vacios CHECK (stock_vacios_planta >= 0),
    CONSTRAINT chk_stock_custodia CHECK (stock_clientes_custodia >= 0),
    CONSTRAINT chk_stock_mermas CHECK (stock_mermas_bajas >= 0),

    -- Regla de Balance StarLife: La suma de todas las ubicaciones debe cuadrar exactamente con el total del parque
    CONSTRAINT chk_balance_parque_total 
        CHECK (stock_llenos_planta + stock_vacios_planta + stock_clientes_custodia + stock_mermas_bajas = total_parque_empresa)
);

-- 5.2 Tabla: CUADRE_DIARIO_INVENTARIO
CREATE TABLE cuadre_diario_inventario (
    id_cuadre_inv SERIAL PRIMARY KEY,
    id_usuario_auditor INTEGER NOT NULL,
    fecha_auditoria TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    turno_auditoria VARCHAR(20) NOT NULL,
    conteo_fisico_total INTEGER NOT NULL,
    saldo_teorico_esperado INTEGER NOT NULL,
    diferencia_balance INTEGER NOT NULL,
    resultado_evaluacion VARCHAR(30) NOT NULL,
    motivo_descuadre VARCHAR(100),

    CONSTRAINT fk_cuadre_auditor 
        FOREIGN KEY (id_usuario_auditor) REFERENCES usuario(id_usuario) 
        ON UPDATE CASCADE ON DELETE RESTRICT,

    CONSTRAINT chk_turno_auditoria 
        CHECK (turno_auditoria IN ('Cierre Mañana', 'Cierre Diario/Noche')),

    CONSTRAINT chk_resultado_auditoria 
        CHECK (resultado_evaluacion IN ('Cuadrado Exacto', 'Faltante de Envases', 'Sobrante no Registrado'))
);

-- 5.3 Tabla: MOVIMIENTO_INVENTARIO (Kardex físico de envases)
CREATE TABLE movimiento_inventario (
    id_movimiento SERIAL PRIMARY KEY,
    id_inventario INTEGER NOT NULL,
    tipo_movimiento VARCHAR(40) NOT NULL,
    cantidad_bidones INTEGER NOT NULL,
    origen_ubicacion VARCHAR(50) NOT NULL,
    destino_ubicacion VARCHAR(50) NOT NULL,
    fecha_movimiento TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_movimiento_inventario 
        FOREIGN KEY (id_inventario) REFERENCES inventario_bidon(id_inventario) 
        ON UPDATE CASCADE ON DELETE RESTRICT,

    CONSTRAINT chk_cantidad_movimiento 
        CHECK (cantidad_bidones > 0),

    CONSTRAINT chk_tipo_movimiento 
        CHECK (tipo_movimiento IN (
            'Ingreso por Llenado/Producción',
            'Salida a Ruta de Despacho',
            'Retorno de Vacíos desde Ruta',
            'Baja Definitiva por Merma',
            'Compra y Alta de Bidones Nuevos'
        ))
);

-- ====================================================================
-- ÍNDICES DE RENDIMIENTO (Performance Indexes para acelerar JOINs)
-- ====================================================================

-- Índices de autenticación rápida por Correo o Teléfono
CREATE INDEX idx_usuario_email ON usuario(email);
CREATE INDEX idx_usuario_telefono ON usuario(telefono);
CREATE INDEX idx_usuario_rol ON usuario(id_rol);

-- Índices comerciales
CREATE INDEX idx_cliente_usuario ON cliente(id_usuario);
CREATE INDEX idx_cliente_documento ON cliente(numero_documento);
CREATE INDEX idx_direccion_cliente ON direccion_entrega(id_cliente);
CREATE INDEX idx_producto_codigo ON producto(codigo_producto);

-- Índices de pedidos y detalles
CREATE INDEX idx_pedido_cliente ON pedido(id_cliente);
CREATE INDEX idx_pedido_direccion ON pedido(id_direccion);
CREATE INDEX idx_pedido_fecha ON pedido(fecha_programada);
CREATE INDEX idx_pedido_estado ON pedido(estado_pedido);
CREATE INDEX idx_detalle_pedido ON detalle_pedido(id_pedido);
CREATE INDEX idx_detalle_producto ON detalle_pedido(id_producto);
CREATE INDEX idx_intercambio_pedido ON intercambio_envases(id_pedido);

-- Índices financieros y de caja
CREATE INDEX idx_caja_cajero ON caja_turno(id_usuario_cajero);
CREATE INDEX idx_gasto_caja ON gasto_operativo(id_caja_turno);
CREATE INDEX idx_pago_pedido ON pago(id_pedido);
CREATE INDEX idx_pago_caja ON pago(id_caja_turno);
CREATE INDEX idx_pago_validador ON pago(id_usuario_validador);

-- Índices logísticos
CREATE INDEX idx_hoja_vehiculo ON hoja_ruta(id_vehiculo);
CREATE INDEX idx_hoja_chofer ON hoja_ruta(id_usuario_chofer);
CREATE INDEX idx_parada_hoja ON parada_ruta(id_hoja_ruta);
CREATE INDEX idx_parada_pedido ON parada_ruta(id_pedido);
CREATE INDEX idx_merma_parada ON registro_merma(id_parada);

-- Índices de inventario
CREATE INDEX idx_cuadre_auditor ON cuadre_diario_inventario(id_usuario_auditor);
CREATE INDEX idx_movimiento_inv ON movimiento_inventario(id_inventario);
