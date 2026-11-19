# ESPECIFICACIÓN CANÓNICA DE REQUISITOS DE SOFTWARE
## Sistema Web de Gestión de Planta — StarLife S.A.C.
**Documento:** `docs/01-requisitos.md`  
**Versión:** 1.0 (Producción / Canónico)  
**Fecha de Emisión:** 19 de Noviembre de 2026  
**Autor:** Agente 01 — Analista de Requisitos y Reglas de Negocio  
**Estado:** Canónico y Completo  
**Empresa:** StarLife S.A.C. (Chimbote / Nuevo Chimbote, Áncash, Perú)  
**Alcance:** Reestructuración de 5 secciones operativas (`/caja`, `/despacho`, `/inventario`, `/clientes`, `/reportes`) más 1 sección de soporte (`/configuracion`) del Portal de Planta.

---

## 1. Resumen Ejecutivo y Límites de Alcance Industrial

### 1.1 Contexto y Misión Operativa
StarLife S.A.C. opera una planta de purificación, envasado y distribución B2B de agua de mesa en bidones retornables de policarbonato de 20 litros en el área metropolitana de Chimbote y Nuevo Chimbote. La plataforma tecnológica tiene como misión erradicar la fricción operativa en planta, brindar trazabilidad patrimonial exacta al parque de envases, garantizar la conciliación matemática del dinero recaudado (efectivo y billeteras digitales Yape/Plin) y estructurar una logística ágil de reparto en ruta.

El presente documento constituye la especificación funcional y técnica canónica para la reestructuración del Portal de Planta, reemplazando la arquitectura previa de 3 vistas monolíticas (que alcanzaban hasta 1,800 líneas por archivo) por **5 secciones operativas especializadas más 1 sección de configuración administrativa desacoplada**, organizadas en torno a 42 tareas funcionales elementales (RF-01 a RF-42).

### 1.2 Modelo Industrial Simplificado: Transferencia Rápida de Stock
En concordancia con la realidad operativa de una planta envasadora de agua de mesa para distribución local y para prevenir la parálisis por complejidad de software innecesaria, el sistema adopta formalmente el siguiente **modelo de manufactura simplificado**:

1. **Envasado como Transferencia Transaccional Atómica:** El proceso de envasado y llenado de bidones se modela como una transferencia directa entre compartimentos de stock:
   $$\text{stock\_vacios\_planta} \xrightarrow{\quad \text{Llenado Rápido} \quad} \text{stock\_llenos\_planta}$$
2. **Registro sin Demora de Cola:** El operario o supervisor de planta ingresa la cantidad entera de bidones efectivamente envasados al final de una tanda o jornada. El sistema valida la disponibilidad física de envases vacíos, descuenta dichos envases del inventario de vacíos e incrementa de forma inmediata el inventario de producto terminado disponible para despacho.
3. **Auditoría por Cuadre Diario:** La verificación física no depende de órdenes de trabajo intermedias, sino del protocolo de cuadre diario al cierre del turno (`cuadre_diario_inventario`), donde se concilia el conteo físico en piso contra el saldo teórico del sistema.

### 1.3 Declaración Explícita de Exclusiones (Fuera de Alcance Industrial)
Para evitar desviaciones de alcance y mantener la operatividad fluida requerida en planta, se declaran explícitamente **FUERA DEL ALCANCE** de este sistema los siguientes módulos y procesos:

1. **NO incluye Módulo MRP (Material Requirements Planning) ni BOM Compleja:** No se gestionan listas de materiales multinivel con explosión de insumos químicos (ozono generado en sitio, sales minerales remineralizadoras, consumo por metro cúbico de agua cruda de red Sedachimbote).
2. **NO incluye Registro de Lavado Químico Multinivel por Etapas:** No se modelan estaciones automáticas de prelavado cáustico (soda cáustica al 2%), enjuague desinfectante con ácido peracético o desinfección térmica con sensores PLC. El envase se asume apto e higienizado una vez ubicado en el área física de envasado.
3. **NO incluye Módulo de Laboratorio Microbiológico y Físico-Químico DIGESA:** No se registran muestras de laboratorio para parámetros fisicoquímicos (conductividad eléctrica, pH, sólidos disueltos totales TDS, turbidez en NTU, cloro libre residual) ni análisis microbiológicos normados por DIGESA/MINSA (recuento en placa de mesófilos aerobios, coliformes totales, coliformes fecales termotolerantes, *Pseudomonas aeruginosa*). Dichos ensayos se gestionan externamente en libros de control físico de planta.
4. **NO incluye Trazabilidad de Lote Industrial Estampado en Tapas:** No se requiere la captura ni el código de matriz de puntos (`LOTE-YYYYMMDD-T`) sobre precintos o tapas termoencogibles. La trazabilidad operativa se sustenta en el código único de pedido (`#SL-xxxx`), la fecha de despacho y el ID de la hoja de ruta (`HR-xxxx`).

---

## 2. Matriz de Usuarios, Roles y Permisos (RBAC)

### 2.1 Reconciliación de Roles (Propuesta vs. Esquema Relacional de Base de Datos)
La propuesta base (`docs/propuesta-secciones-planta.md`) define 4 roles operativos de alto nivel. Por su parte, la base de datos relacional de producción (`backend/prisma/schema.prisma` y `backend/seeds.sql`) implementa un esquema formal de 5 roles con niveles jerárquicos de acceso (1 al 5).

A continuación se establece la correspondencia canónica y la reconciliación técnica de perfiles:

| Rol en Propuesta Base | Rol Relacional en Base de Datos (`rol.nombre_rol`) | Nivel de Acceso (`nivel_acceso`) | Descripción y Asimilación Operativa |
| :--- | :--- | :---: | :--- |
| **ADMIN** | `ADMINISTRADOR` | 5 | Control total de la empresa. Acceso de lectura y escritura irrestricto a las 6 secciones del portal, parámetros financieros, parque patrimonial y usuarios. |
| **SUPERVISOR** | `SUPERVISOR_PLANTA` | 4 | Responsable de la logística de reparto en planta, despacho, inventario físico de bidones y control de flota. **Asimilación:** Asume plenamente el rol operativo denominado «Operador de planta» en las tareas I1, I2 e I3. |
| **CAJERO** | `CAJERO` | 3 | Responsable exclusivo de la ventanilla de caja de planta, validación de pagos digitales (Yape/Plin), egresos menores de gaveta y arqueo de turnos. |
| **REPARTIDOR** | `CHOFER` | 2 | Conductor de unidad vehicular de distribución. Consulta su hoja de ruta asignada y rinde cuentas físicas al retorno. En el portal de planta su acceso está restringido a solo lectura de sus viajes. |
| *(Cliente Externo)* | `CLIENTE_B2B` | 1 | Usuario corporativo (bodega, distribuidor, gimnasio). No tiene acceso al Portal de Planta (cuenta con su propio portal B2B independiente). |

> **Nota de Asimilación Técnica del Rol «Operador»:**  
> Las tareas de producción I1 (distribución de stock), I2 (llenado rápido) e I3 (conteo y cuadre diario) mencionan en la propuesta al "Operador de planta". Dado que en la estructura laboral de StarLife el supervisor técnico ejecuta o fiscaliza directamente el envasado físico en línea, dichas facultades quedan integradas y habilitadas bajo el perfil `SUPERVISOR_PLANTA` (Nivel 4), con delegación operativa para `ADMINISTRADOR` (Nivel 5).

### 2.2 Matriz Canónica de Permisos por Sección
Se define la matriz de control de acceso para las 6 rutas del Portal de Planta:
- **E (Escritura):** Acceso total a visualizar, crear, editar, validar o ejecutar transacciones.
- **L (Lectura):** Acceso exclusivo para consultar registros, sin botones de acción ni formularios de edición.
- **— (Sin Acceso):** Bloqueo total de ruta a nivel de middleware y ocultamiento visual en el menú lateral de navegación.

| Ruta del Portal | Sección Funcional | `ADMINISTRADOR` (N5) | `SUPERVISOR_PLANTA` (N4) | `CAJERO` (N3) | `CHOFER` (N2) | `CLIENTE_B2B` (N1) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| `/planta/caja` | Caja y Finanzas | **E** | — | **E** | — | — |
| `/planta/despacho` | Despacho y Rutas | **E** | **E** | — | **L** *(solo su ruta)* | — |
| `/planta/inventario` | Inventario de Bidones | **E** | **E** | — | — | — |
| `/planta/clientes` | Clientes B2B | **E** | **L** | **L** | — | — |
| `/planta/reportes` | Reportes y Análisis | **E** | **L** | — | — | — |
| `/planta/configuracion` | Configuración | **E** | — | — | — | — |

---

## 3. Descomposición Exhaustiva de Requerimientos Funcionales (RF-01 a RF-42)

A continuación se detalla la especificación individual y exhaustiva de cada uno de los 42 requerimientos funcionales del sistema, organizados por sección.

```
Mapeo Estructural:
├── Sección 1: Caja y Finanzas (/planta/caja)               → RF-01 a RF-09 (Tareas C1 a C9)
├── Sección 2: Despacho y Rutas (/planta/despacho)          → RF-10 a RF-15 (Tareas R1 a R6)
├── Sección 3: Inventario de Bidones (/planta/inventario)   → RF-16 a RF-21 (Tareas I1 a I6)
├── Sección 4: Clientes B2B (/planta/clientes)             → RF-22 a RF-27 (Tareas CL1 a CL6)
├── Sección 5: Reportes y Análisis (/planta/reportes)       → RF-28 a RF-33 (Tareas RE1 a RE6)
├── Sección 6: Configuración (/planta/configuracion)        → RF-34 a RF-39 (Tareas CF1 a CF6)
└── Shell de Navegación y Cabecera Persistente              → RF-40 a RF-42 (Tareas SH1 a SH3)
```

---

### 3.1 Sección 1: Caja y Finanzas (`/planta/caja`)

#### RF-01 (C1): Apertura de Turno de Caja con Fondo Base
- **Código Tarea:** C1
- **Nombre:** Apertura de Turno de Caja
- **Objetivo:** Iniciar la jornada operativa de caja registrando el monto base en efectivo destinado a dar cambio en ventanilla.
- **Rol Actor:** `CAJERO`, `ADMINISTRADOR`
- **Entradas:**
  - Obligatorias: `monto_apertura` (DECIMAL > 0.00, sugerido S/ 100.00), `turno` (VARCHAR: "Mañana" o "Tarde").
  - Opcionales: `observaciones_apertura` (VARCHAR(150)).
- **Salidas y Efectos en BD:**
  - Inserción de registro en tabla `caja_turno`: `id_usuario_cajero`, `fecha_apertura = NOW()`, `turno`, `monto_apertura`, `total_efectivo_caja = monto_apertura`, `total_digital_validado = 0.00`, `estado_caja = 'Abierta'`.
- **Precondiciones:**
  - El usuario debe tener sesión activa con rol `CAJERO` o `ADMINISTRADOR`.
  - No debe existir ningún registro en `caja_turno` con `estado_caja = 'Abierta'` para la fecha y turno en curso.
- **Poscondiciones:**
  - Se desbloquea la interfaz operativa de caja (`/planta/caja`).
  - La gaveta inicializa su saldo teórico con el valor de `monto_apertura`.

#### RF-02 (C2): Validación Digital de Comprobantes Yape/Plin/Transferencia
- **Código Tarea:** C2
- **Nombre:** Validación Digital de Pagos Electrónicos
- **Objetivo:** Auditar y validar los comprobantes de pago digital mediante el visor maestro-detalle (Split-View), registrando el abono en el turno activo.
- **Rol Actor:** `CAJERO`, `ADMINISTRADOR`
- **Entradas:**
  - Obligatorias: `id_pago` (INT), `codigo_operacion` (VARCHAR(50), no vacío), confirmación de coincidencia de monto (`monto_pagado` == `pedido.monto_total`).
  - Opcionales: `nota_auditoria` (VARCHAR(100)).
