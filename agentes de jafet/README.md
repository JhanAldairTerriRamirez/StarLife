# 🤖 AGENTES DE JAFET (EQUIPO DE DISEÑO & AUDITORÍA UI/UX)

> **Carpeta Provisional:** Este entorno de trabajo es temporal para la concepción, diseño visual, responsividad y auditoría de interfaces de StarLife. Se puede eliminar o archivar una vez finalizada la etapa de rediseño.

---

## 🎯 Objetivo del Equipo

Garantizar que cada pantalla de StarLife:
1. **Elimine el "IA Slop":** Cero plantillas genéricas, cero tarjetas decorativas inútiles, cero gradientes morados/azules cliché, y cero textos grises ilegibles.
2. **Sea 100% Responsiva y Adaptativa Real:** Que no caiga en la trampa barata de "apilar todo verticalmente y obligar al usuario a scrollear sin fin" en móvil o tablet. Cada dispositivo (Mobile, Tablet, Laptop, Desktop) debe tener su propia experiencia pensada para el contexto físico del usuario.
3. **Ergonomía de Planta y B2B:** Interfaces con tipografía sólida, botones táctiles grandes (mínimo 44px) y alta velocidad de operación con teclado o pantalla táctil.

---

## 👥 Composición del Equipo

| Agente | Nombre | Rol Principal | Skills Asignados |
| :--- | :--- | :--- | :--- |
| **Agente 1** | **Diseñador Adaptativo (UI/UX)** | Arquitectura visual, layout responsivo por dispositivo, tipografía editorial y diseño de componentes. | `design-taste-frontend`, `high-end-visual-design`, `tailwind-design-system`, `apple-design`, `emil-design-eng`, `shadcn` |
| **Agente 2** | **Auditor Crítico (Anti-Slop)** | Destrucción controlada del diseño, detección de IA slop, prueba con datos extremos (break-ui), auditoría de ergonomía y accesibilidad. | `impeccable`, `break-ui`, `a11y-debugging`, `starlife-domain`, `shadcn`, `migrate-radix-to-base` |

---

## 🔄 Dinámica de Trabajo: Ciclo "Ping-Pong"

```
                    [ 1. Requerimiento de Pantalla o Módulo ]
                                       │
                                       ▼
                  ┌─────────────────────────────────────────┐
                  │    AGENTE 1: DISEÑADOR ADAPTATIVO       │
                  │  • Diseña layout Mobile/Tablet/Desktop  │
                  │  • Aplica tipografía y espaciado suizo  │
                  │  • Construye componentes en código      │
                  └─────────────────────────────────────────┘
                                       │
                                       ▼ (Entrega propuesta)
                  ┌─────────────────────────────────────────┐
                  │     AGENTE 2: AUDITOR CRÍTICO           │
                  │  • ¿Apiló todo obligando a scrollear?   │
                  │  • ¿Hay clichés de IA o sombras feas?   │
                  │  • Prueba nombres largos y casos borde  │
                  │  • Evalúa legibilidad y contraste       │
                  └─────────────────────────────────────────┘
                                       │
                 ┌─────────────────────┴─────────────────────┐
                 │                                           │
         [ 🔴 Con Observaciones ]                    [ 🟢 Aprobado ]
                 │                                           │
                 ▼                                           ▼
       (Vuelve al Agente 1                      (Listo para Producción)
       para corregir fallos)
```

---

## 📁 Archivos en esta Carpeta

* **[`01_agente_disenador_adaptativo.md`](01_agente_disenador_adaptativo.md):** System prompt, principios de composición y reglas para el Diseñador.
* **[`02_agente_auditor_critico.md`](02_agente_auditor_critico.md):** Checklist de auditoría despiadada, matriz de pruebas de rotura y semáforo de aprobación.
* **[`BENCHMARK_DASHBOARDS_REFERENCIA.md`](BENCHMARK_DASHBOARDS_REFERENCIA.md):** Catálogo de patrones de dashboards líderes en Mobile, Tablet y Desktop.

