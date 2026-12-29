import { DRAIN, REACH, WARDEN } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { holdJob, near, resolve, showPrompt } from '../modes/story';
import { TEXT } from '../story/dialogue';
import { isSolid } from '../world/world';
import { drainSparing } from './battery';
import { sayOnce } from './duo';

/** The Warden runs along its rail and looks straight down. `turns` counts how often it set off. */
export interface Scan {
  t: number;
  turns: number;
  blind: number; // seconds until an overloaded scanner sees again
}
export const newScan = (): Scan => ({ t: 0, turns: 0, blind: 0 });

const RUN = WARDEN.rail / WARDEN.speed;
const HALF = RUN + WARDEN.rest;
/** Seconds for the way south, the way back and both rests. */
export const SCAN_CYCLE = HALF * 2;

/** Where on its rail the Warden is after `t` seconds: it starts beside the radio room and heads south. */
export function scannerAt(warden: Pick<Obj, 'x'>, t: number): number {
  const at = t % SCAN_CYCLE;
  const north = warden.x;
  const south = north - WARDEN.rail;
  if (at < HALF) return Math.max(south, north - at * WARDEN.speed);
  return Math.min(north, south + (at - HALF) * WARDEN.speed);
}

/** True if there is something solid between the rail and the top of Kip's head. */
export function isCovered({ world }: Pick<Game, 'world'>, x: number, top: number): boolean {
  for (let y = 2; y < top; y++) if (isSolid(world, Math.floor(x), y)) return true;
  return false;
}

export function findWarden({ objs }: Pick<Game, 'objs'>): Obj | undefined {
  return objs.find((o) => o.kind === 'warden');
}

/** Tricking it opens every terminal the lockdown had sealed. */
export const isLockdownOver = ({ save }: Pick<Game, 'save'>): boolean => save.flags.wardenMethod === 'trick';

export function updateWarden(game: Game, o: Obj, dt: number): void {
  const { kip, visit, save } = game;
  const { scan } = visit;
  if (o.done || kip.dead) return;
  if (save.flags.resolved.includes('station.Y1')) {
    o.done = true; // a story from before the Warden was there
    return;
  }
  const middle = kip.x + kip.w / 2;
  if (middle < o.x - WARDEN.rail - WARDEN.wakes) return;
  if (middle > o.x + WARDEN.past) {
    o.done = true;
    const method = scan.blind > 0 ? 'overload' : 'sneak';
    save.flags.wardenMethod = method;
    game.say(method === 'sneak' ? TEXT.warden_sneak : TEXT.warden_overload, 6);
    resolve(game, o, method);
    return;
  }
  if (scan.blind > 0) {
    scan.blind -= dt;
    return;
  }
  scan.t += dt;
  const turns = Math.floor(scan.t / HALF);
  if (turns !== scan.turns) {
    scan.turns = turns;
    game.emit('scanOn');
  }
  if (!visit.told.has('warden')) {
    visit.told.add('warden');
    game.toast(TEXT.warden_hint, 7, 'warn');
  }
  const inside = middle > o.x - WARDEN.rail && middle < o.x + WARDEN.half;
  const seen = inside && Math.abs(scannerAt(o, scan.t) - middle) < WARDEN.half;
  if (!seen || isCovered(game, middle, kip.y)) return;
  // Back to the start of the corridor, very politely.
  drainSparing(kip, DRAIN.warden);
  kip.x = o.x - WARDEN.rail - WARDEN.quarters;
  kip.y = o.floor - kip.h;
  kip.vx = kip.vy = 0;
  visit.ledge = { x: kip.x, y: kip.y };
  game.fade = WARDEN.fade;
  game.emit('zap');
  if (!game.voice.speaking) game.voice.say('VO_WARDEN_SCAN');
  game.toast(TEXT.warden_caught, 5, 'warn');
}

/** The tuner played it the all-clear. */
export function trickWarden(game: Game): void {
  const warden = findWarden(game);
  if (!warden || warden.done) return;
  warden.done = true;
  game.save.flags.wardenMethod = 'trick';
  game.voice.stop();
  sayOnce(game, 'VO_WARDEN_TRICK');
  game.toast(TEXT.warden_trick, 7);
  resolve(game, warden, 'trick');
}

/** Its power port. Holding E, because the thruster does not come back. */
export function updateDock(game: Game, o: Obj, dt: number): void {
  const { save, kip } = game;
  const warden = findWarden(game);
  if (o.done || !warden || warden.done || !save.upgrades.thruster || !near(game, o, REACH.use)) return;
  showPrompt(game, o, 'wardenDock');
  if (!holdJob(game, o, dt, { seconds: WARDEN.dockHold, cost: 0, poor: 'gate_poor' })) return;
  o.done = warden.done = true;
  kip.cleaning = false;
  save.upgrades.thruster = false;
  save.flags.wardenMethod = 'thruster';
  game.emit('strip');
  game.voice.stop();
  sayOnce(game, 'VO_WARDEN_DOWN');
  game.toast(TEXT.warden_down, 7, 'warn');
  resolve(game, warden, 'thruster');
}
