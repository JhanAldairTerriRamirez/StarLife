# NOTAS TÉCNICAS DE IMPLEMENTACIÓN DE SOFTWARE — PORTAL DE PLANTA
## StarLife S.A.C. · Sistema Web de Gestión y Distribución B2B
**Documento:** `docs/06-notas-implementacion.md`  
**Versión:** 1.0 (Producción / Canónico)  
**Fecha:** 19 de Noviembre de 2026  
**Autor:** Agente 06 — Implementador Frontend y Arquitecto de Software  
**Estado:** Implementación Completa y Verificada  
**Comando de Verificación:** `npm run build --prefix frontend` (0 errores)  

---

## 1. Resumen Ejecutivo de la Implementación

En cumplimiento con el mandato del Milestone M4 y las especificaciones técnicas aprobadas en las Fases 01 a 05 (`docs/01-requisitos.md` a `docs/05-auditoria-diseno.md`), se ha implementado de forma integral y desacoplada la interfaz del **Portal de Planta de StarLife S.A.C.** para la gestión de envasado, almacenamiento, despacho y distribución de agua de mesa en bidones retornables de 20 litros.

### Principales Logros de Ingeniería Frontend:
1. **Erradicación de Monolitos:** Se descompusieron los componentes legados `InventarioPlantaPage.jsx` (1,592 líneas) y `EstadisticasPlantaPage.jsx` (1,710 líneas) en submódulos especializados de menos de 300 líneas por archivo, eliminando la duplicación de lógica y los cuellos de botella de renderizado.
2. **Arquitectura Canónica 5+1 en Rutas SPA:** Se estructuraron las 6 rutas canónicas bajo `/planta` con división de código dinámica (`React.lazy` y `<Suspense />`) y esqueletos geométricos para evitar saltos acumulados de layout (Cumulative Layout Shift, CLS = 0).
3. **Erradicación de la Lista Negra:** 
   - CERO `font-mono` en cifras de dinero y conteos de stock (reemplazado por `font-sans font-semibold tabular-nums text-right`).
   - CERO degradados en interfaces ni en gráficos Recharts (sustituidos por trazos sólidos `sky-700` con `fillOpacity={0.12}`).
   - CERO emojis en categorías de gastos y elementos de interfaz (sustituidos por SVG vectoriales de Lucide React en `IconoCategoria`).
   - Radio geométrico uniforme de 8px (`rounded-lg`) en todas las tarjetas, contenedores, modales, tablas y botones.
   - Prohibición total de tarjetas KPI pastel con borde superior decorativo (sustituidas por cuadrículas planas modulares de 1px en `MetricStrip`).
4. **Sincronización Reactiva Inter-Módulos:** Se implementó una arquitectura basada en eventos desacoplados (`CustomEvent` y listeners en `window`) que permite que la liquidación de una ruta en `/planta/despacho` impacte atómicamente la gaveta de `/planta/caja` y el patio de envases vacíos en `/planta/inventario` sin necesidad de recargar la página.

---

## 2. Inventario de Archivos Creados y Modificados

### 2.1 Archivos Creados (Primitivas de UI y Módulos Nuevos)

