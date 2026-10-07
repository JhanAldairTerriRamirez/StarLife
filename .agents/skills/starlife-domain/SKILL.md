---
name: starlife-domain
description: >-
  Provides core business rules, entity models, and architectural domain knowledge
  for the StarLife S.A.C. platform (purified bottled water production and B2B distribution).
  Use this skill whenever working on database models, backend APIs, forms, or views
  related to clients, orders, plant inventory, cash register, delivery routes, or bottle returns.
---

# StarLife Domain & Business Rules Skill

Este skill define la arquitectura del negocio, el modelo relacional y las reglas operativas de **StarLife S.A.C.** (Chimbote / Nuevo Chimbote, Áncash, Perú).

---

## 🏢 Contexto del Negocio

StarLife S.A.C. opera una planta de purificación, envasado y distribución mayorista (B2B) y minorista de agua de mesa en bidones de 20 litros (policarbonato retornable), bidones descartables, dispensadores y accesorios.

El sistema comprende 5 módulos interconectados basados en el diccionario de datos:
1. **Seguridad y Autenticación:** Roles (`ADMIN`, `OPERADOR_PLANTA`, `REPARTIDOR`, `CLIENTE_B2B`), usuarios y control de sesiones.
2. **Gestión Comercial B2B y Pedidos:** Clientes (RUC/DNI), direcciones de entrega geolocalizadas, productos, pedidos, detalles de pedido y control del balance de **intercambio de envases vacíos/llenos**.
3. **Gestión Financiera y Caja de Planta:** Apertura y cierre de turnos de caja (`CAJA_TURNO`), gastos operativos y registro de pagos (efectivo, Yape/Plin, transferencia, crédito).
4. **Logística y Hojas de Ruta:** Asignación de vehículos, hojas de ruta diarias (`HOJA_RUTA`), secuencia de entregas (`PARADA_RUTA`) y registro de mermas/roturas de envases.
5. **Inventario de Planta:** Control de existencias de bidones llenos, vacíos disponibles para lavado, en mantenimiento y mermas.

---

## 📌 Reglas Clave al Implementar Código

- **Balance de Envases:** En cada pedido y entrega se debe rastrear los bidones prestados vs retornados por el cliente (`INTERCAMBIO_ENVASES`). Un cliente no puede deber más envases del límite asignado sin fianza.
- **Estados de Pedido:** `PENDIENTE` -> `ASIGNADO_A_RUTA` -> `EN_CAMINO` -> `ENTREGADO` / `CANCELADO`.
- **Referencia del Diccionario:** Consulta siempre `DICCIONARIO_DE_DATOS_STARLIFE.txt` para nombres exactos de campos, restricciones y llaves foráneas.
