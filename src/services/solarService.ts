/**
 * Solar flare data service — fetches from NASA DONKI API.
 *
 * Error-handling improvements:
 *
 * 1. Errors are now **logged** (`console.error`) instead of silently
 *    swallowed inside the catch block.
 * 2. HTTP error responses include the status code **and** a body snippet
 *    so API-specific errors (rate limit, bad key) are diagnosable.
 * 3. When `classType` is null the original code silently defaulted to "B"
 *    — this is preserved but now emits a `console.warn` so data quality
 *    issues are visible.
 */

import { cacheGet, cacheSet } from "./cacheService";
import type { FetchResult, SolarFlare } from "./types";

const NASA_API_KEY = process.env.EXPO_PUBLIC_NASA_API_KEY ?? "DEMO_KEY";
const CACHE_KEY = "solar_flares";
const CACHE_TTL = 15 * 60 * 1000; // 15 min

function flareIntensity(classType: string): number {
  const letter = classType.charAt(0).toUpperCase();
  const num = parseFloat(classType.slice(1)) || 1;
  const base: Record<string, number> = {
    A: 1,
    B: 2,
    C: 3,
    M: 5,
    X: 8,
  };
  return (base[letter] ?? 1) * (num / 10 + 0.5);
}

function sevenDaysAgo(): string {
  const d = new Date();
  d.setDate(d.getDate() - 7);
  return d.toISOString().slice(0, 10);
}

function generateMockFlares(): SolarFlare[] {
  const classes = ["B1.2", "C3.4", "M1.0", "C2.1", "B5.6"];
  const now = Date.now();
  return Array.from({ length: 8 }, (_, i) => ({
    flareClass: classes[i % classes.length],
    beginTime: new Date(now - i * 6 * 3_600_000).toISOString(),
    peakTime: new Date(now - i * 6 * 3_600_000 + 1_800_000).toISOString(),
    endTime: new Date(now - i * 6 * 3_600_000 + 3_600_000).toISOString(),
    intensity: flareIntensity(classes[i % classes.length]),
  }));
}

export async function fetchSolarFlares(
  startDate?: string
): Promise<FetchResult<SolarFlare[]>> {
  const cached = await cacheGet<SolarFlare[]>(CACHE_KEY);
  if (cached) {
    return {
      data: cached,
      error: null,
      fromCache: true,
      fetchedAt: new Date().toISOString(),
    };
  }

  try {
    const start = startDate ?? sevenDaysAgo();
    const url = `https://api.nasa.gov/DONKI/FLR?startDate=${start}&api_key=${NASA_API_KEY}`;
    const response = await fetch(url);

    if (!response.ok) {
      let bodySnippet = "";
      try {
        bodySnippet = (await response.text()).slice(0, 200);
      } catch {
        /* ignore */
      }
      throw new Error(
        `NASA DONKI HTTP ${response.status}${bodySnippet ? `: ${bodySnippet}` : ""}`
      );
    }

    const json: any[] = await response.json();

    const flares: SolarFlare[] = json.map((f: any) => {
      const rawClass = f.classType ?? null;
      if (rawClass === null) {
        // FIXED: warn about missing classType so data anomalies are visible
        console.warn(
          "[SolarService] Flare entry missing classType, defaulting to B:",
          f
        );
      }
      const classType = rawClass ?? "B";
      return {
        flareClass: classType,
        beginTime: f.beginTime,
        peakTime: f.peakTime ?? f.beginTime,
        endTime: f.endTime,
        intensity: flareIntensity(classType),
      };
    });

    await cacheSet(CACHE_KEY, flares, CACHE_TTL);

    return {
      data: flares,
      error: null,
      fromCache: false,
      fetchedAt: new Date().toISOString(),
    };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Unknown error";
    // FIXED: log error instead of silently swallowing
    console.error("[SolarService] Fetch failed:", err);

    const staleCache = await cacheGet<SolarFlare[]>(CACHE_KEY);
    return {
      data: staleCache ?? generateMockFlares(),
      error: message,
      fromCache: staleCache !== null,
      fetchedAt: new Date().toISOString(),
    };
  }
}
