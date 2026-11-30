# Matriz Exhaustiva de Hallazgos y Vulnerabilidades: StarLife Planta 360°

**Fecha:** 20 de Noviembre de 2026  
**Auditoría:** StarLife S.A.C. — Portal Operativo de Planta (`frontend/src/modules/planta/`)  
**Metodología:** Inspección estática profunda línea por línea, contrastación con especificaciones de dominio (`starlife-domain`, `DICCIONARIO_DE_DATOS_STARLIFE.txt`, `backend/database.sql`, `docs/01-requisitos.md`), telemetría de navegador en vivo (Playwright/Chromium) y pautas ergonómicas WCAG 2.1/2.5.  
**Inventario Total de Hallazgos:** 24 Hallazgos clasificados por severidad e impacto operativo:
- **Crítico (4 hallazgos):** Vulnerabilidades financieras, fraude transaccional, distorsión tarifaria y ruptura matemática de conservación.
- **Alto (10 hallazgos):** Re-renderizado continuo de layout, clases Tailwind purgadas, ausencia de trampas de foco, ergonomía táctil (<44px), colapso de compatibilidad SQL, sobrecarga vehicular, desconexión de filtros temporales e incompatibilidad de tests.
- **Medio (6 hallazgos):** Fugas de event listeners, cálculo de fianza desfasado, justificaciones asimétricas de descuadre y bucles de cálculo no memoizados.
- **Bajo (4 hallazgos):** Diálogos nativos `window.confirm`, validación de checksum RUC, inputs compactos secundarios y advertencias de framework en consola.

---

## 1. Tabla Resumen de Severidad y Clasificación

| ID | Componente / Módulo | Archivo Relativo y Línea(s) | Severidad | Categoría de Impacto | Resumen Técnico |
|:---|:---|:---|:---:|:---|:---|
| **H-01** | `BandejaValidacionYape` / `useCajaPlanta` | `caja/components/BandejaValidacionYape.jsx:109-110, 394`<br>`caja/hooks/useCajaPlanta.js:219-220` | **Crítico** | Seguridad Financiera / Fraude | Generador de códigos ficticios `OP-xxxxxx` aleatorios ante campo vacío sin validar voucher. |
| **H-02** | `useCajaPlanta` / `DespachoPage` | `caja/hooks/useCajaPlanta.js:107-120`<br>`despacho/DespachoPage.jsx:155-157` | **Crítico** | Consistencia de Datos / Operaciones | Evento `starlife_caja_updated` no escuchado por Caja; efectivo liquidado por choferes no entra a gaveta. |
| **H-03** | `DespachoPage` / `mockPedidos` | `despacho/DespachoPage.jsx:117`<br>`utils/mockPedidos.js:10, 30, 51` | **Crítico** | Pérdida Financiera / Contabilidad | Tarifa de recarga hardcodeada a S/ 8.00 vs S/ 12.00 oficial B2B (pérdida del 33.3%). |
| **H-04** | `InventarioPage` | `inventario/InventarioPage.jsx:73-80, 93-102` | **Crítico** | Integridad Patrimonial / Dominio | Ruptura de la ecuación de balance cuádruple: despacho resta llenos sin sumar a custodia. |
| **H-05** | `LayoutPlanta` | `LayoutPlanta.jsx:26, 42-45` | **Alto** | Rendimiento / React Lifecycle | `setInterval(1000)` en estado del shell raíz re-renderiza toda la aplicación cada segundo. |
| **H-06** | `MetricStrip` / `ReportesMetricsStrip` | `ui/MetricStrip.jsx:16`<br>`reportes/components/ReportesMetricsStrip.jsx:21` | **Alto** | Integridad Visual / CSS JIT | Clase dinámica `lg:grid-cols-6` purgada por Tailwind; cuadrícula cae a 4+2 asimétrica. |
| **H-07** | `ModalDialog` / `ModalArqueoCierre` | `ui/ModalDialog.jsx:27-41`<br>`caja/components/ModalArqueoCierre.jsx` | **Alto** | Accesibilidad / WCAG 2.1.2 | Cero modales implementan Focus Trap; navegación por tabulador escapa a controles de fondo. |
| **H-08** | `Button` / `InputField` / Modales | `ui/Button.jsx:29`<br>`ui/InputField.jsx:30` | **Alto** | Ergonomía Táctil / WCAG 2.5.5 | 60.4% de elementos interactivos (217 de 359) miden < 44px de altura. |
| **H-09** | `ModalRegistroMerma` | `inventario/components/ModalRegistroMerma.jsx:84, 100`<br>`backend/database.sql:393-406` | **Alto** | Compatibilidad Backend / SQL | Opciones de formulario incompatibles con restricciones `CHECK` (`chk_origen_merma`, `chk_falla_rotura`). |
| **H-10** | `ModalNuevaRuta` | `despacho/components/ModalNuevaRuta.jsx:98-105` | **Alto** | Seguridad Operativa / Transporte | Permite cargar 120 bidones (2.4 ton) en moto furgón Wanxin cuya capacidad máxima es 20 unidades. |
| **H-11** | `ReportesPage` | `reportes/ReportesPage.jsx:15, 31-41` | **Alto** | Lógica de Negocio / Analítica | Selector de período desconectado de los cálculos `useMemo`; siempre muestra consolidado histórico. |
| **H-12** | `break_ui_stress.test.mjs` | `caja/__tests__/break_ui_stress.test.mjs:31-33` | **Alto** | Calidad / CI/CD Pipeline | Sobrescritura directa de `globalThis.navigator` colapsa con `TypeError` en Node.js v26+. |
| **H-13** | `useCajaPlanta` | `caja/hooks/useCajaPlanta.js:168-171` | **Alto** | Control Contable / Gaveta | `Math.max(0, ...)` enmascara saldos deudores físicos y no impide desembolsos sin fondos. |
| **H-14** | `LiquidacionChoferesTab` | `caja/components/LiquidacionChoferesTab.jsx:84-91` | **Alto** | Control de Flujo / Auditoría | Botón de liquidación rápida no permite registrar discrepancias en efectivo ni envases devueltos. |
| **H-15** | `BandejaValidacionYape` | `caja/components/BandejaValidacionYape.jsx:58-74` | **Medio** | Rendimiento / Event Listeners | Re-suscripción de atajos de teclado en cada pulsación de `codigoOperacionInput`. |
| **H-16** | `ConfiguracionPage` | `configuracion/ConfiguracionPage.jsx:25`<br>`backend/seeds.sql:72` | **Medio** | Consistencia Financiera / Fianza | Fianza configurada en S/ 20.00 vs S/ 25.00 costo oficial de reposición de envase. |
| **H-17** | `ModalArqueoCierre` | `caja/components/ModalArqueoCierre.jsx:291` | **Medio** | Cumplimiento Normativo / Auditoría | Justificación obligatoria solo en faltante; sobrante ($\Delta > 0$) no exige justificación. |
| **H-18** | `TablaTopClientes` / `DesgloseGastosPlano` | `reportes/components/TablaTopClientes.jsx:7-25`<br>`reportes/components/DesgloseGastosPlano.jsx:10-20` | **Medio** | Rendimiento Frontend / Algoritmos | Bucles pesados `$O(N \cdot M)$` y ordenamientos sin `useMemo` en cada render. |
| **H-19** | `SubpanelLiquidacionRuta` | `despacho/components/SubpanelLiquidacionRuta.jsx:21, 192` | **Medio** | Operaciones / Logística | Cierre de hoja de ruta permitido con paradas pendientes de entrega. |
| **H-20** | `InventarioPage` / `seeds.sql` | `inventario/InventarioPage.jsx:26`<br>`backend/seeds.sql:88` | **Medio** | Modelado de Dominio / Escala | Discrepancia dimensional del parque patrimonial (69 en seeds vs 500 en catálogo vs 3,000 en UI). |
| **H-21** | `BandejaValidacionYape` | `caja/components/BandejaValidacionYape.jsx:53, 61` | **Bajo** | Usabilidad / Atajos | Autofocus en input de código anula inmediatamente el uso de teclas `[A]` y `[R]`. |
| **H-22** | `ModalNuevoCliente` | `clientes/components/ModalNuevoCliente.jsx:82` | **Bajo** | Integridad de Datos / SUNAT | RUC solo valida 11 dígitos numéricos sin comprobar algoritmo de módulo 11 de SUNAT. |
| **H-23** | `ConfiguracionPage` | `configuracion/ConfiguracionPage.jsx:78` | **Bajo** | Estándar UI / Experiencia | Uso de diálogo nativo bloqueante `window.confirm()` en lugar de `ConfirmDialog.jsx`. |
| **H-24** | Consola Global / Layout | `LayoutPlanta.jsx` / `App.jsx` | **Bajo** | Mantenibilidad / Consola | 14 advertencias de React Router v7 y error 404 por ausencia de `favicon.ico`. |