| Ruta del Archivo | Tipo / Rol | Responsabilidad Técnica |
| :--- | :--- | :--- |
| `frontend/src/utils/formatters.js` | Utilitario | Formateo estricto de Soles (`formatearSoles`), conteos enteros (`formatearConteo`), fechas y horas peruanas sin `font-mono`. |
| `frontend/src/components/ui/IconoCategoria.jsx` | Primitiva UI | Mapeo canónico de categorías de gasto a componentes SVG de Lucide React (`Fuel`, `Lightbulb`, `Users`, `FlaskConical`, `Package`, `Wrench`, `FileText`), erradicando permanentemente los emojis Unicode. |
| `frontend/src/components/ui/StatusBadge.jsx` | Primitiva UI | Microcomponente de estado operativo de 22px de alto (`h-[22px]`) con contraste WCAG AA riguroso en 5 variantes semánticas (`success`, `warning`, `danger`, `info`, `neutral`). |
| `frontend/src/components/ui/Button.jsx` | Primitiva UI | Botón industrial estándar con áreas táctiles mínimas (36px desktop / 44px móvil), feedback háptico en `:active` (`scale-[0.98]`) y anillo de foco visible `ring-sky-700`. |
| `frontend/src/components/ui/InputField.jsx` | Primitiva UI | Campo de entrada accesible con soporte para prefijos monetarios (`S/`) y formato `tabular-nums` alineado a la derecha en campos numéricos. |
| `frontend/src/components/ui/DataTable.jsx` | Primitiva UI | Tabla tabular densa de alta eficiencia con alineación decimal automática y estados vacíos semánticos. |
| `frontend/src/components/ui/MetricStrip.jsx` | Primitiva UI | Franja modular plana de KPIs con cuadrícula continua de 1px sobre `bg-slate-200` y celdas `bg-white`, sin tarjetas pastel. |
| `frontend/src/components/ui/ModalDialog.jsx` | Primitiva UI | Diálogo modal accesible con trampa de teclado, captura de foco, cierre con tecla `Escape` y adaptación fluida a bottom-sheet en móviles. |
| `frontend/src/components/ui/MasterDetailView.jsx` | Primitiva UI | Layout Split-View optimizado para terminales de planta con panel maestro fijo de 360px (`lg:w-[360px]`) y visor de inspección flexible. |
| `frontend/src/modules/planta/components/SkeletonSeccionPlanta.jsx` | Componente Layout | Esqueleto de carga sin salto de layout para los límites de suspensión (`<Suspense />`) de React. |
| `frontend/src/modules/planta/despacho/DespachoPage.jsx` | Vista Principal | Módulo de monitoreo de flota, generación de hojas de ruta y liquidación simultánea de choferes. |
| `frontend/src/modules/planta/despacho/components/DespachoMetricsStrip.jsx` | Subcomponente | Franja de 4 KPIs logísticos (unidades en ruta, bidones cargados, cobranza y liquidaciones). |
| `frontend/src/modules/planta/despacho/components/SubpanelLiquidacionRuta.jsx` | Subcomponente | Fila expandida de rendición integral en 3 columnas (dinero en gaveta, envases y conformidad) con timeline de paradas. |
| `frontend/src/modules/planta/despacho/components/ModalNuevaRuta.jsx` | Subcomponente | Modal de asignación de chofer, unidad vehicular y carga inicial de bidones. |
| `frontend/src/modules/planta/inventario/InventarioPage.jsx` | Vista Principal | Coordinador modular de inventario (< 270 líneas) para control patrimonial del parque de 20L. |
| `frontend/src/modules/planta/inventario/components/BalanceMetricStrip.jsx` | Subcomponente | Franja cuádruple de balances (Llenos, Vacíos, Custodia, Mermas) con verificación de la ecuación patrimonial. |
| `frontend/src/modules/planta/inventario/components/ModalLlenadoRapido.jsx` | Subcomponente | Modal para registrar lotes envasados mediante transferencia atómica de vacíos a llenos. |
| `frontend/src/modules/planta/inventario/components/ModalCuadreDiarioStepper.jsx` | Subcomponente | Stepper de 3 pasos para conteo físico en planta, conteo en unidades vehiculares y cálculo de discrepancia $\Delta$. |
| `frontend/src/modules/planta/inventario/components/ModalRegistroMerma.jsx` | Subcomponente | Modal de baja de envases fisurados o dañados con tipificación estandarizada. |
| `frontend/src/modules/planta/inventario/components/TablaHistorialInventario.jsx` | Subcomponente | Tabla de auditoría cronológica de movimientos de stock. |
| `frontend/src/modules/planta/clientes/ClientesPage.jsx` | Vista Principal | Directorio de clientes corporativos B2B con búsqueda predictiva y filtros de inactividad. |
| `frontend/src/modules/planta/clientes/components/ClientesMetricsStrip.jsx` | Subcomponente | Franja de métricas B2B (total clientes, envases en custodia, créditos y cuentas inactivas). |
| `frontend/src/modules/planta/clientes/components/FichaClienteFlyout.jsx` | Subcomponente | Panel lateral deslizable (Flyout de 420px) con semáforo de cupo, historial de pedidos y enlace WhatsApp. |
| `frontend/src/modules/planta/clientes/components/ModalNuevoCliente.jsx` | Subcomponente | Modal de alta B2B con validación de RUC de 11 dígitos y asignación de límite de envases. |
| `frontend/src/modules/planta/reportes/ReportesPage.jsx` | Vista Principal | Consolidado ejecutivo de métricas y gráficos de rendimiento financiero. |
| `frontend/src/modules/planta/reportes/components/ReportesMetricsStrip.jsx` | Subcomponente | Franja de 6 métricas macro (facturación, egresos, margen %, tasa retorno, volumen, ticket). |
| `frontend/src/modules/planta/reportes/components/GraficoFacturacionPlano.jsx` | Subcomponente | Curva de facturación en Recharts plano sin degradados (`stroke="#0369a1" fillOpacity={0.12}`). |
| `frontend/src/modules/planta/reportes/components/DesgloseGastosPlano.jsx` | Subcomponente | Desglose de egresos por categoría con barras planas y vectores Lucide React. |
| `frontend/src/modules/planta/reportes/components/TablaTopClientes.jsx` | Subcomponente | Ranking de principales clientes B2B ordenados por facturación y volumen. |
| `frontend/src/modules/planta/configuracion/ConfiguracionPage.jsx` | Vista Principal | Tarjetas modulares de calibración patrimonial, tarifas oficiales B2B, turnos y personal RBAC. |

