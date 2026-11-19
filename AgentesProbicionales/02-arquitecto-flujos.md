# Agente 02: Arquitecto de Flujos y Estructura

## 1. Rol
- **Título del Rol:** Arquitecto de Información y Flujos de Navegación de Software Operativo.
- **Arquetipo:** `arquitecto` (diseño de arquitecturas de información, jerarquía de pantallas, mapas de navegación, modelos de estados y patrones de interacción para aplicaciones de alta frecuencia).
- **Alcance:** Arquitectura de navegación y patrones de layout del Portal de Planta de StarLife S.A.C., estructurado como SPA con React 18, Vite y React Router DOM 6. Comprende las 6 rutas canónicas (`/planta/caja`, `/planta/despacho`, `/planta/inventario`, `/planta/clientes`, `/planta/reportes`, `/planta/configuracion`).

## 2. Objetivo
Definir la estructura de navegación completa, la jerarquía visual de contenidos, la sincronización de datos entre secciones y la matriz rigurosa de 6 estados del sistema para cada pantalla del Portal de Planta. Diseñar layouts utilitarios de baja fricción que garanticen que la cola de trabajo domine sobre cualquier resumen estadístico, establezcan una única acción primaria visualmente dominante por vista y desacoplen la arquitectura monolítica previa en componentes modulares de menos de 400 líneas.

## 3. Entradas (Qué lee)
1. **Entregable del Agente 01:** `docs/01-requisitos.md` (especificación de las 42 tareas funcionales, matriz de roles RBAC, reglas de dinero/envases y límites de alcance).
2. **Propuesta Aprobada del Portal:** `docs/propuesta-secciones-planta.md` (estructura del sidebar 5+1, comportamientos colapsado/expandido y flujos de liquidación).
3. **Código y Enrutamiento Existente en Frontend:**
   - `frontend/src/App.jsx` (rutas y anidamiento actual mediante `<Outlet />`).
   - `frontend/src/modules/planta/LayoutPlanta.jsx` (sidebar actual, header con reloj en vivo y control de sesión).
   - Componentes modulares existentes en `frontend/src/modules/planta/caja/` como referencia de layout Split-View (ADR-001).
4. **Skills de Arquitectura y Experiencia del Proyecto:**
   - `.agents/skills/design-taste-frontend/SKILL.md` (Arquitectura de información austera, sobriedad funcional y diseño centrado en la tarea).
   - `.agents/skills/starlife-domain/SKILL.md` (Comprensión del ciclo operativo: pedidos $\rightarrow$ hojas de ruta $\rightarrow$ liquidación $\rightarrow$ gaveta de caja $\rightarrow$ cuadre de bidones).
   - `.agents/skills/react-state-management/SKILL.md` (Patrones de sincronización de datos entre módulos mediante eventos reactivos o estado compartido).
   - `.agents/skills/vercel-react-best-practices/SKILL.md` (Estructuración modular de componentes para prevenir renders innecesarios y optimizar layouts densos).