---

## 2. Detalle Exhaustivo de Hallazgos

---

### [H-01] Generador de Códigos Ficticios Aleatorios en Validación de Pagos Digitales
- **Severidad:** **Crítico**
- **Componente:** `BandejaValidacionYape` / `useCajaPlanta`
- **Ubicación Exacta:**
  - `frontend/src/modules/planta/caja/components/BandejaValidacionYape.jsx` (Líneas 109-110, 394)
  - `frontend/src/modules/planta/caja/hooks/useCajaPlanta.js` (Líneas 219-220)
- **Código Problemático:**
  ```javascript
  // BandejaValidacionYape.jsx:109-110
  const opFinal = codigoOperacionInput.trim() || `OP-${Math.floor(100000 + Math.random() * 900000)}`;
  onValidarPago(pedidoSeleccionado.id || pedidoSeleccionado.codigo, opFinal);

  // BandejaValidacionYape.jsx:394
  <span className="text-xs text-slate-500 block">
      Presiona Enter para validar. Si dejas el código en blanco, el sistema asignará uno correlativo.
  </span>

  // useCajaPlanta.js:219-220
  const opFinal = codigoOperacion?.trim() || `OP-${Math.floor(100000 + Math.random() * 900000)}`;
  validarPagoPedido(id, opFinal);
  ```
- **Impacto Operativo:**
  Riesgo severo de fraude financiero interno y desfalco patrimonial. Si el cajero deja el campo de código de operación vacío y presiona Enter o hace clic en "[A] Validar pago", el software inventa un código alfanumérico ficticio (`OP-XXXXXX`), marca el pedido como pagado y autoriza la entrega del producto sin que exista ninguna transferencia monetaria en la cuenta bancaria de StarLife S.A.C. Cero comprobación de duplicidad y cero cotejo de monto pagado vs total facturado.
