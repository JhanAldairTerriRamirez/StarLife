# 📊 BENCHMARK DE DASHBOARDS DE REFERENCIA (POS, ERPs & FINANZAS)

Este documento recopila los mejores patrones de diseño extraídos de productos líderes de la industria (**Square POS**, **Toast POS**, **Stripe Dashboard**, **Linear** y **Aguanube ERP**) para servir como guía visual de cómo estructurar dashboards en **Mobile, Tablet y Desktop** sin caer en el apilamiento vertical infinito.

---

## 1. El Problema Universal del "Apilamiento Infinito" (Vertical Stacking Trap)

En los dashboards mal diseñados por IA:
* En PC ponen 3 columnas (`grid-cols-3`).
* En celular simplemente ponen `flex-col`, lo que genera una "torre" interminable de cajas: métricas arriba, tabla gigante al medio, formularios abajo y botones al fondo del todo.
* **Resultado:** El usuario en celular tiene que deslizar el dedo 6 veces para encontrar el botón de confirmar.

---

## 2. Cómo lo Resuelven los Sistemas Líderes

### A. Patrón "Master-Detail con Drill-Down" (Stripe Dashboard & Linear)
* **En PC (Desktop):** Split-view con lista a la izquierda (35%) y detalle del comprobante/pedido a la derecha (65%).
* **En Tablet:** Igual que en PC, pero la columna izquierda se puede colapsar a solo iconos para ganar espacio.
* **En Celular (Mobile):** 
  - La pantalla solo muestra la lista de comprobantes pendientes.
  - Al tocar un pedido, la pantalla hace una transición fluida hacia el detalle a pantalla completa (con botón `← Volver` arriba a la izquierda) o abre una hoja inferior (**Bottom Sheet**) que cubre el 80% de la pantalla.
  - **Ventaja:** Cero scroll innecesario; el botón de validar siempre está a la vista del pulgar.

---

### B. Patrón "Sticky Action Bar" (Square POS & Shopify POS)
* **En Celular:** 
  - No importa cuánto contenido haya, la parte inferior de la pantalla tiene una **Barra Fija anclada (Sticky Bottom Bar)** que muestra:
    `[ Total a Cobrar: S/ 40.00 ]  [ Botón: Validar Pago ]`
  - El cajero nunca tiene que buscar el botón al final de la página.

---

### C. Patrón "Matriz de 3 Números Flotantes" (Toast POS)
* En lugar de 8 tarjetas de estadísticas que ocupan media pantalla:
* Una sola barra horizontal ultracompacta con pestañas interactivas:
  `[ S/ 150.00 Gaveta ]  |  [ S/ 860.00 Digital ]  |  [ S/ 480.00 En Ruta ]`
* Al tocar cualquiera de los 3 números en móvil, se filtra la lista automáticamente sin recargar la página.

---

### D. Patrón "Conciliación Dual en Ruta" (Aguanube & WaterDelivery ERP)
* En la distribución de agua en bidones, una tarjeta de chofer siempre responde dos preguntas en menos de 2 segundos:
  1. **¿Cuánto dinero en efectivo traes en el bolsillo?** (`S/ 480.00`)
  2. **¿Cuántos envases vacíos de 20L traes en la tolva?** (`46 de 48`)
* Botón de 1 toque: `[ Recibir Dinero e Ingresar a Gaveta ]`.

---

## 3. Matriz de Componentes Recomendados por Dispositivo

| Componente | En Desktop (PC) | En Tablet (iPad) | En Celular (Smartphone) |
| :--- | :--- | :--- | :--- |
| **Resumen Financiero** | 3 Tarjetas expansivas con desglose | 3 Tarjetas compactas horizontales | Barra superior horizontal con scroll deslizable o pills |
| **Bandeja de Vouchers** | Split-view 35% lista / 65% visor | Split-view 40% lista / 60% visor | Lista completa $\rightarrow$ Toca y abre Bottom Sheet |
| **Comprobante WhatsApp** | Visor con zoom y dropzone Ctrl+V | Visor con botón táctil de ampliar | Visor vertical optimizado a pantalla completa |
| **Calculadora de Arqueo** | Modal de 2 columnas (Billetes / Monedas) | Modal de 2 columnas táctil | Selector paso a paso por pasos o acordeón |
| **Liquidación de Chofer** | Grid de 2 columnas de camionetas | Grid de 2 columnas | Tarjeta individual con botón sticky inferior |

