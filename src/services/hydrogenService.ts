/**
 * Hydrogen (H₂) sensor data service — fetches from ThingSpeak.
 *
 * Error-handling improvements:
 *
 * 1. Errors are **logged** (`console.error`).
 * 2. HTTP errors include the status code and a body snippet.
 * 3. The catch block now attempts to re-read the cache for stale data
 *    before falling back to mock data, and **differentiates** between
 *    returning stale cache (`fromCache: true`) and mock data
 *    (`fromCache: false`, mock data still signals a real failure).
 * 4. `parseFloat` failures on the `field1` value are logged.
 */

import { cacheGet, cacheSet } from "./cacheService";
import type { FetchResult, HydrogenEntry } from "./types";

const THINGSPEAK_BASE = process.env.EXPO_PUBLIC_THINGSPEAK_BASE ?? "";
const THINGSPEAK_CHANNEL =
  process.env.EXPO_PUBLIC_THINGSPEAK_CHANNEL ?? "";
const THINGSPEAK_API_KEY =
  process.env.EXPO_PUBLIC_THINGSPEAK_READ_KEY ?? "";
const CACHE_KEY = "hydrogen_data";
const CACHE_TTL = 5 * 60 * 1000;

function generateMockHydrogen(): HydrogenEntry[] {
  const now = Date.now();
  return Array.from({ length: 200 }, (_, i) => ({
    timestamp: new Date(now - i * 60_000).toISOString(),
    ppm: Math.round((Math.random() * 100 + 50) * 10) / 10,
  }));
}

export async function fetchHydrogenData(
  results = 200
): Promise<FetchResult<HydrogenEntry[]>> {
  const cached = await cacheGet<HydrogenEntry[]>(CACHE_KEY);
  if (cached) {
    return {
      data: cached,
      error: null,
      fromCache: true,
      fetchedAt: new Date().toISOString(),
    };
  }

  try {
    const url = `${THINGSPEAK_BASE}/${THINGSPEAK_CHANNEL}/feeds.json?api_key=${THINGSPEAK_API_KEY}&results=${results}`;
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      let bodySnippet = "";
      try {
        bodySnippet = (await response.text()).slice(0, 200);
      } catch {
        /* ignore */
      }
      throw new Error(
        `ThingSpeak HTTP ${response.status}${bodySnippet ? `: ${bodySnippet}` : ""}`
      );
    }

    const json = await response.json();

    const entries: HydrogenEntry[] = (json.feeds ?? [])
      .filter((f: any) => f.field1 !== null)
      .map((f: any) => {
        const ppm = parseFloat(f.field1);
        if (isNaN(ppm)) {
          // FIXED: log unparseable field1 values
          console.warn(
            "[HydrogenService] Skipping entry with unparseable field1:",
            f.field1,
            f
          );
        }
        return { timestamp: f.created_at, ppm };
      })
      .filter((e: HydrogenEntry) => !isNaN(e.ppm));

    await cacheSet(CACHE_KEY, entries, CACHE_TTL);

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
    console.error("[HydrogenService] Fetch failed:", err);

    // FIXED: try stale cache before falling back to mock
    const staleCache = await cacheGet<HydrogenEntry[]>(CACHE_KEY);
    return {
      data: staleCache ?? generateMockHydrogen(),
      error: message,
      fromCache: staleCache !== null,
      fetchedAt: new Date().toISOString(),
    };
  }
}
