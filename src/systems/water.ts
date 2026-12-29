import { DRAIN, WATER } from '../core/tuning';
import type { Game } from '../game';
import { TEXT } from '../story/dialogue';
import { isWater } from '../world/world';
import { drain } from './battery';

/** Deep water drains the battery for as long as any part of Kip is in it. */
export function updateWater(game: Game, dt: number): void {
  const { kip, world } = game;
  const wasWet = game.wet;
  game.wet = touchesWater(game);
  if (!game.wet) return;

  drain(kip, DRAIN.water * dt);
  if (!wasWet) {
    game.zapT = 0;
    game.emit('splash');
    game.fx.puff(kip.x + kip.w / 2, Math.floor(kip.y + kip.h) + WATER.surface, 1);
    if (!game.visit.toldWater) {
      game.visit.toldWater = true;
      game.toast(TEXT.water, 5, 'warn');
    }
  }
  game.zapT -= dt;
  if (game.zapT <= 0 && !kip.dead) {
    game.zapT = WATER.zapEvery;
    game.emit('zap');
  }

  function touchesWater({ kip: k }: Game): boolean {
    const row = Math.floor(k.y + k.h - WATER.surface - 0.001);
    return isWater(world, Math.floor(k.x + 0.1), row) || isWater(world, Math.floor(k.x + k.w - 0.1), row);
  }
}