- **Salidas y Efectos en BD:**
  - Actualización en tabla `pago`: `estado_pago = 'Aprobado'`, `codigo_operacion`, `id_usuario_validador`, `id_caja_turno = id_caja_activo`, `fecha_pago = NOW()`.
  - Actualización en tabla `pedido`: `estado_pedido = 'Pagado'`.
  - Actualización en tabla `caja_turno`: incremento de `total_digital_validado` en `pago.monto_pagado`.
- **Precondiciones:**
  - Debe existir un turno en `caja_turno` con `estado_caja = 'Abierta'`.
  - El pago debe encontrarse en `estado_pago = 'Pendiente'`.
  - El `codigo_operacion` ingresado no debe estar registrado previamente en ningún pago aprobado.
- **Poscondiciones:**
  - El pedido sale inmediatamente de la cola de pendientes del Split-View.
  - El micro-badge del menú lateral disminuye en 1 unidad.
  - El monto acumulado digital en la franja de resumen financiero se actualiza en tiempo real.

#### RF-03 (C3): Rechazo Tipificado de Comprobante de Pago
- **Código Tarea:** C3
- **Nombre:** Rechazo de Pago con Motivo Tipificado
- **Objetivo:** Rechazar formalmente un comprobante de pago ilegible, fraudulento, con monto inconsistente o código duplicado, notificando la causa.
- **Rol Actor:** `CAJERO`, `ADMINISTRADOR`
- **Entradas:**
  - Obligatorias: `id_pago` (INT), `motivo_rechazo` (ENUM: `COMPROBANTE_ILEGIBLE`, `MONTO_NO_COINCIDE`, `CODIGO_OPERACION_DUPLICADO`, `TITULAR_NO_COINCIDE`, `OTRO`), `detalle_motivo` (VARCHAR(200) obligatorio si es `OTRO`).
- **Salidas y Efectos en BD:**
  - Actualización en tabla `pago`: `estado_pago = 'Rechazado'`, `id_usuario_validador`, `fecha_pago = NOW()`.
  - Inserción o actualización en log de observaciones del pedido.
  - `total_digital_validado` en `caja_turno` permanece inalterado.
- **Precondiciones:**
  - Turno de caja en estado `Abierta`.
  - Pago en estado `Pendiente`.
- **Poscondiciones:**
  - El pedido sale de la cola de validación activa.
  - El cliente o chofer puede visualizar la causal tipificada de rechazo para reintentar la carga del comprobante.

#### RF-04 (C4): Registro de Gasto Operativo Menor (Paid Out)
- **Código Tarea:** C4
- **Nombre:** Registro de Gasto Operativo de Caja Chica
- **Objetivo:** Desembolsar dinero físico de la gaveta para cubrir gastos menores indispensables de planta (combustible, luz, insumos de limpieza, viáticos).
- **Rol Actor:** `CAJERO`, `ADMINISTRADOR`
- **Entradas:**
  - Obligatorias: `categoria_gasto` (VARCHAR(50): combustible, mantenimiento, suministros, viaticos, servicios, otros), `monto_gasto` (DECIMAL > 0.00), `descripcion_motivo` (VARCHAR(200), mín. 5 caracteres).
  - Opcionales: `tipo_comprobante` (Boleta, Factura, Recibo), `numero_comprobante` (VARCHAR(30)).
- **Salidas y Efectos en BD:**
  - Inserción en tabla `gasto_operativo`: `id_caja_turno`, `categoria_gasto`, `monto_gasto`, `descripcion_motivo`, `fecha_registro = NOW()`.
  - Actualización en `caja_turno`: reducción del saldo teórico de efectivo disponible en gaveta.
- **Precondiciones:**
  - Turno de caja en estado `Abierta`.
  - El `monto_gasto` debe ser menor o igual al efectivo físico real disponible en la gaveta teórica en ese momento.
- **Poscondiciones:**
  - El gasto se lista en la pestaña secundaria de gastos del turno.
  - La métrica de gastos en el encabezado financiero se actualiza inmediatamente.

#### RF-05 (C5): Consulta y Filtrado de Gastos del Turno/Período
- **Código Tarea:** C5
- **Nombre:** Consulta y Auditoría de Gastos Operativos
- **Objetivo:** Visualizar y filtrar los egresos registrados durante el turno en curso o en rangos de fechas seleccionados.
- **Rol Actor:** `CAJERO`, `ADMINISTRADOR`
- **Entradas:**
  - Opcionales: `filtro_categoria` (VARCHAR), `fecha_inicio` (DATE), `fecha_fin` (DATE).
- **Salidas y Efectos en BD:**
  - Lectura de registros de `gasto_operativo` con cálculo de sumatoria consolidada (`SUM(monto_gasto)`).
  - No altera el estado de la base de datos (solo lectura).
- **Precondiciones:**
  - Usuario autenticado con rol `CAJERO` o `ADMINISTRADOR`.
- **Poscondiciones:**
  - Renderizado de tabla densa con columnas: Hora, Categoría (icono Lucide), Motivo, Comprobante y Monto formateado en Soles (`font-sans tabular-nums font-semibold` a la derecha).

#### RF-06 (C6): Sincronización e Impacto de Liquidación de Chofer en Gaveta
- **Código Tarea:** C6
- **Nombre:** Sincronización Automática de Efectivo Rendido por Choferes
- **Objetivo:** Acreditar en tiempo real en la gaveta de caja el efectivo recaudado en ruta por los choferes, tras la aprobación de la liquidación en Despacho.
- **Rol Actor:** Proceso del Sistema (disparado por `SUPERVISOR_PLANTA` o `ADMINISTRADOR` en Despacho)
- **Entradas:**
  - Obligatorias: `id_hoja_ruta` (INT), `total_efectivo_rendido` (DECIMAL >= 0.00).
- **Salidas y Efectos en BD:**
  - Actualización en `caja_turno`: incremento directo del saldo teórico de gaveta (`total_efectivo_caja += total_efectivo_rendido`).
  - Registro de asiento en bitácora de movimientos de caja vinculando el `codigo_ruta`.
- **Precondiciones:**
  - Debe existir un turno en `caja_turno` con `estado_caja = 'Abierta'`.
  - La hoja de ruta debe ser liquidada en la sección `/planta/despacho`.
- **Poscondiciones:**
  - El cajero observa de forma reactiva el incremento en el total de efectivo en gaveta sin necesidad de recargar la página.

#### RF-07 (C7): Arqueo Físico Guiado por Denominación en Soles
- **Código Tarea:** C7
- **Nombre:** Arqueo Físico de Gaveta por Denominaciones
- **Objetivo:** Proveer una calculadora interactiva para el conteo de billetes y monedas en Soles peruanos, calculando la diferencia exacta ($\Delta$) frente al saldo teórico.
- **Rol Actor:** `CAJERO`, `ADMINISTRADOR`
- **Entradas:**
  - Obligatorias: Cantidades enteras (>= 0) para cada denominación:
    - Billetes: S/ 200, S/ 100, S/ 50, S/ 20, S/ 10.
    - Monedas: S/ 5, S/ 2, S/ 1, S/ 0.50, S/ 0.20, S/ 0.10.
  - Condicional: `justificacion_descuadre` (VARCHAR(200), obligatoria si la diferencia $\Delta \neq 0.00$).
- **Salidas y Efectos en BD:**
  - Cálculo en memoria y vista previa del total físico declarado vs. saldo teórico esperado.
  - Presentación visual de la discrepancia: verde si $\Delta = 0.00$, ámbar/rojo si $\Delta \neq 0.00$.
- **Precondiciones:**
  - Turno de caja en estado `Abierta`.
- **Poscondiciones:**
  - Habilitación condicionada del botón para proceder al cierre definitivo de caja (RF-08).

#### RF-08 (C8): Cierre Definitivo e Irreversible del Turno de Caja
- **Código Tarea:** C8
- **Nombre:** Cierre Definitivo e Irreversible de Turno
- **Objetivo:** Sellar matemáticamente la caja del turno, registrando los totales finales, la diferencia física y bloqueando cualquier alteración posterior.
- **Rol Actor:** `CAJERO`, `ADMINISTRADOR`
- **Entradas:**
  - Obligatorias: Confirmación explícita mediante diálogo descriptivo cuantitativo; `monto_cierre_real` (proveniente de RF-07).
  - Opcionales: `observaciones_cierre` (VARCHAR(250)).
- **Salidas y Efectos en BD:**
  - Actualización en tabla `caja_turno`: `monto_cierre_real`, `fecha_cierre = NOW()`, `estado_caja = 'Cerrada'`.
  - Emisión de snapshot inmutable para impresión o exportación de ticket de cierre.
- **Precondiciones:**
  - Turno de caja en estado `Abierta`.
  - Arqueo físico (RF-07) debidamente completado y justificado si existe descuadre.
  - Advertencia obligatoria si existen hojas de ruta en despacho aún en tránsito.
- **Poscondiciones:**
  - El turno pasa a estado `Cerrada`.
  - Queda terminantemente bloqueada la edición o ingreso de pagos, gastos o liquidaciones sobre este turno.
  - La pantalla de caja conmuta al estado de "Turno Cerrado", requiriendo apertura de un nuevo turno para operar.

#### RF-09 (C9): Historial y Registro Cronológico de Movimientos de Caja
- **Código Tarea:** C9
- **Nombre:** Bitácora Cronológica de Movimientos de Caja
- **Objetivo:** Registrar y listar de forma inmutable cada transacción que afecte el efectivo o saldo digital durante el turno (aperturas, pagos validados, gastos, liquidaciones).
- **Rol Actor:** `CAJERO`, `ADMINISTRADOR`
- **Entradas:**
  - Filtros opcionales: tipo de movimiento (Ingreso Digital, Ingreso Efectivo Mostrador, Liquidación Ruta, Gasto Operativo).
- **Salidas y Efectos en BD:**
  - Lectura unificada de asientos cronológicos ordenados de forma descendente por timestamp (`fecha_registro`).
- **Precondiciones:**
  - Turno de caja seleccionado o en curso.
- **Poscondiciones:**
  - Visualización del balance progresivo acumulado tras cada transacción.

---

### 3.2 Sección 2: Despacho y Rutas (`/planta/despacho`)

#### RF-10 (R1): Monitoreo en Tiempo Real de Choferes y Unidades Activas
- **Código Tarea:** R1
- **Nombre:** Monitoreo de Choferes y Flota en Vivo
- **Objetivo:** Visualizar en una tabla centralizada todas las unidades vehiculares, choferes asignados, rutas activas, estado operativo y hora de salida.
- **Rol Actor:** `SUPERVISOR_PLANTA`, `ADMINISTRADOR`, `CHOFER` (solo lectura de su fila)
- **Entradas:**
  - Filtros opcionales: fecha de despacho, estado de ruta (`Planificada`, `En Ruta`, `Liquidada`, `Cancelada`).
- **Salidas y Efectos en BD:**
  - Consulta sobre tablas `hoja_ruta`, `vehiculo`, `usuario` y conteo de `parada_ruta`.
- **Precondiciones:**
  - Rol autorizado.
- **Poscondiciones:**
  - Renderizado de la tabla operativa con indicadores de avance (ej. 8/12 paradas entregadas).

#### RF-11 (R2): Asignación y Consolidación de Pedidos en Hoja de Ruta
- **Código Tarea:** R2
- **Nombre:** Creación y Asignación de Hoja de Ruta
- **Objetivo:** Asignar un lote de pedidos comerciales en estado `Pendiente` a un vehículo y chofer para conformar la hoja de ruta del turno.
- **Rol Actor:** `SUPERVISOR_PLANTA`, `ADMINISTRADOR`
- **Entradas:**
  - Obligatorias: `id_vehiculo` (INT), `id_usuario_chofer` (INT), `fecha_despacho` (DATE), `turno_despacho` (VARCHAR), lista de `id_pedido` seleccionados.
