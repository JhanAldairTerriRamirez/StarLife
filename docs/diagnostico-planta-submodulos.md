# Diagnóstico Técnico y Operativo de Submódulos: StarLife Planta 360°

**Fecha de Auditoría:** 20 de Noviembre de 2026  
**Entorno de Ejecución:** `http://localhost:5173/planta` (Vite 5.4.11 + React 18.3.1 SPA)  
**Alcance:** 28 archivos fuente en `frontend/src/modules/planta/` distribuidos en 6 submódulos operativos y primitivas compartidas de UI en `frontend/src/components/ui/`.  
**Metodología:** Auditoría de inspección estática de código fuente, análisis de ciclo de vida reactivo, verificación contra especificaciones formales de dominio (`starlife-domain`) y telemetría empírica en navegador Chromium vía DevTools y Playwright-core.  
**Restricción de Integridad:** Auditoría estrictamente no destructiva (cero modificaciones sobre archivos de código en `frontend/` y `backend/`).

---

## 1. Submódulo 1: Caja y Finanzas (`/planta/caja`)

### 1.1 Mapeo de Archivos y Componentes
- `frontend/src/modules/planta/caja/CajaPlantaView.jsx` (Vista raíz del submódulo, gestión de pestañas y modales)
- `frontend/src/modules/planta/caja/hooks/useCajaPlanta.js` (Lógica de estado de caja, sincronización, cálculos de efectivo en gaveta y cierre de turno)
- `frontend/src/modules/planta/caja/components/BandejaValidacionYape.jsx` (Bandeja de comprobantes digitales, split-view y atajos de teclado)
- `frontend/src/modules/planta/caja/components/LiquidacionChoferesTab.jsx` (Tabla de rendición de cuentas de choferes en caja)
- `frontend/src/modules/planta/caja/components/GastosCajaChicaTab.jsx` (Historial y registro de egresos operativos menores)
- `frontend/src/modules/planta/caja/components/HistorialMovimientosTab.jsx` (Bitácora consolidada de ingresos y egresos de caja)
- `frontend/src/modules/planta/caja/components/ModalArqueoCierre.jsx` (Modal de arqueo físico por denominaciones de billetes y monedas BCRP)
- `frontend/src/modules/planta/caja/components/ModalAperturaTurno.jsx` (Modal de fondo base de sencillo inicial)
- `frontend/src/modules/planta/caja/components/ModalGastoOperativo.jsx` (Modal de registro de egreso con selección de categoría)
- `frontend/src/modules/planta/caja/__tests__/break_ui_stress.test.mjs` (Suite de pruebas de estrés headless de la vista)

---

### 1.2 Arquitectura de Código y Lógica de Negocio

#### 1.2.1 Validación de Pagos Digitales (Yape / Plin / Transferencias)
La bandeja de validación digital (`BandejaValidacionYape.jsx`) permite al cajero cotejar el voucher cargado por el cliente o preventista contra los datos del pedido en una interfaz de doble panel.

**Hallazgos Críticos en Código:**
1. **Generación de Código Ficticio Aleatorio (`BandejaValidacionYape.jsx:109-110` y `useCajaPlanta.js:219-220`):**
   ```javascript
   const opFinal = codigoOperacionInput.trim() || `OP-${Math.floor(100000 + Math.random() * 900000)}`;
   onValidarPago(pedidoSeleccionado.id || pedidoSeleccionado.codigo, opFinal);
   ```
   Si el cajero deja el campo de código de operación en blanco y presiona `Enter` o hace clic en "[A] Validar pago", el sistema genera automáticamente una cadena ficticia `OP-XXXXXX` con `Math.random()`. El pedido pasa inmediatamente a estado `"Cancelado"` (pagado) y se habilita el despacho del camión.
   *Incumplimiento de Dominio:* Viola la Regla RF-02 y la Regla Cardinal 2 del diccionario (`DICCIONARIO:889`), que exigen unicidad estricta y código bancario real de al menos 6 dígitos.
2. **Cero Verificación de Monto del Voucher:**
   El código no compara si el monto transferido en el comprobante coincide con el total del pedido (`pedido.total`). Un voucher por S/ 0.10 puede ser validado para liberar un pedido mayorista de S/ 1,200.00.
3. **Cero Verificación de Unicidad:**
   No se ejecuta ninguna consulta en el historial de pedidos para verificar si el código de operación ingresado ya fue utilizado previamente en otro pedido del mismo día.

