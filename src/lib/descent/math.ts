export type XY = [number, number];
export const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
export const ease = (t: number) => t * t * (3 - 2 * t);
export const polyline = (points: XY[]) => 'M' + points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
