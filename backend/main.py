# main.py
import os
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta

import aiohttp
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

# ================== Config básica ==================
load_dotenv()
NASA_TOKEN = os.getenv("NASA_TOKEN")  # puede ser None

app = FastAPI(title="SkyTime API", version="0.2.0")

# CORS: permite tu frontend local
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5500", "http://127.0.0.1:5500"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health():
    return {"status": "healthy", "ts": datetime.now().isoformat()}

# ================== NASA TEMPO + fallback ==================
NASA_TEMPO_BASE = "https://cmr.earthdata.nasa.gov/search/granules"
TEMPO_COLLECTION = "C2943881117-LARC_CLOUD"  # NO2 (referencia)

async def fetch_json(session: aiohttp.ClientSession, url: str, headers=None, params=None) -> Dict[str, Any]:
    try:
        async with session.get(url, headers=headers, params=params, timeout=20) as resp:
            if resp.status == 200:
                return await resp.json()
            print(f"[NASA] HTTP {resp.status} {url}")
    except Exception as e:
        print(f"[NASA] error: {e}")
    return {}

async def get_tempo_air_quality_data(lat: float, lon: float) -> List[Dict[str, Any]]:
    """Intenta obtener 24h de NO2 (TEMPO); si falla o no hay token, simula."""
    if not NASA_TOKEN:
        return generate_simulated_air_quality(lat, lon, source="SIMULATED_V1_NO_TOKEN")

    headers = {"Authorization": f"Bearer {NASA_TOKEN}", "User-Agent": "SkyTime/0.2"}
    t_end = datetime.utcnow()
    t_start = t_end - timedelta(days=1)
    params = {
        "collection_concept_id": TEMPO_COLLECTION,
        "bounding_box": f"{lon-0.5},{lat-0.5},{lon+0.5},{lat+0.5}",
        "temporal": f"{t_start.isoformat()}Z,{t_end.isoformat()}Z",
        "page_size": "24",
        "format": "json",
    }

    async with aiohttp.ClientSession() as session:
        data = await fetch_json(session, NASA_TEMPO_BASE, headers=headers, params=params)

    features = []
    if isinstance(data, dict):
        features = data.get("features") or data.get("items") or data.get("entry") or []

    air: List[Dict[str, Any]] = []
    now = datetime.utcnow()

    if features:
        for i in range(24):
            ts = now - timedelta(hours=23 - i)
            f = features[i % len(features)]
            props = f.get("properties", {})
            no2 = props.get("no2_column_number_density", 2.5e15)
            o3  = props.get("ozone_column_number_density", 1.2e18)
            aqi = int(min(max((no2/1e15)*10 + (o3/1e16)*5, 20), 180))
            air.append({
                "timestamp": ts.isoformat() + "Z",
                "aqi": aqi,
                "pm25": round(aqi*0.6, 1),
                "pm10": round(aqi*0.9, 1),
                "o3": round((o3/1e16), 1),
                "no2": round((no2/1e15), 1),
                "data_source": "NASA_TEMPO_REAL",
            })
        return air

    return generate_simulated_air_quality(lat, lon, source="SIMULATED_V1_FALLBACK")

def generate_simulated_air_quality(lat: float, lon: float, source: str) -> List[Dict[str, Any]]:
    now = datetime.utcnow()
    out = []
    for i in range(24):
        ts = now - timedelta(hours=23 - i)
        base = 55 + int((abs(lat) + abs(lon) + i*7) % 60)
        out.append({
            "timestamp": ts.isoformat() + "Z",
            "aqi": base,
            "pm25": round(base*0.6, 1),
            "pm10": round(base*0.9, 1),
            "o3": round(base*0.5, 1),
            "no2": round(base*0.4, 1),
            "data_source": source,
        })
    return out

# ================== Endpoint dashboard ==================
@app.get("/api/dashboard")
async def dashboard(
    lat: float = Query(..., ge=-90, le=90),
    lon: float = Query(..., ge=-180, le=180),
    name: Optional[str] = None
    # dentro de dashboard(), antes del return
print(f"[DEBUG] NASA_TOKEN set? {bool(NASA_TOKEN)}  lat={lat} lon={lon}")

):
    try:
        air = await get_tempo_air_quality_data(lat, lon)
        
        return {
            "success": True,
            "location_info": {"name": name or "Custom", "coordinates": [lat, lon]},
            "air_quality": air,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/health")
def health_advice(aqi: float = Query(..., ge=0, le=500)):
    # categorías estilo EPA
    if aqi <= 50:
        cat = {"level":0,"name":"Good","color":"#00E400",
               "health_message":"Es un gran día para estar activo afuera."}
    elif aqi <= 100:
        cat = {"level":1,"name":"Moderate","color":"#FFFF00",
               "health_message":"Personas sensibles: reduzcan esfuerzo si hay síntomas."}
    elif aqi <= 150:
        cat = {"level":2,"name":"Unhealthy for Sensitive Groups","color":"#FF7E00",
               "health_message":"Grupos sensibles: limiten actividad al aire libre."}
    elif aqi <= 200:
        cat = {"level":3,"name":"Unhealthy","color":"#FF0000",
               "health_message":"Todos: reduzcan actividad; sensibles: eviten esfuerzos."}
    elif aqi <= 300:
        cat = {"level":4,"name":"Very Unhealthy","color":"#99004C",
               "health_message":"Alerta: evite actividad al aire libre."}
    else:
        cat = {"level":5,"name":"Hazardous","color":"#7E0023",
               "health_message":"Emergencia: permanezca en interiores."}
    return {"success": True, "aqi": {"value": round(aqi,1), **cat}, "timestamp": datetime.now().isoformat()}
