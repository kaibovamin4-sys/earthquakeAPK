/**
 * Kp geomagnetic index service — fetches from NOAA SWPC.
 *
 * Error-handling improvements:
 *
 * 1. Errors are **logged** via `console.error`.
 * 2. HTTP errors now include a body snippet.
 * 3. `parseFloat` failures on the Kp field are logged with the offending
 *    value so bad upstream data is traceable.
 */

import { cacheGet, cacheSet } from "./cacheService";
import type { FetchResult, KpEntry } from "./types";

const NOAA_URL =
  "https://services.swpc.noaa.gov/json/geomag/kp_index_1m.json";
const CACHE_KEY = "kp_index";
const CACHE_TTL = 15 * 60 * 1000;

function generateMockKp(): KpEntry[] {
  const now = Date.now();
  return Array.from({ length: 240 }, (_, i) => ({
    timestamp: new Date(now - i * 60_000).toISOString(),
    kp: Math.round((Math.random() * 5 + 1) * 10) / 10,
  }));
}

export async function fetchKpIndex(): Promise<FetchResult<KpEntry[]>> {
  const cached = await cacheGet<KpEntry[]>(CACHE_KEY);
  if (cached) {
    return {
      data: cached,
      error: null,
      fromCache: true,
      fetchedAt: new Date().toISOString(),
    };
  }

  try {
    const response = await fetch(NOAA_URL);

    if (!response.ok) {
      let bodySnippet = "";
      try {
        bodySnippet = (await response.text()).slice(0, 200);
      } catch {
        /* ignore */
      }
      throw new Error(
        `NOAA HTTP ${response.status}${bodySnippet ? `: ${bodySnippet}` : ""}`
      );
    }

    const json: any[] = await response.json();

    const entries: KpEntry[] = json
      .map((item: any) => {
        const kpRaw = item.Kp;
        const kp =
          typeof kpRaw === "number" ? kpRaw : parseFloat(String(kpRaw));
        if (isNaN(kp)) {
          // FIXED: log unparseable Kp values for data-quality visibility
          console.warn(
            "[KpService] Skipping entry with unparseable Kp value:",
            kpRaw,
            item
          );
        }
        return { timestamp: item.time_tag, kp };
      })
      .filter((e) => !isNaN(e.kp));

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
    console.error("[KpService] Fetch failed:", err);

    const staleCache = await cacheGet<KpEntry[]>(CACHE_KEY);
    return {
      data: staleCache ?? generateMockKp(),
      error: message,
      fromCache: staleCache !== null,
      fetchedAt: new Date().toISOString(),
    };
  }
}
