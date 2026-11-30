# AVANCE_REPARTO.md

> Registro de avance obligatorio para continuidad entre sesiones. Escrito para una IA que no ha visto la conversación previa. No incluye contraseñas, claves, cadenas de conexión ni datos personales.

---

## 1. Objetivo y reglas del prompt

**Objetivo:**
Actuar como especialista en UX/UI y arquitectura frontend para analizar el **Módulo de Reparto** del proyecto StarLife (`c:\Users\jafet\Proyectos\StarLife`), determinar si sus secciones están bien divididas o si conviene reestructurarlas para que se visualicen mejor y no haya secciones saturadas, y proponer un plan de implementación sin perder datos ni funcionalidades.

**Reglas obligatorias (aplican en todas las etapas):**
1. **No modificar código ni archivos del proyecto en la etapa de análisis**, salvo este archivo `AVANCE_REPARTO.md`. Esperar aprobación explícita del usuario antes de aplicar cambios.
2. **BASE DE DATOS: PROHIBIDO MODIFICARLA** (aplica incluso después de aprobar cambios):
   - No modificar estructura (tablas, columnas, tipos, relaciones, índices, vistas, triggers, funciones ni procedimientos).
   - No insertar, actualizar ni eliminar datos.
   - No ejecutar migraciones, seeders, scripts SQL ni comandos que puedan escribir en la base de datos; no crear ni editar esos archivos.
   - No ejecutar la aplicación, pruebas ni acciones que puedan escribir en la base de datos.
   - Revisar estructura leyendo código, modelos, esquemas y migraciones (si se requiriera conectar a BD, pedir permiso previo y limitarse a solo lectura).
   - La propuesta debe funcionar con la base de datos tal como está: cambios únicamente de interfaz y organización frontend, sin alterar la lógica de negocio ni lo que se envía a guardar.
   - Si una mejora requiere cambiar la BD, excluirla del plan y listarla aparte como *"No aplicable por restricción de base de datos"*.
3. **Metodología por fases:** FASE 1 (Entender) → FASE 2 (Mapa actual) → FASE 3 (Diagnóstico) → FASE 4 (Propuesta) → Entrega final y espera de aprobación.

---

## 2. Estado actual

- **Fase en curso:** Apertura temporal del frontend sin bloqueo de login para inspección/diseño UI en `/reparto` y `/planta` (a solicitud explícita del usuario), **sin crear sesiones falsas ni tocar la base de datos**:
  - **Sin sesión (`!token`):** El usuario puede entrar directo a `/reparto` y `/planta` en **Vista previa local** (`BannerModoPreview` en Reparto y banner local en Planta, con botón `Iniciar sesión` en el menú lateral).
  - **Con sesión real (`token`):** Se mantiene activa al 100% la **Corrección 1** (cero fallback a `localStorage`/vista previa ante errores de red y bloqueo obligatorio con `Consultar estado real` ante incertidumbre) y el RBAC estricto en backend (`/api/logistica`, `/api/inventario`).
  - **Pendiente de reactivar antes de producción:** Reponer `<RutaProtegida>` en `frontend/src/App.jsx` cuando termines tu revisión del frontend.
  - **Todo lo demás (`Q1–Q9`, permisos por pantalla de Planta y Liquidación/Caja/Inventario pendiente) continúa detenido esperando respuestas del usuario.**
- **Terminado:**
  - Reestructuración UX/UI (Pasos 1B–7), bloqueos `FOR UPDATE` + reintentos en Reparto, y desbloqueo de cierre con conservación en `> 1` merma.
  - Despacho real en Planta (`GET/POST /api/logistica/despacho/*`) + `fechaProgramada`/`voucherUrl`, Inventario base (`GET /api/inventario/estado`, `POST /api/inventario/llenado`) y auth en `LayoutPlanta`.
  - **Corrección 1 (Errores e incertidumbre de red en Reparto):** `logistica.api.js` distingue errores deterministas (`GET` o `4xx`) de errores inciertos en mutación (corte de red, timeout, `5xx`, respuesta ilegible); `useRutaRepartidor.js` no pasa a vista previa ni guarda en `localStorage` cuando hay sesión activa (`token`), `logisticaEstadoSync.js` consulta el estado real (`GET /mi-ruta`) ante fallo incierto y bloquea nuevas escrituras con `BannerErrorLogistica` (`Consultar estado real` / `Reintentar`) hasta confirmar en servidor.
  - **Apertura temporal frontend sin login (`!token`):** Retirados los envoltorios `<RutaProtegida>` en `App.jsx` y restaurada la vista previa explícita en `!token` (`useRutaRepartidor.js`, `RutaActivaPage.jsx`, `RendicionTurnoPage.jsx`, `LayoutRepartidor.jsx`, `LayoutPlanta.jsx`) sin falsear sesiones ni modificar esquemas DTO alineados a PostgreSQL.
  - Pruebas aisladas sin BD actualizadas (**38/38 PASS**, `3512.21ms`) y `npx vite build` (**PASS, `10.57s`**).
- **Detenido / pendiente de respuestas del usuario:**
  - Preguntas completas **Q1–Q9**, permisos explícitos para editar `backend/src/modules/pedidos/` y `KpiGuilloche.jsx`, y confirmación de qué roles exactos pueden ver las pantallas sin backend propio (`/planta/caja`, `/planta/clientes`, `/planta/reportes`, `/planta/configuracion`, `/planta/catalogo-kpi`).

---

## 3. Archivos revisados

### Frontend — Módulo Repartidor (`/reparto`)
- `frontend/src/App.jsx`: Enrutamiento principal; define `/reparto` con `<LayoutRepartidor />`, subruta índice `<RutaActivaPage />`, subruta `rendicion` `<RendicionTurnoPage />` y fallback `*` a `/reparto` (sin `<RutaProtegida>` envolvente; la verificación de rol se resuelve en `useRutaRepartidor`).
- `frontend/src/modules/repartidor/LayoutRepartidor.jsx`: Shell del módulo de reparto (sidebar flotante colapsable en desktop + drawer en móvil, header con título/usuario/unidad/`StatusBadge` de ruta/`RelojDigitalHeader`, enlace `Central Planta` y cierre de sesión, más barra de navegación inferior fija en `<1024px`).
- `frontend/src/modules/repartidor/pages/RutaActivaPage.jsx`: Vista principal `/reparto` ("Ruta del Turno"): banner de vista previa local, cabecera de ruta, banner condicional de ruta planificada, `MetricStrip` (4 KPIs), panel de filtros/búsqueda, grilla de `TarjetaParadaRuta` y `ModalResultadoParada`.
- `frontend/src/modules/repartidor/pages/RendicionTurnoPage.jsx`: Vista `/reparto/rendicion` ("Mi Rendición"): banner local, cabecera de pre-liquidación, `ResumenRendicionCard`, bloque de incidencias/mermas, bloque de cierre de jornada (`Finalizar Reparto`) y `ConfirmDialog`.
- `frontend/src/modules/repartidor/hooks/useRutaRepartidor.js`: Hook de estado compartido por `<Outlet context={rutaState} />`; consume `/api/logistica` si hay sesión `CHOFER`/`ADMINISTRADOR`, o activa fallback local (`demoRutaFallback.js`).
- `frontend/src/modules/repartidor/components/CabeceraRutaCard.jsx`: Tarjeta superior de resumen de hoja de ruta, botones `Actualizar`, `Iniciar Ruta`, `Ir a Mi Rendición` / `Ver Rendición`, y selector en píldoras cuando hay múltiples rutas.
- `frontend/src/modules/repartidor/components/TarjetaParadaRuta.jsx`: Tarjeta de cada parada con orden, código, hora, estado de visita, datos de cliente, dirección + botones Maps/Waze/Llamar/WhatsApp, productos/custodia, monto/estado de pago, nota de pedido, resumen de canje si ya fue entregada y botón `Atender Parada` / `Corregir Registro`.
- `frontend/src/modules/repartidor/components/ModalResultadoParada.jsx`: Modal/bottom-sheet para registrar entrega (`Visitado y Entregado` + canje de vacíos + cobranza/vuelto/validación digital + merma en ruta) o incidencia (`Cliente Ausente`, `Reprogramado`, `Cancelado`).
- `frontend/src/modules/repartidor/components/ResumenRendicionCard.jsx`: Dos tarjetas de pre-liquidación (cuadre físico de envases 20L y efectivo a entregar en Caja con lista de cobros, ventas digitales/crédito y copia para WhatsApp).
- `frontend/src/modules/repartidor/utils/rutaHelpers.js`: Catálogos (`TIPOS_FALLA_ROTURA`, `ESTADOS_VISITA_OPCIONES`), fórmulas de canje, badges de ruta/visita, generadores de URLs Maps/Waze/WhatsApp y generador de texto de rendición para WhatsApp.
- `frontend/src/modules/repartidor/utils/demoRutaFallback.js`: Datos demo y persistencia en `localStorage` (`starlife_reparto_preview_ruta`) para modo vista previa sin backend/sesión.
- `frontend/src/modules/repartidor/__tests__/rutaHelpers.test.mjs`: Pruebas unitarias de helpers (solo leídas, NO ejecutadas).
- `frontend/src/api/logistica.api.js`: Cliente HTTP (`GET /api/logistica/mi-ruta`, `PATCH /mi-ruta/:idHojaRuta/iniciar`, `PATCH /paradas/:idParada/resultado`, `PATCH /mi-ruta/:idHojaRuta/completar`).

### Frontend — UI Compartida, Auth y Contexto Planta
- `frontend/src/components/ui/MetricStrip.jsx` y `KpiGuilloche.jsx`: Tarjetas KPI compartidas con Planta; detectado bug de mapeo en `KpiGuilloche.jsx` para la etiqueta `'Paradas pendientes'` (cae al fallback `caja_gaveta` mostrando billetes).
- `frontend/src/components/ui/StatusBadge.jsx`: Chip de estado compartido; todas las variantes excepto `danger` usan fondo blanco/texto gris salvo que reciban `icon` o `iconSrc` (los componentes de reparto no le pasan ícono, perdiendo diferenciación visual).
- `frontend/src/components/ui/Button.jsx`, `ModalDialog.jsx`, `ConfirmDialog.jsx`, `InputField.jsx`, `EmptyState.jsx`, `BackgroundOndasAgua.jsx`, `frontend/src/modules/planta/components/RelojDigitalHeader.jsx`, `frontend/src/utils/formatters.js`, `frontend/src/index.css`, `frontend/tailwind.config.js`, `frontend/package.json`.
- `frontend/src/context/AuthContext.jsx`, `frontend/src/modules/auth/AuthPage.jsx`, `frontend/src/modules/auth/LoginPage.jsx` (legacy no usado en `App.jsx`), `frontend/src/components/auth/RutaProtegida.jsx`.
- `frontend/src/modules/planta/LayoutPlanta.jsx`, `frontend/src/modules/cliente/LayoutCliente.jsx`: Referencias de consistencia visual y contacto.
- `frontend/src/modules/planta/despacho/DespachoPage.jsx`, `SubpanelLiquidacionRuta.jsx`, `ModalNuevaRuta.jsx`, `DespachoMetricsStrip.jsx`, `frontend/src/modules/planta/caja/components/LiquidacionChoferesTab.jsx`: Contraparte en Planta del flujo de despacho/liquidación (actualmente en Planta operan con datos locales/mock).
- `docs/04-ui-tokens-y-componentes.md`: Guía de diseño y tokens del proyecto.

