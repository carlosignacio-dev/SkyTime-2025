import pandas as pd
from prophet import Prophet
import matplotlib.pyplot as plt

# Cargar datos
data = pd.read_csv("historical_data.csv")

# Filtrar por una ubicación específica
city = "Antofagasta"
df = data[data["location"] == city].copy()

# Preprocesar
df["date"] = pd.to_datetime(df["date"])
df = df.groupby("date")["AQI"].mean().reset_index()
df.rename(columns={"date": "ds", "AQI": "y"}, inplace=True)

# Crear y entrenar modelo Prophet
model = Prophet(daily_seasonality=True)
model.fit(df)

# Hacer predicción de 3 días futuros
future = model.make_future_dataframe(periods=3)
forecast = model.predict(future)

# Mostrar resultados
pred = forecast[["ds", "yhat", "yhat_lower", "yhat_upper"]].tail(3)
print("Pronóstico de AQI para los próximos 3 días:")
print(pred)

# Graficar
model.plot(forecast)
plt.title(f"Pronóstico de AQI para {city}")
plt.show()