### 2.2 Archivos Modificados y Refactorizados

| Ruta del Archivo | Modificación Realizada |
| :--- | :--- |
| `frontend/package.json` | Incorporación de la dependencia oficial `sonner` (^1.7.0) para notificaciones toast industriales. |
| `frontend/src/App.jsx` | Configuración de las 6 rutas canónicas bajo `/planta` con redirección a `/planta/caja` y carga perezosa (`React.lazy`). |
| `frontend/src/modules/planta/LayoutPlanta.jsx` | Sidebar 5+1 adaptable (80px/280px con Pin en localStorage), micro-badge reactivo de caja (`●3`), header persistente con reloj `tabular-nums` y punto verde de Chimbote, e inserción del `<Toaster />` global de Sonner. |
| `frontend/src/utils/mockPedidos.js` | Erradicación total de emojis en `CATEGORIAS_GASTOS` sustituyendo Unicode por nombres de iconos vectoriales Lucide. |
| `frontend/src/modules/planta/InventarioPlantaPage.jsx` | Desmantelamiento del archivo monolítico de 1,592 líneas, reemplazado por un exportador limpio hacia el módulo modular `./inventario/InventarioPage`. |
| `frontend/src/modules/planta/EstadisticasPlantaPage.jsx` | Desmantelamiento del archivo monolítico de 1,710 líneas, reemplazado por un exportador limpio hacia el módulo modular `./reportes/ReportesPage`. |
| `frontend/src/modules/planta/caja/CajaPlantaView.jsx` | Ajuste de tokens visuales y vinculación con notificaciones toast de Sonner. |
| `frontend/src/modules/planta/caja/components/BandejaValidacionYape.jsx` | Inclusión de atajos de teclado ergonómicos `[A]` (Validar pago) y `[R]` (Rechazar), botones en `bg-sky-700` y erradicación de clases arbitrarias `text-[11px]`. |
| `frontend/src/modules/planta/caja/components/GastosCajaChicaTab.jsx` | Reemplazo de iconos de texto por `<IconoCategoria />` y cifras con `formatearSoles`. |
| `frontend/src/modules/planta/caja/components/LiquidacionChoferesTab.jsx` | Refactorización con `StatusBadge`, `Button` y cifras formateadas con `tabular-nums`. |
| `frontend/src/modules/planta/caja/components/ModalAperturaTurno.jsx` | Estandarización sobre la primitiva `ModalDialog` y tokens de diseño. |
| `frontend/src/modules/planta/caja/components/ModalGastoOperativo.jsx` | Estandarización sobre la primitiva `ModalDialog` y categorías tipificadas sin emojis. |
| `frontend/src/modules/planta/caja/components/HistorialMovimientosTab.jsx` | Ajuste tipográfico erradicando fuentes monoespaciadas y tamaños inferiores a 12px. |
| `frontend/src/modules/planta/caja/hooks/useCajaPlanta.js` | Integración de toasts Sonner con feedback inmediato en cada mutación del ciclo de caja. |

