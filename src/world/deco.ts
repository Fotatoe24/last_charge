import { rng } from '../core/rng';
import type { Theme } from './world';

export interface Deco {
  windows: number[];
  racks: number[];
  lamps: { x: number; on: boolean }[];
}

/** Background props for an area. Seeded, so an area looks the same on every visit. */
export function makeDeco(theme: Theme, width: number, seed: number): Deco {
  const r = rng(seed * 97);
  const deco: Deco = { windows: [], racks: [], lamps: [] };
  for (let x = 4; x < width - 4; x += 7 + Math.floor(r() * 4)) {
    if (theme === 'office' || theme === 'break') deco.windows.push(x);
    if (theme === 'server') deco.racks.push(x);
  }
  for (let x = 5; x < width - 2; x += 8) deco.lamps.push({ x, on: r() < 0.35 });
  if (theme === 'storage') for (let x = 6; x < width - 4; x += 9) deco.racks.push(x);
  return deco;
}

export interface Building {
  x: number;
  w: number;
  h: number;
  far: boolean;
}
export const SKYLINE_WIDTH = 4000;
export const skyline: readonly Building[] = (() => {
  const r = rng(42);
  const out: Building[] = [];
  let x = 0;
  while (x < SKYLINE_WIDTH) {
    const w = 80 + r() * 160;
    const h = 120 + r() * 300;
    out.push({ x, w, h, far: r() < 0.5 });
    x += w + r() * 30;
  }
  return out;
})();
