import type { RunId, SaveData } from '../core/save';
import { DRAIN, REACH, STORY } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { holdJob, near, resolve, showPrompt } from '../modes/story';
import { TEXT } from '../story/dialogue';
import { ENDING_ORDER } from '../story/endings';

/** Hard runs open up once the story has been finished, whichever way. */
export const hasHardRuns = ({ endingsSeen }: SaveData): boolean =>
  ENDING_ORDER.some((id) => endingsSeen.includes(id));

export const isRun = (save: SaveData, id: RunId): boolean => save.run === id;

/** In a Clean hands run Kip takes nothing from another robot. */
export function keepsHandsClean(game: Game): boolean {
  if (!isRun(game.save, 'clean')) return false;
  game.toast(TEXT.clean_hands, 4);
  return true;
}

/** The battery hit 0%. That ends a No shutdowns run at once, but not the story. */
export function loseRun(game: Game): void {
  if (!isRun(game.save, 'steady')) return;
  game.save.run = '';
  game.visit.lostRun = true;
  game.hooks.save?.(game.save); // not the empty battery, only the run
}

export function winRun(save: SaveData): void {
  if (save.run && !save.runsWon.includes(save.run)) save.runsWon.push(save.run);
}

/** A dead charger in a Broken grid run. */
export function updateBrokenCharger(game: Game, o: Obj, dt: number): void {
  if (!near(game, o, REACH.charger)) return;
  showPrompt(game, o, 'fixCharger');
  if (!holdJob(game, o, dt, { seconds: STORY.fixHold, cost: DRAIN.fixCharger, poor: 'charger_poor' })) return;
  o.broken = o.unpowered = o.wasNear = false;
  game.emit('gates');
  resolve(game, o, 'fix');
}
