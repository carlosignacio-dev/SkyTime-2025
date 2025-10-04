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
  "La Florida": { lat: -33.5539, lon: -70.5984 }
};

// === FUNCIÓN DE COLOR SEGÚN AQI ===
const aqiColor = a =>
  a <= 50 ? "#00E400" :
  a <= 100 ? "#FFFF00" :
  a <= 150 ? "#FF7E00" :
  a <= 200 ? "#FF0000" :
  a <= 300 ? "#99004C" : "#7E0023";

// === EVENTO DEL BOTÓN ===
const boton = document.getElementById("btn-consultar");
let marcador = null;

boton.addEventListener("click", () => {
  const seleccion = document.getElementById("city-select").value;
  if (!seleccion || !CIUDADES[seleccion]) {
    alert("Selecciona una ciudad válida");
    return;
  }

  const { lat, lon } = CIUDADES[seleccion];
  // Simula un AQI aleatorio entre 30 y 200
  const aqi = Math.floor(Math.random() * (200 - 30 + 1)) + 30;

  // Centra el mapa
  map.setView([lat, lon], 12);

  // Borra el círculo anterior (si existía)
  if (marcador) marcador.remove();

  // Dibuja el nuevo círculo
  marcador = L.circle([lat, lon], {
    radius: 2500,
    color: aqiColor(aqi),
    fillColor: aqiColor(aqi),
    fillOpacity: 0.4
  }).addTo(map);

  // Actualiza el panel lateral
  document.getElementById("result-text").textContent =
    `AQI simulado: ${aqi} (${seleccion})`;
});
