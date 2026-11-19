# Reestructuración del Portal Planta — StarLife

## 1. Inventario completo de tareas por área

Antes de proponer secciones, primero listo **todas las tareas reales** que se hacen en la planta:

### Área: Dinero (Caja)
| # | Tarea | Frecuencia | Quién la hace | Dato que necesita |
|---|-------|-----------|--------------|------------------|
| C1 | Abrir turno de caja con monto base | 1-2×/día | Cajero | Monto inicial, nombre del cajero |
| C2 | Validar voucher Yape/transferencia | 15-40×/día | Cajero | Imagen del comprobante, monto, código de operación, datos del pedido |
| C3 | Rechazar pago con motivo | 2-5×/día | Cajero | Pedido, motivo de rechazo |
| C4 | Registrar gasto operativo | 3-5×/día | Cajero | Categoría, monto, descripción, comprobante |
| C5 | Consultar gastos del turno/mes | 2-3×/día | Cajero/Admin | Lista de egresos con filtros |
| C6 | Liquidar chofer (recibir efectivo de ruta) | 4-8×/día | Cajero | Efectivo entregado, envases retornados, pedidos despachados |
| C7 | Arqueo físico (contar monedas y billetes) | 1×/día | Cajero | Denominaciones, saldo teórico vs real |
| C8 | Cerrar turno e imprimir resumen | 1×/día | Cajero | Totales del turno, diferencia, observaciones |
| C9 | Ver historial de movimientos del turno | 5-10×/día | Cajero | Log cronológico de ingresos/egresos |

### Área: Logística (Rutas y Choferes)
| # | Tarea | Frecuencia | Quién la hace | Dato que necesita |
|---|-------|-----------|--------------|------------------|
| R1 | Ver choferes activos y su estado | Continuo | Supervisor/Admin | Nombre, unidad, ruta, estado (en_ruta/liquidado) |
| R2 | Asignar pedidos a ruta del día | 1-2×/día | Supervisor | Pedidos pendientes, zonas, capacidad del vehículo |
| R3 | Liquidar chofer (rendición de cuentas) | 4-8×/día | Cajero/Supervisor | Efectivo, envases, incidencias |
| R4 | Registrar incidencia en ruta | 1-3×/día | Supervisor | Tipo (merma, devolución), chofer, envases afectados |
| R5 | Ver timeline de entregas del día | 3-5×/día | Supervisor | Chofer → parada → hora → estado |
| R6 | Control de envases por chofer | 4-8×/día | Supervisor | Llenos sacados vs vacíos devueltos vs faltantes |

### Área: Producción (Inventario / Envasado)
| # | Tarea | Frecuencia | Quién la hace | Dato que necesita |
|---|-------|-----------|--------------|------------------|
| I1 | Ver distribución actual de bidones | 5-10×/día | Operador/Supervisor | Llenos, vacíos, en custodia, mermas |
| I2 | Registrar llenado (vacíos → llenos) | 2-3×/día | Operador | Cantidad a llenar, vacíos disponibles |
| I3 | Conteo físico y cuadre diario | 1×/día | Operador | Conteo real vs sistema, motivo de descuadre |
| I4 | Dar de baja envase (merma) | 0-2×/día | Supervisor | Envase, motivo (rotura, fisura) |
| I5 | Registrar ingreso de bidones nuevos | 0-1×/semana | Admin | Cantidad, proveedor, costo |
| I6 | Consultar historial de movimientos de stock | 1-2×/día | Supervisor | Log de ajustes, llenados, bajas |

