/**
 * Convert a solar-flare class string (e.g. "X2.1", "M5.0", "C3.2")
 * to a numeric intensity value for charting.
 */
export function flareIntensity(classType: string): number {
  const letter = classType.charAt(0).toUpperCase();
  const num = parseFloat(classType.slice(1)) || 1;

  const multiplier: Record<string, number> = {
    X: 1000,
    M: 100,
    C: 10,
    B: 1,
    A: 0.1,
  };

  return (multiplier[letter] ?? 1) * num;
}
