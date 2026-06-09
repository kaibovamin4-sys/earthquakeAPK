/* ------------------------------------------------------------------ */
/*  Shared type definitions for AI Geo Monitor                        */
/* ------------------------------------------------------------------ */

/** Generic result envelope returned by every data-fetching service. */
export interface FetchResult<T> {
  data: T;
  error: string | null;
  fromCache: boolean;
  fetchedAt: string; // ISO-8601
}

/** Single point in a time-series chart. */
export interface SeriesPoint {
  t: number; // epoch ms
  v: number;
}

/* ----- domain models ------------------------------------------------ */

export interface HydrogenReading {
  timestamp: string;
  ppm: number;
}

export interface SolarFlare {
  flareClass: string;
  beginTime: string;
  peakTime: string;
  endTime: string;
  intensity: number;
}

export interface KpReading {
  timestamp: string;
  kp: number;
}

export interface Earthquake {
  time: string;
  magnitude: number;
  place: string;
  lat: number;
  lng: number;
  depth: number;
}

export interface AtmosphereReading {
  timestamp: string;
  pressure: number;
  humidity: number;
  temperature: number;
  windSpeed: number;
}

export interface CurrentWeather {
  timestamp: string;
  pressure: number;
  humidity: number;
  temperature: number;
  cityName: string;
}

export interface WeatherForecastPoint {
  timestamp: string;
  pressure: number;
  humidity: number;
  temperature: number;
  windSpeed: number;
}

export interface WeatherData {
  current: CurrentWeather | null;
  forecast: WeatherForecastPoint[];
}

/* ----- dataset aggregate -------------------------------------------- */

export interface Dataset {
  hydrogen: HydrogenReading[];
  solarFlares: SolarFlare[];
  kpIndex: KpReading[];
  earthquakes: Earthquake[];
  atmosphere: AtmosphereReading[];
  lastUpdated: string;
}

export type StatusLabel = 'ok' | 'cached' | 'error';

export interface DataStatus {
  hydrogen: StatusLabel;
  solar: StatusLabel;
  geomag: StatusLabel;
  earthquake: StatusLabel;
  atmosphere: StatusLabel;
}

export interface DashboardPayload {
  dataset: Dataset;
  status: DataStatus;
  weather: CurrentWeather | null;
}

/* ----- metric config ------------------------------------------------ */

export interface MetricConfig {
  icon: string;
  gradient: (theme: any) => string[];
}