- **Paso a Paso de Reproducción:**
  1. Iniciar la aplicación y navegar a `http://localhost:5173/planta/caja`.
  2. En la pestaña "Validación Yape / Plin", hacer clic en un pedido pendiente (ej. `#SL-7010`).
  3. Asegurarse de que el campo "Código de operación Yape" esté completamente en blanco.
  4. Presionar `Enter` en el teclado o pulsar el botón "[A] Validar pago".
  5. Ir a la pestaña "Historial de Caja": observar que el pedido fue aprobado con un código falso generado al azar (ej. `OP-839201`) y el dinero se sumó a la facturación sin comprobante bancario.
- **Recomendación Técnica de Mitigación:**
  Hacer obligatorio el `codigoOperacionInput` (mínimo 6 caracteres alfanuméricos reales). Eliminar el fallback `OP-random`. Validar unicidad sincrónica contra el histórico de transacciones y exigir que el monto del comprobante coincida exactamente con el total del pedido (`voucherMonto === pedido.total`). Bloquear el botón de aprobación si no se satisfacen estas condiciones.

---

### [H-02] Fractura de Sincronización entre Despacho y Caja (Evento No Escuchado)
- **Severidad:** **Crítico**
- **Componente:** `useCajaPlanta` / `DespachoPage`
- **Ubicación Exacta:**
  - `frontend/src/modules/planta/caja/hooks/useCajaPlanta.js` (Líneas 107-120)
  - `frontend/src/modules/planta/despacho/DespachoPage.jsx` (Líneas 155-157)
- **Código Problemático:**
  ```javascript
  // DespachoPage.jsx:155-157
  window.dispatchEvent(new CustomEvent('starlife_caja_updated', {
      detail: { efectivoIngresado: datos.efectivoRendido }
  }));

  // useCajaPlanta.js:107-120
  useEffect(() => {
      const syncData = () => {
          setPedidos(obtenerPedidos());
          setGastos(obtenerGastos());
      };
      window.addEventListener('starlife_pedidos_updated', syncData);
      window.addEventListener('starlife_gastos_updated', syncData);
      window.addEventListener('storage', syncData);
      return () => {
          window.removeEventListener('starlife_pedidos_updated', syncData);
          window.removeEventListener('starlife_gastos_updated', syncData);
          window.removeEventListener('storage', syncData);
      };
  }, []);
  ```
- **Impacto Operativo:**
  Cuando un transportista retorna a planta y liquida su ruta en `/planta/despacho`, el evento `starlife_caja_updated` se dispara al vacío. El módulo de Caja no tiene ningún listener registrado para dicho evento. El saldo físico en gaveta (`efectivoEnGaveta`) no se entera de los cientos de Soles ingresados por los camiones, generando un descuadre inmediato entre la gaveta real del cajero y el saldo teórico en pantalla.
- **Paso a Paso de Reproducción:**
  1. Abrir `/planta/caja` y anotar el valor de "Efectivo en gaveta" (ej. S/ 350.00).
  2. Navegar a `/planta/despacho`.
  3. Expandir la hoja de ruta HR-1 y hacer clic en "Liquidar ruta" rindiendo S/ 320.00 en efectivo.
  4. Regresar a `/planta/caja`: observar que el "Efectivo en gaveta" continúa en S/ 350.00 en lugar de actualizarse a S/ 670.00.
- **Recomendación Técnica de Mitigación:**
  Añadir el listener para `starlife_caja_updated` en el `useEffect` de `useCajaPlanta.js` que recargue el estado y actualice el saldo en gaveta. Unificar la clave de almacenamiento de choferes bajo una única entidad compartida (`starlife_despacho_rutas`).

---

### [H-03] Descuadre Tarifario de Recarga de Líquido (S/ 8.00 vs S/ 12.00 Oficial)
- **Severidad:** **Crítico**
- **Componente:** `DespachoPage` / `mockPedidos` / `ConfiguracionPage`
- **Ubicación Exacta:**
  - `frontend/src/modules/planta/despacho/DespachoPage.jsx` (Línea 117)
  - `frontend/src/utils/mockPedidos.js` (Líneas 10, 30, 51)
  - `frontend/src/modules/planta/configuracion/ConfiguracionPage.jsx` (Línea 23)
- **Código Problemático:**
  ```javascript
  // DespachoPage.jsx:117
  efectivoRecaudar: datos.bidonesCargados * 8, // S/ 8 por recarga

  // mockPedidos.js:10
  cantidad: 5, envasesComprados: 0, total: 40.00 // S/ 8.00 por unidad
  ```
  Confrontado con `backend/seeds.sql` (Línea 69) y `backend/database.sql` (Línea 112):
  ```sql
  ('BID-20L-PUR', 'Bidón 20L Agua Purificada StarLife', '...', 12.00, true, true)
  ```
- **Impacto Operativo:**
  Déficit financiero del 33.3% (S/ 4.00 de pérdida en cada bidón). Si la planta despacha 200 bidones diarios, el frontend calcula que el chofer debe rendir S/ 1,600.00 cuando la tarifa B2B mayorista oficial estipulada en base de datos es de S/ 2,400.00.
- **Paso a Paso de Reproducción:**
  1. Navegar a `/planta/despacho` y abrir el modal "Asignar nueva ruta".
  2. Asignar una carga de 100 bidones a un vehículo y confirmar.
  3. Observar la métrica "Efectivo a recaudar": el sistema muestra S/ 800.00 en lugar de los S/ 1,200.00 correspondientes a la tarifa formal mayorista.
