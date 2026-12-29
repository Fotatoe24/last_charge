import { DRAIN } from '../core/tuning';
import type { Game } from '../game';
import { TEXT } from '../story/dialogue';
import { rampAt } from '../world/world';

/** In a cold area every drain counts double, except in a warm vent or with the heat coil. */
export function updateCold(game: Game): void {
  const { kip, world, visit } = game;
  kip.insulated = game.save.upgrades.heatCoil;
  kip.strain = world.cold && !kip.insulated && !isWarm(game) ? DRAIN.cold : 1;

  if (!visit.toldStorm && rampAt(world.storm, kip.x) >= 1) {
    visit.toldStorm = true;
    game.say(TEXT.storm, 7);
  }
}

function isWarm({ kip, world }: Game): boolean {
  return world.get(Math.floor(kip.x + kip.w / 2), Math.floor(kip.y + kip.h / 2)) === 'w';
}