### Área: Comercial (Clientes B2B)
| # | Tarea | Frecuencia | Quién la hace | Dato que necesita |
|---|-------|-----------|--------------|------------------|
| CL1 | Buscar datos de un cliente | 5-10×/día | Cajero/Admin | Nombre, RUC, dirección, teléfono |
| CL2 | Ver saldo de envases del cliente | 5-10×/día | Cajero/Supervisor | Bidones prestados vs retornados, límite |
| CL3 | Consultar historial de pedidos de un cliente | 3-5×/día | Admin | Lista de pedidos con fechas y montos |
| CL4 | Detectar clientes inactivos | 1×/día | Admin | Días sin pedir, último pedido, contacto |
| CL5 | Ver ranking de mejores clientes | 1-2×/semana | Admin/Dueño | Top por volumen, facturación, frecuencia |
| CL6 | Registrar nuevo cliente | 1-3×/semana | Admin | RUC/DNI, razón social, dirección, zona |

### Área: Análisis (Reportes)
| # | Tarea | Frecuencia | Quién la hace | Dato que necesita |
|---|-------|-----------|--------------|------------------|
| RE1 | Consultar KPIs ejecutivos | 1-3×/día | Admin/Dueño | Ingresos, gastos, margen, bidones, ticket promedio |
| RE2 | Analizar tendencia de ventas | 1×/día | Admin | Gráfica temporal con filtro día/semana/mes/año |
| RE3 | Comparar ingresos vs gastos (rentabilidad) | 1×/día | Admin/Dueño | Gráfica superpuesta ingresos/gastos/ganancia |
| RE4 | Identificar patrones de demanda | 1-2×/semana | Admin | Horas punta, días fuertes, estacionalidad |
| RE5 | Exportar reporte PDF/imprimir | 1-2×/semana | Admin | Resumen formateado del período |
| RE6 | Desglose de gastos por categoría | 1-2×/semana | Admin | Gasolina, luz, sueldos, insumos: cuánto en cada una |

### Área: Administración (Configuración)
| # | Tarea | Frecuencia | Quién la hace | Dato que necesita |
|---|-------|-----------|--------------|------------------|
| CF1 | Configurar parque total de envases | 1×/mes | Admin | Número total de bidones de la empresa |
| CF2 | Gestionar categorías de gastos | Puntual | Admin | Lista de categorías activas |
| CF3 | Configurar turnos y horarios | Puntual | Admin | Horarios de mañana/tarde, cortes |
| CF4 | Gestionar usuarios y permisos | Puntual | Admin | Alta/baja de cajeros, supervisores |
| CF5 | Parámetros de precios | 1-2×/mes | Admin | Precio por bidón, costo de envase comprado |
| CF6 | Datos de la planta | Puntual | Admin | Nombre, dirección, teléfono, RUC |

---

## 2. Análisis de relaciones entre áreas

```mermaid
graph TD
    subgraph DINERO["Flujo de Dinero"]
        C1["Abrir turno"]
        C2["Validar Yape"]
        C3["Rechazar pago"]
        C4["Registrar gasto"]
        C5["Consultar gastos"]
        C6["Liquidar chofer"]
        C7["Arqueo físico"]
        C8["Cerrar turno"]
        C9["Historial turno"]
    end

    subgraph RUTAS["Logística / Rutas"]
        R1["Choferes activos"]
        R2["Asignar pedidos a ruta"]
        R3["Liquidar chofer"]
        R4["Incidencia en ruta"]
        R5["Timeline entregas"]
        R6["Envases por chofer"]
    end

    subgraph INV["Inventario / Envasado"]
        I1["Distribución bidones"]
        I2["Llenado rápido"]
        I3["Conteo y cuadre"]
        I4["Baja por merma"]
        I5["Ingreso bidones nuevos"]
        I6["Historial stock"]
    end

    C6 -.->|"mismo flujo"| R3
    R6 -.->|"afecta directamente"| I1
    R4 -.->|"genera"| I4
    C4 -.->|"se consulta en"| RE6["Desglose gastos"]
```

### Relaciones fuertes encontradas

