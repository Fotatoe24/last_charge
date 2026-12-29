import { DRAIN, EFFECTS, LOAD, OVERLOAD, REACH, WARDEN } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { near, resolve, showPrompt } from '../modes/story';
import { TEXT, type PromptId } from '../story/dialogue';
import { isSolid } from '../world/world';
import { think } from './kiplog';
import { freeRook } from './rook';
import { findWarden, SCAN_CYCLE } from './warden';

// Emergency Overload: one push past Kip's safe output. Nothing breaks, but he has to rest before the next.

interface Target {
  o: Obj;
  prompt: PromptId;
  use(game: Game, o: Obj): void;
}

/** The switchboard at the dam. The surge that teaches it also fills the battery, so the door can be opened. */
export function updateSurge(game: Game, o: Obj): void {
  const { kip, save } = game;
  if (o.done || !near(game, o, REACH.use) || !kip.ground) return;
  o.done = true;
  o.since = 0;
  save.upgrades.overload = true;
  kip.charge = kip.cap;
  kip.vx = 0;
  game.emit('overload');
  game.fx.bump(EFFECTS.shakeFall);
  game.say(TEXT.overload_got, 9);
  think(game, 'overLimit');
  resolve(game, o);
}

export const wokenId = (o: Obj): string => `woke.${o.id}`;

function findTarget(game: Game): Target | null {
  const { objs, kip, save } = game;
  for (const o of objs) {
    if (o.kind === 'jam' && !o.done && near(game, o, OVERLOAD.reach))
      return { o, prompt: 'overDoor', use: openJam };
    if (o.kind === 'rook' && !o.done && near(game, o, REACH.rook))
      return { o, prompt: 'overRook', use: (g, rook) => freeRook(g, rook) };
    if (o.kind === 'charger' && o.unpowered && o.needsDam && near(game, o, REACH.use))
      return { o, prompt: 'overStart', use: startCharger };
    if (
      o.kind === 'walker' &&
      !o.stripped &&
      near(game, o, REACH.use) &&
      !save.flags.resolved.includes(wokenId(o))
    )
      return { o, prompt: 'overWake', use: wake };
  }
  const warden = findWarden(game);
  if (!warden || warden.done || game.visit.scan.blind > 0) return null;
  const middle = kip.x + kip.w / 2;
  const from = warden.x - WARDEN.rail - OVERLOAD.wardenReach;
  if (middle < from || middle > warden.x + WARDEN.past) return null;
  return { o: warden, prompt: 'overWarden', use: blind };
}

export function updateOverload(game: Game, dt: number): void {
  const { kip, save, controls, objs, visit } = game;
  for (const o of objs) {
    if (o.kind !== 'walker' && o.kind !== 'surge') continue;
    o.since += dt;
    if (o.kind === 'walker' && o.since < OVERLOAD.wake + 1 && isSolid(game.world, o.x + 2, o.floor))
      o.progress = Math.min(1, o.since / OVERLOAD.wake);
  }
  if (!save.upgrades.overload || visit.asVesper || visit.scouting || kip.dead) return;
  const target = findTarget(game);
  if (target && !kip.prompt && !save.flags.overheated) showPrompt(game, target.o, target.prompt);
  if (!controls.pressed('overload')) return;
  if (save.flags.overheated) return game.toast(TEXT.overload_hot, 4, 'warn');
  if (kip.charge <= DRAIN.overload + OVERLOAD.spare) return game.toast(TEXT.overload_poor, 4, 'warn');
  if (!target && !kip.ground) return;

  kip.charge -= DRAIN.overload; // not a drain: cold and weight do not change it
  save.flags.overheated = kip.hot = true;
  visit.rest = 0;
  game.emit('overload');
  game.voice.say('SYS_OVERLOAD');
  game.fx.bump(EFFECTS.shakeLand);
  if (target) {
    kip.prompt = null;
    target.use(game, target.o);
  } else leap(game);
  game.persist();
}

/** Resting at a charger cools Kip down. */
export function updateRest(game: Game, dt: number): void {
  const { visit, save, kip } = game;
  if (!save.flags.overheated) return;
  visit.rest += dt;
  if (visit.rest < OVERLOAD.rest) return;
  save.flags.overheated = kip.hot = false;
  game.voice.say('SYS_OVERLOAD_READY');
}

function leap({ kip }: Game): void {
  const strength = 1 - LOAD.hop * kip.load;
  kip.leap = kip.face * OVERLOAD.leap * strength;
  kip.vx = kip.leap;
  kip.vy = -OVERLOAD.rise * strength;
  kip.ground = false;
  kip.coyote = 0;
  kip.squash = EFFECTS.hopStretch;
}

function openJam(game: Game, o: Obj): void {
  o.done = true;
  game.emit('gates');
  game.say(TEXT.jam_open, 5);
  resolve(game, o);
}

function startCharger(game: Game, o: Obj): void {
  o.unpowered = false;
  game.toast(TEXT.charger_started, 5, 'charge');
  resolve(game, o, 'start');
}

/** For a moment, someone walks north again. */
function wake(game: Game, o: Obj): void {
  o.since = 0;
  game.save.flags.resolved.push(wokenId(o));
  game.emit('chirpHappy');
  game.say(TEXT.walker_wakes, 8);
  think(game, 'threeSteps');
}

function blind(game: Game): void {
  game.visit.scan.blind = SCAN_CYCLE;
  game.voice.stop();
  game.toast(TEXT.warden_blind, 6, 'warn');
}
