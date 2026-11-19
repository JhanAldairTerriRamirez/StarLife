# ESPECIFICACIÓN DE ARQUITECTURA DE FLUJOS, NAVEGACIÓN Y ESTRUCTURA DE PANTALLAS
## Sistema Web de Gestión de Planta — StarLife S.A.C.
**Documento:** `docs/02-flujos-y-estructura.md`  
**Versión:** 1.0 (Producción / Canónico)  
**Fecha de Emisión:** 19 de Noviembre de 2026  
**Autor:** Agente 02 — Arquitecto de Información y Flujos de Navegación  
**Estado:** Canónico y Completo  
**Empresa:** StarLife S.A.C. (Chimbote / Nuevo Chimbote, Áncash, Perú)  
**Alcance:** Arquitectura de información, rutas SPA, navegación, patrones de layout, sincronización reactiva inter-secciones y matriz universal de estados para el Portal de Planta (`/planta/*`).

---

## 1. Árbol Canónico de Rutas SPA (React Router DOM 6)

### 1.1 Filosofía de Enrutamiento y Desacople Arquitectónico
El Portal de Planta de StarLife S.A.C. se estructura como una Single Page Application (SPA) sobre React 18, Vite y React Router DOM 6. Se erradica la arquitectura previa de 3 vistas monolíticas (que superaban las 1,800 líneas por componente con responsabilidades financieras, logísticas y estadísticas mezcladas) para adoptar un modelo modular de **6 rutas canónicas especializadas** anidadas bajo el layout maestro común `/planta`.

Cada sección operativa cuenta con su propio módulo aislado, garantizando que ningún componente de vista supere las 400 líneas de código y que la carga se ejecute mediante división de código (`React.lazy` y dynamic `import()`), optimizando el tamaño del bundle inicial y eliminando bloqueos de renderizado (*waterfalls*).

```
Árbol de Rutas Canónicas:
/planta (Layout Maestro con Sidebar 5+1 y Header Persistente)
├── index              ──> Redirección automática a /planta/caja
├── /planta/caja       ──> Caja y Finanzas (Turnos, Yape/Plin, Gastos Menores, Arqueo)
├── /planta/despacho   ──> Despacho y Logística (Flota, Hojas de Ruta, Liquidación, Mermas)
├── /planta/inventario ──> Control de Inventario (4 Balances, Llenado Rápido, Cuadre Diario)
├── /planta/clientes   ──> Directorio Clientes B2B (Búsqueda, Cupo Custodia, Ficha Lateral)
├── /planta/reportes   ──> Reportes y Métricas Ejecutivas (Solo Lectura, Recharts Planos)
└── /planta/configuracion ──> Configuración del Sistema (Parque, Tarifas, Usuarios, Turnos)
```

---

### 1.2 Tabla Canónica de Rutas del Portal de Planta

| Ruta SPA | Título de la Sección | Componente Raíz | Rol Mínimo RBAC | Política de Carga / Prefetch | Propósito Operativo |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `/planta` | Portal Planta | `<LayoutPlanta />` | `CHOFER` (Nivel 2) | Eager (Layout Shell inmediato) | Shell contenedor: sidebar adaptable, cabecera con reloj en vivo y contexto de sesión. |
| `/planta/` *(index)* | Redirección Inicial | `<Navigate to="/planta/caja" replace />` | — | Inmediata | Redirige por defecto a la ventanilla de caja al acceder a la raíz del portal. |
| `/planta/caja` | Caja y Finanzas | `<CajaPage />` | `CAJERO` (Nivel 3) | Eager / Prioritaria (Preload en login) | Validación digital Split-View de vouchers Yape/Plin, control de gaveta, egresos y arqueo BCRP. |
| `/planta/despacho` | Despacho y Logística | `<DespachoPage />` | `CHOFER` (Nivel 2: solo lectura) / `SUPERVISOR_PLANTA` (N4: escritura) | Lazy (`React.lazy`) + Preload al hover de sidebar | Monitoreo de flota, generación de hojas de ruta, liquidación simultánea de choferes y mermas en ruta. |
| `/planta/inventario` | Control de Inventario | `<InventarioPage />` | `SUPERVISOR_PLANTA` (Nivel 4) | Lazy (`React.lazy`) + Preload al hover de sidebar | Franja cuádruple de stock de bidones 20L, registro de llenado rápido y protocolo de cuadre diario. |
| `/planta/clientes` | Directorio Clientes B2B | `<ClientesPage />` | `CAJERO` (Nivel 3: solo lectura) / `SUPERVISOR_PLANTA` (N4: lectura) / `ADMINISTRADOR` (N5: escritura) | Lazy (`React.lazy`) | Búsqueda predictiva, control de cupo de envases prestados y flyout sheet con historial. |
| `/planta/reportes` | Reportes y Análisis | `<ReportesPage />` | `SUPERVISOR_PLANTA` (Nivel 4: solo lectura) / `ADMINISTRADOR` (N5: lectura/exportación) | Lazy (`React.lazy`) — carga bajo demanda | Métricas ejecutivas macro, curvas de rentabilidad y gráficas temporales sin degradados. |
| `/planta/configuracion` | Configuración del Sistema | `<ConfiguracionPage />` | `ADMINISTRADOR` (Nivel 5) | Lazy (`React.lazy`) — baja frecuencia | Calibración del parque total patrimonial, categorías de gastos con Lucide, turnos y personal. |

---

### 1.3 Implementación de Rutas en React Router DOM 6

A continuación se especifica la implementación estándar para `frontend/src/App.jsx` incorporando enrutamiento anidado, carga perezosa con límites de suspensión (`<Suspense />`), esqueletos geométricos para evitar saltos de layout (CLS = 0) y guardián de seguridad RBAC (`<RutaProtegidaPlanta />`):

```jsx
import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import LayoutPlanta from './modules/planta/LayoutPlanta';
import RutaProtegidaPlanta from './modules/planta/components/RutaProtegidaPlanta';
import SkeletonSeccionPlanta from './modules/planta/components/SkeletonSeccionPlanta';

// Carga Eager para el flujo crítico de Caja (alta frecuencia)
import CajaPage from './modules/planta/caja/CajaPage';

// Carga Perezosa (Code-Splitting) para secciones complementarias
const DespachoPage = lazy(() => import('./modules/planta/despacho/DespachoPage'));
const InventarioPage = lazy(() => import('./modules/planta/inventario/InventarioPage'));
const ClientesPage = lazy(() => import('./modules/planta/clientes/ClientesPage'));
const ReportesPage = lazy(() => import('./modules/planta/reportes/ReportesPage'));
const ConfiguracionPage = lazy(() => import('./modules/planta/configuracion/ConfiguracionPage'));

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Módulo Central de Planta */}
          <Route path="/planta" element={<LayoutPlanta />}>
            {/* Redirección Canónica */}
            <Route index element={<Navigate to="/planta/caja" replace />} />

            {/* 1. Caja y Finanzas */}
            <Route
              path="caja"
              element={
                <RutaProtegidaPlanta rolesPermitidos={['CAJERO', 'ADMINISTRADOR']}>
                  <CajaPage />
                </RutaProtegidaPlanta>
              }
            />

            {/* 2. Despacho y Logística */}
            <Route
              path="despacho"
              element={
                <RutaProtegidaPlanta rolesPermitidos={['CHOFER', 'SUPERVISOR_PLANTA', 'ADMINISTRADOR']}>
                  <Suspense fallback={<SkeletonSeccionPlanta seccion="despacho" />}>
                    <DespachoPage />
                  </Suspense>
                </RutaProtegidaPlanta>
              }
            />

            {/* 3. Control de Inventario */}
            <Route
              path="inventario"
              element={
                <RutaProtegidaPlanta rolesPermitidos={['SUPERVISOR_PLANTA', 'ADMINISTRADOR']}>
                  <Suspense fallback={<SkeletonSeccionPlanta seccion="inventario" />}>
                    <InventarioPage />
                  </Suspense>
                </RutaProtegidaPlanta>
              }
            />

            {/* 4. Clientes B2B */}
            <Route
              path="clientes"
              element={
                <RutaProtegidaPlanta rolesPermitidos={['CAJERO', 'SUPERVISOR_PLANTA', 'ADMINISTRADOR']}>
                  <Suspense fallback={<SkeletonSeccionPlanta seccion="clientes" />}>
                    <ClientesPage />
                  </Suspense>
                </RutaProtegidaPlanta>
              }
            />

            {/* 5. Reportes y Análisis */}
            <Route
              path="reportes"
              element={
                <RutaProtegidaPlanta rolesPermitidos={['SUPERVISOR_PLANTA', 'ADMINISTRADOR']}>
                  <Suspense fallback={<SkeletonSeccionPlanta seccion="reportes" />}>
                    <ReportesPage />
                  </Suspense>
                </RutaProtegidaPlanta>
              }
            />

            {/* 6. Configuración del Sistema */}
            <Route
              path="configuracion"
              element={
                <RutaProtegidaPlanta rolesPermitidos={['ADMINISTRADOR']}>
                  <Suspense fallback={<SkeletonSeccionPlanta seccion="configuracion" />}>
                    <ConfiguracionPage />
                  </Suspense>
                </RutaProtegidaPlanta>
              }
            />

            {/* Fallback de rutas no reconocidas dentro de /planta */}
            <Route path="*" element={<Navigate to="/planta/caja" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
```

