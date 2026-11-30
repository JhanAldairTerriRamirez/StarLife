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
    diferencia_cierre DECIMAL(10, 2),
    observaciones_cierre VARCHAR(255),

    CONSTRAINT fk_caja_usuario 
        FOREIGN KEY (id_usuario_cajero) REFERENCES usuario(id_usuario) 
        ON UPDATE CASCADE ON DELETE RESTRICT,

    CONSTRAINT chk_caja_turno 
        CHECK (turno IN ('Mañana', 'Tarde')),

    CONSTRAINT chk_estado_caja 
        CHECK (estado_caja IN ('Abierta', 'Cerrada', 'Cuadrada', 'Descuadrada')),

    CONSTRAINT chk_monto_apertura 
        CHECK (monto_apertura >= 0),

    CONSTRAINT chk_caja_cierre_auditable CHECK (
        estado_caja = 'Abierta'
        OR (estado_caja IN ('Cerrada', 'Cuadrada') AND COALESCE(diferencia_cierre, 0.00) = 0.00)
        OR (estado_caja = 'Descuadrada' AND diferencia_cierre IS NOT NULL AND diferencia_cierre <> 0.00
            AND observaciones_cierre IS NOT NULL AND length(btrim(observaciones_cierre)) >= 5)
    )
);

-- 3.2 Tabla: GASTO_OPERATIVO
CREATE TABLE gasto_operativo (
    id_gasto SERIAL PRIMARY KEY,
    id_caja_turno INTEGER NOT NULL,
    categoria_gasto VARCHAR(50) NOT NULL,
    descripcion_motivo VARCHAR(200) NOT NULL,
    monto_gasto DECIMAL(10, 2) NOT NULL,
    fecha_registro TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    anulado BOOLEAN NOT NULL DEFAULT FALSE,
    motivo_anulacion VARCHAR(200),
    fecha_anulacion TIMESTAMPTZ,
    id_usuario_anulador INTEGER,
    request_id VARCHAR(64),

    CONSTRAINT fk_gasto_caja 
        FOREIGN KEY (id_caja_turno) REFERENCES caja_turno(id_caja_turno) 
        ON UPDATE CASCADE ON DELETE RESTRICT,

    CONSTRAINT fk_gasto_anulador
        FOREIGN KEY (id_usuario_anulador) REFERENCES usuario(id_usuario)
        ON UPDATE CASCADE ON DELETE RESTRICT,

    CONSTRAINT chk_monto_gasto 
        CHECK (monto_gasto > 0),

    CONSTRAINT chk_gasto_anulacion_motivo CHECK (
        anulado = FALSE
        OR (motivo_anulacion IS NOT NULL AND length(btrim(motivo_anulacion)) >= 5
            AND fecha_anulacion IS NOT NULL AND id_usuario_anulador IS NOT NULL)
    )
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

-- 4.4 Tabla: REGISTRO_MERMA (CORREGIDO: Permite registrar mermas tanto en planta como en ruta, con trazabilidad y anulación)
CREATE TABLE registro_merma (
    id_merma SERIAL PRIMARY KEY,
    id_parada INTEGER, -- NULL para mermas detectadas dentro de planta
    origen_merma VARCHAR(30) NOT NULL DEFAULT 'Ruta Reparto',
    cantidad_deteriorada INTEGER NOT NULL,
    tipo_falla_rotura VARCHAR(50) NOT NULL,
    motivo_baja VARCHAR(150) NOT NULL,
    fecha_registro TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    stock_origen VARCHAR(20),
    tipo_contenido VARCHAR(10),
    id_usuario_responsable INTEGER,
    id_hoja_ruta INTEGER,
    id_movimiento INTEGER,
    request_id VARCHAR(64),
    estado_merma VARCHAR(20) NOT NULL DEFAULT 'Activa',
    id_usuario_anulador INTEGER,
    stock_destino_anulacion VARCHAR(20),
    id_movimiento_anulacion INTEGER,
    motivo_anulacion VARCHAR(200),
    fecha_anulacion TIMESTAMPTZ,

    CONSTRAINT fk_merma_parada 
        FOREIGN KEY (id_parada) REFERENCES parada_ruta(id_parada) 
        ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT fk_merma_responsable
        FOREIGN KEY (id_usuario_responsable) REFERENCES usuario(id_usuario)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_merma_hoja_ruta
        FOREIGN KEY (id_hoja_ruta) REFERENCES hoja_ruta(id_hoja_ruta)
        ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT fk_merma_anulador
        FOREIGN KEY (id_usuario_anulador) REFERENCES usuario(id_usuario)
        ON UPDATE CASCADE ON DELETE RESTRICT,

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
        )),

    CONSTRAINT chk_merma_stock_origen
        CHECK (stock_origen IS NULL OR stock_origen IN ('Vacíos', 'Llenos', 'En Ruta')),
    CONSTRAINT chk_merma_tipo_contenido
        CHECK (tipo_contenido IS NULL OR tipo_contenido IN ('Lleno', 'Vacío')),
    CONSTRAINT chk_estado_merma
        CHECK (estado_merma IN ('Activa', 'Anulada')),
    CONSTRAINT chk_merma_stock_destino_anulacion
        CHECK (stock_destino_anulacion IS NULL OR stock_destino_anulacion IN ('Vacíos', 'Llenos', 'En Ruta')),
    CONSTRAINT chk_merma_anulacion_auditable CHECK (
        estado_merma = 'Activa'
        OR (id_usuario_anulador IS NOT NULL AND stock_destino_anulacion IS NOT NULL
            AND motivo_anulacion IS NOT NULL AND length(btrim(motivo_anulacion)) >= 5
            AND fecha_anulacion IS NOT NULL)
    )
);

