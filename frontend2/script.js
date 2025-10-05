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
    }
};

// =========================================================
// 2. ELEMENTOS DEL DOM (Variables de Enlace)
// =========================================================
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
    
    // IA - Referencias a los elementos del NUEVO Modal Dedicado
    aiQueryInput: document.getElementById('aiQuery_input_dedicated'),
    aiSendBtn: document.getElementById('aiSend_btn_dedicated'),
    aiResponseText: document.getElementById('aiResponse_text_dedicated'),
    aiTipText: document.getElementById('ai-tip-text_dedicated'),
    
    // Objetos Modal de Bootstrap para control
    dashboardModal: new bootstrap.Modal(document.getElementById('dashboardModal'), {}),
    aiConsultationModal: new bootstrap.Modal(document.getElementById('aiConsultationModal'), {}),

    // Referencias a los elementos del DOM (Necesarios para control de estado y vista dual)
    dashboardModalElement: document.getElementById('dashboardModal'),
    aiConsultationModalElement: document.getElementById('aiConsultationModal'),
    dashboardModalDialog: document.getElementById('dashboardModalDialog'),
    aiConsultationModalDialog: document.getElementById('aiConsultationModalDialog'),
    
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
            throw new Error(`Error de la API en ${endpoint}: Status ${response.status}`);
        }
        return await response.json();
    } catch (error) {
        console.error(`[FASTAPI ERROR] Fallo en la conexión con ${endpoint}:`, error);
        if(elements.aqiStatus) elements.aqiStatus.textContent = 'ERROR (API Offline)';
        return null;
    }
}

/**
 * Carga las métricas del dashboard (AQI, PM2.5, etc.).
 */
async function loadDashboardMetrics() {
    const data = await fetchData(API_CONFIG.ENDPOINTS.METRICS);
    if (data) {
        // Inyección de datos según la jerarquía visual del dashboard
        if(elements.aqiLarge) elements.aqiLarge.textContent = data.aqi_value || 'N/A';
        if(elements.aqiStatus) elements.aqiStatus.textContent = `${data.aqi_value || 'N/A'} (${data.aqi_status || 'Desconocido'})`;
        if(elements.pmValue) elements.pmValue.textContent = `${data.pm25_value || 'N/A'} ${data.pm_unit || 'μg/m³'}`;
        if(elements.aqiRangeText) elements.aqiRangeText.innerHTML = `Rango: <strong>${data.aqi_status || 'N/A'}</strong>`;
        
        // Lógica técnica de color (Psicología del color/Alerta)
        const aqiModule = document.getElementById('aqiModule');
        if (data.aqi_value > 150) {
            if(aqiModule) aqiModule.classList.add('alert-critical'); // Clase CSS para alerta roja
        }
    }
}

/**
 * Carga la lista de regiones para los filtros.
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
// 4. LÓGICA DEL VISION-AI ANDROID (Flotante, Consulta y Vista Dual)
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

/**
 * Función que se ejecuta al clickear el Avatar Flotante.
 * Abre el Modal dedicado a la consulta de la IA, activando la Vista Dual si el Dashboard está abierto.
 */
function toggleAIConsultation() {
    // 1. Detección de Vista Dual: Chequea si el Dashboard está abierto
    const dashboardOpen = elements.dashboardModalElement.classList.contains('show');

    if (dashboardOpen) {
        // ACTIVATE DUAL VIEW: Aplica las clases CSS para mover los modales
        elements.dashboardModalElement.classList.add('dual-view');
        elements.aiConsultationModalElement.classList.add('dual-view'); 
        
        // Ocultar el backdrop del AI modal (esto se maneja con CSS pero lo forzamos aquí si es necesario)
        const aiBackdrop = elements.aiConsultationModalElement.querySelector('.modal-backdrop');
        if (aiBackdrop) {
             aiBackdrop.style.setProperty('opacity', '0', 'important');
        }
    } else {
        // Si el dashboard está cerrado, nos aseguramos que el AI modal se muestre en vista normal
        elements.dashboardModalElement.classList.remove('dual-view');
        elements.aiConsultationModalElement.classList.remove('dual-view'); 
    }
    
    // 2. Mostrar el modal de la IA
    elements.aiConsultationModal.show();
    
    // 3. Enfocar el input
    setTimeout(() => {
        if (elements.aiQueryInput) {
            elements.aiQueryInput.focus();
        }
    }, 500); 
}

/**
 * Envía la pregunta del usuario a la IA vía POST a FastAPI.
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
// 5. INICIALIZACIÓN (Entry Point y Listeners de Eventos)
// =========================================================
document.addEventListener('DOMContentLoaded', () => {
    // 1. Inicialización de la IA y Datos
    if(elements.aiTipText) {
        elements.aiTipText.textContent = tipsList[0];
        currentTipIndex = 1;
        setInterval(updateTip, 8000); // Rota el tip cada 8 segundos
    }
    loadDashboardMetrics();
    loadRegionFilters();

    // 2. Listener para el botón de consulta de la IA
    if (elements.aiSendBtn) {
        elements.aiSendBtn.addEventListener('click', sendAIQuery);
    }
    
    // 3. Listeners de Control de VISTA DUAL
    if (elements.dashboardModalElement && elements.aiConsultationModalElement) {
        
        // Listener: Cuando el modal de la IA se OCULTA, restaurar el Dashboard a vista completa.
        elements.aiConsultationModalElement.addEventListener('hidden.bs.modal', () => {
            if (elements.dashboardModalElement.classList.contains('show')) {
                elements.dashboardModalElement.classList.remove('dual-view');
            }
            elements.aiConsultationModalElement.classList.remove('dual-view');
        });
        
        // Listener: Cuando el Dashboard se CIERRA, asegurar que el AI Modal también se oculte para limpieza.
        elements.dashboardModalElement.addEventListener('hidden.bs.modal', () => {
            elements.aiConsultationModal.hide();
            elements.dashboardModalElement.classList.remove('dual-view');
            elements.aiConsultationModalElement.classList.remove('dual-view');
        });
    }
});