---

## 2. Estructura del Shell de Navegación y Header Persistente

El Shell de Navegación constituye el marco ergonómico estructural que envuelve las 6 secciones. Su objetivo es brindar máxima superficie útil de trabajo a las tablas y visores de datos densos, garantizando accesibilidad y contexto permanente sin generar distracción.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│  HEADER SUPERIOR PERSISTENTE (h-16 sticky top-0 bg-white border-b border-slate-200)   │
│  [Menu Móvil] [Planta Central Chimbote ●]    [Turno Activo ●] [Jue, 19 Nov] [11:42:05] │
├──────────────┬─────────────────────────────────────────────────────────────────────────┤
│ SIDEBAR      │ LIENZO DE TRABAJO DINÁMICO (<Outlet />)                                 │
│ 80px / 280px │ bg-slate-50 p-4 sm:p-6 lg:p-8                                           │
│              │                                                                         │
│ StarLife     │                                                                         │
│ Planta Ch.   │                                                                         │
│ [Pin Fijo]   │                                                                         │
│ ───────────  │                                                                         │
│ Wallet Caja●3│                                                                         │
│ Truck Desp.  │                                                                         │
│ Boxes Inven. │                                                                         │
│ Users Clien. │                                                                         │
│ BarChart Rep.│                                                                         │
│ ─ ─ ─ ─ ─ ─  │                                                                         │
│ Settings Cfg.│                                                                         │
│ ───────────  │                                                                         │
│ Admin Planta │                                                                         │
│ [Cerrar Ses] │                                                                         │
└──────────────┴─────────────────────────────────────────────────────────────────────────┘
```

---

### 2.1 Sidebar Adaptable (80px Colapsado $\leftrightarrow$ 280px Expandido / Hover / Pin)

#### 2.1.1 Comportamientos y Modos de Visualización
El menú lateral opera bajo tres estados mecánicos claramente delimitados:

1. **Modo Colapsado por Defecto (Ancho `w-[80px]`):**
   - Diseñado para estaciones de trabajo operativas en planta donde el ancho horizontal debe reservarse a las columnas de auditoría, split-view y balances de stock.
   - Exhibe exclusivamente el isotipo de la empresa y los iconos SVG de Lucide centrados en contenedores de `w-8 h-8 rounded-lg`.
   - Si la ruta posee tareas vivas pendientes (Caja), se despliega un micro-badge flotante en la esquina superior derecha del icono.
   - Tooltips accesibles nativos (`title` y `aria-label`) para identificación inmediata en teclado y ratón.

2. **Modo Auto-Expandido por Hover (Ancho `w-[280px]`):**
   - Al posicionar el cursor sobre el sidebar (`mouseenter`), este se expande suavemente sobre una capa `fixed` con z-index 40, sin mover ni causar reflow en el contenedor principal de la vista activa.
   - Las etiquetas de texto, subtítulos descriptivos y botones de acción transicionan su visibilidad de `opacity-0 max-w-0` a `opacity-100 max-w-[190px]` en **140 milisegundos** (`transition-all duration-140 ease-out`).
   - Al retirar el cursor (`mouseleave`), el sidebar retorna a `w-[80px]` a menos que se encuentre en modo fijado.

3. **Modo Fijado / Pin (`starlife_planta_sidebar_fijado`):**
   - En la esquina superior derecha del header del sidebar existe el botón interactivo `Pin` (`<button aria-label="Fijar menú lateral">`).
   - Al activarse, persiste un valor booleano en `localStorage.setItem('starlife_planta_sidebar_fijado', 'true')`.
   - En este modo, el sidebar permanece expandido a `w-[280px]` de forma permanente, y el layout empuja el contenedor de contenido mediante un espaciador físico (`w-[280px] shrink-0`), impidiendo que el menú cubra datos.

4. **Modo Tablet y Móvil (<1024px — Breakpoint `lg`):**
   - El sidebar colapsa completamente fuera de pantalla (`-translate-x-full`).
   - Se activa un botón de hamburguesa (`Menu`) en la cabecera superior.
   - Al hacer clic, se abre un cajón lateral deslizante (*Drawer*) de `w-72` acompañado de un telón de fondo semitransparente con desenfoque suave (`bg-slate-900/60 backdrop-blur-xs z-40`).
   - Cualquier clic sobre el telón o selección de enlace cierra automáticamente el cajón.

---

### 2.2 Micro-badge de Tareas Vivas (`●3`) en Menú Lateral

#### 2.2.1 Regla de Exclusividad en Icono de Caja
El Portal de Planta implementa un principio estricto de economía de atención: **los badges numéricos de notificación están prohibidos como elementos decorativos o acumulativos en todas las secciones, con la única excepción de la bandeja de validación digital de Caja**.

- **Condición de Activación:** El micro-badge se renderiza única y exclusivamente si el conteo de pagos electrónicos en estado `Pendiente` es estrictamente mayor a cero:
  $$\text{COUNT}(p \in \text{pago} \mid p.\text{metodo\_pago} = \text{'Yape / Transferencia'} \land p.\text{estado\_pago} = \text{'Pendiente'}) > 0$$
- **Condición de Desaparición:** Si el conteo es cero (0), el badge se retira por completo del DOM (no se muestra `●0` ni badges vacíos).
- **Tratamiento Visual:**
  - En modo colapsado (80px): Círculo compacto flotante en la esquina superior derecha del icono de `WalletCards`: `absolute -top-1 -right-1 w-4 h-4 bg-amber-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center border border-white`.
  - En modo expandido (280px): Píldora de alta legibilidad con cifras tabulares: `px-1.5 py-0.5 rounded-full text-xs font-semibold tabular-nums bg-amber-100 text-amber-900 border border-amber-300`.
- **Por qué NO se colocan badges en Despacho o Inventario:**
  El chofer o el envasado tienen sus propios tableros de avance in-situ. Multiplicar badges rojos o amarillos en el menú genera fatiga de alerta (*alert fatigue*) en el personal de planta. Caja es la única estación con cuello de botella transaccional externo en vivo (clientes esperando validación de pedidos para despacho).

---

### 2.3 Header Superior Persistente

La barra superior permanece fija en la parte superior del visor de trabajo (`sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8`). Se compone de los siguientes tres elementos contextuales:

1. **Identificador de Sede Industrial:**
   - Nombre de la unidad física: *«Planta Central Chimbote»*.
   - Indicador visual de conectividad en tiempo real: punto circular verde esmeralda de 8px (`w-2 h-2 rounded-full bg-emerald-600`).
   - Subtítulo tipográfico sobrio: `text-xs text-slate-500 font-normal` indicando *«Control operativo y financiero»*.

2. **Píldora de Estado del Turno de Planta:**
   - Contenedor con borde suave `border-slate-200 bg-slate-50 px-3 py-1.5 rounded-lg`:
     - **Turno Abierto:** Punto circular `bg-emerald-600` + texto `text-xs font-semibold text-slate-800` (*«Turno activo · Mañana»*).
     - **Turno Cerrado:** Punto circular `bg-slate-400` + texto `text-xs font-semibold text-slate-500` (*«Turno cerrado»*).

3. **Reloj Operativo en Vivo con Formateo `es-PE` y Números Tabulares:**
   - Actualización cada 1,000 milisegundos mediante intervalo nativo desacoplado.
   - Fecha formateada en español peruano: `horaActual.toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })` (ej. *«jue, 19 nov 2026»*).
   - Hora militar precisa con segundero: `horaActual.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit' })` (ej. *«11:42:05»*).
   - **Regla Estricta Anti-Parpadeo:** Obligatorio el uso de la clase Tailwind `tabular-nums font-semibold text-slate-800`. Los anchos de cada dígito son matemáticamente idénticos, erradicando micro-vibraciones horizontales en el encabezado con cada segundo transcurrido.