- **Salidas y Efectos en BD:**
  - Inserción en tabla `hoja_ruta`: `codigo_ruta = 'HR-YYYYMMDD-XX'`, `bidones_cargados_salida = SUM(pedido.cantidad)`, `estado_ruta = 'Planificada'`.
  - Inserción masiva en `parada_ruta`: orden de visita secuencial por pedido (`numero_orden_visita`).
  - Actualización en `pedido`: `estado_pedido = 'Asignado a Ruta'`.
  - Actualización en `inventario_bidon`: decremento de `stock_llenos_planta` en la cantidad cargada y transferencia a tránsito.
- **Precondiciones:**
  - Los pedidos seleccionados deben estar en estado `Pendiente`.
  - La sumatoria total de bidones no debe superar la capacidad de carga nominal del vehículo (`vehiculo.capacidad_bidones`, ej. 40 o 50 bidones).
  - El stock de llenos en planta (`stock_llenos_planta`) debe ser suficiente para abastecer la carga.
- **Poscondiciones:**
  - Se genera la hoja de ruta imprimible para el conductor.
  - La unidad pasa a estado operativo "En Ruta" al confirmarse la salida de planta.

#### RF-12 (R3): Liquidación Integral de Chofer al Cierre de Ruta
- **Código Tarea:** R3
- **Nombre:** Rendición de Cuentas y Liquidación Integral de Chofer
- **Objetivo:** Formalizar el retorno del conductor a planta mediante una rendición integral que verifique en un solo paso el efectivo cobrado, los envases vacíos devueltos y las firmas de conformidad.
- **Rol Actor:** `SUPERVISOR_PLANTA`, `ADMINISTRADOR`
- **Entradas:**
  - Obligatorias: `id_hoja_ruta` (INT), `total_efectivo_rendido` (DECIMAL >= 0.00), `bidones_retornados_vacios` (INT >= 0).
  - Condicionales: declaración de roturas/mermas (RF-13), justificación de dinero faltante si difiere de las cobranzas registradas en paradas.
- **Salidas y Efectos en BD (Transacción Atómica ACID):**
  - Actualización en `hoja_ruta`: `total_efectivo_rendido`, `bidones_retornados_vacios`, `estado_ruta = 'Liquidada'`.
  - Disparo de crédito automático hacia `caja_turno` del turno activo en planta (RF-06).
  - Actualización en `inventario_bidon`: incremento de `stock_vacios_planta` con los envases devueltos.
- **Precondiciones:**
  - La hoja de ruta debe encontrarse en estado `En Ruta`.
  - Todas las paradas (`parada_ruta`) deben estar marcadas como `Entregada` o `No Entregada/Rechazada`.
- **Poscondiciones:**
  - La ruta pasa a estado inmutable `Liquidada`.
  - El vehículo queda liberado en estado "Disponible".
  - El cajero recibe el crédito en la gaveta teórica en tiempo real.

#### RF-13 (R4): Registro de Incidencias y Mermas de Envases en Ruta
- **Código Tarea:** R4
- **Nombre:** Registro de Incidencia de Transporte y Merma en Ruta
- **Objetivo:** Documentar roturas, fisuras por transporte o rechazos de envases ocurridos durante el trayecto, ajustando el inventario sin perjudicar el balance del cliente ni la rendición del chofer.
- **Rol Actor:** `SUPERVISOR_PLANTA`, `ADMINISTRADOR`
- **Entradas:**
  - Obligatorias: `id_hoja_ruta` (INT), `id_parada` (INT opcional si ocurrió entre paradas), `cantidad_deteriorada` (INT >= 1), `tipo_falla_rotura` (ENUM: `FISURA_BASE`, `ROTURA_CUELLO`, `GOLPE_LATERAL`, `CAIDA_VEHICULO`), `motivo_baja` (VARCHAR(150)).
- **Salidas y Efectos en BD:**
  - Inserción en tabla `registro_merma`: `origen_merma = 'Ruta Reparto'`, cantidad, tipo de falla, motivo.
  - Actualización en `inventario_bidon`: incremento directo en `stock_mermas_bajas`.
- **Precondiciones:**
  - Hoja de ruta activa en estado `En Ruta` o en proceso de liquidación.
- **Poscondiciones:**
  - Los envases rotos se descuentan de la obligación de retorno del chofer.
  - El parque total patrimonial conserva su balance registrando la baja como merma.

#### RF-14 (R5): Trazabilidad Cronológica y Timeline de Entregas del Día
- **Código Tarea:** R5
- **Nombre:** Timeline de Entregas y Trazabilidad de Paradas
- **Objetivo:** Ofrecer una visualización cronológica secuencial de las visitas realizadas por cada chofer (hora programada vs. hora real de visita y cobranza efectuada).
- **Rol Actor:** `SUPERVISOR_PLANTA`, `ADMINISTRADOR`
- **Entradas:**
  - Selección de `id_hoja_ruta`.
- **Salidas y Efectos en BD:**
  - Lectura de `parada_ruta` ordenada por `numero_orden_visita`.
- **Precondiciones:**
  - Hoja de ruta generada.
- **Poscondiciones:**
  - Gráfico visual de línea de tiempo con estados coloreados (Verde: Entregado, Azul: En camino, Ámbar: Pendiente, Rojo: No entregado con retraso).

#### RF-15 (R6): Control y Conciliación del Balance de Envases por Chofer
- **Código Tarea:** R6
- **Nombre:** Conciliación de Envases por Unidad de Transporte
- **Objetivo:** Auditar matemáticamente que los bidones llenos salidos en la unidad coincidan exactamente con: envases vacíos retornados + envases retenidos en custodia de clientes + mermas reportadas.
- **Rol Actor:** `SUPERVISOR_PLANTA`, `ADMINISTRADOR`
- **Entradas:**
  - `id_hoja_ruta`.
- **Salidas y Efectos en BD:**
  - Evaluación de la ecuación de balance de ruta:
    $$\text{Llenos Salida} = \text{Vacíos Retornados} + \sum \text{Diferencia Canje Clientes} + \text{Mermas Ruta}$$
  - Indicador numérico de balance: si el resultado es 0, ruta balanceada; si es negativo, alerta de envases no justificados.
- **Precondiciones:**
  - Hoja de ruta en liquidación.
- **Poscondiciones:**
  - Identificación inmediata de pérdidas o descalces de envases en la flota vehicular.

---

### 3.3 Sección 3: Inventario de Bidones (`/planta/inventario`)

#### RF-16 (I1): Monitoreo de Distribución Cuádruple del Parque de Bidones
- **Código Tarea:** I1
- **Nombre:** Monitor Cuádruple de Distribución de Stock
- **Objetivo:** Mostrar en la parte superior de la vista de inventario los contadores en tiempo real de los 4 estados físicos de los bidones: llenos en planta, vacíos en planta, en custodia de clientes y mermas dadas de baja.
- **Rol Actor:** `SUPERVISOR_PLANTA`, `ADMINISTRADOR`
- **Entradas:**
  - Ninguna (consulta automática en tiempo real al cargar la sección).
- **Salidas y Efectos en BD:**
  - Lectura de `inventario_bidon`: `stock_llenos_planta`, `stock_vacios_planta`, `stock_clientes_custodia`, `stock_mermas_bajas`, `total_parque_empresa`.
- **Precondiciones:**
  - Usuario con permisos de visualización en inventario.
- **Poscondiciones:**
  - Presentación en franja compacta sin tarjetas anidadas, verificando que la suma de los 4 compartimentos equivalga al 100% del parque total registrado.

#### RF-17 (I2): Registro Transaccional de Llenado Rápido de Bidones
- **Código Tarea:** I2
- **Nombre:** Registro Rápido de Llenado y Envasado
- **Objetivo:** Registrar la conversión inmediata de bidones vacíos higienizados en bidones con agua purificada listos para distribución comercial.
- **Rol Actor:** `SUPERVISOR_PLANTA` (perfil operador de planta), `ADMINISTRADOR`
- **Entradas:**
  - Obligatorias: `cantidad_llenado` (INT > 0).
  - Opcionales: `observaciones_tanda` (VARCHAR(100)).
- **Salidas y Efectos en BD (Transacción Atómica ACID):**
  - Actualización en `inventario_bidon`:
    - `stock_vacios_planta = stock_vacios_planta - cantidad_llenado`
    - `stock_llenos_planta = stock_llenos_planta + cantidad_llenado`
  - Inserción en `movimiento_inventario`: `tipo_movimiento = 'Llenado Producción'`, `cantidad_bidones = cantidad_llenado`, `origen_ubicacion = 'Área Vacíos Planta'`, `destino_ubicacion = 'Área Producto Terminado'`.
- **Precondiciones:**
  - La `cantidad_llenado` debe ser estrictamente menor o igual al valor actual de `stock_vacios_planta`.
- **Poscondiciones:**
  - Actualización instantánea de los contadores en la vista.
  - Generación del asiento correspondiente en el log de auditoría de movimientos.

#### RF-18 (I3): Conteo Físico y Conciliación Diaria de Inventario (Cuadre Diario)
- **Código Tarea:** I3
- **Nombre:** Conteo Físico y Cuadre Diario de Inventario
- **Objetivo:** Ejecutar la auditoría física obligatoria al final de la jornada en planta para conciliar los bidones contados en piso contra el saldo teórico del sistema.
- **Rol Actor:** `SUPERVISOR_PLANTA`, `ADMINISTRADOR`
- **Entradas:**
  - Obligatorias: `conteo_fisico_llenos` (INT >= 0), `conteo_fisico_vacios` (INT >= 0), `turno_auditoria` (VARCHAR).
  - Condicional: `motivo_descuadre` (ENUM obligatorio si la diferencia $\Delta \neq 0$: `ENVASE_NO_RETORNADO`, `ROTURA_NO_REGISTRADA`, `ERROR_CONTEO_PREVIO`, `DESGASTE_IRRECUPERABLE`, `OTRO`).
- **Salidas y Efectos en BD:**
  - Inserción en tabla `cuadre_diario_inventario`:
    - `conteo_fisico_total = conteo_fisico_llenos + conteo_fisico_vacios`
    - `saldo_teorico_esperado = stock_llenos_planta + stock_vacios_planta`
    - `diferencia_balance = conteo_fisico_total - saldo_teorico_esperado`
    - `resultado_evaluacion = (diferencia_balance == 0 ? 'Conforme' : 'Descuadre Detectado')`
    - `motivo_descuadre`.
- **Precondiciones:**
  - No deben existir transferencias de llenado o despachos en curso de ejecución durante el conteo.
- **Poscondiciones:**
  - Registro de auditoría sellado. Si existe descuadre justificado, el sistema permite al administrador aplicar el ajuste formal correspondiente en el stock.

#### RF-19 (I4): Registro de Baja Definitiva de Envases por Merma en Planta
- **Código Tarea:** I4
- **Nombre:** Baja Definitiva de Envase por Merma en Planta
- **Objetivo:** Retirar formal e irreversiblemente del circuito operativo aquellos envases que presenten daños físicos irreparables ocurridos dentro de las instalaciones de planta (caídas en envasado, fisura en prueba de presión, desgaste severo).
- **Rol Actor:** `SUPERVISOR_PLANTA`, `ADMINISTRADOR`
- **Entradas:**
  - Obligatorias: `cantidad_baja` (INT >= 1), `compartimento_origen` (ENUM: `stock_vacios_planta`, `stock_llenos_planta`), `tipo_falla_rotura` (ENUM: `FISURA_CUERPO`, `FONDO_EXPANDIDO`, `PERFORACION`, `CONTAMINACION_QUIMICA`), `motivo_baja` (VARCHAR(150)).
  - Confirmación explícita cuantitativa descriptiva.
