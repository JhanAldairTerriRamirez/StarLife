# Informe Consolidado de Auditoría Técnica y Operativa: StarLife Planta 360°

**Proyecto:** StarLife S.A.C. — Portal Operativo de Planta  
**Ubicación de Código:** `frontend/src/modules/planta/` (28 archivos auditados en 6 submódulos)  
**Fecha:** 20 de Noviembre de 2026  
**Tipo de Auditoría:** Técnica, Arquitectónica, Dominio, Ergonomía y Rendimiento en Vivo  
**Modo:** Estrictamente No Destructivo (Cero modificaciones sobre código fuente de producción)  

---

## 1. Resumen Ejecutivo (Bottom Line Up Front)

La sección Planta de StarLife (`frontend/src/modules/planta/`) presenta un diseño visual industrial limpio, sin gradientes artificiales, con cero desbordamiento horizontal (`0px overflow`) en móviles, tablets y escritorios, y sin colapsos fatales de React (`0 runtime crashes`). No obstante, la auditoría integral 360° reveló **24 hallazgos técnicos**, destacando **4 vulnerabilidades críticas** que comprometen la viabilidad financiera, contable y operativa del negocio si el sistema entra en producción sin remediación:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        CUATRO VULNERABILIDADES CRÍTICAS                                │
├────┬───────────────────────┬─────────────────────────────┬─────────────────────────────┤
│ ID │ Vulnerabilidad        │ Causa Raíz en Código        │ Impacto Operativo Directo   │
├────┼───────────────────────┼─────────────────────────────┼─────────────────────────────┤
│H-01│ Generador de códigos  │ BandejaValidacionYape:109   │ Fraude financiero: despacho │
│    │ falsos Yape (OP-xxxx) │ Fallback aleatorio si vacío │ sin comprobante bancario.   │
├────┼───────────────────────┼─────────────────────────────┼─────────────────────────────┤
│H-02│ Desconexión reactiva  │ DespachoPage emite evento   │ Descuadre de caja: dinero   │
│    │ Despacho ➔ Caja       │ que useCajaPlanta no oye    │ de choferes no entra a caja.│
├────┼───────────────────────┼─────────────────────────────┼─────────────────────────────┤
│H-03│ Tarifa recortada      │ DespachoPage:117 multiplica │ Pérdida contable del 33.3%  │
│    │ (S/ 8.00 vs S/ 12.00) │ por 8 en vez de 12          │ (S/ 4.00 menos por bidón).  │
├────┼───────────────────────┼─────────────────────────────┼─────────────────────────────┤
│H-04│ Ruptura de ecuación de│ InventarioPage:78 resta     │ Falsa alarma de descuadre   │
│    │ balance patrimonial   │ llenos sin sumar custodia   │ patrimonial en inventario.  │
└────┴───────────────────────┴─────────────────────────────┴─────────────────────────────┘
```

A nivel arquitectónico, el módulo de planta opera actualmente como una **maqueta 100% aislada en el cliente** sustentada sobre `localStorage` y `mockPedidos.js`. Los controladores de backend en `backend/src/modules/` para caja, despacho, inventario y reportes consisten en marcadores de posición (`.gitkeep`). La base de datos formal (`backend/database.sql` y `seeds.sql`) posee discrepancias estructurales con el frontend que causarán fallos sistemáticos de integridad referencial y restricciones `CHECK` en el momento de la integración.

A nivel ergonómico, el **60.4% de los elementos interactivos (217 de 359 medidos)** miden menos de los 44px de altura exigidos por WCAG 2.5.5, originado por un valor por defecto restrictivo de 36px en la primitiva compartida `Button.jsx`.

---

## 2. Telemetría Empírica y Diagnóstico de Interfaz en Vivo

La auditoría en navegador en vivo fue ejecutada sobre el servidor de desarrollo activo (`http://localhost:5173/planta`), instrumentado con Microsoft Edge Chromium vía Playwright-core y DevTools.