4. **Chip de Usuario en Sesión:**
   - Indicador de perfil activo (*«Admin Planta»* o *«Cajero: J. Pérez»*), sincronizado con el contexto global de autenticación (`AuthContext`).

---

## 3. Patrones de Layout Arquitectónico por Sección

Para cumplir con la directriz de **«Tarea sobre resumen»**, cada una de las 6 secciones adopta un patrón de layout industrial calibrado para su objetivo primario, erradicando por completo el patrón prohibido de "tarjetas dentro de tarjetas" (*nested cards*).

```
Catálogo de Patrones de Layout por Sección:
├── /planta/caja       ──> Maestro-Detalle Split-View (360px fijo + visor de comprobante)
├── /planta/despacho   ──> Tabla Densa con Fila Expandible (vista general + drawer de liquidación)
├── /planta/inventario ──> Franja Cuádruple en Cuadrícula Plana + Formulario Rápido + Stepper
├── /planta/clientes   ──> Barra Sticky de Búsqueda + Tabla Densa + Flyout Sheet Lateral (420px)
├── /planta/reportes   ──> Franja 6 Micro-Métricas + Cuadrícula 2 Columnas Recharts Planos
└── /planta/configuracion ──> Cuadrícula Modular de Tarjetas Monotemáticas
```

---

### 3.1 Sección 1: Caja y Finanzas (`/planta/caja`) — Patrón Maestro-Detalle Split-View

#### 3.1.1 Diagnóstico de la Tarea Dominante
El cajero realiza entre 15 y 40 validaciones de pagos digitales por turno y debe cuadrar la gaveta de efectivo físico. Enterrar el visor del comprobante dentro de modales emergentes superpuestos incrementa la fatiga y los clics.

#### 3.1.2 Estructura del Layout Split-View
1. **Franja Superior de Balance Financiero del Turno:**
   - Cuadrícula compacta de 4 contadores en una sola línea sin anidamiento:
     `grid grid-cols-2 md:grid-cols-4 gap-px bg-slate-200 rounded-lg overflow-hidden border border-slate-200 mb-6`.
   - Métrica 1: Efectivo en Gaveta (S/ `tabular-nums`).
   - Métrica 2: Digital Validado Yape/Plin (S/ `tabular-nums`).
   - Métrica 3: Efectivo por Liquidar en Ruta (S/ `tabular-nums`).
   - Métrica 4: Gastos Operativos de Turno (S/ `tabular-nums`).
2. **Pestañas de Navegación Secundaria de Caja:**
   - 3 pestañas compactas con borde inferior de 2px:
     - `[Tab 1: Validación Digital (Activa)]`
     - `[Tab 2: Gastos del Turno]`
     - `[Tab 3: Historial y Bitácora]`
3. **Cuerpo Maestro-Detalle (Split-View):**
   - **Columna Izquierda (Maestro — Ancho Fijo `w-full lg:w-[360px] shrink-0`):**
     - Lista vertical con scroll interno de pedidos con voucher digital pendiente.
     - Cada fila presenta: código de pedido (`#SL-1042`), hora de envío, cliente B2B, canal (badge Yape o Plin) y monto en Soles alineado a la derecha (`font-semibold tabular-nums text-slate-900`).
     - Fila seleccionada con fondo `bg-sky-50 border-l-4 border-sky-700`.
   - **Panel Derecho (Detalle — Flex-1 Amplio):**
     - Visor central del voucher fotográfico con controles de zoom rápido (+ / - / restablecer).
     - Tarjeta de auditoría horizontal: Código de Operación extraído / ingresado, monto declarado vs. total del pedido, y datos del cliente.
     - **Bifurcación Simétrica de Decisión Operativa:**
       - Acción Primaria: Botón «Validar pago» (`bg-sky-700 text-white hover:bg-sky-800`).
       - Acción Secundaria de Rechazo: Botón «Rechazar comprobante» (`border border-slate-200 text-slate-700 hover:bg-rose-50 hover:text-rose-700`).

---

### 3.2 Sección 2: Despacho y Logística (`/planta/despacho`) — Patrón Tabla Densa con Fila Expandible

#### 3.2.1 Diagnóstico de la Tarea Dominante
El supervisor de logística necesita monitorear la flota en ruta y, al retorno del vehículo, ejecutar en una sola estación la rendición de cuentas del chofer: verificar pedidos entregados, recibir efectivo, contabilizar bidones vacíos y registrar roturas en ruta.

#### 3.2.2 Estructura del Layout de Despacho
1. **Barra Superior de Acciones Operativas:**
   - Filtro de fecha y estado de ruta (`Planificada`, `En Ruta`, `Liquidada`).
   - Acción Primaria Dominante: Botón «Asignar ruta» (`bg-sky-700 text-white`).
2. **Tabla Central de Unidades y Choferes:**
   - Tabla de alta densidad con columnas:
     - `Vehículo / Placa` (ej. Camión H1-902, capacidad 40 bidones).
     - `Chofer Asignado` (nombre y contacto).
     - `Ruta / Zonas` (ej. HR-20261119-01 · Chimbote Centro / Miramar).
     - `Progreso de Paradas` (barra lineal plana + indicador tabular `8 / 12`).
     - `Efectivo en Ruta` (S/ `tabular-nums` a la derecha).
     - `Estado` (Badge semántico: `En Ruta`, `Liquidada`, `Por Salir`).
     - `Acción`: Botón «Liquidar» o flecha de expansión de fila.
3. **Subpanel Expandible de Fila (Fila Expandible / Drawer Inferior Integrado):**
   - Al hacer clic en un chofer en estado `En Ruta`, la fila se despliega verticalmente revelando el subpanel de rendición integral dividido en 3 columnas de auditoría:
     - **Columna A: Rendición de Efectivo:** Lista de pedidos cobrados en ruta en efectivo. Input numérico de efectivo físico entregado en valija.
     - **Columna B: Balance de Envases de la Unidad:**
       - Llenos salidos: 40 bidones.
       - Vacíos retornados: Input numérico (ej. 38 bidones).
       - Canje con clientes: Balance neto calculado.
       - Botón secundario «Declarar Merma de Ruta» (RF-13) si hubo roturas.
     - **Columna C: Conformidad y Firma:**
       - Casilla de verificación de cuadre conforme.
       - Botón Primario de Fila: «Confirmar y Liquidar Ruta» (`bg-sky-700 text-white`).
4. **Timeline Cronológico Inferior:**
   - Debajo de la tabla, visualización secuencial de las paradas del chofer seleccionado (hora programada vs. hora real de visita).

---

### 3.3 Sección 3: Control de Inventario (`/planta/inventario`) — Franja Cuádruple + Formulario Rápido + Stepper

#### 3.3.1 Diagnóstico de la Tarea Dominante
El supervisor de planta debe verificar continuamente la disponibilidad de envases para producción y cuadrar físicamente el stock de bidones de 20L al cierre de la jornada.