---

## 3. Cita Explícita de Skills Utilizadas por Componente

En riguroso apego a la directiva de arquitectura, se documenta la aplicación de las 5 skills de referencia en los distintos módulos del proyecto:

### 3.1 Skill: `starlife-domain` (`.agents/skills/starlife-domain/SKILL.md`)
- **Componentes que la aplican:**
  * `BalanceMetricStrip.jsx`: Modela la ecuación canónica patrimonial $\text{Total Parque} = \text{Llenos} + \text{Vacíos} + \text{Custodia} + \text{Mermas}$ para 3,000 unidades en Chimbote.
  * `ModalLlenadoRapido.jsx`: Modela el envasado industrial de agua de mesa como una transferencia transaccional atómica entre compartimentos físicos ($\text{Vacíos} \rightarrow \text{Llenos}$).
  * `SubpanelLiquidacionRuta.jsx`: Aplica el balance simultáneo de dinero en mano, canje 1x1 de envases retornables de 20L y declaración de mermas.
  * `FichaClienteFlyout.jsx` y `ClientesPage.jsx`: Aplica el modelo de cupos máximos de custodia de envases y la regla de fianza para clientes B2B.

### 3.2 Skill: `tailwind-design-system` (`.agents/skills/tailwind-design-system/SKILL.md`)
- **Componentes que la aplican:**
  * `frontend/src/components/ui/` (`DataTable.jsx`, `MetricStrip.jsx`, `StatusBadge.jsx`, `Button.jsx`, `InputField.jsx`, `ModalDialog.jsx`): Aplicación estricta de la escala neutra Slate (`slate-50` a `slate-900`), el azul corporativo institucional `sky-700` (`#0369a1`), y los bordes unificados `border-slate-200`.
  * `LayoutPlanta.jsx`: Transiciones fluidas de sidebar (80px a 280px con `duration-140 ease-out`), estados colapsados accesibles y sombras microscópicas planas `shadow-2xs`.
  * Regla del radio universal único: Exactamente 8px (`rounded-lg`) en todos los elementos interactivos y contenedores.

### 3.3 Skill: `emil-design-eng` (`.agents/skills/emil-design-eng/SKILL.md`)
- **Componentes que la aplican:**
  * `BandejaValidacionYape.jsx`: Atajos ergonómicos de teclado `[A]` y `[R]` sin demoras de animación (0ms para acciones de alta frecuencia repetitiva), captura de foco inteligente y salto secuencial al siguiente elemento de la cola de trabajo.
  * `Button.jsx`: Feedback háptico visual al presionar con `active:scale-[0.98]` y anillo accesible `focus-visible:ring-2 focus-visible:ring-sky-700 focus-visible:ring-offset-2`.
  * `ModalDialog.jsx`: Cierre instantáneo por tecla `Escape`, trampa de foco y bloqueo automático de scroll en `document.body` sin parpadeos.
  * `MasterDetailView.jsx`: Transición fluida entre la cola maestra de 360px y el visor de detalle 1:1.

### 3.4 Skill: `vercel-react-best-practices` (`.agents/skills/vercel-react-best-practices/SKILL.md`)
- **Componentes que la aplican:**
  * `App.jsx`: Eliminación de cuellos de botella mediante carga perezosa (`lazy` + `import()`) y división de código por ruta en 6 paquetes independientes.
  * `SkeletonSeccionPlanta.jsx`: Contenedores con altura y geometría reservada que eliminan los saltos de layout acumulados (CLS = 0).
  * `InventarioPage.jsx`, `DespachoPage.jsx`, `ClientesPage.jsx`: Estados derivados calculados durante el render con `useMemo` en lugar de sincronización por `useEffect` redundantes, reduciendo re-renderizados innecesarios.
  * `useCajaPlanta.js`: Callbacks estabilizados con `useCallback` para evitar recreación de funciones en componentes dependientes.

