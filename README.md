# StarLife - Plataforma de Gestión y Distribución

Plataforma web integral diseñada para la gestión operativa, logística y comercial de **StarLife** (distribución y producción de agua purificada). El sistema abarca desde la captación comercial y autogestión de clientes B2B, hasta el control de planta y hojas de ruta para repartidores.

---

## 🚀 Módulos del Sistema

1. **Página Principal (Landing Page) & Autenticación**
   - Presentación de productos, servicios y planes de StarLife.
   - Acceso al sistema (Login) y registro de clientes.

2. **Portal Clientes B2B (`/cliente`)**
   - Panel de control de cliente con métricas de consumo y pedidos activos.
   - Formulario interactivo para generación de nuevos pedidos (bidones, recargas, dispensadores).
   - Historial detallado de pedidos con estados y comprobantes.

3. **Operaciones de Planta (`/planta`)**
   - Control de caja diaria (ingresos, egresos y arqueo en tiempo real).
   - Inventario de planta (stock de bidones llenos, vacíos, averiados y producción).
   - Estadísticas operativas y reportes de rendimiento.

4. **Hoja de Ruta Móvil (`/reparto`)**
   - Interfaz optimizada para móviles para conductores/repartidores.
   - Lista priorizada de entregas, navegación y confirmación de recepción.

---

## 📁 Estructura del Proyecto

```plaintext
StarLife/
├── frontend/                   # Aplicación cliente (React + Vite + Tailwind CSS)
│   ├── public/                 # Recursos públicos y estáticos (imágenes, logos)
│   ├── src/
│   │   ├── componentes/        # Componentes reutilizables y layouts
│   │   ├── paginas/            # Vistas principales de los módulos
│   │   ├── utilidades/         # Datos mock, helpers y utilidades
│   │   ├── servicios/          # Conexión con APIs (en desarrollo)
│   │   ├── contexto/           # Estados globales React Context (en desarrollo)
│   │   ├── ganchos/            # Custom hooks (en desarrollo)
│   │   ├── App.jsx             # Enrutamiento principal
│   │   └── main.jsx            # Punto de entrada de React
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
├── backend/                    # Servidor y API REST (en desarrollo)
├── DICCIONARIO_DE_DATOS_...txt # Diccionario y esquema de base de datos
├── .gitignore                  # Reglas de exclusión para Git
├── README.md                   # Documentación general
└── package.json                # Scripts centralizados de ejecución
```

---

## 🛠️ Tecnologías Utilizadas

- **Frontend:**
  - [React 18](https://react.dev/)
  - [Vite](https://vitejs.dev/)
  - [Tailwind CSS](https://tailwindcss.com/)
  - [React Router DOM v6](https://reactrouter.com/)
  - [Lucide React](https://lucide.dev/) (iconos vectoriales)
  - [Recharts](https://recharts.org/) (gráficos y visualización de datos)

---

## 💻 Instalación y Uso Local

### Prerrequisitos
- [Node.js](https://nodejs.org/) (versión 18 o superior recomendada)
- `npm` (incluido con Node.js)

### Pasos de ejecución

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/TU_USUARIO/TU_REPOSITORIO.git
   cd StarLife
   ```

2. **Instalar dependencias del frontend:**
   ```bash
   npm run install:frontend
   # o directamente:
   cd frontend && npm install
   ```

3. **Iniciar en modo desarrollo:**
   - Desde la raíz:
     ```bash
     npm run dev
     ```
   - O entrando a la carpeta frontend:
     ```bash
     cd frontend
     npm run dev
     ```
   La aplicación se abrirá en `http://localhost:5173`.

4. **Compilar para producción:**
   ```bash
   npm run build
   ```

---

## 📄 Licencia

Este proyecto es de uso privado para StarLife.
