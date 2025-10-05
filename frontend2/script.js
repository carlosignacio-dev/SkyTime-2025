// --- Vision-AI Assistant Logic (Visionario GEM) ---

// =========================================================
// 1. CONFIGURACIÓN DE FASTAPI (Contrato de API)
// =========================================================
const API_CONFIG = {
    // 🔴 ¡CORREGIDO! El servidor Uvicorn corre en el puerto 10000
    // y los endpoints usan el prefijo /api (ej: /api/dashboard)
    BASE_URL: 'http://127.0.0.1:10000/api', 
    ENDPOINTS: {
        // Los endpoints existentes en main.py son /dashboard y /health.
        DASHBOARD: '/dashboard', 
        HEALTH_ADVICE: '/health',
        // Nota: Los endpoints originales /metrics, /regions y /ai/query no existen actualmente en el backend.
    }
};

// =========================================================
// 2. ELEMENTOS DEL DOM (Variables de Enlace)
// =========================================================
// Mapeamos todos los IDs a variables para una manipulación limpia de JS.
const elements = {
    // Métricas clave
    aqiStatus: document.getElementById('aqiStatus_value'),
    aqiLarge: document.getElementById('aqiLarge_value'),
    aqiRangeText: document.getElementById('aqiRange_text'),
    pmValue: document.getElementById('pmValue_value'),
    pmType: document.getElementById('pmType_label'),
    // Filtros
    regionList: document.getElementById('regionSelect_list'),
    dateValue: document.getElementById('dateInput_value'),
    variablesList: document.getElementById('variablesSelect_list'),
    // IA
    aiQueryInput: document.getElementById('aiQuery_input'),
    aiSendBtn: document.getElementById('aiSend_btn'),
    aiResponseText: document.getElementById('aiResponse_text'),
    aiTipText: document.getElementById('ai-tip-text'),
    aiConsultaWindow: document.getElementById('ai-consulta-window'),
    // Placeholders de gráficos
    nasaMapContainer: document.getElementById('nasaMapContainer'),
    mainChartPlaceholder: document.getElementById('mainChartPlaceholder'),
    modalChartPlaceholder: document.getElementById('modalChartPlaceholder'),
};

// =========================================================
// 3. LÓGICA DE CARGA DE DATOS (Interacción Asíncrona)
// =========================================================
// Variable global para mantener la instancia del mapa
let mapInstance = null;
const DEFAULT_LAT = -33.4; // Santiago, Chile
const DEFAULT_LON = -70.6; 
let regionCircleMarker = null; // NUEVO: Variable global para el círculo de demarcación

/**
 * Inicializa el mapa usando Leaflet y establece la capa base.
 * @param {number} lat - Latitud de centrado.
 * @param {number} lon - Longitud de centrado.
 */
function initMap(lat = DEFAULT_LAT, lon = DEFAULT_LON) {
    if (mapInstance) {
        mapInstance.remove(); // Remueve el mapa anterior si ya existía
    }
     // 🔴 NUEVO: Remover el círculo si existe (prevención)
    if (regionCircleMarker) {
        regionCircleMarker.remove();
        regionCircleMarker = null;
    }
    
    // 1. Dibuja el mapa en el contenedor 'nasaMapContainer'
    mapInstance = L.map('nasaMapContainer').setView([lat, lon], 7); // 7 es un zoom adecuado para Chile central
    
    // 2. Añade la capa base (OpenStreetMap)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap'
    }).addTo(mapInstance);
    
    // Opcional: Remueve el texto placeholder para mostrar solo el mapa
    const placeholderText = elements.nasaMapContainer.querySelector('p');
    if (placeholderText) placeholderText.remove();
    
    console.log("[MAP] Leaflet map initialized.");
}
/**
 * Función base para la comunicación asíncrona (fetch).
 * Acepta un objeto de parámetros y construye la URL correctamente.
 * @param {string} endpoint - El path de la API (ej. /dashboard).
 * @param {Object} params - Objeto de parámetros de consulta (ej. {lat: -33, lon: -70}).
 */
