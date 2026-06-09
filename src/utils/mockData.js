/**
 * Mock earthquake data generator for testing and offline use.
 * Generates realistic earthquake data around a given center point.
 */

const DEFAULT_CENTER = { latitude: 43.298539, longitude: 76.840428 }; // Almaty, Kazakhstan
const MAGNITUDE_DISTRIBUTION = [0.3, 0.3, 0.2, 0.1, 0.05, 0.03, 0.015, 0.005];
const PLACE_TEMPLATES = [
  '{dist}km {dir} of Almaty, Kazakhstan',
  '{dist}km {dir} of Tashkent, Uzbekistan',
  '{dist}km {dir} of Bishkek, Kyrgyzstan',
  '{dist}km {dir} of Dushanbe, Tajikistan',
];
const DIRECTIONS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

function seededRandom(seed) {
  let s = seed;
  return function () {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

function generateMagnitude(random) {
  const r = random();
  let cumulative = 0;
  for (let i = 0; i < MAGNITUDE_DISTRIBUTION.length; i++) {
    cumulative += MAGNITUDE_DISTRIBUTION[i];
    if (r <= cumulative) {
      const base = i + 0.5;
      return Math.round((base + random() * 1.0) * 10) / 10;
    }
  }
  return Math.round((0.5 + random() * 1.5) * 10) / 10;
}

function generateCoordinates(center, radiusKm, random) {
  const angle = random() * 2 * Math.PI;
  const distance = random() * radiusKm;
  const dLat = (distance * Math.cos(angle)) / 111.32;
  const dLon = (distance * Math.sin(angle)) / (111.32 * Math.cos((center.latitude * Math.PI) / 180));
  return {
    latitude: center.latitude + dLat,
    longitude: center.longitude + dLon,
    depth: Math.round((random() * 70 + 1) * 10) / 10,
  };
}

function generatePlace(distance, random) {
  const dir = DIRECTIONS[Math.floor(random() * DIRECTIONS.length)];
  const template = PLACE_TEMPLATES[Math.floor(random() * PLACE_TEMPLATES.length)];
  return template.replace('{dist}', Math.round(distance)).replace('{dir}', dir);
}

function generateMockEarthquakes(count = 20, options = {}) {
  const {
    center = DEFAULT_CENTER,
    radiusKm = 1000,
    seed = 42,
    startTime = Date.now() - 24 * 60 * 60 * 1000,
    endTime = Date.now(),
  } = options;

  if (count < 0) throw new Error('Count must be non-negative');
  if (radiusKm <= 0) throw new Error('Radius must be positive');

  const random = seededRandom(seed);
  const earthquakes = [];
  const timeRange = endTime - startTime;

  for (let i = 0; i < count; i++) {
    const coords = generateCoordinates(center, radiusKm, random);
    const magnitude = generateMagnitude(random);
    const time = new Date(startTime + random() * timeRange);
    const distFromCenter = Math.round(random() * radiusKm);

    earthquakes.push({
      id: `mock_${seed}_${i}`,
      magnitude,
      place: generatePlace(distFromCenter, random),
      time,
      updated: new Date(time.getTime() + random() * 60000),
      url: null,
      detail: null,
      felt: magnitude > 3 ? Math.floor(random() * 100) : null,
      tsunami: magnitude >= 7 && random() > 0.7,
      significance: Math.round(magnitude * 100 + random() * 50),
      type: 'earthquake',
      title: `M ${magnitude} - ${generatePlace(distFromCenter, random)}`,
      coordinates: coords,
    });
  }

  return earthquakes.sort((a, b) => b.time - a.time);
}

function generateGeoJsonResponse(count = 20, options = {}) {
  const earthquakes = generateMockEarthquakes(count, options);
  return {
    type: 'FeatureCollection',
    metadata: {
      generated: Date.now(),
      url: 'mock://earthquake-data',
      title: 'Mock Earthquake Data',
      count: earthquakes.length,
    },
    features: earthquakes.map(eq => ({
      type: 'Feature',
      id: eq.id,
      properties: {
        mag: eq.magnitude,
        place: eq.place,
        time: eq.time.getTime(),
        updated: eq.updated.getTime(),
        url: eq.url,
        detail: eq.detail,
        felt: eq.felt,
        tsunami: eq.tsunami ? 1 : 0,
        sig: eq.significance,
        type: eq.type,
        title: eq.title,
      },
      geometry: {
        type: 'Point',
        coordinates: [eq.coordinates.longitude, eq.coordinates.latitude, eq.coordinates.depth],
      },
    })),
  };
}

module.exports = {
  DEFAULT_CENTER,
  MAGNITUDE_DISTRIBUTION,
  PLACE_TEMPLATES,
  DIRECTIONS,
  seededRandom,
  generateMagnitude,
  generateCoordinates,
  generatePlace,
  generateMockEarthquakes,
  generateGeoJsonResponse,
};