### Backend y Base de Datos (solo lectura de archivos)
- `backend/src/app.js`, `backend/src/config/prisma.js`, `backend/package.json`, `backend/src/middlewares/auth.middleware.js`.
- `backend/src/modules/auth/auth.routes.js`, `auth.controller.js`, `auth.service.js`: Consultas de login/perfil/JWT (`usuario`, `rol`, `cliente`, `direccion_entrega`).
- `backend/src/modules/logistica/logistica.routes.js`, `logistica.controller.js`, `logistica.schema.js`, `logistica.service.js`, `__tests__/logistica.test.mjs` (solo lectura).
- `backend/src/modules/pedidos/pedidos.routes.js`, `pedidos.service.js`: Creación de pedidos, `pago` e `intercambio_envases` inicial antes de pasar a ruta.
- `backend/src/modules/caja/.gitkeep`, `clientes/.gitkeep`, `inventario/.gitkeep`, `reportes/.gitkeep`: Confirmado que esos módulos aún no tienen endpoints backend implementados en PostgreSQL.
- `backend/prisma/schema.prisma`, `backend/database.sql`, `backend/seeds.sql`, `DICCIONARIO_DE_DATOS_STARLIFE.txt`, `.agents/skills/starlife-domain/SKILL.md`.
- `frontend/src/api/auth.api.js`, `pedidos.api.js`, `frontend/src/modules/planta/caja/hooks/useCajaPlanta.js`, `inventario/InventarioPage.jsx`, `clientes/ClientesPage.jsx`, `configuracion/ConfiguracionPage.jsx`: Confirmación de uso en otros módulos (Planta opera aún con `localStorage` en frontend).

---

## 4. Hallazgos

### 4.1 FASE 1 — Entendimiento del módulo
- **Propósito:** Portal operativo de campo (`/reparto`) para ejecutar hojas de ruta diarias de bidones de 20L en Chimbote y Nuevo Chimbote: salida de planta, entrega secuencial parada a parada, canje 1×1, cobranza, mermas y pre-liquidación de turno.
- **Usuarios:** Principalmente `CHOFER`; secundariamente `ADMINISTRADOR` (inspección supervisada en `/api/logistica/mi-ruta`). En ausencia de sesión `CHOFER`/`ADMINISTRADOR` o si el backend no responde, opera en modo vista previa local (`localStorage`).
- **Flujo completo (confirmado en código):**
  1. *(Previo en Planta/BD)* Se crea `hoja_ruta` en estado `'Planificada'` con `parada_ruta` ordenadas por `numero_orden_visita`.
  2. Chofer ingresa → `AuthPage.jsx` redirige a `/reparto` → `GET /api/logistica/mi-ruta` ordena rutas (`En Despacho` > `Planificada` > `Completada` > `Liquidada`).
  3. Si la ruta está `'Planificada'`, pulsa `Iniciar Ruta` → `PATCH /mi-ruta/:idHojaRuta/iniciar` (`hoja_ruta` → `'En Despacho'`, `vehiculo` → `'En Ruta'`, pedidos `'Pendiente'/'Aprobado'` → `'En Ruta'`).
  4. En campo atiende cada parada con `ModalResultadoParada` → `PATCH /paradas/:idParada/resultado`:
     - Si `'Visitado y Entregado'`: actualiza `intercambio_envases` (`diferencia_canje = llenos - (vacios + nuevos)`), ajusta `cliente.saldo_envases_custodia`, guarda `cobranza_realizada` (solo si método es Efectivo), reemplaza `registro_merma` de la parada si aplica, marca `pedido` → `'Entregado'`, `parada_ruta` → `'Visitado y Entregado'` y actualiza totales en `hoja_ruta`.
     - Si `'Cliente Ausente'`, `'Reprogramado'` o `'Cancelado'`: revierte custodia previa si estaba entregada, pone cobranza en `0`, elimina mermas de esa parada, pasa `pedido` a `'Cancelado'` o `'Aprobado'`.
  5. En `/reparto/rendicion`, con `paradasPendientes === 0`, pulsa `Finalizar Reparto` → `PATCH /mi-ruta/:idHojaRuta/completar` (`hoja_ruta` → `'Completada'`, libera `vehiculo` a `'Disponible'` si no tiene otra ruta en despacho).
  6. *(Posterior en Planta/BD)* Caja/Planta liquida formalmente la ruta a `'Liquidada'`.
- *Deducción verificada:* Aunque `DespachoPage.jsx` en Planta todavía usa `localStorage` mock, el backend real `/api/logistica/*` opera 100% contra PostgreSQL/Prisma. Además, `parada_ruta` no tiene columna de observaciones/motivo de incidencia en BD (`database.sql:351-377`).

### 4.2 FASE 2 — Mapa actual (resumen estructurado)
1. **Marco Persistente (`LayoutRepartidor.jsx`)**
   - Navegación: `Ruta del Turno` (`/reparto`, con badge de pendientes), `Mi Rendición` (`/reparto/rendicion`), `Central Planta` (`tel:943000000`), `Cerrar Sesión`.
   - Muestra: iniciales, nombre (`usuario.nombre_completo`), placa (`vehiculo.placa_rodaje`), estado de ruta (`hoja_ruta.estado_ruta`), reloj en desktop.
   - BD: solo lectura (`usuario`, `vehiculo`, `hoja_ruta`, `parada_ruta`).
2. **Vista `/reparto` (`RutaActivaPage.jsx`)**
   - **Banner Vista Previa** (condicional `modoLocal`, incluye `Reiniciar demo` e `Ir a Login`).
   - **`CabeceraRutaCard.jsx`**: `codigo_ruta`, `estado_ruta`, `turno_despacho`, `fecha_despacho`, distritos derivados, `vehiculo` (`placa_rodaje`, `marca_modelo`, `capacidad_bidones`), `bidones_cargados_salida` (% ocupación), botones (`Actualizar`, `Iniciar Ruta`, `Ir a Mi Rendición` / `Ver Rendición`), selector pills si hay >1 ruta.
   - **Banner Ruta Planificada** (`RutaActivaPage.jsx:182-201`): aviso de verificar carga + botón duplicado `Iniciar Ruta`.
   - **`MetricStrip` (`RutaActivaPage.jsx:70-98, 203`)**: 4 KPIs (`Paradas pendientes`, `Bidones en reparto`, `Retorno envases`, `Efectivo en ruta`).
   - **Panel de Paradas (`RutaActivaPage.jsx:206-268` + `TarjetaParadaRuta.jsx`)**: 4 tabs (`Pendientes`, `Atendidas`, `Cobro efectivo`, `Todas`), buscador de texto, grilla de tarjetas con orden, código pedido, hora estimada/real, estado visita, razón social, documento, contacto, dirección/referencia/distrito, 4 links externos (Maps/Waze/Tel/WhatsApp), productos (`detalle_pedido`), custodia (`cliente.saldo_envases_custodia`), monto y estado de pago (`pago`), `pedido.observaciones`, resumen de entrega/mermas, y botón `Atender Parada` / `Corregir Registro`.
   - BD: lee `hoja_ruta`, `vehiculo`, `usuario`, `parada_ruta`, `pedido`, `detalle_pedido`, `producto`, `cliente`, `direccion_entrega`, `pago`, `intercambio_envases`, `registro_merma`. Escribe vía `iniciarRuta` (`hoja_ruta`, `vehiculo`, `pedido`).
3. **Modal `ModalResultadoParada.jsx`**
   - Muestra resumen cliente/pedido, 4 botones de `estadoVisita`, stepper de `vaciosRecibidos` + diferencia de canje + nueva custodia en vivo, bloque de cobranza (efectivo + billete para vuelto, crédito, o alertas de pago digital con checkbox de confirmación si está Pendiente/Observado), subformulario de `registro_merma` (`cantidadDeteriorada`, `tipoFallaRotura`, `motivoBaja`).
   - BD: escribe atómicamente vía `PATCH /paradas/:idParada/resultado` en `parada_ruta`, `pedido`, `intercambio_envases`, `cliente` (`saldo_envases_custodia`), `registro_merma` y `hoja_ruta` (`bidones_retornados_vacios`, `total_efectivo_rendido`).
4. **Vista `/reparto/rendicion` (`RendicionTurnoPage.jsx` + `ResumenRendicionCard.jsx` + `ConfirmDialog.jsx`)**
   - Banner local (sin botones de reinicio/login), cabecera con `<select>` de ruta y `Volver a Paradas`.
   - `ResumenRendicionCard`: 2 cards (`Cuadre Físico de Envases 20L` y `Efectivo a Entregar en Caja` con lista scrolleable `max-h-[220px]`, ventas digitales/crédito y botón `Copiar Resumen para WhatsApp`).
   - Bloque `Incidencias y Mermas de la Ruta` (`parada_ruta` no entregadas y `registro_merma`).
   - Bloque `Cierre de Jornada en Campo` (`Finalizar Reparto` + `ConfirmDialog`, o banners de estado).
   - BD: escribe vía `completarRuta` (`hoja_ruta.estado_ruta = 'Completada'`, `bidones_retornados_vacios`, `total_efectivo_rendido`, `vehiculo.estado_operativo`).