#### 1.2.2 Ciclo de Vida de Turno y Arqueo de Cierre (`ModalArqueoCierre.jsx`)
El arqueo compara el saldo teórico calculado por el sistema contra el conteo físico de 11 denominaciones del BCRP (billetes de S/ 200, 100, 50, 20, 10; monedas de S/ 5, 2, 1, 0.50, 0.20, 0.10).

**Hallazgos en Código:**
1. **Asimetría en la Justificación de Descuadre (`ModalArqueoCierre.jsx:291`):**
   ```javascript
   required={diferencia < 0}
   ```
   La justificación en el área de texto solo es exigida cuando existe faltante ($\Delta < 0$). Si hay sobrante ($\Delta > 0$), el campo es opcional.
   *Incumplimiento de Dominio:* La Regla RF-08 exige justificación obligatoria ($\ge 15$ caracteres) ante cualquier descuadre absoluto $\ge \text{S/ } 0.01$.
2. **Omisión de Alerta por Choferes en Ruta:**
   El modal no recibe la lista de choferes ni verifica si existen unidades en estado `'EN_RUTA'`. El cajero puede cerrar el turno mientras hay vehículos en calle con dinero pendiente de liquidar.
3. **Truncamiento Ficticio de Gaveta en `useCajaPlanta.js:168-171`:**
   ```javascript
   const efectivoEnGaveta = useMemo(() => {
       const apertura = Number(turno.montoApertura) || 0;
       return Math.max(0, apertura + efectivoChoferesLiquidados - totalGastosTurno);
   }, [turno.montoApertura, efectivoChoferesLiquidados, totalGastosTurno]);
   ```
   Si los egresos de caja chica superan el efectivo disponible, `Math.max(0, ...)` enmascara el saldo deudor físico fijándolo en 0.00.

#### 1.2.3 Desconexión de Eventos con Despacho
En `useCajaPlanta.js:107-120`, el hook se suscribe a `starlife_pedidos_updated`, `starlife_gastos_updated` y `storage`. Sin embargo, cuando una ruta es liquidada en `DespachoPage.jsx:155`, se dispara el evento `starlife_caja_updated`. Dado que `useCajaPlanta` no escucha dicho evento, la liquidación en despacho no incrementa el efectivo en gaveta en tiempo real.

---

### 1.3 Telemetría en Navegador y Hallazgos de UI en Vivo

| Métrica / Control | Medición Empírica | Especificación Estándar | Estado |
|---|---|---|---|
| Botón "Registrar egreso" | 148.5px × 36px | Mínimo 44px × 44px (WCAG 2.5.5) | Incumple (< 44px) |
| Botón "Cerrar turno" | 120.6px × 36px | Mínimo 44px × 44px | Incumple (< 44px) |
| Pestañas Submódulo ("Pendientes", "Validados") | 219.8px × 28px | Mínimo 44px × 44px | Incumple (28px alto) |
| Campo Buscar pedidos | 447.5px × 30px | Mínimo 44px × 44px | Incumple (30px alto) |
| Campo Código Operación | 361.8px × 40px | Mínimo 44px × 44px | Incumple (40px alto) |
| Botón "[A] Validar pago" | 161.6px × 40px | Mínimo 44px × 44px | Incumple (40px alto) |
| Botón "[R] Rechazar" | 98.1px × 40px | Mínimo 44px × 44px | Incumple (40px alto) |
| 11 Inputs denominación en `ModalArqueoCierre` | 72px × 32px | Mínimo 44px × 44px | Incumple (32px alto) |
| Trampa de foco (Focus Trap) en `ModalArqueoCierre` | Fuga continua de foco al fondo tras 15 tabs | Confinamiento cíclico (WCAG 2.1.2) | Ausente |
| Cierre con tecla Escape en modales de caja | 100% de éxito | Escape dismiss | Cumple |
| Inversión de Atajos `[A]` y `[R]` en Yape | Autofocus en input bloquea atajos | Atajos funcionales directos | Fallo de Usabilidad |
| Churn de Event Listeners de Teclado | Re-suscripción en cada pulsación | Listener estable sin dependencias | Degradación de memoria |

---

## 2. Submódulo 2: Despacho y Rutas (`/planta/despacho`)