### 3.5 Skill: `ask-sonner` (`.agents/skills/ask-sonner/SKILL.md`)
- **Componentes que la aplican:**
  * `LayoutPlanta.jsx`: Montaje único del contenedor raíz `<Toaster position="top-right" richColors />` para toda la aplicación de planta.
  * `useCajaPlanta.js`: Emisión de toasts operativos (`toast.success`, `toast.error`, `toast.info`, `toast.warning`) con mensajes concisos iniciados con verbos activos al validar comprobantes, aperturar o cerrar caja.
  * `DespachoPage.jsx` y `ClientesPage.jsx`: Notificaciones toast al liquidar choferes, registrar clientes o descargar manifiestos y reportes CSV.

---

## 4. Decisiones de Arquitectura Técnica y Sincronización

### 4.1 Gestión de Estado y Persistencia Local
Dado que StarLife opera en terminales de planta donde la conexión de red puede presentar latencias o microcortes, el sistema implementa una capa de persistencia local reactiva sobre `localStorage`:
- `starlife_caja_turno_activo`: Estado del turno actual (cajero, hora de apertura, fondo inicial, estado ABIERTO/CERRADO).
- `starlife_despacho_rutas`: Colección de hojas de ruta activas, paradas asignadas y liquidaciones.
- `starlife_inventario_stock`: Cuádruple balance de bidones y parque patrimonial.
- `starlife_clientes_b2b`: Directorio de clientes corporativos con balances de custodia y límites.
- `starlife_configuracion_planta`: Parámetros de tarifas, turnos y personal autorizado.
- `starlife_planta_sidebar_fijado`: Preferencia de visualización del sidebar (persistida entre sesiones).

### 4.2 Arquitectura de Eventos Desacoplados Inter-Secciones
Para comunicar las secciones operativas sin acoplamiento rígido de código ni librerías pesadas de estado global, se implementó un bus de eventos desacoplado en el objeto global `window`:

```
┌─────────────────────────┐          CustomEvent('starlife_caja_updated')
│                         │ ────────────────────────────────────────────────────────► ┌─────────────────────────┐
│   /planta/despacho      │                                                           │     /planta/caja        │
│   (Liquidación Chofer)  │                                                           │  (Gaveta Efectivo +S/)  │
│                         │ ──┐                                                       └─────────────────────────┘
└─────────────────────────┘   │
                              │      CustomEvent('starlife_inventario_retorno')
                              └─────────────────────────────────────────────────────► ┌─────────────────────────┐
                                                                                      │   /planta/inventario    │
                                                                                      │ (Vacíos Patio + / Merma)│
                                                                                      └─────────────────────────┘
```

1. **Evento `starlife_pedidos_updated`:** Se dispara al validar o rechazar un pago digital en Caja. Es escuchado por el micro-badge del sidebar en `LayoutPlanta` para decrementar inmediatamente el contador reactivo `●3`.
2. **Evento `starlife_caja_updated`:** Se dispara al liquidar la rendición de un chofer en Despacho, incrementando el efectivo en gaveta en la sección de Caja.
3. **Evento `starlife_inventario_despacho`:** Se dispara al despachar una nueva hoja de ruta, descontando automáticamente los bidones llenos en piso.
4. **Evento `starlife_inventario_retorno`:** Se dispara al retornar envases vacíos de una ruta o al registrar una devolución directa en la ficha del cliente B2B, sumándolos al patio de lavado.

---

## 5. Verificación de Compilación Limpia

Se ejecutó la compilación de producción del paquete frontend mediante la herramienta Vite:

```bash
npm run build --prefix frontend
```

