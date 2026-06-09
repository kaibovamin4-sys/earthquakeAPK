const {
  formatDate,
  buildFlareUrl,
  fetchSolarFlares,
  classifySolarFlare,
  DONKI_FLR_ENDPOINT,
} = require('../../src/api/nasaApi');

describe('nasaApi', () => {
  describe('formatDate', () => {
    it('should format a valid date as YYYY-MM-DD', () => {
      const date = new Date('2024-03-15T10:30:00Z');
      expect(formatDate(date)).toBe('2024-03-15');
    });

    it('should throw for invalid date', () => {
      expect(() => formatDate(new Date('invalid'))).toThrow('Invalid date provided');
    });

    it('should throw for non-Date input', () => {
      expect(() => formatDate('2024-01-01')).toThrow('Invalid date provided');
    });

    it('should throw for null', () => {
      expect(() => formatDate(null)).toThrow('Invalid date provided');
    });
  });

  describe('buildFlareUrl', () => {
    it('should build URL with startDate only', () => {
      const url = buildFlareUrl(new Date('2024-01-01'));
      expect(url).toContain(DONKI_FLR_ENDPOINT);
      expect(url).toContain('startDate=2024-01-01');
      expect(url).toContain('api_key=DEMO_KEY');
      expect(url).not.toContain('endDate');
    });

    it('should build URL with startDate and endDate', () => {
      const url = buildFlareUrl(new Date('2024-01-01'), new Date('2024-01-31'));
      expect(url).toContain('startDate=2024-01-01');
      expect(url).toContain('endDate=2024-01-31');
    });

    it('should use custom API key', () => {
      const url = buildFlareUrl(new Date('2024-01-01'), null, 'MY_KEY');
      expect(url).toContain('api_key=MY_KEY');
    });

    it('should throw when startDate is missing', () => {
      expect(() => buildFlareUrl(null)).toThrow('startDate is required');
    });

    it('should throw when startDate is undefined', () => {
      expect(() => buildFlareUrl(undefined)).toThrow('startDate is required');
    });
  });

  describe('fetchSolarFlares', () => {
    it('should call fetch with correct URL', async () => {
      const mockFetch = jest.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve([]) });

      await fetchSolarFlares(new Date('2024-01-01'), null, 'KEY', mockFetch);
      expect(mockFetch).toHaveBeenCalledTimes(1);
      const url = mockFetch.mock.calls[0][0];
      expect(url).toContain('startDate=2024-01-01');
      expect(url).toContain('api_key=KEY');
    });

    it('should throw on non-ok response', async () => {
      const mockFetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 429,
        statusText: 'Too Many Requests',
      });

      await expect(
        fetchSolarFlares(new Date('2024-01-01'), null, 'KEY', mockFetch)
      ).rejects.toThrow('NASA API error: 429 Too Many Requests');
    });

    it('should return parsed JSON on success', async () => {
      const flares = [{ flrID: '2024-01-01T00:00:00-FLR-001', classType: 'M1.2' }];
      const mockFetch = jest.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(flares) });

      const result = await fetchSolarFlares(new Date('2024-01-01'), null, 'KEY', mockFetch);
      expect(result).toEqual(flares);
    });
  });

  describe('classifySolarFlare', () => {
    it('should classify X-class as extreme', () => {
      expect(classifySolarFlare('X2.1')).toEqual({
        level: 'extreme',
        description: 'Major solar flare – may affect Earth systems',
      });
    });

    it('should classify M-class as strong', () => {
      expect(classifySolarFlare('M5.0')).toEqual({
        level: 'strong',
        description: 'Moderate solar flare – minor radio disruptions',
      });
    });

    it('should classify C-class as moderate', () => {
      expect(classifySolarFlare('C3.4')).toEqual({
        level: 'moderate',
        description: 'Small solar flare – minimal Earth effects',
      });
    });

    it('should classify B-class as minor', () => {
      expect(classifySolarFlare('B1.0')).toEqual({
        level: 'minor',
        description: 'Weak solar flare – no significant effects',
      });
    });

    it('should classify A-class as minimal', () => {
      expect(classifySolarFlare('A0.5')).toEqual({
        level: 'minimal',
        description: 'Background-level solar flare',
      });
    });

    it('should return unknown for invalid class', () => {
      expect(classifySolarFlare('Z9.9')).toEqual({
        level: 'unknown',
        description: 'Unknown classification',
      });
    });

    it('should return unknown for null', () => {
      expect(classifySolarFlare(null)).toEqual({
        level: 'unknown',
        description: 'Unknown classification',
      });
    });

    it('should return unknown for empty string', () => {
      expect(classifySolarFlare('')).toEqual({
        level: 'unknown',
        description: 'Unknown classification',
      });
    });

    it('should handle lowercase class type', () => {
      expect(classifySolarFlare('x1.5')).toEqual({
        level: 'extreme',
        description: 'Major solar flare – may affect Earth systems',
      });
    });
  });
});