- **Salidas y Efectos en BD:**
  - Inserción en `registro_merma`: `origen_merma = 'Planta Producción'`, datos de falla y motivo.
  - Actualización en `inventario_bidon`: decremento del compartimento de origen e incremento proporcional en `stock_mermas_bajas`.
  - Inserción en `movimiento_inventario`: `tipo_movimiento = 'Baja Definitiva Merma'`.
- **Precondiciones:**
  - El compartimento de origen seleccionado debe poseer un stock mayor o igual a `cantidad_baja`.
- **Poscondiciones:**
  - Los bidones quedan deshabilitados permanentemente para el llenado y distribución comercial.

#### RF-20 (I5): Registro de Incorporación de Lote de Bidones Nuevos
- **Código Tarea:** I5
- **Nombre:** Incorporación de Lote de Envases Vírgenes de 20L
- **Objetivo:** Dar de alta un lote de bidones nuevos adquiridos de fabricante, incrementando el parque total patrimonial de la empresa y alimentando el stock de vacíos en planta.
- **Rol Actor:** `ADMINISTRADOR`
- **Entradas:**
  - Obligatorias: `cantidad_nuevos` (INT > 0), `proveedor` (VARCHAR(100)), `costo_unitario` (DECIMAL > 0.00).
  - Opcionales: `numero_factura_compra` (VARCHAR(30)), `fecha_adquisicion` (DATE).
- **Salidas y Efectos en BD:**
  - Actualización en `inventario_bidon`:
    - `total_parque_empresa = total_parque_empresa + cantidad_nuevos`
    - `stock_vacios_planta = stock_vacios_planta + cantidad_nuevos`
  - Inserción en `movimiento_inventario`: `tipo_movimiento = 'Ingreso Bidones Nuevos'`, `origen_ubicacion = proveedor`, `destino_ubicacion = 'Área Vacíos Planta'`.
- **Precondiciones:**
  - Rol estricto `ADMINISTRADOR`.
- **Poscondiciones:**
  - El parque total de envases aumenta oficialmente en la base patrimonial de la empresa.

#### RF-21 (I6): Consulta de Historial y Trazabilidad de Movimientos de Stock
- **Código Tarea:** I6
- **Nombre:** Consulta de Historial de Movimientos de Inventario
- **Objetivo:** Proporcionar una tabla auditora detallada con la totalidad de transferencias, llenados, mermas, ingresos y cuadres de stock ejecutados en planta.
- **Rol Actor:** `SUPERVISOR_PLANTA`, `ADMINISTRADOR`
- **Entradas:**
  - Filtros opcionales: `tipo_movimiento`, rango de fechas (`fecha_desde`, `fecha_hasta`).
- **Salidas y Efectos en BD:**
  - Lectura de registros de `movimiento_inventario`.
- **Precondiciones:**
  - Usuario autorizado.
- **Poscondiciones:**
  - Listado cronológico con paginación o virtualización de hasta 500 registros con tiempo de respuesta <100ms.

---

### 3.4 Sección 4: Clientes B2B (`/planta/clientes`)

#### RF-22 (CL1): Búsqueda Predictiva y Directorio Comercial de Clientes B2B
- **Código Tarea:** CL1
- **Nombre:** Búsqueda Predictiva y Directorio B2B
- **Objetivo:** Localizar de manera ágil a cualquier cliente corporativo mediante búsqueda en tiempo real por número de documento (RUC/DNI), razón social, nombre de contacto o distrito de reparto.
- **Rol Actor:** `CAJERO` (solo lectura), `SUPERVISOR_PLANTA` (solo lectura), `ADMINISTRADOR` (lectura/escritura)
- **Entradas:**
  - `termino_busqueda` (VARCHAR, mínimo 2 caracteres para activar filtro).
  - Filtro opcional por distrito (Chimbote Centro, Nuevo Chimbote, Coishco, etc.).
- **Salidas y Efectos en BD:**
  - Lectura de registros de `cliente` con datos vinculados de `direccion_entrega` y `usuario`.
- **Precondiciones:**
  - Ninguna.
- **Poscondiciones:**
  - Despliegue de tabla densa con resaltado del término coincidente y estado de cuenta comercial.

#### RF-23 (CL2): Control de Saldo y Cupo de Envases Retornables en Custodia
- **Código Tarea:** CL2
- **Nombre:** Monitor de Saldo y Cupo de Envases en Custodia
- **Objetivo:** Monitorear permanentemente la cantidad neta de bidones retornables de 20L que cada cliente tiene en su poder (`saldo_envases_custodia`) frente a su límite máximo autorizado.
- **Rol Actor:** `CAJERO`, `SUPERVISOR_PLANTA`, `ADMINISTRADOR`
- **Entradas:**
  - Selección de cliente en el directorio (`id_cliente`).
- **Salidas y Efectos en BD:**
  - Cálculo de porcentaje de utilización del cupo (`saldo_envases_custodia / cupo_maximo_autorizado * 100`).
  - Alerta visual en tabla (Verde: <75%, Ámbar: 75%-99%, Rojo: >=100% de ocupación).
- **Precondiciones:**
  - Cliente registrado en el sistema.
- **Poscondiciones:**
  - Si el cliente excede su límite y solicita bidones adicionales, el sistema bloquea el despacho de envases en préstamo sin el cobro mandatorio de fianza/garantía de S/ 25.00 por cada envase extra.

#### RF-24 (CL3): Consulta de Ficha Técnica e Historial de Pedidos por Cliente
- **Código Tarea:** CL3
- **Nombre:** Ficha Técnica Lateral e Historial de Compras
- **Objetivo:** Desplegar un panel lateral deslizable (Sheet/Drawer) al seleccionar un cliente, mostrando su dirección geolocalizada, contactos, condiciones comerciales y el historial cronológico de pedidos y pagos.
- **Rol Actor:** `CAJERO`, `SUPERVISOR_PLANTA`, `ADMINISTRADOR`
- **Entradas:**
  - Clic en la fila del cliente (`id_cliente`).
- **Salidas y Efectos en BD:**
  - Consulta de `pedido` (`WHERE id_cliente = :id_cliente ORDER BY fecha_emision DESC`) y detalle de envases intercambiados.
- **Precondiciones:**
  - Selección de registro en tabla.
- **Poscondiciones:**
  - Apertura del panel lateral con micro-transición fluida de 140ms sin bloqueo del scroll de la tabla subyacente.

#### RF-25 (CL4): Detección y Gestión de Alertas de Clientes B2B Inactivos
- **Código Tarea:** CL4
- **Nombre:** Detección de Clientes Inactivos en Riesgo de Fuga
- **Objetivo:** Identificar automáticamente a aquellos clientes comerciales habituales que acumulen más de 15 o más de 30 días sin registrar un nuevo pedido, priorizando aquellos que retienen envases en custodia.
- **Rol Actor:** `SUPERVISOR_PLANTA`, `ADMINISTRADOR`
- **Entradas:**
  - Filtro por umbral de inactividad (>15 días, >30 días).
- **Salidas y Efectos en BD:**
  - Cálculo de días transcurridos: `CURRENT_DATE - MAX(pedido.fecha_emision)`.
- **Precondiciones:**
  - Base de datos con historial de pedidos.
- **Poscondiciones:**
  - Lista filtrada con indicador de días de inactividad, envases por recuperar y botón de acción directa para llamada telefónica o mensajería WhatsApp corporativa.

#### RF-26 (CL5): Ranking Comercial por Volumen de Bidones y Facturación
- **Código Tarea:** CL5
- **Nombre:** Ranking Comercial B2B por Volumen y Recaudación
- **Objetivo:** Clasificar a la cartera de clientes según el volumen físico de bidones de 20L consumidos y el total facturado en el período seleccionado.
- **Rol Actor:** `ADMINISTRADOR`
- **Entradas:**
  - Selector de período: Mes Actual, Trimestre, Año, Histórico Acumulado.
- **Salidas y Efectos en BD:**
  - Consulta agregada: `SUM(detalle_pedido.cantidad)` y `SUM(pedido.monto_total)` agrupado por `cliente.id_cliente` ordenado descendentemente.
- **Precondiciones:**
  - Rol `ADMINISTRADOR`.
- **Poscondiciones:**
  - Tabla ordenada de los clientes de mayor impacto con porcentaje de contribución al volumen total de la empresa.

#### RF-27 (CL6): Registro y Alta de Nuevo Cliente Comercial B2B
- **Código Tarea:** CL6
- **Nombre:** Registro y Alta de Cliente B2B
- **Objetivo:** Registrar un nuevo cliente comercial en la plataforma con validación formal de su número de identificación fiscal (RUC de 11 dígitos o DNI de 8 dígitos) y georreferenciación de su dirección de entrega.
- **Rol Actor:** `ADMINISTRADOR`
- **Entradas:**
  - Obligatorias: `tipo_documento` (RUC o DNI), `numero_documento` (formato exacto 11 u 8 dígitos numéricos), `razon_social` (VARCHAR(120)), `contacto_encargado` (VARCHAR(80)), `telefono` (VARCHAR(20)), `direccion_texto` (VARCHAR(200)), `distrito` (VARCHAR(50)).
  - Opcionales: `email` (VARCHAR(100)), `referencia` (VARCHAR(150)), `coordenadas_gps` (VARCHAR(60)).
- **Salidas y Efectos en BD (Transacción Atómica ACID):**
  - Inserción en tabla `usuario`: creación de cuenta con rol `CLIENTE_B2B` (Nivel 1), contraseña inicial generada y encriptada con Bcrypt.
  - Inserción en tabla `cliente`: vinculación de `id_usuario`, documento, razón social y `saldo_envases_custodia = 0`.
  - Inserción en tabla `direccion_entrega`: registro como dirección principal (`es_principal = true`).
- **Precondiciones:**
  - El `numero_documento` no debe existir previamente en la tabla `cliente`.
  - El `telefono` y `email` (si se provee) deben ser únicos en la tabla `usuario`.
- **Poscondiciones:**
  - El cliente queda habilitado inmediatamente para emitir pedidos comerciales y recibir repartos de planta.

---

### 3.5 Sección 5: Reportes y Análisis (`/planta/reportes`)

#### RF-28 (RE1): Panel de Indicadores Clave de Rendimiento (KPIs Ejecutivos)
- **Código Tarea:** RE1
- **Nombre:** Franja Superior de KPIs Ejecutivos de Planta
- **Objetivo:** Desplegar una franja horizontal compacta con 6 indicadores macro del desempeño del negocio para el período seleccionado: Ingresos Totales (S/), Gastos Totales (S/), Margen Operativo Neto (S/ y %), Bidones Totales Despachados, Ticket Promedio por Pedido (S/) y Saldo Neto de Envases en Calle.
- **Rol Actor:** `ADMINISTRADOR`, `SUPERVISOR_PLANTA` (solo lectura)
- **Entradas:**
  - Selector de período temporal (Hoy, Semana en curso, Mes actual, Año, Rango personalizado).
- **Salidas y Efectos en BD:**
  - Consultas agregadas de solo lectura sobre `pago`, `gasto_operativo`, `detalle_pedido` e `intercambio_envases`.
- **Precondiciones:**
  - Usuario con privilegios de reporte.
- **Poscondiciones:**
  - Renderizado en cuadrícula de alta densidad sin sombras excesivas ni degradados, con cifras formateadas en `tabular-nums` alineadas a la derecha.

#### RF-29 (RE2): Análisis Temporal de Ventas (Facturación S/ y Volumen de Bidones)
- **Código Tarea:** RE2
- **Nombre:** Gráficos Temporales de Facturación y Volumen
- **Objetivo:** Graficar la evolución cronológica de la recaudación monetaria en Soles mediante un gráfico de áreas planas (`AreaChart`) y el volumen físico de bidones de 20L comercializados mediante un gráfico de barras (`BarChart`), permitiendo comparativas periódicas.
- **Rol Actor:** `ADMINISTRADOR`
- **Entradas:**
  - Período de consolidación (diario, semanal, mensual).
