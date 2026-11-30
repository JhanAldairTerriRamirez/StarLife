-- ============================================================================
-- STARLIFE S.A.C. - MIGRACIÓN FASE 4: PLANTA, INVENTARIO, REPARTO E INCIDENCIAS
-- Fecha: 2026-11-30
-- Basada en 001_planta_reparto.sql (rama-de-jafet) e integrada sobre las
-- migraciones 20261125_* de main (caja_auditoria, sesiones_auth, bonificación).
-- Idempotente y no destructiva sobre datos existentes (BEGIN ... COMMIT).
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. inventario_bidon: 5to stock (stock_en_ruta) y balance actualizado
-- ----------------------------------------------------------------------------
ALTER TABLE public.inventario_bidon
    ADD COLUMN IF NOT EXISTS stock_en_ruta INTEGER NOT NULL DEFAULT 0;

ALTER TABLE public.inventario_bidon
    DROP CONSTRAINT IF EXISTS chk_stock_en_ruta;
ALTER TABLE public.inventario_bidon
    ADD CONSTRAINT chk_stock_en_ruta CHECK (stock_en_ruta >= 0);

ALTER TABLE public.inventario_bidon
    DROP CONSTRAINT IF EXISTS chk_balance_parque_total;
ALTER TABLE public.inventario_bidon
    ADD CONSTRAINT chk_balance_parque_total CHECK (
        ((stock_llenos_planta + stock_vacios_planta + stock_en_ruta + stock_clientes_custodia + stock_mermas_bajas) = total_parque_empresa)
    );

-- ----------------------------------------------------------------------------
-- 2. movimiento_inventario: ampliación de tipos, trazabilidad e idempotencia
-- ----------------------------------------------------------------------------
ALTER TABLE public.movimiento_inventario
    ALTER COLUMN tipo_movimiento TYPE VARCHAR(60);

ALTER TABLE public.movimiento_inventario
    ADD COLUMN IF NOT EXISTS id_usuario INTEGER,
    ADD COLUMN IF NOT EXISTS id_hoja_ruta INTEGER,
    ADD COLUMN IF NOT EXISTS request_id VARCHAR(64);

ALTER TABLE public.movimiento_inventario
    DROP CONSTRAINT IF EXISTS chk_tipo_movimiento;
ALTER TABLE public.movimiento_inventario
    ADD CONSTRAINT chk_tipo_movimiento CHECK (
        tipo_movimiento::text = ANY (ARRAY[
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
        ]::text[])
    );

CREATE UNIQUE INDEX IF NOT EXISTS uq_movimiento_request_id
    ON public.movimiento_inventario USING btree (request_id)
    WHERE (request_id IS NOT NULL);

ALTER TABLE public.movimiento_inventario
    DROP CONSTRAINT IF EXISTS fk_movimiento_usuario;
ALTER TABLE public.movimiento_inventario
    ADD CONSTRAINT fk_movimiento_usuario
    FOREIGN KEY (id_usuario) REFERENCES public.usuario(id_usuario)
    ON UPDATE CASCADE ON DELETE RESTRICT;

ALTER TABLE public.movimiento_inventario
    DROP CONSTRAINT IF EXISTS fk_movimiento_hoja_ruta;
ALTER TABLE public.movimiento_inventario
    ADD CONSTRAINT fk_movimiento_hoja_ruta
    FOREIGN KEY (id_hoja_ruta) REFERENCES public.hoja_ruta(id_hoja_ruta)
    ON UPDATE CASCADE ON DELETE SET NULL;

-- ----------------------------------------------------------------------------
-- 3. registro_merma: origen, contenido, responsable, kardex, request_id y anulación
-- ----------------------------------------------------------------------------
ALTER TABLE public.registro_merma
    ADD COLUMN IF NOT EXISTS stock_origen VARCHAR(20),
    ADD COLUMN IF NOT EXISTS tipo_contenido VARCHAR(10),
    ADD COLUMN IF NOT EXISTS id_usuario_responsable INTEGER,
    ADD COLUMN IF NOT EXISTS id_hoja_ruta INTEGER,
    ADD COLUMN IF NOT EXISTS id_movimiento INTEGER,
    ADD COLUMN IF NOT EXISTS request_id VARCHAR(64),
    ADD COLUMN IF NOT EXISTS estado_merma VARCHAR(20) NOT NULL DEFAULT 'Activa',
    ADD COLUMN IF NOT EXISTS id_usuario_anulador INTEGER,
    ADD COLUMN IF NOT EXISTS stock_destino_anulacion VARCHAR(20),
    ADD COLUMN IF NOT EXISTS id_movimiento_anulacion INTEGER,
    ADD COLUMN IF NOT EXISTS motivo_anulacion VARCHAR(200),
    ADD COLUMN IF NOT EXISTS fecha_anulacion TIMESTAMPTZ;