-- ====================================================================
-- MÓDULO 5: CONTROL DE INVENTARIO, PLANTA Y AUDITORÍA DE ENVASES
-- ====================================================================

-- 5.1 Tabla: INVENTARIO_BIDON (Balance permanente de 5 stocks del parque de envases)
CREATE TABLE inventario_bidon (
    id_inventario SERIAL PRIMARY KEY,
    stock_llenos_planta INTEGER NOT NULL,
    stock_vacios_planta INTEGER NOT NULL,
    stock_en_ruta INTEGER NOT NULL DEFAULT 0,
    stock_clientes_custodia INTEGER NOT NULL,
    stock_mermas_bajas INTEGER NOT NULL DEFAULT 0,
    total_parque_empresa INTEGER NOT NULL DEFAULT 69,
    fecha_balance TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_stock_llenos CHECK (stock_llenos_planta >= 0),
    CONSTRAINT chk_stock_vacios CHECK (stock_vacios_planta >= 0),
    CONSTRAINT chk_stock_en_ruta CHECK (stock_en_ruta >= 0),
    CONSTRAINT chk_stock_custodia CHECK (stock_clientes_custodia >= 0),
    CONSTRAINT chk_stock_mermas CHECK (stock_mermas_bajas >= 0),

    -- Regla de Balance StarLife: La suma de las 5 ubicaciones debe cuadrar exactamente con el total del parque
    CONSTRAINT chk_balance_parque_total 
        CHECK (stock_llenos_planta + stock_vacios_planta + stock_en_ruta + stock_clientes_custodia + stock_mermas_bajas = total_parque_empresa)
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
    conteo_fisico_llenos INTEGER,
    conteo_fisico_vacios INTEGER,
    estado_cuadre VARCHAR(25),
    id_usuario_autorizador INTEGER,
    fecha_autorizacion TIMESTAMPTZ,

    CONSTRAINT fk_cuadre_auditor 
        FOREIGN KEY (id_usuario_auditor) REFERENCES usuario(id_usuario) 
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_cuadre_autorizador
        FOREIGN KEY (id_usuario_autorizador) REFERENCES usuario(id_usuario)
        ON UPDATE CASCADE ON DELETE RESTRICT,

    CONSTRAINT chk_turno_auditoria 
        CHECK (turno_auditoria IN ('Cierre Mañana', 'Cierre Diario/Noche')),

    CONSTRAINT chk_resultado_auditoria 
        CHECK (resultado_evaluacion IN ('Cuadrado Exacto', 'Faltante de Envases', 'Sobrante no Registrado')),
    CONSTRAINT chk_estado_cuadre
        CHECK (estado_cuadre IS NULL OR estado_cuadre IN ('Conforme', 'Pendiente', 'Autorizado'))
);