- **Salidas y Efectos en BD:**
  - Consulta agregada temporal (agrupada por fecha de emisión de pedidos y pagos validados).
- **Precondiciones:**
  - Rol `ADMINISTRADOR`.
- **Poscondiciones:**
  - Renderizado de Recharts sin degradados SVG (`linearGradient` prohibido; uso exclusivo de colores sólidos o semitransparencias planas con `fillOpacity={0.1}`).

#### RF-30 (RE3): Análisis Comparativo de Rentabilidad (Ingresos vs Gastos vs Margen)
- **Código Tarea:** RE3
- **Nombre:** Curva Comparativa de Rentabilidad Operativa
- **Objetivo:** Superponer en un gráfico de líneas multilínea interactivo (`LineChart`) el flujo de ingresos validados frente al acumulado de gastos operativos desembolsados, calculando la curva de ganancia neta.
- **Rol Actor:** `ADMINISTRADOR`
- **Entradas:**
  - Rango de fechas.
  - Toggles interactivos para activar/desactivar series (Línea de Ingresos, Línea de Gastos, Línea de Margen Neto).
- **Salidas y Efectos en BD:**
  - Cruce de datos temporales entre `pago` y `gasto_operativo`.
- **Precondiciones:**
  - Rol `ADMINISTRADOR`.
- **Poscondiciones:**
  - Visualización gráfica que permite diagnosticar días con déficit operativo o picos de rentabilidad.

#### RF-31 (RE4): Matriz de Patrón de Demanda y Concentración Horaria/Semanal
- **Código Tarea:** RE4
- **Nombre:** Análisis de Concentración de Demanda por Horarios y Días
- **Objetivo:** Identificar las franjas horarias punta (8:00 AM - 1:00 PM vs. 2:00 PM - 6:00 PM) y los días de mayor concentración de pedidos de agua de la semana para optimizar la programación de rutas y turnos de envasado.
- **Rol Actor:** `ADMINISTRADOR`
- **Entradas:**
  - Período de análisis.
- **Salidas y Efectos en BD:**
  - Agrupación por día de la semana (`EXTRACT(DOW FROM fecha_emision)`) y bloque horario.
- **Precondiciones:**
  - Rol `ADMINISTRADOR`.
- **Poscondiciones:**
  - Gráfico de barras bidireccional que sustenta la toma de decisiones sobre despacho de choferes.

#### RF-32 (RE5): Generación de Reporte Ejecutivo Imprimible y Exportable a PDF
- **Código Tarea:** RE5
- **Nombre:** Exportación e Impresión Limpia de Reportes
- **Objetivo:** Disparar un motor de impresión y exportación en formato PDF limpio que elimine barras de navegación, botones, selectores y artefactos de interfaz web, aplicando una hoja de estilo tipográfica profesional `@media print`.
- **Rol Actor:** `ADMINISTRADOR`
- **Entradas:**
  - Clic en la acción de cabecera "Exportar / Imprimir".
- **Salidas y Efectos en BD:**
  - Ejecución de `window.print()` con CSS adaptativo para hoja tamaño A4 con membrete institucional de StarLife S.A.C.
- **Precondiciones:**
  - Datos de reporte cargados en pantalla.
- **Poscondiciones:**
  - Documento impreso o archivo PDF descargable con tablas tabulares legibles, membrete fiscal y firmas de conformidad de gerencia.

#### RF-33 (RE6): Desglose Proporcional y Jerárquico de Gastos por Categoría
- **Código Tarea:** RE6
- **Nombre:** Desglose Estructural de Egresos de Planta
- **Objetivo:** Presentar una lista estructurada con barras horizontales de proporción que muestre el peso relativo porcentual de cada concepto de gasto (combustible vehicular, energía eléctrica de planta, insumos de envasado, mantenimiento preventivo de osmosis, etc.) sobre el total de egresos.
- **Rol Actor:** `ADMINISTRADOR`
- **Entradas:**
  - Período de consulta.
- **Salidas y Efectos en BD:**
  - Agrupación sobre `gasto_operativo` por `categoria_gasto` con cálculo porcentual relativo.
- **Precondiciones:**
  - Existencia de gastos en el período.
- **Poscondiciones:**
  - Listado ordenado descendentemente por monto con indicador de porcentaje sobre el 100% de los egresos.

---

### 3.6 Sección 6: Configuración del Sistema (`/planta/configuracion`)

#### RF-34 (CF1): Gestión y Auditoría del Parque Total Patrimonial de Envases
- **Código Tarea:** CF1
- **Nombre:** Configuración del Parque Total Patrimonial de Bidones
- **Objetivo:** Configurar de forma centralizada y segura el número total de bidones de 20L de policarbonato que integran el patrimonio global de la empresa (`total_parque_empresa`), sirviendo como base matemática invariable del sistema de inventarios.
- **Rol Actor:** `ADMINISTRADOR`
- **Entradas:**
  - Obligatorias: `nuevo_parque_total` (INT > 0), `motivo_ajuste_patrimonial` (VARCHAR(200)).
  - Confirmación descriptiva con contraseña de administrador.
- **Salidas y Efectos en BD:**
  - Actualización en tabla `inventario_bidon`: `total_parque_empresa = nuevo_parque_total`.
  - Inserción en log de auditoría del sistema con registro de usuario y timestamp.
- **Precondiciones:**
  - Rol estricto `ADMINISTRADOR`.
  - El `nuevo_parque_total` debe ser estrictamente mayor o igual a la sumatoria de envases actualmente retenidos por clientes (`stock_clientes_custodia`).
- **Poscondiciones:**
  - Se recalcula la base patrimonial de las 4 proporciones de stock en todo el sistema.

#### RF-35 (CF2): Configuración y Mantenimiento de Categorías de Gastos Operativos
- **Código Tarea:** CF2
- **Nombre:** Administración de Categorías de Gastos Operativos
- **Objetivo:** Crear, activar, editar o deshabilitar conceptos habilitados para egresos de caja chica de planta, asociando a cada categoría un icono SVG semántico de Lucide (erradicando el uso de emojis).
- **Rol Actor:** `ADMINISTRADOR`
- **Entradas:**
  - Obligatorias: `nombre_categoria` (VARCHAR(50)), `icono_lucide` (VARCHAR(40): ej. `Fuel`, `Zap`, `Wrench`, `Package`, `Users`, `Receipt`), `estado_activo` (BOOLEAN).
- **Salidas y Efectos en BD:**
  - Inserción o actualización en catálogo maestro de categorías de gastos.
- **Precondiciones:**
  - Rol `ADMINISTRADOR`.
  - No se permite eliminar físicamente una categoría si ya posee registros asociados en la tabla `gasto_operativo` (solo se permite marcar `estado_activo = false`).
- **Poscondiciones:**
  - Las categorías activas se reflejan de inmediato en el modal de registro de gastos del cajero (RF-04).

#### RF-36 (CF3): Definición de Parámetros de Turnos Operativos y Horarios de Corte
- **Código Tarea:** CF3
- **Nombre:** Configuración de Turnos y Horarios de Corte de Planta
- **Objetivo:** Parametrizar las horas de apertura, corte intermedio y cierre de los turnos de trabajo de planta (Turno Mañana: ej. 08:00 - 13:00; Turno Tarde: ej. 14:00 - 18:00).
- **Rol Actor:** `ADMINISTRADOR`
- **Entradas:**
  - Horas de inicio y fin para cada turno (`TIME`), margen de tolerancia para arqueo (minutos).
- **Salidas y Efectos en BD:**
  - Actualización en parámetros generales de configuración de turnos.
- **Precondiciones:**
  - Rol `ADMINISTRADOR`. La hora de inicio debe ser cronológicamente anterior a la hora de fin.
- **Poscondiciones:**
  - Ajuste de los valores predeterminados para la apertura de turnos de caja y filtros temporales de reportes.

#### RF-37 (CF4): Directorio de Usuarios, Roles y Asignación de Permisos de Acceso
- **Código Tarea:** CF4
- **Nombre:** Gestión de Usuarios y Credenciales de Acceso
- **Objetivo:** Administrar las cuentas del personal operativo de planta (cajeros, supervisores, choferes), gestionando altas, cambios de rol, restablecimiento seguro de contraseñas y suspensión de acceso.
- **Rol Actor:** `ADMINISTRADOR`
- **Entradas:**
  - Obligatorias: `nombre_completo` (VARCHAR(100)), `id_rol` (INT vinculando a tabla `rol`), `email` o `telefono`, `password` (mínimo 8 caracteres, encriptada con Bcrypt).
- **Salidas y Efectos en BD:**
  - Inserción o actualización en tabla `usuario`.
- **Precondiciones:**
  - Rol `ADMINISTRADOR`.
  - El usuario administrador no puede revocar sus propios permisos de administración ni desactivar su propia cuenta.
- **Poscondiciones:**
  - Control de acceso inmediato aplicado a las sesiones de los colaboradores.

#### RF-38 (CF5): Matriz de Precios de Venta B2B y Tarifas de Reposición de Envases
- **Código Tarea:** CF5
- **Nombre:** Matriz de Precios Comerciales y Tarifas de Envases
- **Objetivo:** Establecer y actualizar los precios base de comercialización para el líquido purificado con canje 1x1 (`BID-20L-PUR`, ej. S/ 12.00) y el costo patrimonial de reposición/venta de envase físico nuevo sin canje (`ENV-20L-VACIO`, ej. S/ 25.00).
- **Rol Actor:** `ADMINISTRADOR`
- **Entradas:**
  - Obligatorias: `id_producto`, `nuevo_precio_base_b2b` (DECIMAL(10,2) > 0.00).
- **Salidas y Efectos en BD:**
  - Actualización en tabla `producto`: `precio_base_b2b = nuevo_precio_base_b2b`.
- **Precondiciones:**
  - Rol `ADMINISTRADOR`. El precio ingresado debe ser positivo mayor a cero.
- **Poscondiciones:**
  - Los nuevos pedidos emitidos adoptan la tarifa actualizada sin alterar retroactivamente los subtotales de pedidos previamente facturados.

#### RF-39 (CF6): Configuración de Datos Fiscales y Perfil Institucional de Planta
- **Código Tarea:** CF6
- **Nombre:** Configuración del Perfil Institucional y Fiscal de Planta
- **Objetivo:** Administrar los datos legales, comerciales y de localización física de la sede central de StarLife S.A.C. en Chimbote para impresión de tickets, encabezados de hojas de ruta y reportes oficiales.
- **Rol Actor:** `ADMINISTRADOR`
- **Entradas:**
  - Obligatorias: Razón Social ("STARLIFE S.A.C."), RUC (20608912345), Dirección fiscal en Chimbote/Nuevo Chimbote, Teléfono de contacto institucional.
- **Salidas y Efectos en BD:**
  - Actualización en tabla de metadatos corporativos de la empresa.
- **Precondiciones:**
  - Rol `ADMINISTRADOR`. Validación de RUC válido de 11 dígitos que inicie con 20.
- **Poscondiciones:**
  - Actualización en tiempo real de los encabezados de impresión física y exportaciones PDF.

---

### 3.7 Componentes Transversales de Navegación y Shell (`/planta/*`)

#### RF-40 (SH1): Barra Lateral de Navegación (Sidebar 5+1 con Modo Pin, Hover y Estado Activo)
- **Código Tarea:** SH1 (Navegación / Shell)
- **Nombre:** Barra Lateral Ergonómica de 6 Rutas
- **Objetivo:** Proveer una navegación fluida y ergonómica a través de las 5 secciones operativas y la sección de configuración mediante un menú lateral colapsable (80px colapsado con solo iconos, 280px expandido al posar el cursor o fijar con botón Pin), persistiendo la preferencia en `localStorage`.
- **Rol Actor:** Todos los usuarios autorizados de planta (`ADMINISTRADOR`, `SUPERVISOR_PLANTA`, `CAJERO`, `CHOFER`).
- **Entradas:**
  - Interacción con botón `Pin` (toggle booleano), eventos de cursor `mouseenter` / `mouseleave`.
