-- ====================================================================
-- STARLIFE S.A.C. - MIGRACIÓN FASE 3: SESIONES DE AUTH Y AUDITORÍA DE LOGIN
-- Fecha: 2026-11-25
-- Idempotente y transaccional (BEGIN ... COMMIT)
-- ====================================================================

BEGIN;

-- 1. Registrar fecha y hora del último inicio de sesión exitoso en usuario
ALTER TABLE usuario ADD COLUMN IF NOT EXISTS ultimo_login TIMESTAMPTZ;

-- 2. Tabla de sesiones activas y rotatorias para Refresh Tokens opacos (hash SHA-256)
CREATE TABLE IF NOT EXISTS sesion_usuario (
    id_sesion BIGSERIAL PRIMARY KEY,
    id_usuario INTEGER NOT NULL REFERENCES usuario(id_usuario) ON UPDATE CASCADE ON DELETE CASCADE,
    familia_id UUID NOT NULL,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    user_agent VARCHAR(255),
    ip_origen VARCHAR(64),
    expira_en TIMESTAMPTZ NOT NULL,
    revocada_en TIMESTAMPTZ,
    revocada_motivo VARCHAR(50),
    ultimo_uso_en TIMESTAMPTZ,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_sesion_usuario_id_usuario ON sesion_usuario(id_usuario);
CREATE INDEX IF NOT EXISTS idx_sesion_usuario_familia_id ON sesion_usuario(familia_id);
CREATE INDEX IF NOT EXISTS idx_sesion_usuario_expira_en ON sesion_usuario(expira_en);

ALTER TABLE sesion_usuario ENABLE ROW LEVEL SECURITY;

COMMIT;
