import { VIEW } from '../core/tuning';
import type { Deco } from './deco';

export const THEMES = ['storage', 'office', 'break', 'server', 'roof', 'endless'] as const;
export type Theme = (typeof THEMES)[number];

export interface World {
  width: number; // Infinity in Endless
  name: string; // shown in the HUD
  theme: Theme;
  dark: boolean;
  outdoor: boolean; // sky instead of walls and ceiling
  deco: Deco | null;
  get(x: number, y: number): string;
}

const SOLID = new Set(['#', '=', 'b', 'd', 'c', '^']);

export function isSolid(world: World, x: number, y: number): boolean {
  if (y < 0 || y >= VIEW.rows) return false;
  if (x < 0) return true;
  return SOLID.has(world.get(x, y));
}