### 4.3 FASE 3 — Diagnóstico por sección
- **Estructura macro (2 rutas `/reparto` y `/reparto/rendicion`):** **MANTENER** (Media) — separación fiel a los dos momentos del chofer (ejecución en calle vs. pre-liquidación en planta).
- **`LayoutRepartidor.jsx`:** **AJUSTAR** (Media) — pasar íconos a `StatusBadge` para recuperar semántica cromática; alinear título contextual en header; evitar repetir datos de identidad y validar el teléfono central (`943000000` vs `942 909 367` de `LayoutCliente`).
- **Banner Vista Previa (`RutaActivaPage` y `RendicionTurnoPage`):** **AJUSTAR** (Baja) — unificar en un componente reutilizable con acciones consistentes.
- **`CabeceraRutaCard.jsx`:** **AJUSTAR** (Alta) — mantener contenido, absorber el aviso contextual de ruta `Planificada` y unificar el selector de rutas del día con `RendicionTurnoPage`.
- **Banner de Ruta Planificada (`RutaActivaPage.jsx:182-201`):** **ELIMINAR** (Alta) — bloque redundante que duplica exactamente el botón `Iniciar Ruta` de `CabeceraRutaCard`; su texto guía se integra dentro de `CabeceraRutaCard`.
- **Franja KPI `MetricStrip` (`RutaActivaPage.jsx` + `KpiGuilloche.jsx`):** **AJUSTAR** (Alta) — en móvil (`<640px`), apilar 4 cards altas (`~560px`) junto con cabecera empuja la 1ª parada a `~950-1100px` de scroll; proponer vista compacta 2×2 en móvil manteniendo `MetricStrip` en `sm+`, y corregir el bug de `KpiGuilloche.jsx` donde `'Paradas pendientes'` muestra ilustración de billete (`caja_gaveta`).
- **Panel de Paradas (`RutaActivaPage` + `TarjetaParadaRuta`):** **AJUSTAR** (Alta) — separar filtro de método de pago (`Solo efectivo`) de las tabs de estado (`Pendientes`, `Atendidas`, `Todas`); compactar tarjetas ya atendidas con acordeón `Ver detalle`; bajar peso visual de RUC/metadatos secundarios en pendientes; pasar íconos reales a `StatusBadge`; habilitar 2 columnas desde `md:`/`lg:` en tablet además de `xl:`.
- **`ModalResultadoParada.jsx`:** **AJUSTAR** (Alta) — añadir chips de atajo (`Canje exacto (N)`, `0 vacíos`), mejorar edición numérica en móvil sin salto abrupto a `0`, colapsar calculadora de vuelto tras un toggle, advertir visualmente si el efectivo cobrado difiere de `montoTotal`, renombrar etiquetas técnicas (`catálogo BD`), y bloquear cierre accidental mientras `guardando === true`.
- **Cabecera + Cierre de Jornada (`RendicionTurnoPage.jsx:111-143, 213-287`):** **UNIR** (Alta) — llevar el estado y el CTA primario `Finalizar Reparto` (o alerta de pendientes) a la zona superior integrada con la cabecera para que no quede enterrado al fondo del scroll.
- **`ResumenRendicionCard.jsx`:** **AJUSTAR** (Alta) — destacar el total físico de bidones que retornan en camión (`llenosSobrantes + vaciosRecogidos`), quitar SKU técnico `ENV-20L-VACIO` del texto visible al chofer, y convertir la lista de cobros en efectivo (`max-h-[220px]`) en un desplegable sin scroll anidado.
- **Incidencias y Mermas (`RendicionTurnoPage.jsx:149-211`):** **AJUSTAR** (Media) — mostrar una línea compacta cuando no hay incidencias ni mermas (`0`) en lugar de una tarjeta vacía completa.

### 4.4 FASE 4 — Propuesta y mejoras excluidas por BD
- **Plan por pasos (de menor a mayor riesgo, 100% frontend, sin cambios en BD ni payloads):**
  1. Corregir mapeo `'paradas'` en `KpiGuilloche.jsx` y añadir íconos semánticos en llamadas a `StatusBadge` dentro de `repartidor`.
  2. Extraer componentes ligeros compartidos dentro de `repartidor`: `BannerModoPreview.jsx` y `SelectorRutaDia.jsx`.
  3. Ajustar `LayoutRepartidor.jsx` (título contextual según ruta, `StatusBadge` con ícono, teléfono central unificado tras confirmación del usuario).
  4. Reestructurar `CabeceraRutaCard.jsx` + `RutaActivaPage.jsx`: eliminar banner duplicado de `Planificada`, compactar KPIs en `<640px` (`ResumenRutaCompacto`), separar toggle `Solo efectivo` y mejorar grid en tablet/desktop.
  5. Reestructurar `TarjetaParadaRuta.jsx`: jerarquía móvil enfocada en dirección/acciones/carga/cobro para pendientes y vista compacta con detalle expandible para atendidas.
  6. Pulir `ModalResultadoParada.jsx`: atajos de canje, edición numérica móvil cómoda, vuelto colapsable, alerta no bloqueante por monto distinto, bloqueo de cierre mientras guarda.
  7. Reestructurar `RendicionTurnoPage.jsx` y `ResumenRendicionCard.jsx`: unir cabecera con CTA/estado de cierre arriba, añadir total físico que retorna al camión, hacer desplegable la lista de cobros sin scroll anidado y compactar bloque de incidencias/mermas cuando esté en cero.
- **No aplicable por restricción de base de datos (excluido del plan):**
  - Registrar motivo/observación escrita en paradas no entregadas (`parada_ruta` no tiene columna de notas/motivo).
  - Subir foto/firma de entrega en `parada_ruta` desde el móvil del chofer.
  - Persistir reordenamiento manual de paradas en `parada_ruta.numero_orden_visita`.
  - Configurar el teléfono de Central de Planta desde BD (no existe tabla de configuración).
  - Registrar gastos operativos del chofer en ruta desde `/reparto` (`gasto_operativo` exige `id_caja_turno NOT NULL` y pertenece a Caja).

### 4.5 Análisis de cobertura de Base de Datos del Módulo de Reparto
- **Fuente del inventario:** Exclusivamente código y DDL estáticos (`backend/prisma/schema.prisma`, `backend/database.sql`, `backend/seeds.sql`, `DICCIONARIO_DE_DATOS_STARLIFE.txt`). No existen archivos en `prisma/migrations` ni se consultó la BD real en Supabase (requeriría permiso; existencia de vistas/triggers/funciones/RLS reales en Supabase queda sin confirmar).
- **Totales sobre el inventario del código (18 tablas, 0 vistas, 0 triggers, 0 procedimientos propios en `database.sql`):**
  - **¿Abarca toda la BD?** No.
  - **USO DIRECTO (12 tablas — 66.7%):** `hoja_ruta` (S, U), `parada_ruta` (S, U), `vehiculo` (S, U), `pedido` (S, U), `detalle_pedido` (S), `producto` (S), `cliente` (S, U), `direccion_entrega` (S), `pago` (S), `intercambio_envases` (S, I, U), `registro_merma` (S, I, D), `usuario` (S directo en `logistica.service.js` + indirecto en `auth.middleware.js`).
  - **USO INDIRECTO (1 tabla — 5.6%):** `rol` (S en `auth.middleware.js`, `auth.service.js` para `requireRole('CHOFER', 'ADMINISTRADOR')` y redirección en `AuthPage.jsx`).
  - **SIN USO EN REPARTO (5 tablas — 27.8%):** `caja_turno`, `gasto_operativo`, `inventario_bidon`, `cuadre_diario_inventario`, `movimiento_inventario` (destinadas por diccionario a Caja e Inventario; en el código actual Planta opera esos módulos con `localStorage` y sus carpetas backend solo tienen `.gitkeep`).
  - **SIN CONFIRMAR (0 tablas en código):** La cobertura en la BD real de Supabase respecto a objetos fuera de `schema.prisma`/`database.sql` queda sin confirmar.
  - **Total uso directo + indirecto:** **13 de 18 tablas (72.2%)**.
- **Vacíos/datos no aprovechados detectados (confirmado en código):**
  - `pago.voucher_url` existe en BD pero `logistica.service.js` no lo incluye en el DTO para verificar comprobantes digitales pendientes en ruta.
  - `logistica.service.js` lee solo `pedido.pago[0]` pese a ser relación 1:N (`DICCIONARIO` contempla pagos mixtos).
  - `pedido.fecha_programada` y `pedido.turno_entrega` (este último sí en DTO) no se muestran en la UI de parada.
  - `detalle_pedido.precio_unitario` y `subtotal` viajan en DTO pero no se muestran en tarjeta/modal.
  - `completarRuta` marca `'Completada'` y `registrarResultadoParada` crea `registro_merma`, pero no existen aún endpoints backend de Caja/Inventario que cierren `'Completada' -> 'Liquidada'` ni actualicen `inventario_bidon`/`movimiento_inventario` en BD.

### 4.6 Verificación en código de 6 puntos críticos (sin modificar código)
1. **Cobros (`PROBLEMA CONFIRMADO`):** Guarda en `parada_ruta.cobranza_realizada` (solo si `pago[0]` es `Efectivo`) y actualiza `hoja_ruta.total_efectivo_rendido` sumando paradas entregadas en `construirResumenRuta`. El vuelto es solo cálculo visual local en `ModalResultadoParada.jsx` y no se guarda. No actualiza `pago`. Permite pago parcial en efectivo pero pasa el `pedido` a `'Entregado'` sin saldo pendiente. Ignora pagos múltiples/mixtos (`pago[1..n]`), lo que puede forzar `cobranzaRealizada = 0` si `pago[0]` es digital aunque haya un segundo pago en efectivo.
2. **Envases (`PROBLEMA CONFIRMADO`):** En reenvíos *secuenciales*, `registrarResultadoParada` resta `custodiaAplicadaPrevia` (`diferencia_canje` previo cuando `estado_visita === 'Visitado y Entregado'`) y evita duplicar `saldo_envases_custodia`. Sin embargo, en envíos *simultáneos* falta bloqueo `SELECT ... FOR UPDATE` dentro de `$transaction`, por lo que dos peticiones paralelas pueden leer la misma custodia y duplicar el ajuste. Además, al pasar de entregada a fallida/cancelada restaura custodia, pero deja `intercambio_envases` con `bidones_recibidos_vacios = 0` y `diferencia_canje = llenos - nuevos` incluso si `pedido` quedó `'Cancelado'`.
3. **Mermas (`PROBLEMA CONFIRMADO`):** Ejecuta `tx.registro_merma.deleteMany({ where: { id_parada: paradaId } })` antes de insertar. Si el objeto `merma` es `null` limpia mermas previas; si es incompleto o inválido, Zod (`registrarResultadoParadaSchema`) rechaza con HTTP 400 antes de borrar. Sin embargo, el esquema y `ModalResultadoParada` solo soportan 1 único objeto `merma` (`mermas?.[0]`): si existieran múltiples registros en `registro_merma` para esa parada, el modal oculta `mermas[1..n]` y `deleteMany` los elimina al guardar.
4. **Integridad (`PROBLEMA CONFIRMADO`):** Las escrituras de `iniciarRuta`, `registrarResultadoParada` y `completarRuta` sí están en `prisma.$transaction`. El bloqueo post-cierre (`estado_ruta !== 'En Despacho'` → 409) y la validación por chofer (`validarPermisoChofer`, con acceso de `ADMINISTRADOR` permitido por diseño y sin usar `choferId` para `CHOFER`) están correctos. Problema: sin bloqueo pesimista/optimista en BD ante peticiones simultáneas (especialmente 2 entregas paralelas o del mismo cliente), y `ConfirmDialog` en `RendicionTurnoPage` no tiene estado `disabled` mientras se cierra antes de completar.
5. **Visitas fallidas (`PROBLEMA CONFIRMADO`):** El motivo NO se guarda en `pedido.observaciones` ni en ningún otro campo (`parada_ruta` no tiene columna de motivo/observación). No sobrescribe `pedido.observaciones`, pero sí sobrescribe `estado_visita`, `hora_visita_real`, `cobranza_realizada = 0`, `intercambio_envases`, `registro_merma` (borra) y `pedido.estado_pedido`, sin conservar historial de intentos fallidos.
6. **Reestructuración vs. Git (`CORRECTO` con aclaración de archivos `??`):** `git status`/`git diff` confirma que no se modificó `backend/*`, `logistica.api.js`, `useRutaRepartidor.js`, `rutaHelpers.js` ni `components/ui/*`; las llamadas HTTP (`GET /mi-ruta`, `PATCH /iniciar`, `PATCH /resultado`, `PATCH /completar`) y el objeto `payload` enviado desde `ModalResultadoParada.jsx` permanecen idénticos. Se distinguen los cambios previos al inicio de la sesión (`RepartidorRutaPage.jsx` eliminado, `App.jsx`, `backend/src/app.js`, y base de `repartidor`/`logistica`/`components/ui`) de los 4 archivos nuevos y 7 editados en la reestructuración UI (nota: varios archivos base ya estaban como `??` untracked en Git antes de iniciar).

