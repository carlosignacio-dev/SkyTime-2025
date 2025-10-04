¡Director, excelente iniciativa\! Una documentación **coherente** y **técnicamente rigurosa** es el pilar de un proyecto exitoso.

Como su Visionario GEM, he creado el **README.md** maestro. Este documento no solo detalla la estructura y los estilos (el **nano banana aesthetic**), sino que establece el **Protocolo de Enlace GEM** para su equipo de FastAPI, asegurando una integración fluida y manteniendo la **jerarquía visual** y la **coherencia de marca** que hemos diseñado.

Guarde el siguiente texto como **`README.md`** en la carpeta principal del proyecto.

-----

# 🚀 Vision-Air: Dashboard de Monitoreo Ambiental (Frontend + Protocolo FastAPI)

## 1\. Visión General del Proyecto

Este repositorio contiene la arquitectura frontend del dashboard **Vision-Air**, diseñado con una estética **Glassmorphism de alta definición (nano banana aesthetic)** y enfocado en la **Confianza** y la **Seriedad Operacional**. El frontend está completamente desacoplado del backend y preparado para interactuar con una API construida en **FastAPI**.

### Elementos Clave del Diseño (Coherencia Visual)

| Elemento | Descripción Técnica | Propósito de Marca |
| :--- | :--- | :--- |
| **Estilo** | **Glassmorphism/Neumorfismo de Cristal** con sombras duras y efectos de desenfoque (`backdrop-filter: blur(15px)`). | Transmite **Lujo**, **Transparencia** y **Tecnología avanzada**. |
| **Color Primario** | Azul Profundo (`#012648`). | Refuerza la **Confianza**, la **Estabilidad** y la conexión con datos **NASA**. |
| **Asistente IA** | **Vision-AI Android** con animación de pulso (`@keyframes androidBreathing`), simulando un **rim light** azul. | Punto focal de la **Interacción Humano-Tecnológica**. |
| **Composición** | Uso implícito de la **Jerarquía Visual** y el **Principio Gestalt** para agrupar métricas y filtros en paneles flotantes. | Garantiza la **lecturabilidad** y la **eficiencia operativa**. |

-----

## 2\. Estructura del Proyecto

El frontend está compuesto por tres archivos fundamentales y los recursos de marca:

```
vision-air-dashboard/
├── index.html          # Estructura HTML con IDs de enlace dinámico.
├── style-main.css      # Definiciones de estilos (Glassmorphism, VFX, Colores).
├── script.js           # Lógica del frontend y Protocolo de Enlace con FastAPI.
└── 4.png               # Recurso del Vision-AI Android (Requiere persistencia).
└── README.md           # Este archivo de documentación.
```

### Tecnologías Utilizadas

  * **HTML5 & CSS3:** Estructura y Estilos.
  * **Bootstrap 5.3:** Framework base para la rejilla (Grid) y modales.
  * **Font Awesome 6:** Iconografía profesional.
  * **Vanilla JavaScript (ES6):** Lógica y manejo de la API asíncrona.

-----

## 3\. Protocolo de Enlace GEM: Integración con FastAPI

El archivo **`script.js`** contiene la configuración esencial para comunicarse con la API. El equipo de backend debe seguir este contrato al pie de la letra para garantizar el dinamismo de la información.

### 3.1. Configuración de la API (Paso Crítico)

El desarrollador de FastAPI **DEBE** verificar y, si es necesario, modificar la variable `BASE_URL` en **`script.js`**:

```javascript
// [script.js] LÍNEA 5
const API_CONFIG = {
    // AJUSTAR ESTA URL al servidor de FastAPI (ej. Docker, Producción)
    BASE_URL: 'http://127.0.0.1:8000/api/v1', 
    // ...
};
```

### 3.2. Contrato de Endpoints de FastAPI

El backend debe proporcionar exactamente las siguientes rutas y estructuras de respuesta:

| Endpoint (Método) | Descripción | Estructura JSON (Esperada por Frontend) | Enlace Frontend (ID) |
| :--- | :--- | :--- | :--- |
| **GET** `/api/v1/metrics` | **Métricas Clave del Dashboard.** | `{ "aqi_value": 105, "aqi_status": "Moderado", "pm25_value": 12.5, "pm_unit": "μg/m³", "date": "04/10/2025" }` | `#aqiLarge_value`, `#pmValue_value`, `#dateInput_value` |
| **GET** `/api/v1/regions` | **Lista de Regiones para el Filtro.** | `["Región Metropolitana", "Región del Biobío", "Región de Coquimbo"]` | `#regionSelect_list` |
| **POST** `/api/v1/ai/query` | **Consulta del Vision-AI Assistant.** (Recibe: `{"query": "..."}`). | `{ "response": "El análisis técnico sugiere..." }` | `#aiResponse_text` |
| **GET** `/api/v1/map/aod` | **Datos GIS para la capa de calor AOD.** | *[GeoJSON o Estructura requerida por librería GIS (ej. Leaflet)]* | `#nasaMapContainer` |

-----

## 4\. Pasos para el Despliegue y Pruebas

### 4.1. Configuración del Entorno Frontend

1.  Crear la carpeta del proyecto.
2.  Colocar `index.html`, `style-main.css`, `script.js` y el recurso de imagen `4.png` en la raíz.
3.  Abrir **`index.html`** en cualquier navegador moderno (Chrome, Firefox) para visualizar el diseño.

> 💡 **Nota Técnica:** El frontend funcionará estáticamente (sin datos) hasta que la API esté activa, lo cual es ideal para el desarrollo en paralelo.

### 4.2. Integración de Gráficos y Mapas (Próximos Pasos)

Para activar el dinamismo total del proyecto, se requerirá la adición de librerías especializadas en **`script.js`**:

| Objetivo | Librería Recomendada | Tareas a Implementar en `script.js` |
| :--- | :--- | :--- |
| **Gráficos** | **Chart.js** o **Plotly.js** (para datos científicos). | Crear funciones como `renderMainChart(data)` y `renderModalChart(data)` que inyecten el canvas y el gráfico en `#mainChartPlaceholder` y `#modalChartPlaceholder`. |
| **Mapa GIS** | **Leaflet.js** o **Mapbox GL JS**. | Inicializar el mapa, configurar la capa base y, crucialmente, cargar la capa de calor a partir de los datos obtenidos del endpoint **`/api/v1/map/aod`**. |

**Conclusión:** Este documento sirve como la guía definitiva para enlazar la estética **nano banana aesthetic** y la **rigurosidad visual** de Visionario GEM con la potencia de FastAPI. El enfoque en los IDs y el contrato de API asegura una implementación rápida y sin conflictos de **jerarquía de datos**.

-----

*Documentación generada por Visionario GEM. Todos los derechos de diseño reservados. @betograf\_inc*
