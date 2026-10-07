# Carpeta de Personalización del Agente (.agents)

Esta carpeta contiene las configuraciones, **skills** (habilidades) y **rules** (reglas) personalizadas del proyecto **StarLife** para el asistente de inteligencia artificial (Antigravity / Gemini Agent).

---

## 📂 Estructura de la carpeta

```plaintext
.agents/
├── README.md               # Este archivo explicativo
├── skills/                 # Habilidades y procedimientos guiados paso a paso
│   └── <nombre-skill>/
│       ├── SKILL.md        # Archivo obligatorio con frontmatter (YAML) e instrucciones
│       ├── scripts/        # (Opcional) Scripts automatizados
│       ├── examples/       # (Opcional) Ejemplos de código o casos de uso
│       └── references/     # (Opcional) Documentación extendida
└── rules/                  # Reglas de estilo y directivas que aplican al código
    └── coding-standards.md
```

---

## 🛠️ ¿Cómo agregar una nueva Skill?

1. Crea una subcarpeta dentro de `.agents/skills/` con el nombre de tu skill en minúsculas y separado por guiones (por ejemplo: `.agents/skills/mi-nueva-skill/`).
2. Crea el archivo obligatorio `SKILL.md` dentro de esa carpeta.
3. El archivo `SKILL.md` **debe comenzar** con un encabezado YAML frontmatter con `name` y `description`:

```markdown
---
name: nombre-de-la-skill
description: >-
  Explica en tercera persona qué hace la skill y cuándo debe activarse.
  Ejemplo: "Use this skill when developing or testing API endpoints for StarLife."
---

# Título de la Skill

Instrucciones claras y paso a paso para el agente...
```
