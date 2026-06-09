import type { MetricConfig } from '../types';

/**
 * cardGradient — factory that replaced six identical `gradient` closures.
 *
 * Before (repeated for each metric):
 *   gradient: (theme) => theme.cards.hydrogen
 *   gradient: (theme) => theme.cards.kp
 *   gradient: (theme) => theme.cards.solar
 *   ...
 *
 * After:
 *   gradient: cardGradient('hydrogen')
 */
function cardGradient(key: string) {
  return (theme: any): string[] => theme.cards[key];
}

export const METRIC_CONFIGS: Record<string, MetricConfig> = {
  hydrogen: {
    icon: 'water-outline',
    gradient: cardGradient('hydrogen'),
  },
  kp: {
    icon: 'magnet-outline',
    gradient: cardGradient('kp'),
  },
  solar: {
    icon: 'sunny-outline',
    gradient: cardGradient('solar'),
  },
  earthquake: {
    icon: 'globe-outline',
    gradient: cardGradient('earthquake'),
  },
  pressure: {
    icon: 'speedometer-outline',
    gradient: cardGradient('pressure'),
  },
  humidity: {
    icon: 'thermometer-outline',
    gradient: cardGradient('temperature'),
  },
};