### 4.7 Diseño de concurrencia entre módulos y estrategia Prisma/PostgreSQL
- **Escritores en otros módulos:** Se verificó todo `backend/src`: ningún otro módulo modifica en runtime `hoja_ruta`, `parada_ruta`, `vehiculo.estado_operativo`, `registro_merma`, `intercambio_envases` ni `cliente.saldo_envases_custodia` durante despacho (`auth.service.js` solo inicializa `saldo_envases_custodia: 0` al crear cuenta cliente; `pedidos.service.js` solo lee saldo y crea `intercambio_envases` inicial al registrar pedido). No se requirió modificar otros módulos.
- **Estrategia elegida (`SELECT ... FOR UPDATE` en orden determinista + reintento limitado):**
  - Bajo aislamiento por defecto `READ COMMITTED` de PostgreSQL, dos transacciones paralelas podían leer saldo o estados previos antes de que la otra confirme.
  - Se eligió **bloqueo pesimista por fila** mediante `tx.$queryRaw` parametrizado (`CAST(${id} AS INTEGER) ... FOR UPDATE`) ejecutado **antes** de las lecturas completas y validaciones dentro de `$transaction`, siguiendo un orden acíclico fijo:
    - `iniciarRuta` y `completarRuta`: `hoja_ruta(id)` → `vehiculo(id)`. Evita doble inicio, carreras `iniciarRuta` vs `completarRuta` sobre la misma ruta o sobre distintas rutas que comparten `vehiculo`, y carreras `registrarResultadoParada` vs `completarRuta` (ambas serializan en `hoja_ruta`).
    - `registrarResultadoParada`: `hoja_ruta(id)` → `parada_ruta(id)` → `cliente(id)`. Serializa paradas simultáneas de la misma ruta (totales exactos en `hoja_ruta`), doble envío de la misma parada (no duplica custodia) y paradas simultáneas del **mismo cliente en rutas distintas** (ambas esperan en `cliente(id)` sin perder actualizaciones de `saldo_envases_custodia`).
  - Se complementó con `ejecutarTransaccionConReintento` (máximo 3 intentos) solo ante códigos transitorios `P2034`, `40001` y `40P01` (sin reintentar errores 4xx de negocio). Esta combinación reduce bloqueos globales frente a `Serializable` puro en toda la tabla y sigue siendo compatible con Prisma + PostgreSQL sin cambiar esquema ni crear índices/tablas.

