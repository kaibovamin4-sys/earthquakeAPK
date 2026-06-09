import { fetchWithCache } from './fetchWithCache';
import type {
  CurrentWeather,
  FetchResult,
  WeatherData,
  WeatherForecastPoint,
} from '../types';

const OWM_BASE = 'https://api.openweathermap.org/data/2.5';

/* ----- current weather ---------------------------------------------- */

export async function fetchCurrentWeather(
  lat: number,
  lon: number,
  appId: string,
): Promise<FetchResult<CurrentWeather | null>> {
  const cacheKey = `weather_current_${lat.toFixed(2)}_${lon.toFixed(2)}`;

  return fetchWithCache<any, CurrentWeather | null>({
    cacheKey,
    url: `${OWM_BASE}/weather?lat=${lat}&lon=${lon}&appid=${appId}&units=metric`,
    errorTag: 'OpenWeather',
    fallback: null,
    transform(raw) {
      return {
        timestamp: new Date(raw.dt * 1000).toISOString(),
        pressure: raw.main.pressure,
        humidity: raw.main.humidity,
        temperature: raw.main.temp,
        cityName: raw.name,
      };
    },
  });
}

/* ----- forecast ----------------------------------------------------- */

export async function fetchWeatherForecast(
  lat: number,
  lon: number,
  appId: string,
): Promise<FetchResult<WeatherForecastPoint[]>> {
  const cacheKey = `weather_forecast_${lat.toFixed(2)}_${lon.toFixed(2)}`;

  return fetchWithCache<any, WeatherForecastPoint[]>({
    cacheKey,
    url: `${OWM_BASE}/forecast?lat=${lat}&lon=${lon}&appid=${appId}&units=metric`,
    errorTag: 'OpenWeather forecast',
    fallback: [],
    transform(raw) {
      return raw.list.map((item: any) => ({
        timestamp: new Date(item.dt * 1000).toISOString(),
        pressure: item.main.pressure,
        humidity: item.main.humidity,
        temperature: item.main.temp,
        windSpeed: item.wind.speed,
      }));
    },
  });
}

/* ----- combined (current + forecast) -------------------------------- */

export async function fetchWeatherData(
  lat: number,
  lon: number,
  appId: string,
): Promise<FetchResult<WeatherData>> {
  const [currentRes, forecastRes] = await Promise.all([
    fetchCurrentWeather(lat, lon, appId),
    fetchWeatherForecast(lat, lon, appId),
  ]);

  return {
    data: {
      current: currentRes.data,
      forecast: forecastRes.data,
    },
    error: currentRes.error ?? forecastRes.error,
    fromCache: currentRes.fromCache && forecastRes.fromCache,
    fetchedAt: new Date().toISOString(),
  };
}