### 2.1 Mapeo de Archivos y Componentes
- `frontend/src/modules/planta/despacho/DespachoPage.jsx` (Gestión central de hojas de ruta, despacho vehicular y métricas)
- `frontend/src/modules/planta/despacho/components/DespachoMetricsStrip.jsx` (Franja de KPIs: Hojas de ruta activas, bidones despachados, efectividad de entrega, pendiente de recaudar)
- `frontend/src/modules/planta/despacho/components/ModalNuevaRuta.jsx` (Modal de asignación de chofer, unidad vehicular y carga inicial de bidones)
- `frontend/src/modules/planta/despacho/components/SubpanelLiquidacionRuta.jsx` (Panel desplegable por ruta para liquidar efectivo, envases vacíos y mermas)

---

### 2.2 Arquitectura de Código y Lógica de Negocio

#### 2.2.1 Tarifario Comercial Hardcodeado a S/ 8.00 vs S/ 12.00 Oficial
En `DespachoPage.jsx:117`, el cálculo de efectivo a recaudar por chofer se define como:
```javascript
efectivoRecaudar: datos.bidonesCargados * 8, // S/ 8 por recarga
```
Contrastado con el catálogo formal de base de datos (`backend/seeds.sql:69` y `backend/database.sql:112`):
```sql
('BID-20L-PUR', 'Bidón 20L Agua Purificada StarLife', '...', 12.00, true, true)
```
*Impacto:* Existe un desfase de S/ 4.00 por bidón (33.3% de pérdida monetaria en la expectativa de cobro). Para un camión estándar de 120 bidones, el sistema espera S/ 960.00 en lugar de los S/ 1,440.00 oficiales de la lista de precios B2B mayorista.

#### 2.2.2 Desbordamiento de Capacidad Vehicular (`ModalNuevaRuta.jsx:73-76, 98-105`)
El modal ofrece tres unidades de transporte con diferentes capacidades físicas:
1. `Camioneta Toyota Hilux H2B-814`: Capacidad 120 unidades.
2. `Furgón Hyundai H-100 T4K-921`: Capacidad 120 unidades.
3. `Moto Furgón Wanxin M-01`: Capacidad 20 unidades.

Sin embargo, el input de cantidad de bidones fija estáticamente `max="120"` sin importar el vehículo seleccionado:
```javascript
<input
    id="bidones-cargados"
    type="number"
    min="1"
    max="120"
    value={bidonesCargados}
    ...
/>
```
*Impacto:* El operador puede asignar 120 bidones a la moto furgón Wanxin (2,400 kg de carga en un vehículo con chasis para 400 kg), sin que el sistema bloquee el formulario.

#### 2.2.3 Liquidación de Rutas con Paradas Incompletas (`SubpanelLiquidacionRuta.jsx:192-200`)
El botón "Liquidar ruta" permite cerrar la hoja de ruta sin validar el estado de las paradas individuales. En el dataset inicial, la ruta HR-1 cuenta con paradas no entregadas (`completada: false`, ej. `#SL-1046` y `#SL-1049`), las cuales quedan en un limbo operativo si se liquida la ruta.
Asimismo, las mermas se capturan en un input numérico plano sin tipificación de la rotura (`chk_falla_rotura`).

---

### 2.3 Telemetría en Navegador y Hallazgos de UI en Vivo

| Métrica / Control | Medición Empírica | Especificación Estándar | Estado |
|---|---|---|---|
| Botón "Asignar nueva ruta" | 175.5px × 36px | Mínimo 44px × 44px | Incumple (36px alto) |
| Filtros de estado de ruta ("Todos", "En Ruta", "Liquidadas") | 77.1px × 28px, 82.2px × 28px | Mínimo 44px × 44px | Incumple (28px alto) |
| Botón chevron expandir fila | 24px × 24px | Mínimo 44px × 44px | Incumple severamente (24px) |
| Botón descargar manifiesto de ruta | 28px × 28px | Mínimo 44px × 44px | Incumple (28px) |
| Inputs de liquidación (efectivo, vacíos) | 112px × 32px, 80px × 32px | Mínimo 44px × 44px | Incumple (32px alto) |
| Botón acción "Liquidar ruta" | 317.3px × 36px | Mínimo 44px × 44px | Incumple (36px alto) |
| Controles < 44px en Submódulo Despacho | 17 de 31 elementos medidos (54.8%) | 0% elementos < 44px | Incumple |
| Focus Trap en `ModalNuevaRuta` | Fuga de tabulador al fondo | Confinamiento cíclico | Ausente |

---

## 3. Submódulo 3: Inventario y Llenado (`/planta/inventario`)