#### 3.3.2 Estructura del Layout de Inventario
1. **Franja Cuádruple Superior de Balance de Stock (Sin Tarjetas Anidadas):**
   - Estructurada en una cuadrícula plana con separadores sutiles de 1px:
     `grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 rounded-lg overflow-hidden border border-slate-200 mb-6 bg-white`.
   - **Bloque 1:** *Llenos en Planta* (bidones con agua purificada listos para reparto).
   - **Bloque 2:** *Vacíos en Planta* (bidones aptos para ingresar a envasado).
   - **Bloque 3:** *En Custodia Clientes* (envases retenidos por clientes B2B).
   - **Bloque 4:** *Mermas / Bajas* (bidones rotos o descartados).
   - Cada bloque exhibe: Etiqueta en `text-xs text-slate-500 uppercase font-medium`, cifra en `text-2xl font-bold tabular-nums text-slate-900`, y porcentaje sobre el parque total.
2. **Formulario Colapsable de Llenado Rápido (Envasado Diario):**
   - Panel horizontal en `bg-white border border-slate-200 rounded-lg p-4 mb-6`.
   - Campo numérico entero para `cantidad_llenado` + texto reactivo de validación (*«Vacíos disponibles para transferir: 145»*).
   - Acción Primaria Dominante: Botón «Registrar llenado rápido» (`bg-sky-700 text-white`).
3. **Stepper Guiado de Conteo Físico Diario (Cuadre de Turno):**
   - Protocolo secuencial de 3 pasos:
     - Paso 1: Conteo físico de bidones llenos en almacén de producto terminado.
     - Paso 2: Conteo físico de bidones vacíos en patio de envases.
     - Paso 3: Conciliación matemática frente al saldo teórico del sistema y justificación de descuadre ($\Delta$) si existiera.
4. **Tabla Cronológica de Movimientos de Inventario:**
   - Bitácora auditora inferior con paginación limpia: fecha/hora, tipo de movimiento (`Llenado`, `Liquidación Chofer`, `Baja Merma`, `Alta Nuevos`), cantidad, operario responsable.

---

### 3.4 Sección 4: Directorio de Clientes B2B (`/planta/clientes`) — Barra Sticky + Tabla Densa + Flyout Sheet

#### 3.4.1 Diagnóstico de la Tarea Dominante
El personal administrativo consulta rápidamente los datos de contacto, saldos deudores y envases en poder de clientes comerciales, requiriendo acceso a la ficha técnica sin perder el contexto de la tabla.

#### 3.4.2 Estructura del Layout de Clientes
1. **Barra Superior Sticky de Búsqueda y Filtros Rápidos:**
   - Input de búsqueda predictiva con icono `Search` en tiempo real (mínimo 2 caracteres para filtrar por RUC, DNI, razón social o teléfono).
   - Filtros de acceso rápido tipo píldora: *«Todos»*, *«Con Envases Retenidos»*, *«Inactivos >15 días»*, *«Exceden Cupo»*.
   - Acción Primaria Dominante: Botón «Registrar cliente B2B» (`bg-sky-700 text-white`).
2. **Tabla de Alta Densidad con Semáforo de Envases en Custodia:**
   - Columnas:
     - `Razón Social / RUC` (resaltado tipográfico en Slate-900).
     - `Contacto y Teléfono` (enlace directo `tel:` o WhatsApp).
     - `Distrito / Zona` (Chimbote Centro, Nuevo Chimbote, Coishco).
     - `Envases en Custodia` (cifra tabular ej. `12 / 15` bidones).
     - `Semáforo de Cupo` (Verde <75%, Ámbar 75-99%, Rojo >=100% de ocupación).
     - `Último Pedido` (hace X días con alerta visual si supera 15 días).
3. **Panel Lateral Deslizante (Flyout Sheet de 420px):**
   - Al hacer clic sobre cualquier fila, se desliza desde el borde derecho un panel de `w-full sm:w-[420px]` con transición fluida de 140ms (`fixed inset-y-0 right-0 z-50 bg-white border-l border-slate-200 shadow-xl`).
   - La tabla subyacente mantiene su scroll horizontal/vertical.
   - Contenido del Sheet:
     - Datos fiscales y georreferenciación de entrega.
     - Gráfico micro-lineal de pedidos en los últimos 6 meses.
     - Historial de los últimos 10 pedidos con desglose de bidones llenos entregados vs. vacíos recuperados.
     - Botón de cierre (`X`) accesible con tecla `[Esc]`.

---

### 3.5 Sección 5: Reportes y Métricas Ejecutivas (`/planta/reportes`) — Franja 6 Micro-Métricas + Cuadrícula 2 Columnas

#### 3.5.1 Diagnóstico de la Tarea Dominante
Consulta gerencial y auditoría pasiva de solo lectura. Se prohibe cualquier formulario interactivo de entrada de datos; la información se alimenta automáticamente de las secciones operativas.

#### 3.5.2 Estructura del Layout de Reportes
1. **Barra de Control de Período y Exportación:**
   - Selector de rango temporal: *«Hoy»*, *«Esta Semana»*, *«Mes Actual»*, *«Rango Personalizado»*.
   - Acción Primaria Dominante: Botón «Exportar / Imprimir reporte» (`bg-sky-700 text-white` disparando `@media print` limpio).
2. **Franja Superior de 6 Micro-Métricas Ejecutivas:**
   - Cuadrícula compacta de 6 indicadores en línea (`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-px bg-slate-200 rounded-lg overflow-hidden border border-slate-200 mb-6 bg-white`):
     - KPI 1: Ingresos Totales Validados (S/ `tabular-nums`).
     - KPI 2: Gastos Operativos de Planta (S/ `tabular-nums`).
     - KPI 3: Margen Operativo Neto (S/ y % `tabular-nums`).
     - KPI 4: Bidones de 20L Comercializados (unidades enteras).
     - KPI 5: Ticket Promedio por Pedido (S/ `tabular-nums`).
     - KPI 6: Envases en Calle / Mercado (unidades en custodia).
3. **Cuadrícula de 2 Columnas para Gráficos Recharts Planos:**
   - `grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6`.
   - **Gráfico 1 (Facturación y Ventas):** Gráfico de área plana (`AreaChart`) en tono `sky-700` con `fillOpacity={0.12}` y trazo sólido `stroke="#0369a1"` (prohibido `linearGradient`).
   - **Gráfico 2 (Volumen Físico de Bidones):** Gráfico de barras planas (`BarChart`) en `slate-700` sin degradados.
   - **Gráfico 3 (Curva de Rentabilidad Operativa):** Gráfico multilínea (`LineChart`) superponiendo Ingresos (verde `emerald-600`), Gastos (rosa `rose-600`) y Margen Neto (azul `sky-700`).
   - **Gráfico 4 (Concentración Horaria de Pedidos):** Gráfico de barras de doble eje para identificar picos de demanda (8:00 AM - 1:00 PM).
4. **Desglose Estructural de Egresos:**
   - Lista jerárquica con barras horizontales planas de proporción porcentual por categoría de gasto (combustible, luz, insumos de envasado, mantenimiento).

---

### 3.6 Sección 6: Configuración del Sistema (`/planta/configuracion`) — Cuadrícula Modular Monotemática

#### 3.6.1 Diagnóstico de la Tarea Dominante
Uso administrativo de baja frecuencia (1 o 2 veces al mes). Se prohiben formularios masivos monolíticos de 1,000 líneas que mezclen usuarios con precios o vehículos.

#### 3.6.2 Estructura del Layout de Configuración
La pantalla se estructura en una cuadrícula modular limpia de tarjetas monotemáticas independientes (`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6`):

1. **Módulo 1: Parque Total Patrimonial de Bidones (CF1):**
   - Configuración del número maestro de envases de la empresa (`total_parque_empresa`). Validación matemática bloqueante si el valor es inferior a los envases en custodia.
2. **Módulo 2: Categorías de Gastos Operativos (CF2):**
   - Lista administrable con nombres y selectores de iconos de Lucide React (`Fuel`, `Zap`, `Wrench`, `Package`, `Users`, `Receipt`).
3. **Módulo 3: Turnos y Horarios de Corte (CF3):**
   - Definición de horas de apertura, cambio de turno y cierre oficial de planta (Mañana y Tarde).
4. **Módulo 4: Directorio de Usuarios y Permisos (CF4):**
   - Tabla compacta de colaboradores con roles RBAC (`ADMINISTRADOR`, `SUPERVISOR_PLANTA`, `CAJERO`, `CHOFER`).
