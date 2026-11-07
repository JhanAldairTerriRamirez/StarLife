# 📋 REGISTRO DE ARQUITECTURA Y ESPECIFICACIÓN TÉCNICA (ADR-001)
## Rediseño Integral del Módulo de Caja de Planta · StarLife S.A.C.

**Fecha de Creación:** 3 de Noviembre de 2026  
**Autor:** Equipo de Desarrollo StarLife  
**Estado:** Aprobado / En Implementación  
**Módulo Afectado:** `frontend/src/modules/planta/` (`CajaPlantaPage.jsx` $\rightarrow$ `caja/*`)

---

## 1. Contexto y Diagnóstico del Sistema Previo

### 1.1 Diagnóstico de la Vista Anterior
El archivo `CajaPlantaPage.jsx` existía como un archivo monolítico de más de 1,000 líneas que presentaba severas limitaciones operativas y de experiencia de usuario (UX):
* **Sobrecarga Cognitiva (Monolito Visual):** Toda la información (pedidos pendientes, entregados, métricas, conductores) competía en una misma tabla gigante sin jerarquía clara para el cajero.
* **Fricción por Modales Superpuestos (`createPortal`):** Cada validación de comprobante digital (Yape/Plin) requería abrir y cerrar ventanas emergentes que tapaban la pantalla, demandando más de 25 segundos por pedido.
* **Ausencia de Flujo Financiero Real:**
  * No existía registro de **Apertura de Turno** con fondo inicial de sencillo para dar cambio.
  * No existía control de **Gastos Operativos Menores / Caja Chica** (combustible, viáticos, precintos), provocando que la caja física nunca cuadrara.
  * No existía una **Calculadora de Arqueo Físico** desglosada por monedas y billetes (Soles peruanos), forzando un cierre ficticio en un solo botón sin conciliación matemática.
  * La liquidación del repartidor no controlaba el **balance de envases de 20L retornados**.

---

## 2. Nomenclatura y Paradigmas de Arquitectura Adoptados

Para resolver estas deficiencias, se implementan los siguientes estándares y patrones técnicos de la industria:

### A. Feature-Driven Architecture / Vertical Slice Architecture
*(Arquitectura por Funcionalidades / Rebanadas Verticales)*
* **Definición:** En lugar de agrupar componentes genéricos de forma dispersa, el módulo de caja se encapsula en su propia subcarpeta funcional (`frontend/src/modules/planta/caja/`).
* **Ventaja:** Cada subcomponente tiene una responsabilidad única y delimitada (validar vouchers, liquidar rutas, registrar gastos, cuadrar gaveta).

### B. Split-View Master-Detail Pattern
*(Patrón de Vista Dividida / Bandeja de Entrada)*
* **Definición:** Patrón de interfaz adoptado de plataformas líderes como Stripe y Superhuman. La pantalla se divide en dos columnas operativas:
  1. **Lista de Pendientes (35% ancho):** Cola de trabajo priorizada con clientes y montos.
  2. **Panel de Inspección (65% ancho):** Visor del voucher en alta definición, datos del pedido, entrada directa del N° de operación y botones de aprobación inmediata.
* **Impacto:** Reduce el tiempo de verificación de comprobantes de 25 segundos a menos de 5 segundos sin modales invasivos.

### C. Shift Lifecycle State Machine
*(Máquina de Estados del Ciclo de Vida del Turno de Caja)*
Control estricto de los 4 momentos del cajero:
1. `ESTADO: CERRADA` $\rightarrow$ Requiere **Apertura de Turno** con fondo inicial (Sencillo en gaveta).
2. `ESTADO: ABIERTA` $\rightarrow$ Operación continua (validación de pagos, registro de gastos operativos, venta en mostrador).
3. `ESTADO: LIQUIDACIÓN_RUTAS` $\rightarrow$ Recepción del dinero físico y envases recolectados por los choferes.
4. `ESTADO: ARQUEO_FINAL` $\rightarrow$ Conteo físico guiado de billetes/monedas y cálculo de diferencias ($\Delta$).

---

## 3. Mapeo con el Diccionario de Datos Relacional de StarLife

El rediseño respeta estrictamente las tablas y reglas del negocio definidas en `DICCIONARIO_DE_DATOS_STARLIFE.txt`:

| Entidad / Tabla | Atributos Críticos Vinculados | Propósito en el Módulo de Caja |
| :--- | :--- | :--- |
| `CAJA_TURNO` | `monto_apertura`, `monto_cierre_teorico`, `monto_cierre_real`, `diferencia`, `estado` | Control formal de turnos de caja, cajero a cargo y conciliación de sobrantes o faltantes. |
| `GASTO_OPERATIVO` | `concepto`, `monto`, `comprobante_tipo`, `comprobante_numero`, `id_caja_turno` | Salidas de efectivo menores (Paid Out) tomadas de la gaveta física durante la jornada. |
| `PAGO` | `monto`, `metodo_pago`, `codigo_operacion`, `voucher_url`, `estado_pago` | Conciliación de comprobantes de Yape, Plin, Transferencias BCP/Interbank y Efectivo. |
| `HOJA_RUTA` / `PARADA_RUTA` | `total_efectivo_recaudado`, `envases_entregados`, `envases_recogidos` | Liquidación de choferes al retorno de ruta: recepción de efectivo y balance 1x1 de envases de 20L. |

---

## 4. Estructura de Componentes Modulares

El monolito anterior se refactoriza en la siguiente estructura desacoplada:

```plaintext
frontend/src/modules/planta/
├── CajaPlantaPage.jsx                       # Punto de entrada / Enrutamiento del módulo
└── caja/
    ├── CajaPlantaView.jsx                   # Orquestador visual de vistas y tabs
    ├── hooks/
    │   └── useCajaPlanta.js                 # Lógica de estado financiero, cálculos y filtros
    └── components/
        ├── ResumenFinancieroHeader.jsx      # Barra de 3 métricas: Gaveta, Digitales, Ruta
        ├── BandejaValidacionYape.jsx        # Split-View para auditoría ágil de vouchers
        ├── LiquidacionChoferesTab.jsx       # Tarjetas de unidades de ruta (dinero + envases)
        ├── GastosCajaChicaTab.jsx           # Registro y listado de egresos operativos
        ├── HistorialMovimientosTab.jsx      # Auditoría completa de ingresos y salidas
        ├── ModalAperturaTurno.jsx           # Formulario de inicio de jornada (fondo inicial)
        ├── ModalGastoOperativo.jsx          # Registro rápido Paid Out (combustible, viáticos)
        └── ModalArqueoCierre.jsx            # Calculadora de denominaciones (billetes/monedas)
```

---

## 5. Reglas de Cálculo y Fórmulas Financieras

### Fórmula del Saldo Teórico en Gaveta:
$$\text{Saldo Teórico Físico} = \text{Monto Apertura} + \sum \text{Efectivo Mostrador} + \sum \text{Efectivo Choferes Liquidados} - \sum \text{Gastos Operativos}$$

### Fórmula de Arqueo y Descuadre:
$$\Delta \text{ (Diferencia)} = \text{Efectivo Físico Declarado (Calculadora)} - \text{Saldo Teórico Físico}$$
* **Si $\Delta = 0.00$:** Caja cuadrada con exactitud.
* **Si $\Delta < 0.00$:** Faltante en caja (requiere justificación obligatoria del cajero).
* **Si $\Delta > 0.00$:** Sobrante en caja (registro contable de ajuste).

---

## 6. Ergonomía Visual y Accesibilidad de Planta

1. **Diseño Apto para Entornos de Planta:**
   * Botones táctiles de gran tamaño (mínimo 44px de altura) para facilitar la pulsación en pantallas táctiles o uso con manos húmedas/guantes.
   * Tipografías con alta legibilidad (`font-black` para cifras monetarias, códigos monoespaciados).
2. **Paleta Semántica del Dominio StarLife:**
   * **Slate / Azul Ártico:** Estructura limpia y fondos neutrales de bajo brillo.
   * **Verde Esmeralda (`#10B981`):** Pagos verificados, efectivo en gaveta y cuadre conforme.
   * **Ámbar / Naranja (`#F59E0B`):** Pendiente de auditoría, efectivo en ruta, chofer en camino.
   * **Rojo Carmesí (`#EF4444`):** Faltante en arqueo, voucher rechazado, pago observado.
   * **Púrpura / Índigo:** Billeteras digitales (Yape / Plin).

