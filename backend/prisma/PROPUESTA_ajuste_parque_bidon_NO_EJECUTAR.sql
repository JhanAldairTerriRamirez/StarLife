-- PROPUESTA: NO EJECUTAR EN SUPABASE SIN APROBACIÓN Y PRUEBA AISLADA.
-- Crear únicamente después de validar esquema, permisos y RLS reales.
BEGIN;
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
CREATE INDEX IF NOT EXISTS idx_ajuste_parque_inventario_fecha ON ajuste_parque_bidon(id_inventario,fecha_ajuste DESC);
CREATE INDEX IF NOT EXISTS idx_ajuste_parque_responsable ON ajuste_parque_bidon(id_usuario_responsable);
COMMIT;