### 3.1 Mapeo de Archivos y Componentes
- `frontend/src/modules/planta/inventario/InventarioPage.jsx` (Centro de control de inventario, sincronización de stock y eventos)
- `frontend/src/modules/planta/inventario/components/BalanceMetricStrip.jsx` (Franja de balance patrimonial de 4 recipientes e indicador de descuadre)
- `frontend/src/modules/planta/inventario/components/ModalLlenadoRapido.jsx` (Modal de registro rápido de lote de producción envasado)
- `frontend/src/modules/planta/inventario/components/ModalCuadreDiarioStepper.jsx` (Asistente en pasos para arqueo físico diario de envases)
- `frontend/src/modules/planta/inventario/components/ModalRegistroMerma.jsx` (Modal de declaración de rotura y baja técnica)
- `frontend/src/modules/planta/inventario/components/TablaHistorialInventario.jsx` (Bitácora inmutable de movimientos de almacén)

---

### 3.2 Arquitectura de Código y Lógica de Negocio

#### 3.2.1 Ruptura de la Ecuación de Conservación de Bidones de 20L
La regla suprema del negocio (`DICCIONARIO:737`) establece la invariabilidad del parque de bidones:
$$\text{Stock Llenos} + \text{Stock Vacíos} + \text{Stock Custodia} + \text{Stock Mermas} = \text{Total Parque Empresa}$$

**Evidencia de Ruptura en `InventarioPage.jsx:73-80`:**
```javascript
const handleDespacho = (e) => {
    const cant = e.detail?.bidonesDespachados || 0;
    if (cant > 0) {
        setStock((prev) => ({
            ...prev,
            llenos: Math.max(0, prev.llenos - cant)
            // NOTA: custodia no se incrementa aquí
        }));
    }
};
```
Al despachar una ruta de 40 bidones:
- `llenos` se reduce de 450 a 410.
- `custodia` se mantiene en 2,180.
- `totalParque` se mantiene en 3,000.
- La suma física cae a $410 + 320 + 2,180 + 50 = 2,960$ bidones.
- Inmediatamente, `BalanceMetricStrip.jsx` despliega una alerta visual roja de descuadre patrimonial de 40 bidones. Al retornar el chofer (`handleRetorno`), se descuentan los vacíos devueltos de `custodia` sin que esta haya sido incrementada previamente, agravando la distorsión matemática.

#### 3.2.2 Incompatibilidad con Restricciones `CHECK` de PostgreSQL en Mermas
En `ModalRegistroMerma.jsx:84-86, 100-103`:
```javascript
// Opciones en frontend:
origen: "planta" | "ruta" | "cliente"
tipo_falla: "Fisura o rotura por impacto" | "Pinchadura o fuga por base desgastada" | 
            "Contaminación química o hidrocarburos" | "Decoloración UV / Vencimiento vida útil"
```
Confrontado con `backend/database.sql:393-406`:
```sql
CONSTRAINT chk_origen_merma 
    CHECK (origen_merma IN ('Ruta Reparto', 'Lavado Planta', 'Llenado Producción', 'Almacén')),
CONSTRAINT chk_falla_rotura 
    CHECK (tipo_falla_rotura IN (
        'Fisura Cuerpo', 'Golpe Base', 'Rotura Boca/Asa', 
        'Contaminación Química/Olor', 'Desgaste Térmico/Luz'
    ))
```
*Impacto:* Al integrar el frontend con la base de datos real, el 100% de los envíos de mermas resultarán en error HTTP 500 por violación de restricciones `CHECK`.

#### 3.2.3 Discrepancia Dimensional del Parque de Envases
- `seeds.sql:88`: `total_parque_empresa = 69` (datos de desarrollo inicial).
- `DICCIONARIO:737`: *"StarLife posee un parque activo de exactamente 500 bidones"*.
- `InventarioPage.jsx:26`: `totalParque: 3000`.
Existe una discordancia no resuelta sobre la escala real de envases en producción.

---

### 3.3 Telemetría en Navegador y Hallazgos de UI en Vivo

| Métrica / Control | Medición Empírica | Especificación Estándar | Estado |
|---|---|---|---|
| Botones principales ("Declarar merma", "Cuadre diario", "Llenado rápido") | 145px × 36px, 131.5px × 36px, 140.3px × 36px | Mínimo 44px × 44px | Incumple (36px alto) |
| Botones preset en `ModalLlenadoRapido` (`+25`, `+50`, `+100`) | 40.1px × 22px, 47.3px × 22px | Mínimo 44px × 44px | Incumple severamente (22px) |
| Pasos navegables (pills) en `ModalCuadreDiarioStepper` | 32px × 32px | Mínimo 44px × 44px | Incumple (32px) |
| Inputs de conteo en stepper de inventario | 120px × 36px | Mínimo 44px × 44px | Incumple (36px alto) |
| Focus Trap en `ModalLlenadoRapido`, `CuadreDiario` y `RegistroMerma` | Foco escapa al fondo en los 3 modales | Confinamiento cíclico | Ausente en los 3 modales |
| Cierre con tecla Escape en modales de inventario | 100% de éxito | Escape dismiss | Cumple |

