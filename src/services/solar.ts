import { fetchWithCache } from './fetchWithCache';
import { flareIntensity } from '../utils/flareIntensity';
import type { FetchResult, SolarFlare } from '../types';

interface DonkiFlare {
  classType: string | null;
  beginTime: string;
  peakTime: string | null;
  endTime: string;
}

export async function fetchSolarFlares(
  startDate?: string,
  nasaApiKey = 'DEMO_KEY',
): Promise<FetchResult<SolarFlare[]>> {
  const start = startDate ?? sevenDaysAgo();

  return fetchWithCache<DonkiFlare[], SolarFlare[]>({
    cacheKey: 'solarFlares',
    url: `https://api.nasa.gov/DONKI/FLR?startDate=${start}&api_key=${nasaApiKey}`,
    errorTag: 'NASA DONKI',
    fallback: [],
    transform(raw) {
      return raw.map((f) => {
        const cls = f.classType ?? 'B';
        return {
          flareClass: cls,
          beginTime: f.beginTime,
          peakTime: f.peakTime ?? f.beginTime,
          endTime: f.endTime,
          intensity: flareIntensity(cls),
        };
      });
    },
  });
}

function sevenDaysAgo(): string {
  const d = new Date();
  d.setDate(d.getDate() - 7);
  return d.toISOString().slice(0, 10);
}
