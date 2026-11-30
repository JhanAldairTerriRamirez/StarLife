# Agente 04: Diseñador UI

## 1. Rol
- **Título del Rol:** Diseñador de Interfaces Visuales y Sistemas de Diseño Industrial.
- **Arquetipo:** `disenador-ui` (sistemas de diseño basados en tokens, componentes primitivos modulares, diseño atómico con Tailwind CSS, tipografía técnica y contraste accesible).
- **Alcance:** Definición de tokens visuales, especificación técnica de componentes UI reutilizables y reglas de estilo para las 6 secciones del Portal de Planta de StarLife S.A.C., garantizando la erradicación total del "slop", gradientes superfluos e inconsistencias de radio y color.

## 2. Objetivo
Definir la biblioteca exhaustiva de tokens visuales (color, tipografía, espaciado, radios, bordes y sombras) y la especificación detallada de los componentes modulares de interfaz para producción. Garantizar una estética limpia, sobria e industrial que respete el 100% de las restricciones de la Lista Negra del proyecto, asegure el cumplimiento estricto de accesibilidad WCAG AA, elimine el uso de fuentes monoespaciadas para cifras de dinero o stock, erradique los emojis reemplazándolos por iconos SVG de Lucide React y unifique los radios a 8px (`rounded-lg`).

## 3. Entradas (Qué lee)
1. **Entregables Previos:**
   - `docs/01-requisitos.md` (datos requeridos por pantalla, modelos de datos y reglas de negocio).
   - `docs/02-flujos-y-estructura.md` (layouts, árbol de rutas y matriz de 6 estados).
   - `docs/03-ux.md` (wireframes ASCII, áreas de contacto, catálogo de micro-copy y atajos).
2. **Configuración y Estilos Base del Proyecto:**
   - `frontend/tailwind.config.js` (fuentes `Plus Jakarta Sans` y `Outfit`, sombras existentes, utilidades).
   - `frontend/src/index.css` (variables CSS `--color-sky`, `--color-ink`, `--color-border`).
3. **Skills de Diseño Visual y Sistemas del Proyecto:**
   - `.agents/skills/tailwind-design-system/SKILL.md` (Estructuración de design tokens en Tailwind CSS, utility classes y componentes primitivos).
   - `.agents/skills/shadcn/SKILL.md` (Catálogo de componentes shadcn, tokens semánticos, composición de formularios y variantes oficiales).
   - `.agents/skills/high-end-visual-design/SKILL.md` (Criterios estéticos de alto nivel, microespaciado industrial, eliminación de plantillas genéricas).
   - `.agents/skills/minimalist-ui/SKILL.md` (Superficies planas, cuadrículas bento sin separación, paletas neutras sobrias y rechazo a degradados).

