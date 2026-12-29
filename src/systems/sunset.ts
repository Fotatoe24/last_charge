import { SUNSET } from '../core/tuning';
import type { Game } from '../game';
import { think } from './kiplog';
import { startSignalScene } from './signal';

/**
 * The First Sunset. Once panel 14 is clean the sun goes down, the last solar streetlights come on and fail
 * one by one, and only Kip's own light is left. The player can walk around all the while.
 */
export interface Sunset {
  t: number;
  over: boolean; // the signal has been heard: Kip's eyes get used to the dark
  gloom: number; // 0 to 1
}

export const startSunset = (game: Game): void => {
  game.visit.sunset = { t: 0, over: false, gloom: 0 };
};

const lastFails = SUNSET.failFrom + (SUNSET.lamps - 1) * SUNSET.failEvery;

export function updateSunset(game: Game, sunset: Sunset, dt: number): void {
  const before = sunset.t;
  sunset.t += dt;
  const { t } = sunset;
  if (sunset.over) {
    sunset.gloom = Math.max(0, sunset.gloom - dt / SUNSET.adapt);
    return;
  }
  sunset.gloom = clamp((t - SUNSET.failFrom) / (lastFails - SUNSET.failFrom));
  if (before < SUNSET.logAt && t >= SUNSET.logAt) think(game, 'nextUnknown');
  if (t < SUNSET.end) return;
  const panel = game.objs.find((o) => o.kind === 'panel');
  sunset.over = true;
  if (panel) startSignalScene(game, panel);
}

/** Kip wants to leave the roof: the signal does not wait any longer. */
export function hurrySunset(sunset: Sunset): void {
  sunset.t = Math.max(sunset.t, SUNSET.end);
}

/** 1 while the sun is still up, 0 at night. */
export function daylightLeft({ save, visit, mode }: Game): number {
  if (mode === 'menu' || save.area !== 'roof') return 0;
  if (!visit.sunset) return save.flags.resolved.includes('roof.P1') ? 0 : 1;
  return 1 - clamp(visit.sunset.t / SUNSET.down);
}

/** How bright streetlight `i` is, 0 to 1. They stutter when they come on and just before they fail. */
export function lampLight(i: number, t: number, calm: boolean): number {
  const on = SUNSET.onFrom + ((i * 5) % SUNSET.lamps) * SUNSET.onEvery;
  const off = SUNSET.failFrom + i * SUNSET.failEvery;
  if (t < on || t >= off) return 0;
  const near = Math.min(t - on, off - t);
  if (calm || near > SUNSET.flicker) return 1;
  return Math.sin(t * 47 + i * 9) > -0.1 ? 0.9 : 0.15;
}

const clamp = (n: number) => Math.max(0, Math.min(1, n));