---

## 4. Submódulo 4: Cartera de Clientes B2B (`/planta/clientes`)

### 4.1 Mapeo de Archivos y Componentes
- `frontend/src/modules/planta/clientes/ClientesPage.jsx` (Directorio de clientes B2B, filtros por zona, estado y búsqueda)
- `frontend/src/modules/planta/clientes/components/ClientesMetricsStrip.jsx` (Franja de métricas: Clientes activos, envases en préstamo, alertas de cupo, tasa de retención)
- `frontend/src/modules/planta/clientes/components/FichaClienteFlyout.jsx` (Panel lateral tipo Drawer con historial de préstamos, devolución rápida y semáforo de cupo)
- `frontend/src/modules/planta/clientes/components/ModalNuevoCliente.jsx` (Modal de alta de nuevo cliente corporativo con RUC y cupo asignado)

---

### 4.2 Arquitectura de Código y Lógica de Negocio

#### 4.2.1 Inexistencia de Bloqueo o Cobro de Fianza ante Cupo Excedido
En `FichaClienteFlyout.jsx:112-115` y `ClientesPage.jsx:321-324`:
```javascript
<p className="text-slate-500 text-xs pt-1">
    {porcentaje >= 100 
        ? "El cliente alcanzó su cupo máximo. Requiere fianza en garantía para nuevos despachos." 
        : `Tiene disponible un margen de ${cupoMax - custodia} envases para nuevos pedidos.`
    }
</p>
```
*Incumplimiento de Dominio:* Aunque el sistema muestra la advertencia en rojo y calcula que clientes como "Restaurante Campomar" exceden su cupo (32/30 bidones), no existe ninguna restricción activa en el frontend que bloquee el registro de nuevas órdenes para dicho cliente ni se liquida automáticamente el cargo de S/ 25.00 por envase extra exigido por la regla RF-23 de `docs/01-requisitos.md`.

#### 4.2.2 Descuadre en Valor de Fianza de Envase (S/ 20.00 vs S/ 25.00)
En `ConfiguracionPage.jsx:25`, la fianza está configurada en `montoFianzaGarantia: 20.00`.
En `backend/seeds.sql:72` y `docs/01-requisitos.md:RF-38`, el costo de reposición del envase `ENV-20L-VACIO` es de S/ 25.00. La empresa pierde S/ 5.00 por cada envase extraviado que se liquide bajo la tarifa configurada en el frontend.

#### 4.2.3 Ausencia de Validación de Algoritmo RUC en `ModalNuevoCliente.jsx`
El formulario exige 11 dígitos numéricos (`pattern="[0-9]{11}"`), pero no implementa el algoritmo de validación de dígito verificador módulo 11 exigido por SUNAT, permitiendo registrar RUCs sintéticos inválidos (ej. `11111111111`).

---

### 4.3 Telemetría en Navegador y Hallazgos de UI en Vivo

| Métrica / Control | Medición Empírica | Especificación Estándar | Estado |
|---|---|---|---|
| Botón "Exportar CSV" | 130.5px × 36px | Mínimo 44px × 44px | Incumple (36px alto) |
| Botón "Nuevo cliente B2B" | 158.3px × 36px | Mínimo 44px × 44px | Incumple (36px alto) |
| Campo de búsqueda de clientes | 320px × 30px | Mínimo 44px × 44px | Incumple (30px alto) |
| Pestañas de filtrado ("Todos", "Alerta Cupo", "Inactivos") | 77.3px × 28px, 111px × 28px | Mínimo 44px × 44px | Incumple (28px alto) |
| Botón cerrar 'X' en `FichaClienteFlyout` | 32px × 32px | Mínimo 44px × 44px | Incumple (32px) |
| Controles de devolución rápida en Flyout | 32px alto | Mínimo 44px × 44px | Incumple (32px alto) |
| 7 Inputs en `ModalNuevoCliente` | 398px × 36px | Mínimo 44px × 44px | Incumple (36px alto) |
| Focus Trap en `ModalNuevoCliente` y `FichaClienteFlyout` | Permite tabular hacia la tabla de fondo | Confinamiento cíclico | Ausente |

---

