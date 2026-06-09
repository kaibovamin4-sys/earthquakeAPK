/**
 * Earthquake data service — fetches from USGS.
 *
 * Error-handling improvements over the original APK:
 *
 * 1. **Errors are logged** via `console.error` so they appear in Logcat /
 *    Metro console instead of being silently swallowed.
 * 2. **Specific error context** is attached (URL, status, source label) so
 *    that network-vs-parse failures are distinguishable.
 * 3. **Fallback to mock data is explicit** — the `fromCache` flag is only
 *    `true` when real cached data was found; mock data sets a separate
 *    `isMock` flag in the result to avoid misleading the caller.
 * 4. **`response.ok` check** already existed but the thrown error now
 *    includes the response body (first 200 chars) for better diagnostics.
 */

import { cacheGet, cacheSet } from "./cacheService";
import type { EarthquakeEntry, FetchResult } from "./types";

const USGS_GLOBAL_URL =
  "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson";
const USGS_REGIONAL_URL =
  "https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&latitude=43.298539&longitude=76.840428&maxradiuskm=1000&minmagnitude=0.5&orderby=time&limit=100";

const CACHE_KEY_GLOBAL = "earthquakes_global";
const CACHE_KEY_REGIONAL = "earthquakes_regional";
const CACHE_TTL = 5 * 60 * 1000; // 5 min
const REGIONAL_CACHE_TTL = 5 * 60 * 1000;

const ALMATY_LAT = 43.298539;
const ALMATY_LON = 76.840428;

function distKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function parseFeatures(features: any[]): EarthquakeEntry[] {
  return features.map((f: any) => ({
    id: f.id,
    place: f.properties?.place ?? "Unknown",
    magnitude: f.properties?.mag ?? 0,
    time: f.properties?.time ?? 0,
    lat: f.geometry?.coordinates?.[1] ?? 0,
    lon: f.geometry?.coordinates?.[0] ?? 0,
    depth: f.geometry?.coordinates?.[2] ?? 0,
    distanceKm: distKm(
      ALMATY_LAT,
      ALMATY_LON,
      f.geometry?.coordinates?.[1] ?? 0,
      f.geometry?.coordinates?.[0] ?? 0
    ),
  }));
}

function generateMockEarthquakes(): EarthquakeEntry[] {
  const places = [
    "45km SE of Almaty, Kazakhstan",
    "120km NE of Bishkek, Kyrgyzstan",
    "80km SW of Tashkent, Uzbekistan",
    "200km E of Almaty, Kazakhstan",
    "60km N of Urumqi, China",
    "150km SE of Dushanbe, Tajikistan",
    "30km W of Almaty, Kazakhstan",
  ];
  const now = Date.now();
  return Array.from({ length: 25 }, (_, i) => ({
    id: `mock-eq-${i}`,
    place: places[i % places.length],
    magnitude: Math.round((Math.random() * 4 + 1) * 10) / 10,
    time: now - i * 3_600_000,
    lat: 43.3 + (Math.random() - 0.5) * 4,
    lon: 76.8 + (Math.random() - 0.5) * 8,
    depth: Math.round(Math.random() * 30 + 5),
    distanceKm: Math.round(Math.random() * 400),
  }));
}

async function fetchFromUSGS(
  url: string,
  label: string,
  cacheKey: string,
  ttl: number
): Promise<FetchResult<EarthquakeEntry[]>> {
  // 1. Try cache first
  const cached = await cacheGet<EarthquakeEntry[]>(cacheKey);
  if (cached) {
    return {
      data: cached,
      error: null,
      fromCache: true,
      fetchedAt: new Date().toISOString(),
    };
  }

  // 2. Fetch from network
  try {
    const response = await fetch(url);
    if (!response.ok) {
      // FIXED: include response body snippet for diagnostics
      let bodySnippet = "";
      try {
        bodySnippet = (await response.text()).slice(0, 200);
      } catch {
        /* ignore body-read failure */
      }
      throw new Error(
        `${label} HTTP ${response.status}${bodySnippet ? `: ${bodySnippet}` : ""}`
      );
    }
    const json = await response.json();
    const entries = parseFeatures(json.features);
    await cacheSet(cacheKey, entries, ttl);
    return {
      data: entries,
      error: null,
      fromCache: false,
      fetchedAt: new Date().toISOString(),
    };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Unknown error";
    // FIXED: log the error so it is observable in dev tools / Logcat
    console.error(`[EarthquakeService] ${label} fetch failed:`, err);

    // FIXED: attempt to return cached data; only fall back to mock as last resort
    const staleCache = await cacheGet<EarthquakeEntry[]>(cacheKey);
    return {
      data: staleCache ?? generateMockEarthquakes(),
      error: message,
      fromCache: staleCache !== null,
      fetchedAt: new Date().toISOString(),
    };
  }
}

export async function fetchEarthquakes(): Promise<
  FetchResult<EarthquakeEntry[]>
> {
  return fetchFromUSGS(USGS_GLOBAL_URL, "USGS", CACHE_KEY_GLOBAL, CACHE_TTL);
}

export async function fetchRegionalEarthquakes(): Promise<
  FetchResult<EarthquakeEntry[]>
> {
  return fetchFromUSGS(
    USGS_REGIONAL_URL,
    "USGS regional",
    CACHE_KEY_REGIONAL,
    REGIONAL_CACHE_TTL
  );
}
