const {
  DEFAULT_CENTER,
  seededRandom,
  generateMagnitude,
  generateCoordinates,
  generatePlace,
  generateMockEarthquakes,
  generateGeoJsonResponse,
  DIRECTIONS,
  PLACE_TEMPLATES,
} = require('../../src/utils/mockData');

describe('mockData', () => {
  describe('seededRandom', () => {
    it('should produce deterministic results for same seed', () => {
      const rng1 = seededRandom(42);
      const rng2 = seededRandom(42);
      const results1 = Array.from({ length: 10 }, () => rng1());
      const results2 = Array.from({ length: 10 }, () => rng2());
      expect(results1).toEqual(results2);
    });

    it('should produce different results for different seeds', () => {
      const rng1 = seededRandom(42);
      const rng2 = seededRandom(99);
      const v1 = rng1();
      const v2 = rng2();
      expect(v1).not.toBe(v2);
    });

    it('should produce values between 0 and 1', () => {
      const rng = seededRandom(123);
      for (let i = 0; i < 100; i++) {
        const v = rng();
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    });
  });

  describe('generateMagnitude', () => {
    it('should produce values >= 0.5', () => {
      const rng = seededRandom(42);
      for (let i = 0; i < 50; i++) {
        const mag = generateMagnitude(rng);
        expect(mag).toBeGreaterThanOrEqual(0.5);
      }
    });

    it('should produce values <= 9.5', () => {
      const rng = seededRandom(42);
      for (let i = 0; i < 100; i++) {
        const mag = generateMagnitude(rng);
        expect(mag).toBeLessThanOrEqual(9.5);
      }
    });

    it('should be deterministic with same seed', () => {
      const rng1 = seededRandom(42);
      const rng2 = seededRandom(42);
      expect(generateMagnitude(rng1)).toBe(generateMagnitude(rng2));
    });
  });

  describe('generateCoordinates', () => {
    it('should produce coordinates near center', () => {
      const rng = seededRandom(42);
      const coords = generateCoordinates(DEFAULT_CENTER, 100, rng);
      expect(coords.latitude).toBeCloseTo(DEFAULT_CENTER.latitude, 0);
      expect(coords.longitude).toBeCloseTo(DEFAULT_CENTER.longitude, 0);
    });

    it('should produce depth between 1 and 71', () => {
      const rng = seededRandom(42);
      for (let i = 0; i < 50; i++) {
        const coords = generateCoordinates(DEFAULT_CENTER, 500, rng);
        expect(coords.depth).toBeGreaterThanOrEqual(1);
        expect(coords.depth).toBeLessThanOrEqual(71);
      }
    });

    it('should have latitude, longitude, and depth properties', () => {
      const rng = seededRandom(42);
      const coords = generateCoordinates(DEFAULT_CENTER, 100, rng);
      expect(coords).toHaveProperty('latitude');
      expect(coords).toHaveProperty('longitude');
      expect(coords).toHaveProperty('depth');
    });
  });

  describe('generatePlace', () => {
    it('should include direction', () => {
      const rng = seededRandom(42);
      const place = generatePlace(150, rng);
      const hasDirection = DIRECTIONS.some(dir => place.includes(dir));
      expect(hasDirection).toBe(true);
    });

    it('should include distance', () => {
      const rng = seededRandom(42);
      const place = generatePlace(150, rng);
      expect(place).toContain('150');
    });

    it('should match one of the templates', () => {
      const rng = seededRandom(42);
      const place = generatePlace(100, rng);
      const matchesTemplate = PLACE_TEMPLATES.some(t => {
        const cityPart = t.split('{dir} of ')[1];
        return cityPart && place.includes(cityPart);
      });
      expect(matchesTemplate).toBe(true);
    });
  });

  describe('generateMockEarthquakes', () => {
    it('should generate the requested number of earthquakes', () => {
      const result = generateMockEarthquakes(10);
      expect(result).toHaveLength(10);
    });

    it('should generate 0 earthquakes when count is 0', () => {
      expect(generateMockEarthquakes(0)).toHaveLength(0);
    });

    it('should throw for negative count', () => {
      expect(() => generateMockEarthquakes(-1)).toThrow('Count must be non-negative');
    });

    it('should throw for non-positive radius', () => {
      expect(() => generateMockEarthquakes(10, { radiusKm: 0 })).toThrow('Radius must be positive');
    });

    it('should produce deterministic results with same seed', () => {
      const r1 = generateMockEarthquakes(5, { seed: 42 });
      const r2 = generateMockEarthquakes(5, { seed: 42 });
      expect(r1.map(e => e.id)).toEqual(r2.map(e => e.id));
      expect(r1.map(e => e.magnitude)).toEqual(r2.map(e => e.magnitude));
    });

    it('should sort by time descending (most recent first)', () => {
      const result = generateMockEarthquakes(20);
      for (let i = 1; i < result.length; i++) {
        expect(result[i - 1].time.getTime()).toBeGreaterThanOrEqual(result[i].time.getTime());
      }
    });

    it('should set tsunami flag only for high magnitudes', () => {
      const result = generateMockEarthquakes(100, { seed: 1 });
      result.forEach(eq => {
        if (eq.magnitude < 7) {
          expect(eq.tsunami).toBe(false);
        }
      });
    });

    it('should generate IDs with seed prefix', () => {
      const result = generateMockEarthquakes(3, { seed: 99 });
      expect(result[0].id).toMatch(/^mock_99_/);
    });

    it('should respect time range', () => {
      const start = new Date('2024-01-01').getTime();
      const end = new Date('2024-01-02').getTime();
      const result = generateMockEarthquakes(10, { startTime: start, endTime: end });
      result.forEach(eq => {
        expect(eq.time.getTime()).toBeGreaterThanOrEqual(start);
        expect(eq.time.getTime()).toBeLessThanOrEqual(end);
      });
    });
  });

  describe('generateGeoJsonResponse', () => {
    it('should produce a valid FeatureCollection', () => {
      const result = generateGeoJsonResponse(5);
      expect(result.type).toBe('FeatureCollection');
      expect(result.features).toHaveLength(5);
      expect(result.metadata.count).toBe(5);
    });

    it('should produce features with correct structure', () => {
      const result = generateGeoJsonResponse(1);
      const feature = result.features[0];
      expect(feature.type).toBe('Feature');
      expect(feature.properties).toHaveProperty('mag');
      expect(feature.properties).toHaveProperty('place');
      expect(feature.properties).toHaveProperty('time');
      expect(feature.geometry.type).toBe('Point');
      expect(feature.geometry.coordinates).toHaveLength(3);
    });

    it('should have metadata', () => {
      const result = generateGeoJsonResponse(3);
      expect(result.metadata).toHaveProperty('generated');
      expect(result.metadata).toHaveProperty('url');
      expect(result.metadata).toHaveProperty('title');
      expect(result.metadata.count).toBe(3);
    });

    it('should encode tsunami as 0 or 1', () => {
      const result = generateGeoJsonResponse(50);
      result.features.forEach(f => {
        expect([0, 1]).toContain(f.properties.tsunami);
      });
    });
  });
});
