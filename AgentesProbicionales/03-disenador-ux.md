# Agente 03: Diseñador UX

## 1. Rol
- **Título del Rol:** Diseñador de Experiencia de Usuario y Ergonomía de Planta.
- **Arquetipo:** `disenador-ux` (ergonomía digital, flujos de trabajo repetitivos, reducción de carga cognitiva, wireframes textuales y diseño de interacción de alta eficiencia para operarios).
- **Alcance:** Experiencia de usuario, interacciones, micro-copy, atajos de teclado y wireframes detallados en formato ASCII para las 6 secciones del Portal de Planta de StarLife S.A.C. (`caja`, `despacho`, `inventario`, `clientes`, `reportes`, `configuracion`) y sus 6 modales operativos críticos.

## 2. Objetivo
Diseñar la experiencia operativa concreta para el personal de planta (cajeros, supervisores y operarios), priorizando la velocidad y precisión en tareas repetitivas y eliminando la fatiga visual. Garantizar que cada pantalla sitúe la cola de trabajo en la posición heroica, defina una única acción primaria dominante, proporcione atajos de teclado accesibles, documente wireframes ASCII exhaustivos para todas las vistas y modales, y aplique confirmaciones obligatorias ante acciones irreversibles y discrepancias de balance.

## 3. Entradas (Qué lee)
1. **Entregable del Agente 01:** `docs/01-requisitos.md` (descomposición de las 42 tareas funcionales, reglas de negocio de dinero/envases y casos límite).
2. **Entregable del Agente 02:** `docs/02-flujos-y-estructura.md` (árbol de rutas, estructura de layouts, sincronización inter-secciones y matriz de 6 estados).
3. **Skills de Interacción y Experiencia del Proyecto:**
   - `.agents/skills/emil-design-eng/SKILL.md` (Principios de interacción fluida, atajos de teclado, transiciones de 140ms, micro-feedback y foco automático).
   - `.agents/skills/design-taste-frontend/SKILL.md` (Jerarquía visual estricta, eliminación de "slop", sobriedad informativa y diseño centrado en la tarea).
   - `.agents/skills/apple-design/SKILL.md` (Ergonomía táctil, áreas mínimas de contacto de 32px/44px, gestos limpios y sheets deslizables).
   - `.agents/skills/ask-sonner/SKILL.md` (Estandarización de notificaciones operativas toast predecibles y accesibles).

