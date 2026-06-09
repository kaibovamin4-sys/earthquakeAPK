/**
 * useGeoStore — Zustand store that uses the refactored shared
 * utilities instead of inlining fetch/cache/transform logic.
 */

import { create } from 'zustand';

import {
  fetchHydrogenData,
  fetchSolarFlares,
  fetchKpIndex,
  fetchEarthquakes,
  fetchWeatherData,
} from '../services';
import { statusOf } from '../utils/statusOf';
import type {
  DashboardPayload,
  Dataset,
  DataStatus,
  CurrentWeather,
  AtmosphereReading,
} from '../types';

interface Alert {
  id: string;
  message: string;
  read: boolean;
}

interface GeoState {
  dataset: Dataset;
  status: DataStatus;
  weather: CurrentWeather | null;
  alerts: Alert[];
  loading: boolean;

  refreshData: () => Promise<void>;
  runAnalysis: () => void;
  markAlertRead: (id: string) => void;
  clearAlerts: () => void;
}

const emptyDataset: Dataset = {
  hydrogen: [],
  solarFlares: [],
  kpIndex: [],
  earthquakes: [],
  atmosphere: [],
  lastUpdated: '',
};

const defaultStatus: DataStatus = {
  hydrogen: 'ok',
  solar: 'ok',
  geomag: 'ok',
  earthquake: 'ok',
  atmosphere: 'ok',
};

export const useGeoStore = create<GeoState>((set, get) => ({
  dataset: emptyDataset,
  status: defaultStatus,
  weather: null,
  alerts: [],
  loading: false,

  async refreshData() {
    set({ loading: true });

    // All five fetches use the shared fetchWithCache utility.
    const [hydrogenRes, solarRes, kpRes, eqRes, weatherRes] =
      await Promise.all([
        fetchHydrogenData('CHANNEL_ID', 'API_KEY'),
        fetchSolarFlares(),
        fetchKpIndex(),
        fetchEarthquakes(),
        fetchWeatherData(43.24, 76.95, 'OWM_KEY'),
      ]);

    // Build atmosphere array from weather forecast
    const atmosphere: AtmosphereReading[] = (
      weatherRes.data?.forecast ?? []
    ).map((f) => ({
      timestamp: f.timestamp,
      pressure: f.pressure,
      humidity: f.humidity,
      temperature: f.temperature,
      windSpeed: f.windSpeed,
    }));

    // statusOf() replaces the inlined status derivation
    const status: DataStatus = {
      hydrogen: statusOf(hydrogenRes),
      solar: statusOf(solarRes),
      geomag: statusOf(kpRes),
      earthquake: statusOf(eqRes),
      atmosphere: statusOf(weatherRes),
    };

    set({
      dataset: {
        hydrogen: hydrogenRes.data ?? [],
        solarFlares: solarRes.data ?? [],
        kpIndex: kpRes.data ?? [],
        earthquakes: eqRes.data ?? [],
        atmosphere,
        lastUpdated: new Date().toISOString(),
      },
      status,
      weather: weatherRes.data?.current ?? null,
      loading: false,
    });
  },

  runAnalysis() {
    // Placeholder — analysis logic uses shared stats utilities
  },

  markAlertRead(id: string) {
    set((state) => ({
      alerts: state.alerts.map((a) =>
        a.id === id ? { ...a, read: true } : a,
      ),
    }));
  },

  clearAlerts() {
    set({ alerts: [] });
  },
}));
