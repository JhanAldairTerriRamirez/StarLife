-- ====================================================================
-- STARLIFE S.A.C. - MÓDULO CAJA DE PLANTA Y TESORERÍA
-- Script de Migración Definitivo: Tabla de Auditoría liquidacion_ruta
-- Fecha: 2026-11-18
-- Estado: PENDIENTE DE APROBACIÓN (NO EJECUTAR EN SUPABASE HASTA AUTORIZACIÓN)
-- ====================================================================

-- ESTRATEGIA DE MIGRACIÓN:
-- 1. Transaccional (BEGIN ... COMMIT).
-- 2. Hacia adelante, no destructiva e idempotente.
-- 3. Estado en BD actual: 0 registros en hoja_ruta, 0 en liquidacion_ruta.
-- 4. Reversible mediante el bloque de rollback incluido al final.

BEGIN;

-- 1. Crear tabla dedicada para auditar el evento financiero de liquidación de rutas
CREATE TABLE IF NOT EXISTS liquidacion_ruta (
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
    observaciones VARCHAR(255) NULL,
    estado_liquidacion VARCHAR(30) NOT NULL DEFAULT 'Conforme',

    -- Integridad Referencial Estricta (Inmutabilidad Contable: ON DELETE RESTRICT)
    CONSTRAINT fk_liq_hoja_ruta
        FOREIGN KEY (id_hoja_ruta) REFERENCES hoja_ruta(id_hoja_ruta)
        ON UPDATE CASCADE ON DELETE RESTRICT,

    CONSTRAINT fk_liq_caja_turno
        FOREIGN KEY (id_caja_turno) REFERENCES caja_turno(id_caja_turno)
        ON UPDATE CASCADE ON DELETE RESTRICT,

    CONSTRAINT fk_liq_usuario_cajero
        FOREIGN KEY (id_usuario_cajero) REFERENCES usuario(id_usuario)
        ON UPDATE CASCADE ON DELETE RESTRICT,

    -- Restricciones de Integridad Financiera y Matemática
    CONSTRAINT chk_cobranza_esperada_no_negativa
        CHECK (total_cobranza_esperada >= 0.00),

    CONSTRAINT chk_efectivo_rendido_no_negativo
        CHECK (total_efectivo_rendido >= 0.00),

    CONSTRAINT chk_diferencia_efectivo_coherente
        CHECK (diferencia_efectivo = (total_efectivo_rendido - total_cobranza_esperada)),

    CONSTRAINT chk_bidones_salida_no_negativo
        CHECK (bidones_salida >= 0),

    CONSTRAINT chk_bidones_retorno_no_negativo
        CHECK (bidones_retorno >= 0),

    CONSTRAINT chk_diferencia_envases_coherente
        CHECK (diferencia_envases = (bidones_retorno - bidones_salida)),

    CONSTRAINT chk_estado_liquidacion
        CHECK (estado_liquidacion IN ('Conforme', 'Observada', 'Ajustada')),

    -- Justificación obligatoria si existe descuadre monetario
    CONSTRAINT chk_observacion_si_descuadre
        CHECK (diferencia_efectivo = 0.00 OR (observaciones IS NOT NULL AND length(trim(observaciones)) >= 5)),

    -- Consistencia del estado: la conformidad financiera exige diferencia de efectivo = 0.00.
    -- Las diferencias de envases (custodia con clientes o compras) se registran en diferencia_envases
    -- sin invalidar la conformidad monetaria de la ruta.
    CONSTRAINT chk_estado_consistente_con_diferencia
        CHECK (
            (diferencia_efectivo = 0.00)
            OR (estado_liquidacion IN ('Observada', 'Ajustada'))
        )
);

-- Índices de Rendimiento para Consultas de Arqueo, Auditoría e Historial
CREATE INDEX IF NOT EXISTS idx_liq_caja_turno ON liquidacion_ruta(id_caja_turno);
CREATE INDEX IF NOT EXISTS idx_liq_usuario_cajero ON liquidacion_ruta(id_usuario_cajero);
CREATE INDEX IF NOT EXISTS idx_liq_fecha ON liquidacion_ruta(fecha_liquidacion);

COMMIT;

-- ====================================================================
-- SCRIPT DE ROLLBACK (EN CASO DE REVERSIÓN):
-- ====================================================================
-- BEGIN;
-- DROP TABLE IF EXISTS liquidacion_ruta CASCADE;
-- COMMIT;

-- ====================================================================
-- CONSULTA DE VERIFICACIÓN POST-MIGRACIÓN:
-- ====================================================================
-- SELECT table_name, column_name, data_type
-- FROM information_schema.columns
-- WHERE table_name = 'liquidacion_ruta'
-- ORDER BY ordinal_position;