### 4.8 Verificaciones adicionales en código (sin ejecutar ni tocar BD)
- **Copia de seguridad previa:** Confirmada en `C:\Users\jafet\.gemini\antigravity\brain\b7d7dfba-f7d1-450a-83a5-9d6f55e3ab25\scratch\backups_reparto\` con los 10 archivos respaldados antes de editar concurrencia/mermas (`AVANCE_REPARTO.md`, `logistica.service.js`, `logistica.test.mjs` y 7 archivos de `frontend/src/modules/repartidor/`, sin credenciales).
- **Desglose de pruebas en `logistica.test.mjs` (14 en total):** Las **8 simulaciones** corresponden a las pruebas 7–14 del mismo archivo (`crearMockDbConcurrencia` en memoria), sumadas a las **6 pruebas unitarias puras previas** (pruebas 1–6: enums/Zod, canje, zona horaria Lima y formateo de resumen/DTO).
- **Parada `Pendiente` con `> 1` merma y cierre de ruta (actualizado tras autorización):** Inicialmente se había bloqueado el guardado cuando existía `> 1` merma (lo cual impedía cerrar rutas con paradas pendientes en ese estado). Con la autorización actual de desbloqueo, `registrarResultadoParada` permite guardar entregas y visitas fallidas sin ejecutar `deleteMany`, `update` ni `create` en `registro_merma` cuando hay `> 1` merma (rechazando con `409` solo si la petición envía una merma nueva/modificada), permitiendo atender la parada y cerrar la ruta con `completarRuta` conservando todas las mermas y sus totales. Además se confirmó que `formatearParada` ya envía los 6 campos de `registro_merma` (`idMerma`, `origenMerma`, `cantidadDeteriorada`, `tipoFallaRotura`, `motivoBaja`, `fechaRegistro`).
- **Conexión y tiempos de transacción en PostgreSQL/Supabase:**
  - En código: `schema.prisma` usa `DATABASE_URL` + `DIRECT_URL`; `prisma.js` no fija tamaño de pool ni timeouts en código (`NODE_ENV=development` loguea SQL); `logistica.service.js` usa `maxWait: 5000`, `timeout: 15000` y reintenta solo `P2034`, `40001`, `40P01` (no `P2028` ni timeouts SQL `57014`/`55P03`).
  - Sin archivo `.env` presente en `backend/` de esta copia local (`frontend/.env.example` sí existe): quedan **sin confirmar** valores reales de `DATABASE_URL`/`DIRECT_URL`, modo PgBouncer (`6543` vs `5432` y `?pgbouncer=true`), `connection_limit`, `statement_timeout`, `lock_timeout`, latencia de red real a Supabase y triggers/políticas RLS reales en Supabase. Riesgo: pool pequeño o pooler mal configurado puede causar `42P05` o agotar `maxWait: 5000` (`P2028`) bajo ráfagas de bloqueos `FOR UPDATE`.
- **Prueba móvil vs computadora en local:** `vite.config.js` solo define `port: 5173` (sin `host: true`), `frontend/.env.example` apunta a `localhost:3000/api` y `app.js` restringe CORS a `localhost`/`127.0.0.1` o peticiones sin `Origin`; para móvil real en dev se requiere túnel `adb reverse` sobre `localhost` o pruebas desde DevTools en `localhost`.

### 4.9 Relevamiento y plan para entorno de prueba local separado (solo análisis; pendiente de autorización)
- **Herramientas disponibles comprobadas pasivamente (sin instalar ni conectar nada):**
  - PostgreSQL local instalado en `C:\Program Files\PostgreSQL\17` (`psql (PostgreSQL) 17.11`) y `C:\Program Files\PostgreSQL\18`. Servicio Windows `postgresql-x64-17` ya se encuentra en estado `Running` (`Automatic`).
  - Docker **no** está instalado (`docker`, `docker-compose` y `C:\Program Files\Docker` ausentes). `node v26.13.1`, `npm`, `npx` y `wsl` presentes.
  - **Opción recomendada:** PostgreSQL 17 local ya activo con base dedicada exclusiva `starlife_reparto_test`.
- **Revisión de `database.sql`, `seeds.sql` y `schema.prisma`:**
  - Las 18 tablas, columnas, tipos, PKs, FKs e índices de `database.sql` y `schema.prisma` coinciden; `schema.prisma` omite DDL de `CHECK` y `ON UPDATE CASCADE` (solo comentarios de advertencia) y no existe `backend/prisma/migrations/`.
  - **Destructivo:** `database.sql` líneas 11–28 ejecutan `DROP TABLE IF EXISTS ... CASCADE` sobre las 18 tablas antes de crearlas. `seeds.sql` usa `ON CONFLICT ... DO UPDATE` en `rol`, `producto` y `vehiculo` e inserta una fila nueva en `inventario_bidon`. `schema.prisma` no contiene SQL ejecutable.
  - **Servidores externos / datos reales:** ninguno de los 3 archivos contiene URLs de servidores externos (`schema.prisma` solo referencia `env("DATABASE_URL")` y `env("DIRECT_URL")`). `seeds.sql` contiene datos de ejemplo de apariencia local peruana (correos/teléfonos/claves demo/RUC/dirección); para el entorno de prueba se usará un seed ficticio autónomo exclusivo de testing (`scratch/seed_reparto_test.sql`) sin datos de `seeds.sql`.
- **Aislamiento de configuración y destino frontend:**
  - En el proyecto actualmente solo existe `frontend/.env.example` (no hay `.env` en raíz, `backend/` ni `frontend/`) y las variables de entorno `User`/`Machine`/`Process` no tienen definidas `DATABASE_URL`, `DIRECT_URL`, `PG*` ni `VITE_API_URL`.
  - Se usará inyección por variables de sesión en la consola de pruebas (sin crear ni sobrescribir archivos `.env` en el repositorio), verificando `SELECT current_database(), inet_server_addr(), inet_server_port();` antes de cualquier escritura y apuntando `VITE_API_URL` del frontend explícitamente al backend local de pruebas (ej. puerto `3001`).
- **Brecha frente a Supabase:** PgBouncer (`6543`/prepared statements), latencia WAN real, `statement_timeout`/`lock_timeout` del proyecto Supabase, políticas RLS/triggers reales y roles `anon`/`authenticated` no quedan cubiertos en PostgreSQL local.

### 4.10 Re-verificación actual de cobertura de Base de Datos (sin modificar código ni BD)
- **Inventario confirmado en archivos del proyecto (`backend/database.sql`, `backend/prisma/schema.prisma`, `backend/seeds.sql`):** 18 tablas, 0 vistas, 0 triggers, 0 funciones/procedimientos propios (`seeds.sql` solo llama `crypt`/`gen_salt` de `pgcrypto`). La BD real en Supabase queda **SIN CONFIRMAR** (por ejemplo si existen políticas RLS o triggers fuera de los archivos SQL del proyecto).
- **Resultado por categoría (18 tablas = 100%):**
  - **USO DIRECTO (12 tablas — 66.7%):** `hoja_ruta`, `parada_ruta`, `vehiculo`, `pedido`, `detalle_pedido`, `producto`, `cliente`, `direccion_entrega`, `pago`, `intercambio_envases`, `registro_merma`, `usuario` (usada directo en `logistica.service.js` e indirecto en `auth.middleware.js`/`auth.service.js`; cuenta como directo).
  - **USO INDIRECTO (1 tabla — 5.6%):** `rol` (`authenticate` y `requireRole` en `auth.middleware.js`; `login` y `getMe` en `auth.service.js`).
  - **SIN USO EN REPARTO (5 tablas — 27.8%):** `caja_turno`, `gasto_operativo`, `inventario_bidon`, `cuadre_diario_inventario`, `movimiento_inventario`.
  - **USO DIRECTO + INDIRECTO:** **13 de 18 tablas (72.2%)**.
- **Comparación con análisis anterior:** Conteos y clasificación **confirmados sin cambios**. Únicos cambios de operación dentro de tablas ya directas tras las correcciones recientes:
  1. `tx.$queryRaw` con `SELECT ... FOR UPDATE` en `hoja_ruta`, `vehiculo`, `parada_ruta` y `cliente` (`bloquearHojaRutaYVehiculo` y `bloquearCadenaParadaCliente` en `logistica.service.js`).
  2. `registro_merma` conserva registros sin `deleteMany`/`create` cuando la parada tiene `> 1` merma (mantiene `DELETE`/`INSERT` para `0`/`1`).

### 4.11 Plan de implementación por etapas: Reparto completo + Planta + 5 tablas pendientes
*(Respaldos previos guardados en `scratch/backups_reparto_v3/` — 20 archivos, sin credenciales. Prohibido modificar `schema.prisma`, `database.sql`, `seeds.sql`, migraciones ni conectarse/escribir en BD.)*

| Función faltante | Tablas y campos | Qué existe | Qué falta | Si la estructura alcanza |
| :--- | :--- | :--- | :--- | :--- |
| **1. Despacho real en Planta (`Planificada`)** | `hoja_ruta` (`codigo_ruta`, `id_vehiculo`, `id_usuario_chofer`, `fecha_despacho`, `turno_despacho`, `estado_ruta`, `bidones_cargados_salida`), `parada_ruta` (`id_hoja_ruta`, `id_pedido`, `numero_orden_visita`, `hora_estimada_llegada`, `estado_visita`), `vehiculo`, `usuario`, `rol`, `pedido` | Tabla/modal de `DespachoPage.jsx` en `localStorage` + listas fijas de choferes/unidades; backend `logistica` inicia/atiende/cierra rutas pero no las crea ni lista contexto | Endpoints `GET /api/logistica/despacho/contexto` y `POST /api/logistica/despacho/rutas` con `FOR UPDATE` (`vehiculo` → `pedidos` ordenados) validando capacidad, unidad no en mantenimiento, chofer activo y pedidos sin otra ruta activa; conexión real de `DespachoPage`/`ModalNuevaRuta` | **Sí alcanza** (no modifica `inventario_bidon` aún) |
| **2. Inventario base: lectura y Llenado Rápido** | `inventario_bidon` (`stock_llenos_planta`, `stock_vacios_planta`, `stock_clientes_custodia`, `stock_mermas_bajas`, `total_parque_empresa`, `fecha_balance`), `movimiento_inventario` (`id_inventario`, `tipo_movimiento='Ingreso por Llenado/Producción'`, `cantidad_bidones`, `origen_ubicacion`, `destino_ubicacion`, `fecha_movimiento`) | `backend/src/modules/inventario/` solo con `.gitkeep`; `InventarioPage.jsx` y `ModalLlenadoRapido.jsx` operan en `localStorage` con parque mock `3000` | Módulo `/api/inventario` (`GET /estado`, `POST /llenado` con `FOR UPDATE` en `inventario_bidon` preservando `chk_balance_parque_total` y validando vacíos suficientes); UI Planta conectada en modo autenticado y vista previa clara si no hay sesión | **Sí alcanza** (`+N` llenos y `-N` vacíos mantiene constante `total_parque_empresa`) |
| **3. Datos útiles infrautilizados sin inventar reglas** | `pago.voucher_url`, `pedido.fecha_programada`, `pedido.turno_entrega` | `HOJA_RUTA_INCLUDE` ya consulta `pago` y `pedido`, pero `formatearParada` no expone `voucherUrl` ni `fechaProgramada` | Exponer `voucherUrl` y `fechaProgramada` en `formatearParada` y mostrar comprobante digital en solo lectura en `ModalResultadoParada.jsx` cuando exista | **Sí alcanza** |
| **4. Inventario físico de ruta, envases nuevos, mermas de ruta y cuadre diario** | `inventario_bidon`, `movimiento_inventario` (`chk_tipo_movimiento`), `cuadre_diario_inventario` (`id_usuario_auditor`, `turno_auditoria`, `conteo_fisico_total`, `saldo_teorico_esperado`, `diferencia_balance`, `resultado_evaluacion`, `motivo_descuadre`), `registro_merma`, `intercambio_envases` | `InventarioPage.jsx` simula descuentos y genera `'CUADRE'`/`'RETORNO_VACIOS'` locales; `registrarResultadoParada` guarda `registro_merma` y `saldo_envases_custodia`, sin mover `inventario_bidon` | **DETENIDO por reglas pendientes (Q1–Q4):** definir cómo reflejar salida a ruta sin `stock_en_ruta`, qué pasa con `ENV-20L-VACIO` ante `chk_balance_parque_total`, cuándo pasa una merma de ruta a `stock_mermas_bajas` sin doble conteo y si `cuadre_diario_inventario` modifica `inventario_bidon` | **Parcial con límites estrictos:** `chk_balance_parque_total` solo tiene 4 columnas (sin `stock_en_ruta`) y `chk_tipo_movimiento` no admite `'Cuadre Diario'` |
| **5. Liquidación (`Completada -> Liquidada`), Caja de turno y Gastos** | `hoja_ruta.estado_ruta`, `caja_turno` (`turno`, `id_usuario_cajero`, `monto_inicial_apertura`, `total_efectivo_caja`, `total_digital_validado`, `total_gastos_operativos`, `monto_final_cierre`, `diferencia_arqueo`, `estado_caja`), `gasto_operativo` (`id_caja_turno`, `categoria_gasto`, `descripcion_motivo`, `monto_gasto`, `fecha_gasto`) | Dos vistas locales en Planta (`SubpanelLiquidacionRuta` y `LiquidacionChoferesTab`), `CajaPlantaView` en `localStorage`, `backend/src/modules/caja/` vacío (`.gitkeep`) | **DETENIDO por reglas pendientes (Q5–Q8):** definir pantalla única y matriz de roles, manejo de faltantes/sobrantes, cobros parciales/mixtos, bloqueo de caja sin liquidar y si un turno único abierto bloquea operaciones | **Parcial con límites:** `hoja_ruta` no tiene `id_caja_turno` ni columnas de diferencia/observación; `caja_turno` no tiene `observaciones` |
| **6. Validación/Rechazo de pagos digitales y aprobación de pedidos** | `pago` (`estado_pago`, `id_caja_turno`, `id_usuario_validador`, `fecha_validacion`), `pedido.estado_pedido` | `pedidos.service.js` marca `Validado` sin tocar `caja_turno` ni `pedido.estado_pedido`; `BandejaValidacionYape` usa `localStorage` | **DETENIDO por reglas y permisos (Q5, Q7):** definir vínculo con `caja_turno`, rechazo de pagos, cobros mixtos `pago[1..n]`, flujo a `'Aprobado'`, más **permiso** para editar `backend/src/modules/pedidos/` | **Sí alcanza** si se definen reglas |

**División de ejecución:**
- **Se implementa ahora (independiente de reglas financieras/stock pendientes):** Etapa 1 (Despacho real + `voucherUrl`/`fechaProgramada` + navegación/auth en `LayoutPlanta.jsx`) y Etapa 2 (Inventario base lectura + Llenado Rápido en `/api/inventario`).
- **Bloqueado hasta respuesta del usuario (no inventar totales):** Liquidación `Completada -> Liquidada`, Apertura/Arqueo/Gastos en `caja_turno`/`gasto_operativo`, Validación Yape en `pago`/`caja_turno`, Descuentos en ruta/envases nuevos/mermas en `inventario_bidon` y `cuadre_diario_inventario`, más `KpiGuilloche.jsx` y `backend/src/modules/pedidos/`.

### 4.12 Auditoría independiente en código actual (solo verificación)
- **Dictamen directo:** **No está completo en código** para el ciclo completo de Liquidación, Caja, Salida/Retorno físico e Inventario restante. Sí están completos en código **Despacho inicial (`Planificada`)**, **Reparto en campo (`iniciar`, `parada`, `completar`, `>1` merma, `voucherUrl`)**, **Lectura/Llenado Rápido de Inventario** e **identidad/sesión en `LayoutPlanta`**.
- **Hallazgos adicionales detectados al revisar el código real:**
  1. *(Alta)* **Liquidación, Caja (`caja_turno`, `gasto_operativo`), Salida/Retorno físico e Inventario (`Declarar merma`, `Cuadre diario`) sin conexión E2E** esperando reglas `Q1–Q9`; `CajaPlantaView.jsx`/`useCajaPlanta.js`/`LiquidacionChoferesTab.jsx` y vistas no migradas de Planta (`ClientesPage`, `ConfiguracionPage`, `ReportesPage`) siguen operando sobre `localStorage` y `mockPedidos.js`, sin validar rol en `CajaPlantaView`.
  2. *(Media)* **`App.jsx` sin `<RutaProtegida>` en `/planta` y `/reparto`:** el backend sí bloquea por rol (`403`), pero por URL directa un `CHOFER` o `CLIENTE_B2B` aún puede abrir vistas en `localStorage` (`caja`, `clientes`, `reportes`, `configuracion`).
  3. *(Media)* **Fallback silencioso ante error en `/reparto`:** `useRutaRepartidor.js` (`catch`) activa `demoRutaFallback` (`localStorage`) si falla `/api/logistica/mi-ruta` aun con sesión activa (muestra `BannerModoPreview`, pero puede inducir confusión frente a un error de red). En contraste, `DespachoPage` e `InventarioPage` muestran error con `Reintentar` sin pasar a `localStorage`.
  4. *(Media)* **Pagos parciales y mixtos (`pago[1..n]`) sin resolver en Reparto y regla implícita en Despacho:** `logistica.service.js` solo evalúa `pago[0]` (`cobra 0` en efectivo si `pago[0]` es digital aunque exista otro registro en `pago`), marca `'Entregado'` aunque cobre menos del total sin deuda/abono, y `obtenerContextoDespacho`/`crearHojaRutaDespacho` permiten programar pedidos `'Pendiente'` y pagos Yape `'Pendiente'` (heredado de `iniciarRuta`, solo bloquea `'Rechazado'`) sin confirmación del usuario (`Q5`, `Q7`).
  5. *(Baja)* **`GET /api/inventario/estado` consulta los últimos 10 `cuadre_diario_inventario`, pero `InventarioPage.jsx` todavía no los renderiza**, y `ModalResultadoParada.jsx` sigue sin persistir el motivo de visita fallida en BD.
- **Control de versiones, respaldos y alcance comprobado:**
  - `schema.prisma`, `database.sql`, `seeds.sql`, `pedidos.service.js`, `auth.service.js`, `KpiGuilloche.jsx`, `mockPedidos.js` y `useCajaPlanta.js` sin cambios recientes (fechas `18–25/11/2026`); diff nulo frente a `HEAD` y commit `1b68f21` en esquemas SQL y módulos `auth`/`pedidos`/`cliente`.
  - Cambios recientes (`28/11/2026`) verificados contra `backups_reparto/` (`10`), `backups_reparto_v2/` (`8`) y `backups_reparto_v3/` (`20`): acotados únicamente a `AVANCE_REPARTO.md`, `backend/src/app.js`, `backend/src/modules/logistica/*`, `backend/src/modules/inventario/*`, `frontend/src/api/{logistica,inventario}.api.js`, `frontend/src/modules/repartidor/*` y `frontend/src/modules/planta/{LayoutPlanta,despacho,inventario,__tests__}`.
  - *Limitación comprobada:* `git status` muestra cambios previos sin commit anteriores al `28/11/2026` en archivos compartidos/Planta (`components/ui/*`, `App.jsx`, `caja/*`, etc.) que ya existían antes de la implementación revisada.

---

## 5. Decisiones

- **Aprobado:**
  - Reestructuración UX/UI del módulo de reparto (Pasos 1B–7 completados).
  - Corrección **únicamente** de concurrencia en escrituras de reparto (backend `logistica` y frontend `repartidor`) y protección/desbloqueo de mermas (`> 1`).
  - Diseño e implementación del flujo completo **donde existen reglas claras sin modificar estructura de BD** (Etapa 1 Despacho + campos útiles y Etapa 2 Inventario base + autenticación en `LayoutPlanta.jsx`), **deteniendo** lo que depende de reglas financieras/stock pendientes (`Q1–Q9`).
- **Rechazado:** Ninguno.
- **Pendiente de respuesta del usuario (`Q1–Q9` + permisos):**
  1. **Q1 (Salida a Ruta en `inventario_bidon`):** Cómo reflejar envases en camión sin columna `stock_en_ruta` bajo `chk_balance_parque_total` (solo descontar `llenos` al entregar/liquidar vs mover temporalmente a `stock_clientes_custodia`).
  2. **Q2 (Envases nuevos `ENV-20L-VACIO`):** Si salen físicamente del parque de `inventario_bidon` (reduciendo `total_parque_empresa`) o cómo debe cuadrar el `CHECK`.
  3. **Q3 (Mermas en ruta):** Si `registro_merma` de ruta ya viene descontado de vacíos o debe restar stock y pasar a `stock_mermas_bajas` (`Baja Definitiva por Merma`) al liquidar; y si se bloquea origen `'Ruta Reparto'` en el modal manual de Planta.
  4. **Q4 (`cuadre_diario_inventario` vs `inventario_bidon`):** Cómo ajustar discrepancias si `chk_tipo_movimiento` solo admite 5 tipos y no incluye `'Cuadre Diario'`.
  5. **Q5 (Pantalla única de Liquidación y matriz de roles):** Elegir entre `CajaPlantaView` (`LiquidacionChoferesTab`) y `DespachoPage` (`SubpanelLiquidacionRuta`), confirmar si Despacho acepta `'Pendiente'`/`'Aprobado'` y roles exactos (`ADMINISTRADOR`, `SUPERVISOR_PLANTA`, `CAJERO`) por acción.
  6. **Q6 (Diferencias de efectivo/envases en liquidación):** Bloquear cierre o registrar monto contado real (`hoja_ruta` sin columnas de diferencia/observación).
  7. **Q7 (Cobros parciales, mixtos `pago[1..n]`, deudas y validación Yape):** Cómo liquidar pagos menores a `monto_total` sin tabla de saldo pendiente, manejo de pagos mixtos y vínculo con `caja_turno`.
  8. **Q8 (Reglas de `caja_turno` y `gasto_operativo`):** Regla de 1 solo turno abierto, bloqueo sin turno abierto o con rutas sin liquidar, fórmula de `total_efectivo_caja` sin `observaciones` y catálogo final de categorías.
  9. **Q9 (Reapertura `'Completada' → 'En Despacho'`)**, **permisos explícitos** para tocar `backend/src/modules/pedidos/` y componente compartido `frontend/src/components/ui/KpiGuilloche.jsx` (Paso 1A), más `TELEFONO_CENTRAL`.

---

## 6. Cambios en el código

*(Copias locales de respaldo previas a las ediciones de concurrencia/mermas guardadas fuera del repo en la carpeta scratch de la sesión, sin credenciales.)*

### Etapa previa (Reestructuración UX/UI Pasos 1B–7)
- **Paso 1A (NO aplicado — requiere permiso por componente compartido):** `frontend/src/components/ui/KpiGuilloche.jsx`.
- **Paso 1B:** Creado `frontend/src/modules/repartidor/utils/estadoBadges.js`.
- **Paso 2:** Creados `frontend/src/modules/repartidor/components/BannerModoPreview.jsx` y `frontend/src/modules/repartidor/components/SelectorRutaDia.jsx`.
- **Paso 3:** Modificado `frontend/src/modules/repartidor/LayoutRepartidor.jsx` (`TELEFONO_CENTRAL` intacto).
- **Paso 4:** Creado `frontend/src/modules/repartidor/components/ResumenRutaCompacto.jsx`; modificados `CabeceraRutaCard.jsx` y `RutaActivaPage.jsx`.
- **Paso 5:** Modificado `frontend/src/modules/repartidor/components/TarjetaParadaRuta.jsx`.
- **Paso 6:** Modificado `frontend/src/modules/repartidor/components/ModalResultadoParada.jsx`.
- **Paso 7:** Modificados `frontend/src/modules/repartidor/pages/RendicionTurnoPage.jsx` y `frontend/src/modules/repartidor/components/ResumenRendicionCard.jsx`.

### Etapa actual (Corrección 1: Concurrencia y Corrección 2: Mermas > 1)
- **Backend (`backend/src/modules/logistica/`):**
  - `logistica.service.js`: Constructor inyectable `LogisticaService(db = prisma)` (mantiene `logisticaService` por defecto); helpers `ejecutarTransaccionConReintento`, `bloquearHojaRutaYVehiculo` y `bloquearCadenaParadaCliente` con `$queryRaw` parametrizado `FOR UPDATE` antes de validaciones dentro de `$transaction` en `iniciarRuta`, `registrarResultadoParada` y `completarRuta`; rechazo atómico `HTTP 409` en `registrarResultadoParada` cuando `registro_merma.length > 1` (protege entrega y visita fallida; mantiene sin cambios 0 o 1 merma).
  - `__tests__/logistica.test.mjs`: Agregadas 8 pruebas de simulación aislada en memoria (`crearMockDbConcurrencia` sin BD) cubriendo doble `iniciarRuta`, doble envío de parada, dos paradas simultáneas en la misma ruta, mismo cliente simultáneo en rutas distintas, carrera `completarRuta` vs `registrarResultadoParada` y doble `completarRuta`, carrera mismo vehículo (`completarRuta` + `iniciarRuta`), reintento limitado `P2034`/`40P01`, y rechazo atómico sin escrituras parciales para paradas con `> 1` merma.
- **Frontend (`frontend/src/modules/repartidor/`):**
  - `hooks/useRutaRepartidor.js`: Guardia síncrona `operacionActivaRef = useRef(false)` sobre `cargarRutas`, `iniciarRuta`, `registrarResultadoParada`, `completarRuta`, `seleccionarRuta` y `reiniciarDemo` para impedir envíos dobles o acciones paralelas antes de que React actualice estado.
  - `components/SelectorRutaDia.jsx`: Prop `disabled` aplicada a botones de cambio de ruta.
  - `components/CabeceraRutaCard.jsx`: Deshabilita `Iniciar Ruta`, navegación a rendición y `SelectorRutaDia` mientras exista cualquier `accionEnCurso`.
  - `components/TarjetaParadaRuta.jsx` y `pages/RutaActivaPage.jsx`: Deshabilitan apertura/acción de tarjetas durante `accionEnCurso`; `handleConfirmarParada` solo cierra modal si `registrarResultadoParada` retorna ruta actualizada.
  - `pages/RendicionTurnoPage.jsx`: Protege `handleConfirmarCompletar`, `ConfirmDialog`, botón `Finalizar Reparto`, `Volver a Paradas` y `SelectorRutaDia` con `accionEnCurso` (sin modificar componente compartido `ConfirmDialog.jsx`).
  - `components/ModalResultadoParada.jsx`: Detecta `parada.mermas?.length > 1`, muestra alerta clara bloqueante y deshabilita guardado y campos de merma cuando hay `> 1` merma (mantiene igual 0/1 merma); agrega `enviandoRef` síncrono y banner inline `errorEnvio` ante fallos del backend.
### Etapa posterior (Desbloqueo de cierre y conservación en paradas con > 1 merma)
*(Copia previa independiente sin sobrescribir la anterior guardada en `scratch/backups_reparto_v2/`, 8 archivos, sin credenciales.)*

- **Backend (`backend/src/modules/logistica/`):**
  - `logistica.service.js`: En `registrarResultadoParada`, si `registro_merma.length > 1` (`tieneMultiplesMermas`): permite guardar entregas (`Visitado y Entregado`) y visitas fallidas (`Cliente Ausente`, `Reprogramado`, `Cancelado`) omitiendo cualquier `deleteMany`, `update` o `create` sobre `registro_merma` cuando `payload.merma` es `null`/`undefined`; rechaza atómicamente toda la transacción con `HTTP 409` si la petición envía un objeto `merma` no nulo; mantiene ordenamiento por `fecha_registro: 'asc'` y conserva sin cambios `0` o `1` merma y todos los bloqueos `FOR UPDATE`. Verificado que `construirResumenRuta` suma `cantidadDeteriorada` de todas las mermas en todas las paradas (entregadas, fallidas o pendientes).
  - `__tests__/logistica.test.mjs`: Actualizada la prueba de múltiples mermas (prueba 14 de 14) verificando entrega con conservación, rechazo de merma nueva sin escrituras parciales, visita fallida con conservación y restauración de custodia, cierre exitoso con `completarRuta` sumando todas las mermas (`mermasTotal`), concurrencia en parada con `> 1` merma, y comportamiento normal para `0` y `1` merma.
- **Frontend (`frontend/src/modules/repartidor/`):**
  - `components/ModalResultadoParada.jsx`: En `useEffect` solo carga `parada.mermas[0]` cuando `length === 1` (con `> 1` nunca carga ni envía una merma como única); muestra bloque de solo lectura con todas las mermas (`#idx`, tipo, cantidad, motivo, origen, fecha Lima y aviso si faltara algún metadato) visible tanto en entrega como en visitas fallidas, avisando que se conservarán al guardar; habilita selector de estado y botón `Confirmar Registro` enviando siempre `merma: null`.
  - `components/TarjetaParadaRuta.jsx`: Muestra resumen de registros y bidones en merma (`totalRegistrosMerma` y `totalMermas`) también en tarjetas pendientes o de visita fallida cuando existen mermas conservadas.
  - `pages/RendicionTurnoPage.jsx`: Muestra explícitamente conteo de registros y total de bidones deteriorados en el panel de mermas (`{mermasLista.length} reg. · {totalMermasBidones} bid.`), manteniendo cada registro en lista.
  - `utils/demoRutaFallback.js`: Alineado `registrarResultadoParadaPreview` para conservar todas las mermas en entrega/fallida cuando `mermas.length > 1` y rechazar envíos con `payload.merma`.
  - `__tests__/rutaHelpers.test.mjs`: Agregada prueba #7 verificando `registrarResultadoParadaPreview` con múltiples mermas en entrega/fallida, total `mermasTotal` y rechazo de nueva merma.
- **UI compartida y otros módulos:** Intactos.
- **Pruebas ejecutadas en la etapa previa:** `logistica.test.mjs` 14/14 PASS (`3018.73ms`), `rutaHelpers.test.mjs` 7/7 PASS (`100.60ms`), `vite build` PASS (`11.50s`).

### Etapa actual (Despacho en Planta + Inventario Base Llenado Rápido + Campos útiles + Auth Planta)
*(Copia previa independiente sin sobrescribir `backups_reparto/` ni `backups_reparto_v2/` guardada en `scratch/backups_reparto_v3/`, 20 archivos, sin credenciales. Sin cambios en `schema.prisma`, `database.sql` ni `seeds.sql`.)*

- **Backend (`backend/src/`):**
  - `modules/logistica/logistica.routes.js`: RBAC por grupo de ruta; `GET /despacho/contexto` y `POST /despacho/rutas` limitados a `ADMINISTRADOR` y `SUPERVISOR_PLANTA`; rutas de ruta en campo limitadas a `CHOFER` y `ADMINISTRADOR`.
  - `modules/logistica/logistica.schema.js`: Agregados `TURNO_DESPACHO`, `paradaDespachoItemSchema` (`HH:mm` validado 00–23 / 00–59) y `crearHojaRutaDespachoSchema` (fecha calendario real, sin pedidos repetidos).
  - `modules/logistica/logistica.controller.js`: Handlers `getDespachoContexto` y `crearRutaDespacho`.
  - `modules/logistica/logistica.service.js`: Agregados `formatearFechaISO`, `parsearHoraTime`, `formatearPedidoDisponibleDespacho`, `generarCodigoRutaSiguiente`, `obtenerContextoDespacho()` y `crearHojaRutaDespacho()` con bloqueo pesimista global acíclico (`vehiculo` → `pedido` ordenados ascendente) + reintento ante `P2002` en `codigo_ruta`; `formatearParada` expone `pedido.fechaProgramada` y `pago.voucherUrl`.
  - `modules/logistica/__tests__/logistica.test.mjs`: Ampliado a **19 pruebas aisladas** (mock DB `crearMockDbConcurrencia` con índice único `codigo_ruta` al confirmar y tests de Despacho + concurrencia).
  - `modules/inventario/{inventario.schema.js,inventario.service.js,inventario.controller.js,inventario.routes.js}` y montaje en `backend/src/app.js` (`/api/inventario` para `ADMINISTRADOR` y `SUPERVISOR_PLANTA`): `obtenerEstadoInventario()` (lectura de `inventario_bidon`, `movimiento_inventario` y últimos 10 `cuadre_diario_inventario`) y `registrarLlenadoRapido()` (`SELECT ... FROM "inventario_bidon" ORDER BY "id_inventario" DESC LIMIT 1 FOR UPDATE`, valida vacíos disponibles y `chk_balance_parque_total`, inserta `'Ingreso por Llenado/Producción'`).
  - `modules/inventario/__tests__/inventario.test.mjs`: **5 pruebas aisladas** (Zod/enum CHECK, lectura vacía/con balance, conservación patrimonial, carrera simultánea con `FOR UPDATE`, reintento `P2034` y parque inconsistente).
- **Frontend (`frontend/src/`):**
  - `api/logistica.api.js`: Agregadas `getDespachoContextoApi` y `crearRutaDespachoApi`.
  - `api/inventario.api.js`: Creadas `getEstadoInventarioApi` y `registrarLlenadoRapidoApi`.
  - `modules/repartidor/components/ModalResultadoParada.jsx`: Muestra `fechaProgramada`/`turnoEntrega` y comprobante digital (`voucherUrl` validado contra esquemas seguros) en solo lectura.
  - `modules/planta/LayoutPlanta.jsx`: Conectado con `useAuth()` (iniciales/nombre/rol real, cierre/inicio de sesión en sidebar, estado de sesión real sin usar turno local ni conteos `localStorage` cuando existe JWT); conserva vista previa local cuando no hay sesión.
  - `modules/planta/despacho/`: Creado `utils/despachoHelpers.js` y conectados `DespachoPage.jsx`, `DespachoMetricsStrip.jsx`, `ModalNuevaRuta.jsx` y `SubpanelLiquidacionRuta.jsx`. Permite planificar rutas reales (`Planificada`) desde pedidos elegibles/flota/choferes BD; `SubpanelLiquidacionRuta` en modo conectado queda en solo lectura con bloqueo claro de liquidación pendiente de reglas (`Q1–Q9`); mantiene modo vista previa local explícito sin borrar ni subir `localStorage` previo.
  - `modules/planta/inventario/`: Creado `utils/inventarioHelpers.js` y conectados `InventarioPage.jsx`, `ModalLlenadoRapido.jsx` y `TablaHistorialInventario.jsx`. Opera lectura real y `Llenado rápido` en BD; deshabilita `Declarar merma` y `Cuadre diario` en modo conectado con aviso explícito; mantiene vista previa local cuando no hay sesión.
  - `modules/planta/__tests__/plantaHelpers.test.mjs`: **2 pruebas unitarias** para `normalizarRutaDespacho` y `normalizarMovimientoInventario`.

### Etapa final actual (2 correcciones puntuales: error/incertidumbre en Reparto + RBAC con `RutaProtegida`)
*(Copia previa independiente sin sobrescribir las anteriores guardada en `scratch/backups_reparto_v4/`, 10 archivos, sin credenciales.)*

- **Corrección 1 — Reparto sin vista previa ni `localStorage` ante fallos de backend + recuperación ante incertidumbre:**
  - `frontend/src/api/logistica.api.js`: Creada `ErrorLogisticaApi` con timeout (`15000ms` vía `AbortController`) y clasificación de `estadoIncierto` (`true` solo en mutaciones cuando cae la conexión, vence el timeout, devuelve `HTTP >= 500` o JSON ilegible; `false` en `GET` y `HTTP 4xx`).
  - `frontend/src/modules/repartidor/utils/logisticaEstadoSync.js`: Creados `ejecutarConsultaEstadoReal` y `resolverFalloMutacionLogistica` (lógica pura sin React ni `localStorage`). Si falla una mutación con `estadoIncierto`, consulta inmediatamente `GET /api/logistica/mi-ruta`: si responde, actualiza rutas reales y muestra aviso `INCERTIDUMBRE_VERIFICADA` sin indicar que se guardó; si también falla la consulta real, activa `bloqueoEscritura: true` (`INCERTIDUMBRE_PENDIENTE`) impidiendo repetir escrituras hasta que `Consultar estado real` tenga éxito.
  - `frontend/src/modules/repartidor/hooks/useRutaRepartidor.js`: Eliminado el import y fallback a `demoRutaFallback`/`localStorage` (conservando sin borrar cualquier dato previo del navegador); agrega `errorOperacion`, `bloqueoPorIncertidumbre`, `consultarEstadoReal`, `reintentarUltimaAccion` y `limpiarErrorOperacion`.
  - `frontend/src/modules/repartidor/components/BannerErrorLogistica.jsx`, `CabeceraRutaCard.jsx`, `RutaActivaPage.jsx`, `RendicionTurnoPage.jsx` y `ModalResultadoParada.jsx`: `RutaActivaPage` deriva `paradaModal` desde `paradaModalId` sobre el estado vivo del servidor (para reflejar el estado real tras sincronizar); bloqueo visual y funcional de escrituras durante `bloqueoPorIncertidumbre`, botones `Consultar estado real` / `Reintentar` y conservación de avisos de error al refrescar datos de parada.
  - `frontend/src/modules/repartidor/__tests__/logisticaEstadoSync.test.mjs`: **5 pruebas aisladas** verificando fallo `GET`, `4xx`, incertidumbre verificada, bloqueo estricto hasta reconsulta exitosa y clasificación HTTP/red con `fetch` simulado (sin red real ni BD).
- **Corrección 2 — Protección de rutas `/planta`, `/reparto` y subrutas con `RutaProtegida`:**
  - `frontend/src/App.jsx`: Protege `/planta` (`ADMINISTRADOR`, `SUPERVISOR_PLANTA`, `CAJERO`), `/planta/despacho` y `/planta/inventario` (`ADMINISTRADOR`, `SUPERVISOR_PLANTA` según backend) y `/reparto` + subruta `rendicion` (`CHOFER`, `ADMINISTRADOR` según backend), usando `RutaProtegida` sin modificar su lógica interna y agregando `RedireccionInicioPlanta` (`SUPERVISOR_PLANTA → /planta/inventario`, resto de Planta → `/planta/caja`). Bloquea vistas sin sesión y bloquea al `CHOFER` en `/planta`. Para `/planta/caja`, `clientes`, `reportes`, `configuracion` y `catalogo-kpi` se mantiene el filtro base de roles de Planta sin inventar restricciones más cerradas hasta confirmación del usuario.
  - `frontend/src/modules/planta/LayoutPlanta.jsx`: Oculta `Despacho` e `Inventario` en la barra lateral cuando el rol es `CAJERO` y quita el botón de `Iniciar sesión` al exigir sesión previa vía `RutaProtegida`.
- **UI compartida (`components/ui/*`, `RutaProtegida.jsx`), `pedidos/*`, `caja/*`, `inventario/*`, `schema.prisma`, `database.sql`, `seeds.sql`:** Intactos.
- **Cobertura actual sobre las 18 tablas (contando solo conexión E2E):**
  - **Conectadas de extremo a extremo (15 de 18):**
    - **Completas en flujo de Reparto/Despacho/Pedidos/Auth (13):** `hoja_ruta` (falta transición `'Completada' → 'Liquidada'`), `parada_ruta`, `vehiculo`, `usuario`, `rol`, `pedido` (falta aprobación explícita `Pendiente → Aprobado`), `detalle_pedido`, `producto`, `cliente`, `direccion_entrega`, `pago` (falta validación/rechazo digital en Caja y cobros mixtos), `intercambio_envases`, `registro_merma` (falta merma manual de Planta ligada a stock).
    - **Conectadas parcialmente E2E en Inventario Planta (2 nuevas):** `inventario_bidon` y `movimiento_inventario` (operando lectura real + `'Ingreso por Llenado/Producción'`; faltan movimientos de despacho/retorno/envases nuevos/mermas/cuadre según `Q1–Q4`).
  - **Sin conexión E2E aún (3 de 18):** `cuadre_diario_inventario` (solo lectura en `GET /api/inventario/estado`, sin escritura ni UI conectada por `Q4`), `caja_turno` y `gasto_operativo` (backend `.gitkeep` y UI Caja en vista previa local esperando `Q5–Q8`).

### Etapa actual (Apertura temporal de acceso frontend sin bloqueo de login para trabajo/inspección UI)
*(Copia previa independiente sin sobrescribir `backups_reparto/`, `backups_reparto_v2/`, `backups_reparto_v3/` ni `backups_reparto_v4/` guardada en `scratch/backups_reparto_v5/`, incluyendo `AVANCE_REPARTO.md`, `App.jsx`, `LayoutPlanta.jsx`, `useRutaRepartidor.js`, `RutaActivaPage.jsx`, `RendicionTurnoPage.jsx` y `LayoutRepartidor.jsx`, sin credenciales.)*

- **Enfoque aplicado (sin sesiones falsas ni modificación de base de datos):**
  - `frontend/src/App.jsx`: Retirados temporalmente `<RutaProtegida>` y `RedireccionInicioPlanta` en `/planta` (index redirige a `/planta/caja`) y `/reparto` para permitir abrir directamente cualquier vista del frontend sin redirigir a `/login`. Deja documentado que `<RutaProtegida>` debe restaurarse al terminar la revisión del frontend.
  - `frontend/src/modules/planta/LayoutPlanta.jsx` y `frontend/src/modules/repartidor/LayoutRepartidor.jsx`: Restaurado el botón `Iniciar sesión` / `Iniciar Sesión` en el pie de navegación cuando no existe `token`, conservando `Cerrar sesión` cuando hay sesión activa.
  - `frontend/src/modules/repartidor/hooks/useRutaRepartidor.js`: Restaura `demoRutaFallback` + `BannerModoPreview` **únicamente cuando `!token`** (vista previa local sincronizada con la estructura real del DTO/BD, con botón `Reiniciar demo`, sin crear sesión falsa). Si existe `token` (`CHOFER`/`ADMINISTRADOR` o rol no autorizado), **mantiene intacta la Corrección 1**: nunca usa vista previa ni `localStorage`, nunca borra datos previos y exige `Consultar estado real` si una mutación queda en estado incierto.
  - `frontend/src/modules/repartidor/pages/RutaActivaPage.jsx` y `RendicionTurnoPage.jsx`: Renderizan `<BannerModoPreview />` encima del contenido únicamente cuando `modoLocal === true` (`!token`).
- **UI compartida (`components/ui/*`, `RutaProtegida.jsx`), backend, `schema.prisma`, `database.sql`, `seeds.sql`:** Intactos (`git diff` vacío en archivos de BD).
- **Pruebas ejecutadas después de la edición final (aisladas sin BD; `.env`, `.env.local`, `backend/.env*`, `frontend/.env*` verificados ausentes; `NODE_ENV=test` y `DATABASE_URL`/`DIRECT_URL` ficticios):**
  - Suite unificada `node --test` (5 archivos): **PASS (`38/38`, `0` fallos, `0` omitidas, `3512.21ms`, exit `0`)** — `inventario.test.mjs` (`5`), `logistica.test.mjs` (`19`), `plantaHelpers.test.mjs` (`2`), `logisticaEstadoSync.test.mjs` (`5`), `rutaHelpers.test.mjs` (`7`).
  - `npx vite build` en `frontend/`: **PASS (`2375 modules transformed`, `✓ built in 10.57s`, exit `0`)**.
  - *No probado:* ejecución real contra PostgreSQL/Supabase ni pruebas interactivas en navegador con servidor levantado.
- **Restricción de base de datos:** Cumplida al 100%.

---

## 7. Siguiente paso (Guía de verificación en entorno separado de producción)

Validar en **entorno de pruebas con PostgreSQL local separado (`starlife_reparto_test`), datos ficticios y navegador** antes de producción:
1. **Verificar aislamiento de entorno:** Confirmar antes de cualquier escritura que la sesión apunta a `starlife_reparto_test` (`SELECT current_database(), inet_server_addr(), inet_server_port();`), nunca a Supabase ni base productiva, `frontend` apunta a `VITE_API_URL=http://localhost:3000/api` y no existen credenciales reales en `.env`.
2. **Reactivación y verificación de `RutaProtegida` (al terminar trabajo visual frontend):**
   - Restaurar `<RutaProtegida>` en `frontend/src/App.jsx` cuando termines tu revisión del frontend y probar:
   - Visitar `/planta`, `/planta/caja`, `/planta/despacho`, `/planta/inventario` y `/reparto` sin sesión → redirección inmediata a `/login` (sin abrir vista previa local si se vuelve a restringir acceso sin sesión).
   - Autenticado como `CHOFER` intentando abrir `/planta` o cualquier subruta → redirección a `/reparto`.
   - Autenticado como `CAJERO` intentando abrir `/planta/despacho` o `/planta/inventario` → redirección a `/planta/caja` (y enlaces ocultos en menú).
   - Autenticado como `SUPERVISOR_PLANTA` entrando a `/planta` → redirección a `/planta/inventario`.
3. **Errores de red e incertidumbre en `/reparto`:**
   - Con sesión `CHOFER` iniciada, apagar backend o simular *Offline* en DevTools al cargar `/reparto` → muestra error y botón `Reintentar conexión` (nunca abre vista previa local ni guarda/borra `localStorage`).
   - Simular corte de conexión durante `PATCH /resultado` o `completar` → avisa incertidumbre, consulta automáticamente `GET /mi-ruta` y si también falla bloquea botones hasta pulsar `Consultar estado real` con éxito.
4. **Despacho en Planta (`GET /api/logistica/despacho/contexto` y `POST /api/logistica/despacho/rutas`):**
   - Autenticado como `ADMINISTRADOR` o `SUPERVISOR_PLANTA` en `/planta/despacho`: crear una ruta `Planificada` con vehículo disponible, `CHOFER` activo y 2+ pedidos elegibles ordenados → código único `HR-YYYYMMDD-01`, `parada_ruta` ordenada (`1..N`), `hora_estimada_llegada` guardada, pedidos ya no aparecen como disponibles.
   - Autenticado como `CHOFER` o `CAJERO` intentando llamar `GET/POST /api/logistica/despacho/*` → `403`.
   - Carrera paralela (`Promise.all`) despachando el **mismo pedido** en dos peticiones → 1 éxito y 1 `409` sin filas huérfanas; carrera despachando el mismo día en **distintos vehículos/pedidos** → correlativos `HR-...-01` y `HR-...-02` sin error `P2002`.
   - Intentar asignar unidad `'En Mantenimiento'`/`'Fuera de Servicio'`, exceder `capacidad_bidones`, o declarar carga menor al total de recargas → rechazo `400/409` sin escrituras.
5. **Inventario Base en Planta (`GET /api/inventario/estado` y `POST /api/inventario/llenado`):**
   - Autenticado como `ADMINISTRADOR` o `SUPERVISOR_PLANTA` en `/planta/inventario`: verificar lectura real del balance en `inventario_bidon` (`stock_llenos + vacios + custodia + mermas = total_parque_empresa`).
   - Ejecutar Llenado Rápido por `N <= stock_vacios_planta` → incrementa `stock_llenos_planta`, descuenta `stock_vacios_planta`, conserva `chk_balance_parque_total` y registra `'Ingreso por Llenado/Producción'`.
   - Enviar dos peticiones paralelas que juntas superen `stock_vacios_planta` → `FOR UPDATE` serializa y solo permite la válida (`409` en la segunda, vacíos nunca negativos). Confirmar que `Declarar merma` y `Cuadre diario` permanecen bloqueados en UI conectada.
6. **Reparto en Campo, Concurrencia, Comprobante Digital y `> 1` Merma:**
   - Verificar en `/reparto` que las paradas con comprobante digital muestran enlace seguro `Ver voucher` y fecha/turno programados.
   - Ejecutar en paralelo: doble `PATCH /api/logistica/paradas/:id/resultado`, dos paradas del mismo cliente en la misma ruta y en rutas distintas, competencia `completar` vs `resultado`, competencia `iniciar` vs `iniciar` / `completar` en el mismo vehículo, acceso de chofer ajeno (`403`), y cierre exitoso en paradas con `0`, `1` y `2+` mermas (conservando `N` filas y bloqueando con `409` si se envía `merma` nueva sobre parada con `> 1`).
7. **Celular y computadora:** Probar diseño responsive en DevTools y/o móvil por USB (`adb reverse tcp:5173 tcp:5173` y `adb reverse tcp:3000 tcp:3000`) bajo red lenta (*Slow 3G*).
8. **Responder preguntas `Q1–Q9`, permisos de pantalla pendientes (`/planta/caja`, `clientes`, `reportes`, `configuracion`, `catalogo-kpi`) y permisos de edición (`pedidos/*`, `KpiGuilloche.jsx`)** antes de continuar.
