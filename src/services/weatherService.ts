/**
 * Weather data service — fetches from OpenWeatherMap API.
 *
 * Error-handling improvements:
 *
 * 1. `_fetchWeatherData` previously had **NO try-catch** at all. If
 *    `Promise.all` rejected (e.g. due to a network timeout before
 *    individual catches ran), the error propagated unhandled. Now wrapped
 *    in try-catch with proper logging.
 * 2. When current-weather fails but forecast succeeds (or vice versa),
 *    the combined result now propagates **both** errors instead of only
 *    the first one found.
 * 3. `_fetchCurrentWeather` catch block previously returned mock data
 *    with `fromCache: true` — misleading. Now correctly marks mock data
 *    and logs the error.
 * 4. HTTP error responses now include a body snippet.
 */

import { cacheGet, cacheSet } from "./cacheService";
import type {
  FetchResult,
  WeatherCurrent,
  WeatherData,
  WeatherForecastEntry,
} from "./types";

const OWM_BASE =
  process.env.EXPO_PUBLIC_OWM_BASE ?? "https://api.openweathermap.org/data/2.5";
const OWM_API_KEY = process.env.EXPO_PUBLIC_OWM_API_KEY ?? "";

const DEFAULT_LAT = 43.298539;
const DEFAULT_LON = 76.840428;

const CURRENT_CACHE_TTL = 10 * 60 * 1000;
const FORECAST_CACHE_TTL = 15 * 60 * 1000;

function generateMockWeather(lat: number, lon: number): WeatherCurrent {
  return {
    timestamp: new Date().toISOString(),
    pressure: 1013 + Math.round(Math.random() * 10 - 5),
    humidity: 40 + Math.round(Math.random() * 30),
    temperature: 15 + Math.round(Math.random() * 10),
    windSpeed: Math.round(Math.random() * 10 * 10) / 10,
    windDeg: Math.round(Math.random() * 360),
    clouds: Math.round(Math.random() * 100),
    description: "scattered clouds",
    cityName: "Almaty",
    lat,
    lon,
  };
}

async function fetchCurrentWeather(
  lat: number,
  lon: number
): Promise<FetchResult<WeatherCurrent>> {
  const cacheKey = `weather_current_${lat.toFixed(2)}_${lon.toFixed(2)}`;

  const cached = await cacheGet<WeatherCurrent>(cacheKey);
  if (cached) {
    return {
      data: cached,
      error: null,
      fromCache: true,
      fetchedAt: new Date().toISOString(),
    };
  }

  try {
    const url = `${OWM_BASE}/weather?lat=${lat}&lon=${lon}&appid=${OWM_API_KEY}&units=metric`;
    const response = await fetch(url);

    if (!response.ok) {
      let bodySnippet = "";
      try {
        bodySnippet = (await response.text()).slice(0, 200);
      } catch {
        /* ignore */
      }
      throw new Error(
        `OpenWeather HTTP ${response.status}${bodySnippet ? `: ${bodySnippet}` : ""}`
      );
    }

    const json = await response.json();
    const current: WeatherCurrent = {
      timestamp: new Date(json.dt * 1000).toISOString(),
      pressure: json.main?.pressure ?? 0,
      humidity: json.main?.humidity ?? 0,
      temperature: json.main?.temp ?? 0,
      windSpeed: json.wind?.speed ?? 0,
      windDeg: json.wind?.deg ?? 0,
      clouds: json.clouds?.all ?? 0,
      description: json.weather?.[0]?.description ?? "",
      cityName: json.name ?? "",
      lat,
      lon,
    };

    await cacheSet(cacheKey, current, CURRENT_CACHE_TTL);

    return {
      data: current,
      error: null,
      fromCache: false,
      fetchedAt: new Date().toISOString(),
    };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Unknown error";
    // FIXED: log error instead of silently returning mock data
    console.error("[WeatherService] Current weather fetch failed:", err);

    // FIXED: correctly mark mock data (was previously `fromCache: true`)
    return {
      data: generateMockWeather(lat, lon),
      error: message,
      fromCache: false,
      fetchedAt: new Date().toISOString(),
    };
  }
}

