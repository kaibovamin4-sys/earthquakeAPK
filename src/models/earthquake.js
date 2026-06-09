/**
 * Earthquake data model and validation.
 */

const VALID_TYPES = ['earthquake', 'quarry blast', 'explosion', 'ice quake', 'other event'];

function validateEarthquake(data) {
  const errors = [];

  if (data.magnitude !== undefined && data.magnitude !== null) {
    if (typeof data.magnitude !== 'number' || isNaN(data.magnitude)) {
      errors.push('magnitude must be a number');
    } else if (data.magnitude < -2 || data.magnitude > 10) {
      errors.push('magnitude must be between -2 and 10');
    }
  }

  if (data.coordinates) {
    const { latitude, longitude, depth } = data.coordinates;
    if (typeof latitude !== 'number' || latitude < -90 || latitude > 90) {
      errors.push('latitude must be between -90 and 90');
    }
    if (typeof longitude !== 'number' || longitude < -180 || longitude > 180) {
      errors.push('longitude must be between -180 and 180');
    }
    if (depth !== undefined && depth !== null) {
      if (typeof depth !== 'number' || depth < -5 || depth > 1000) {
        errors.push('depth must be between -5 and 1000 km');
      }
    }
  } else {
    errors.push('coordinates are required');
  }

  if (data.type && !VALID_TYPES.includes(data.type)) {
    errors.push(`type must be one of: ${VALID_TYPES.join(', ')}`);
  }

  if (data.time && !(data.time instanceof Date) && typeof data.time !== 'number') {
    errors.push('time must be a Date object or timestamp number');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

function createEarthquake(data) {
  const validation = validateEarthquake(data);
  if (!validation.valid) {
    throw new Error(`Invalid earthquake data: ${validation.errors.join('; ')}`);
  }

  return {
    id: data.id || null,
    magnitude: data.magnitude ?? null,
    place: data.place || 'Unknown location',
    time: data.time instanceof Date ? data.time : data.time ? new Date(data.time) : null,
    updated: data.updated instanceof Date ? data.updated : data.updated ? new Date(data.updated) : null,
    url: data.url || null,
    felt: data.felt ?? null,
    tsunami: Boolean(data.tsunami),
    significance: data.significance ?? 0,
    type: data.type || 'earthquake',
    title: data.title || `M ${data.magnitude} - ${data.place || 'Unknown'}`,
    coordinates: {
      latitude: data.coordinates.latitude,
      longitude: data.coordinates.longitude,
      depth: data.coordinates.depth ?? 0,
    },
  };
}

function isSignificant(earthquake) {
  return earthquake.significance >= 600 || earthquake.magnitude >= 6.0;
}

function hasTsunamiRisk(earthquake) {
  return earthquake.tsunami || (earthquake.magnitude >= 7.0 && earthquake.coordinates.depth < 70);
}

function getDepthCategory(depth) {
  if (typeof depth !== 'number' || isNaN(depth)) return 'unknown';
  if (depth < 70) return 'shallow';
  if (depth < 300) return 'intermediate';
  return 'deep';
}

module.exports = {
  VALID_TYPES,
  validateEarthquake,
  createEarthquake,
  isSignificant,
  hasTsunamiRisk,
  getDepthCategory,
};
