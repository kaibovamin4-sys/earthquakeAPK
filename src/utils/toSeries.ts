/**
 * toSeries  —  generic time-series converter.
 *
 * Replaces the six near-identical functions that were previously
 * copy-pasted: earthquakesToSeries, humidityToSeries,
 * hydrogenToSeries, kpToSeries, pressureToSeries, solarToSeries.
 *
 * Each differed only in:
 *   - which field to read the timestamp from
 *   - how to convert the timestamp to epoch ms
 *   - which field holds the numeric value
 *
 * Usage:
 *   toSeries(data.earthquakes, 'time',      'magnitude');
 *   toSeries(data.atmosphere,  'timestamp',  'humidity');
 *   toSeries(data.hydrogen,    'timestamp',  'ppm');
 *   toSeries(data.kpIndex,     'timestamp',  'kp');
 *   toSeries(data.atmosphere,  'timestamp',  'pressure');
 *   toSeries(data.solarFlares, 'beginTime',  'intensity');
 */

import type { SeriesPoint } from '../types';

export function toSeries<T>(
  items: T[],
  timeKey: keyof T,
  valueKey: keyof T,
): SeriesPoint[] {
  return items.map((item) => ({
    t: toEpochMs(item[timeKey]),
    v: Number(item[valueKey]),
  }));
}

function toEpochMs(raw: unknown): number {
  if (typeof raw === 'number') return raw;
  return new Date(raw as string).getTime();
}

/* ---- convenience wrappers for backward-compatibility --------------- */

import type { Dataset } from '../types';

export const earthquakesToSeries = (d: Dataset) =>
  toSeries(d.earthquakes, 'time', 'magnitude');

export const humidityToSeries = (d: Dataset) =>
  toSeries(d.atmosphere, 'timestamp', 'humidity');

export const hydrogenToSeries = (d: Dataset) =>
  toSeries(d.hydrogen, 'timestamp', 'ppm');

export const kpToSeries = (d: Dataset) =>
  toSeries(d.kpIndex, 'timestamp', 'kp');

export const pressureToSeries = (d: Dataset) =>
  toSeries(d.atmosphere, 'timestamp', 'pressure');

export const solarToSeries = (d: Dataset) =>
  toSeries(d.solarFlares, 'beginTime', 'intensity');
