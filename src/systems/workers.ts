import { BATTERY, DRAIN, REACH, STORY } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { AREA_META, type AreaId } from '../levels/areas';
import { holdJob, near, resolve, showPrompt } from '../modes/story';
import { TEXT, type TextId } from '../story/dialogue';
import { charge, drain } from './battery';
import { think, thinkAgain, unitLog } from './kiplog';
import { keepsHandsClean } from './runs';

type Worker = Extract<Obj, { kind: 'worker' }>;

const PACKAGE = 'highway.@1#take';
export const hasPackage = ({ save }: Game): boolean =>
  save.flags.resolved.includes(PACKAGE) && !save.flags.packageDelivered;
/** Kip carries the seedling until it can stand beside Vesper's seeds. */
export const hasSeedling = ({ save }: Game): boolean =>
  save.flags.seedling && !save.flags.resolved.includes('station.Y1');

/** The scanner reads the last task of a dead robot, once each time Kip comes close. */
export function readLastTask(game: Game, o: Obj, text: TextId): void {
  const reading = game.scanning && near(game, o, REACH.robot);
  if (reading && !o.wasNear) {
    game.say(TEXT[text], 6);
    thinkAgain(game, unitLog(game));
    resolve(game, o);
  }
  o.wasNear = reading;
}

/** Robots that kept doing their last job until the battery ran out. Helping them earns nothing but the story. */
export function updateWorker(game: Game, o: Worker, dt: number): void {
  if (o.job !== 'switch') readLastTask(game, o, o.text);
  if (!near(game, o, REACH.use)) return;
  const { save, controls, kip } = game;
  const act = controls.pressed('act');
  const alt = controls.pressed('alt');

  if (o.job === 'gauge' || o.job === 'guard' || o.job === 'sorter') {
    showPrompt(game, o, 'read');
    if (!act) return;
    game.emit('read');
    game.say(TEXT[o.text], 9);
    thinkAgain(game, unitLog(game));
    resolve(game, o);
    return;
  }
  if (o.done) return;
  showPrompt(game, o, o.job);

  /** The answer is final. Whatever it was, Kip knows now what this robot was doing. */
  const answer = (text: TextId, what: Parameters<typeof resolve>[2]) => {
    o.done = true;
    o.left = what === 'leave';
    if (o.left) game.emit('leave');
    game.say(TEXT[text], 8);
    if (o.job !== 'switch') resolve(game, o);
    resolve(game, o, what);
  };

  switch (o.job) {
    case 'caretaker':
      if (act && kip.charge <= DRAIN.ward) game.toast(TEXT.ward_poor, 4, 'warn');
      else if (act) {
        drain(kip, DRAIN.ward);
        game.emit('charger');
        answer('ward_light', 'light');
      } else if (alt) answer('ward_leave', 'leave');
      break;

    case 'carrier':
      if (act) {
        game.emit('read');
        answer('package_take', 'take');
        think(game, 'packagePending');
      } else if (alt) answer('package_leave', 'leave');
      break;

    case 'janitor':
      if (alt && o.progress === 0) answer('park_leave', 'leave');
      else if (holdJob(game, o, dt, { seconds: STORY.sweepHold, cost: DRAIN.sweep, poor: 'park_poor' }))
        answer('park_sweep', 'help');
      break;

    case 'gardener':
      if (alt && o.progress === 0) {
        if (keepsHandsClean(game)) return;
        o.stripped = true;
        save.flags.salvageCount++;
        charge(kip, BATTERY.walkerCharge);
        game.emit('strip');
        answer('garden_strip', 'strip');
      } else if (holdJob(game, o, dt, { seconds: STORY.waterHold, cost: DRAIN.mend, poor: 'garden_poor' })) {
        save.flags.seedling = true;
        game.emit('cell');
        answer('garden_help', 'help');
      }
      break;

    case 'switch':
      if (!act && !alt) break;
      game.emit('gates');
      answer(act ? 'switch_side' : 'switch_ahead', act ? 'side' : 'ahead');
      for (const other of game.objs) other.unpowered = other.unpowered && !onLine(game, other, act);
      break;
  }
}

/** Is this one of the things the switch on the night road has just turned on? */
function onLine({ save }: Game, o: Obj, side: boolean): boolean {
  const lines = AREA_META[save.area as AreaId]?.switched;
  return !!lines?.[side ? 'side' : 'ahead'].some((name) => o.id === `${save.area}.${name}`);
}

/** Package 104 was never going to find Nell. But Kip can leave it with someone who still waits for her. */
export function deliverPackage(game: Game, pip: Obj): void {
  if (!hasPackage(game)) return;
  showPrompt(game, pip, 'givePackage');
  if (!game.controls.pressed('act')) return;
  game.save.flags.packageDelivered = true;
  game.emit('read');
  game.say(TEXT.package_give, 9);
  think(game, 'packageDelivered');
  resolve(game, pip, 'package');
}

/** In the cold the seedling has to be kept warm. */
export function updateSeedling(game: Game, dt: number): void {
  if (hasSeedling(game) && game.world.cold && !game.charging) drain(game.kip, DRAIN.seedling * dt);
}
