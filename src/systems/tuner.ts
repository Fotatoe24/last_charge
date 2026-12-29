import { DRAIN, REACH, TUNER } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { near, resolve, showPrompt } from '../modes/story';
import { TEXT } from '../story/dialogue';
import { drain } from './battery';
import { isStormy, updateLightning } from './lightning';
import { dishTuned } from './trips';
import { findWarden, trickWarden } from './warden';

/** Kip stands still and turns the dial of his radio. */
export interface Tuning {
  lock: Obj;
  dial: number; // 0 to 1
  speed: number;
  held: number; // seconds the needle has been on a signal
  beat: number; // seconds since the last beep
  beeps: number;
  t: number;
}

const inStation = (lock: Obj) => lock.id.startsWith('station.');

interface Station {
  at: number;
  real: boolean;
}
export function stationsOf(lock: Obj): readonly Station[] {
  if (inStation(lock)) return TUNER.warden;
  if (lock.kind === 'dish') return lock.done ? TUNER.deep : TUNER.dish;
  const n = Number(lock.id.split('.Q')[1]) - 1;
  return TUNER.locks[n % TUNER.locks.length];
}

/** The signal the dial is closest to, and how clear it is (0 to 1). */
export function reception({ lock, dial }: Tuning): { station: Station | null; clear: number } {
  let station: Station | null = null;
  let clear = 0;
  for (const s of stationsOf(lock)) {
    const c = 1 - Math.abs(dial - s.at) / (s.real ? TUNER.width : TUNER.falseWidth);
    if (c <= clear) continue;
    station = s;
    clear = c;
  }
  return { station, clear };
}

/** A frequency lock beside a gate. It listens for three slow beeps. */
export function updateLock(game: Game, o: Obj): void {
  // A Warden that has let Kip through no longer listens.
  if (o.done || (inStation(o) && findWarden(game)?.done) || !near(game, o, REACH.use)) {
    o.wasNear = false;
    return;
  }
  if (!game.save.upgrades.tuner) {
    if (!o.wasNear) game.toast(TEXT.lock_deaf, 4);
    o.wasNear = true;
    return;
  }
  showPrompt(game, o, 'tune');
  if (game.controls.pressed('act')) startTuning(game, o);
}

export function startTuning(game: Game, o: Obj): void {
  game.kip.prompt = null;
  game.scanning = false;
  game.emit('scanOn');
  game.visit.tuning = { lock: o, dial: TUNER.start, speed: 0, held: 0, beat: 0, beeps: 0, t: 0 };
}

export function updateTuning(game: Game, tuning: Tuning, dt: number): void {
  const { controls, visit, kip } = game;
  tuning.t += dt;
  if (isStormy(game.world)) updateLightning(game, dt);
  if (controls.pressed('alt')) {
    visit.tuning = null;
    game.emit('scanOff');
    return;
  }
  const dir = Number(controls.held('right')) - Number(controls.held('left'));
  // Slow at first, so that a short tap moves the needle only a little.
  tuning.speed = dir ? Math.min(TUNER.fast, Math.max(TUNER.slow, tuning.speed + TUNER.speedUp * dt)) : 0;
  tuning.dial = Math.max(0, Math.min(1, tuning.dial + dir * tuning.speed * dt));

  const { station, clear } = reception(tuning);
  beep(game, tuning, station, clear, dt);
  tuning.held = station && clear > TUNER.clear ? tuning.held + dt : 0;
  if (!station || tuning.held < (station.real ? TUNER.hold : TUNER.falseHold)) return;

  if (station.real) {
    visit.tuning = null;
    if (tuning.lock.kind === 'dish') return dishTuned(game, tuning.lock);
    tuning.lock.done = true;
    resolve(game, tuning.lock);
    game.emit(inStation(tuning.lock) ? 'scanOff' : 'gates');
    if (inStation(tuning.lock)) trickWarden(game);
    else game.say(TEXT.lock_open, 5);
    return;
  }
  // The beacon notices whoever listens to it for too long.
  tuning.held = 0;
  tuning.dial = TUNER.thrown;
  drain(kip, Math.min(DRAIN.beacon, Math.max(0, kip.charge - 1)));
  game.emit('zap');
  game.toast(
    tuning.lock.kind === 'dish'
      ? TEXT.dish_echo
      : inStation(tuning.lock)
        ? TEXT.warden_bite
        : TEXT.beacon_bite,
    5,
    'warn',
  );
}

/** The true signal: three beeps, then silence. The false one never stops. */
function beep(game: Game, tuning: Tuning, station: Station | null, clear: number, dt: number): void {
  tuning.beat += dt;
  const pause = !station?.real ? TUNER.falseBeat : tuning.beeps % 3 ? TUNER.beat : TUNER.silence;
  if (!station || tuning.beat < pause) return;
  tuning.beat = 0;
  tuning.beeps++;
  game.emit(station.real ? 'beepTrue' : 'beepFalse', clear);
}