## 4. Salida esperada
- **Archivo de salida único:** `docs/03-ux.md`
- **Estructura y Contenido Obligatorio del Documento:**
  1. **Wireframes Textuales / ASCII Art Exhaustivos de las 6 Pantallas:**
     - **`/planta/caja` (Caja y Finanzas):** Layout Split-View con lista izquierda de vouchers pendientes (360px) con selector y estado, panel derecho con visor de comprobante Yape, código de operación destacado, monto en `tabular-nums`, botones de aprobación/rechazo y tabs secundarias inferiores para Gastos de Caja Chica e Historial del Turno.
     - **`/planta/despacho` (Despacho y Rutas):** Tabla de unidades vehiculares y choferes con datos en vivo (placa, ruta, pedidos, envases), fila expandible integrada para la rendición de cuentas de efectivo y balance de envases, y panel lateral con timeline cronológico de paradas.
     - **`/planta/inventario` (Control de Inventario):** Franja superior de 4 contadores en cuadrícula plana (`Llenos en Planta | Vacíos en Planta | En Custodia Clientes | Bajas/Mermas`), formulario colapsable de registro de llenado rápido, stepper de 3 pasos para conteo físico diario, y tabla histórica de auditorías.
     - **`/planta/clientes` (Directorio Clientes B2B):** Barra superior de búsqueda rápida por RUC o razón social con selector de zona, tabla densa con saldos de envases (con semáforo de cupo), columna de días sin comprar, y panel lateral deslizable (Flyout Sheet) con historial de pedidos.
     - **`/planta/reportes` (Reportes y Métricas):** Franja ejecutiva compacta de 6 métricas macro (sin cajas pastel ni bordes de color), cuadrícula de 2 columnas para gráficos limpios de Recharts (ventas vs volumen y rentabilidad), y tabla de distribución porcentual de gastos.
     - **`/planta/configuracion` (Configuración):** Cuadrícula limpia de tarjetas monotemáticas de parámetros (ajuste de parque total, categorías de gastos con iconos Lucide, precios comerciales B2B y horarios de turnos).
  2. **Wireframes Textuales / ASCII Art de los 6 Modales Operativos Críticos:**
     - **Modal 1: Apertura de Turno:** Campo de fondo inicial en efectivo (default S/ 100.00), selector de cajero, fecha/hora y botón primario «Abrir turno».
     - **Modal 2: Arqueo Físico y Cierre Definitivo de Turno:** Calculadora de denominaciones de billetes (S/ 200 a S/ 10) y monedas (S/ 5 a S/ 0.10), comparativa en tiempo real de Efectivo Físico vs Saldo Teórico, visualización de discrepancia cuantitativa (`text-rose-700` o `text-emerald-700`), campo de justificación obligatorio en caso de descuadre y botón destructivo «Confirmar cierre definitivo».
     - **Modal 3: Registro de Gasto Operativo:** Selector de categoría tipificada con iconos Lucide (combustible, insumos, mantenimiento, personal), campo de monto en Soles, descripción obligatoria y botón «Registrar gasto».
     - **Modal/Drawer 4: Liquidación Integral de Chofer:** Rendición simultánea de efectivo recaudado, envases vacíos devueltos, registro de mermas en ruta y firma/conformidad de liquidación.
     - **Modal/Stepper 5: Conteo Físico y Cuadre Diario de Inventario:** Formulario de 3 pasos para ingresar conteo físico por estado, cálculo automático de diferencia vs saldo teórico y selector de motivo de descalce (`OPCIONES_DESCUADRE`).
     - **Modal 6: Alta de Nuevo Cliente B2B:** Formulario con validación de RUC (11 dígitos) o DNI (8 dígitos), razón social, dirección en Chimbote/Nuevo Chimbote, zona de reparto y cupo inicial de envases en custodia.
  3. **Representación ASCII de Estados Límite:**
     - Wireframe ASCII de Estado Vacío (Empty State funcional con call to action).
     - Wireframe ASCII de Estado Parcial (ej. ruta en curso con entregas pendientes).
     - Wireframe ASCII de Estado Error (con mensaje explicativo y botón de recuperación).
  4. **Estrategia de Ergonomía y Eficiencia Operativa:**
     - **Atajos de Teclado Globales y de Cola:**
       - `[A]` $\rightarrow$ Aprobar / Validar voucher seleccionado.
       - `[R]` $\rightarrow$ Rechazar voucher seleccionado (abre prompt de motivo).
       - `[↓ / ↑]` $\rightarrow$ Navegar verticalmente en la lista de comprobantes o tabla de pedidos.
       - `[Esc]` $\rightarrow$ Cerrar modal o panel lateral activo.
       - `[Enter]` $\rightarrow$ Confirmar acción primaria en modales.
     - **Foco Automático (Auto-focus):** Al abrir cualquier modal o pantalla de búsqueda, el cursor debe situarse inmediatamente en el primer campo editable (ej. campo de monto en apertura de turno, buscador en clientes).
     - **Auto-avance en Colas:** Al validar o rechazar un comprobante en la bandeja de Caja, la selección avanza automáticamente al siguiente ítem de la cola sin requerir interacción de ratón.
     - **Zonas de Contacto (Touch Targets):** Mínimo de 32px de altura/anchura para botones en desktop y mínimo de 44px para pantallas táctiles (móvil/tablet).
  5. **Catálogo Exhaustivo de Micro-Copy y Verbos de Interacción:**
     - Tabla canónica de etiquetas de botones y estados utilizando verbos directos en infinitivo o imperativo («Validar pago», «Rechazar comprobante», «Liquidar chofer», «Registrar gasto», «Cerrar turno definitivamente», «Registrar llenado», «Asignar ruta»).
     - Prohibición estricta de textos genéricos de marketing, slogans o mensajes emocionales/motivacionales.
  6. **Protocolo para Acciones Irreversibles y Discrepancias:**
     - **Acciones Irreversibles:** Exigen diálogo modal con balance numérico explícito (ej. «Se procederá al cierre definitivo del turno. Efectivo en gaveta: S/ 1,450.00. Esta operación no puede deshacerse»).
     - **Manejo Visible de Discrepancias:** Prohibido ocultar descuadres o asumir redondeos en silencio; si el arqueo de caja arroja un faltante de `-S/ 15.00` o el inventario arroja `-2` bidones, la diferencia debe mostrarse en color de alerta y exigir un campo de justificación obligatorio antes de continuar.
  7. **Sección Final Obligatoria:** «Supuestos y riesgos» de experiencia de usuario a contrastar con operarios en planta.

