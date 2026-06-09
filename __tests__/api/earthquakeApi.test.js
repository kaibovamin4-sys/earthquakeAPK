const {
  buildQueryString,
  buildFdsnUrl,
  buildSummaryUrl,
  fetchEarthquakes,
  fetchSummary,
  parseEarthquakeFeature,
  parseGeoJsonResponse,
  FDSNWS_ENDPOINT,
  SUMMARY_ENDPOINT,
} = require('../../src/api/earthquakeApi');

describe('earthquakeApi', () => {
  describe('buildQueryString', () => {
    it('should build query string from params object', () => {
      const result = buildQueryString({ format: 'geojson', limit: 10 });
      expect(result).toBe('format=geojson&limit=10');
    });

    it('should encode special characters', () => {
      const result = buildQueryString({ place: 'San Francisco' });
      expect(result).toBe('place=San%20Francisco');
    });

    it('should skip null and undefined values', () => {
      const result = buildQueryString({ a: 'x', b: null, c: undefined, d: 'y' });
      expect(result).toBe('a=x&d=y');
    });

    it('should handle empty params', () => {
      expect(buildQueryString({})).toBe('');
    });

    it('should handle numeric values', () => {
      const result = buildQueryString({ latitude: 43.298539, limit: 100 });
      expect(result).toBe('latitude=43.298539&limit=100');
    });
  });

  describe('buildFdsnUrl', () => {
    it('should use default params when none provided', () => {
      const url = buildFdsnUrl();
      expect(url).toContain(FDSNWS_ENDPOINT);
      expect(url).toContain('format=geojson');
      expect(url).toContain('latitude=43.298539');
      expect(url).toContain('longitude=76.840428');
      expect(url).toContain('maxradiuskm=1000');
      expect(url).toContain('minmagnitude=0.5');
      expect(url).toContain('orderby=time');
      expect(url).toContain('limit=100');
    });

    it('should override default params', () => {
      const url = buildFdsnUrl({ limit: 50, minmagnitude: 3.0 });
      expect(url).toContain('limit=50');
      expect(url).toContain('minmagnitude=3');
    });

    it('should add extra params', () => {
      const url = buildFdsnUrl({ starttime: '2024-01-01' });
      expect(url).toContain('starttime=2024-01-01');
    });
  });

  describe('buildSummaryUrl', () => {
    it('should build default summary URL', () => {
      const url = buildSummaryUrl();
      expect(url).toBe(`${SUMMARY_ENDPOINT}/all_all_day.geojson`);
    });

    it('should build custom period/magnitude summary URL', () => {
      const url = buildSummaryUrl('all_week', 'significant');
      expect(url).toBe(`${SUMMARY_ENDPOINT}/significant_all_week.geojson`);
    });

    it('should build 1.0+ magnitude past hour URL', () => {
      const url = buildSummaryUrl('all_hour', '1.0');
      expect(url).toBe(`${SUMMARY_ENDPOINT}/1.0_all_hour.geojson`);
    });
  });

  describe('fetchEarthquakes', () => {
    it('should call fetch with the correct URL', async () => {
      const mockResponse = { ok: true, json: () => Promise.resolve({ features: [] }) };
      const mockFetch = jest.fn().mockResolvedValue(mockResponse);

      await fetchEarthquakes({}, mockFetch);
      expect(mockFetch).toHaveBeenCalledTimes(1);
      const calledUrl = mockFetch.mock.calls[0][0];
      expect(calledUrl).toContain(FDSNWS_ENDPOINT);
    });

    it('should throw on non-ok response', async () => {
      const mockFetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 503,
        statusText: 'Service Unavailable',
      });

      await expect(fetchEarthquakes({}, mockFetch)).rejects.toThrow('USGS API error: 503 Service Unavailable');
    });

    it('should return parsed JSON on success', async () => {
      const data = { type: 'FeatureCollection', features: [] };
      const mockFetch = jest.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(data) });

      const result = await fetchEarthquakes({}, mockFetch);
      expect(result).toEqual(data);
    });
  });

  describe('fetchSummary', () => {
    it('should call fetch with the summary URL', async () => {
      const mockFetch = jest.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) });

      await fetchSummary('all_day', 'all', mockFetch);
      const calledUrl = mockFetch.mock.calls[0][0];
      expect(calledUrl).toContain('all_all_day.geojson');
    });

    it('should throw on non-ok response', async () => {
      const mockFetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 404,
        statusText: 'Not Found',
      });

      await expect(fetchSummary('all_day', 'all', mockFetch)).rejects.toThrow('USGS Summary API error: 404 Not Found');
    });
  });

  describe('parseEarthquakeFeature', () => {
    const validFeature = {
      id: 'us7000abc1',
      properties: {
        mag: 5.2,
        place: '80km SW of Tashkent, Uzbekistan',
        time: 1700000000000,
        updated: 1700001000000,
        url: 'https://earthquake.usgs.gov/earthquakes/eventpage/us7000abc1',
        detail: 'https://earthquake.usgs.gov/fdsnws/event/1/query?eventid=us7000abc1',
        felt: 42,
        tsunami: 0,
        sig: 450,
        type: 'earthquake',
        title: 'M 5.2 - 80km SW of Tashkent, Uzbekistan',
      },
      geometry: {
        type: 'Point',
        coordinates: [69.0, 41.0, 15.5],
      },
    };

    it('should parse a valid feature', () => {
      const result = parseEarthquakeFeature(validFeature);
      expect(result).toEqual({
        id: 'us7000abc1',
        magnitude: 5.2,
        place: '80km SW of Tashkent, Uzbekistan',
        time: new Date(1700000000000),
        updated: new Date(1700001000000),
        url: 'https://earthquake.usgs.gov/earthquakes/eventpage/us7000abc1',
        detail: 'https://earthquake.usgs.gov/fdsnws/event/1/query?eventid=us7000abc1',
        felt: 42,
        tsunami: false,
        significance: 450,
        type: 'earthquake',
        title: 'M 5.2 - 80km SW of Tashkent, Uzbekistan',
        coordinates: { longitude: 69.0, latitude: 41.0, depth: 15.5 },
      });
    });

    it('should set tsunami to true when value is 1', () => {
      const feature = { ...validFeature, properties: { ...validFeature.properties, tsunami: 1 } };
      const result = parseEarthquakeFeature(feature);
      expect(result.tsunami).toBe(true);
    });

    it('should return null for null input', () => {
      expect(parseEarthquakeFeature(null)).toBeNull();
    });

    it('should return null if properties missing', () => {
      expect(parseEarthquakeFeature({ geometry: { coordinates: [0, 0, 0] } })).toBeNull();
    });

    it('should return null if geometry missing', () => {
      expect(parseEarthquakeFeature({ properties: { mag: 3 } })).toBeNull();
    });
  });

  describe('parseGeoJsonResponse', () => {
    it('should parse a valid GeoJSON response', () => {
      const geojson = {
        type: 'FeatureCollection',
        features: [
          {
            id: 'eq1',
            properties: { mag: 3.5, place: 'Test', time: 1700000000000, updated: null, url: null, detail: null, felt: null, tsunami: 0, sig: 100, type: 'earthquake', title: 'M 3.5' },
            geometry: { type: 'Point', coordinates: [70, 42, 10] },
          },
        ],
      };
      const result = parseGeoJsonResponse(geojson);
      expect(result).toHaveLength(1);
      expect(result[0].magnitude).toBe(3.5);
    });

    it('should return empty array for null input', () => {
      expect(parseGeoJsonResponse(null)).toEqual([]);
    });

    it('should return empty array if features missing', () => {
      expect(parseGeoJsonResponse({ type: 'FeatureCollection' })).toEqual([]);
    });

    it('should filter out null features', () => {
      const geojson = {
        features: [null, { id: 'eq1', properties: { mag: 2 }, geometry: { coordinates: [0, 0, 0] } }],
      };
      const result = parseGeoJsonResponse(geojson);
      expect(result).toHaveLength(1);
    });
  });
});