async function fetchData(endpoint, params = {}) {
    let url = `${API_CONFIG.BASE_URL}${endpoint}`;
    
    // 🟢 NUEVO: Construir la cadena de consulta (Query String: ?lat=X&lon=Y)
    const query = new URLSearchParams(params).toString();
    if (query) {
        url += `?${query}`; 
    }
    
    try {
        const response = await fetch(url);
        if (!response.ok) {
            // Manejo de errores HTTP. El 422 será atrapado aquí.
            throw new Error(`Error de la API en ${endpoint}: Status ${response.status}`);
        }
        return await response.json();
    } catch (error) {
        console.error(`[FASTAPI ERROR] Fallo en la conexión con ${endpoint}:`, error);
        if(elements.aqiStatus) elements.aqiStatus.textContent = 'ERROR (API Offline/Invalid Data)';
        return null;
    }
}

/**
 * Carga las métricas del dashboard (AQI, PM2.5, etc.).
 * ESPERADO: JSON como: { "aqi_value": 105, "aqi_status": "Moderado", "pm25_value": 12.5, "pm_unit": "μg/m³" }
 */
async function loadDashboardMetrics(lat, lon, name, color, aqiBase) {
    // La función fetchData debe ser capaz de manejar los parámetros que le envías
         const data = await fetchData(API_CONFIG.ENDPOINTS.DASHBOARD, {
         lat: lat,
         lon: lon,
         name: name
    }); 
     
    if (data && data.air_quality && data.air_quality.length > 0) {

        // Usamos el último valor de AQI devuelto por tu backend
        const latestAqi = data.air_quality[data.air_quality.length - 1].aqi;

        // Simulación: Mapear el AQI real (máx 180) a un Nivel de Contaminación (1-100)
        const contaminationLevel = Math.min(100, Math.round((latestAqi / 180) * 100));
 
        if (mapInstance) {
            // 1. Limpiar el círculo anterior, si existe
            if (regionCircleMarker) {
                regionCircleMarker.remove();
            }

             regionCircleMarker = L.circle([lat, lon], {
                color: color,           // <--- USAMOS EL COLOR DE LA REGIÓN
                fillColor: color,       // <--- USAMOS EL COLOR DE LA REGIÓN
                fillOpacity: 0.2,
                radius: 50000 
            }).addTo(mapInstance);
            const popupContent = `
                <div style="text-align: center;">
                    <strong>📍 ${name}</strong><br>
                    <span style="font-size: 1.5em; font-weight: bold; color: ${contaminationLevel > 70 ? 'red' : (contaminationLevel > 30 ? 'orange' : 'green')};">
                        Nivel Contaminación: ${contaminationLevel}/100
                    </span>
                    <br><small>(AQI Real: ${latestAqi})</small>
                 </div>
        `;
 
            // Solo vincula el popup, NO lo abras inmediatamente
            regionCircleMarker.bindPopup(popupContent); 

            // 3. Centrar y ajustar el zoom
            mapInstance.flyToBounds(regionCircleMarker.getBounds(), {
                padding: [50, 50],
                duration: 1.5
        });
            
            setTimeout(() => {
            regionCircleMarker.openPopup(); 
    }, 100); 

    }
    
    } else {
    console.warn("No se recibieron datos válidos de /api/dashboard.");
 }
}

const REGION_COORDINATES = {
    // Puedes añadir más regiones aquí
    "Vista Nacional": { 
        name: "Santiago (Nacional)", 
        lat: -33.4, 
        lon: -70.6, 
        color: '#007bff',      // Azul
        simulated_aqi_base: 80 // AQI Base
    },
    "Región Metropolitana": { 
        name: "Santiago", 
        lat: -33.45, 
        lon: -70.67, 
        color: '#dc3545',      // Rojo
        simulated_aqi_base: 140 // AQI Base Alto
    },
    "Antofagasta": { 
        name: "Antofagasta", 
        lat: -23.65, 
        lon: -70.40, 
        color: '#ffc107',      // Amarillo
        simulated_aqi_base: 55 // AQI Base Bajo
    },
    "Valparaíso": { 
        name: "Valparaíso", 
        lat: -33.04, 
        lon: -71.61, 
        color: '#28a745',      // Verde
        simulated_aqi_base: 95 // AQI Base Medio
    },
};

/**
 * Carga la lista de regiones para los filtros.
 * ESPERADO: Array de strings: ["Región Metropolitana", "Región del Maule", ...]
 */
async function loadRegionFilters() {
    const regions = Object.keys(REGION_COORDINATES);
    if (regions && elements.regionList) {
        elements.regionList.innerHTML = ''; // Limpiar opciones
        regions.forEach(regionName => {
            const option = document.createElement('option');
            option.value = regionName;
            option.textContent = regionName;
            elements.regionList.appendChild(option);
        });
    }
}

