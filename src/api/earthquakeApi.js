/**
 * USGS Earthquake API client.
 * Fetches earthquake data from the USGS Earthquake Hazards Program.
 */

const USGS_BASE_URL = 'https://earthquake.usgs.gov';
const FDSNWS_ENDPOINT = `${USGS_BASE_URL}/fdsnws/event/1/query`;
const SUMMARY_ENDPOINT = `${USGS_BASE_URL}/earthquakes/feed/v1.0/summary`;

const DEFAULT_PARAMS = {
  format: 'geojson',
  latitude: 43.298539,
  longitude: 76.840428,
  maxradiuskm: 1000,
  minmagnitude: 0.5,
  orderby: 'time',
  limit: 100,
};

function buildQueryString(params) {
  return Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join('&');
}

function buildFdsnUrl(params = {}) {
  const merged = { ...DEFAULT_PARAMS, ...params };
  return `${FDSNWS_ENDPOINT}?${buildQueryString(merged)}`;
}

function buildSummaryUrl(period = 'all_day', magnitude = 'all') {
  return `${SUMMARY_ENDPOINT}/${magnitude}_${period}.geojson`;
}

async function fetchEarthquakes(params = {}, fetchFn = globalThis.fetch) {
  const url = buildFdsnUrl(params);
  const response = await fetchFn(url);
  if (!response.ok) {
    throw new Error(`USGS API error: ${response.status} ${response.statusText}`);
  }
  return response.json();
}

async function fetchSummary(period = 'all_day', magnitude = 'all', fetchFn = globalThis.fetch) {
  const url = buildSummaryUrl(period, magnitude);
  const response = await fetchFn(url);
  if (!response.ok) {
    throw new Error(`USGS Summary API error: ${response.status} ${response.statusText}`);
  }
  return response.json();
}

function parseEarthquakeFeature(feature) {
  if (!feature || !feature.properties || !feature.geometry) {
    return null;
  }
  const { properties, geometry, id } = feature;
  return {
    id: id || null,
    magnitude: properties.mag,
    place: properties.place,
    time: properties.time ? new Date(properties.time) : null,
    updated: properties.updated ? new Date(properties.updated) : null,
    url: properties.url,
    detail: properties.detail,
    felt: properties.felt,
    tsunami: properties.tsunami === 1,
    significance: properties.sig,
    type: properties.type,
    title: properties.title,
    coordinates: {
      longitude: geometry.coordinates[0],
      latitude: geometry.coordinates[1],
      depth: geometry.coordinates[2],
    },
  };
}

function parseGeoJsonResponse(geojson) {
  if (!geojson || !geojson.features) {
    return [];
  }
  return geojson.features
    .map(parseEarthquakeFeature)
    .filter(Boolean);
}

module.exports = {
  USGS_BASE_URL,
  FDSNWS_ENDPOINT,
  SUMMARY_ENDPOINT,
  DEFAULT_PARAMS,
  buildQueryString,
  buildFdsnUrl,
  buildSummaryUrl,
  fetchEarthquakes,
  fetchSummary,
  parseEarthquakeFeature,
  parseGeoJsonResponse,
};