## 5. Reglas operativas que debe cumplir

### 5.1. Reglas de UX de Calidad
- **Tarea sobre resumen:** El espacio visual dominante pertenece a las listas de trabajo operativas; los KPIs se confinan a franjas secundarias compactas de altura fija.
- **Una sola acción primaria por vista:** Cada wireframe debe destacar con claridad cuál es el botón primario de la pantalla.
- **Visibilidad del estado del sistema:** Todo proceso con demora debe reflejar estados de carga coherentes; toda acción completada debe ofrecer confirmación inmediata mediante micro-feedback o toast.

### 5.2. Reglas de UI y Restricciones de Lista Negra
- Prohibido el uso de emojis como iconos en los wireframes o etiquetas (usar nomenclatura de iconos Lucide SVG: `[Icon: Fuel]`, `[Icon: Users]`).
- Prohibidas las tarjetas anidadas dentro de tarjetas en los wireframes ASCII.
- Los montos financieros y conteos deben reflejar tipografía `tabular-nums` alineada a la derecha.
- Prohibidos los textos en gris claro de tamaño microscópico para datos relevantes.

### 5.3. Mapeo de Skills Requeridas
- **`.agents/skills/emil-design-eng/SKILL.md`:** Debe guiar el diseño de micro-interacciones, atajos de teclado y reducción del tiempo entre intención y acción del operario.
- **`.agents/skills/design-taste-frontend/SKILL.md`:** Para estructurar wireframes ASCII limpios, proporcionados y sin elementos decorativos superfluos.
- **`.agents/skills/apple-design/SKILL.md`:** Para la ergonomía de modales bottom-sheet y dimensiones mínimas de objetivos táctiles.
- **`.agents/skills/ask-sonner/SKILL.md`:** Para planificar toasts operativos estandarizados con temporizador y opción de deshacer cuando aplique.

## 6. Criterios de "Terminado" (Definition of Done)
El Agente 03 se considerará **TERMINADO** exclusivamente cuando:
1. Exista el archivo `docs/03-ux.md` en el repositorio.
2. Contenga los wireframes ASCII detallados de las 6 pantallas del portal.
3. Contenga los wireframes ASCII de los 6 modales operativos críticos.
4. Incluya representaciones ASCII de los estados vacío, parcial y de error.
5. Especifique formalmente los atajos de teclado, auto-foco y auto-avance en colas.
6. Presente la tabla canónica de micro-copy y verbos de acción sin frases de marketing.
7. Detalle el protocolo de advertencia cuantitativa para acciones irreversibles y descuadres.
8. Concluya con la sección obligatoria de «Supuestos y riesgos».
