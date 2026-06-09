/**
 * generateMockSeries — generic factory that replaces the five
 * near-identical mock generators (generateMockHydrogen,
 * generateMockFlares, generateMockKp, generateMockEarthquakes,
 * generateMockWeather).
 *
 * Each generator followed the same pattern:
 *   1. Create N entries spaced `intervalMs` apart
 *   2. Assign a timestamp
 *   3. Fill domain-specific fields with random values in a range
 */

interface MockFieldSpec {
  key: string;
  min: number;
  max: number;
}

export function generateMockSeries<T>(
  count: number,
  intervalMs: number,
  fields: MockFieldSpec[],
): T[] {
  const now = Date.now();
  return Array.from({ length: count }, (_, i) => {
    const entry: Record<string, unknown> = {
      timestamp: new Date(now - (count - 1 - i) * intervalMs).toISOString(),
    };
    for (const f of fields) {
      entry[f.key] = f.min + Math.random() * (f.max - f.min);
    }
    return entry as T;
  });
}

/* ----- convenience wrappers ----------------------------------------- */

import type {
  HydrogenReading,
  KpReading,
  Earthquake,
  SolarFlare,
  WeatherForecastPoint,
} from '../types';

const HOUR = 3_600_000;

export function generateMockHydrogen(n = 200): HydrogenReading[] {
  return generateMockSeries<HydrogenReading>(n, HOUR, [
    { key: 'ppm', min: 0.5, max: 5 },
  ]);
}

export function generateMockKp(n = 30): KpReading[] {
  return generateMockSeries<KpReading>(n, 3 * HOUR, [
    { key: 'kp', min: 0, max: 9 },
  ]);
}

export function generateMockEarthquakes(n = 20): Earthquake[] {
  return generateMockSeries<any>(n, 2 * HOUR, [
    { key: 'magnitude', min: 2, max: 7 },
    { key: 'lat', min: -60, max: 60 },
    { key: 'lng', min: -180, max: 180 },
    { key: 'depth', min: 0, max: 300 },
  ]).map((e: any) => ({ ...e, time: e.timestamp, place: 'Mock location' }));
}

export function generateMockFlares(n = 10): SolarFlare[] {
  const classes = ['B', 'C', 'M', 'X'];
  return Array.from({ length: n }, (_, i) => {
    const begin = new Date(Date.now() - (n - i) * 6 * HOUR).toISOString();
    return {
      flareClass: classes[Math.floor(Math.random() * classes.length)],
      beginTime: begin,
      peakTime: begin,
      endTime: begin,
      intensity: Math.random() * 100,
    };
  });
}

export function generateMockWeather(n = 24): WeatherForecastPoint[] {
  return generateMockSeries<WeatherForecastPoint>(n, HOUR, [
    { key: 'pressure', min: 990, max: 1030 },
    { key: 'humidity', min: 20, max: 95 },
    { key: 'temperature', min: -10, max: 35 },
    { key: 'windSpeed', min: 0, max: 20 },
  ]);
}
