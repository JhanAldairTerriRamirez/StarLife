# 💧 StarLife S.A.C. - Sistema Web de Gestión Operativa y Comercial

Sistema web integral desarrollado para la gestión operativa, logística B2B, control de planta, arqueo de caja y balance del parque de envases retornables de **StarLife S.A.C.** (Chimbote y Nuevo Chimbote, Áncash, Perú).

---

## 📌 Contexto del Negocio y Dominio

**StarLife S.A.C.** opera una planta de purificación, envasado y distribución mayorista de agua de mesa en bidones retornables de 20 litros (policarbonato), bidones descartables y accesorios.

El sistema comprende **5 módulos interconectados** basados en el levantamiento de información y diccionario de datos técnico (3FN):
1. **Seguridad y Control de Acceso (RBAC):** Roles (`ADMINISTRADOR`, `SUPERVISOR_PLANTA`, `CAJERO`, `CHOFER`, `CLIENTE_B2B`).
2. **Gestión Comercial B2B y Pedidos:** Catálogo mayorista, emisión de pedidos (mínimo 5 unidades), direcciones geolocalizadas y política de **canje físico 1×1 multimarca de envases vacíos/llenos**.
3. **Gestión Financiera y Caja de Planta:** Apertura y cierre de turnos (`CAJA_TURNO`), gastos operativos (combustible, viáticos) y conciliación multicanal de pagos (Efectivo, Yape/Plin, transferencias).
4. **Logística y Despacho en Ruta:** Hojas de ruta diarias (`HOJA_RUTA`), secuencia y horario de paradas (`PARADA_RUTA`) y registro formal de roturas o mermas de envases (`REGISTRO_MERMA`).
5. **Inventario de Planta y Auditoría:** Balance permanente del parque patrimonial de **500 bidones**, control de mermas y auditoría de cuadre diario físico vs. teórico (`CUADRE_DIARIO_INVENTARIO`).

---

## 🏗️ Arquitectura del Software

### 🎨 Frontend (Client App)
* **Arquitectura:** Modular orientada a características (**Feature-Driven / Vertical Slices**).
* **Tecnologías:** React 18, Vite, Tailwind CSS, React Router DOM v6, Lucide React, Recharts.
* **Organización:** Vistas y componentes agrupados por perfil de usuario (`landing`, `auth`, `cliente`, `planta`, `repartidor`), evitando carpetas dispersas o traducciones confusas.

### ⚙️ Backend (API REST)
* **Arquitectura:** Arquitectura en capas modular (**Layered Modular Architecture**): Rutas $\rightarrow$ Middlewares $\rightarrow$ Controladores $\rightarrow$ Servicios (Lógica de Negocio) $\rightarrow$ Acceso a Datos (Prisma ORM).
* **Tecnologías:** Node.js, Express.js, Prisma ORM, Supabase (PostgreSQL).

---

## 📁 Estructura del Repositorio

```plaintext
StarLife/
├── frontend/                     # Aplicación SPA en React + Vite
│   ├── src/
│   │   ├── api/                  # Clientes y servicios HTTP (conexión con Backend)
│   │   ├── assets/               # Recursos multimedia (imágenes, logos de la marca)
│   │   ├── components/           # Componentes UI globales y layouts
│   │   │   ├── layout/           # Estructuras de navegación comunes
│   │   │   └── ui/               # Botones, modales, badges y cards base
│   │   ├── context/              # Contextos de estado global
│   │   ├── hooks/                # Custom hooks reutilizables
│   │   ├── modules/              # Vistas y componentes agrupados por dominio/rol
│   │   │   ├── auth/             # Login, Registro y recuperación de contraseña
│   │   │   ├── cliente/          # Panel B2B, nuevo pedido e historial
│   │   │   ├── landing/          # Portal web público comercial
│   │   │   ├── planta/           # Caja diaria, inventario de bidones y estadísticas
│   │   │   └── repartidor/       # Hoja de ruta móvil y confirmación de paradas
│   │   ├── utils/                # Utilidades, mock data y helpers
│   │   ├── App.jsx               # Enrutamiento centralizado
│   │   ├── index.css             # Estilos globales y tokens
│   │   └── main.jsx              # Montaje raíz de la aplicación
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
│
├── backend/                      # Servidor y API REST (Node.js + Express)
│   ├── prisma/                   # Modelos de base de datos y migraciones
│   │   └── schema.prisma         # Esquema de 18 entidades (Supabase PostgreSQL)
│   ├── src/
│   │   ├── config/               # Variables de entorno y conexión a base de datos
│   │   ├── middlewares/          # JWT, control de roles (RBAC) y manejo de errores
│   │   ├── modules/              # Lógica separada por dominio
│   │   │   ├── auth/             # Autenticación y registro B2B
│   │   │   ├── caja/             # Turnos, gastos y pagos
│   │   │   ├── clientes/         # Directorio corporativo y direcciones
│   │   │   ├── inventario/       # Balance de 500 bidones y auditorías
│   │   │   ├── logistica/        # Vehículos, rutas y mermas
│   │   │   ├── pedidos/          # Órdenes de compra e intercambio 1x1
│   │   │   └── reportes/         # Indicadores y KPIs
│   │   └── utils/                # Respuestas estándar y helpers
│
├── DICCIONARIO_DE_DATOS_STARLIFE.txt  # Especificación técnica relacional (18 tablas)
├── INTEGRADOR I.docx                  # Documento del proyecto académico / SRS
└── README.md                          # Documentación del proyecto
```

---

## 🚀 Puesta en Marcha (Desarrollo Local)

### Prerrequisitos
* [Node.js](https://nodejs.org/) (versión 18 o superior)
* `npm` (incluido con Node.js)

### 1. Clonar el repositorio
```bash
git clone https://github.com/JhanAldairTerriRamirez/StarLife.git
cd StarLife
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
La aplicación cliente iniciará en `http://localhost:5173`.

### 3. Backend (Estructura preparada)
```bash
cd backend
# Listo para la instalación de dependencias y configuración de Supabase
```

---

## 📋 Reglas Fundamentales del Negocio
1. **Balance Invariable de 500 Envases:** El total de envases llenos en planta, vacíos en planta, en custodia de clientes y mermas siempre debe cuadrar con 500 unidades.
2. **Pedido Mínimo B2B:** El volumen mínimo por despacho mayorista es de 5 bidones de 20L.
3. **Inmutabilidad de Precios:** Los precios de venta se fijan al emitir la orden para proteger los registros históricos.
4. **Validación de Pagos Digitales:** Todo voucher de Yape/Plin o transferencia requiere validación formal en caja antes de cerrar la venta.
