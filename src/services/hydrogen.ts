import { fetchWithCache } from './fetchWithCache';
import type { FetchResult, HydrogenReading } from '../types';

const THINGSPEAK_BASE = 'https://api.thingspeak.com';

interface ThingSpeakFeed {
  created_at: string;
  field1: string | null;
}

interface ThingSpeakResponse {
  feeds: ThingSpeakFeed[];
}

export async function fetchHydrogenData(
  channelId: string,
  apiKey: string,
  results = 200,
): Promise<FetchResult<HydrogenReading[]>> {
  return fetchWithCache<ThingSpeakResponse, HydrogenReading[]>({
    cacheKey: 'hydrogen',
    url: `${THINGSPEAK_BASE}/${channelId}/feeds.json?api_key=${apiKey}&results=${results}`,
    options: { headers: { Accept: 'application/json' } },
    errorTag: 'ThingSpeak',
    fallback: [],
    transform(raw) {
      return raw.feeds
        .filter((f) => f.field1 !== null)
        .map((f) => ({
          timestamp: f.created_at,
          ppm: parseFloat(f.field1!),
        }));
    },
  });
}