5. **Módulo 5: Matriz de Precios Comerciales B2B (CF5):**
   - Edición de tarifa base de recarga de agua 20L (`BID-20L-PUR`) y costo de venta de envase nuevo sin canje (`ENV-20L-VACIO`).
6. **Módulo 6: Perfil Institucional y Fiscal de Planta (CF6):**
   - Datos fiscales de StarLife S.A.C. (RUC 20608912345, dirección física en Chimbote y teléfonos de atención).
- **Acción Primaria de la Sección:** Botón «Guardar cambios» (`bg-sky-700 text-white`) ubicado en el pie de cada módulo o en la barra sticky inferior al existir modificaciones pendientes.

---

## 4. Jerarquía y Acción Primaria Única por Pantalla

### 4.1 Principio de la Acción Primaria Dominante
Para garantizar que el operario nunca dude sobre cuál es la acción prioritaria de cada interfaz, **cada pantalla del Portal de Planta tiene asignada estrictamente UNA sola acción primaria dominante**. Visualmente, dicha acción es la única que ostenta el fondo azul corporativo `bg-sky-700 text-white hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-700`.

Las acciones secundarias se representan exclusivamente mediante botones con borde neutro (`border border-slate-200 bg-white text-slate-700 hover:bg-slate-50`), y las acciones destructivas o irreversibles utilizan fondo neutro oscuro `bg-slate-900 text-white` o acento semántico de peligro `bg-rose-700 text-white` condicionado a diálogo de confirmación.

---

### 4.2 Matriz Canónica de Acciones por Pantalla

| Ruta / Sección | Única Acción Primaria Dominante (`bg-sky-700 text-white`) | Acciones Secundarias Habilitadas (`border-slate-200 bg-white text-slate-700`) | Acciones Destructivas / Irreversibles (`bg-rose-700` o modal con balance) |
| :--- | :--- | :--- | :--- |
| **Caja** (`/planta/caja`) | **«Validar pago»** *(en split-view de Yape)* o **«Abrir turno»** *(si no hay turno activo)* | «Rechazar comprobante», «Registrar gasto», «Filtrar fechas», «Calcular arqueo» | **«Cerrar Turno Definitivamente»** *(modal descriptivo con balance BCRP y justificación de descuadre)* |
| **Despacho** (`/planta/despacho`) | **«Asignar ruta»** *(cabecera)* o **«Confirmar liquidación»** *(en fila expandida)* | «Ver timeline», «Declarar merma en ruta», «Imprimir hoja de ruta» | **«Cancelar hoja de ruta»** *(solo si no ha salido a reparto)* |
| **Inventario** (`/planta/inventario`) | **«Registrar llenado rápido»** | «Iniciar conteo físico», «Registrar ingreso lote nuevo», «Descargar log» | **«Dar de baja envase por merma»** *(modal irreversible con tipo de rotura)* |
| **Clientes** (`/planta/clientes`) | **«Registrar cliente B2B»** | «Exportar directorio», «Ver ficha lateral», «Llamar contacto WhatsApp» | **«Suspender cuenta de cliente»** *(por morosidad grave de envases)* |
| **Reportes** (`/planta/reportes`) | **«Exportar / Imprimir reporte»** (`window.print()`) | «Cambiar período», «Alternar serie de gráfica», «Filtrar categoría» | Ninguna *(Sección 100% de Solo Lectura)* |
| **Configuración** (`/planta/configuracion`) | **«Guardar cambios»** | «Cancelar edición», «Añadir categoría gasto», «Restablecer valores» | **«Desactivar usuario»** / **«Reajustar parque patrimonial»** *(requiere contraseña)* |

---

## 5. Flujo de Datos y Sincronización Inter-Secciones

### 5.1 Arquitectura de Sincronización Reactiva Desacoplada
Uno de los mayores retos de la planta es la coexistencia de estaciones de trabajo independientes: el cajero atiende la ventanilla, el supervisor despacha en el patio de maniobras y los operarios envasan en la línea de purificación.

Para garantizar la integridad transaccional sin requerir que un colaborador le pida al otro que "recargue la página", el sistema implementa una arquitectura de sincronización reactiva sustentada en tres niveles:
1. **Nivel Base de Datos:** Transacciones atómicas ACID mediante `prisma.$transaction` en PostgreSQL.
2. **Nivel Red / Backend:** Eventos en tiempo real mediante WebSockets o Server-Sent Events (SSE) emitidos por el servidor al confirmar mutaciones críticas.
3. **Nivel Frontend SPA:** Bus de eventos en memoria (`CustomEvent` y sincronización cruzada entre pestañas mediante `window.addEventListener('storage', ...)`), que dispara la invalidación selectiva de cachés locales sin recrear el DOM.

---

### 5.2 Diagrama Integral de Flujo Transversal: Despacho $\rightarrow$ Caja $\rightarrow$ Inventario

```mermaid
sequenceDiagram
    autonumber
    actor Chofer as Chofer de Reparto
    actor Sup as Supervisor de Planta
    participant DespachoUI as /planta/despacho (UI)
    participant Backend as Backend API / Prisma
    participant BD as PostgreSQL (ACID)
    participant CajaUI as /planta/caja (UI)
    participant InvenUI as /planta/inventario (UI)

    Note over Chofer,DespachoUI: Fin de Jornada de Reparto (18:00 hrs)
    Chofer->>Sup: Entrega valija con dinero en efectivo y bidones vacíos
    Sup->>DespachoUI: Expande fila de Chofer en tabla de unidades
    Sup->>DespachoUI: Ingresa efectivo rendido (S/ 480.00) y vacíos (38 de 40)
    Sup->>DespachoUI: Declara 2 bidones rotos (Merma de Ruta: Fisura de Cuello)
    Sup->>DespachoUI: Clic en Acción Primaria: "Confirmar y Liquidar Ruta"

    rect rgb(240, 249, 255)
        Note over DespachoUI,BD: Transacción Atómica ACID ($transaction)
        DespachoUI->>Backend: POST /api/despacho/liquidar-ruta
        Backend->>BD: UPDATE hoja_ruta SET estado = 'Liquidada', efectivo = 480.00
        Backend->>BD: UPDATE caja_turno SET total_efectivo_caja += 480.00 (Turno Activo)
        Backend->>BD: INSERT INTO caja_movimiento (Tipo: 'Liquidación Ruta HR-01', +480.00)
        Backend->>BD: UPDATE inventario_bidon SET stock_vacios_planta += 38
        Backend->>BD: INSERT INTO registro_merma (Origen: 'Ruta', Cantidad: 2, Tipo: 'FISURA_CUELLO')
        Backend->>BD: UPDATE inventario_bidon SET stock_mermas_bajas += 2
        BD-->>Backend: COMMIT Transacción Exitosa
    end

    Backend-->>DespachoUI: 200 OK (Ruta sellada como Liquidada)
    DespachoUI->>DespachoUI: Cierra subpanel expandible y muestra Toast éxito

    rect rgb(248, 250, 252)
        Note over Backend,InvenUI: Disparo Reactivo de Sincronización en Tiempo Real
        Backend-)CajaUI: Evento Socket/Storage: 'STARLIFE_GAVETA_ACTUALIZADA'
        Backend-)InvenUI: Evento Socket/Storage: 'STARLIFE_STOCK_ACTUALIZADO'
        
        CajaUI->>CajaUI: Actualiza gaveta teórica (+S/ 480.00) sin parpadeo de pantalla
        CajaUI->>CajaUI: Inserta fila en pestaña Historial del Turno
        
        InvenUI->>InvenUI: Incrementa contador Vacíos (+38) y Mermas (+2)
        InvenUI->>InvenUI: Verifica ecuación patrimonial (100% balance)
    end
```

---

### 5.3 Especificación Técnica de los Flujos de Sincronización

#### 5.3.1 Flujo A: Despacho $\rightarrow$ Caja (Liquidación Financiera en Tiempo Real)
1. **Punto de Disparo:** Supervisor confirma la liquidación de la hoja de ruta en `/planta/despacho`.
2. **Impacto en Gaveta:** El efectivo físico entregado por el chofer ingresa de manera automática al saldo teórico de la gaveta de la caja abierta activa en planta:
   $$\text{total\_efectivo\_caja}_{\text{nuevo}} = \text{total\_efectivo\_caja}_{\text{actual}} + \text{total\_efectivo\_rendido}$$
