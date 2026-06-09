const {
  VALID_TYPES,
  validateEarthquake,
  createEarthquake,
  isSignificant,
  hasTsunamiRisk,
  getDepthCategory,
} = require('../../src/models/earthquake');

describe('earthquake model', () => {
  const validData = {
    id: 'eq001',
    magnitude: 5.5,
    place: '80km SW of Tashkent, Uzbekistan',
    time: new Date('2024-06-01T10:00:00Z'),
    updated: new Date('2024-06-01T10:30:00Z'),
    url: 'https://example.com/eq001',
    felt: 25,
    tsunami: false,
    significance: 450,
    type: 'earthquake',
    title: 'M 5.5 - 80km SW of Tashkent',
    coordinates: { latitude: 41.0, longitude: 69.0, depth: 15 },
  };

  describe('validateEarthquake', () => {
    it('should validate correct earthquake data', () => {
      const result = validateEarthquake(validData);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject non-number magnitude', () => {
      const result = validateEarthquake({ ...validData, magnitude: 'high' });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('magnitude must be a number');
    });

    it('should reject magnitude > 10', () => {
      const result = validateEarthquake({ ...validData, magnitude: 11 });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('magnitude must be between -2 and 10');
    });

    it('should reject magnitude < -2', () => {
      const result = validateEarthquake({ ...validData, magnitude: -3 });
      expect(result.valid).toBe(false);
    });

    it('should allow null magnitude', () => {
      const result = validateEarthquake({ ...validData, magnitude: null });
      expect(result.valid).toBe(true);
    });

    it('should require coordinates', () => {
      const data = { ...validData };
      delete data.coordinates;
      const result = validateEarthquake(data);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('coordinates are required');
    });

    it('should reject latitude > 90', () => {
      const result = validateEarthquake({
        ...validData,
        coordinates: { latitude: 91, longitude: 0, depth: 10 },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('latitude must be between -90 and 90');
    });

    it('should reject longitude > 180', () => {
      const result = validateEarthquake({
        ...validData,
        coordinates: { latitude: 0, longitude: 181, depth: 10 },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('longitude must be between -180 and 180');
    });

    it('should reject depth > 1000', () => {
      const result = validateEarthquake({
        ...validData,
        coordinates: { latitude: 0, longitude: 0, depth: 1001 },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('depth must be between -5 and 1000 km');
    });

    it('should reject invalid type', () => {
      const result = validateEarthquake({ ...validData, type: 'volcano' });
      expect(result.valid).toBe(false);
      expect(result.errors[0]).toContain('type must be one of');
    });

    it('should accept all valid types', () => {
      VALID_TYPES.forEach(type => {
        const result = validateEarthquake({ ...validData, type });
        expect(result.valid).toBe(true);
      });
    });

    it('should reject non-Date, non-number time', () => {
      const result = validateEarthquake({ ...validData, time: '2024-01-01' });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('time must be a Date object or timestamp number');
    });

    it('should accept timestamp number for time', () => {
      const result = validateEarthquake({ ...validData, time: 1700000000000 });
      expect(result.valid).toBe(true);
    });

    it('should collect multiple errors', () => {
      const result = validateEarthquake({
        magnitude: 'bad',
        type: 'invalid',
        time: 'not-a-date',
      });
      expect(result.errors.length).toBeGreaterThan(2);
    });
  });

  describe('createEarthquake', () => {
    it('should create earthquake from valid data', () => {
      const eq = createEarthquake(validData);
      expect(eq.id).toBe('eq001');
      expect(eq.magnitude).toBe(5.5);
      expect(eq.place).toBe('80km SW of Tashkent, Uzbekistan');
      expect(eq.coordinates.depth).toBe(15);
    });

    it('should throw for invalid data', () => {
      expect(() => createEarthquake({ magnitude: 'bad' })).toThrow('Invalid earthquake data');
    });

    it('should default place to "Unknown location"', () => {
      const eq = createEarthquake({
        magnitude: 3.0,
        coordinates: { latitude: 0, longitude: 0, depth: 5 },
      });
      expect(eq.place).toBe('Unknown location');
    });

    it('should default type to "earthquake"', () => {
      const eq = createEarthquake({
        magnitude: 3.0,
        coordinates: { latitude: 0, longitude: 0, depth: 5 },
      });
      expect(eq.type).toBe('earthquake');
    });

    it('should generate title if not provided', () => {
      const eq = createEarthquake({
        magnitude: 4.2,
        place: 'Test City',
        coordinates: { latitude: 0, longitude: 0, depth: 5 },
      });
      expect(eq.title).toBe('M 4.2 - Test City');
    });

    it('should convert timestamp to Date', () => {
      const eq = createEarthquake({
        ...validData,
        time: 1700000000000,
      });
      expect(eq.time).toBeInstanceOf(Date);
      expect(eq.time.getTime()).toBe(1700000000000);
    });
  });

  describe('isSignificant', () => {
    it('should return true for significance >= 600', () => {
      expect(isSignificant({ significance: 600, magnitude: 4.0 })).toBe(true);
    });

    it('should return true for magnitude >= 6.0', () => {
      expect(isSignificant({ significance: 200, magnitude: 6.5 })).toBe(true);
    });

    it('should return false for low significance and magnitude', () => {
      expect(isSignificant({ significance: 100, magnitude: 3.0 })).toBe(false);
    });

    it('should return true when both criteria met', () => {
      expect(isSignificant({ significance: 800, magnitude: 7.5 })).toBe(true);
    });
  });

  describe('hasTsunamiRisk', () => {
    it('should return true when tsunami flag is set', () => {
      expect(hasTsunamiRisk({ tsunami: true, magnitude: 3.0, coordinates: { depth: 200 } })).toBe(true);
    });

    it('should return true for M7+ shallow earthquake', () => {
      expect(hasTsunamiRisk({ tsunami: false, magnitude: 7.5, coordinates: { depth: 30 } })).toBe(true);
    });

    it('should return false for deep M7+ earthquake', () => {
      expect(hasTsunamiRisk({ tsunami: false, magnitude: 7.5, coordinates: { depth: 100 } })).toBe(false);
    });

    it('should return false for shallow M6 earthquake', () => {
      expect(hasTsunamiRisk({ tsunami: false, magnitude: 6.5, coordinates: { depth: 20 } })).toBe(false);
    });
  });

  describe('getDepthCategory', () => {
    it('should classify depth < 70 as shallow', () => {
      expect(getDepthCategory(30)).toBe('shallow');
    });

    it('should classify depth 70-299 as intermediate', () => {
      expect(getDepthCategory(150)).toBe('intermediate');
    });

    it('should classify depth >= 300 as deep', () => {
      expect(getDepthCategory(500)).toBe('deep');
    });

    it('should return unknown for NaN', () => {
      expect(getDepthCategory(NaN)).toBe('unknown');
    });

    it('should return unknown for non-number', () => {
      expect(getDepthCategory('shallow')).toBe('unknown');
    });

    it('should classify boundary value 70 as intermediate', () => {
      expect(getDepthCategory(70)).toBe('intermediate');
    });

    it('should classify boundary value 300 as deep', () => {
      expect(getDepthCategory(300)).toBe('deep');
    });
  });
});