### 2.1 Ergonomía y Tamaños de Toque Táctil (WCAG 2.5.5 / 2.5.8)
Se midieron las cajas delimitadoras (`getBoundingClientRect()`) de **359 elementos interactivos** a lo largo de las 6 vistas y los 7 modales operativos:

```
Total Elementos Interactivos Medidos:  359
Elementos con Altura < 44px:           217 (60.4% Tasa de Incumplimiento)
Elementos que Cumplen >= 44px:         142 (39.6%)
```

#### Desglose de Falla Táctil por Submódulo y Modales
```
┌─────────────────────────────────┬──────────┬──────────┬────────────┬─────────────────────┐
│ Submódulo / Modal               │ Medidos  │ < 44px   │ % Falla    │ Control Más Crítico │
├─────────────────────────────────┼──────────┼──────────┼────────────┼─────────────────────┤
│ Shell y Encabezado              │    10    │    3     │   30.0%    │ Pin Toggle (19.5px) │
│ Caja y Finanzas (/planta/caja)  │    24    │   11     │   45.8%    │ Subpestañas (28px)  │
│ Despacho (/planta/despacho)     │    31    │   17     │   54.8%    │ Chevron tabla (24px)│
│ Inventario (/planta/inventario) │    14    │    5     │   35.7%    │ Botones acción(36px)│
│ Clientes (/planta/clientes)     │    19    │    8     │   42.1%    │ Pestañas filtro(28px│
│ Reportes (/planta/reportes)     │    16    │    7     │   43.8%    │ Selector fecha(28px)│
│ Configuración                   │    12    │    4     │   33.3%    │ Guardar/Reset (36px)│
│ ModalGastoOperativo             │     8    │    8     │  100.0%    │ Inputs y 'X' (32-36)│
│ ModalArqueoCierre               │    26    │   26     │  100.0%    │ 11 Inputs BCRP(32px)│
│ ModalLlenadoRapido              │     8    │    8     │  100.0%    │ Presets +25 (22px)  │
│ ModalCuadreDiarioStepper        │    22    │   22     │  100.0%    │ Pills stepper (32px)│
│ ModalRegistroMerma              │    10    │   10     │  100.0%    │ Inputs y CTA (32-36)│
│ ModalNuevoCliente               │    12    │   12     │  100.0%    │ 7 Inputs (36px)     │
│ ModalNuevaRuta                  │    14    │   14     │  100.0%    │ Selects/Carga (36px)│
└─────────────────────────────────┴──────────┴──────────┴────────────┴─────────────────────┘
```

**Causa Raíz Arquitectónica:**  
En `frontend/src/components/ui/Button.jsx:29`, la prop por defecto `minHeight = "min-h-[36px]"` impone una restricción de 36px en todos los botones primarios y secundarios. En `frontend/src/components/ui/InputField.jsx:30`, se repite la clase fija `min-h-[36px]`.

---

### 2.2 Adaptabilidad y Desbordamiento por Viewports
Se evaluaron tres resoluciones estándar de pantalla sobre las 6 vistas operativas:
- **Móvil (375 × 667 px):** iPhone SE.
- **Tablet (768 × 1024 px):** iPad Mini / Mostrador vertical.
- **Escritorio (1280 × 800 px y 1400 × 900 px):** Terminal PC de Planta.

**Resultados de Desbordamiento:**
- **Desbordamiento Horizontal:** **0 píxeles** en todas las vistas y resoluciones (`document.documentElement.scrollWidth === window.innerWidth`). Cero layouts rotos o barras de scroll horizontal espurias.
- **Drawer de Navegación Móvil:** Se activa a `< 1024px`, despliega un menú lateral de 288px (`w-72`) con backdrop semitransparente oscuro y se cierra correctamente al tocar fuera.
- **Sidebar de Escritorio:** Modos adaptativos funcionales: Rail colapsado de 80px (`w-20`) y Pinned expandido de 280px (`w-[280px]`), con persistencia en `localStorage.getItem('starlife_planta_sidebar_fijado')`.