ALTER TABLE public.registro_merma
    DROP CONSTRAINT IF EXISTS chk_estado_merma;
ALTER TABLE public.registro_merma
    ADD CONSTRAINT chk_estado_merma CHECK (estado_merma::text = ANY (ARRAY['Activa', 'Anulada']::text[]));

ALTER TABLE public.registro_merma
    DROP CONSTRAINT IF EXISTS chk_merma_stock_origen;
ALTER TABLE public.registro_merma
    ADD CONSTRAINT chk_merma_stock_origen CHECK (
        stock_origen IS NULL OR stock_origen::text = ANY (ARRAY['Vacíos', 'Llenos', 'En Ruta']::text[])
    );

ALTER TABLE public.registro_merma
    DROP CONSTRAINT IF EXISTS chk_merma_tipo_contenido;
ALTER TABLE public.registro_merma
    ADD CONSTRAINT chk_merma_tipo_contenido CHECK (
        tipo_contenido IS NULL OR tipo_contenido::text = ANY (ARRAY['Lleno', 'Vacío']::text[])
    );

ALTER TABLE public.registro_merma
    DROP CONSTRAINT IF EXISTS chk_merma_stock_destino_anulacion;
ALTER TABLE public.registro_merma
    ADD CONSTRAINT chk_merma_stock_destino_anulacion CHECK (
        stock_destino_anulacion IS NULL OR stock_destino_anulacion::text = ANY (ARRAY['Vacíos', 'Llenos', 'En Ruta']::text[])
    );

ALTER TABLE public.registro_merma
    DROP CONSTRAINT IF EXISTS chk_merma_anulacion_auditable;
ALTER TABLE public.registro_merma
    ADD CONSTRAINT chk_merma_anulacion_auditable CHECK (
        (estado_merma::text = 'Activa'::text) OR (
            id_usuario_anulador IS NOT NULL AND
            stock_destino_anulacion IS NOT NULL AND
            motivo_anulacion IS NOT NULL AND
            length(btrim(motivo_anulacion::text)) >= 5 AND
            fecha_anulacion IS NOT NULL
        )
    );

CREATE UNIQUE INDEX IF NOT EXISTS uq_merma_request_id
    ON public.registro_merma USING btree (request_id)
    WHERE (request_id IS NOT NULL);

ALTER TABLE public.registro_merma
    DROP CONSTRAINT IF EXISTS fk_merma_responsable;
ALTER TABLE public.registro_merma
    ADD CONSTRAINT fk_merma_responsable
    FOREIGN KEY (id_usuario_responsable) REFERENCES public.usuario(id_usuario)
    ON UPDATE CASCADE ON DELETE RESTRICT;

ALTER TABLE public.registro_merma
    DROP CONSTRAINT IF EXISTS fk_merma_anulador;
ALTER TABLE public.registro_merma
    ADD CONSTRAINT fk_merma_anulador
    FOREIGN KEY (id_usuario_anulador) REFERENCES public.usuario(id_usuario)
    ON UPDATE CASCADE ON DELETE RESTRICT;

ALTER TABLE public.registro_merma
    DROP CONSTRAINT IF EXISTS fk_merma_hoja_ruta;
ALTER TABLE public.registro_merma
    ADD CONSTRAINT fk_merma_hoja_ruta
    FOREIGN KEY (id_hoja_ruta) REFERENCES public.hoja_ruta(id_hoja_ruta)
    ON UPDATE CASCADE ON DELETE SET NULL;

ALTER TABLE public.registro_merma
    DROP CONSTRAINT IF EXISTS fk_merma_movimiento;