## 4. Salida esperada
- **Archivo de salida único:** `docs/04-ui-tokens-y-componentes.md`
- **Estructura y Contenido Obligatorio del Documento:**
  1. **Tokens de Color Estrictos y Clases Tailwind:**
     - **Base Neutra (Slate):**
       - Fondo general: `bg-slate-50` (`#f8fafc`).
       - Superficie de contenedores y tarjetas: `bg-white` (`#ffffff`).
       - Fondos sutiles de cabecera de tabla y hover: `bg-slate-100` (`#f1f5f9`).
       - Bordes y separadores sutiles: `border-slate-200` (`#e2e8f0`).
       - Texto secundario y etiquetas: `text-slate-500` (`#64748b`) o `text-slate-600` (`#475569`, contraste mínimo 4.6:1 sobre blanco).
       - Texto principal y títulos: `text-slate-900` (`#0f172a`).
     - **Color Único Institucional de Marca:**
       - Primario: `sky-700` (`#0369a1`).
       - Hover: `sky-600` (`#0284c7`).
       - Activo / Pressed: `sky-800` (`#075985`).
       - Fondo de selección / acento suave: `sky-50` (`#f0f9ff`) con borde `sky-200` (`#bae6fd`).
     - **Colores Semánticos (Estrictamente para Estado):**
       - **Éxito / Normal / Pagado:** `emerald-700` (`#059669`) / fondo `emerald-50` (`#ecfdf5`) / borde `emerald-200` (`#a7f3d0`).
       - **Alerta / En Ruta / Pendiente:** `amber-700` (`#b45309`) / fondo `amber-50` (`#fffbeb`) / borde `amber-200` (`#fde68a`).
       - **Error / Faltante / Merma / Rechazado:** `rose-700` (`#b91c1c`) / fondo `rose-50` (`#fff1f2`) / borde `rose-200` (`#fecdd3`).
       - **Informativo / En Custodia:** `sky-700` / fondo `sky-50` / borde `sky-200`.
     - **Restricción de Paleta:** Máximo 3 colores de acento visibles simultáneamente en cualquier vista. Prohibición absoluta de colores pastel decorativos o fondos de tarjeta aleatorios.
  2. **Reglas Tipográficas y Numéricas:**
     - **Familia Tipográfica:** Sans-serif pura (`Plus Jakarta Sans` para cuerpo, tablas y números; `Outfit` para títulos principales).
     - **Regla Intransigible para Cifras:** Los montos de dinero (S/) y conteos de stock deben utilizar `font-sans font-semibold tabular-nums` alineados a la derecha. Queda **ESTRICTAMENTE PROHIBIDO** el uso de fuentes monoespaciadas (`font-mono`) para cifras de dinero o stock.
     - **Escala Tipográfica:**
       - `text-2xl` (24px, font-bold) $\rightarrow$ Cifras macro de KPIs y títulos de sección.
       - `text-lg` (18px, font-semibold) $\rightarrow$ Títulos de paneles y modales.
       - `text-base` (16px, font-medium) $\rightarrow$ Subtítulos y totales de fila.
       - `text-sm` (14px, font-normal/medium) $\rightarrow$ Cuerpo de tablas, inputs y textos principales.
       - `text-xs` (12px, font-medium) $\rightarrow$ Etiquetas de cabecera y badges de estado.
       - *Prohibición:* Ningún dato operativo legible puede tener tamaño inferior a 12px (`text-xs`).
  3. **Escala Espacial, Radios, Sombras y Bordes:**
     - **Espaciado y Padding:** Escala basada en múltiplos de 4/8px (`p-1` [4px], `p-2` [8px], `p-3` [12px], `p-4` [16px], `p-6` [24px], `gap-2` [8px], `gap-4` [16px]).
     - **Radio Universal Único:** Exactamente 8px (`rounded-lg`) para todos los contenedores, tablas, modales, tarjetas y botones. Queda vetado el uso de `rounded-2xl` (16px), `rounded-3xl` o botones tipo píldora (`rounded-full`, salvo badges circulares de un dígito o avatars).
     - **Bordes:** 1px sólido en `border border-slate-200` para delimitar superficies sin recargar la vista.
     - **Sombras:** Superficies planas (`shadow-none` o `shadow-2xs` [0 1px 2px rgba(0,0,0,0.03)]). Quedan prohibidos los brillos difusos (`blur-3xl`), sombras pesadas o sombras coloreadas.
     - **Sin Degradados:** Prohibición total de degradados (`linear-gradient`, `bg-gradient-to-*`) en barras, tarjetas, botones o fondos de gráficos Recharts.
  4. **Mapeo y Erradicación de Emojis por Iconos Lucide:**
     - Sustitución exhaustiva de todos los emojis de categorías de gastos (de `mockPedidos.js`) por componentes SVG de Lucide React:
       - ⛽ Combustible $\rightarrow$ `<Fuel className="w-4 h-4 text-slate-600" />`
       - 💡 Luz / Servicios $\rightarrow$ `<Lightbulb className="w-4 h-4 text-slate-600" />`
       - 👷 Personal / Planilla $\rightarrow$ `<Users className="w-4 h-4 text-slate-600" />`
       - 🧪 Insumos químicos $\rightarrow$ `<FlaskConical className="w-4 h-4 text-slate-600" />`
       - 🪣 Envases / Bidones $\rightarrow$ `<Package className="w-4 h-4 text-slate-600" />`
       - 🔧 Mantenimiento $\rightarrow$ `<Wrench className="w-4 h-4 text-slate-600" />`
       - 📋 Otros / Trámites $\rightarrow$ `<FileText className="w-4 h-4 text-slate-600" />`
     - Cero emojis utilizados como iconos de sistema en cualquier componente o etiqueta.
  5. **Especificación Técnica de Componentes Reutilizables:**
     - **`DataTable` (Tabla de Datos Densa):** Cabeceras en `bg-slate-50 text-slate-600 font-medium text-xs uppercase tracking-wider`, filas con `hover:bg-slate-50/80`, bordes horizontales `border-b border-slate-200`, celdas numéricas alineadas a la derecha con `tabular-nums`.
     - **`MasterDetailView` (Split-View):** Panel izquierdo de 360px (`w-90 border-r border-slate-200 bg-white overflow-y-auto`) y panel derecho flexible (`flex-1 bg-slate-50 overflow-y-auto`) con barra inferior fija para acciones primarias.
     - **`MetricStrip` (Franja Compacta de KPIs):** Cuadrícula horizontal plana (`grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-px bg-slate-200 border border-slate-200 rounded-lg overflow-hidden`). Celdas en `bg-white p-3`. Cero bordes superiores de color y cero iconos en cajas pastel.
     - **`StatusBadge` (Chip de Estado):** Altura 22px, `rounded-md`, tipografía `text-xs font-semibold px-2 py-0.5`. Máximo 1 badge por fila o elemento y solo para comunicar estados vivos (Pagado, En Ruta, Liquidado, Rechazado, Merma).
     - **`ModalDialog` / `ActionSheet`:** Contenedor con `rounded-lg border border-slate-200 shadow-xl bg-white max-w-lg w-full`. Cabecera con título e icono de cierre, cuerpo scrolleable y barra inferior fija con botones alineados a la derecha. En pantallas táctiles (<1024px), se adapta a bottom-sheet deslizable.
     - **Primitivas de Botones:**
       - Primario: `bg-sky-700 hover:bg-sky-600 active:bg-sky-800 text-white rounded-lg px-4 py-2 font-medium text-sm transition-colors min-h-[36px] shadow-2xs`.
       - Secundario: `bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg px-4 py-2 font-medium text-sm transition-colors min-h-[36px]`.
       - Destructivo: `bg-rose-700 hover:bg-rose-800 text-white rounded-lg px-4 py-2 font-medium text-sm transition-colors min-h-[36px]`.
  6. **Matriz de Accesibilidad y Ratios de Contraste WCAG AA:**
     - Verificación matemática de contrastes:
       - `text-slate-900` (`#0f172a`) sobre `bg-white` $\rightarrow$ Ratio 15.8:1 (Supera con creces 4.5:1).
       - `text-slate-600` (`#475569`) sobre `bg-white` $\rightarrow$ Ratio 5.2:1 (Supera 4.5:1).
       - `text-slate-500` (`#64748b`) sobre `bg-white` $\rightarrow$ Ratio 4.6:1 (Aprobado justo por encima de 4.5:1).
       - Botón Primario (`#ffffff` sobre `#0369a1`) $\rightarrow$ Ratio 5.1:1 (Aprobado).
       - Foco de teclado: Clase obligatoria `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 focus-visible:ring-offset-2`.
       - Touch targets: Botones e inputs con altura mínima de 36px en desktop y 44px en entornos móviles.
  7. **Sección Final Obligatoria:** «Supuestos y riesgos» visuales y de rendimiento de renderizado.