## 5. Submódulo 5: Reportes y Métricas (`/planta/reportes`)

### 5.1 Mapeo de Archivos y Componentes
- `frontend/src/modules/planta/reportes/ReportesPage.jsx` (Tablero central de inteligencia de planta y filtros temporales)
- `frontend/src/modules/planta/reportes/components/ReportesMetricsStrip.jsx` (Franja de 6 tarjetas: Facturación neta, bidones vendidos, ticket promedio, total gastos, saldo neto, efectividad de entrega)
- `frontend/src/modules/planta/reportes/components/GraficoFacturacionPlano.jsx` (Gráfica de área/barras de ingresos diarios de producción)
- `frontend/src/modules/planta/reportes/components/DesgloseGastosPlano.jsx` (Distribución porcentual por categoría de egresos de caja chica)
- `frontend/src/modules/planta/reportes/components/TablaTopClientes.jsx` (Ranking de los 5 principales clientes por volumen y facturación)

---

### 5.2 Arquitectura de Código y Lógica de Negocio

#### 5.2.1 Desconexión Total del Selector de Período Temporal
En `ReportesPage.jsx:15, 31-41`:
```javascript
const [periodo, setPeriodo] = useState('MES'); // 'HOY' | 'SEMANA' | 'MES' | 'TODO'

const { facturacionTotal, totalBidones, ticketPromedio } = useMemo(() => {
    const pedidosEntregados = pedidos.filter((p) => p.estadoPago === 'Cancelado' || p.codigoOperacion);
    const facturacion = pedidosEntregados.reduce((acc, p) => acc + (Number(p.total) || 0), 0);
    const bidones = pedidosEntregados.reduce((acc, p) => acc + (Number(p.cantidad) || 0), 0);
    const ticket = pedidosEntregados.length > 0 ? facturacion / pedidosEntregados.length : 0;
    return { facturacionTotal: facturacion, totalBidones: bidones, ticketPromedio: ticket };
}, [pedidos]); // ¡periodo no figura en las dependencias ni en el filtrado!
```
*Impacto Operativo:* Al hacer clic en "Hoy", "7 días", "30 días" o "Este Mes", la interfaz permanece inmutable. El usuario asume que está analizando la facturación del día o del mes, cuando en realidad siempre visualiza el consolidado histórico acumulado de todos los pedidos registrados en `localStorage`.

#### 5.2.2 Clase Dinámica Purgada de Tailwind en `MetricStrip.jsx`
En `frontend/src/components/ui/MetricStrip.jsx:16`:
```javascript
<div className={`grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-${Math.min(metrics.length, 6)} gap-px`}>
```
- `ReportesMetricsStrip.jsx` suministra exactamente 6 métricas (`metrics.length === 6`).
- La clase resultante es `lg:grid-cols-6`.
- Al realizar el escaneo del código fuente, `lg:grid-cols-6` tiene **0 apariciones estáticas**.
- En `tailwind.config.js` no existe ninguna lista blanca (`safelist`).
*Impacto en Navegador en Vivo:* En pantallas de escritorio ($\ge 1024\text{px}$), el navegador no encuentra reglas CSS para `lg:grid-cols-6` y aplica el fallback `md:grid-cols-4`. La franja de 6 métricas se divide en una primera fila de 4 tarjetas y una segunda fila de 2 tarjetas huérfanas estiradas asimétricamente.

#### 5.2.3 Cálculos y Agrupamientos No Memoizados en Hilo Principal
En `TablaTopClientes.jsx:7-25` y `DesgloseGastosPlano.jsx:10-20`, las transformaciones de objetos, filtros repetitivos `$O(N \cdot M)$` y ordenamientos `Array.prototype.sort()` se ejecutan directamente en el cuerpo de la función en cada render sin protección de `useMemo`.

---

### 5.3 Telemetría en Navegador y Hallazgos de UI en Vivo

| Métrica / Control | Medición Empírica | Especificación Estándar | Estado |
|---|---|---|---|
| Pestañas de período ("Hoy", "7 días", "30 días", "Mes") | 68px × 28px | Mínimo 44px × 44px | Incumple (28px alto) |
| Botón "Exportar reporte" | 142px × 36px | Mínimo 44px × 44px | Incumple (36px alto) |
| Cuadrícula de 6 métricas en resolución desktop (1400px) | `grid-template-columns`: 4 columnas | 6 columnas en una sola fila | Roto por clase purgada (4+2) |
| Cero horizontal overflow | `scrollWidth === clientWidth` (0px) | Sin scroll horizontal espurio | Cumple (0px desborde) |
| `tabular-nums` en números de KPI | Presente en tarjetas principales | Fuentes tabulares sin jitter | Cumple en KPIs |
| `tabular-nums` en ejes de Recharts SVG | Ausente (`tspan: "S/ 0"`) | Evitar jitter en animación de ejes | Observación menor |