-- 5.3 Tabla: MOVIMIENTO_INVENTARIO (Kardex físico de envases)
CREATE TABLE movimiento_inventario (
    id_movimiento SERIAL PRIMARY KEY,
    id_inventario INTEGER NOT NULL,
    tipo_movimiento VARCHAR(60) NOT NULL,
    cantidad_bidones INTEGER NOT NULL,
    origen_ubicacion VARCHAR(50) NOT NULL,
    destino_ubicacion VARCHAR(50) NOT NULL,
    fecha_movimiento TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_usuario INTEGER,
    id_hoja_ruta INTEGER,
    request_id VARCHAR(64),

    CONSTRAINT fk_movimiento_inventario 
        FOREIGN KEY (id_inventario) REFERENCES inventario_bidon(id_inventario) 
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_movimiento_usuario
        FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_movimiento_hoja_ruta
        FOREIGN KEY (id_hoja_ruta) REFERENCES hoja_ruta(id_hoja_ruta)
        ON UPDATE CASCADE ON DELETE SET NULL,

    CONSTRAINT chk_cantidad_movimiento 
        CHECK (cantidad_bidones > 0),

    CONSTRAINT chk_tipo_movimiento 
        CHECK (tipo_movimiento IN (
            'Ingreso por Llenado/Producción',
            'Salida a Ruta de Despacho',
            'Retorno de Vacíos desde Ruta',
            'Devolución de Llenos desde Ruta',
            'Baja Definitiva por Merma',
            'Compra y Alta de Bidones Nuevos',
            'Ajuste por Venta de Envase Nuevo',
            'Corrección/Anulación de Merma',
            'Ingreso por Excedente de Cliente en Ruta',
            'Devolución de Excedente a Cliente',
            'Alta por Sobrante Confirmado',
            'Baja por Pérdida',
            'Ajuste de Custodia Clientes'
        ))
);

ALTER TABLE registro_merma
    ADD CONSTRAINT fk_merma_movimiento FOREIGN KEY (id_movimiento) REFERENCES movimiento_inventario(id_movimiento) ON UPDATE CASCADE ON DELETE SET NULL,
    ADD CONSTRAINT fk_merma_movimiento_anulacion FOREIGN KEY (id_movimiento_anulacion) REFERENCES movimiento_inventario(id_movimiento) ON UPDATE CASCADE ON DELETE SET NULL;