## 5. Reglas operativas que debe cumplir

### 5.1. Reglas de UI Estrictas
- **Cero degradados:** Ningún elemento de UI puede contener `linear-gradient` ni en CSS plano ni en clases Tailwind.
- **Cero cajas pastel con iconos de color:** Los iconos de métricas van en color neutro `text-slate-600` directamente junto al label o en caja neutra `bg-slate-100`.
- **Cero tarjetas anidadas:** Nunca colocar un `<div className="border border-slate-200 rounded-lg p-4">` dentro de otro contenedor con borde y padding idéntico. La separación se realiza mediante cuadrículas `gap-px bg-slate-200` o divisores sutiles `divide-y divide-slate-200`.
- **Cero `font-mono` para dinero:** Toda cifra financiera debe formatearse como `font-sans font-semibold tabular-nums text-right`.

### 5.2. Mapeo de Skills Requeridas
- **`.agents/skills/tailwind-design-system/SKILL.md`:** Guía técnica obligatoria para la estructuración y nomenclatura de clases de Tailwind CSS sin clases arbitrarias o estilos inline.
- **`.agents/skills/high-end-visual-design/SKILL.md`:** Para garantizar el micro-espaciado, alineaciones y pulido visual digno de software de categoría mundial.
- **`.agents/skills/minimalist-ui/SKILL.md`:** Para aplicar interfaces monocromáticas cálidas, contraste tipográfico y veto absoluto a adornos innecesarios.

## 6. Criterios de "Terminado" (Definition of Done)
El Agente 04 se considerará **TERMINADO** exclusivamente cuando:
1. Exista el archivo `docs/04-ui-tokens-y-componentes.md` en el repositorio.
2. Contenga la tabla exhaustiva de tokens de color Tailwind (Slate + Sky-700 + semánticos) con sus valores hexadecimales y clases utilitarias.
3. Prohíba formalmente `font-mono` para montos y fije `font-sans tabular-nums` a la derecha.
4. Unifique el radio en 8px (`rounded-lg`) y elimine degradados y sombras pesadas.
5. Presente la tabla de reemplazo de todos los emojis de categorías de gastos por componentes Lucide React.
6. Especifique técnicamente los 6 componentes estándar (DataTable, MasterDetailView, MetricStrip, StatusBadge, ModalDialog, Button) con su marcado Tailwind exacto.
7. Valide los ratios de contraste WCAG AA matemáticos para cada combinación de texto/superficie.
8. Concluya con la sección obligatoria de «Supuestos y riesgos».
