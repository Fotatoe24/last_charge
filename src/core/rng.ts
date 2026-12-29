export type Rng = () => number;

/** Seeded linear congruential generator (same constants as the prototype). Returns values in [0, 1). */
export function rng(seed: number): Rng {
  let s = seed >>> 0 || 1;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}