- **Salidas y Efectos en BD:**
  - Persistencia del estado fijado en `localStorage.getItem('starlife_sidebar_pinned')`.
  - No altera base de datos relacional.
- **Precondiciones:**
  - Sesión activa en el portal de planta.
- **Poscondiciones:**
  - Transición suave de 140ms (`transition-all duration-140 ease-out`) sin descalces de layout ni parpadeos.

#### RF-41 (SH2): Micro-badge Reactivo de Tareas Vivas (Vouchers Pendientes)
- **Código Tarea:** SH2 (Navegación / Shell)
- **Nombre:** Micro-badge de Tareas Vivas en Menú Lateral
- **Objetivo:** Informar al personal de forma no invasiva sobre la cantidad de pedidos con comprobantes digitales pendientes de validación mediante un micro-badge numérico sobre el icono de Caja en el menú lateral.
- **Rol Actor:** `CAJERO`, `ADMINISTRADOR`
- **Entradas:**
  - Consulta reactiva o evento de socket/storage con el conteo: `COUNT(pago WHERE estado_pago = 'Pendiente')`.
- **Salidas y Efectos en BD:**
  - Despliegue visual de badge numérico (`●3` o `3`) con fondo `bg-amber-600` o `bg-sky-700` y texto blanco. Si el conteo es cero (0), el badge desaparece por completo de la vista.
- **Precondiciones:**
  - Conteo numérico no nulo.
- **Poscondiciones:**
  - El cajero percibe de inmediato la existencia de trabajo vivo pendiente sin importar la sección en la que se encuentre navegando.

#### RF-42 (SH3): Barra Superior (Header Persistente con Estado de Turno y Reloj en Tiempo Real)
- **Código Tarea:** SH3 (Navegación / Shell)
- **Nombre:** Cabecera Superior Persistente con Estado de Turno y Reloj Operativo
- **Objetivo:** Proporcionar en todo momento orientación temporal y contextual al colaborador en planta mediante una barra superior fija que exhibe el nombre de la sede ("Planta Chimbote"), el estado del turno actual (Abierto con indicador verde / Cerrado con indicador gris), la fecha formateada en español peruano y un reloj digital con segundero en vivo utilizando números tabulares para evitar movimientos indeseados de interfaz.
- **Rol Actor:** Todos los roles.
- **Entradas:**
  - Tick de reloj del sistema (actualización por intervalo de 1000ms), estado de `caja_turno`.
- **Salidas y Efectos en BD:**
  - Renderizado contextual continuo de hora `HH:mm:ss` con clase CSS `tabular-nums` y badge de estado de turno.
- **Precondiciones:**
  - Carga del layout principal de planta.
- **Poscondiciones:**
  - Cero saltos visuales en la cabecera durante los cambios de segundo del reloj.

---

## 4. Reglas de Negocio Intransigibles

A continuación se formalizan con rigor matemático las 4 reglas cardinales que rigen la operación física y financiera de StarLife S.A.C.:

### 4.1 Regla 1: Manejo de Dinero, Gaveta Teórica y Arqueo por Denominación
1. **Apertura de Turno Mandatoria:** La jornada operativa en ventanilla de caja no puede iniciar sin un registro de apertura que fije el fondo de sencillo inicial (`monto_apertura`).
2. **Ecuación Continua del Saldo Teórico en Gaveta:**  
   En cualquier instante del turno, el efectivo físico que debe existir dentro del cajón portabilletes se calcula de forma unívoca mediante la siguiente ecuación:
   $$\text{Saldo Teórico Gaveta} = \text{Monto Apertura} + \sum \text{Efectivo Mostrador} + \sum \text{Efectivo Choferes Liquidados} - \sum \text{Gastos Operativos}$$
3. **Arqueo Físico por Denominación (BCRP):**  
   Al cierre de turno, el cajero está obligado a realizar el desglose físico cuantitativo de cada billete y moneda en curso legal del Perú:
   $$\text{Total Arqueo Físico} = \sum_{d \in D_{\text{billetes}}} (c_d \times d) + \sum_{m \in M_{\text{monedas}}} (c_m \times m)$$
   Donde:
   - $D_{\text{billetes}} = \{200.00, 100.00, 50.00, 20.00, 10.00\}$
   - $M_{\text{monedas}} = \{5.00, 2.00, 1.00, 0.50, 0.20, 0.10\}$
   - $c_d, c_m \ge 0$ representan las cantidades enteras contadas.
4. **Cálculo de Descuadre ($\Delta$):**  
   $$\Delta \text{ (Diferencia)} = \text{Total Arqueo Físico} - \text{Saldo Teórico Gaveta}$$
   - **Si $\Delta = 0.00$:** Caja cuadrada.
   - **Si $\Delta < 0.00$:** Faltante de dinero. Exige campo de justificación obligatorio de al menos 15 caracteres y registro contable de responsabilidad.
   - **Si $\Delta > 0.00$:** Sobrante de dinero. Exige justificación y registro como ingreso extraordinario.
5. **Cierre Irreversible:** Una vez ejecutado el cierre definitivo de caja, el registro pasa a estado `Cerrada`. El sistema prohíbe de forma absoluta cualquier reapertura, modificación o ingreso de transacciones adicionales sobre dicho turno.

### 4.2 Regla 2: Validación Digital de Comprobantes Yape / Plin / Transferencia
1. **Unicidad de Código de Operación:** Cada comprobante aprobado debe tener registrado un `codigo_operacion` alfanumérico único. El sistema ejecuta una verificación previa en base de datos (`SELECT id_pago FROM pago WHERE codigo_operacion = :codigo AND estado_pago = 'Aprobado'`). Si ya existe, se rechaza y bloquea la validación de inmediato por presunto intento de duplicidad o fraude.
2. **Coincidencia Exacta de Monto:**  
   $$\text{monto\_pagado} = \text{pedido.monto\_total}$$
   Queda terminantemente prohibido validar como "Aprobado" un pago digital cuyo monto en el voucher sea inferior al monto total facturado del pedido. En caso de pago parcial, este debe gestionarse mediante la emisión de una nota de crédito o rechazo solicitando el abono complementario.
3. **Rechazo con Tipificación Obligatoria:** Todo rechazo de comprobante debe registrar una causal tipificada de forma obligatoria en la base de datos, impidiendo el descarte silencioso de vouchers.

### 4.3 Regla 3: Control y Ecuación de Conservación del Parque Total de Envases de 20L
1. **Balance de Canje 1x1 (`INTERCAMBIO_ENVASES`):**  
   Por cada bidón lleno entregado a un cliente B2B, este debe entregar exactamente un bidón vacío de retorno.
   $$\text{Diferencia Canje} = \text{Bidones Entregados Llenos} - \text{Bidones Recibidos Vacíos}$$
   - Si $\text{Diferencia Canje} = 0$: Canje perfecto 1x1. El saldo en custodia del cliente no varía.
   - Si $\text{Diferencia Canje} > 0$: El cliente retiene envases adicionales en préstamo temporal. Dicho valor se incrementa en su cuenta:
     $$\text{saldo\_envases\_custodia} = \text{saldo\_envases\_custodia} + \text{Diferencia Canje}$$
   - Si $\text{Diferencia Canje} < 0$: El cliente devuelve más envases de los que recibe (amortización de custodia previa):
     $$\text{saldo\_envases\_custodia} = \text{saldo\_envases\_custodia} - |\text{Diferencia Canje}|$$
2. **Ecuación Universal e Intransigible de Conservación del Parque Total:**  
   En todo momento, la totalidad del patrimonio físico de bidones de 20L de StarLife S.A.C. debe satisfacer de forma estricta la siguiente igualdad matemática:
   $$\text{total\_parque\_empresa} = \text{stock\_llenos\_planta} + \text{stock\_vacios\_planta} + \text{stock\_clientes\_custodia} + \text{stock\_mermas\_bajas}$$
   Ninguna operación del sistema puede crear o destruir bidones de forma ficticia. Todo incremento en el parque total debe originarse formalmente mediante el ingreso de bidones nuevos adquiridos (RF-20) o reajuste patrimonial expreso de gerencia (RF-34).

### 4.4 Regla 4: Sincronización en Tiempo Real Despacho $\rightarrow$ Caja
1. **Flujo de Bisagra Operativa:** Cuando un chofer culmina su jornada de reparto, acude a la oficina de despacho para su liquidación (RF-12).
2. **Impacto Financiero y Físico Atómico:**  
   La confirmación de la liquidación de la hoja de ruta ejecuta en una única transacción de base de datos (`$transaction` en Prisma):
   - Acreditación del efectivo rendido (`total_efectivo_rendido`) directamente en el saldo de gaveta de la caja abierta activa en planta.
   - Incremento de los bidones vacíos retornados (`bidones_retornados_vacios`) en el `stock_vacios_planta`.
   - Ajuste de los envases en custodia de los clientes correspondientes a cada parada.
3. **Protocolo en Ventanilla:** El chofer entrega físicamente la valija con el dinero en la ventanilla de caja. El cajero no necesita reingresar manualmente los montos ni navegar a la sección de Despacho: la pantalla de Caja refleja reactivamente el aumento en el efectivo en gaveta bajo el concepto cronológico de "Liquidación Chofer `[Placa/Ruta]`".

---

## 5. Casos Límite y Errores Operacionales (Costosos)

Para blindar la plataforma ante descalces financieros, fallas humanas o pérdidas de mercadería, se especifican a continuación los protocolos obligatorios ante situaciones anómalas:

### 5.1 Voucher Digital Duplicado o Adulterado
- **Escenario:** Un cliente o chofer sube una captura de voucher cuyo código de operación coincide con un pago ya aprobado o presenta inconsistencias de tipografía/fecha.
- **Comportamiento del Sistema:**
  - El sistema detecta la duplicidad en tiempo real al ingresar el código y resalta el campo con borde en `border-rose-600`.
  - Despliega un mensaje de alerta bloqueante: *«Código de operación ya registrado en el pedido #SL-xxxx el DD/MM/AAAA. Verifique el comprobante original para descartar duplicidad o fraude»*.
  - Deshabilita el botón de aprobación primaria y preselecciona la acción de rechazo con causal `CODIGO_OPERACION_DUPLICADO`.

### 5.2 Descuadre en Arqueo Físico (Faltante o Sobrante Significativo)
- **Escenario:** Al contar billetes y monedas en el cierre de turno, el total declarado arroja una diferencia cuantitativa frente al saldo teórico ($\Delta \neq 0.00$).
- **Comportamiento del Sistema:**
  - El sistema prohíbe ocultar o redondear diferencias en silencio. Muestra la discrepancia exacta con signo y color contextual: rojo (`text-rose-700`) si es faltante, ámbar (`text-amber-700`) si es sobrante.
  - El botón "Cerrar Turno Definitivamente" permanece bloqueado e inerte hasta que el cajero complete el campo obligatorio `justificacion_descuadre` (mínimo 15 caracteres descriptivos).
  - El monto del descuadre se graba permanentemente en la tabla `caja_turno` para auditoría gerencial.

### 5.3 Mermas de Envases en Ruta por Tránsito Pesado
- **Escenario:** Durante el transporte en zonas de trocha o frenadas de emergencia en Chimbote/Nuevo Chimbote, se produce la fisura o rotura de 1 o más bidones cargados.
- **Comportamiento del Sistema:**
  - Al liquidar al chofer en Despacho (RF-12), se activa la opción "Declarar Merma de Ruta" (RF-13).
  - El supervisor tipifica la falla (`FISURA_BASE`, `ROTURA_CUELLO`) y adjunta la observación.
  - El sistema descuenta los bidones rotos de la cuenta del chofer, incrementa `stock_mermas_bajas` y NO carga la merma ni al cliente ni al chofer, preservando la ecuación de conservación patrimonial.

