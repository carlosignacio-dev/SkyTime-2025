from datetime import datetime
import requests
import pandas as pd
import json

token = "48c41893cedfdd3dd7068cefa92ff2b7fbf01693"

cities = {
    "Bomberos": {"feed": "@440", "lon": -70.4288, "lat": -23.7103},
    "Tocopilla": {"feed": "A500389", "lon": -70.19792, "lat": -22.09198},
    "Calama": {"feed": "@417", "lon": -68.92371, "lat": -22.45667},
    "Antofagasta": {"feed": "@418", "lon": -70.39752, "lat": -23.65094},
    "Concepcion": {"feed": "@14746", "lon": -73.1160, "lat": -36.7801},
    "Bocatoma": {"feed": "@14728", "lon": -73.1272, "lat": -36.8033},
    "Talcahuano": {"feed": "@14745", "lon": -73.1037, "lat": -36.7360}
}


def extract_api(response):
    text = response.content.decode("utf-8-sig")
    data = json.loads(text)

    if data['status'] == 'ok':
        iaqi = data['data']['iaqi']  # todas las variables
        dominent_pol = data['data'].get('dominentpol', None)
        location = data['data']['city']['name']

        # Solo las columnas que nos interesan
        columns = ['pm25', 'pm10', 'so2', 'o3', 'no2', 'co']

        # Extraemos los valores, si no existen ponemos 0
        row = {var: iaqi.get(var, {}).get('v', 0) for var in columns}

        # Agregamos contaminante predominante y ubicación
        row['location'] = location

        # Convertimos a DataFrame de una fila
        df_current = pd.DataFrame([row])

        return df_current
    else:
        print("Error en la API:", data)
        return pd.DataFrame()  # Retorna DF vacío si hay error

def assign_aqi_color(aqi):
    if 0 <= aqi <= 50:
        return "Verde"
    elif 51 <= aqi <= 100:
        return "Amarillo"
    elif 101 <= aqi <= 150:
        return "Naranjo"
    elif 151 <= aqi <= 200:
        return "Rojo"
    elif 201 <= aqi <= 300:
        return "Morado"
    elif aqi > 300:
        return "Rojo_Cafe"
    else:
        return "?"

def filter_last_month_to_today(df):
    """
    Filtra un DataFrame por la columna 'date' desde el primer día del mes anterior hasta hoy.
    Guarda el resultado en CSV.

    Parámetros:
    - df: pandas DataFrame con columna 'date'
    """
    # Convertir columna a date
    df['date'] = pd.to_datetime(df['date']).dt.date

    # Fecha de hoy
    today = datetime.now().date()

    # Primer día del mes actual
    first_day_current_month = today.replace(day=1)

    # Primer día del mes anterior
    if first_day_current_month.month == 1:
        first_day_prev_month = first_day_current_month.replace(year=today.year-1, month=12)
    else:
        first_day_prev_month = first_day_current_month.replace(month=first_day_current_month.month-1)

    # Filtrar desde el primer día del mes anterior hasta hoy
    df_filtered = df[df['date'].between(first_day_prev_month, today)]
    
    return df_filtered

def forecast_aqi(forecast_daily):
    result = pd.DataFrame()

    for pollutant, values in forecast_daily.items():
        # Convertir cada contaminante en DataFrame
        df_temp = pd.DataFrame(values)[['day', 'avg']]
        df_temp = df_temp.rename(columns={"avg": pollutant})

        if result.empty:
            result = df_temp
        else:
            result = pd.merge(result, df_temp, on="day", how="outer")

    # Ordenamos por fecha
    result = result.rename(columns={'day': 'date'})
    result = result.sort_values("date").reset_index(drop=True)

    return result



dfs_daily = []
dfs_forecast = []
for city in cities:
    print(city)
    feed = cities[city]["feed"]
    url = f"https://api.waqi.info/feed/{feed}/?token={token}"
    response = requests.get(url)
    print(url)
    data = response.json()

    
    df = extract_api(response)
    df['date'] = datetime.now().date()
    df['location'] = city
    df['lon'] = cities[city]["lon"]
    df['lat'] = cities[city]["lat"]

    df.fillna(0, inplace=True)
    numerical_columns = ['pm25', 'pm10', 'o3', 'no2', 'so2', 'co']
    df['AQI'] = df.apply(lambda row: max(row[col] for col in numerical_columns), axis=1)

    cols = ['date', 'location', 'lon', 'lat', 'pm25', 'pm10', 'o3', 'no2', 'so2', 'co', 'AQI']
    df = df[cols]


    # FORECAST
    try:
        forecast_daily = data['data']['forecast']['daily']
        df_forecast = forecast_aqi(forecast_daily)
        df_forecast['location'] = city
        df_forecast['lon'] = cities[city]["lon"]
        df_forecast['lat'] = cities[city]["lat"]
        df_forecast['data'] = 'Forecast'
        df_forecast.fillna(0, inplace=True)
        numerical_columns = ['pm25', 'pm10']
        df_forecast['AQI'] = df_forecast.apply(lambda row: max(row[col] for col in numerical_columns), axis=1)
        cols = ['date', 'location', 'lon', 'lat', 'pm25', 'pm10', 'AQI']
        df_forecast = df_forecast[cols]
    
        dfs_forecast.append(df_forecast)


    except (KeyError, TypeError):
        print("No existe forecast daily")

   
    dfs_daily.append(df)
    

# Leer data diaria
df_daily = pd.concat(dfs_daily)
df_daily['Color'] = df_daily['AQI'].apply(assign_aqi_color)
df_daily['data'] = 'data'
df_daily['date'] = pd.to_datetime(df_daily['date']).dt.date
df_daily.to_csv('data/daily_data.csv', index=False)

# Forecast
df_forecast = pd.concat(dfs_forecast)
df_forecast['Color'] = df_forecast['AQI'].apply(assign_aqi_color)
df_forecast['data'] = 'forecast'
df_forecast['date'] = pd.to_datetime(df_forecast['date']).dt.date
df_forecast.to_csv('data/daily_forecast_data.csv', index=False)

# leer y sobreescibir historia
df_hist = pd.read_csv('data/historical_data.csv')
df_full = pd.concat([df_hist, df_daily]).drop_duplicates()
df_full['date'] = pd.to_datetime(df_full['date']).dt.date
df_full.to_csv('data/historical_data.csv', index=False)

# Leer y guardar ultimos 2 meses
df_monthly = filter_last_month_to_today(df_full)
df_monthly.to_csv('data/month_data.csv', index=False)

# JOIN monthly and forecast
df_demo = pd.concat([df_monthly, df_forecast])
df_demo = df_demo.fillna(0)
df_demo.to_csv('data/demo_data.csv', index=False)
df_demo