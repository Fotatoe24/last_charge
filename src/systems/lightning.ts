import { BOARD, DRAIN, EFFECTS, LIGHTNING, ROOK, STORY, TUNER } from '../core/tuning';
import type { Kip } from '../entities/kip';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { holdJob, resolve, showPrompt } from '../modes/story';
import { TEXT } from '../story/dialogue';
import { isRouted } from '../world/power';
import type { World } from '../world/world';
import { drain, drainSparing } from './battery';
import { repeatPing } from './signal';

export interface Lightning {
  next: number; // seconds until the next strike
  since: number; // seconds since the last one
}
export const newLightning = (): Lightning => ({ next: LIGHTNING.first, since: Infinity });

export const isStormy = (world: World): boolean => world.theme === 'relay' || world.theme === 'cliffs';

/** Metal carries a strike: the frame, and the bridges. */
export function conducts(world: World, x: number, y: number): boolean {
  const c = world.get(x, y);
  return c === 'm' || c === '=';
}

/** Rook holds the ground: from where it stands on, the metal is safe. */
export function isGrounded({ save, objs }: Game, x: number): boolean {
  if (save.flags.rookState !== 'freed') return false;
  const anchor = objs.find((o) => o.kind === 'anchor');
  return !!anchor && x >= anchor.x;
}

const TOUCH = 0.05;
export function touchesFrame(k: Kip, world: World): boolean {
  for (let y = Math.floor(k.y - TOUCH); y <= Math.floor(k.y + k.h + TOUCH); y++)
    for (let x = Math.floor(k.x - TOUCH); x <= Math.floor(k.x + k.w + TOUCH); x++)
      if (conducts(world, x, y)) return true;
  return false;
}

/** 0 while the sky is quiet, rising to 1 as a strike comes near. */
export const humming = ({ next }: Lightning): number => Math.max(0, 1 - next / LIGHTNING.warn);

/** Kip is on metal that is about to be struck. */
export function inDanger(game: Game): boolean {
  const { kip, world, visit } = game;
  if (!isStormy(world) || humming(visit.lightning) <= 0) return false;
  return touchesFrame(kip, world) && !isGrounded(game, kip.x);
}

export function updateLightning(game: Game, dt: number): void {
  const { world, kip, visit } = game;
  if (!isStormy(world)) return;
  const { lightning } = visit;
  const quiet = lightning.next > LIGHTNING.warn;
  lightning.next -= dt;
  lightning.since += dt;
  if (quiet && lightning.next <= LIGHTNING.warn) game.emit('crackle');
  if (lightning.next > 0) return;
  lightning.next +=
    LIGHTNING.every * (isRouted(game.save.flags.resolved, game.save.area, 'earth') ? BOARD.earthed : 1);
  lightning.since = 0;
  game.emit('thunder');
  if (visit.tuning) {
    // It comes down the dish, and knocks the needle off.
    visit.tuning.held = 0;
    visit.tuning.dial = TUNER.thrown;
    drainSparing(kip, DRAIN.jolt);
    game.emit('zap');
    game.toast(TEXT.dish_jolt, 4, 'warn');
    return;
  }
  if (kip.dead || !touchesFrame(kip, world) || isGrounded(game, kip.x)) return;
  drain(kip, DRAIN.surge);
  kip.numb = LIGHTNING.numb;
  kip.climbing = kip.ground = false;
  kip.vy = -LIGHTNING.throwUp;
  kip.vx = -kip.face * LIGHTNING.throwBack;
  game.emit('zap');
  game.fx.bump(EFFECTS.shakeFall);
  if (!visit.told.has('surge')) game.toast(TEXT.surge, 5, 'warn');
  visit.told.add('surge');
}

/** Rook at the foot of the tower. It pays its debt, and says so once. */
export function updateAnchor(game: Game, o: Obj): void {
  if (o.done || game.save.flags.rookState !== 'freed') return;
  if (Math.abs(game.kip.x - o.x) > ROOK.greets) return;
  o.done = true;
  game.voice.say('VO_ROOK_RELAY');
  resolve(game, o);
}

/** The relay at the top: repair it at a big cost, or leave it off as Dr. Vos did. */
export function updateRelay(game: Game, o: Obj, isNear: boolean, dt: number): void {
  if (o.done) {
    if (o.left) return;
    if (o.pingT === null) o.pingT = 0;
    else repeatPing(game, o, dt);
    return;
  }
  game.kip.holdE = 0;
  if (!isNear) return;
  showPrompt(game, o, 'relay');
  if (game.controls.pressed('alt') && o.progress === 0) {
    o.done = o.left = true;
    game.emit('leave');
    game.say(TEXT.relay_leave, 5);
    resolve(game, o, 'leave');
  } else if (holdJob(game, o, dt, { seconds: STORY.relayHold, cost: DRAIN.relay, poor: 'relay_poor' })) {
    o.done = true;
    o.pingT = 0;
    game.save.flags.relayOn = true;
    game.emit('ping');
    game.voice.say('SYS_RELAY');
    game.say(TEXT.relay_repair, 7);
    resolve(game, o, 'repair');
  }
}
