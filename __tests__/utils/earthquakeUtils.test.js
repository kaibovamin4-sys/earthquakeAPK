const {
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
} = require('../../src/utils/earthquakeUtils');

describe('earthquakeUtils', () => {
  describe('classifyMagnitude', () => {
    it('should classify magnitude < 2.0 as micro', () => {
      expect(classifyMagnitude(1.5)).toEqual({ level: 'micro', label: 'Micro', color: '#00FF00' });
    });

    it('should classify magnitude 2.0-3.9 as minor', () => {
      expect(classifyMagnitude(3.5)).toEqual({ level: 'minor', label: 'Minor', color: '#ADFF2F' });
    });

    it('should classify magnitude 4.0-4.9 as light', () => {
      expect(classifyMagnitude(4.5)).toEqual({ level: 'light', label: 'Light', color: '#FFFF00' });
    });

    it('should classify magnitude 5.0-5.9 as moderate', () => {
      expect(classifyMagnitude(5.5)).toEqual({ level: 'moderate', label: 'Moderate', color: '#FFA500' });
    });

    it('should classify magnitude 6.0-6.9 as strong', () => {
      expect(classifyMagnitude(6.5)).toEqual({ level: 'strong', label: 'Strong', color: '#FF4500' });
    });

    it('should classify magnitude 7.0-7.9 as major', () => {
      expect(classifyMagnitude(7.5)).toEqual({ level: 'major', label: 'Major', color: '#FF0000' });
    });

    it('should classify magnitude >= 8.0 as great', () => {
      expect(classifyMagnitude(8.5)).toEqual({ level: 'great', label: 'Great', color: '#8B0000' });
    });

    it('should return unknown for NaN', () => {
      expect(classifyMagnitude(NaN)).toEqual({ level: 'unknown', label: 'Unknown', color: '#999999' });
    });

    it('should return unknown for non-number', () => {
      expect(classifyMagnitude('5.0')).toEqual({ level: 'unknown', label: 'Unknown', color: '#999999' });
    });

    it('should handle boundary value 2.0 as minor', () => {
      expect(classifyMagnitude(2.0)).toEqual({ level: 'minor', label: 'Minor', color: '#ADFF2F' });
    });

    it('should handle negative magnitude as micro', () => {
      expect(classifyMagnitude(-1.0)).toEqual({ level: 'micro', label: 'Micro', color: '#00FF00' });
    });
  });

  describe('calculateDistance', () => {
    it('should return 0 for same coordinates', () => {
      expect(calculateDistance(43.298, 76.840, 43.298, 76.840)).toBeCloseTo(0, 1);
    });

    it('should calculate distance between Almaty and Tashkent (~600km)', () => {
      const distance = calculateDistance(43.238, 76.946, 41.299, 69.240);
      expect(distance).toBeGreaterThan(500);
      expect(distance).toBeLessThan(700);
    });

    it('should calculate antipodal distance (~20000km)', () => {
      const distance = calculateDistance(0, 0, 0, 180);
      expect(distance).toBeCloseTo(20015, -2);
    });

    it('should throw for invalid latitude', () => {
      expect(() => calculateDistance(NaN, 0, 0, 0)).toThrow('All coordinates must be valid numbers');
    });

    it('should throw for non-number input', () => {
      expect(() => calculateDistance('43', 76, 41, 69)).toThrow('All coordinates must be valid numbers');
    });
  });

  describe('toRadians', () => {
    it('should convert 0 degrees to 0 radians', () => {
      expect(toRadians(0)).toBe(0);
    });

    it('should convert 180 degrees to PI radians', () => {
      expect(toRadians(180)).toBeCloseTo(Math.PI);
    });

    it('should convert 90 degrees to PI/2 radians', () => {
      expect(toRadians(90)).toBeCloseTo(Math.PI / 2);
    });

    it('should convert negative degrees', () => {
      expect(toRadians(-90)).toBeCloseTo(-Math.PI / 2);
    });
  });

  describe('calculateIntensity', () => {
    it('should return magnitude when distance is 0', () => {
      expect(calculateIntensity(5.0, 0)).toBe(5.0);
    });

    it('should decrease intensity with distance', () => {
      const near = calculateIntensity(5.0, 10);
      const far = calculateIntensity(5.0, 100);
      expect(near).toBeGreaterThan(far);
    });

    it('should never return negative', () => {
      expect(calculateIntensity(1.0, 10000)).toBe(0);
    });

    it('should return null for non-number magnitude', () => {
      expect(calculateIntensity('5', 10)).toBeNull();
    });

    it('should return null for non-number distance', () => {
      expect(calculateIntensity(5, '10')).toBeNull();
    });
  });

  describe('estimateAffectedRadius', () => {
    it('should return 0 for negative magnitude', () => {
      expect(estimateAffectedRadius(-1)).toBe(0);
    });

    it('should return 0 for NaN', () => {
      expect(estimateAffectedRadius(NaN)).toBe(0);
    });

    it('should increase with magnitude', () => {
      const r5 = estimateAffectedRadius(5);
      const r7 = estimateAffectedRadius(7);
      expect(r7).toBeGreaterThan(r5);
    });

    it('should return a positive value for magnitude 0', () => {
      expect(estimateAffectedRadius(0)).toBeGreaterThan(0);
    });

    it('should return reasonable radius for M5 (~100km)', () => {
      const radius = estimateAffectedRadius(5);
      expect(radius).toBeGreaterThan(50);
      expect(radius).toBeLessThan(500);
    });
  });

  describe('formatTimeSince', () => {
    beforeEach(() => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2024-06-01T12:00:00Z'));
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should show seconds for recent events', () => {
      const timestamp = Date.now() - 30000;
      expect(formatTimeSince(timestamp)).toBe('30s ago');
    });

    it('should show minutes', () => {
      const timestamp = Date.now() - 5 * 60 * 1000;
      expect(formatTimeSince(timestamp)).toBe('5m ago');
    });

    it('should show hours', () => {
      const timestamp = Date.now() - 3 * 60 * 60 * 1000;
      expect(formatTimeSince(timestamp)).toBe('3h ago');
    });

    it('should show days', () => {
      const timestamp = Date.now() - 2 * 24 * 60 * 60 * 1000;
      expect(formatTimeSince(timestamp)).toBe('2d ago');
    });

    it('should return "Unknown" for null', () => {
      expect(formatTimeSince(null)).toBe('Unknown');
    });

    it('should handle Date objects', () => {
      const date = new Date(Date.now() - 120000);
      expect(formatTimeSince(date)).toBe('2m ago');
    });

    it('should handle future timestamps', () => {
      const future = Date.now() + 60000;
      expect(formatTimeSince(future)).toBe('In the future');
    });
  });

  describe('sortByMagnitude', () => {
    const earthquakes = [
      { magnitude: 3.5 },
      { magnitude: 5.2 },
      { magnitude: 2.1 },
      { magnitude: 7.8 },
    ];

    it('should sort descending by default', () => {
      const sorted = sortByMagnitude(earthquakes);
      expect(sorted[0].magnitude).toBe(7.8);
      expect(sorted[3].magnitude).toBe(2.1);
    });

    it('should sort ascending when specified', () => {
      const sorted = sortByMagnitude(earthquakes, false);
      expect(sorted[0].magnitude).toBe(2.1);
      expect(sorted[3].magnitude).toBe(7.8);
    });

    it('should not mutate original array', () => {
      const original = [...earthquakes];
      sortByMagnitude(earthquakes);
      expect(earthquakes).toEqual(original);
    });
  });

  describe('filterByMinMagnitude', () => {
    const earthquakes = [
      { magnitude: 1.0 },
      { magnitude: 3.5 },
      { magnitude: 5.0 },
      { magnitude: 6.5 },
    ];

    it('should filter earthquakes below threshold', () => {
      const result = filterByMinMagnitude(earthquakes, 4.0);
      expect(result).toHaveLength(2);
      expect(result[0].magnitude).toBe(5.0);
    });

    it('should include exact threshold value', () => {
      const result = filterByMinMagnitude(earthquakes, 3.5);
      expect(result).toHaveLength(3);
    });

    it('should return all if threshold is 0', () => {
      expect(filterByMinMagnitude(earthquakes, 0)).toHaveLength(4);
    });
  });

  describe('filterByRadius', () => {
    const earthquakes = [
      { coordinates: { latitude: 43.3, longitude: 76.9 } },   // ~6km from center
      { coordinates: { latitude: 44.0, longitude: 77.0 } },   // ~78km from center
      { coordinates: { latitude: 50.0, longitude: 80.0 } },   // ~780km from center
    ];

    it('should filter earthquakes outside radius', () => {
      const result = filterByRadius(earthquakes, 43.298, 76.840, 100);
      expect(result).toHaveLength(2);
    });

    it('should return all within large radius', () => {
      const result = filterByRadius(earthquakes, 43.298, 76.840, 1000);
      expect(result).toHaveLength(3);
    });

    it('should return none for very small radius', () => {
      const result = filterByRadius(earthquakes, 43.298, 76.840, 1);
      expect(result).toHaveLength(0);
    });
  });

  describe('groupByDay', () => {
    it('should group earthquakes by date', () => {
      const earthquakes = [
        { time: new Date('2024-01-15T10:00:00Z') },
        { time: new Date('2024-01-15T14:00:00Z') },
        { time: new Date('2024-01-16T08:00:00Z') },
      ];
      const groups = groupByDay(earthquakes);
      expect(Object.keys(groups)).toHaveLength(2);
      expect(groups['2024-01-15']).toHaveLength(2);
      expect(groups['2024-01-16']).toHaveLength(1);
    });

    it('should skip earthquakes with no time', () => {
      const earthquakes = [{ time: null }, { time: new Date('2024-01-15T10:00:00Z') }];
      const groups = groupByDay(earthquakes);
      expect(Object.keys(groups)).toHaveLength(1);
    });

    it('should handle timestamp numbers', () => {
      const earthquakes = [{ time: 1705312800000 }]; // 2024-01-15
      const groups = groupByDay(earthquakes);
      expect(Object.keys(groups)).toHaveLength(1);
    });

    it('should return empty object for empty array', () => {
      expect(groupByDay([])).toEqual({});
    });
  });
});