ALTER TABLE public.registro_merma
    ADD CONSTRAINT fk_merma_movimiento
    FOREIGN KEY (id_movimiento) REFERENCES public.movimiento_inventario(id_movimiento)
    ON UPDATE CASCADE ON DELETE SET NULL;

ALTER TABLE public.registro_merma
    DROP CONSTRAINT IF EXISTS fk_merma_movimiento_anulacion;
ALTER TABLE public.registro_merma
    ADD CONSTRAINT fk_merma_movimiento_anulacion
    FOREIGN KEY (id_movimiento_anulacion) REFERENCES public.movimiento_inventario(id_movimiento)
    ON UPDATE CASCADE ON DELETE SET NULL;

-- ----------------------------------------------------------------------------
-- 4. gasto_operativo, caja_turno y pago: idempotencia e invariantes únicos
-- ----------------------------------------------------------------------------
ALTER TABLE public.gasto_operativo
    ADD COLUMN IF NOT EXISTS request_id VARCHAR(64);

CREATE UNIQUE INDEX IF NOT EXISTS uq_gasto_request_id
    ON public.gasto_operativo USING btree (request_id)
    WHERE (request_id IS NOT NULL);

-- Reemplaza el índice por cajero por el invariante global de Caja Única en planta
DROP INDEX IF EXISTS public.uq_caja_turno_abierta_cajero;

CREATE UNIQUE INDEX IF NOT EXISTS uq_una_caja_abierta_global
    ON public.caja_turno USING btree ((1))
    WHERE (estado_caja::text = 'Abierta'::text);

CREATE UNIQUE INDEX IF NOT EXISTS uq_pago_codigo_op_validado
    ON public.pago USING btree (metodo_pago, lower(btrim(codigo_operacion::text)))
    WHERE (
        estado_pago::text = 'Validado'::text AND
        codigo_operacion IS NOT NULL AND
        btrim(codigo_operacion::text) <> ''::text
    );

-- ----------------------------------------------------------------------------
-- 5. liquidacion_ruta: arqueo separado de llenos, vacíos, mermas e idempotencia
-- ----------------------------------------------------------------------------
ALTER TABLE public.liquidacion_ruta
    ADD COLUMN IF NOT EXISTS request_id VARCHAR(64),
    ADD COLUMN IF NOT EXISTS llenos_devueltos_esperados INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS llenos_devueltos INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS diferencia_llenos INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS vacios_esperados INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS diferencia_vacios INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS mermas_ruta_registradas INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS mermas_adicionales_liquidacion INTEGER NOT NULL DEFAULT 0;

ALTER TABLE public.liquidacion_ruta
    DROP CONSTRAINT IF EXISTS chk_llenos_devueltos_esp_no_neg;
ALTER TABLE public.liquidacion_ruta
    ADD CONSTRAINT chk_llenos_devueltos_esp_no_neg CHECK (llenos_devueltos_esperados >= 0);

ALTER TABLE public.liquidacion_ruta
    DROP CONSTRAINT IF EXISTS chk_llenos_devueltos_no_neg;
ALTER TABLE public.liquidacion_ruta
    ADD CONSTRAINT chk_llenos_devueltos_no_neg CHECK (llenos_devueltos >= 0);

ALTER TABLE public.liquidacion_ruta
    DROP CONSTRAINT IF EXISTS chk_vacios_esp_no_neg;
ALTER TABLE public.liquidacion_ruta
    ADD CONSTRAINT chk_vacios_esp_no_neg CHECK (vacios_esperados >= 0);

ALTER TABLE public.liquidacion_ruta
    DROP CONSTRAINT IF EXISTS chk_mermas_ruta_no_neg;
ALTER TABLE public.liquidacion_ruta
    ADD CONSTRAINT chk_mermas_ruta_no_neg CHECK (mermas_ruta_registradas >= 0);

ALTER TABLE public.liquidacion_ruta
    DROP CONSTRAINT IF EXISTS chk_mermas_adic_no_neg;
ALTER TABLE public.liquidacion_ruta
    ADD CONSTRAINT chk_mermas_adic_no_neg CHECK (mermas_adicionales_liquidacion >= 0);

