import type { SaveData } from '../core/save';
import { REACH, ROOK } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { near, resolve, showPrompt } from '../modes/story';
import { TEXT } from '../story/dialogue';
import { sayOnce } from './duo';
import { think } from './kiplog';
import { isPowered } from './station';
import { partsDelivered } from './trips';

const DELIVERY = 'station.R1';

const isAnswered = ({ flags }: SaveData): boolean =>
  flags.resolved.some((id) => id.startsWith(`${DELIVERY}#`));

/** Rook stands at the outer door with a battery, as it has for nine years, until Kip has answered. */
export const isRookWaiting = (save: SaveData): boolean =>
  save.flags.rookState === 'freed' &&
  partsDelivered(save) >= ROOK.knocks &&
  !isPowered(save) &&
  !isAnswered(save);

/** The battery came from Kip's own crew. If he took their batteries himself, it is another walker's. */
export const isCrewBattery = ({ flags }: SaveData): boolean => flags.crewState === 'tags';

export function updateDelivery(game: Game, o: Obj, dt: number): void {
  const { save, controls, kip } = game;
  if (o.done) {
    o.since += dt;
    return;
  }
  if (!isRookWaiting(save)) return;
  if (Math.abs(kip.x - o.x) < ROOK.notices) sayOnce(game, 'VO_ROOK_DELIVERY');
  if (!near(game, o, REACH.rook)) return;
  const crew = isCrewBattery(save);
  showPrompt(game, o, crew ? 'deliveryCrew' : 'delivery');
  if (controls.pressed('act')) {
    o.done = true;
    o.since = 0;
    save.flags.tookDelivery = true;
    think(game, 'signalCostMore');
    game.emit('cell');
    game.say(crew ? TEXT.delivery_take_crew : TEXT.delivery_take, 8);
    resolve(game, o, 'take');
  } else if (controls.pressed('alt')) {
    o.done = o.left = true;
    o.since = 0;
    think(game, 'noMoreUnits');
    game.emit('leave');
    game.say(crew ? TEXT.delivery_leave_crew : TEXT.delivery_leave, 8);
    resolve(game, o, 'leave');
  }
}