- **Recomendación Técnica de Mitigación:**
  Actualizar la tarifa por defecto a S/ 12.00 en `DespachoPage.jsx`, `mockPedidos.js` y `ConfiguracionPage.jsx`. Hacer que el multiplicador lea dinámicamente la configuración global de planta (`starlife_configuracion_planta.tarifaRecarga20L`).

---

### [H-04] Ruptura de la Ecuación de Conservación Patrimonial en Despacho
- **Severidad:** **Crítico**
- **Componente:** `InventarioPage`
- **Ubicación Exacta:**
  - `frontend/src/modules/planta/inventario/InventarioPage.jsx` (Líneas 73-80, 93-102)
- **Código Problemático:**
  ```javascript
  // InventarioPage.jsx:73-80
  const handleDespacho = (e) => {
      const cant = e.detail?.bidonesDespachados || 0;
      if (cant > 0) {
          setStock((prev) => ({
              ...prev,
              llenos: Math.max(0, prev.llenos - cant)
              // NOTA: ¡custodia NO se incrementa aquí!
          }));
      }
  };
  ```
- **Impacto Operativo:**
  La ecuación cardinal del negocio es:
  $$\text{Llenos} + \text{Vacíos} + \text{Custodia} + \text{Mermas} = \text{Total Parque Empresa}$$
  Al despachar una ruta de 40 bidones, `llenos` pasa de 450 a 410, pero `custodia` permanece estático en 2,180. La suma total del inventario cae a 2,960 bidones. En pantalla, `BalanceMetricStrip.jsx` marca una alarma roja permanente de descuadre patrimonial de 40 envases perdidos.
- **Paso a Paso de Reproducción:**
  1. Navegar a `/planta/inventario`: constatar que la barra de balance muestra 3,000 / 3,000 en verde.
  2. Abrir `/planta/despacho` en otra pestaña y crear una ruta despachando 50 bidones.
  3. Regresar a `/planta/inventario`: observar que el stock total cayó a 2,950 y la barra muestra un aviso rojo de descuadre patrimonial ("Descuadre de -50 envases").
- **Recomendación Técnica de Mitigación:**
  Modelar el estado transitorio `en_ruta_transito` o incrementar `custodia` al despachar, garantizando que todo bidón que sale del almacén de llenos pase a la cuenta de custodia o tránsito hasta su liquidación.

---

### [H-05] Re-renderizado Global de Todo el Layout Cada 1 Segundo por Reloj Digital
- **Severidad:** **Alto**
- **Componente:** `LayoutPlanta`
- **Ubicación Exacta:**
  - `frontend/src/modules/planta/LayoutPlanta.jsx` (Líneas 26, 42-45)
- **Código Problemático:**
  ```javascript
  const [horaActual, setHoraActual] = useState(new Date());

  useEffect(() => {
      const timer = setInterval(() => setHoraActual(new Date()), 1000);
      return () => clearInterval(timer);
  }, []);
  ```
- **Impacto Operativo:**
  Al residir `horaActual` en el estado reactivo del componente raíz `LayoutPlanta`, cada 1,000 ms se re-renderiza el árbol completo de la aplicación (Sidebar, navegación, insignias de pedidos y todo el contenedor `<Outlet />`). Esto genera churn en el Garbage Collector y degradación de rendimiento en terminales táctiles de baja potencia.
- **Paso a Paso de Reproducción:**
  1. Abrir React DevTools Profiler en `/planta`.
  2. Iniciar grabación durante 5 segundos sin tocar el teclado ni el ratón.
  3. Detener la grabación: constatar exactamente 5 re-renders completos de `LayoutPlanta` y todos sus hijos directos disparados por el hook de estado de la línea 26.
- **Recomendación Técnica de Mitigación:**
  Aislar el reloj en un componente hoja (`RelojDigitalHeader.jsx`) que contenga su propio estado y `setInterval`, evitando contaminar el estado de `LayoutPlanta`.

---

### [H-06] Cuadrícula Asimétrica Rota por Clase Dinámica Purgada en Tailwind
- **Severidad:** **Alto**
- **Componente:** `MetricStrip` / `ReportesMetricsStrip`
- **Ubicación Exacta:**
  - `frontend/src/components/ui/MetricStrip.jsx` (Línea 16)
  - `frontend/src/modules/planta/reportes/components/ReportesMetricsStrip.jsx` (Línea 21)
- **Código Problemático:**
  ```javascript
  // MetricStrip.jsx:16
  <div className={`grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-${Math.min(metrics.length, 6)} gap-px`}>
  ```
- **Impacto Operativo:**
  Tailwind CSS purga clases no literales en tiempo de compilación. Al haber 6 métricas, la clase resultante es `lg:grid-cols-6`, la cual no existe en el CSS generado. En pantallas de escritorio ($\ge 1024\text{px}$), el navegador cae a `md:grid-cols-4`, renderizando una fila superior de 4 tarjetas y una fila inferior con 2 tarjetas estiradas asimétricamente.
- **Paso a Paso de Reproducción:**
  1. Abrir `/planta/reportes` en un monitor de escritorio (ancho $\ge 1280\text{px}$).
  2. Inspeccionar la franja de 6 tarjetas de métricas en DevTools.
  3. Constatar que `grid-template-columns` computa 4 columnas (`repeat(4, ...)`), provocando que 2 tarjetas queden descolgadas en una segunda fila.