ALTER TABLE public.liquidacion_ruta
    DROP CONSTRAINT IF EXISTS chk_diferencia_llenos_coherente;
ALTER TABLE public.liquidacion_ruta
    ADD CONSTRAINT chk_diferencia_llenos_coherente CHECK (
        diferencia_llenos = (llenos_devueltos - llenos_devueltos_esperados)
    );

ALTER TABLE public.liquidacion_ruta
    DROP CONSTRAINT IF EXISTS chk_diferencia_vacios_coherente;
ALTER TABLE public.liquidacion_ruta
    ADD CONSTRAINT chk_diferencia_vacios_coherente CHECK (
        diferencia_vacios = (bidones_retorno - vacios_esperados)
    );

ALTER TABLE public.liquidacion_ruta
    DROP CONSTRAINT IF EXISTS chk_diferencia_envases_coherente;
ALTER TABLE public.liquidacion_ruta
    ADD CONSTRAINT chk_diferencia_envases_coherente CHECK (
        diferencia_envases = (diferencia_llenos + diferencia_vacios)
    );

ALTER TABLE public.liquidacion_ruta
    DROP CONSTRAINT IF EXISTS chk_estado_consistente_con_diferencia;
ALTER TABLE public.liquidacion_ruta
    ADD CONSTRAINT chk_estado_consistente_con_diferencia CHECK (
        (diferencia_efectivo = 0.00 AND diferencia_llenos = 0 AND diferencia_vacios = 0) OR
        (estado_liquidacion::text = ANY (ARRAY['Observada', 'Ajustada']::text[]))
    );

ALTER TABLE public.liquidacion_ruta
    DROP CONSTRAINT IF EXISTS chk_observacion_si_descuadre;
ALTER TABLE public.liquidacion_ruta
    ADD CONSTRAINT chk_observacion_si_descuadre CHECK (
        (diferencia_efectivo = 0.00 AND diferencia_llenos = 0 AND diferencia_vacios = 0) OR
        (observaciones IS NOT NULL AND length(btrim(observaciones::text)) >= 5)
    );

CREATE UNIQUE INDEX IF NOT EXISTS uq_liquidacion_request_id
    ON public.liquidacion_ruta USING btree (request_id)
    WHERE (request_id IS NOT NULL);

-- ----------------------------------------------------------------------------
-- 6. cuadre_diario_inventario: desglose llenos/vacíos y estado auditable
-- ----------------------------------------------------------------------------
ALTER TABLE public.cuadre_diario_inventario
    ADD COLUMN IF NOT EXISTS conteo_fisico_llenos INTEGER,
    ADD COLUMN IF NOT EXISTS conteo_fisico_vacios INTEGER,
    ADD COLUMN IF NOT EXISTS estado_cuadre VARCHAR(25),
    ADD COLUMN IF NOT EXISTS id_usuario_autorizador INTEGER,
    ADD COLUMN IF NOT EXISTS fecha_autorizacion TIMESTAMPTZ;

ALTER TABLE public.cuadre_diario_inventario
    DROP CONSTRAINT IF EXISTS chk_estado_cuadre;
ALTER TABLE public.cuadre_diario_inventario
    ADD CONSTRAINT chk_estado_cuadre CHECK (
        estado_cuadre IS NULL OR estado_cuadre::text = ANY (ARRAY['Conforme', 'Pendiente', 'Autorizado']::text[])
    );

ALTER TABLE public.cuadre_diario_inventario
    DROP CONSTRAINT IF EXISTS fk_cuadre_autorizador;
ALTER TABLE public.cuadre_diario_inventario
    ADD CONSTRAINT fk_cuadre_autorizador
    FOREIGN KEY (id_usuario_autorizador) REFERENCES public.usuario(id_usuario)
    ON UPDATE CASCADE ON DELETE RESTRICT;

