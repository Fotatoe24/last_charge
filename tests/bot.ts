import { Controls, type Action } from '../src/core/input';
import { emptySave, type SaveData } from '../src/core/save';
import { DRAIN, LOOP } from '../src/core/tuning';
import { updateKip, type Kip } from '../src/entities/kip';
import { Game, type Ending } from '../src/game';
import { isWater } from '../src/world/world';

export interface BotResult {
  ending: Ending | null;
  seconds: number;
  minCharge: number;
  wetSeconds: number;
  falls: number;
  areas: string[];
  game: Game;
}

/** A hop the bot has tried out in its head: how long to hold right, and when to use the thruster. */
interface Hop {
  right: number;
  boost: number;
  landing: number;
}
const RIGHT_TIMES = [1.7, 1.2, 0.75, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1];
const BOOST_START = 0.35;
const MAX_DROP = 2.5; // deeper than this is a shaft, not a step
const SILENT = { step() {}, hop() {}, land() {} };

function holdFor(hop: Pick<Hop, 'right' | 'boost'>, t: number) {
  const right = t < hop.right;
  const jump = t < BOOST_START - 0.05 || (t >= BOOST_START && t < BOOST_START + hop.boost);
  return { right, jump };
}

const set = (c: Controls, action: Action, on: boolean) => (on ? c.press(action) : c.release(action));

/** Runs the real movement code on a copy of Kip. Returns where he lands, or null if that is wet or a fall. */
function tryOut(game: Game, move: (t: number) => { right: boolean; jump: boolean }, minTime: number) {
  const kip: Kip = { ...game.kip };
  const controls = new Controls();
  const rules = { canBoost: game.save.upgrades.thruster, drain: DRAIN.story };
  const start = kip.x;
  const deepest = kip.y + MAX_DROP;
  for (let t = 0; t < 3; t += LOOP.step) {
    const { right, jump } = move(t);
    set(controls, 'right', right);
    set(controls, 'jump', jump);
    updateKip(kip, controls, game.world, rules, SILENT, LOOP.step);
    controls.endStep();
    if (kip.y > 12 || kip.y > deepest) return null;
    const row = Math.floor(kip.y + kip.h - 0.21);
    const wet = [0.1, 0.9].some((dx) => isWater(game.world, Math.floor(kip.x + dx), row));
    if (wet) return null;
    if (t > minTime && kip.ground && Math.abs(kip.vx) < 6) {
      if (right && t < minTime + 0.2) continue;
      return { x: kip.x, gain: kip.x - start };
    }
  }
  return null;
}

function planHop(game: Game): Hop | null {
  let best: (Hop & { score: number }) | null = null;
  for (const boost of game.save.upgrades.thruster ? [0, 0.3, 0.6, 0.9] : [0]) {
    for (const right of RIGHT_TIMES) {
      const end = tryOut(game, (t) => holdFor({ right, boost }, t), 0.15);
      if (!end || end.gain < 0.4) continue;
      const score = end.gain - boost * 12;
      if (!best || score > best.score) best = { right, boost, landing: end.x, score };
    }
  }
  return best;
}

export interface BotOptions {
  choice: 'act' | 'alt';
  save?: SaveData; // start from here instead of a new story
  limit?: number; // game seconds
  stopAfter?: string; // stop when Kip leaves this area
}

/** Heads right, hops safely, fills up at chargers and answers every choice with `choice`. */
export function playStory({ choice, save, limit = 300, stopAfter }: BotOptions): BotResult {
  let ending: Ending | null = null;
  const controls = new Controls();
  const game = new Game(controls, { ended: (e) => (ending = e) }, save ? structuredClone(save) : emptySave());
  if (save) game.continueStory();
  else game.startStory();

  const result = { minCharge: Infinity, wetSeconds: 0, falls: 0, areas: [] as string[] };
  let hop: Hop | null = null;
  let hopT = 0;
  let steps = 0;
  for (; !ending && steps * LOOP.step < limit; steps++) {
    const k = game.kip;
    const { area } = game.save;
    if (result.areas.at(-1) !== area) {
      if (stopAfter && result.areas.at(-1) === stopAfter) break;
      result.areas.push(area);
      hop = null;
    }
    result.minCharge = Math.min(result.minCharge, k.charge);
    if (game.wet) result.wetSeconds += LOOP.step;
    if (k.y > 12.9 && k.vy > 0) result.falls += LOOP.step * 10;

    const charging =
      game.objs.some((o) => o.kind === 'charger' && !o.wet && o.wasNear) && k.charge < k.cap - 0.5;
    const cleaning = game.objs.some((o) => o.kind === 'panel' && !o.done && Math.abs(k.x - o.x) < 1);
    const upgrade = game.objs.find(
      (o) => o.kind === 'upgrade' && !o.done && Math.abs(k.x - o.x) < 1 && Math.abs(k.y + k.h - o.floor) < 1,
    );
    const turning = k.prompt === 'gate' && choice === 'act';
    const wait = charging || cleaning || turning || !!upgrade || !!game.visit.scene;

    if (hop && hopT > 0.2 && k.ground) hop = null;
    if (!hop && k.ground && !wait) {
      const canWalk = tryOut(game, () => ({ right: true, jump: false }), 0.25);
      if (!canWalk || canWalk.gain < 0.5) {
        hop = planHop(game);
        hopT = 0;
      }
    }
    if (hop) {
      const { right, jump } = holdFor(hop, hopT);
      set(controls, 'right', right);
      set(controls, 'jump', jump);
      hopT += LOOP.step;
    } else {
      set(controls, 'right', !wait);
      set(controls, 'jump', false);
    }

    const tap = steps % 20 === 0;
    set(controls, 'act', cleaning || turning || (tap && !!k.prompt && (choice === 'act' || !!upgrade)));
    set(controls, 'alt', choice === 'alt' && tap && !!k.prompt);
    game.update(LOOP.step);
  }
  return { ...result, ending, game, seconds: steps * LOOP.step };
}

/** Act 1 only: from waking up to leaving the roof. */
export const playAct1 = (choice: 'act' | 'alt') => playStory({ choice, stopAfter: 'roof' });
