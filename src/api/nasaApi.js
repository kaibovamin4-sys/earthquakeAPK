/**
 * NASA DONKI (Space Weather) API client.
 * Fetches solar flare data from NASA's DONKI service.
 */

const NASA_BASE_URL = 'https://api.nasa.gov';
const DONKI_FLR_ENDPOINT = `${NASA_BASE_URL}/DONKI/FLR`;

function formatDate(date) {
  if (!(date instanceof Date) || isNaN(date.getTime())) {
    throw new Error('Invalid date provided');
  }
  return date.toISOString().split('T')[0];
}

function buildFlareUrl(startDate, endDate, apiKey = 'DEMO_KEY') {
  if (!startDate) {
    throw new Error('startDate is required');
  }
  const params = new URLSearchParams();
  params.set('startDate', formatDate(startDate));
  if (endDate) {
    params.set('endDate', formatDate(endDate));
  }
  params.set('api_key', apiKey);
  return `${DONKI_FLR_ENDPOINT}?${params.toString()}`;
}

async function fetchSolarFlares(startDate, endDate, apiKey = 'DEMO_KEY', fetchFn = globalThis.fetch) {
  const url = buildFlareUrl(startDate, endDate, apiKey);
  const response = await fetchFn(url);
  if (!response.ok) {
    throw new Error(`NASA API error: ${response.status} ${response.statusText}`);
  }
  return response.json();
}

function classifySolarFlare(classType) {
  if (!classType || typeof classType !== 'string') {
    return { level: 'unknown', description: 'Unknown classification' };
  }
  const prefix = classType.charAt(0).toUpperCase();
  switch (prefix) {
    case 'X':
      return { level: 'extreme', description: 'Major solar flare – may affect Earth systems' };
    case 'M':
      return { level: 'strong', description: 'Moderate solar flare – minor radio disruptions' };
    case 'C':
      return { level: 'moderate', description: 'Small solar flare – minimal Earth effects' };
    case 'B':
      return { level: 'minor', description: 'Weak solar flare – no significant effects' };
    case 'A':
      return { level: 'minimal', description: 'Background-level solar flare' };
    default:
      return { level: 'unknown', description: 'Unknown classification' };
  }
}

module.exports = {
  NASA_BASE_URL,
  DONKI_FLR_ENDPOINT,
  formatDate,
  buildFlareUrl,
  fetchSolarFlares,
  classifySolarFlare,
};