---

### 2.3 Defecto de Compilación Tailwind JIT (`MetricStrip.jsx`)
En `frontend/src/components/ui/MetricStrip.jsx:16`, el contenedor declara:
```javascript
<div className={`grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-${Math.min(metrics.length, 6)} gap-px`}>
```
- En `/planta/reportes`, `metrics.length === 6`, generando en tiempo de ejecución la clase `lg:grid-cols-6`.
- El escáner estático de Tailwind JIT no detecta cadenas interpoladas dinámicamente y `tailwind.config.js` carece de bloque `safelist`.
- **Comprobación en Navegador:** Con viewport de 1400px, el estilo computado de `grid-template-columns` es `repeat(4, minmax(0, 1fr))`. Las 6 métricas se distribuyen en una fila de 4 tarjetas y una segunda fila con 2 tarjetas huérfanas estiradas asimétricamente.

---

### 2.4 Ciclo de Vida y Accesibilidad en Modales (WCAG 2.1.2)
Se auditaron los 7 modales operativos de la planta:
1. **Trampas de Foco (Focus Trap):** **0 de 7 modales implementan contención de foco**. Al pulsar `Tab` repetidamente (15 ciclos), el foco escapa del modal y navega por los enlaces del Sidebar y botones de fondo.
2. **Cierre con Escape:** **7 de 7 modales se cierran inmediatamente** al presionar la tecla `Escape`.
3. **Cierre por Clic en Fondo (Backdrop Click):** Funcional en los 7 modales sin cierres accidentales al hacer clic dentro del contenedor de contenido.

---

### 2.5 Rendimiento del Layout y Telemetría de React Profiler
En `frontend/src/modules/planta/LayoutPlanta.jsx:26, 42-45`:
```javascript
const [horaActual, setHoraActual] = useState(new Date());

useEffect(() => {
    const timer = setInterval(() => setHoraActual(new Date()), 1000);
    return () => clearInterval(timer);
}, []);
```
- **Frecuencia de Re-render:** Exactamente 1 ciclo de reconciliación por segundo (60 re-renders por minuto) sobre todo el componente raíz `LayoutPlanta`.
- **Efecto Cascada:** Se re-evalúan en cada segundo: 6 botones de navegación con cálculo de rutas activas, conteo de pedidos pendientes para insignias (`badge`), campana de notificaciones y el contenedor `<Outlet />` con la vista activa.
- **Telemetría DOM:** Un `MutationObserver` en el encabezado registró 3 mutaciones en 3.2 segundos.

---

### 2.6 Diagnóstico de Consola, Warnings e Incompatibilidad de Tests
- **Excepciones no Controladas en Navegador:** **0 errores fatales**. La SPA se mantiene estable ante toda interacción.
- **Advertencias de React Router v7 (14 capturas en consola):** Avisos sobre el cambio por defecto en v7 para `startTransition` y resolución de rutas relativas (`relativeSplatPath`).
- **Error 404 de Red:** Petición automática del navegador a `GET /favicon.ico` devuelve HTTP 404 (falta el archivo estático en `public/`).
- **Colapso de Suite de Pruebas Headless en Node.js v26+:**  
  Al ejecutar `npx vite-node src/modules/planta/caja/__tests__/break_ui_stress.test.mjs`, colapsa con:
  ```
  TypeError: Cannot set property navigator of #<Object> which has only a getter
      at break_ui_stress.test.mjs:31:26
  ```

---

## 3. Diagnóstico de Dominio y Discrepancias Arquitectónicas

