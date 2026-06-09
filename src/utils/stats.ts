/**
 * Statistical helper functions used by the analysis engine.
 * Previously inlined in the store / analysis screen.
 */

export function mean(arr: number[]): number {
  if (arr.length === 0) return 0;
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

export function std(arr: number[]): number {
  if (arr.length === 0) return 0;
  const m = mean(arr);
  const variance = arr.reduce((s, v) => s + (v - m) ** 2, 0) / arr.length;
  return Math.sqrt(variance);
}

export function minMaxNorm(arr: number[]): number[] {
  const min = Math.min(...arr);
  const max = Math.max(...arr);
  const range = max - min || 1;
  return arr.map((v) => (v - min) / range);
}

export function pearsonCorrelation(x: number[], y: number[]): number {
  const n = Math.min(x.length, y.length);
  if (n === 0) return 0;
  const mx = mean(x.slice(0, n));
  const my = mean(y.slice(0, n));
  let num = 0;
  let dx2 = 0;
  let dy2 = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - mx;
    const dy = y[i] - my;
    num += dx * dy;
    dx2 += dx * dx;
    dy2 += dy * dy;
  }
  const denom = Math.sqrt(dx2 * dy2);
  return denom === 0 ? 0 : num / denom;
}

export function rankArray(arr: number[]): number[] {
  const sorted = arr
    .map((v, i) => ({ v, i }))
    .sort((a, b) => a.v - b.v);
  const ranks = new Array<number>(arr.length);
  sorted.forEach((item, rank) => {
    ranks[item.i] = rank + 1;
  });
  return ranks;
}

export function spearmanCorrelation(x: number[], y: number[]): number {
  return pearsonCorrelation(rankArray(x), rankArray(y));
}

export function lagCorrelation(
  x: number[],
  y: number[],
  maxLag: number,
): { lag: number; r: number }[] {
  const results: { lag: number; r: number }[] = [];
  for (let lag = -maxLag; lag <= maxLag; lag++) {
    const xSlice = lag >= 0 ? x.slice(lag) : x.slice(0, x.length + lag);
    const ySlice = lag >= 0 ? y.slice(0, y.length - lag) : y.slice(-lag);
    const n = Math.min(xSlice.length, ySlice.length);
    if (n < 3) continue;
    results.push({
      lag,
      r: pearsonCorrelation(xSlice.slice(0, n), ySlice.slice(0, n)),
    });
  }
  return results;
}

export function slidingWindow(arr: number[], windowSize: number): number[] {
  const result: number[] = [];
  for (let i = 0; i <= arr.length - windowSize; i++) {
    result.push(mean(arr.slice(i, i + windowSize)));
  }
  return result;
}

export function zScoreAnomalies(
  arr: number[],
  threshold = 2,
): { index: number; value: number; zScore: number }[] {
  const m = mean(arr);
  const s = std(arr);
  if (s === 0) return [];
  return arr
    .map((v, i) => ({ index: i, value: v, zScore: (v - m) / s }))
    .filter((a) => Math.abs(a.zScore) >= threshold);
}

export function computeRiskScore(series: number[]): number {
  if (series.length === 0) return 0;
  const norm = minMaxNorm(series);
  const anomalies = zScoreAnomalies(series);
  const anomalyRatio = anomalies.length / series.length;
  const recentMean = mean(norm.slice(-Math.ceil(norm.length * 0.2)));
  return Math.min(1, recentMean * 0.6 + anomalyRatio * 0.4);
}

export function normaliseSeriesPoints(
  values: number[],
): number[] {
  return minMaxNorm(values);
}

export function significanceLabel(r: number): string {
  const abs = Math.abs(r);
  if (abs >= 0.7) return 'strong';
  if (abs >= 0.4) return 'moderate';
  if (abs >= 0.2) return 'weak';
  return 'negligible';
}