| Relación | Tareas involucradas | ¿Se pueden juntar? |
|:---------|:-------------------|:-------------------|
| **Liquidar chofer = Dinero + Ruta** | C6 y R3 son la misma acción: el chofer llega, entrega efectivo (caja) y devuelve envases (inventario) | Es la **bisagra** entre Caja y Rutas |
| **Gastos = Caja chica del turno** | C4/C5 son egresos que salen de la gaveta del cajero, afectan el arqueo C7 | El gasto es parte del **ciclo financiero del turno** |
| **Incidencia en ruta → Merma en inventario** | R4 genera I4 automáticamente | Enlace de datos, no de UI: se pueden separar |
| **Envases por chofer → Distribución en planta** | R6 afecta I1 al retornar vacíos | Enlace de datos, no requiere estar en la misma pantalla |
| **Clientes top + Clientes inactivos** | CL4/CL5 hoy están en Estadísticas pero son consulta comercial | Pertenecen a Clientes, no a Reportes |
| **Configurar parque + Inventario** | CF1 se usa 1 vez al mes, I1 se consulta 10 veces al día | **NO deben estar juntos**: la configuración distrae del conteo diario |

---

## 3. Decisión: ¿Qué se fusiona y qué se separa?

### Fusiones que SÍ tienen sentido

#### A. Caja + Gastos → **"Caja y Finanzas"**
**Por qué sí:** El cajero es la misma persona que registra egresos. Los gastos salen de la gaveta que él controla. El saldo teórico del arqueo depende directamente de los gastos registrados. Separarlos obliga al cajero a ir a otra sección para una acción que hace 3-5 veces en su propio turno.

**Carga resultante:** No se sobreexplota porque los gastos son un formulario rápido + una tabla — no es una pantalla entera.

#### B. Rutas + Liquidación de chofer → **"Despacho y Rutas"**
**Por qué sí:** Cuando el chofer llega a la planta, el supervisor necesita ver: qué ruta hizo, cuántos pedidos entregó, cuánto efectivo trae, cuántos envases devuelve, y si hay incidencias. Todo eso es un solo flujo de rendición. El dinero se pasa a caja después, pero la **revisión** es de logística.

**Carga resultante:** Es una tabla de choferes con detalle expandible, no una pantalla de 1000+ líneas.

### Fusiones que NO tienen sentido

| Fusión rechazada | Por qué no |
|:--|:--|
| Rutas + Inventario | Rutas es diario/operativo (chofer llega, rinde). Inventario es conteo físico en planta. Son personas diferentes en momentos diferentes. |
| Clientes + Reportes | Clientes es consulta activa (buscar datos, llamar). Reportes es análisis pasivo (gráficas). Públicos distintos. |
| Inventario + Configuración | El conteo se hace 2-3 veces al día; la configuración se toca 1 vez al mes. Mezclarlos es ruido. |
| Gastos + Reportes | Los gastos se **registran** en tiempo real. Los reportes se **consultan** al final del día. Entrada de datos ≠ análisis. |

---

## 4. Estructura final: 5 secciones + 1 de apoyo

```
/planta
├── /caja              → Caja y Finanzas (turno, pagos, gastos, arqueo)
├── /despacho          → Despacho y Rutas (choferes, liquidaciones, entregas)
├── /inventario        → Inventario de Bidones (conteo, llenado, cuadre)
├── /clientes          → Clientes B2B (directorio, envases, alertas)
├── /reportes          → Reportes y Análisis (KPIs, gráficas, exportar)
└── /configuracion     → Configuración (parámetros, usuarios, parque)
```

---

## 5. Detalle final de cada sección con todas sus tareas

### 1. Caja y Finanzas (`/planta/caja`)
> Cajero operativo · Uso continuo durante el turno

