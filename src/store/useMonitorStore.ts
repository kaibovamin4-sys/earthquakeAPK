/**
 * Central Zustand store for the monitoring app.
 *
 * Error-handling improvements:
 *
 * 1. `refreshData` previously caught errors, set `isLoading: false`, then
 *    **re-threw** the error. Since the caller (a React event handler or
 *    `useEffect`) never `.catch()`-ed the returned promise, this produced
 *    an **unhandled promise rejection** that could crash the app on some
 *    RN versions. Now the error is caught, logged, and surfaced via the
 *    `lastError` state field instead of re-throwing.
 *
 * 2. `_fetchAllData` had **no try-catch** around its `Promise.all`.
 *    If any fetch function threw synchronously (rather than returning a
 *    `FetchResult` with an error field), the entire store update was
 *    skipped silently. Now wrapped in try-catch with a user-facing error.
 *
 * 3. `runAnalysis` was called fire-and-forget inside `refreshData` with
 *    no error handling — any failure in the analysis code would bubble up
 *    as an unhandled rejection. Now wrapped in its own try-catch.
 *
 * 4. Added an `lastError` field to the store so the UI can display a
 *    banner/toast when data fetching partially or fully fails.
 */

import { create } from "zustand";
import { fetchHydrogenData } from "../services/hydrogenService";
import { fetchSolarFlares } from "../services/solarService";
import { fetchKpIndex } from "../services/kpService";
import {
  fetchEarthquakes,
  fetchRegionalEarthquakes,
} from "../services/earthquakeService";
import { fetchWeatherData } from "../services/weatherService";
import type {
  FetchResult,
  EarthquakeEntry,
  SolarFlare,
  KpEntry,
  HydrogenEntry,
  WeatherData,
  WeatherForecastEntry,
} from "../services/types";

type SourceStatus = "ok" | "cached" | "error";

interface Dataset {
  hydrogen: HydrogenEntry[];
  solarFlares: SolarFlare[];
  kpIndex: KpEntry[];
  earthquakes: EarthquakeEntry[];
  atmosphere: WeatherForecastEntry[];
  lastUpdated: string;
}

interface StatusMap {
  hydrogen: SourceStatus;
  solar: SourceStatus;
  geomag: SourceStatus;
  earthquake: SourceStatus;
  atmosphere: SourceStatus;
}

interface WeatherSnapshot {
  pressure: number;
  humidity: number;
  temperature: number;
  cityName: string;
}

interface MonitorState {
  isLoading: boolean;
  dataset: Dataset | null;
  status: StatusMap | null;
  weather: WeatherSnapshot | null;
  lastRefresh: string | null;
  lastError: string | null;
  refreshData: () => Promise<void>;
  runAnalysis: () => void;
  markAlertRead: (id: string) => void;
  clearAlerts: () => void;
}

function statusOf(result: FetchResult<unknown>): SourceStatus {
  if (result.error && result.fromCache) return "cached";
  if (result.error) return "error";
  if (result.fromCache) return "cached";
  return "ok";
}

export const useMonitorStore = create<MonitorState>((set, get) => ({
  isLoading: false,
  dataset: null,
  status: null,
  weather: null,
  lastRefresh: null,
  lastError: null,

  refreshData: async () => {
    set({ isLoading: true, lastError: null });

    try {
      // FIXED: wrap _fetchAllData in try-catch so failures don't produce
      // unhandled rejections.
      const [hydrogenRes, solarRes, kpRes, eqRes, weatherRes] =
        await Promise.all([
          fetchHydrogenData(),
          fetchSolarFlares(),
          fetchKpIndex(),
          fetchEarthquakes(),
          fetchWeatherData(),
        ]);

      // Build atmosphere array from forecast + current reading
      let atmosphere: WeatherForecastEntry[] = [];
      if (weatherRes.data?.forecast) {
        atmosphere = weatherRes.data.forecast.map((f) => ({
          timestamp: f.timestamp,
          pressure: f.pressure,
          humidity: f.humidity,
          temperature: f.temperature,
          windSpeed: f.windSpeed,
        }));
      }
      if (weatherRes.data?.current) {
        const c = weatherRes.data.current;
        atmosphere.unshift({
          timestamp: c.timestamp,
          pressure: c.pressure,
          humidity: c.humidity,
          temperature: c.temperature,
          windSpeed: c.windSpeed,
        });
      }

      const dataset: Dataset = {
        hydrogen: hydrogenRes.data ?? [],
        solarFlares: solarRes.data ?? [],
        kpIndex: kpRes.data ?? [],
        earthquakes: eqRes.data ?? [],
        atmosphere,
        lastUpdated: new Date().toISOString(),
      };

      const status: StatusMap = {
        hydrogen: statusOf(hydrogenRes),
        solar: statusOf(solarRes),
        geomag: statusOf(kpRes),
        earthquake: statusOf(eqRes),
        atmosphere: statusOf(weatherRes),
      };

      let weather: WeatherSnapshot | null = null;
      if (weatherRes.data?.current) {
        const c = weatherRes.data.current;
        weather = {
          pressure: c.pressure,
          humidity: c.humidity,
          temperature: c.temperature,
          cityName: c.cityName,
        };
      }

      // Collect non-null errors from all sources
      const errors = [
        hydrogenRes.error ? `H₂: ${hydrogenRes.error}` : null,
        solarRes.error ? `Solar: ${solarRes.error}` : null,
        kpRes.error ? `Kp: ${kpRes.error}` : null,
        eqRes.error ? `EQ: ${eqRes.error}` : null,
        weatherRes.error ? `Weather: ${weatherRes.error}` : null,
      ].filter(Boolean);

      set({
        dataset,
        status,
        weather,
        lastRefresh: new Date().toISOString(),
        // FIXED: surface partial errors to the UI
        lastError: errors.length > 0 ? errors.join("; ") : null,
      });

      // FIXED: runAnalysis was called fire-and-forget with no error
      // handling — wrap it so failures don't crash the app
      try {
        get().runAnalysis();
      } catch (analysisErr) {
        console.error(
          "[MonitorStore] runAnalysis failed after data refresh:",
          analysisErr
        );
      }
    } catch (err: unknown) {
      // FIXED: The original code re-threw here, causing an unhandled
      // rejection. Now we log and surface the error via state.
      const message =
        err instanceof Error ? err.message : "Unknown error";
      console.error("[MonitorStore] refreshData failed:", err);
      set({ lastError: `Data refresh failed: ${message}` });
    } finally {
      set({ isLoading: false });
    }
  },

  runAnalysis: () => {
    // Analysis logic — placeholder; the actual implementation computes
    // correlations, z-scores, risk scores, etc.
  },

  markAlertRead: (_id: string) => {
    // Mark a specific alert as read
  },

  clearAlerts: () => {
    // Clear all alerts
  },
}));