-- ----------------------------------------------------------------------------
-- 7. Nueva tabla incidencia_operativa (diferencias y aprobaciones sin cascada)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.incidencia_operativa (
    id_incidencia SERIAL PRIMARY KEY,
    origen VARCHAR(30) NOT NULL,
    id_liquidacion INTEGER,
    id_parada INTEGER,
    id_caja_turno INTEGER,
    id_cuadre_inv INTEGER,
    tipo_diferencia VARCHAR(20) NOT NULL,
    valor_diferencia NUMERIC(10,2) NOT NULL,
    motivo VARCHAR(255) NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'Pendiente',
    id_usuario_autorizador INTEGER,
    accion_resolucion VARCHAR(50),
    id_movimiento INTEGER,
    motivo_resolucion VARCHAR(255),
    fecha_registro TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_resolucion TIMESTAMPTZ,
    CONSTRAINT chk_incidencia_origen CHECK (
        origen::text = ANY (ARRAY['Liquidación Ruta', 'Entrega Ruta', 'Cierre Caja', 'Cuadre Inventario']::text[])
    ),
    CONSTRAINT chk_incidencia_tipo CHECK (
        tipo_diferencia::text = ANY (ARRAY['Dinero', 'Llenos', 'Vacíos']::text[])
    ),
    CONSTRAINT chk_incidencia_valor_no_cero CHECK (valor_diferencia <> 0.00),
    CONSTRAINT chk_incidencia_motivo CHECK (length(btrim(motivo::text)) >= 5),
    CONSTRAINT chk_incidencia_estado CHECK (
        estado::text = ANY (ARRAY['Pendiente', 'Aprobada', 'Rechazada']::text[])
    ),
    CONSTRAINT chk_incidencia_accion CHECK (
        accion_resolucion IS NULL OR accion_resolucion::text = ANY (ARRAY[
            'Recuperado a Llenos',
            'Recuperado a Vacíos',
            'Baja por Pérdida',
            'Alta a Vacíos',
            'Alta a Llenos',
            'Devolución a Cliente',
            'Conciliado sin Ajuste Stock',
            'Ajuste Dinero'
        ]::text[])
    ),
    CONSTRAINT chk_incidencia_referencia CHECK (
        (origen::text = 'Liquidación Ruta'::text AND id_liquidacion IS NOT NULL) OR
        (origen::text = 'Entrega Ruta'::text AND id_parada IS NOT NULL) OR
        (origen::text = 'Cierre Caja'::text AND id_caja_turno IS NOT NULL) OR
        (origen::text = 'Cuadre Inventario'::text AND id_cuadre_inv IS NOT NULL)
    ),
    CONSTRAINT chk_incidencia_resolucion CHECK (
        estado::text = 'Pendiente'::text OR (
            id_usuario_autorizador IS NOT NULL AND
            accion_resolucion IS NOT NULL AND
            motivo_resolucion IS NOT NULL AND
            length(btrim(motivo_resolucion::text)) >= 5 AND
            fecha_resolucion IS NOT NULL
        )
    ),
    FOREIGN KEY (id_liquidacion) REFERENCES public.liquidacion_ruta(id_liquidacion) ON UPDATE CASCADE ON DELETE RESTRICT,
    FOREIGN KEY (id_parada) REFERENCES public.parada_ruta(id_parada) ON UPDATE CASCADE ON DELETE RESTRICT,
    FOREIGN KEY (id_caja_turno) REFERENCES public.caja_turno(id_caja_turno) ON UPDATE CASCADE ON DELETE RESTRICT,
    FOREIGN KEY (id_cuadre_inv) REFERENCES public.cuadre_diario_inventario(id_cuadre_inv) ON UPDATE CASCADE ON DELETE RESTRICT,
    FOREIGN KEY (id_usuario_autorizador) REFERENCES public.usuario(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT,
    FOREIGN KEY (id_movimiento) REFERENCES public.movimiento_inventario(id_movimiento) ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_incidencia_estado ON public.incidencia_operativa USING btree (estado);
CREATE INDEX IF NOT EXISTS idx_incidencia_liquidacion ON public.incidencia_operativa USING btree (id_liquidacion);
CREATE INDEX IF NOT EXISTS idx_incidencia_parada ON public.incidencia_operativa USING btree (id_parada);
CREATE INDEX IF NOT EXISTS idx_incidencia_caja ON public.incidencia_operativa USING btree (id_caja_turno);
CREATE INDEX IF NOT EXISTS idx_incidencia_cuadre ON public.incidencia_operativa USING btree (id_cuadre_inv);

ALTER TABLE public.incidencia_operativa ENABLE ROW LEVEL SECURITY;

COMMIT;
