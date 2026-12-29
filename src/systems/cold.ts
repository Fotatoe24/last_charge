import { DRAIN, HEAT } from '../core/tuning';
import type { Game } from '../game';
import { TEXT } from '../story/dialogue';
import { rampAt } from '../world/world';
import { drain } from './battery';
import { isShelterLit } from './shelter';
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

const tileAt = ({ kip, world }: Game) =>
  world.get(Math.floor(kip.x + kip.w / 2), Math.floor(kip.y + kip.h / 2));
const isWarm = (game: Game): boolean => tileAt(game) === 'w';

/** Warmth per second from what is around Kip, or 0. */
function warmth(game: Game): number {
  if (isWarm(game)) return HEAT.vent;
  if (
    game.objs.some(
      (o) =>
        o.wasNear &&
        ((o.kind === 'charger' && !o.unpowered && !o.wet) || (o.kind === 'shelter' && isShelterLit(game, o))),
    )
  )
    return HEAT.charger;
  return tileAt(game) === 's' ? HEAT.sun : 0;
}

/**
 * The second meter in the cold. An empty one makes Kip's joints stiff: shorter hops, slower steps.
 * With the heat coil he keeps warm for longer, and warms up again by standing still, for a little charge.
 */
export function updateHeat(game: Game, dt: number): void {
  const { kip, world, visit } = game;
  if (!world.cold) {
    kip.heat = 1;
    kip.stiff = 0;
    return;
  }
  const near = warmth(game);
  visit.still = kip.ground && Math.abs(kip.vx) < 0.05 ? visit.still + dt : 0;
  if (!kip.insulated || near > 0 || visit.still < HEAT.still || kip.heat >= 1 || kip.charge <= HEAT.spare)
    visit.coilOn = false;
  else if (kip.heat < HEAT.coilFrom) visit.coilOn = true;

  if (near > 0) kip.heat += near * dt;
  else if (visit.coilOn) {
    kip.heat += HEAT.coil * dt;
    drain(kip, HEAT.coilCost * dt);
  } else {
    const windy = kip.wind !== 0 || rampAt(world.storm, kip.x) >= 1;
    kip.heat -= (dt / (kip.insulated ? HEAT.lastsCoil : HEAT.lasts)) * (windy ? HEAT.storm : 1);
  }
  kip.heat = Math.max(0, Math.min(1, kip.heat));
  kip.stiff = Math.max(0, 1 - kip.heat / HEAT.stiffFrom);
  if (kip.stiff > 0 && !visit.told.has('stiff')) {
    visit.told.add('stiff');
    game.toast(kip.insulated ? TEXT.stiff_coil : TEXT.stiff, 5, 'warn');
  }
}
