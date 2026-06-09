/**
 * fetchWithCache  —  the single shared utility that replaces the
 * duplicated fetch-check-parse-cache-catch pattern previously
 * copy-pasted across _fetchHydrogenData, _fetchSolarFlares,
 * _fetchKpIndex, _fetchEarthquakes, _fetchRegionalEarthquakes,
 * _fetchCurrentWeather, and _fetchWeatherForecast.
 *
 * Each service now only needs to supply:
 *   - cacheKey   unique cache identifier
 *   - url        endpoint to fetch
 *   - transform  maps the raw JSON into the domain model
 *   - fallback   value returned when both network and cache miss
 *   - errorTag   human-readable label for error messages
 *   - ttl        (optional) cache TTL in ms
 *   - options    (optional) extra RequestInit (headers, etc.)
 */

import type { FetchResult } from '../types';
import { cacheGet, cacheSet } from './cache';

export interface FetchWithCacheOptions<TRaw, TOut> {
  cacheKey: string;
  url: string;
  transform: (raw: TRaw) => TOut;
  fallback: TOut;
  errorTag: string;
  ttl?: number;
  options?: RequestInit;
}

export async function fetchWithCache<TRaw, TOut>(
  opts: FetchWithCacheOptions<TRaw, TOut>,
): Promise<FetchResult<TOut>> {
  const { cacheKey, url, transform, fallback, errorTag, ttl, options } = opts;

  // 1. Try the cache first
  const cached = await cacheGet<TOut>(cacheKey);
  if (cached) {
    return {
      data: cached,
      error: null,
      fromCache: true,
      fetchedAt: new Date().toISOString(),
    };
  }

  // 2. Network fetch
  try {
    const response = await fetch(url, options);

    if (!response.ok) {
      throw new Error(`${errorTag} HTTP ${response.status}`);
    }

    const raw: TRaw = await response.json();
    const data = transform(raw);

    await cacheSet(cacheKey, data, ttl);

    return {
      data,
      error: null,
      fromCache: false,
      fetchedAt: new Date().toISOString(),
    };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Unknown error';

    return {
      data: fallback,
      error: message,
      fromCache: false,
      fetchedAt: new Date().toISOString(),
    };
  }
}
