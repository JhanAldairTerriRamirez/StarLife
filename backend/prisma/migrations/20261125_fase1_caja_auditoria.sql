-- ====================================================================
-- STARLIFE S.A.C. - MIGRACIÓN FASE 1: CAJA, AUDITORÍA E INVENTARIO
-- Fecha: 2026-11-25
-- Idempotente y no destructiva (BEGIN ... COMMIT)
-- ====================================================================

BEGIN;

-- 1. Tabla de auditoría inmutable para liquidación de rutas de reparto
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

    CONSTRAINT fk_liq_hoja_ruta
        FOREIGN KEY (id_hoja_ruta) REFERENCES hoja_ruta(id_hoja_ruta)
        ON UPDATE CASCADE ON DELETE RESTRICT,

    CONSTRAINT fk_liq_caja_turno
        FOREIGN KEY (id_caja_turno) REFERENCES caja_turno(id_caja_turno)
        ON UPDATE CASCADE ON DELETE RESTRICT,

    CONSTRAINT fk_liq_usuario_cajero
        FOREIGN KEY (id_usuario_cajero) REFERENCES usuario(id_usuario)
        ON UPDATE CASCADE ON DELETE RESTRICT,

    CONSTRAINT chk_cobranza_esperada_no_negativa CHECK (total_cobranza_esperada >= 0.00),
    CONSTRAINT chk_efectivo_rendido_no_negativo CHECK (total_efectivo_rendido >= 0.00),
    CONSTRAINT chk_diferencia_efectivo_coherente CHECK (diferencia_efectivo = (total_efectivo_rendido - total_cobranza_esperada)),
    CONSTRAINT chk_bidones_salida_no_negativo CHECK (bidones_salida >= 0),
    CONSTRAINT chk_bidones_retorno_no_negativo CHECK (bidones_retorno >= 0),
    CONSTRAINT chk_diferencia_envases_coherente CHECK (diferencia_envases = (bidones_retorno - bidones_salida)),
    CONSTRAINT chk_estado_liquidacion CHECK (estado_liquidacion IN ('Conforme', 'Observada', 'Ajustada')),
    CONSTRAINT chk_observacion_si_descuadre CHECK (diferencia_efectivo = 0.00 OR (observaciones IS NOT NULL AND length(trim(observaciones)) >= 5)),
    CONSTRAINT chk_estado_consistente_con_diferencia CHECK ((diferencia_efectivo = 0.00) OR (estado_liquidacion IN ('Observada', 'Ajustada')))
);

CREATE INDEX IF NOT EXISTS idx_liq_caja_turno ON liquidacion_ruta(id_caja_turno);
CREATE INDEX IF NOT EXISTS idx_liq_usuario_cajero ON liquidacion_ruta(id_usuario_cajero);
CREATE INDEX IF NOT EXISTS idx_liq_fecha ON liquidacion_ruta(fecha_liquidacion);
ALTER TABLE liquidacion_ruta ENABLE ROW LEVEL SECURITY;

-- 2. Tabla de bitácora para altas/bajas del parque de bidones
CREATE TABLE IF NOT EXISTS ajuste_parque_bidon (
    id_ajuste BIGSERIAL PRIMARY KEY,
    id_inventario INTEGER NOT NULL REFERENCES inventario_bidon(id_inventario) ON DELETE RESTRICT,
    id_usuario_responsable INTEGER NOT NULL REFERENCES usuario(id_usuario) ON DELETE RESTRICT,
    tipo_ajuste VARCHAR(10) NOT NULL CHECK (tipo_ajuste IN ('Alta','Baja')),
    cantidad INTEGER NOT NULL CHECK (cantidad > 0 AND cantidad <= 100000),
    vacios_antes INTEGER NOT NULL CHECK (vacios_antes >= 0),
    vacios_despues INTEGER NOT NULL CHECK (vacios_despues >= 0),
    parque_antes INTEGER NOT NULL CHECK (parque_antes >= 0),
    parque_despues INTEGER NOT NULL CHECK (parque_despues >= 0),
    motivo VARCHAR(250) NOT NULL CHECK (length(btrim(motivo)) >= 10),
    fecha_ajuste TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_ajuste_consistente CHECK (
        (tipo_ajuste='Alta' AND vacios_despues=vacios_antes+cantidad AND parque_despues=parque_antes+cantidad)
        OR (tipo_ajuste='Baja' AND vacios_despues=vacios_antes-cantidad AND parque_despues=parque_antes-cantidad)
    )
);

CREATE INDEX IF NOT EXISTS idx_ajuste_parque_inventario_fecha ON ajuste_parque_bidon(id_inventario, fecha_ajuste DESC);
CREATE INDEX IF NOT EXISTS idx_ajuste_parque_responsable ON ajuste_parque_bidon(id_usuario_responsable);
ALTER TABLE ajuste_parque_bidon ENABLE ROW LEVEL SECURITY;

-- 3. Auditoría de cierre con descuadre y unicidad de turno abierto en caja_turno
ALTER TABLE caja_turno ADD COLUMN IF NOT EXISTS diferencia_cierre DECIMAL(10, 2);
ALTER TABLE caja_turno ADD COLUMN IF NOT EXISTS observaciones_cierre VARCHAR(255);

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_caja_cierre_auditable') THEN
        ALTER TABLE caja_turno ADD CONSTRAINT chk_caja_cierre_auditable CHECK (
            estado_caja = 'Abierta'
            OR (estado_caja IN ('Cerrada', 'Cuadrada') AND COALESCE(diferencia_cierre, 0.00) = 0.00)
            OR (
                estado_caja = 'Descuadrada'
                AND diferencia_cierre IS NOT NULL
                AND diferencia_cierre <> 0.00
                AND observaciones_cierre IS NOT NULL
                AND length(btrim(observaciones_cierre)) >= 5
            )
        );
    END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_caja_turno_abierta_cajero
    ON caja_turno (id_usuario_cajero)
    WHERE estado_caja = 'Abierta';

-- 4. Anulación lógica auditable de gastos operativos (sin borrado físico)
ALTER TABLE gasto_operativo ADD COLUMN IF NOT EXISTS anulado BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE gasto_operativo ADD COLUMN IF NOT EXISTS motivo_anulacion VARCHAR(200);
ALTER TABLE gasto_operativo ADD COLUMN IF NOT EXISTS fecha_anulacion TIMESTAMPTZ;
ALTER TABLE gasto_operativo ADD COLUMN IF NOT EXISTS id_usuario_anulador INTEGER REFERENCES usuario(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_gasto_anulacion_motivo') THEN
        ALTER TABLE gasto_operativo ADD CONSTRAINT chk_gasto_anulacion_motivo CHECK (
            (anulado = FALSE)
            OR (
                anulado = TRUE
                AND motivo_anulacion IS NOT NULL
                AND length(btrim(motivo_anulacion)) >= 5
                AND fecha_anulacion IS NOT NULL
                AND id_usuario_anulador IS NOT NULL
            )
        );
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_gasto_anulador ON gasto_operativo(id_usuario_anulador);

COMMIT;
