/**
 * Earthquake utility functions.
 * Handles magnitude classification, distance calculations, and severity metrics.
 */

function classifyMagnitude(magnitude) {
  if (typeof magnitude !== 'number' || isNaN(magnitude)) {
    return { level: 'unknown', label: 'Unknown', color: '#999999' };
  }
  if (magnitude < 2.0) {
    return { level: 'micro', label: 'Micro', color: '#00FF00' };
  }
  if (magnitude < 4.0) {
    return { level: 'minor', label: 'Minor', color: '#ADFF2F' };
  }
  if (magnitude < 5.0) {
    return { level: 'light', label: 'Light', color: '#FFFF00' };
  }
  if (magnitude < 6.0) {
    return { level: 'moderate', label: 'Moderate', color: '#FFA500' };
  }
  if (magnitude < 7.0) {
    return { level: 'strong', label: 'Strong', color: '#FF4500' };
  }
  if (magnitude < 8.0) {
    return { level: 'major', label: 'Major', color: '#FF0000' };
  }
  return { level: 'great', label: 'Great', color: '#8B0000' };
}

function calculateDistance(lat1, lon1, lat2, lon2) {
  if ([lat1, lon1, lat2, lon2].some(v => typeof v !== 'number' || isNaN(v))) {
    throw new Error('All coordinates must be valid numbers');
  }
  const R = 6371; // Earth's radius in km
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

function calculateIntensity(magnitude, distanceKm) {
  if (typeof magnitude !== 'number' || typeof distanceKm !== 'number') {
    return null;
  }
  if (distanceKm <= 0) {
    return magnitude;
  }
  // Simplified attenuation model (Modified Mercalli approximation)
  const intensity = magnitude - 1.7 * Math.log10(distanceKm);
  return Math.max(0, intensity);
}

function estimateAffectedRadius(magnitude) {
  if (typeof magnitude !== 'number' || isNaN(magnitude) || magnitude < 0) {
    return 0;
  }
  // Empirical formula: radius in km where shaking is felt
  return Math.pow(10, 0.5 * magnitude - 0.5);
}

function formatTimeSince(timestamp) {
  if (!timestamp) return 'Unknown';
  const now = Date.now();
  const diff = now - (timestamp instanceof Date ? timestamp.getTime() : timestamp);
  if (diff < 0) return 'In the future';
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function sortByMagnitude(earthquakes, descending = true) {
  return [...earthquakes].sort((a, b) =>
    descending ? b.magnitude - a.magnitude : a.magnitude - b.magnitude
  );
}

function filterByMinMagnitude(earthquakes, minMagnitude) {
  return earthquakes.filter(eq => eq.magnitude >= minMagnitude);
}

function filterByRadius(earthquakes, centerLat, centerLon, radiusKm) {
  return earthquakes.filter(eq => {
    const distance = calculateDistance(
      centerLat,
      centerLon,
      eq.coordinates.latitude,
      eq.coordinates.longitude
    );
    return distance <= radiusKm;
  });
}

function groupByDay(earthquakes) {
  const groups = {};
  earthquakes.forEach(eq => {
    if (!eq.time) return;
    const dateKey = eq.time instanceof Date
      ? eq.time.toISOString().split('T')[0]
      : new Date(eq.time).toISOString().split('T')[0];
    if (!groups[dateKey]) {
      groups[dateKey] = [];
    }
    groups[dateKey].push(eq);
  });
  return groups;
}

module.exports = {
  classifyMagnitude,
  calculateDistance,
  toRadians,
  calculateIntensity,
  estimateAffectedRadius,
  formatTimeSince,
  sortByMagnitude,
  filterByMinMagnitude,
  filterByRadius,
  groupByDay,
};