- **Recomendación Técnica de Mitigación:**
  Reemplazar la interpolación por un mapeo estático de clases literales (`const COLS = { 6: 'lg:grid-cols-6' }`) o agregar `'lg:grid-cols-6'` a la matriz `safelist` de `tailwind.config.js`.

---

### [H-07] Ausencia de Trampa de Foco (Focus Trap) en Todos los Diálogos Modales
- **Severidad:** **Alto**
- **Componente:** `ModalDialog` / `ModalArqueoCierre`
- **Ubicación Exacta:**
  - `frontend/src/components/ui/ModalDialog.jsx` (Líneas 27-41)
  - `frontend/src/modules/planta/caja/components/ModalArqueoCierre.jsx`
- **Código Problemático:**
  `ModalDialog.jsx` solo escucha la tecla `Escape` y el clic de fondo. Carece de cualquier manejador para la tecla `Tab` o el ciclo de foco de elementos accesibles.
- **Impacto Operativo:**
  Violación directa de la pauta WCAG 2.1.2. Al presionar `Tab` dentro de cualquier modal (ej. `ModalArqueoCierre`), el cursor salta hacia los enlaces de navegación del sidebar o botones que están debajo del backdrop oscurecido, permitiendo activar funciones de fondo por error mientras se realizaba un arqueo o registro de merma.
- **Paso a Paso de Reproducción:**
  1. Navegar a `/planta/caja` y abrir el modal "Cerrar turno".
  2. Presionar repetidamente la tecla `Tab` (más de 12 veces).
  3. Observar cómo el foco de teclado abandona el modal y comienza a seleccionar los enlaces del menú de navegación del sidebar.
- **Recomendación Técnica de Mitigación:**
  Implementar el hook de accesibilidad `useFocusTrap` en `ModalDialog.jsx` y `ModalArqueoCierre.jsx`, confinando cíclicamente el foco entre el primer y último elemento interactivo del diálogo mientras permanezca abierto.

---

### [H-08] Violación Sistemática de Ergonomía Táctil (< 44px) en Controles de Mostrador
- **Severidad:** **Alto**
- **Componente:** `Button` / `InputField` / Primitivas UI
- **Ubicación Exacta:**
  - `frontend/src/components/ui/Button.jsx` (Línea 29: `minHeight = "min-h-[36px]"`)
  - `frontend/src/components/ui/InputField.jsx` (Línea 30: `min-h-[36px]`)
  - `frontend/src/modules/planta/LayoutPlanta.jsx` (Línea 243: pin button 19.5px)
- **Impacto Operativo:**
  La telemetría empírica demostró que **217 de los 359 elementos interactivos medidos (60.4%) miden menos de 44px de altura** (violación de WCAG 2.5.5). En el entorno húmedo de una planta embotelladora donde los operarios usan guantes de goma, los botones de 24px, 28px y 36px generan pulsaciones erróneas y lentitud operativa.
- **Paso a Paso de Reproducción:**
  1. Ejecutar el script de telemetría táctil sobre `/planta/caja` y `/planta/despacho`.
  2. Medir las alturas calculadas con `getBoundingClientRect()`: botones de acción miden 36px, subpestañas miden 28px, chevrons de tabla miden 24px y el botón pin mide 19.5px.
- **Recomendación Técnica de Mitigación:**
  Actualizar `Button.jsx` e `InputField.jsx` para que su altura mínima por defecto sea `min-h-[44px]`. Añadir paddings táctiles invisibles (`before:absolute before:-inset-2`) en botones de icono pequeños para garantizar un área de toque efectiva de 44x44px.

---

### [H-09] Incompatibilidad de Formulario de Mermas con Restricciones `CHECK` de SQL
- **Severidad:** **Alto**
- **Componente:** `ModalRegistroMerma`
- **Ubicación Exacta:**
  - `frontend/src/modules/planta/inventario/components/ModalRegistroMerma.jsx` (Líneas 84-86, 100-103)
  - `backend/database.sql` (Líneas 393-406)
- **Código Problemático:**
  El formulario usa cadenas como `"planta"`, `"Fisura o rotura por impacto"`, mientras que la base de datos PostgreSQL impone:
  ```sql
  CONSTRAINT chk_origen_merma 
      CHECK (origen_merma IN ('Ruta Reparto', 'Lavado Planta', 'Llenado Producción', 'Almacén')),
  CONSTRAINT chk_falla_rotura 
      CHECK (tipo_falla_rotura IN (
          'Fisura Cuerpo', 'Golpe Base', 'Rotura Boca/Asa', 
          'Contaminación Química/Olor', 'Desgaste Térmico/Luz'
      ))
  ```
- **Impacto Operativo:**
  Al conectar el frontend con la API de PostgreSQL, cualquier envío del formulario fallará inmediatamente con un error de servidor (HTTP 500) por violación de restricción `CHECK`.
- **Paso a Paso de Reproducción:**
  1. Abrir `ModalRegistroMerma.jsx` e inspeccionar los atributos `value` de los `<option>`.
  2. Comparar los valores contra las restricciones `CHECK` en `backend/database.sql`: constatar 0% de coincidencia exacta en las opciones de falla de rotura.
- **Recomendación Técnica de Mitigación:**
  Alinear estrictamente los valores de los selectores con las constantes declaradas en `chk_origen_merma` y `chk_falla_rotura` de la base de datos.