---

## 6. Submódulo 6: Configuración, Shell y Primitivas Compartidas

### 6.1 Mapeo de Archivos y Componentes
- `frontend/src/modules/planta/configuracion/ConfiguracionPage.jsx` (Parámetros generales de planta, inventario y tarifas)
- `frontend/src/modules/planta/LayoutPlanta.jsx` (Shell maestro, sidebar responsivo, encabezado digital y estado de navegación)
- `frontend/src/components/ui/Button.jsx` (Primitiva base de botón con variantes de color y tamaño)
- `frontend/src/components/ui/InputField.jsx` (Primitiva base de campo de texto)
- `frontend/src/components/ui/ModalDialog.jsx` (Envoltorio maestro accesible para ventanas emergentes)
- `frontend/src/components/ui/MetricStrip.jsx` (Contenedor de franjas de KPIs)
- `frontend/src/components/ui/Card.jsx`, `Badge.jsx`, `ConfirmDialog.jsx`, `Toast.jsx` (Primitivas visuales)

---

### 6.2 Arquitectura de Código y Lógica de Negocio

#### 6.2.1 Re-renderizado Global de Todo el Árbol Cada 1 Segundo por Reloj Digital
En `frontend/src/modules/planta/LayoutPlanta.jsx:26, 42-45`:
```javascript
const [horaActual, setHoraActual] = useState(new Date());

useEffect(() => {
    const timer = setInterval(() => setHoraActual(new Date()), 1000);
    return () => clearInterval(timer);
}, []);
```
Dado que `horaActual` reside en el estado del componente raíz `LayoutPlanta`, cada 1,000 milisegundos se ejecuta `setHoraActual`. Esto provoca una reconciliación de React sobre **todo el layout de la aplicación**:
- Evaluación de 6 enlaces de navegación en el Sidebar.
- Cálculo de insignias (`badge`) de pedidos pendientes y alertas de inventario.
- Renderizado del encabezado y la campana de notificaciones.
- Re-renderizado de todo el contenedor de vistas `<Outlet />`.
*Telemetría Empírica:* Un `MutationObserver` en el encabezado registró 3 mutaciones directas de DOM en 3.2 segundos. En terminales táctiles de mostrador o mini-PCs de planta, este ciclo continuo incrementa el uso de CPU y degrada la fluidez táctil (violación de la directriz de rendimiento de Vercel: `rerender-defer-reads`).

#### 6.2.2 Ausencia de Trampa de Foco (Focus Trap) en `ModalDialog.jsx`
En `frontend/src/components/ui/ModalDialog.jsx:27-41`:
El componente implementa el bloqueo de scroll del cuerpo (`document.body.style.overflow = 'hidden'`) y la captura de la tecla `Escape`, pero carece por completo de contención de foco mediante `Tab` / `Shift+Tab`.
Al presionar el tabulador dentro de cualquier modal, el foco escapa hacia elementos de fondo debajo de la máscara traslúcida, permitiendo activar enlaces de navegación o botones mientras el diálogo está abierto (incumplimiento WCAG 2.1.2).

#### 6.2.3 Defecto Raíz de Ergonomía Táctil en `Button.jsx` e `InputField.jsx`
- En `frontend/src/components/ui/Button.jsx:29`:
  ```javascript
  minHeight = "min-h-[36px]",
  ```
- En `frontend/src/components/ui/InputField.jsx:30`:
  ```javascript
  className="... min-h-[36px] ..."
  ```
Esta altura base de 36px se propaga en cascada por todo el sistema, originando que **217 de los 359 elementos interactivos medidos (60.4%) incumplan la norma ergonómica industrial de 44px**.

