# Reglas de Desarrollo y Estilo de Código - StarLife

## 1. Frontend (React + Vite + Tailwind CSS)
- **Componentes modulares:** Mantener componentes enfocados, divididos en `componentes/estructura/`, `componentes/comunes/`, etc.
- **Diseño visual:** Seguir el sistema de diseño oscuro / premium con paletas de color en HSL o Tailwind (`slate`, `sky`, `cyan`, `emerald`).
- **Navegación:** Usar `react-router-dom` para rutas y subrutas protegidas.
- **Iconografía:** Usar `lucide-react`.

## 2. Variables de Entorno
- En el frontend, cualquier variable accesible en el navegador debe comenzar con `VITE_`.
- Nunca commitear archivos `.env` reales que contengan claves secretas; usar `.env.example` para documentar las variables necesarias.

## 3. Modelo de Datos
- Seguir la estructura y nombres definidos en `DICCIONARIO_DE_DATOS_STARLIFE.txt`.
