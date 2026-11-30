-- Punto 2: Saldo acumulado de recargas bonificadas por cliente y auditoría en intercambio_envases
ALTER TABLE public.cliente
    ADD COLUMN IF NOT EXISTS saldo_recargas_bonificacion INTEGER NOT NULL DEFAULT 0;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'chk_cliente_saldo_recargas_bonif_no_neg'
    ) THEN
        ALTER TABLE public.cliente
            ADD CONSTRAINT chk_cliente_saldo_recargas_bonif_no_neg
            CHECK (saldo_recargas_bonificacion >= 0);
    END IF;
END $$;

ALTER TABLE public.intercambio_envases
    ADD COLUMN IF NOT EXISTS bonificacion_recargas_entregadas INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS bonificacion_recargas_guardadas INTEGER NOT NULL DEFAULT 0;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'chk_intercambio_bonif_no_neg'
    ) THEN
        ALTER TABLE public.intercambio_envases
            ADD CONSTRAINT chk_intercambio_bonif_no_neg
            CHECK (bonificacion_recargas_entregadas >= 0 AND bonificacion_recargas_guardadas >= 0);
    END IF;
END $$;
