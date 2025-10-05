import os
from datetime import datetime, timedelta
import pandas as pd

cities = {
    "Bomberos": {"feed": "@440", "lon": -70.4288, "lat": -23.7103},
    "Tocopilla": {"feed": "A500389", "lon": -70.19792, "lat": -22.09198},
    "Calama": {"feed": "@417", "lon": -68.92371, "lat": -22.45667},
    "Antofagasta": {"feed": "@418", "lon": -70.39752, "lat": -23.65094},
    "Concepcion": {"feed": "@14746", "lon": -73.1160, "lat": -36.7801},
    "Bocatoma": {"feed": "@14728", "lon": -73.1272, "lat": -36.8033},
    "Talcahuano": {"feed": "@14745", "lon": -73.1037, "lat": -36.7360}
}

all_df = pd.DataFrame()
for file in os.listdir("data"):
    if file == "historical_data.csv":
        continue

    df = pd.read_csv(f"data/{file}")
    df['date'] = pd.to_datetime(df["date"], format="%Y/%m/%d")
    city_name = file.split("_")[1].replace(".csv", "")
    df['location'] = city_name

    # Asignar coordenadas según ciudad
    if city_name in cities:
        df['lon'] = cities[city_name]['lon']
        df['lat'] = cities[city_name]['lat']
    else:
        df['lon'] = 0
        df['lat'] = 0

    all_df = pd.concat([all_df, df])

all_df.columns = all_df.columns.str.strip()
numerical_columns = ['pm25', 'pm10', 'o3', 'no2', 'so2', 'co']

# Convertir a numérico, forzando errores a NaN
all_df[numerical_columns] = all_df[numerical_columns].apply(pd.to_numeric, errors='coerce')
all_df.fillna(0, inplace=True)

# Calcular AQI como máximo de los contaminantes
all_df['AQI'] = all_df[numerical_columns].max(axis=1)

# Filtrar hasta ayer
yesterday = datetime.utcnow().date() - timedelta(days=1)
all_df = all_df[all_df['date'].dt.date <= yesterday].sort_values(by='date')

# Guardar CSV final
all_df.to_csv("data/historical_data.csv", index=False)