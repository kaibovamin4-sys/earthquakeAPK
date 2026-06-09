import { fetchWithCache } from './fetchWithCache';
import { parseFeatures } from '../utils/geo';
import type { Earthquake, FetchResult } from '../types';

const USGS_GLOBAL =
  'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson';
const USGS_REGIONAL =
  'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_hour.geojson';

export async function fetchEarthquakes(): Promise<FetchResult<Earthquake[]>> {
  return fetchWithCache<any, Earthquake[]>({
    cacheKey: 'earthquakes',
    url: USGS_GLOBAL,
    errorTag: 'USGS',
    fallback: [],
    transform: (raw) => parseFeatures(raw.features),
  });
}

export async function fetchRegionalEarthquakes(): Promise<
  FetchResult<Earthquake[]>
> {
  return fetchWithCache<any, Earthquake[]>({
    cacheKey: 'earthquakes_regional',
    url: USGS_REGIONAL,
    errorTag: 'USGS regional',
    fallback: [],
    ttl: 300_000, // 5 min
    transform: (raw) => parseFeatures(raw.features),
  });
}