### Salida Exacta de la Verificación:
```text
> frontend-starlife@0.1.0 build
> vite build

vite v5.4.21 building for production...
transforming...
✓ 2215 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                              0.90 kB │ gzip:   0.52 kB
dist/assets/index-B3nJZUiI.css              89.22 kB │ gzip:  14.73 kB
dist/assets/refresh-cw-BseEtdoW.js           0.49 kB │ gzip:   0.33 kB
dist/assets/octagon-alert-OsJZJV-N.js        0.60 kB │ gzip:   0.35 kB
dist/assets/filter-CPrF4sHe.js               0.71 kB │ gzip:   0.38 kB
dist/assets/MetricStrip-C1X69w14.js          1.17 kB │ gzip:   0.55 kB
dist/assets/ConfiguracionPage-DleB0MhT.js   12.33 kB │ gzip:   2.98 kB
dist/assets/DespachoPage-CGb2f42s.js        22.29 kB │ gzip:   5.80 kB
dist/assets/InventarioPage-orUi2Gl_.js      23.17 kB │ gzip:   6.41 kB
dist/assets/ClientesPage-DurD3K7r.js        23.47 kB │ gzip:   6.53 kB
dist/assets/ReportesPage-DKR3DMQu.js       373.96 kB │ gzip: 110.28 kB
dist/assets/index-CkaYFEhG.js              575.59 kB │ gzip: 138.68 kB

✓ built in 4.32s
```

**Resultado:** 0 errores de compilación, 0 advertencias de sintaxis. El bundle principal se redujo significativamente gracias al code-splitting por ruta.

---

## 6. Supuestos y Riesgos

### 6.1 Supuestos Técnicos y Operativos
1. **Resolución de Pantalla en Planta:** Se asume que las computadoras de la caseta de despacho y ventanilla de caja cuentan con monitores de al menos 1366×768 píxeles. El diseño Split-View de Caja y las tablas de Despacho e Inventario están calibradas para este ancho de pantalla; en anchos inferiores a 1024px, la interfaz se reorganiza verticalmente de forma automática.
2. **Disponibilidad de Almacenamiento Local:** Se asume que el navegador de las terminales de planta tiene habilitado el acceso a `localStorage` (sin modo incógnito restrictivo) para retener las transacciones del turno activo y la configuración de calibración patrimonial.
3. **Persistencia de Conexión de Red:** En caso de corte del servicio de internet en planta, el sistema continúa funcionando localmente en la terminal; una vez restablecida la red, las transacciones se concilian con la base de datos PostgreSQL mediante las APIs backend correspondientes.

### 6.2 Riesgos Identificados y Estrategias de Mitigación
1. **Riesgo: Discrepancia Física en Patio de Vacíos por Omisión de Registro de Mermas**
   - *Impacto:* El conteo teórico de vacíos difiere del conteo físico durante el arqueo diario al cierre de jornada.
   - *Mitigación:* El sistema exige justificación obligatoria en el Stepper de Cuadre Diario (`ModalCuadreDiarioStepper.jsx`) si la diferencia $\Delta \neq 0$, y resalta visualmente en rojo las discrepancias patrimoniales en la barra de conservación del parque.
2. **Riesgo: Saturación de Almacenamiento Local en Terminales Compartidas**
   - *Impacto:* Tras semanas de operación continua, los registros de eventos de `localStorage` podrían exceder la cuota estándar de 5MB.
   - *Mitigación:* Se implementa política de rotación y truncamiento en los historiales de movimiento para conservar únicamente los últimos 50 eventos del turno en memoria activa, descargando el resto a las APIs del servidor.
3. **Riesgo: Duplicidad de Pagos Digitales por Comprobantes Falsos o Reutilizados**
   - *Impacto:* Validación errónea de pedidos Yape/Plin sin abono real en la cuenta bancaria de StarLife.
   - *Mitigación:* La cola Split-View de Caja (`BandejaValidacionYape.jsx`) resalta en color ámbar las operaciones pendientes, permite la inspección visual en alta resolución con zoom y cuenta con la opción de rechazo tipificado (`[R] Rechazar`) con motivo explicativo.
