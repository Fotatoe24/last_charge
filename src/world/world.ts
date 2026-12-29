import { VIEW } from '../core/tuning';
import type { AREA_NAMES } from '../story/dialogue';
import type { Deco } from './deco';

export type Theme = keyof typeof AREA_NAMES;

export interface World {
  width: number; // Infinity in Endless
  theme: Theme;
  dark: boolean;
  outdoor: boolean; // sky instead of walls and ceiling
  deco: Deco | null;
  get(x: number, y: number): string;
}

const SOLID = new Set(['#', '=', 'b', 'd']);

export function isSolid(world: World, x: number, y: number): boolean {
  if (y < 0 || y >= VIEW.rows) return false;
  if (x < 0) return true;
  return SOLID.has(world.get(x, y));
}
