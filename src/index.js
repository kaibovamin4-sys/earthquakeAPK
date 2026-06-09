/**
 * Earthquake monitoring app – core modules.
 */

const earthquakeApi = require('./api/earthquakeApi');
const nasaApi = require('./api/nasaApi');
const earthquakeUtils = require('./utils/earthquakeUtils');
const mockData = require('./utils/mockData');
const earthquakeModel = require('./models/earthquake');

module.exports = {
  earthquakeApi,
  nasaApi,
  earthquakeUtils,
  mockData,
  earthquakeModel,
};
