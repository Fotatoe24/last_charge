import { CRANE, CRUSHER, DRAIN, EFFECTS, FALSE_SIGNAL, REACH } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { near, resolve, showPrompt } from '../modes/story';
import { TEXT } from '../story/dialogue';
import { drainSparing } from './battery';
import { think } from './kiplog';

// The yard runs on old timers: where everything is depends only on the time.

export interface Lift {
  t: number;
  crane: Obj;
  from: { x: number; y: number };
}

const wrap = (t: number, period: number) => ((t % period) + period) % period;

/** The slab of a crusher: the row its lower edge is at, and whether it is about to come down. */
export function slabAt(o: Obj, time: number): { bottom: number; warn: boolean; falling: boolean } {
  const { open, warn, slam, down, rise } = CRUSHER;
  const top = o.floor - CRUSHER.height;
  if (o.done) return { bottom: top, warn: false, falling: false }; // switched off
  const t = wrap(time + o.x * CRUSHER.stagger, open + warn + slam + down + rise);
  if (t < open + warn) return { bottom: top, warn: t > open, falling: false };
  const fall = (t - open - warn) / slam;
  if (fall < 1) return { bottom: top + CRUSHER.height * fall * fall, warn: false, falling: true };
  const lifted = Math.max(0, (t - open - warn - slam - down) / rise);
  return { bottom: o.floor - CRUSHER.height * lifted, warn: false, falling: false };
}

export function updateCrusher(game: Game, o: Obj, dt: number): void {
  const { kip, visit } = game;
  const slab = slabAt(o, visit.time);
  const landed = slab.bottom >= o.floor && slabAt(o, visit.time - dt).bottom < o.floor;
  if (landed && Math.abs(kip.x - o.x) < CRUSHER.heard) {
    game.emit('slam');
    game.fx.bump(EFFECTS.shakeLand);
  }
  const middle = o.x + 0.5;
  const inside = CRUSHER.half + kip.w / 2 - Math.abs(kip.x + kip.w / 2 - middle);
  if (kip.dead || inside <= 0 || slab.bottom <= kip.y) return;
  if (slab.falling && inside > CRUSHER.mercy) {
    kip.charge = 0;
    game.emit('slam');
    return;
  }
  // Beside or under a slab that is not falling: it is only a wall.
  const side = kip.x + kip.w / 2 < middle ? -1 : 1;
  kip.x = middle + side * (CRUSHER.half + kip.w / 2) - kip.w / 2;
  kip.vx = 0;
}

/** Where the magnet hangs, and whether it is pulling. */
export function magnetAt(o: Obj, time: number): { x: number; on: boolean; warn: boolean } {
  const along = wrap(time / CRANE.trip + o.x * CRANE.stagger, 1);
  const back = Math.abs(along * 2 - 1); // 1 at the south end, 0 at the north end, and back
  const pulse = wrap(time, CRANE.on + CRANE.off);
  return {
    x: o.x + 0.5 + CRANE.half * (1 - 2 * back),
    on: pulse > CRANE.off,
    warn: pulse > CRANE.off - CRANE.warn && pulse <= CRANE.off,
  };
}
/** Kip is set down here, on the south side, out of reach. */
export const dropAt = (o: Obj): number => o.x - CRANE.half - CRANE.reach - 1.5;

export function updateCrane(game: Game, o: Obj): void {
  const { kip, visit } = game;
  const magnet = magnetAt(o, visit.time);
  if (!magnet.on || kip.dead || Math.abs(kip.x + kip.w / 2 - magnet.x) > CRANE.reach) return;
  visit.lift = { t: 0, crane: o, from: { x: kip.x, y: kip.y } };
  game.scanning = false;
  drainSparing(kip, DRAIN.crane);
  game.emit('magnet');
  game.toast(TEXT.crane_hit, 4, 'warn');
}

/** The magnet carries Kip back to where it sorts its finds, and lets go. */
export function updateLift(game: Game, lift: Lift, dt: number): void {
  const { kip, visit } = game;
  lift.t += dt;
  const up = Math.min(1, lift.t / CRANE.liftTime);
  const across = Math.max(0, Math.min(1, (lift.t - CRANE.liftTime) / CRANE.carryTime));
  kip.x = lift.from.x + (dropAt(lift.crane) - lift.from.x) * across;
  kip.y = lift.from.y + (CRANE.row + CRANE.magnet - lift.from.y) * up;
  kip.vx = kip.vy = 0;
  kip.ground = false;
  if (across >= 1) visit.lift = null;
}

/** A mast that repeats the false signal. Answering it is what it wants. */
export function updateLure(game: Game, o: Obj, dt: number): void {
  const { kip, controls } = game;
  if (!o.done && Math.abs(kip.x - o.x) < REACH.radio) {
    o.pingT = (o.pingT ?? 0) + dt;
    if (o.pingT >= FALSE_SIGNAL.every) {
      o.pingT = 0;
      game.emit('bait');
    }
  } else o.pingT = null;
  if (o.done || !near(game, o, REACH.robot)) return;
  showPrompt(game, o, 'lure');
  if (controls.pressed('act')) {
    o.done = true;
    drainSparing(kip, DRAIN.lure);
    game.emit('zap');
    game.fx.bump(EFFECTS.shakeFall);
    game.say(TEXT.lure_answer, 7);
    think(game, 'signalFalse');
    resolve(game, o, 'answer');
  } else if (controls.pressed('alt')) {
    o.done = o.left = true;
    game.emit('leave');
    game.say(TEXT.lure_leave, 6);
    resolve(game, o, 'leave');
  }
}

/** Near the end of the highway a second signal drowns out the first. */
export function updateFalseSignal(game: Game): void {
  const { kip, save, world, visit } = game;
  if (save.area !== 'highway' || visit.told.has('falseSignal')) return;
  if (kip.x < world.width - FALSE_SIGNAL.from) return;
  visit.told.add('falseSignal');
  game.emit('bait');
  if (!save.flags.kipLog.includes('signalSecond')) game.say(TEXT.second_signal, 7);
  think(game, 'signalSecond');
}

/** The beacon drowns out everything until Kip can tune it away. */
export const isJammed = ({ save }: Game): boolean => save.area === 'scrapyard' && !save.upgrades.tuner;

/** A gate opens for good with the lock before it. */
export function isGateOpen({ objs }: Game, x: number): boolean {
  let lock: Obj | null = null;
  for (const o of objs) if (o.kind === 'lock' && o.x < x && (!lock || o.x > lock.x)) lock = o;
  return !!lock?.done;
}
