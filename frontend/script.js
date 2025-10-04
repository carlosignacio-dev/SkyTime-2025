// === CONFIGURACIÓN INICIAL DEL MAPA ===
const map = L.map('map').setView([-33.45, -70.6667], 11);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

// === DATOS DE CIUDADES (simples coordenadas) ===
const CIUDADES = {
  "Santiago": { lat: -33.45, lon: -70.6667 },
  "Iquique": { lat: -20.2133, lon: -70.1503 },
  "Puente Alto": { lat: -33.6117, lon: -70.5758 },
  "La Florida": { lat: -33.5539, lon: -70.5984 },
 // Ciudades de EE. UU. (Alta probabilidad de datos TEMPO)
  "New York": { lat: 40.7128, lon: -74.0060 },
  "Los Angeles": { lat: 34.0522, lon: -118.2437 },
  "Washington D.C.": { lat: 38.9072, lon: -77.0369 },
  "Seattle": { lat: 47.6062, lon: -122.3321 },
  "Houston": { lat: 29.7604, lon: -95.3698 },
};

// === FUNCIÓN DE COLOR SEGÚN AQI ===
const aqiColor = a =>
  a <= 50 ? "#00E400" :
  a <= 100 ? "#FFFF00" :
  a <= 150 ? "#FF7E00" :
  a <= 200 ? "#FF0000" :
  a <= 300 ? "#99004C" : "#7E0023";

// === EVENTO DEL BOTÓN: ahora consulta la API ===
const boton = document.getElementById("btn-consultar");
let marcador = null;

async function consultar() {
  console.log("✅ Botón presionado");
  const seleccion = document.getElementById("city-select").value;
  console.log("Ciudad seleccionada:", seleccion);
  if (!seleccion || !CIUDADES[seleccion]) { alert("Selecciona una ciudad válida"); return; }

  const { lat, lon } = CIUDADES[seleccion];

  try {
    const urlDash = `http://127.0.0.1:10000/api/dashboard?lat=${lat}&lon=${lon}&name=${encodeURIComponent(seleccion)}`;
    console.log("Consultando dashboard:", urlDash);
    const resDash = await fetch(urlDash);
    console.log("Status dashboard:", resDash.status);
    if (!resDash.ok) throw new Error(`API dashboard ${resDash.status}`);
    const data = await resDash.json();
    console.log("Data dashboard:", data);

    const serie = data.air_quality || [];
    if (!serie.length) throw new Error("Sin datos de air_quality");
    const last = serie[serie.length - 1];
    const aqi = last.aqi ?? 0;
    console.log("AQI obtenido:", aqi, "Fuente:", last.data_source);

    // Dibuja círculo
    map.setView([lat, lon], 12);
    if (marcador) marcador.remove();
    marcador = L.circle([lat, lon], {
      radius: 2500,
      color: aqiColor(aqi),
      fillColor: aqiColor(aqi),
      fillOpacity: 0.4
    }).addTo(map).bindPopup(`AQI ${aqi} • ${seleccion} <br/>Fuente: ${last.data_source || "N/A"}`).openPopup();

    // Categoría / recomendación
    const urlHealth = `http://127.0.0.1:10000/api/health?aqi=${aqi}`;
    console.log("Consultando health:", urlHealth);
    const resHealth = await fetch(urlHealth);
    console.log("Status health:", resHealth.status);
    const h = await resHealth.json().catch(() => ({}));
    const cat = h?.aqi?.name || "N/A";
    const advice = h?.aqi?.health_message || "";

    document.getElementById("result-text").textContent =
      `Ciudad: ${seleccion} | AQI: ${aqi} (${cat}) • ${advice}`;
    console.log("✅ Render listo");
  } catch (err) {
    console.error("❌ Error en consultar():", err);
    document.getElementById("result-text").textContent = `Error: ${err.message}`;
  }
}


boton.addEventListener("click", consultar);