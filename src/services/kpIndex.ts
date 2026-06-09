import { fetchWithCache } from './fetchWithCache';
import type { FetchResult, KpReading } from '../types';

interface NoaaKpEntry {
  time_tag: string;
  Kp: number | string;
}

export async function fetchKpIndex(): Promise<FetchResult<KpReading[]>> {
  return fetchWithCache<NoaaKpEntry[], KpReading[]>({
    cacheKey: 'kpIndex',
    url: 'https://services.swpc.noaa.gov/json/geomag/kp_index_1m.json',
    errorTag: 'NOAA',
    fallback: [],
    transform(raw) {
      return raw
        .map((entry) => ({
          timestamp: entry.time_tag,
          kp:
            typeof entry.Kp === 'number'
              ? entry.Kp
              : parseFloat(String(entry.Kp)),
        }))
        .filter((r) => !isNaN(r.kp));
    },
  });
}
