/**
 * Color tokens extracted from the bundle.
 *
 * Centralised so that metric-specific colours are defined once
 * instead of being scattered across component files.
 */
export const COLORS = {
  primary: '#D97820',
  teal: '#18C4A0',
  blue: '#4E8EF7',
  red: '#E84040',
  amber: '#E09020',
  green: '#38A356',
  purple: '#9060E0',
  risk: '#FF7070',
  hydrogen: '#40D8E8',
  kp: '#7090FF',
  earthquake: '#FF9840',
  solar: '#FFD060',
  pressure: '#40D8A8',
  temperature: '#80B8FF',
  anomaly: '#C080FF',
} as const;

export type ColorKey = keyof typeof COLORS;