3. **Comportamiento en UI de Caja:**
   - Si el cajero está operando en `/planta/caja`, la franja superior de balance incrementa de forma inmediata el valor de *Efectivo en Gaveta*.
   - Se reproduce un micro-destello visual sutil de 600ms en el contador (`bg-emerald-50 text-emerald-800 transition-colors duration-600`).
   - La pestaña de *Historial del Turno* inserta en la parte superior el asiento: *«Liquidación Chofer: H1-902 · Ruta HR-20261119-01 · +S/ 480.00»*.
   - El cajero **NO** necesita recargar la página ni intervenir manualmente.

#### 5.3.2 Flujo B: Despacho $\rightarrow$ Inventario (Vacíos y Mermas)
1. **Punto de Disparo:** Validación de los envases físicos retornados en la liquidación.
2. **Impacto en Stock:**
   - Los bidones vacíos íntegros retornados se abonan a `stock_vacios_planta`.
   - Los bidones reportados como roturas o mermas en ruta se abonan a `stock_mermas_bajas` con su causal tipificada.
3. **Comportamiento en UI de Inventario:**
   - La franja cuádruple de stock actualiza simultáneamente los contadores de *Vacíos en Planta* y *Mermas*.
   - El campo de entrada de *Llenado Rápido* incrementa el límite máximo permitido para envasar en la siguiente tanda.

#### 5.3.3 Flujo C: Inventario $\rightarrow$ Despacho (Control de Capacidad de Carga)
1. **Punto de Disparo:** Al momento de conformar una nueva hoja de ruta en `/planta/despacho` (RF-11).
2. **Validación Cruzada:** El modal de despacho consulta el contador `stock_llenos_planta` en tiempo real. Si los pedidos seleccionados demandan más bidones llenos de los físicamente existentes en planta, el botón de asignación queda deshabilitado mostrando el mensaje explicativo: *«Stock insuficiente de producto terminado para abastecer esta ruta»*.

---

## 6. Matriz Universal de 6 Estados del Sistema por Cada Pantalla

Para garantizar una experiencia predecible, accesible y robusta ante contingencias de red o fallas operacionales, a continuación se especifica la implementación técnica de los **6 estados obligatorios del sistema para cada una de las 6 secciones**.

---

### 6.1 Matriz de Estados para Caja y Finanzas (`/planta/caja`)

| Estado | Condición de Activación | Comportamiento Visual y Estructura en Pantalla | Acción Directa de Recuperación / Continuación |
| :--- | :--- | :--- | :--- |
| **1. Vacío** *(Empty State)* | No existen pagos digitales pendientes de validación en la cola de Yape/Plin. | Columna izquierda muestra contenedor centrado con icono `CheckCircle2` en `text-slate-400`, título *«Bandeja al día»*, texto *«No hay comprobantes pendientes de validación en este momento»*. Panel derecho muestra ilustración técnica del circuito de pagos. | Botón secundario: «Consultar historial de pagos validados». |
| **2. Cargando** *(Skeleton Loading)* | Petición inicial o cambio de fecha en la pestaña de gastos/historial. | Se renderiza el esqueleto exacto del layout Split-View: franja de 4 tarjetas grises `bg-slate-200 animate-pulse h-20 rounded-lg`, columna izquierda con 6 barras simulando filas de 48px, y panel derecho con marco rectangular simulando el comprobante. **CLS = 0**. | Deshabilitación temporal de controles interactivos. |
| **3. Éxito** *(Success State)* | Aprobación exitosa de un comprobante Yape (`RF-02`) o registro de gasto (`RF-04`). | El pedido desaparece de la lista izquierda con transición suave de 140ms (`duration-140 ease-out`). El micro-badge del sidebar decrementa. Notificación toast compacta en esquina inferior derecha (`Sonner`): *«Pago #SL-1042 validado correctamente · S/ 36.00 acreditados»*. | El visor enfoca automáticamente el siguiente comprobante en la cola. |
| **4. Parcial** *(Partial State)* | Arqueo físico de cierre en proceso donde el cajero ha ingresado solo parte de las denominaciones. | La calculadora de arqueo muestra la sumatoria parcial calculada hasta el momento, una barra de progreso que indica denominaciones completadas (ej. *«6 de 11 completadas»*), y la diferencia provisional $\Delta$ en tono neutro Slate-600. | Botón «Continuar conteo de monedas» habilitado. |
| **5. Error** *(Error State)* | Código de operación duplicado detectado en base de datos o fallo de red al aprobar. | Borde del campo en `border-rose-600`. Banner estructurado en el panel derecho en `bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-lg text-sm`: *«Código de operación ya registrado previamente en el pedido #SL-0988. Comprobante rechazado por duplicidad»*. | Botón directo: «Marcar como Rechazado por Duplicidad». |
| **6. Sin Permisos** *(Forbidden State)* | Usuario con rol `CHOFER` intenta navegar directamente a la URL `/planta/caja`. | Pantalla de bloqueo accesible: contenedor centrado con icono `ShieldAlert` en Slate-400, título *«Acceso Restringido a Caja»*, mensaje *«Esta sección requiere rol de Cajero o Administrador»*. | Botón primario: «Ir a mi sección de Despacho» (`/planta/despacho`). |

---

### 6.2 Matriz de Estados para Despacho y Logística (`/planta/despacho`)

| Estado | Condición de Activación | Comportamiento Visual y Estructura en Pantalla | Acción Directa de Recuperación / Continuación |
| :--- | :--- | :--- | :--- |
| **1. Vacío** *(Empty State)* | No hay unidades vehiculares ni hojas de ruta programadas para la fecha seleccionada. | Contenedor centrado ocupando la tabla: icono `Truck` en `text-slate-400`, título *«Sin despachos programados»*, texto *«No existen hojas de ruta activas para el turno de hoy»*. | Botón Primario: «Crear nueva hoja de ruta» (`bg-sky-700 text-white`). |
| **2. Cargando** *(Skeleton Loading)* | Consulta asíncrona de choferes y paradas activas. | Tabla de esqueleto con 5 filas compuestas por bloques grises `bg-slate-200 animate-pulse h-12 rounded-lg` respetando el ancho de columnas (Placa, Chofer, Ruta, Progreso, Estado). Cero saltos de layout. | Controles de filtrado bloqueados durante la carga. |
| **3. Éxito** *(Success State)* | Hoja de ruta liquidada satisfactoriamente con cuadre conforme de efectivo y envases. | La fila del chofer conmuta a estado `Liquidada` con badge verde esmeralda. El subpanel expandible se cierra suavemente. Toast de Sonner: *«Ruta HR-01 liquidada con éxito · S/ 480.00 ingresados a caja»*. | Fila lista para consulta histórica o impresión de ticket de cierre de ruta. |
| **4. Parcial** *(Partial State)* | Unidad en ruta que ha completado un subconjunto de paradas (ej. 8 de 12 clientes entregados). | Columna de avance muestra barra lineal plana en `bg-slate-200` con relleno `bg-sky-700` al 66% y texto `8 / 12 paradas`. Badge de estado en azul tenue: `En Ruta (66%)`. | Botón secundario «Ver paradas restantes en timeline». |
| **5. Error** *(Error State)* | Descuadre en envases vacíos devueltos por el chofer sin justificación de merma. | Subpanel de liquidación resalta la celda de balance con fondo `bg-rose-50 border border-rose-300 text-rose-700`: *«Faltan 2 bidones por justificar. Declare la merma en ruta o ingrese la constancia de custodia del cliente»*. | Botón «Declarar Merma de Ruta» o «Revisar Paradas». |
| **6. Sin Permisos** *(Forbidden State)* | Usuario no autenticado o con rol ajeno a la operación de planta intenta acceder. | Pantalla de bloqueo accesible con icono `ShieldAlert`, texto explicativo de acceso denegado y redirección automática. | Botón: «Volver a la página principal». |

---

### 6.3 Matriz de Estados para Control de Inventario (`/planta/inventario`)