---

### [H-10] Omisión de Validación de Capacidad de Vehículos en Salida de Ruta
- **Severidad:** **Alto**
- **Componente:** `ModalNuevaRuta`
- **Ubicación Exacta:**
  - `frontend/src/modules/planta/despacho/components/ModalNuevaRuta.jsx` (Líneas 73-76, 98-105)
- **Código Problemático:**
  El formulario lista la moto furgón Wanxin (capacidad 20 un.), pero el campo de carga mantiene `max="120"` fijo para todos los vehículos.
- **Impacto Operativo:**
  Riesgo de seguridad vial y daño mecánico de las unidades de reparto. Un despachador puede ingresar 120 bidones para una moto furgón (2.4 toneladas sobre un chasis diseñado para 400 kg), sin advertencia del software.
- **Paso a Paso de Reproducción:**
  1. Ir a `/planta/despacho` y pulsar "Asignar nueva ruta".
  2. Seleccionar como vehículo "Moto Furgón Wanxin M-01 (Cap: 20 un.)".
  3. En el campo "Carga inicial de bidones llenos", escribir `120`.
  4. Pulsar "Aperturar ruta": el sistema crea la ruta sin emitir ningún bloqueo por sobrecarga de peso.
- **Recomendación Técnica de Mitigación:**
  Vincular el atributo `max` y la validación en `handleSubmit` a la capacidad del vehículo seleccionado. Si `bidonesCargados > vehiculo.capacidadMax`, bloquear el botón de confirmación con un mensaje explicativo de sobrecarga vehicular.

---

### [H-11] Desconexión Funcional del Selector de Período Temporal en Reportes
- **Severidad:** **Alto**
- **Componente:** `ReportesPage`
- **Ubicación Exacta:**
  - `frontend/src/modules/planta/reportes/ReportesPage.jsx` (Líneas 15, 31-41)
- **Código Problemático:**
  El estado `periodo` cambia al pulsar las pestañas, pero el hook `useMemo` que calcula la facturación total, bidones y ticket promedio solo depende de `[pedidos]` y no aplica ningún filtro de fecha.
- **Impacto Operativo:**
  Los informes gerenciales siempre presentan las cifras acumuladas de toda la historia del sistema. El gerente de planta no puede consultar las ventas netas del día o del mes actual, distorsionando la toma de decisiones financieras.
- **Paso a Paso de Reproducción:**
  1. Ir a `/planta/reportes` y observar la cifra de "Facturación neta".
  2. Pulsar sobre la pestaña "Hoy".
  3. Pulsar sobre "7 días".
  4. Pulsar sobre "Todo el histórico": las cifras de facturación, gastos y bidones no varían ni un solo céntimo.
- **Recomendación Técnica de Mitigación:**
  Filtrar los pedidos y gastos comparando su marca de tiempo (`p.fecha`) contra el rango temporal seleccionado (`periodo`) y agregar `periodo` al arreglo de dependencias de `useMemo`.

---

### [H-12] Incompatibilidad de Suite Headless en Node.js v26+
- **Severidad:** **Alto**
- **Componente:** Test Suite de Estrés de Caja
- **Ubicación Exacta:**
  - `frontend/src/modules/planta/caja/__tests__/break_ui_stress.test.mjs` (Líneas 31-33)
- **Código Problemático:**
  ```javascript
  globalThis.navigator = {
      clipboard: { writeText: () => Promise.resolve() }
  };
  ```
- **Impacto Operativo:**
  En Node.js v26+, la propiedad global `navigator` posee únicamente un getter predefinido. La asignación directa provoca un `TypeError` fatal que impide ejecutar las pruebas automáticas en entornos modernos de desarrollo o integración continua.
- **Paso a Paso de Reproducción:**
  1. Ejecutar en terminal: `npx vite-node src/modules/planta/caja/__tests__/break_ui_stress.test.mjs`.
  2. Observar el colapso inmediato: `TypeError: Cannot set property navigator of #<Object> which has only a getter`.
- **Recomendación Técnica de Mitigación:**
  Reemplazar la asignación con:
  ```javascript
  Object.defineProperty(globalThis, 'navigator', {
      value: { clipboard: { writeText: () => Promise.resolve() } },
      configurable: true
  });
  ```

---

### [H-13] Enmascaramiento de Déficit Físico de Efectivo en `useCajaPlanta.js`
- **Severidad:** **Alto**
- **Componente:** `useCajaPlanta`
- **Ubicación Exacta:**
  - `frontend/src/modules/planta/caja/hooks/useCajaPlanta.js` (Líneas 168-171)
- **Código Problemático:**
  ```javascript
  const efectivoEnGaveta = useMemo(() => {
      const apertura = Number(turno.montoApertura) || 0;
      return Math.max(0, apertura + efectivoChoferesLiquidados - totalGastosTurno);
  }, [turno.montoApertura, efectivoChoferesLiquidados, totalGastosTurno]);
  ```
- **Impacto Operativo:**
  Si los egresos de caja chica superan el efectivo disponible, `Math.max(0, ...)` trunca el saldo a 0.00 en lugar de reflejar un saldo deudor físico negativo. Además, `ModalGastoOperativo.jsx` no valida que el monto a retirar sea menor o igual al saldo en gaveta.