function handleRegionChange() {
    const selectedRegionName = elements.regionList.value;
    const coords = REGION_COORDINATES[selectedRegionName] || REGION_COORDINATES["Vista Nacional"];
    
    // 1. Actualiza el mapa
    initMap(coords.lat, coords.lon);
    
    // 2. Recarga las métricas con las nuevas coordenadas
    loadDashboardMetrics(
        coords.lat, 
        coords.lon, 
        coords.name, 
        coords.color, 
        coords.simulated_aqi_base
    );
    
    console.log(`[UI] Cambiando a región: ${coords.name} (${coords.lat}, ${coords.lon})`);
}

// =========================================================
// 4. LÓGICA DEL VISION-AI ANDROID (Persistencia y Consulta)
// =========================================================

// Tips de marca y tecnicismos (lógica de animación local)
const tipsList = [
    "TIP: El AQI elevado de PM2.5 demanda activar la ventilación con filtros HEPA. Su salud es nuestra prioridad.",
    "TIP: La luz de borde (rim light) en el satélite indica una hora mágica, ideal para la adquisición de datos de alta precisión.",
    "TIP: Una composición áurea garantiza que la jerarquía visual de su dashboard sea impecable. Priorice siempre la lectura.",
    "TIP: La gradación de color cinemática (2.35:1) debe reflejar nuestra emoción clave: Confianza y Seriedad Operacional.",
    "TIP: Revise el historial de NO₂. Valores altos en la noche podrían indicar patrones de tráfico pesado o industrial. Analice la textura superficial.",
];

let currentTipIndex = 0;

function updateTip() {
    if (!elements.aiTipText) return;
    elements.aiTipText.classList.add('fading');

    setTimeout(() => {
        elements.aiTipText.textContent = tipsList[currentTipIndex];
        currentTipIndex = (currentTipIndex + 1) % tipsList.length;
        elements.aiTipText.classList.remove('fading');
    }, 500);
}

// Controla la visibilidad de la ventana de chat del IA.
function toggleAIConsultation() {
    const currentDisplay = elements.aiConsultaWindow.style.display;
    elements.aiConsultaWindow.style.display = currentDisplay === 'none' || currentDisplay === '' ? 'block' : 'none';
    elements.aiResponseText.textContent = ''; // Limpiar respuesta al abrir/cerrar
}

/**
 * Envía la pregunta del usuario a la IA vía POST a FastAPI.
 * ESPERADO: Respuesta con { "response": "..." }
 */
async function sendAIQuery() {
    const query = elements.aiQueryInput.value.trim();
    if (!query) return;

    elements.aiResponseText.textContent = 'Vision-AI analizando...';
    elements.aiSendBtn.disabled = true;

    try {
        const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.AI_QUERY}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: query })
        });

        const data = await response.json();
        
        // Inyecta la respuesta del backend directamente en el DOM
        elements.aiResponseText.textContent = data.response || "Error: El backend de la IA no devolvió una respuesta válida.";
        
    } catch (error) {
        console.error("Error en la consulta del IA:", error);
        elements.aiResponseText.textContent = "Error de conexión con el backend del IA. Verifique la URL de la API.";
    } finally {
        elements.aiSendBtn.disabled = false;
        elements.aiQueryInput.value = ''; // Limpiar input para la próxima consulta
    }
}

// =========================================================
// 5. INICIALIZACIÓN (Entry Point)
// =========================================================
document.addEventListener('DOMContentLoaded', () => {
    // 1. Inicializar la animación del Android (loop de tips)
    if(elements.aiTipText) {
        elements.aiTipText.textContent = tipsList[0];
        currentTipIndex = 1;
        setInterval(updateTip, 8000); // Rota el tip cada 8 segundos
    }
     // 🟢 NUEVO: 4. Asignar el Listener de cambio de región
    if (elements.regionList) {
        elements.regionList.addEventListener('change', handleRegionChange);
    }
    // 5. Cargar las métricas iniciales (usando los defaults)
    loadRegionFilters(); // Primero carga las opciones del select
    handleRegionChange();

    // 2. Ejecutar las cargas de datos desde FastAPI
    loadDashboardMetrics();
    loadRegionFilters();
     // 🟢 NUEVO: 1. Inicializar el mapa al cargar la página
    initMap(DEFAULT_LAT, DEFAULT_LON);

    // 3. Asignar el Listener al botón de consulta de la IA
    if (elements.aiSendBtn) {
        elements.aiSendBtn.addEventListener('click', sendAIQuery);
    }
});