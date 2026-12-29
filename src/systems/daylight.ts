import { BATTERY, EFFECTS } from '../core/tuning';
import type { Game } from '../game';
import { TEXT } from '../story/dialogue';
import type { World } from '../world/world';
import { charge } from './battery';

/** 0 by day, 1 at night. It gets dark as Kip travels along the road. */
export function nightness({ night }: World, x: number): number {
  if (!night) return 0;
  return Math.max(0, Math.min(1, (x - night.from) / (night.to - night.from)));
}

export function isSunny({ kip, world }: Game): boolean {
  return world.get(Math.floor(kip.x + kip.w / 2), Math.floor(kip.y + kip.h / 2)) === 's';
}

/** Solar charging while Kip stands still in sunlight, and the message when night falls. */
export function updateDaylight(game: Game, dt: number): void {
  const { kip, visit } = game;
  const basking = game.save.upgrades.solar && !kip.dead && kip.ground && kip.vx === 0 && isSunny(game);
  kip.solar = Math.max(0, Math.min(1, kip.solar + (basking ? dt : -dt) / EFFECTS.panelFold));
  if (basking) {
    if (kip.charge < kip.cap - BATTERY.fullMargin) game.charging = true;
    charge(kip, BATTERY.solarRate * dt);
  }

  if (!visit.toldNight && nightness(game.world, kip.x) > 0.5) {
    visit.toldNight = true;
    game.say(TEXT.night, 5);
  }
}