- **Paso a Paso de Reproducción:**
  1. Abrir caja con un monto inicial de S/ 50.00.
  2. Registrar un gasto operativo de caja chica por S/ 150.00.
  3. Constatar que el sistema permite registrar el gasto y el efectivo en gaveta se muestra en S/ 0.00 en lugar de -S/ 100.00.
- **Recomendación Técnica de Mitigación:**
  Eliminar el truncamiento `Math.max(0, ...)` e implementar una validación en `ModalGastoOperativo` que impida registrar desembolsos mayores al efectivo disponible.

---

### [H-14] Liquidación Ciega Unilateral en `LiquidacionChoferesTab.jsx`
- **Severidad:** **Alto**
- **Componente:** `LiquidacionChoferesTab`
- **Ubicación Exacta:**
  - `frontend/src/modules/planta/caja/components/LiquidacionChoferesTab.jsx` (Líneas 84-91)
- **Código Problemático:**
  El botón de liquidación líquida al chofer con un solo clic asumiendo que entregó exactamente el monto teórico recaudado, sin capturar envases devueltos ni permitir declarar diferencias por robos o gastos de combustible.
- **Impacto Operativo:**
  Imposibilidad de cuadrar la rendición real del transportista frente a imprevistos de ruta.
- **Paso a Paso de Reproducción:**
  1. En `/planta/caja`, ir a la pestaña "Liquidación Choferes".
  2. Hacer clic en "Liquidar S/ 320.00": el chofer se liquida instantáneamente sin solicitar confirmación ni permitir ingresar discrepancias.
- **Recomendación Técnica de Mitigación:**
  Vincular la acción a un modal detallado de rendición que solicite el efectivo real contado y el conteo de envases vacíos ingresados.

---

### [H-15] Re-suscripción Continua de Event Listeners de Teclado en `BandejaValidacionYape`
- **Severidad:** **Medio**
- **Componente:** `BandejaValidacionYape`
- **Ubicación Exacta:**
  - `frontend/src/modules/planta/caja/components/BandejaValidacionYape.jsx` (Líneas 58-74)
- **Código Problemático:**
  El hook `useEffect` incluye `codigoOperacionInput` en su lista de dependencias, destruyendo y recreando el listener global `keydown` en `window` en cada letra tecleada por el usuario.
- **Impacto Operativo:**
  Sobrecarga y churn de memoria innecesario en el hilo principal durante horas pico de caja.
- **Paso a Paso de Reproducción:**
  1. Inspeccionar `BandejaValidacionYape.jsx:74`.
  2. Verificar que `codigoOperacionInput` está en el array de dependencias del listener `keydown`.
- **Recomendación Técnica de Mitigación:**
  Retirar `codigoOperacionInput` de las dependencias usando una referencia `useRef` para leer su valor actual.

---

### [H-16] Descuadre en el Valor de la Fianza en Garantía de Envase (S/ 20.00 vs S/ 25.00)
- **Severidad:** **Medio**
- **Componente:** `ConfiguracionPage`
- **Ubicación Exacta:**
  - `frontend/src/modules/planta/configuracion/ConfiguracionPage.jsx` (Línea 25)
  - `backend/seeds.sql` (Línea 72)
- **Código Problemático:**
  `ConfiguracionPage.jsx` fija `montoFianzaGarantia: 20.00`, mientras que el catálogo de base de datos fija `ENV-20L-VACIO = 25.00`.
- **Impacto Operativo:**
  Pérdida de S/ 5.00 por cada envase extraviado que sea liquidado según la configuración de planta.
- **Paso a Paso de Reproducción:**
  1. Revisar `ConfiguracionPage.jsx:25` y cotejar contra `seeds.sql:72`.
- **Recomendación Técnica de Mitigación:**
  Ajustar `montoFianzaGarantia` a S/ 25.00 en `ConfiguracionPage.jsx`.

---

### [H-17] Asimetría en la Justificación de Arqueo en `ModalArqueoCierre.jsx`
- **Severidad:** **Medio**
- **Componente:** `ModalArqueoCierre`
- **Ubicación Exacta:**
  - `frontend/src/modules/planta/caja/components/ModalArqueoCierre.jsx` (Líneas 272-293)
- **Código Problemático:**
  ```javascript
  required={diferencia < 0}
  ```
- **Impacto Operativo:**
  Si existe un sobrante de efectivo ($\Delta > 0$), el sistema no exige justificación alguna, facilitando el ocultamiento de cobros no registrados en el sistema.
- **Paso a Paso de Reproducción:**
  1. Abrir el modal de cierre de turno e ingresar un conteo de billetes superior al teórico.
  2. Constatar que el botón de confirmación se habilita sin necesidad de ingresar texto en el campo de observaciones.
- **Recomendación Técnica de Mitigación:**
  Cambiar la condición a `required={Math.abs(diferencia) >= 0.01}` y exigir una longitud mínima de 15 caracteres.

---

### [H-18] Operaciones de Filtrado y Agrupamiento No Memoizadas en Tablas y Gráficos
- **Severidad:** **Medio**
- **Componente:** `TablaTopClientes` / `DesgloseGastosPlano`
- **Ubicación Exacta:**
  - `frontend/src/modules/planta/reportes/components/TablaTopClientes.jsx` (Líneas 7-25)
  - `frontend/src/modules/planta/reportes/components/DesgloseGastosPlano.jsx` (Líneas 10-20)