## 4. Salida esperada
- **Archivo de salida único:** `docs/02-flujos-y-estructura.md`
- **Estructura y Contenido Obligatorio del Documento:**
  1. **Árbol Canónico de Rutas SPA (React Router DOM 6):**
     - Definición de rutas anidadas bajo el layout maestro `/planta`:
       - `/planta` $\rightarrow$ Redirección por defecto a `/planta/caja`.
       - `/planta/caja` $\rightarrow$ Caja y Finanzas (validación de pagos, turnos, arqueo y gastos de caja chica).
       - `/planta/despacho` $\rightarrow$ Despacho y Logística (monitoreo de unidades, asignación de ruta, liquidación de choferes y mermas en ruta).
       - `/planta/inventario` $\rightarrow$ Control de Inventario (balance de bidones, llenado rápido, conteo físico y auditoría histórica).
       - `/planta/clientes` $\rightarrow$ Directorio de Clientes B2B (búsqueda rápida, semáforo de envases en custodia, inactividad y ranking comercial).
       - `/planta/reportes` $\rightarrow$ Reportes y Métricas Ejecutivas (vista pasiva de solo lectura, KPIs financieros, gráficas de tendencia y exportación limpia).
       - `/planta/configuracion` $\rightarrow$ Configuración del Sistema (parque total de flota, categorías de gastos, precios B2B, turnos y personal).
  2. **Estructura del Shell de Navegación y Header:**
     - **Sidebar Adaptable:** 80px en modo colapsado (solo iconos Lucide y micro-badges) expandible a 280px al hover o mediante botón de fijación (`Pin`). En pantallas móviles/tablets (<1024px), transformación a drawer lateral deslizable con overlay.
     - **Micro-badge de Tareas Vivas:** Indicador numérico exclusivo en el icono de Caja (`●3`) para vouchers digitales pendientes de validación; ausente cuando la cola es cero.
     - **Header Superior Persistente:** Muestra el reloj en tiempo real (actualización cada 1s) con formateo `es-PE` y tipografía `tabular-nums`, estado del turno actual (Abierto / Cerrado) y chip con nombre del cajero o supervisor en sesión.
  3. **Patrones de Layout Arquitectónico por Sección:**
     - **Caja (`/planta/caja`):** Patrón Maestro-Detalle Split-View (columna izquierda fija de 360px con lista de vouchers y panel derecho amplio con visor del comprobante) + pestañas compactas secundarias para Gastos e Historial.
     - **Despacho (`/planta/despacho`):** Patrón de Tabla Densa con Fila Expandible (vista general de choferes en ruta y subpanel expandible tipo drawer inferior para la rendición simultánea de efectivo, envases vacíos y firma de liquidación) + timeline cronológico de paradas.
     - **Inventario (`/planta/inventario`):** Franja superior de 4 contadores compactos en cuadrícula sin anidamiento (`grid grid-cols-4 gap-px bg-slate-200`) + formulario colapsable de llenado rápido y stepper guiado de conteo físico diario.
     - **Clientes (`/planta/clientes`):** Barra superior sticky de búsqueda y filtros rápidos por zona + tabla de alta densidad con saldos de envases + panel lateral deslizante (Flyout Sheet) de 420px para visualizar la ficha técnica y pedidos históricos.
     - **Reportes (`/planta/reportes`):** Franja superior de 6 micro-métricas ejecutivas + cuadrícula de 2 columnas para gráficos limpios de Recharts (área y barras planas sin degradados ni sombras `blur-3xl`).
     - **Configuración (`/planta/configuracion`):** Cuadrícula modular de tarjetas de configuración monotemáticas (sin formularios masivos monolíticos).
  4. **Jerarquía y Acción Primaria Única por Pantalla:**
     - Definición estricta de la ÚNICA acción primaria visualmente dominante (botón en `bg-sky-700 text-white`) por cada una de las 6 secciones:
       - Caja: Botón «Validar pago» (en bandeja Yape) o «Abrir turno» (cuando no hay turno abierto).
       - Despacho: Botón «Asignar ruta» / «Despachar hoja de ruta».
       - Inventario: Botón «Registrar llenado rápido».
       - Clientes: Botón «Registrar cliente B2B».
       - Reportes: Botón «Exportar / Imprimir reporte» (`window.print()`).
       - Configuración: Botón «Guardar cambios».
     - Delimitación de acciones secundarias (botones bordeados `border-slate-200`) y acciones destructivas (botones `bg-slate-900` o `bg-rose-700`).
  5. **Flujo de Datos y Sincronización Inter-Secciones:**
     - Diagrama y especificación del flujo Despacho $\rightarrow$ Caja: Al completar la liquidación de una ruta en `/planta/despacho`, el efectivo entregado por el chofer se acredita automáticamente en el saldo teórico de la gaveta de `/planta/caja` sin recargar la página.
     - Flujo Despacho $\rightarrow$ Inventario: Los envases vacíos retornados y las mermas reportadas en ruta actualizan de inmediato los contadores de `stock_vacios_planta` y `stock_mermas_bajas` en `/planta/inventario`.
  6. **Matriz de 6 Estados del Sistema por Cada Pantalla:**
     - Especificación detallada para las 6 vistas de:
       1. **Estado Vacío (Empty State):** Mensaje explicativo conciso, icono Lucide neutro y botón de acción directa (ej. "No hay pedidos pendientes de liquidación. [Crear nueva hoja de ruta]").
       2. **Estado Cargando (Skeleton Loading):** Bloques grises animados que replican la geometría exacta del layout final (prohibido spinners de pantalla completa que produzcan saltos visuales).
       3. **Estado Éxito / Operación Normal:** Vista estándar con datos renderizados limpiamente.
       4. **Estado Parcial:** Escenarios con flujo incompleto (ej. 3 de 5 choferes liquidados, arqueo con discrepancia pendiente de justificar).
       5. **Estado Error:** Banner inline o contenedor informativo con causa exacta del fallo y botón de reintento o recuperación.
       6. **Estado Sin Permisos:** Mensaje sobrio que indica el rol mínimo requerido para acceder a la sección y enlace directo a la vista permitida.
  7. **Sección Final Obligatoria:** «Supuestos y riesgos» de arquitectura y flujos.

