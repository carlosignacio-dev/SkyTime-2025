// --- Vision-AI Assistant Logic (Visionario GEM) ---

// =========================================================
// 1. CONFIGURACIÓN DE FASTAPI (Contrato de API)
// =========================================================
const API_CONFIG = {
    // IMPORTANTE: El equipo de backend DEBE confirmar y ajustar esta URL base.
    BASE_URL: 'http://127.0.0.1:8000/api/v1', 
    ENDPOINTS: {
        METRICS: '/metrics',         // GET: Métricas clave para el dashboard
        REGION_LIST: '/regions',     // GET: Opciones para el selector de regiones
        AI_QUERY: '/ai/query'        // POST: Envío de consulta a la IA (pregunta/respuesta)
        // Nota: Los datos del mapa (/map/aod) se implementarán aquí o vía librería GIS (ej. Leaflet)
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

/**
 * Función base para la comunicación asíncrona (fetch).
 * @param {string} endpoint - El path de la API (ej. /metrics).
 */
async function fetchData(endpoint) {
    const url = `${API_CONFIG.BASE_URL}${endpoint}`;
    try {
        const response = await fetch(url);
        if (!response.ok) {
            // Manejo de errores HTTP: Fundamental para la robustez del sistema.
            throw new Error(`Error de la API en ${endpoint}: Status ${response.status}`);
        }
        return await response.json();
    } catch (error) {
        console.error(`[FASTAPI ERROR] Fallo en la conexión con ${endpoint}:`, error);
        // Fallback visual para el usuario cuando el backend falla.
        if(elements.aqiStatus) elements.aqiStatus.textContent = 'ERROR (API Offline)';
        return null;
    }
}

/**
 * Carga las métricas del dashboard (AQI, PM2.5, etc.).
 * ESPERADO: JSON como: { "aqi_value": 105, "aqi_status": "Moderado", "pm25_value": 12.5, "pm_unit": "μg/m³" }
 */
async function loadDashboardMetrics() {
    const data = await fetchData(API_CONFIG.ENDPOINTS.METRICS);
    if (data) {
        // Inyección de datos según la jerarquía visual del dashboard
        elements.aqiLarge.textContent = data.aqi_value;
        elements.aqiStatus.textContent = `${data.aqi_value} (${data.aqi_status})`;
        elements.pmValue.textContent = `${data.pm25_value} ${data.pm_unit}`;
        elements.aqiRangeText.innerHTML = `Rango: <strong>${data.aqi_status}</strong>`;
        
        // Aquí se puede agregar lógica técnica de color (Psicología del color/Alerta)
        if (data.aqi_value > 150) {
            document.getElementById('aqiModule').classList.add('alert-critical'); // Clase CSS para alerta roja
        }
        // Nota: La actualización de mapas y gráficos requiere librerías como Leaflet o Chart.js.
    }
}

/**
 * Carga la lista de regiones para los filtros.
 * ESPERADO: Array de strings: ["Región Metropolitana", "Región del Maule", ...]
 */
async function loadRegionFilters() {
    const regions = await fetchData(API_CONFIG.ENDPOINTS.REGION_LIST);
    if (regions && elements.regionList) {
        // Siempre mantener la opción "Vista Nacional" como primera
        elements.regionList.innerHTML = '<option selected>Todas las Regiones (Vista Nacional)</option>';
        regions.forEach(region => {
            const option = document.createElement('option');
            option.value = region;
            option.textContent = region;
            elements.regionList.appendChild(option);
        });
    }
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

    // 2. Ejecutar las cargas de datos desde FastAPI
    loadDashboardMetrics();
    loadRegionFilters();

    // 3. Asignar el Listener al botón de consulta de la IA
    if (elements.aiSendBtn) {
        elements.aiSendBtn.addEventListener('click', sendAIQuery);
    }
});