| Estado | Condición de Activación | Comportamiento Visual y Estructura en Pantalla | Acción Directa de Recuperación / Continuación |
| :--- | :--- | :--- | :--- |
| **1. Vacío** *(Empty State)* | Historial de movimientos sin registros para un filtro de fecha muy antiguo. | Tabla inferior muestra contenedor neutro: icono `Boxes` en Slate-400, texto *«No se encontraron movimientos de inventario en el rango de fechas seleccionado»*. | Botón secundario: «Restablecer filtros de fecha». |
| **2. Cargando** *(Skeleton Loading)* | Carga inicial de existencias y balances del parque patrimonial. | Franja de 4 contadores en esqueleto `bg-slate-200 animate-pulse h-24 rounded-lg` y tabla de historial con 6 bloques horizontales. | Bloqueo preventivo de envíos en formulario de llenado. |
| **3. Éxito** *(Success State)* | Registro satisfactorio de una tanda de llenado rápido (ej. 30 bidones). | El contador de *Vacíos* disminuye en 30 y el de *Llenos* aumenta en 30 al instante. Campo numérico se limpia a 0. Toast de Sonner: *«Llenado registrado: 30 bidones transferidos a producto terminado»*. | Formulario listo para la siguiente tanda. |
| **4. Parcial** *(Partial State)* | Conteo físico de inventario en curso (completado el conteo de llenos, pendiente el de vacíos). | Formulario de cuadre muestra paso 1 con check verde y paso 2 con foco activo. Resumen provisional de diferencia visible únicamente para supervisores. | Botón «Continuar al conteo de vacíos». |
| **5. Error** *(Error State)* | Intento de registrar llenado rápido superando el stock disponible de bidones vacíos. | Input numérico con borde `border-rose-600`. Mensaje inline en rojo: *«Stock insuficiente: Solo dispone de 18 bidones vacíos en planta para envasar»*. El botón de envío permanece deshabilitado. | Ajuste del valor a una cifra $\le 18$. |
| **6. Sin Permisos** *(Forbidden State)* | Cajero intenta acceder a `/planta/inventario` (su función es financiera, no de piso). | Bloqueo accesible indicando: *«El control de inventario físico está restringido al Supervisor de Planta y Administrador»*. | Botón primario: «Ir a Caja y Finanzas». |

---

### 6.4 Matriz de Estados para Directorio de Clientes B2B (`/planta/clientes`)

| Estado | Condición de Activación | Comportamiento Visual y Estructura en Pantalla | Acción Directa de Recuperación / Continuación |
| :--- | :--- | :--- | :--- |
| **1. Vacío** *(Empty State)* | Búsqueda predictiva no arroja coincidencias con el término ingresado (ej. RUC inexistente). | Contenedor centrado en tabla: icono `Search` en Slate-400, título *«No se encontraron clientes»*, texto *«Ninguna empresa coincide con el criterio ingresado. Verifique el RUC o nombre»*. | Botón Primario: «Registrar este cliente B2B» (`bg-sky-700 text-white`). |
| **2. Cargando** *(Skeleton Loading)* | Resolución de la consulta de clientes paginada o filtrada. | Tabla con 8 filas de esqueleto simulando celdas de razón social, teléfono, distrito y badges de cupo en `bg-slate-200 animate-pulse h-10 rounded-lg`. | Input de búsqueda mantiene el foco activo. |
| **3. Éxito** *(Success State)* | Alta de nuevo cliente comercial B2B (`RF-27`) con credenciales generadas. | Cierre del modal de registro. El cliente aparece resaltado en la primera posición de la tabla. Toast de Sonner: *«Cliente B2B registrado correctamente · Cuenta creada»*. | Fila lista para abrir ficha lateral o asignar pedidos. |
| **4. Parcial** *(Partial State)* | Cliente que ha alcanzado el 85% de su cupo máximo de envases en custodia autorizados. | Celda de saldo muestra badge ámbar: `17 / 20 bidones (85%)`. Alerta preventiva visible en la ficha lateral: *«Próximo al límite de crédito de envases»*. | Acción comercial: «Solicitar retorno de vacíos en próximo pedido». |
| **5. Error** *(Error State)* | Intento de registrar un cliente con RUC o documento fiscal ya existente en la base de datos. | Campo de documento con borde `border-rose-600`. Mensaje inline: *«El RUC 20601234567 ya se encuentra registrado a nombre de Distribuidora Norte S.A.C.»*. | Enlace directo: «Ver ficha del cliente existente». |
| **6. Sin Permisos** *(Forbidden State)* | Rol `CHOFER` intenta acceder al directorio maestro de clientes comerciales. | Bloqueo accesible indicando rol mínimo requerido (`CAJERO` para lectura, `ADMINISTRADOR` para edición). | Botón: «Volver a mi ruta de despacho». |

---

### 6.5 Matriz de Estados para Reportes y Análisis (`/planta/reportes`)

| Estado | Condición de Activación | Comportamiento Visual y Estructura en Pantalla | Acción Directa de Recuperación / Continuación |
| :--- | :--- | :--- | :--- |
| **1. Vacío** *(Empty State)* | Selector de fecha en un rango sin movimientos de venta ni producción. | Cuadrícula de gráficos muestra lienzos planos limpios con mensaje central: *«Sin datos registrados en el período seleccionado. Ajuste las fechas para visualizar métricas»*. | Botón secundario: «Ver período actual (Hoy)». |
| **2. Cargando** *(Skeleton Loading)* | Cambio de período temporal calculando agregaciones de base de datos. | 6 cajas de micro-métricas y 4 rectángulos de gráficas en `bg-slate-200 animate-pulse h-64 rounded-lg`. Sin saltos de contenedor. | Selectores de fecha inhabilitados temporalmente. |
| **3. Éxito** *(Success State)* | Renderizado completo de curvas de rentabilidad y barras de demanda sin distorsión. | Gráficas Recharts dibujadas con precisión, números tabulares alineados a la derecha y series identificadas con leyendas sobrias. | Botón Primario: «Exportar / Imprimir reporte». |
| **4. Parcial** *(Partial State)* | Turno en curso a mitad de jornada (métricas consolidadas hasta la hora actual). | Indicador contextual superior: *«Métricas provisionales en vivo · Actualizado a las 11:42 AM»*. Permite evaluar el ritmo de venta proyectado. | Botón de actualización manual de datos. |
| **5. Error** *(Error State)* | Excepción de tiempo de espera (Timeout > 5s) al generar consolidado de gastos. | Gráfica afectada se sustituye por contenedor de fallo en `bg-rose-50 border border-rose-200 p-6 rounded-lg text-center`: *«No se pudo consolidar la gráfica de rentabilidad»*. | Botón secundario: «Reintentar carga de gráfica». |
| **6. Sin Permisos** *(Forbidden State)* | Cajero intenta ingresar a la sección de reportes gerenciales estratégicos. | Bloqueo accesible: *«La sección de Reportes y Análisis es de uso exclusivo de Gerencia y Supervisión de Planta»*. | Botón primario: «Ir a Caja y Finanzas». |

---

### 6.6 Matriz de Estados para Configuración del Sistema (`/planta/configuracion`)

| Estado | Condición de Activación | Comportamiento Visual y Estructura en Pantalla | Acción Directa de Recuperación / Continuación |
| :--- | :--- | :--- | :--- |
| **1. Vacío** *(Empty State)* | Categorías de gastos desactivadas en su totalidad por error de usuario. | Módulo de categorías exhibe alerta informativa: *«No hay categorías de gastos activas. El cajero no podrá registrar egresos menores»*. | Botón directo: «Restablecer categorías predeterminadas». |
| **2. Cargando** *(Skeleton Loading)* | Carga de los parámetros de configuración y catálogo de personal. | Cuadrícula de 6 tarjetas modulares simulada mediante bloques grises de `h-56 bg-slate-200 animate-pulse rounded-lg`. | Bloqueo de botones de guardado. |
| **3. Éxito** *(Success State)* | Actualización confirmada del precio base de recarga de bidón (`RF-38`). | Borde de la tarjeta modular emite pulso verde tenue de 400ms. Toast de Sonner: *«Tarifa actualizada: BID-20L a S/ 12.00 para nuevos pedidos»*. | Valores persistidos en el sistema. |
| **4. Parcial** *(Partial State)* | Formulario con modificaciones en curso no guardadas (estado sucio o *dirty form*). | Barra sticky inferior de confirmación aparece flotando suavemente: *«Tienes cambios pendientes de guardar en 2 módulos»*. | Botón Primario: «Guardar cambios» / Botón Secundario: «Descartar». |
| **5. Error** *(Error State)* | Intento de calibrar el parque total patrimonial por debajo de los envases en custodia. | Modal de error bloqueante con explicación matemática: *«El parque total patrimonial (30) no puede ser inferior a los envases que se encuentran físicamente en custodia de clientes (45)»*. | Corrección obligatoria de la cifra antes de proceder. |
| **6. Sin Permisos** *(Forbidden State)* | Supervisor o Cajero intenta acceder a `/planta/configuracion`. | Bloqueo absoluto de ruta por middleware RBAC: pantalla accesible indicando que la sección requiere credenciales de Administrador General. | Botón: «Volver a mi panel operativo». |