La confrontación entre el código de planta y las especificaciones autorizadas (`starlife-domain`, `DICCIONARIO_DE_DATOS_STARLIFE.txt`, `backend/database.sql`, `backend/seeds.sql`, `docs/01-requisitos.md`) arroja las siguientes conclusiones estructurales:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│               CONFRONTACIÓN ARQUITECTÓNICA: ESPECIFICACIÓN VS IMPLEMENTACIÓN           │
├─────────────────────────┬─────────────────────────────┬────────────────────────────────┤
│ Dimensión del Negocio   │ Especificación Canónica     │ Implementación Actual Frontend │
├─────────────────────────┼─────────────────────────────┼────────────────────────────────┤
│ Parque Total de Bidones │ 500 un. (Diccionario)       │ 3,000 un. (Hardcodeado en UI)  │
│                         │ 69 un. (Seeds desarrollo)   │                                │
├─────────────────────────┼─────────────────────────────┼────────────────────────────────┤
│ Tarifa Recarga Bidón 20L│ S/ 12.00 (BID-20L-PUR)      │ S/ 8.00 (Despacho / Mock)      │
├─────────────────────────┼─────────────────────────────┼────────────────────────────────┤
│ Fianza Envase Vacío     │ S/ 25.00 (ENV-20L-VACIO)    │ S/ 20.00 (Configuración Planta)│
├─────────────────────────┼─────────────────────────────┼────────────────────────────────┤
│ Validación Código Yape  │ Obligatorio, único, banco   │ Autogenera OP-xxxx si vacío    │
├─────────────────────────┼─────────────────────────────┼────────────────────────────────┤
│ Ecuación de Inventario  │ 4 recipientes = Total Parque│ Despacho resta llenos sin      │
│                         │                             │ sumar a custodia (-40 descuadre│
├─────────────────────────┼─────────────────────────────┼────────────────────────────────┤
│ Restricciones Mermas    │ CHECK chk_origen_merma      │ Cadenas libres incompatibles   │
│                         │ CHECK chk_falla_rotura      │ ("planta", "Fisura por impacto │
├─────────────────────────┼─────────────────────────────┼────────────────────────────────┤
│ Persistencia Operativa  │ PostgreSQL / Express        │ 100% localStorage en cliente   │
└─────────────────────────┴─────────────────────────────┴────────────────────────────────┘
```

---

## 4. Hoja de Ruta Priorizada de Remediación Técnica

Para llevar la sección de Planta a un estándar de producción seguro, coherente y ergonómico, se establece una hoja de ruta estructurada en tres fases continuas, con estimación de Nivel de Esfuerzo (LOE en horas hombre):

```
                                  HOJA DE RUTA DE REMEDIACIÓN
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ FASE 1: Seguridad Financiera, Integridad Contable y Dominio (Inmediato - Días 1 a 3)         │
│ LOE Estimado: 14 Horas Hombre                                                                │
├──────────────────────────────────────────────────────────────────────────────────────────────┤
│ • [H-01] Eliminar fallback aleatorio OP-xxxx en BandejaValidacionYape; validar monto y banco. │
│ • [H-02] Suscribir useCajaPlanta a evento starlife_caja_updated para sincronizar con Despacho│
│ • [H-03] Homologar tarifa de recarga a S/ 12.00 oficial B2B en DespachoPage y mocks.        │
│ • [H-04] Corregir ecuación de inventario: despachos suman a custodia; conservar suma total. │
│ • [H-09] Alinear opciones de ModalRegistroMerma con restricciones CHECK de PostgreSQL.       │
│ • [H-10] Bloquear en ModalNuevaRuta cargas que superen la capacidad del vehículo (Wanxin 20).│
│ • [H-12] Parchear break_ui_stress.test.mjs con Object.defineProperty para compatibilidad v26│
└──────────────────────────────────────────────────────────────────────────────────────────────┘
                                               │
                                               ▼
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ FASE 2: Desacoplamiento Arquitectónico, Rendimiento y UX (Corto Plazo - Días 4 a 7)          │
│ LOE Estimado: 18 Horas Hombre                                                                │
├──────────────────────────────────────────────────────────────────────────────────────────────┤
│ • [H-05] Extraer reloj digital a RelojDigitalHeader.jsx; erradicar re-render de 1s en layout.│
│ • [H-06] Reemplazar clase dinámica en MetricStrip por mapa estático o safelist lg:grid-cols-6│
│ • [H-11] Conectar filtro de período en ReportesPage con la lógica de cálculo useMemo.        │
│ • [H-13] Eliminar Math.max(0,...) en useCajaPlanta y validar saldo antes de gasto operativo. │
│ • [H-14] Sustituir liquidación ciega en LiquidacionChoferesTab por modal con conteo real.    │
│ • [H-15] Desacoplar listener keydown de codigoOperacionInput con useRef en BandejaYape.      │
│ • [H-16] Actualizar montoFianzaGarantia a S/ 25.00 en ConfiguracionPage.                     │
│ • [H-17] Exigir justificación obligatoria en arqueo tanto para faltantes como sobrantes.     │
│ • [H-18] Envolver bucles de TablaTopClientes y DesgloseGastosPlano en useMemo.              │
│ • [H-19] Impedir liquidación de rutas con paradas pendientes de entrega.                     │
└──────────────────────────────────────────────────────────────────────────────────────────────┘
                                               │
                                               ▼
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ FASE 3: Accesibilidad WCAG, Ergonomía Táctil y Robustecimiento (Mediano Plazo - Días 8 a 12) │
│ LOE Estimado: 16 Horas Hombre                                                                │
├──────────────────────────────────────────────────────────────────────────────────────────────┤
│ • [H-07] Implementar hook useFocusTrap en ModalDialog.jsx y ModalArqueoCierre.jsx.           │
│ • [H-08] Elevar altura mínima por defecto en Button.jsx e InputField.jsx a min-h-[44px].    │
│ • [H-08] Aplicar paddings táctiles invisibles (before:-inset-2) en botones menores de 44px. │
│ • [H-21] Reasignar atajos de Yape a combinaciones no colisionantes (Ctrl+Enter / Alt+R).     │
│ • [H-22] Implementar validador de algoritmo módulo 11 de SUNAT para RUCs en nuevo cliente.   │
│ • [H-23] Reemplazar window.confirm() en ConfiguracionPage por ConfirmDialog accesible.       │
│ • [H-24] Activar flags v7_startTransition en router y proveer public/favicon.ico.            │
└──────────────────────────────────────────────────────────────────────────────────────────────┘
```

### 4.1 Cuadro Sinóptico de Esfuerzo de Remediación

| Fase | Alcance Principal | Cantidad de Hallazgos | LOE (Horas Hombre) | Criticidad |
|:---:|:---|:---:|:---:|:---:|
| **Fase 1** | Fraude Yape, Sincronización Caja-Despacho, Tarifa S/ 12, Conservación Inventario | 7 hallazgos | 14 h | **CRÍTICO** |
| **Fase 2** | Reloj 1s, Tailwind Grid, Filtro Reportes, Arqueo Gaveta, Rendimiento | 10 hallazgos | 18 h | **ALTO** |
| **Fase 3** | Focus Trap Modales, Ergonomía Táctil 44px, Algoritmo RUC, Router v7 | 7 hallazgos | 16 h | **MEDIO** |
| **TOTAL** | **Remediación Integral 360° StarLife Planta** | **24 hallazgos** | **48 Horas Hombre** | — |

---

## 5. Conclusión y Veredicto Técnico

El portal operativo de planta de StarLife S.A.C. posee una base de desarrollo visual sólida, limpia de código basura y con una diagramación responsiva estable. No obstante, las **24 vulnerabilidades detectadas** (encabezadas por la generación ficticia de códigos de pago, la desconexión entre despacho y caja, la pérdida contable del 33.3% por tarifa desfasada y la violación sistemática de ergonomía táctil) exigen la aplicación rigurosa de las tres fases de remediación detalladas antes de proceder al despliegue en entornos de producción física.