### 5.4 Clientes B2B que Superan el Cupo Máximo de Custodia sin Fianza
- **Escenario:** Un cliente corporativo tiene en su poder 15 bidones prestados (alcanzando su cupo máximo) y emite un pedido por 10 bidones nuevos sin entregar envases vacíos a cambio.
- **Comportamiento del Sistema:**
  - En la lista de pedidos y en el directorio de clientes (RF-23), la fila se marca con estado de alerta roja: *«Cupo de envases en custodia excedido (15/15)»*.
  - El sistema bloquea la confirmación del pedido bajo la modalidad de canje 1x1 habitual.
  - Exige agregar al pedido la línea comercial obligatoria de venta de envase nuevo (`ENV-20L-VACIO`) a razón de S/ 25.00 por cada bidón en exceso en calidad de fianza/garantía física.

### 5.5 Intento de Llenado Rápido con Stock de Vacíos Insuficiente
- **Escenario:** El supervisor intenta registrar en el sistema el llenado rápido de 50 bidones (RF-17), pero el contador de `stock_vacios_planta` solo marca 18 bidones disponibles.
- **Comportamiento del Sistema:**
  - El campo de entrada numérica valida contra el estado local y bloquea el envío del formulario.
  - Despliega un mensaje visible: *«Stock insuficiente: Solo dispone de 18 bidones vacíos en planta para envasar»*.
  - Impide que `stock_vacios_planta` adquiera valores negativos.

### 5.6 Intento de Cierre de Turno de Caja con Choferes en Ruta
- **Escenario:** El cajero intenta ejecutar el cierre definitivo de su turno de caja a las 18:00 horas, pero el vehículo `H1-902` aún figura con hoja de ruta en estado `En Ruta`.
- **Comportamiento del Sistema:**
  - El modal de confirmación de cierre emite una advertencia cuantitativa descriptiva: *«Atención: Existe 1 unidad de reparto en ruta sin liquidar. El efectivo recaudado por esta ruta no podrá ser ingresado a este turno una vez cerrado y deberá recibirse en el turno siguiente»*.
  - Exige una casilla de verificación consciente antes de habilitar el cierre irreversible.

### 5.7 Asignación de Pedidos Excediendo la Capacidad Vehicular
- **Escenario:** Al conformar una hoja de ruta en Despacho (RF-11), el supervisor selecciona 5 pedidos cuya suma alcanza 58 bidones, superando la capacidad nominal del camión (40 bidones según `vehiculo.capacidad_bidones`).
- **Comportamiento del Sistema:**
  - La barra de carga vehicular del modal se satura al 145% con color `bg-rose-600`.
  - El botón primario "Asignar Ruta" queda deshabilitado mostrando el texto *«Sobrecarga vehicular detectada (58/40 bidones)»*.

### 5.8 Intento de Reducir el Parque Total por Debajo de los Envases en Custodia
- **Escenario:** En la sección de Configuración (RF-34), el administrador ingresa un valor de parque total de 30 bidones, cuando actualmente los clientes B2B retienen 45 bidones en sus instalaciones.
- **Comportamiento del Sistema:**
  - La validación matemática bloquea la operación arrojando el error: *«Operación inválida: El parque total patrimonial (30) no puede ser inferior a los envases que se encuentran físicamente en custodia de clientes (45)»*.

### 5.9 Desbordes Tipográficos y Textos Extremos (Stress Testing)
- **Escenario:** Una empresa cliente registra una razón social de 120 caracteres (ej. *«DISTRIBUIDORA Y COMERCIALIZADORA DE BEBIDAS Y ABARROTES GENERALES DE LA COSTA NORTE DEL PERÚ SOCIEDAD ANÓNIMA CERRADA»*) o un pedido alcanza cifras financieras de 6 dígitos (ej. S/ 145,023.50).
- **Comportamiento del Sistema:**
  - La interfaz implementa truncamiento elíptico seguro (`truncate`) en tablas con atributo `title` nativo accesible para desplegar el texto íntegro en tooltip al posar el cursor.
  - Las celdas monetarias y numéricas utilizan la clase CSS `tabular-nums font-semibold` con alineación forzada a la derecha (`text-right`) y propiedad `whitespace-nowrap`, impidiendo saltos de línea antiestéticos o desbordes horizontales de contenedor.

### 5.10 Caída Temporal de Conexión a Internet en Planta
- **Escenario:** Interrupción temporal del enlace de fibra óptica o servicio de internet en la planta física de Chimbote durante la operación continua.
- **Comportamiento del Sistema:**
  - La SPA en React conserva los estados en curso en `localStorage` y memoria de cliente, mostrando un banner contextual sutil de advertencia en la cabecera: *«Modo sin conexión: Los cambios se sincronizarán al restablecer la red»*.
  - Bloquea transacciones destructivas e irreversibles (cierre definitivo de turno) que exijan confirmación estricta del backend PostgreSQL hasta la reconexión efectiva.

---

## 6. Requisitos No Funcionales (RFN)

### 6.1 Rendimiento y Latencia de Interfaz (RFN-01)
- **Tiempo de Renderizado de Tablas Densas:** El renderizado inicial y las transiciones de filtrado en tablas con hasta 500 registros (como el directorio de clientes B2B o el log histórico de movimientos de inventario) deben completarse en un tiempo **inferior a 100 milisegundos**.
- **Técnicas de Optimización:** Implementación de paginación eficiente en servidor o virtualización de listas en cliente, memorización de cálculos costosos con `useMemo` y prevención de re-renders innecesarios mediante `React.memo` en filas de tablas.

### 6.2 Integridad Transaccional y Atomicidad ACID (RFN-02)
- **Cero Estados Intermedios Inconsistentes:** Toda operación que involucre múltiples entidades relacionales críticas (ej. liquidación de ruta que afecta `hoja_ruta`, `caja_turno`, `inventario_bidon` e `intercambio_envases`) debe encapsularse obligatoriamente dentro de un bloque transaccional atómico de Prisma (`prisma.$transaction`).
- En caso de fallo o excepción en cualquier sentencia, el motor debe ejecutar un `ROLLBACK` completo de forma inmediata, garantizando la consistencia matemática de los inventarios y balances.

### 6.3 Seguridad, Autenticación y Auditoría (RFN-03)
- **Encriptación Criptográfica:** El 100% de las contraseñas en la base de datos se procesan con el algoritmo nativo `Bcrypt` (cost factor 10). Ninguna clave viaja ni se almacena en texto plano.
- **Control de Sesiones:** Autenticación sustentada en JSON Web Tokens (JWT) con tiempo de expiración predeterminado de 8 horas continuas (equivalente a la jornada laboral de un turno de planta).
- **Trazabilidad Inmutable:** Cada registro en `pago`, `gasto_operativo`, `cuadre_diario_inventario` y `registro_merma` graba obligatoriamente el `id_usuario` responsable y timestamp con precisión de microsegundos (`TIMESTAMPTZ(6)`).

### 6.4 Accesibilidad Universal (WCAG 2.1 Nivel AA) (RFN-04)
- **Razón de Contraste Cromático:** 
  - Todo texto regular sobre su superficie de fondo debe cumplir una razón de contraste mínima de **4.5:1** (e.g. texto Slate-900 `#0f172a` sobre fondo blanco `#ffffff` = ratio 18.7:1; texto Slate-600 `#475569` sobre blanco = ratio 5.3:1).
  - Los controles interactivos activos, bordes de inputs y componentes de interfaz deben cumplir una razón mínima de **3:1** frente a superficies adyacentes.
- **Navegación Completa por Teclado:**
  - El 100% de las funciones interactivas debe ser operable mediante teclado estándar (`Tab`, `Shift+Tab`, `Enter`, `Espacio`, `Esc`).
  - Atajos de teclado ergonómicos directos en la bandeja de validación digital de comprobantes:
    - Tecla `[A]`: Aprobar comprobante en vista.
    - Tecla `[R]`: Abrir modal de rechazo tipificado.
    - Tecla `[Esc]`: Cerrar modales o limpiar filtros.
- **Foco Visible y Objetivos Táctiles:** Indicador de foco nítido mediante anillo de enfoque (`focus-visible:ring-2 focus-visible:ring-sky-700`). Tamaño mínimo de área de toque/clic de **32px por 32px** en interfaces de escritorio y **44px por 44px** en pantallas táctiles de tabletas de planta.

### 6.5 Reglas Estéticas y Restricciones Estrictas de Lista Negra (RFN-05)
Para garantizar un producto de software sobrio, profesional y libre de patrones genéricos o sobrecargados, el diseño debe respetar sin excepción las siguientes directrices:
1. **Cero Emojis como Iconos:** Prohibido terminantemente el uso de caracteres emoji (como surtidor de combustible, bombilla, casco de operario, probeta, etc.) para representar categorías de gastos, estados o acciones. Todas las categorías deben utilizar exclusivamente componentes SVG semánticos de Lucide React (`Fuel`, `Zap`, `Users`, `Package`, `Receipt`, etc.).
2. **Prohibición de `font-mono` para Moneda y Conteo:** Queda terminantemente vetada la tipografía monoespaciada para montos en Soles o conteo de bidones. Toda cifra numérica debe renderizarse obligatoriamente con la fuente base sans-serif configurada con números tabulares y alineación derecha:
   `font-sans tabular-nums font-semibold text-right`
3. **Escala de Radio Único (8px):** Todos los contenedores, botones, modales, tablas y badges deben utilizar de forma uniforme el radio de curvatura de 8px (`rounded-lg`), erradicando la inconsistencia de `rounded-2xl`, `rounded-3xl` o bordes de píldora exagerados.
4. **Paleta Restringida (Base Neutra + 1 Color de Marca):** La paleta dominante es Slate neutro (`slate-50` a `slate-900`) con Sky-700 (`#0369a1`) como único color corporativo de marca. Los colores esmeralda, ámbar y rosa quedan reservados exclusivamente para comunicar estados semánticos de éxito, advertencia y error respectivamente. Máximo 3 colores de acento visibles simultáneamente en pantalla.
5. **Cero Degradados y Cero Cajas Pastel Decorativas:** Vetado el uso de fondos en gradiente (`linearGradient` en Recharts o `linear-gradient` en CSS) y la colocación de iconos dentro de cuadros pastel decorativos en tarjetas KPI.

### 6.6 Matriz Universal de los 6 Estados de Interfaz (RFN-06)
Toda pantalla, vista maestro-detalle, tabla operativa y modal del Portal de Planta debe implementar de forma obligatoria y predecible la matriz completa de 6 estados:

| Estado de Pantalla | Comportamiento Funcional y Visual | Patrón de Implementación y Reglas de Diseño |
| :--- | :--- | :--- |
| **1. Vacío (Empty State)** | Se activa cuando una consulta o filtro no arroja registros (ej. sin vouchers pendientes, sin choferes despachados, sin gastos registrados). | Contenedor centrado con icono monocromático Lucide (`Inbox`, `CheckCircle2`, `Search`), texto informativo conciso en Slate-600 y botón de acción secundaria o enlace para restablecer filtros. Prohibidas ilustraciones infantiles o mensajes de marketing. |
| **2. Cargando (Loading State)** | Se activa durante la resolución de peticiones de red o transacciones asíncronas. | Uso obligatorio de esqueletos planos (`Skeleton UI`) con clases `bg-slate-100 animate-pulse` y radio `rounded-lg` respetando las dimensiones exactas de la tabla o cuadrícula. Prohibidos los spinners flotantes gigantes desalineados que provocan saltos de layout (*Layout Shift*). |
| **3. Éxito (Success State)** | Se activa tras completar satisfactoriamente una transacción o mutación de datos (ej. pago validado, gasto registrado, lote llenado). | Transición fluida de 140ms (`duration-140 ease-out`), actualización reactiva en pantalla y notificación toast compacta en esquina inferior derecha (`Sonner`) con temporizador de 3 segundos. Cero modales bloqueantes invasivos de felicitación. |
| **4. Parcial (Partial State)** | Se activa cuando una entidad contiene un subconjunto de datos completados o en proceso (ej. chofer con 8 de 12 paradas rendidas, o cliente al 80% de su cupo de envases). | Indicador numérico fraccionario en `tabular-nums` (ej. `8 / 12`), barra de progreso lineal plana en Slate/Sky (`h-1.5 bg-slate-200` con relleno `bg-sky-700`) sin gradientes, permitiendo continuar la tarea sin bloqueos. |
| **5. Error (Error State)** | Se activa ante excepciones de red, fallos transaccionales de base de datos o validaciones de negocio infringidas. | Contenedor estructurado con borde `border-rose-200`, fondo plano `bg-rose-50`, texto legible en `text-rose-700` (`font-medium text-sm`) detallando la causa exacta y botón de acción directa "Reintentar operación". |
| **6. Sin Permisos (Forbidden State)** | Se activa cuando un usuario intenta acceder a una sección restringida para su nivel de acceso RBAC. | Reemplazo total de la vista por pantalla de bloqueo accesible: icono `ShieldAlert` en Slate-400, título descriptivo *«Acceso Restringido»*, detalle del rol requerido (ej. *«Esta sección requiere perfil de Supervisor de Planta o Administrador»*) y botón primario *«Volver a mi sección de trabajo»*. |