| Tarea | Código | Componente UI |
|:------|:-------|:-------------|
| Abrir turno con monto base | C1 | Modal con input de monto + nombre de cajero |
| Resumen financiero del turno | — | Franja compacta: gaveta, digital, en ruta, gastos |
| Validar voucher Yape/transferencia | C2 | Maestro-detalle: lista de pendientes + panel de revisión |
| Rechazar pago con motivo | C3 | Modal de motivo dentro del panel de detalle |
| Registrar gasto operativo | C4 | Modal rápido: categoría, monto, comprobante |
| Consultar gastos del turno | C5 | Tabla en tab secundaria con filtros por categoría |
| Historial de movimientos del turno | C9 | Tab con log cronológico (ingresos + egresos) |
| Arqueo físico de denominaciones | C7 | Modal calculadora de billetes y monedas |
| Cerrar turno | C8 | Dentro del modal de arqueo → acción irreversible |

**Tabs internas:** Validación digital · Gastos del turno · Historial del turno
**Modales:** Apertura · Registrar gasto · Arqueo y cierre

> [!NOTE]
> La liquidación de chofer (C6/R3) **se ejecuta desde Despacho** pero su efecto financiero (ingreso de efectivo a gaveta) se refleja automáticamente en el resumen de Caja. No hace falta que el cajero navegue a Despacho: cuando el supervisor liquida al chofer, la gaveta se actualiza en tiempo real.

---

### 2. Despacho y Rutas (`/planta/despacho`)
> Supervisor de planta · 4-8 veces al día (cada vez que un chofer sale o llega)

| Tarea | Código | Componente UI |
|:------|:-------|:-------------|
| Ver choferes activos del día | R1 | Tabla principal: nombre, unidad, ruta, estado, hora |
| Asignar pedidos a ruta | R2 | Panel lateral o modal: pedidos pendientes → asignar a chofer |
| Liquidar chofer (rendición completa) | R3 | Expandir fila del chofer: efectivo, envases, firma |
| Registrar incidencia en ruta | R4 | Formulario dentro del detalle del chofer |
| Control de envases por chofer | R6 | Columnas: llenos sacados / vacíos devueltos / diferencia |
| Timeline de entregas del día | R5 | Vista compacta cronológica debajo de la tabla |

**Layout:** Tabla de choferes con fila expandible para liquidación y detalle.
**Sin tabs:** Todo visible en una sola vista scrollable.

---

### 3. Inventario de Bidones (`/planta/inventario`)
> Operador de planta / Supervisor · 2-5 veces al día

| Tarea | Código | Componente UI |
|:------|:-------|:-------------|
| Ver distribución actual | I1 | 4 contadores: llenos, vacíos, en custodia, mermas |
| Registrar llenado (vacíos → llenos) | I2 | Acción rápida con input de cantidad |
| Conteo físico y cuadre diario | I3 | Formulario: conteo real por categoría + motivo de descuadre |
| Dar de baja envase (merma) | I4 | Formulario corto: cantidad, motivo |
| Registrar ingreso de bidones nuevos | I5 | Formulario: cantidad, proveedor |
| Historial de movimientos de stock | I6 | Tabla cronológica de todos los ajustes |

**Layout:** Distribución en la parte superior + formulario de cuadre + historial abajo.

---

### 4. Clientes B2B (`/planta/clientes`)
> Administrador · 5-10 consultas al día

| Tarea | Código | Componente UI |
|:------|:-------|:-------------|
| Buscar cliente por nombre/RUC/zona | CL1 | Barra de búsqueda + tabla filtrable |
| Ver saldo de envases del cliente | CL2 | Columna en tabla + detalle en ficha |
| Historial de pedidos del cliente | CL3 | Panel de detalle al hacer clic en un cliente |
| Detectar clientes inactivos | CL4 | Alerta en la parte superior o filtro rápido |
| Ranking de mejores clientes | CL5 | Tab o vista alternativa ordenada por volumen |
| Registrar nuevo cliente | CL6 | Modal de alta con campos de RUC, dirección, zona |

**Layout:** Tabla de clientes con búsqueda arriba + ficha desplegable por cliente.

---

### 5. Reportes y Análisis (`/planta/reportes`)
> Administrador / Dueño · 1-3 veces al día · **Solo lectura**

