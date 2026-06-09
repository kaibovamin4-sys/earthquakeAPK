import type { Earthquake } from '../types';

const DEG_TO_RAD = Math.PI / 180;
const EARTH_RADIUS_KM = 6371;

/** Haversine distance in kilometres between two lat/lng pairs. */
export function distKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const dLat = (lat2 - lat1) * DEG_TO_RAD;
  const dLon = (lon2 - lon1) * DEG_TO_RAD;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * DEG_TO_RAD) *
      Math.cos(lat2 * DEG_TO_RAD) *
      Math.sin(dLon / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Almaty coordinates used as the regional reference point
const ALMATY_LAT = 43.238949;
const ALMATY_LNG = 76.945465;

export function distanceFromAlmaty(lat: number, lng: number): number {
  return distKm(ALMATY_LAT, ALMATY_LNG, lat, lng);
}

/** Parse USGS GeoJSON features into our Earthquake model. */
export function parseFeatures(features: any[]): Earthquake[] {
  return features.map((f: any) => ({
    time: new Date(f.properties.time).toISOString(),
    magnitude: f.properties.mag,
    place: f.properties.place ?? '',
    lat: f.geometry.coordinates[1],
    lng: f.geometry.coordinates[0],
    depth: f.geometry.coordinates[2],
  }));
}