#### 6.2.4 Empleo de Diálogo Nativo Bloqueante `window.confirm()` en `ConfiguracionPage.jsx` [H-23]
En `frontend/src/modules/planta/configuracion/ConfiguracionPage.jsx:78`, dentro de la función `handleReset` (`handleRestablecer`), ejecutada por el botón de acción secundaria "Restablecer" parámetros de planta:
```javascript
const handleReset = () => {
    if (window.confirm('¿Seguro que deseas restablecer todos los parámetros a los valores de fábrica?')) {
        setConfig(CONFIG_DEFAULT);
        localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(CONFIG_DEFAULT));
        setHasChanges(false);
        toast.info('Parámetros restablecidos a los valores predeterminados.');
    }
};
```
Esta invocación directa a la API síncrona del navegador detiene por completo el hilo principal de renderizado y JavaScript. Además, carece de adaptación estética al sistema de diseño corporativo StarLife e incumple las pautas de accesibilidad WCAG 2.1 (carencia de roles ARIA y ausencia de trampa de foco para navegación por teclado o tecnologías asistivas).
*Acción correctiva:* Reemplazar la llamada nativa por la invocación a la primitiva modal accesible `frontend/src/components/ui/ConfirmDialog.jsx` o `ModalDialog.jsx`, alineando el flujo de confirmación de restablecimiento con el estándar de componentes del sistema.

---

### 6.3 Telemetría en Navegador y Hallazgos de UI en Vivo

| Métrica / Control | Medición Empírica | Especificación Estándar | Estado |
|---|---|---|---|
| Botón Hamburger móvil (`LayoutPlanta.jsx:452`) | 36px × 36px | Mínimo 44px × 44px | Incumple (36px) |
| Botón Pin de fijar sidebar (`LayoutPlanta.jsx:243`) | 46.6px × 19.5px | Mínimo 44px × 44px | Incumple severamente (19.5px alto) |
| Botón 'X' cerrar en `ModalDialog.jsx:68` | 32px × 32px | Mínimo 44px × 44px | Incumple (32px) |
| Ancho Sidebar Pinned Desktop | Exactamente 280px (`w-[280px]`) | 280px según diseño | Cumple |
| Ancho Sidebar Rail Desktop | Exactamente 80px (`w-20`) | 80px según diseño | Cumple |
| Ancho Drawer Móvil | Exactamente 288px (`w-72`) | Drawer responsivo | Cumple |
| Errores fatales de consola durante navegación completa | 0 errores JS no capturados | 0 excepciones no controladas | Cumple |
| Advertencias de React Router v7 en consola | 14 warnings (`startTransition`, `relativeSplatPath`) | Limpieza de advertencias de framework | Requiere flags v7 |
| Favicon 404 en consola | `GET /favicon.ico` 404 Not Found | Archivo presente en `public/` | Falta favicon |

---

## 7. Síntesis Diagnóstica Consolidada por Submódulo

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                   DIAGNÓSTICO ESTRUCTURAL STARLIFE PLANTA 360°                         │
├─────────────────────────┬──────────────┬──────────────┬────────────────────────────────┤
│ Submódulo               │ Severidad    │ Cumplimiento │ Hallazgo Clave                 │
│                         │ Dominante    │ Táctil (<44) │                                │
├─────────────────────────┼──────────────┼──────────────┼────────────────────────────────┤
│ 1. Caja y Finanzas      │ CRÍTICO      │ 45.8% Falla  │ Generador OP ficticio, evento  │
│                         │              │              │ Despacho desconectado.         │
├─────────────────────────┼──────────────┼──────────────┼────────────────────────────────┤
│ 2. Despacho y Rutas     │ CRÍTICO      │ 54.8% Falla  │ Tarifa S/ 8 vs S/ 12, sobre-   │
│                         │              │              │ carga en moto Wanxin.          │
├─────────────────────────┼──────────────┼──────────────┼────────────────────────────────┤
│ 3. Inventario y Llenado │ CRÍTICO      │ 35.7% Falla  │ Ruptura ecuación 4 partes,     │
│                         │              │              │ mermas incompatibles con SQL.  │
├─────────────────────────┼──────────────┼──────────────┼────────────────────────────────┤
│ 4. Cartera de Clientes  │ ALTO         │ 42.1% Falla  │ Sin bloqueo de cupo ni fianza, │
│                         │              │              │ fianza S/ 20 vs S/ 25.         │
├─────────────────────────┼──────────────┼──────────────┼────────────────────────────────┤
│ 5. Reportes y Métricas  │ ALTO         │ 43.8% Falla  │ Filtro de período desconectado,│
│                         │              │              │ lg:grid-cols-6 purgado.        │
├─────────────────────────┼──────────────┼──────────────┼────────────────────────────────┤
│ 6. Configuración / Shell│ ALTO         │ 30.0% Falla  │ Reloj re-renderiza todo cada 1s│
│                         │              │              │ sin trampa de foco en modales. │
└─────────────────────────┴──────────────┴──────────────┴────────────────────────────────┘
```