-- 5.4 Tabla: LIQUIDACION_RUTA (Auditoría integral de cierre de reparto en Planta)
CREATE TABLE liquidacion_ruta (
    id_liquidacion SERIAL PRIMARY KEY,
    id_hoja_ruta INTEGER NOT NULL UNIQUE,
    id_caja_turno INTEGER NOT NULL,
    id_usuario_cajero INTEGER NOT NULL,
    fecha_liquidacion TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    total_cobranza_esperada DECIMAL(10, 2) NOT NULL,
    total_efectivo_rendido DECIMAL(10, 2) NOT NULL,
    diferencia_efectivo DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    bidones_salida INTEGER NOT NULL,
    bidones_retorno INTEGER NOT NULL,
    diferencia_envases INTEGER NOT NULL DEFAULT 0,
    observaciones VARCHAR(255),
    estado_liquidacion VARCHAR(30) NOT NULL DEFAULT 'Conforme',
    request_id VARCHAR(64),
    llenos_devueltos_esperados INTEGER NOT NULL DEFAULT 0,
    llenos_devueltos INTEGER NOT NULL DEFAULT 0,
    diferencia_llenos INTEGER NOT NULL DEFAULT 0,
    vacios_esperados INTEGER NOT NULL DEFAULT 0,
    diferencia_vacios INTEGER NOT NULL DEFAULT 0,
    mermas_ruta_registradas INTEGER NOT NULL DEFAULT 0,
    mermas_adicionales_liquidacion INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT fk_liq_hoja_ruta FOREIGN KEY (id_hoja_ruta) REFERENCES hoja_ruta(id_hoja_ruta) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_liq_caja_turno FOREIGN KEY (id_caja_turno) REFERENCES caja_turno(id_caja_turno) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_liq_usuario_cajero FOREIGN KEY (id_usuario_cajero) REFERENCES usuario(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_cobranza_esperada_no_negativa CHECK (total_cobranza_esperada >= 0.00),
    CONSTRAINT chk_efectivo_rendido_no_negativo CHECK (total_efectivo_rendido >= 0.00),
    CONSTRAINT chk_diferencia_efectivo_coherente CHECK (diferencia_efectivo = (total_efectivo_rendido - total_cobranza_esperada)),
    CONSTRAINT chk_bidones_salida_no_negativo CHECK (bidones_salida >= 0),
    CONSTRAINT chk_bidones_retorno_no_negativo CHECK (bidones_retorno >= 0),
    CONSTRAINT chk_llenos_devueltos_esp_no_neg CHECK (llenos_devueltos_esperados >= 0),
    CONSTRAINT chk_llenos_devueltos_no_neg CHECK (llenos_devueltos >= 0),
    CONSTRAINT chk_vacios_esp_no_neg CHECK (vacios_esperados >= 0),
    CONSTRAINT chk_mermas_ruta_no_neg CHECK (mermas_ruta_registradas >= 0),
    CONSTRAINT chk_mermas_adic_no_neg CHECK (mermas_adicionales_liquidacion >= 0),
    CONSTRAINT chk_diferencia_llenos_coherente CHECK (diferencia_llenos = (llenos_devueltos - llenos_devueltos_esperados)),
    CONSTRAINT chk_diferencia_vacios_coherente CHECK (diferencia_vacios = (bidones_retorno - vacios_esperados)),
    CONSTRAINT chk_diferencia_envases_coherente CHECK (diferencia_envases = (diferencia_llenos + diferencia_vacios)),
    CONSTRAINT chk_estado_liquidacion CHECK (estado_liquidacion IN ('Conforme', 'Observada', 'Ajustada')),
    CONSTRAINT chk_estado_consistente_con_diferencia CHECK (
        (diferencia_efectivo = 0.00 AND diferencia_llenos = 0 AND diferencia_vacios = 0)
        OR estado_liquidacion IN ('Observada', 'Ajustada')
    ),
    CONSTRAINT chk_observacion_si_descuadre CHECK (
        (diferencia_efectivo = 0.00 AND diferencia_llenos = 0 AND diferencia_vacios = 0)
        OR (observaciones IS NOT NULL AND length(btrim(observaciones)) >= 5)
    )
);

-- 5.5 Tabla: INCIDENCIA_OPERATIVA (Diferencias pendientes de dinero, llenos o vacíos y resolución)
CREATE TABLE incidencia_operativa (
    id_incidencia SERIAL PRIMARY KEY,
    origen VARCHAR(30) NOT NULL,
    id_liquidacion INTEGER REFERENCES liquidacion_ruta(id_liquidacion) ON UPDATE CASCADE ON DELETE RESTRICT,
    id_parada INTEGER REFERENCES parada_ruta(id_parada) ON UPDATE CASCADE ON DELETE RESTRICT,
    id_caja_turno INTEGER REFERENCES caja_turno(id_caja_turno) ON UPDATE CASCADE ON DELETE RESTRICT,
    id_cuadre_inv INTEGER REFERENCES cuadre_diario_inventario(id_cuadre_inv) ON UPDATE CASCADE ON DELETE RESTRICT,
    tipo_diferencia VARCHAR(20) NOT NULL,
    valor_diferencia DECIMAL(10, 2) NOT NULL,
    motivo VARCHAR(255) NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'Pendiente',
    id_usuario_autorizador INTEGER REFERENCES usuario(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT,
    accion_resolucion VARCHAR(50),
    id_movimiento INTEGER REFERENCES movimiento_inventario(id_movimiento) ON UPDATE CASCADE ON DELETE RESTRICT,
    motivo_resolucion VARCHAR(255),
    fecha_registro TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_resolucion TIMESTAMPTZ,

    CONSTRAINT chk_incidencia_origen CHECK (origen IN ('Liquidación Ruta', 'Entrega Ruta', 'Cierre Caja', 'Cuadre Inventario')),
    CONSTRAINT chk_incidencia_tipo CHECK (tipo_diferencia IN ('Dinero', 'Llenos', 'Vacíos')),
    CONSTRAINT chk_incidencia_valor_no_cero CHECK (valor_diferencia <> 0.00),
    CONSTRAINT chk_incidencia_estado CHECK (estado IN ('Pendiente', 'Aprobada', 'Rechazada')),
    CONSTRAINT chk_incidencia_motivo CHECK (length(btrim(motivo)) >= 5),
    CONSTRAINT chk_incidencia_referencia CHECK (
        (origen = 'Liquidación Ruta' AND id_liquidacion IS NOT NULL)
        OR (origen = 'Entrega Ruta' AND id_parada IS NOT NULL)
        OR (origen = 'Cierre Caja' AND id_caja_turno IS NOT NULL)
        OR (origen = 'Cuadre Inventario' AND id_cuadre_inv IS NOT NULL)
    ),
    CONSTRAINT chk_incidencia_accion CHECK (
        accion_resolucion IS NULL OR accion_resolucion IN (
            'Recuperado a Llenos',
            'Recuperado a Vacíos',
            'Baja por Pérdida',
            'Alta a Vacíos',
            'Alta a Llenos',
            'Devolución a Cliente',
            'Conciliado sin Ajuste Stock',
            'Ajuste Dinero'
        )
    ),
    CONSTRAINT chk_incidencia_resolucion CHECK (
        estado = 'Pendiente'
        OR (id_usuario_autorizador IS NOT NULL AND accion_resolucion IS NOT NULL
            AND motivo_resolucion IS NOT NULL AND length(btrim(motivo_resolucion)) >= 5
            AND fecha_resolucion IS NOT NULL)
    )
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
CREATE UNIQUE INDEX uq_una_caja_abierta_global ON caja_turno ((1)) WHERE estado_caja = 'Abierta';
CREATE INDEX idx_gasto_caja ON gasto_operativo(id_caja_turno);
CREATE UNIQUE INDEX uq_gasto_request_id ON gasto_operativo(request_id) WHERE request_id IS NOT NULL;
CREATE INDEX idx_pago_pedido ON pago(id_pedido);
CREATE INDEX idx_pago_caja ON pago(id_caja_turno);
CREATE INDEX idx_pago_validador ON pago(id_usuario_validador);
CREATE UNIQUE INDEX uq_pago_codigo_op_validado ON pago(metodo_pago, lower(btrim(codigo_operacion))) WHERE estado_pago = 'Validado' AND codigo_operacion IS NOT NULL AND btrim(codigo_operacion) <> '';
CREATE INDEX idx_liq_caja_turno ON liquidacion_ruta(id_caja_turno);
CREATE INDEX idx_liq_usuario_cajero ON liquidacion_ruta(id_usuario_cajero);
CREATE INDEX idx_liq_fecha ON liquidacion_ruta(fecha_liquidacion);
CREATE UNIQUE INDEX uq_liquidacion_request_id ON liquidacion_ruta(request_id) WHERE request_id IS NOT NULL;

-- Índices logísticos
CREATE INDEX idx_hoja_vehiculo ON hoja_ruta(id_vehiculo);
CREATE INDEX idx_hoja_chofer ON hoja_ruta(id_usuario_chofer);
CREATE INDEX idx_parada_hoja ON parada_ruta(id_hoja_ruta);
CREATE INDEX idx_parada_pedido ON parada_ruta(id_pedido);
CREATE INDEX idx_merma_parada ON registro_merma(id_parada);
CREATE UNIQUE INDEX uq_merma_request_id ON registro_merma(request_id) WHERE request_id IS NOT NULL;

-- Índices de inventario e incidencias
CREATE INDEX idx_cuadre_auditor ON cuadre_diario_inventario(id_usuario_auditor);
CREATE INDEX idx_movimiento_inv ON movimiento_inventario(id_inventario);
CREATE UNIQUE INDEX uq_movimiento_request_id ON movimiento_inventario(request_id) WHERE request_id IS NOT NULL;
CREATE INDEX idx_incidencia_estado ON incidencia_operativa(estado);
CREATE INDEX idx_incidencia_liquidacion ON incidencia_operativa(id_liquidacion);
CREATE INDEX idx_incidencia_parada ON incidencia_operativa(id_parada);
CREATE INDEX idx_incidencia_caja ON incidencia_operativa(id_caja_turno);
CREATE INDEX idx_incidencia_cuadre ON incidencia_operativa(id_cuadre_inv);