| Tarea | Código | Componente UI |
|:------|:-------|:-------------|
| KPIs ejecutivos | RE1 | Franja de 6 indicadores con selector de período |
| Tendencia de ventas (S/) | RE2 | AreaChart con filtro temporal independiente |
| Bidones movidos en el tiempo | RE2 | BarChart con filtro temporal independiente |
| Rentabilidad (ingresos vs gastos vs ganancia) | RE3 | LineChart multilinea con toggle de series |
| Patrón de demanda (horas/días pico) | RE4 | BarChart de distribución horaria/semanal |
| Desglose de gastos por categoría | RE6 | Lista agrupada con barras de proporción |
| Exportar / Imprimir | RE5 | Botón → genera PDF o dispara window.print() |

**Layout:** KPIs arriba → 2 gráficas por fila → desglose de gastos al final.
**Regla:** Ningún formulario de entrada de datos. Todo se alimenta de Caja, Despacho e Inventario.

---

### 6. Configuración (`/planta/configuracion`)
> Administrador · Uso puntual (1-2 veces al mes)

| Tarea | Código | Componente UI |
|:------|:-------|:-------------|
| Parque total de envases | CF1 | Input numérico + distribución automática |
| Categorías de gastos | CF2 | Lista editable (agregar/desactivar categorías) |
| Turnos y horarios | CF3 | Selector de horarios de corte |
| Usuarios y permisos | CF4 | Tabla de usuarios con rol asignado |
| Precios por bidón | CF5 | Inputs editables: precio venta, costo envase |
| Datos de la planta | CF6 | Formulario: nombre, RUC, dirección, teléfono |

---

## 6. Sidebar final

```
┌─────────────────────────┐
│  StarLife                │
│  Planta Chimbote         │
├──────────────────────────┤
│  WalletCards  Caja    ●3 │  ← badge = vouchers pendientes
│  Truck        Despacho   │
│  Boxes        Inventario │
│  Users        Clientes   │
│  BarChart3    Reportes   │
│  ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ │  ← separador visual
│  Settings     Ajustes    │
├──────────────────────────┤
│  Admin Planta · Chimbote │
│  Cerrar sesión           │
└──────────────────────────┘
```

> [!NOTE]
> Son 5 secciones operativas + 1 de configuración separada.
> Se eliminó "Gastos" como sección independiente porque **se fusionó con Caja** (el cajero es quien registra egresos y necesita el impacto en su gaveta en tiempo real).

---

## 7. Comparativa final

| Aspecto | Antes (3 secciones) | Ahora (5+1) |
|:--|:--|:--|
| Archivo más grande | 1806 líneas | Máximo ~400 líneas por página |
| Gastos duplicados en 2 lugares | Sí (Caja tab + Estadísticas formulario) | Un solo lugar: Caja |
| Clientes enterrados en gráficas | Sí (scroll en Estadísticas) | Sección propia con búsqueda |
| Liquidar chofer mezclado con validar Yape | Sí (tabs dentro de Caja) | Despacho: sección separada |
| Configurar parque total mezclado con conteo | Sí (modal en Inventario) | Ajustes: separado del operativo |
| Cajero ve cosas que no necesita | Sí (gráficas, rutas, clientes) | Solo ve Caja (su flujo) |
| Supervisor ve caja sin necesitarla | Sí | Ve Despacho + Inventario |

---

## 8. Permisos por rol

| Sección | ADMIN | SUPERVISOR | CAJERO | REPARTIDOR |
|:--|:--:|:--:|:--:|:--:|
| Caja y Finanzas | ✅ | — | ✅ | — |
| Despacho y Rutas | ✅ | ✅ | — | Solo lectura |
| Inventario | ✅ | ✅ | — | — |
| Clientes | ✅ | ✅ | Solo lectura | — |
| Reportes | ✅ | ✅ | — | — |
| Configuración | ✅ | — | — | — |