---

## 7. Supuestos y Riesgos (Sección Final Obligatoria de Arquitectura y Flujos)

A continuación se declaran de manera transparente los supuestos de arquitectura asumidos en este diseño y los riesgos operacionales inherentes, estructurados como **puntos críticos de validación directa con el personal de planta física en Chimbote**:

---

### 7.1 Puntos Críticos a Validar con el Cajero de Planta
1. **Ergonomía del Split-View en Pantallas de Baja Resolución:**
   - *Supuesto Arquitectónico:* El cajero opera en una estación de escritorio con resolución mínima de 1366x768 píxeles, lo que permite dividir la pantalla en una lista fija de 360px y un visor amplio de comprobante de ~900px.
   - *Punto Crítico a Validar:* Si en la ventanilla física de planta se utiliza una pantalla más pequeña o un monitor antiguo de 1024x768, el Split-View horizontal causará compresión visual. En tal caso, debe preverse un breakpoint adaptativo que conmute el Split-View a disposición vertical apilada (*stacked view*).
2. **Atajos de Teclado y Velocidad de Despacho en Ventanilla:**
   - *Supuesto:* Los atajos de teclado estándar (`[A]` para Aprobar, `[R]` para Rechazar) aceleran la validación a menos de 4 segundos por comprobante.
   - *Punto Crítico a Validar:* Confirmar con el cajero si la calidad de conexión local permite cargar imágenes de alta resolución de Yape sin retrasos perceptibles que invaliden la ventaja de los atajos rápidos.

---

### 7.2 Puntos Críticos a Validar con el Supervisor de Planta
1. **Flujo de Rendición Simultánea de Choferes (Hora Punta 18:00 hrs):**
   - *Supuesto Arquitectónico:* La tabla densa con fila expandible permite liquidar a un chofer a la vez en un proceso fluido de 2 a 3 minutos.
   - *Punto Crítico a Validar:* Al final de la jornada laboral en Chimbote (entre 17:30 y 18:30 hrs), retornan de 3 a 5 unidades de reparto de forma prácticamente simultánea. Es crítico comprobar si un solo supervisor dando clic en filas expandibles genera un cuello de botella físico en el patio de maniobras, evaluando la conveniencia de permitir que los propios choferes preparen un borrador digital de su rendición desde su dispositivo móvil antes de llegar a la oficina.
2. **Inspección Física vs. Conteo Digital de Mermas de Envases:**
   - *Supuesto:* La declaración de mermas en ruta (RF-13) se realiza seleccionando un tipo de falla en el sistema (`FISURA_BASE`, `ROTURA_CUELLO`).
   - *Punto Crítico a Validar:* Determinar si se requiere que el supervisor tome y adjunte una fotografía del envase dañado como evidencia obligatoria para evitar reclamos o fraudes entre el chofer y la planta.

---

### 7.3 Puntos Críticos a Validar con los Choferes de Reparto
1. **Interrupción de Conectividad en Rutas Rurales / Industriales:**
   - *Supuesto:* La sincronización entre la unidad de reparto y la planta asume conexión permanente 4G/5G.
   - *Punto Crítico a Validar:* En áreas periféricas como las zonas pesqueras de Chimbote o los valles agrícolas de Santa y Nepeña, la cobertura celular se degrada con frecuencia. Se debe ratificar que el sistema no bloquee las paradas realizadas offline, permitiendo que la liquidación final en planta se realice con los datos consolidados al reingresar a la red Wi-Fi de la sede.

---

### 7.4 Puntos Críticos a Validar con la Administración y Auditoría
1. **Impacto Financiero de la Liquidación en Gaveta:**
   - *Supuesto Arquitectónico:* El efectivo rendido por el chofer se acredita matemáticamente en la gaveta teórica de caja de forma automática al confirmar la liquidación en Despacho.
   - *Punto Crítico a Validar:* En términos de control de seguridad física interna, si el supervisor liquida la ruta en la oficina de logística pero el dinero tarda 15 minutos en llegar físicamente a la gaveta blindada de caja, existe una ventana de vulnerabilidad. Se debe validar si se requiere un acuse de recibo físico o botón de "Efectivo Recibido en Mano" por parte del cajero antes de que el dinero figure en el balance de arqueo.
2. **Política de Fianza Comercial y Bloqueo de Envases:**
   - *Supuesto:* El sistema bloquea automáticamente la entrega de bidones en préstamo a clientes B2B que superen su cupo de custodia, exigiendo fianza de S/ 25.00 por envase.
   - *Punto Crítico a Validar:* Confirmar con gerencia si existen clientes corporativos clave (ej. instituciones públicas, comisarías, colegios o grandes plantas conserveras) a quienes se deba exceptuar de este bloqueo mediante un parámetro de "Crédito de Envases de Confianza" configurable en `/planta/configuracion`.

---

## 8. Resumen de Cumplimiento de Reglas de Calidad y Restricciones de Lista Negra

| Criterio de Control | Estado de Cumplimiento | Evidencia Técnica en este Documento |
| :--- | :---: | :--- |
| **Tarea sobre resumen** | **CUMPLIDO** | Las colas de validación, tablas de despacho y formularios de conteo físico dominan visualmente cada pantalla; los KPIs se relegan a franjas secundarias compactas. |
| **Acción Primaria Única** | **CUMPLIDO** | Sección 4 asigna de forma estricta 1 solo botón primario en `bg-sky-700 text-white` por pantalla. Secundarias en `border-slate-200`. |
| **Cero Tarjetas Anidadas** | **CUMPLIDO** | Prohibido terminantemente tarjetas dentro de tarjetas. Los contadores se estructuran mediante cuadrículas planas continuas `grid-cols-4 gap-px bg-slate-200` sobre `bg-white`. |
| **Radio Universal 8px** | **CUMPLIDO** | Todos los contenedores, botones, modales y tablas utilizan uniformemente `rounded-lg`. |
| **Cero Emojis como Iconos** | **CUMPLIDO** | Se especifica el uso exclusivo de componentes SVG de Lucide React (`Fuel`, `Zap`, `Boxes`, `Truck`, `WalletCards`, `Search`, etc.). |
| **Números Tabulares en Sans** | **CUMPLIDO** | Se prohíbe `font-mono` para dinero; toda cifra se especifica con `font-sans tabular-nums font-semibold text-right`. |
| **Paleta Restringida** | **CUMPLIDO** | Base neutra Slate (`slate-50` a `slate-900`) + único color de marca Sky-700 (`#0369a1`). Esmeralda, ámbar y rosa exclusivos para estado semántico. |
| **Cero Degradados en UI y Gráficas** | **CUMPLIDO** | Recharts configurado con colores sólidos y semitransparencias planas (`fillOpacity={0.12}`). Prohibido `linearGradient`. |
| **Accesibilidad WCAG 2.1 AA** | **CUMPLIDO** | Contrastes $\ge 4.5:1$ en texto y $\ge 3:1$ en controles; navegación por teclado con foco visible `ring-2 ring-sky-700` y áreas clicables $\ge 32\text{px}$. |

---
*Fin de la Especificación de Arquitectura de Flujos y Estructura (docs/02-flujos-y-estructura.md) — StarLife S.A.C.*