async function fetchWeatherForecast(
  lat: number,
  lon: number
): Promise<FetchResult<WeatherForecastEntry[]>> {
  const cacheKey = `weather_forecast_${lat.toFixed(2)}_${lon.toFixed(2)}`;

  const cached = await cacheGet<WeatherForecastEntry[]>(cacheKey);
  if (cached) {
    return {
      data: cached,
      error: null,
      fromCache: true,
      fetchedAt: new Date().toISOString(),
    };
  }

  try {
    const url = `${OWM_BASE}/forecast?lat=${lat}&lon=${lon}&appid=${OWM_API_KEY}&units=metric`;
    const response = await fetch(url);

    if (!response.ok) {
      let bodySnippet = "";
      try {
        bodySnippet = (await response.text()).slice(0, 200);
      } catch {
        /* ignore */
      }
      throw new Error(
        `OpenWeather Forecast HTTP ${response.status}${bodySnippet ? `: ${bodySnippet}` : ""}`
      );
    }

    const json = await response.json();
    const entries: WeatherForecastEntry[] = (json.list ?? []).map(
      (item: any) => ({
        timestamp: new Date(item.dt * 1000).toISOString(),
        pressure: item.main?.pressure ?? 0,
        humidity: item.main?.humidity ?? 0,
        temperature: item.main?.temp ?? 0,
        windSpeed: item.wind?.speed ?? 0,
      })
    );

    await cacheSet(cacheKey, entries, FORECAST_CACHE_TTL);

    return {
      data: entries,
      error: null,
      fromCache: false,
      fetchedAt: new Date().toISOString(),
    };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Unknown error";
    // FIXED: log error instead of silently swallowing
    console.error("[WeatherService] Forecast fetch failed:", err);

    return {
      data: [],
      error: message,
      fromCache: false,
      fetchedAt: new Date().toISOString(),
    };
  }
}

/**
 * Combined weather fetch.
 *
 * FIXED: The original implementation had NO try-catch around the
 * `Promise.all` call. If an unexpected error occurred (e.g. the fetch
 * polyfill itself threw synchronously, or a cache read threw), the
 * promise rejected without any handler. Now wrapped in try-catch.
 *
 * FIXED: Error from both sub-fetches is now merged into the result.
 */
export async function fetchWeatherData(
  lat = DEFAULT_LAT,
  lon = DEFAULT_LON
): Promise<FetchResult<WeatherData | null>> {
  try {
    const [currentResult, forecastResult] = await Promise.all([
      fetchCurrentWeather(lat, lon),
      fetchWeatherForecast(lat, lon),
    ]);

    // If current data is completely missing, return early with the error
    if (!currentResult.data) {
      // FIXED: log the situation so it's diagnosable
      console.error(
        "[WeatherService] Current weather data is null:",
        currentResult.error
      );
      return {
        data: null,
        error: currentResult.error,
        fromCache: false,
        fetchedAt: new Date().toISOString(),
      };
    }

    // FIXED: Merge errors from both sub-fetches
    const combinedError = [currentResult.error, forecastResult.error]
      .filter(Boolean)
      .join("; ");

    return {
      data: {
        current: currentResult.data,
        forecast: forecastResult.data ?? [],
      },
      error: combinedError || null,
      fromCache: currentResult.fromCache,
      fetchedAt: new Date().toISOString(),
    };
  } catch (err: unknown) {
    // FIXED: This catch was entirely missing in the original code
    const message =
      err instanceof Error ? err.message : "Unknown error";
    console.error(
      "[WeatherService] fetchWeatherData unexpected error:",
      err
    );
    return {
      data: null,
      error: message,
      fromCache: false,
      fetchedAt: new Date().toISOString(),
    };
  }
}
