import { BATTERY, DRAIN, EFFECTS, REACH, ROOK } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { holdJob, near, resolve, showPrompt } from '../modes/story';
import { TEXT } from '../story/dialogue';
import { charge } from './battery';

/** The scrapyard robot under the collapsed ceiling: free it, or take its battery. */
export function updateRook(game: Game, o: Obj, dt: number): void {
  const { kip, save, controls } = game;
  if (o.done) {
    o.since += dt;
    return;
  }
  if (!o.wasNear && Math.abs(kip.x - o.x) < ROOK.notices) {
    o.wasNear = true;
    game.voice.say('VO_ROOK_TRAPPED');
    game.voice.preload('VO_ROOK_FREED');
    game.voice.preload('VO_ROOK_DARK');
  }
  kip.holdE = 0;
  if (!near(game, o, REACH.rook)) return;
  showPrompt(game, o, 'rook');
  if (controls.pressed('alt')) {
    finish('stripped');
    kip.cap += BATTERY.rookCapacity;
    charge(kip, BATTERY.rookCapacity);
    save.flags.salvageCount += ROOK.salvage;
    game.emit('strip');
    game.voice.say('VO_ROOK_DARK');
    game.say(TEXT.rook_strip, 6);
    resolve(game, o, 'strip');
    return;
  }
  const freed = holdJob(game, o, dt, { seconds: ROOK.jackTime, cost: DRAIN.jack, poor: 'rook_poor' });
  if (!freed) return;
  finish('freed');
  game.emit('gates');
  game.fx.bump(EFFECTS.shakeFall);
  game.voice.say('VO_ROOK_FREED');
  game.say(TEXT.rook_free, 6);
  resolve(game, o, 'free');

  function finish(state: 'freed' | 'stripped') {
    o.done = true;
    o.stripped = state === 'stripped';
    o.since = 0;
    save.flags.rookState = state;
  }
}