---

## 7. Supuestos y Riesgos (Sección Final Obligatoria para Validación en Planta Física)

A continuación se detallan los supuestos operativos asumidos en esta especificación y los riesgos identificados, estructurados como puntos de validación directa con los operarios y supervisores en la planta física de StarLife S.A.C.:

### 7.1 Puntos Críticos a Validar con el Cajero de Planta
1. **Manipulación de Monedas de Baja Denominación:**
   - *Supuesto:* Se ha incluido en la calculadora de arqueo físico las denominaciones de S/ 0.20 y S/ 0.10.
   - *Punto de Validación:* Confirmar si en la ventanilla de planta se manejan efectivamente monedas de 10 y 20 céntimos en el vuelto cotidiano o si las transacciones se redondean comercialmente a múltiplos de 50 céntimos (S/ 0.50), simplificando la velocidad del arqueo diario.
2. **Tiempo de Revisión de Vouchers Yape/Plin:**
   - *Supuesto:* El patrón Split-View permite revisar y auditar un voucher en menos de 5 segundos.
   - *Punto de Validación:* Comprobar con el cajero si la calidad de las capturas fotográficas enviadas por choferes o clientes en Chimbote suele ser suficientemente nítida para leer el código de operación sin requerir zoom o descarga de archivo.
3. **Protocolo Físico de Entrega de Efectivo por Choferes:**
   - *Supuesto:* El efectivo rendido por los choferes ingresa automáticamente a la gaveta de caja al liquidar en Despacho.
   - *Punto de Validación:* Ratificar el procedimiento de seguridad física: el chofer debe entregar el sobre de dinero al cajero quien emite un recibo de conformidad firmado, antes o en paralelo a la confirmación de la liquidación en el sistema.

### 7.2 Puntos Críticos a Validar con el Supervisor de Planta
1. **Frecuencia y Tanda del Llenado Rápido:**
   - *Supuesto:* El registro de llenado se efectúa 2 a 3 veces por día ingresando una cantidad consolidada (ej. lotes de 20 a 50 bidones).
   - *Punto de Validación:* Validar si el llenado en planta se realiza por lotes continuos o si se envasa a demanda inmediata conforme van llegando los vehículos de reparto.
2. **Criterios de Baja Definitiva de Envases (Mermas):**
   - *Supuesto:* El supervisor cuenta con autoridad para dar de baja bidones fisurados o desgastados de forma directa.
   - *Punto de Validación:* Confirmar si las bajas físicas requieren aprobación o firma mancomunada de la gerencia cuando superan un umbral establecido (ej. más de 5 bidones en un solo día).
3. **Inspección de Olores o Contaminación de Envases Retornados:**
   - *Supuesto:* Aunque no existe un módulo formal de laboratorio, el supervisor realiza una inspección organoléptica rápida de los envases que devuelven los clientes (para detectar bidones usados indebidamente para almacenar gasolina, aceite o químicos domésticos).
   - *Punto de Validación:* Determinar si se requiere un campo de tipificación específica para "Envase contaminado químicamente por cliente" con penalización directa al cliente B2B.

### 7.3 Puntos Críticos a Validar con los Choferes de Reparto
1. **Conectividad Celular en Zonas Periféricas de Chimbote:**
   - *Supuesto:* Los choferes actualizan el estado de sus entregas en tiempo real.
   - *Punto de Validación:* En sectores periféricos o zonas industriales con baja cobertura 4G/5G, verificar la necesidad de que la aplicación móvil permita marcar entregas offline y sincronizar en ráfaga al retomar señal.
2. **Manipulación y Roturas en Tránsito (Mermas de Ruta):**
   - *Supuesto:* Las roturas en ruta se reportan al final de la jornada en la liquidación de la hoja de ruta.
   - *Punto de Validación:* Contrastar la tasa histórica de roturas en transporte para definir si se requiere un registro fotográfico obligatorio del bidón quebrado como comprobante de descargo.

### 7.4 Puntos Críticos a Validar con la Gerencia / Administración
1. **Política de Fianza y Garantía por Envases Retornables:**
   - *Supuesto:* El valor de reposición y garantía de cada bidón nuevo de policarbonato es de S/ 25.00 (`ENV-20L-VACIO`).
   - *Punto de Validación:* Confirmar si a los clientes B2B de gran volumen y alta fidelidad se les otorga un margen de crédito o flexibilidad en el cupo de envases en custodia sin exigir el depósito inmediato de la fianza.
2. **Crédito Comercial B2B vs. Pago Contado:**
   - *Supuesto:* La mayoría de pedidos se cancela al contado o contraentrega (efectivo/Yape).
   - *Punto de Validación:* Definir el tratamiento en caja de los pedidos despachados bajo modalidad "Crédito a 7 o 15 días" para que no figuren como deuda o descuadre del chofer al liquidar la ruta.

---

## 8. Matriz de Cobertura de Requerimientos vs. Tareas de Propuesta

| Código RF | Tarea Original | Sección del Portal | Componente Principal | Entidad BD Primaria | Acción Primaria Dominante |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **RF-01** | C1 | Caja y Finanzas | Modal Apertura Turno | `caja_turno` | Abrir Turno |
| **RF-02** | C2 | Caja y Finanzas | Bandeja Split-View | `pago`, `pedido` | Validar Pago |
| **RF-03** | C3 | Caja y Finanzas | Modal Rechazo Pago | `pago` | Rechazar Pago |
| **RF-04** | C4 | Caja y Finanzas | Modal Gasto Operativo | `gasto_operativo` | Registrar Gasto |
| **RF-05** | C5 | Caja y Finanzas | Tab Gastos del Turno | `gasto_operativo` | Filtrar Gastos |
| **RF-06** | C6 | Caja y Finanzas | Resumen Financiero Header | `caja_turno`, `hoja_ruta` | Sincronizar Caja |
| **RF-07** | C7 | Caja y Finanzas | Calculadora Arqueo | `caja_turno` | Calcular Arqueo |
| **RF-08** | C8 | Caja y Finanzas | Modal Arqueo y Cierre | `caja_turno` | Cerrar Turno |
| **RF-09** | C9 | Caja y Finanzas | Tab Historial Turno | `caja_turno`, `pago` | Auditar Movimientos |
| **RF-10** | R1 | Despacho y Rutas | Tabla Choferes Activos | `hoja_ruta`, `vehiculo` | Monitorear Flota |
| **RF-11** | R2 | Despacho y Rutas | Modal Asignar Ruta | `hoja_ruta`, `parada_ruta` | Asignar Ruta |
| **RF-12** | R3 | Despacho y Rutas | Fila Expandible Chofer | `hoja_ruta`, `caja_turno` | Liquidar Chofer |
| **RF-13** | R4 | Despacho y Rutas | Formulario Incidencia | `registro_merma` | Declarar Merma |
| **RF-14** | R5 | Despacho y Rutas | Timeline de Entregas | `parada_ruta` | Trazar Entregas |
| **RF-15** | R6 | Despacho y Rutas | Columnas de Balance | `hoja_ruta` | Conciliar Envases |
| **RF-16** | I1 | Inventario | Contadores Distribución | `inventario_bidon` | Consultar Stock |
| **RF-17** | I2 | Inventario | Acción Llenado Rápido | `inventario_bidon` | Registrar Llenado |
| **RF-18** | I3 | Inventario | Formulario Cuadre Diario | `cuadre_diario_inventario` | Cuadrar Inventario |
| **RF-19** | I4 | Inventario | Formulario Baja Merma | `registro_merma` | Dar de Baja Envase |
| **RF-20** | I5 | Inventario | Formulario Bidones Nuevos | `inventario_bidon` | Ingresar Lote Nuevo |
| **RF-21** | I6 | Inventario | Tabla Historial Stock | `movimiento_inventario` | Auditar Stock |
| **RF-22** | CL1 | Clientes B2B | Barra Búsqueda + Tabla | `cliente` | Buscar Cliente |
| **RF-23** | CL2 | Clientes B2B | Indicador Cupo Custodia | `cliente` | Fiscalizar Cupo |
| **RF-24** | CL3 | Clientes B2B | Ficha Lateral (Sheet) | `pedido`, `intercambio` | Consultar Ficha |
| **RF-25** | CL4 | Clientes B2B | Alertas Clientes Inactivos | `cliente`, `pedido` | Gestionar Inactivos |
| **RF-26** | CL5 | Clientes B2B | Ranking Comercial | `cliente`, `detalle_pedido` | Analizar Cartera |
| **RF-27** | CL6 | Clientes B2B | Modal Alta Cliente B2B | `cliente`, `usuario` | Registrar Cliente |
| **RF-28** | RE1 | Reportes | Franja KPIs Ejecutivos | Varias tablas agregadas | Evaluar Rendimiento |
| **RF-29** | RE2 | Reportes | AreaChart y BarChart | `pago`, `detalle_pedido` | Analizar Ventas |
| **RF-30** | RE3 | Reportes | LineChart Rentabilidad | `pago`, `gasto_operativo` | Evaluar Margen |
| **RF-31** | RE4 | Reportes | Gráfico Demanda Horaria | `pedido` | Analizar Picos |
| **RF-32** | RE5 | Reportes | Botón Exportación / Print | Vista `@media print` | Imprimir / PDF |
| **RF-33** | RE6 | Reportes | Barras Desglose Gastos | `gasto_operativo` | Desglosar Egresos |
| **RF-34** | CF1 | Configuración | Formulario Parque Total | `inventario_bidon` | Calibrar Parque Total |
| **RF-35** | CF2 | Configuración | Tabla Categorías Gastos | Catálogo de gastos | Configurar Categorías |
| **RF-36** | CF3 | Configuración | Parámetros de Turnos | Parámetros del sistema | Configurar Horarios |
| **RF-37** | CF4 | Configuración | Directorio de Usuarios | `usuario`, `rol` | Gestionar Usuarios |
| **RF-38** | CF5 | Configuración | Matriz Tarifas Precios | `producto` | Actualizar Precios |
| **RF-39** | CF6 | Configuración | Perfil Sede Planta | Metadatos empresa | Guardar Perfil |
| **RF-40** | SH1 | Navegación y Shell | Sidebar 5+1 con Pin/Hover | `localStorage` | Navegar Portal |
| **RF-41** | SH2 | Navegación y Shell | Micro-badge Vouchers | `pago` (agregado) | Notificar Pendientes |
| **RF-42** | SH3 | Navegación y Shell | Header Estado y Reloj | `caja_turno`, reloj vivo | Monitorear Sesión |

---
*Fin de la Especificación Canónica de Requisitos (docs/01-requisitos.md) — StarLife S.A.C.*
