import { VIEW } from '../core/tuning';
import type { Deco } from './deco';

export const THEMES = [
  'storage',
  'office',
  'break',
  'server',
  'roof',
  'downtown',
  'highway',
  'dam',
  'endless',
] as const;
export type Theme = (typeof THEMES)[number];

/** Columns between which dusk turns into night. */
export interface Night {
  from: number;
  to: number;
}

export interface World {
  width: number; // Infinity in Endless
  name: string; // shown in the HUD
  theme: Theme;
  dark: boolean;
  night?: Night | null;
  outdoor: boolean; // sky instead of walls and ceiling
  deco: Deco | null;
  get(x: number, y: number): string;
}

/** Areas under the open sky. */
export const OUTDOOR: ReadonlySet<Theme> = new Set<Theme>(['roof', 'downtown', 'highway', 'endless']);

const SOLID = new Set(['#', '=', 'b', 'd', 'c', '^']);

export function isSolid(world: World, x: number, y: number): boolean {
  if (y < 0 || y >= VIEW.rows) return false;
  if (x < 0) return true;
  return SOLID.has(world.get(x, y));
}

export function isWater(world: World, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && y < VIEW.rows && world.get(x, y) === '~';
}

/** A false wall: looks solid, but Kip can walk through it. */
export function isFalseWall(world: World, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && y < VIEW.rows && world.get(x, y) === '%';
}
