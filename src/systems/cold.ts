import { DRAIN } from '../core/tuning';
import type { Game } from '../game';
import { TEXT } from '../story/dialogue';
import { rampAt } from '../world/world';
import { loadDrain, loadOf } from './trips';

/** In a cold area every drain counts double, except in a warm vent or with the heat coil. A load adds to it. */
export function updateCold(game: Game): void {
  const { kip, world, visit } = game;
  kip.insulated = game.save.upgrades.heatCoil;
  kip.load = loadOf(game.save);
  kip.strain = (isCold(game) ? DRAIN.cold : 1) * loadDrain(kip.load);

  if (!visit.toldStorm && rampAt(world.storm, kip.x) >= 1) {
    visit.toldStorm = true;
    game.say(TEXT.storm, 7);
  }
}

export const isCold = (game: Game): boolean => !!game.world.cold && !game.kip.insulated && !isWarm(game);

function isWarm({ kip, world }: Game): boolean {
  return world.get(Math.floor(kip.x + kip.w / 2), Math.floor(kip.y + kip.h / 2)) === 'w';
}