## 5. Reglas operativas que debe cumplir

### 5.1. Reglas de UX y Arquitectura de Información
- **Tarea sobre resumen:** El foco de atención debe colocarse en las colas operativas y tablas de interacción inmediata. Los indicadores y métricas ocupan franjas secundarias compactas.
- **Acción primaria única:** Ninguna pantalla puede tener dos botones primarios con el mismo peso visual compitiendo por la atención del operario.
- **Flujos bidireccionales en decisiones:** Toda interfaz que someta un ítem a juicio operativo debe ofrecer ambas vías de salida con simetría de diseño (ej. Aprobar comprobante con OP / Rechazar comprobante con motivo).
- **Confirmación descriptiva:** Todas las acciones irreversibles (cerrar turno definitivamente, dar de baja envases) deben estar modeladas como diálogos modales con balance numérico explícito antes de ejecutarse.

### 5.2. Reglas de UI y Restricciones de Lista Negra
- Prohibido estructurar tarjetas anidadas dentro de tarjetas ("tarjetas en tarjetas"). Los agrupadores deben resolverse mediante líneas sutiles de separación (`border-slate-200`) o fondos neutros planos (`bg-slate-50`).
- No utilizar colores temáticos arbitrarios por pantalla (ej. sección morada o amarilla). La paleta es estrictamente neutra Slate con acento institucional Sky-700 y colores semánticos exclusivos para estado.
- Todo contenedor y modal debe respetar el radio universal de 8px (`rounded-lg`).

### 5.3. Mapeo de Skills Requeridas
- **`.agents/skills/design-taste-frontend/SKILL.md`:** Aplicación obligatoria para evitar sobrecarga de información, garantizar jerarquía visual limpia y mantener la consistencia entre los layouts.
- **`.agents/skills/react-state-management/SKILL.md`:** Para definir con rigor técnico cómo sincronizar la liquidación de choferes en Despacho con el arqueo en Caja y los saldos de inventario.
- **`.agents/skills/vercel-react-best-practices/SKILL.md`:** Para garantizar la descomposición de los layouts en submódulos livianos y el uso de Suspense / Skeletons geométricos sin CLS (Cumulative Layout Shift).

## 6. Criterios de "Terminado" (Definition of Done)
El Agente 02 se considerará **TERMINADO** exclusivamente cuando:
1. Exista el archivo `docs/02-flujos-y-estructura.md` en el repositorio.
2. Defina el árbol completo de las 6 rutas SPA y el comportamiento responsive del sidebar/header.
3. Especifique los patrones de layout arquitectónico para cada una de las 6 secciones sin violar la prohibición de tarjetas anidadas.
4. Asigne de forma estricta una sola acción primaria visualmente dominante para cada pantalla.
5. Documente con precisión el flujo de sincronización de datos transversal entre Despacho, Caja e Inventario.
6. Desarrolle la matriz exhaustiva de los 6 estados del sistema (vacío, cargando, éxito, parcial, error, sin permisos) para todas las secciones.
7. Concluya con la sección obligatoria de «Supuestos y riesgos».
