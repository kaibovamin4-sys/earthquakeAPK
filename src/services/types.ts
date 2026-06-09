/** Standard wrapper returned by every data-fetching service. */
export interface FetchResult<T> {
  data: T | null;
  error: string | null;
  fromCache: boolean;
  fetchedAt: string;
}

export interface EarthquakeEntry {
  id: string;
  place: string;
  magnitude: number;
  time: number;
  lat: number;
  lon: number;
  depth: number;
  distanceKm: number;
}

export interface SolarFlare {
  flareClass: string;
  beginTime: string;
  peakTime: string;
  endTime: string;
  intensity: number;
}

export interface KpEntry {
  timestamp: string;
  kp: number;
}

export interface HydrogenEntry {
  timestamp: string;
  ppm: number;
}

export interface WeatherCurrent {
  timestamp: string;
  pressure: number;
  humidity: number;
  temperature: number;
  windSpeed: number;
  windDeg: number;
  clouds: number;
  description: string;
  cityName: string;
  lat: number;
  lon: number;
}

export interface WeatherForecastEntry {
  timestamp: string;
  pressure: number;
  humidity: number;
  temperature: number;
  windSpeed: number;
}

export interface WeatherData {
  current: WeatherCurrent;
  forecast: WeatherForecastEntry[];
}
