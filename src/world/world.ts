import { VIEW } from '../core/tuning';
import type { Deco } from './deco';

export const THEMES = [
  'storage',
  'office',
  'break',
  'server',
  'roof',
  'downtown',
  'metro',
  'highway',
  'scrapyard',
  'dam',
  'relay',
  'pass',
  'halden',
  'station',
  'bay',
  'cliffs',
  'basement',
  'endless',
] as const;
export type Theme = (typeof THEMES)[number];

/** Columns between which something grows from nothing to full: night, or a blizzard. */
export interface Ramp {
  from: number;
  to: number;
}

export interface World {
  width: number; // Infinity in Endless
  name: string; // shown in the HUD
  theme: Theme;
  dark: boolean;
  night?: Ramp | null;
  storm?: Ramp | null;
  cold?: boolean;
  outdoor: boolean; // sky instead of walls and ceiling
  deco: Deco | null;
  get(x: number, y: number): string;
  /** Where water rises and falls: the row of its surface in this column. */
  surface?(x: number): number;
  themeAt?(x: number): Theme; // where the ground changes along the way
}

/** Areas under the open sky. */
export const OUTDOOR: ReadonlySet<Theme> = new Set<Theme>([
  'roof',
  'downtown',
  'highway',
  'scrapyard',
  'relay',
  'pass',
  'halden',
  'bay',
  'cliffs',
  'endless',
]);

const SOLID = new Set(['#', '=', 'b', 'd', 'c', '^', 'i', '|', ':', 'm', 'k', 'v', 'n', 'j']);

/** 0 before the ramp, 1 after it. */
export function rampAt(ramp: Ramp | null | undefined, x: number): number {
  if (!ramp) return 0;
  return Math.max(0, Math.min(1, (x - ramp.from) / (ramp.to - ramp.from)));
}

export function isSolid(world: World, x: number, y: number): boolean {
  if (y < 0 || y >= VIEW.rows) return false;
  if (x < 0) return true;
  return SOLID.has(world.get(x, y));
}

/** Kip's magnet grip holds on this. */
export const isMetal = (world: World, x: number, y: number): boolean =>
  x >= 0 && y >= 0 && y < VIEW.rows && world.get(x, y) === 'm';

export function isWater(world: World, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && y < VIEW.rows && world.get(x, y) === '~';
}

/** A false wall: looks solid, but Kip can walk through it. */
export function isFalseWall(world: World, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && y < VIEW.rows && world.get(x, y) === '%';
}