- **Código Problemático:**
  Agrupamientos con mapas y ordenamientos pesados de arreglos ejecutados directamente en el cuerpo de la función en cada ciclo de render.
- **Impacto Operativo:**
  Jank visual y latencia al redimensionar la ventana o alternar pestañas.
- **Paso a Paso de Reproducción:**
  1. Revisar los archivos citados y comprobar la ausencia de `useMemo` envolviendo los cálculos de ranking y desglose.
- **Recomendación Técnica de Mitigación:**
  Envolver las transformaciones en hooks `useMemo` con sus dependencias primitivas correspondientes.

---

### [H-19] Liquidación de Rutas con Paradas Pendientes de Entrega
- **Severidad:** **Medio**
- **Componente:** `SubpanelLiquidacionRuta`
- **Ubicación Exacta:**
  - `frontend/src/modules/planta/despacho/components/SubpanelLiquidacionRuta.jsx` (Líneas 21, 192-200)
- **Impacto Operativo:**
  Permite liquidar la hoja de ruta dejando paradas no resueltas en un estado ambiguo.
- **Paso a Paso de Reproducción:**
  1. En `/planta/despacho`, abrir HR-1 y pulsar "Liquidar ruta" a pesar de que dos paradas figuran como no entregadas.
- **Recomendación Técnica de Mitigación:**
  Exigir que todas las paradas cuenten con un estado terminal (`Entregada`, `Ausente`, `Cancelada`) antes de habilitar la liquidación.

---

### [H-20] Discrepancia Dimensional del Parque de Bidones (69 vs 500 vs 3,000)
- **Severidad:** **Medio**
- **Componente:** `InventarioPage` / `ConfiguracionPage` / `seeds.sql`
- **Ubicación Exacta:**
  - `frontend/src/modules/planta/inventario/InventarioPage.jsx` (Línea 26)
  - `backend/seeds.sql` (Línea 88)
- **Impacto Operativo:**
  Inconsistencia en la constante cardinal de la empresa al momento de conectar con la base de datos real.
- **Recomendación Técnica de Mitigación:**
  Definir institucionalmente el valor canónico del parque patrimonial en la API y sincronizar los datos semilla.

---

### [H-21] Inversión de Atajos `[A]` y `[R]` en Validación de Yape
- **Severidad:** **Bajo**
- **Componente:** `BandejaValidacionYape`
- **Ubicación Exacta:**
  - `frontend/src/modules/planta/caja/components/BandejaValidacionYape.jsx` (Líneas 53, 61)
- **Impacto Operativo:**
  El foco automático en el campo de código desactiva los atajos de teclado, provocando que presionar `[A]` o `[R]` escriba letras en el input en lugar de aprobar o rechazar el comprobante.
- **Recomendación Técnica de Mitigación:**
  Reasignar los atajos a combinaciones no colisionantes como `Ctrl+Enter` para aprobar y `Alt+R` para rechazar.

---

### [H-22] Falta de Validación de Algoritmo de Módulo 11 en RUC
- **Severidad:** **Bajo**
- **Componente:** `ModalNuevoCliente`
- **Ubicación Exacta:**
  - `frontend/src/modules/planta/clientes/components/ModalNuevoCliente.jsx` (Línea 82)
- **Impacto Operativo:**
  Permite registrar números de RUC sintéticos e inexistentes.
- **Recomendación Técnica de Mitigación:**
  Implementar la función de cálculo del dígito verificador módulo 11 de SUNAT.

---

### [H-23] Empleo de Diálogo Nativo Bloqueante `window.confirm()`
- **Severidad:** **Bajo**
- **Componente:** `ConfiguracionPage`
- **Ubicación Exacta:**
  - `frontend/src/modules/planta/configuracion/ConfiguracionPage.jsx` (Línea 78)
- **Contexto de Ejecución:**
  Función `handleReset` / `handleRestablecer` (acción del botón "Restablecer" parámetros de planta) utilizando la llamada nativa síncrona:
  ```javascript
  if (window.confirm('¿Seguro que deseas restablecer todos los parámetros a los valores de fábrica?'))
  ```
  en lugar de la primitiva accesible `ConfirmDialog.jsx` o `ModalDialog.jsx`.
- **Impacto Operativo:**
  Interrumpe el hilo de ejecución principal de JavaScript con un diálogo modal nativo del navegador que carece de personalización visual, no respeta la estética del sistema de diseño StarLife e incumple las pautas de accesibilidad WCAG 2.1 (falta de trampa de foco y ausencia de soporte para lectores de pantalla).
- **Recomendación Técnica de Mitigación:**
  Reemplazar la llamada sincrónica `window.confirm(...)` por la primitiva accesible `ConfirmDialog.jsx` (`frontend/src/components/ui/ConfirmDialog.jsx`), manejando la confirmación de restablecimiento de forma asíncrona y con gestión accesible de foco.

---

### [H-24] Advertencias de Framework y Falta de Favicon en Consola
- **Severidad:** **Bajo**
- **Componente:** `LayoutPlanta` / `App.jsx`
- **Ubicación Exacta:**
  - Consola de desarrollo en todas las rutas de `/planta`.
- **Impacto Operativo:**
  14 advertencias de React Router v7 y error HTTP 404 por `favicon.ico` faltante en `public/`.
- **Recomendación Técnica de Mitigación:**
  Habilitar los flags de migración `v7_startTransition` y `v7_relativeSplatPath` en el router y suministrar `public/favicon.ico`.
