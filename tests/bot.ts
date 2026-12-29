import { Controls, type Action } from '../src/core/input';
import { emptySave, type SaveData } from '../src/core/save';
import { CRANE, CRUSHER, DRAIN, LOOP, SEARCH, THIN_ICE, WARDEN } from '../src/core/tuning';
import { updateKip, type Kip } from '../src/entities/kip';
import { Game, type Ending } from '../src/game';
import { conducts, isGrounded, isStormy, touchesFrame } from '../src/systems/lightning';
import { magnetAt, slabAt } from '../src/systems/scrapyard';
import { sightAngle } from '../src/systems/searchlight';
import { isAsking } from '../src/systems/talk';
import { findWarden, isCovered, scannerAt } from '../src/systems/warden';
import { areTripsOpen, gustAt, isDelivered, isTrip, type Trip } from '../src/systems/trips';
import { stationsOf } from '../src/systems/tuner';
import { isMetal, isWater } from '../src/world/world';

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
const HALL_DROP = 6; // the generator hall has high ledges and no shafts
const SILENT = { step() {}, hop() {}, land() {} };

function holdFor(hop: Pick<Hop, 'right' | 'boost'>, t: number) {
  const right = t < hop.right;
  const jump = t < BOOST_START - 0.05 || (t >= BOOST_START && t < BOOST_START + hop.boost);
  return { right, jump };
}

const canBoost = (game: Game) => game.endless?.unlocked ?? game.save.upgrades.thruster;

const set = (c: Controls, action: Action, on: boolean) => (on ? c.press(action) : c.release(action));

/** Runs the real movement code on a copy of Kip. Returns where he lands, or null if that is wet or a fall. */
function tryOut(game: Game, move: (t: number) => { right: boolean; jump: boolean }, minTime: number) {
  const kip: Kip = { ...game.kip };
  const controls = new Controls();
  const rules = { canBoost: canBoost(game), drain: DRAIN.story };
  const start = kip.x;
  const { area } = game.save;
  const deepest = kip.y + (game.endless || area === 'hall' || isTrip(area) ? HALL_DROP : MAX_DROP);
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
    // Too heavy for thin ice
    const under = [0.1, 0.9].map((dx) =>
      game.world.get(Math.floor(kip.x + dx), Math.floor(kip.y + kip.h + 0.01)),
    );
    if (kip.load >= THIN_ICE.heavy && kip.ground && under.includes('i')) return null;
    if (t > minTime && kip.ground && Math.abs(kip.vx) < 6) {
      if (right && t < minTime + 0.2) continue;
      return { x: kip.x, gain: kip.x - start, feet: kip.y + kip.h };
    }
  }
  return null;
}

/** `ledge` is the row to land on, if the bot wants to go up. */
function planHop(game: Game, ledge?: number): Hop | null {
  let best: (Hop & { score: number }) | null = null;
  for (const boost of canBoost(game) ? [0, 0.3, 0.6, 0.9] : [0]) {
    for (const right of RIGHT_TIMES) {
      const end = tryOut(game, (t) => holdFor({ right, boost }, t), 0.15);
      if (!end || end.gain < 0.4) continue;
      if (ledge !== undefined && Math.abs(end.feet - ledge) > 0.1) continue;
      const score = end.gain - boost * 12;
      if (!best || score > best.score) best = { right, boost, landing: end.x, score };
    }
  }
  return best;
}

/** In the hall the way leads over the ledges, and a battery cell lies on each of them. */
const cellAbove = ({ objs, kip, save }: Game) =>
  save.area === 'hall' &&
  objs.find(
    (o) =>
      o.kind === 'cell' && !o.done && o.floor < kip.y + kip.h - 1.5 && o.x > kip.x - 1 && o.x < kip.x + 8,
  );

/** Waits on safe ground until a strike has just passed before stepping onto metal. */
function stormAhead(game: Game): boolean {
  const { kip: k, world, visit } = game;
  if (!isStormy(world) || !k.ground || touchesFrame(k, world) || isGrounded(game, k.x)) return false;
  const x = Math.floor(k.x + k.w + 0.6);
  const metal = [0.5, 1, 1.9].some((dy) => conducts(world, x, Math.floor(k.y + dy)));
  return metal && visit.lightning.next < 3.2;
}

export interface BotOptions {
  choice: 'act' | 'alt' | 'none'; // none: walk past everything that can be walked past
  save?: SaveData; // start from here instead of a new story
  warden?: 'sneak' | 'trick' | 'thruster'; // trick for `act`, sneak otherwise
  limit?: number; // game seconds
  run?: string; // a hard run
  each?(game: Game): void; // before every step
  stopAfter?: string; // stop when Kip leaves this area
}

/** Heads right, hops safely, fills up at chargers and answers every choice with `choice`. */
export function playStory(options: BotOptions): BotResult {
  const { choice, save, limit = 300, stopAfter } = options;
  const warden = options.warden ?? (choice === 'act' ? 'trick' : 'sneak');
  let ending: Ending | null = null;
  const controls = new Controls();
  const game = new Game(controls, { ended: (e) => (ending = e) }, save ? structuredClone(save) : emptySave());
  if (save) game.continueStory();
  else {
    game.nextRun = options.run ?? '';
    game.startStory();
  }

  const result = { minCharge: Infinity, wetSeconds: 0, falls: 0, areas: [] as string[] };
  let hop: Hop | null = null;
  let hopT = 0;
  let steps = 0;
  let duo: Generator<void> | null = null;
  for (; !ending && game.mode !== 'choice' && steps * LOOP.step < limit; steps++) {
    options.each?.(game);
    const k = game.kip;
    const { area } = game.save;
    if (result.areas.at(-1) !== area) {
      if (stopAfter && result.areas.at(-1) === stopAfter) break;
      result.areas.push(area);
      hop = null;
      controls.releaseAll();
      duo = area === 'hall_duo' ? playDuo(game, controls) : null;
    }
    result.minCharge = Math.min(result.minCharge, k.charge);
    if (game.wet) result.wetSeconds += LOOP.step;
    if (k.y > 12.9 && k.vy > 0) result.falls += LOOP.step * 10;

    if (duo) {
      if (duo.next().done) duo = null;
      game.update(LOOP.step);
      continue;
    }

    if (game.visit.tuning) {
      set(controls, 'act', false);
      turnDial(game, controls);
      game.update(LOOP.step);
      continue;
    }
    set(controls, 'left', false);
    if (isAsking(game.visit.talk)) {
      set(controls, 'right', false);
      set(controls, 'act', steps % 60 === 0);
      game.update(LOOP.step);
      continue;
    }

    const charging =
      game.objs.some((o) => o.kind === 'charger' && !o.wet && !o.unpowered && o.wasNear) &&
      k.charge < k.cap - 0.5;
    const cleaning = game.objs.some((o) => o.kind === 'panel' && !o.done && Math.abs(k.x - o.x) < 1);
    const upgrade = game.objs.find(
      (o) => o.kind === 'upgrade' && !o.done && Math.abs(k.x - o.x) < 1 && Math.abs(k.y + k.h - o.floor) < 1,
    );
    const needsTuning = area !== 'station' || warden === 'trick';
    const turning =
      k.prompt === 'fixCharger' ||
      (['gate', 'rook', 'relay', 'janitor', 'gardener'].includes(k.prompt ?? '') && choice === 'act') ||
      (k.prompt === 'wardenDock' && warden === 'thruster');
    const door = isTrip(k.prompt ?? '') ? (k.prompt as Trip) : null;
    const goes = !!door && areTripsOpen(game.save) && !isDelivered(game.save, door);
    const quiet =
      (door && !goes) ||
      k.prompt === 'wardenDock' ||
      k.prompt === 'reply' ||
      ['board', 'mirror', 'valve', 'shelter', 'wakeShelter'].includes(k.prompt ?? '') ||
      !!k.prompt?.startsWith('over') ||
      (k.prompt === 'tune' && !needsTuning);
    const needed =
      !!upgrade ||
      goes ||
      k.prompt === 'takePart' ||
      k.prompt === 'tuneDish' ||
      (k.prompt === 'tune' && needsTuning) ||
      k.prompt === 'insertParts' ||
      k.prompt === 'callVesper' ||
      k.prompt === 'cableCar' ||
      k.prompt === 'decide';
    const { scene, talk } = game.visit;
    let wait =
      charging ||
      cleaning ||
      turning ||
      needed ||
      !!scene ||
      !!talk ||
      !!game.visit.memory ||
      !!game.visit.lift ||
      machineAhead(game) ||
      lightAhead(game) ||
      scanAhead(game) ||
      stormAhead(game);

    if (hop && hopT > 0.2 && k.ground) hop = null;
    const cell = cellAbove(game);
    if (!hop && k.ground && !wait && cell) {
      hop = planHop(game, cell.floor);
      hopT = 0;
    }
    if (!hop && k.ground && !wait) {
      const atMetal = k.arm && isMetal(game.world, Math.floor(k.x + k.w + 0.1), Math.floor(k.y + 1));
      const canWalk = atMetal ? { gain: 1 } : tryOut(game, () => ({ right: true, jump: false }), 0.25);
      const gusty = game.world.theme === 'cliffs' && gustAt(game.visit.time) !== 0;
      if (!canWalk || canWalk.gain < 0.5) {
        // Never hop while a gust blows or is on its way.
        if (gusty) wait = true;
        else hop = planHop(game);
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
    set(
      controls,
      'act',
      cleaning || turning || (tap && !!k.prompt && !quiet && (choice === 'act' || needed)),
    );
    set(controls, 'alt', choice === 'alt' && tap && !!k.prompt);
    set(controls, 'overload', tap && k.prompt === 'overDoor');
    game.update(LOOP.step);
  }
  return { ...result, ending, game, seconds: steps * LOOP.step };
}

/** Plays the generator hall with both robots. Yields once per step. */
function* playDuo(game: Game, controls: Controls): Generator<void> {
  const { kip } = game;
  const vesper = game.vesper!;
  function* tap(action: Action) {
    controls.press(action);
    yield;
    controls.release(action);
    yield;
  }
  function* until(done: () => boolean) {
    while (!done()) yield;
  }
  function* go(who: 'kip' | 'vesper', x: number) {
    if (game.visit.asVesper !== (who === 'vesper')) yield* tap('swap');
    const body = who === 'kip' ? kip : vesper;
    const dir = x > body.x ? 1 : -1;
    controls.press(dir > 0 ? 'right' : 'left');
    yield* until(() => (x - body.x) * dir <= 0);
    controls.releaseAll();
    yield* until(() => Math.abs(body.vx) < 0.3 && body.ground);
  }
  function* hopTo(x: number, landed: () => boolean) {
    controls.press('jump');
    while (!landed()) {
      const ahead = x - (kip.x + kip.vx * 0.12);
      set(controls, 'right', ahead > 0.1);
      set(controls, 'left', ahead < -0.1);
      yield;
    }
    controls.releaseAll();
    yield* until(() => Math.abs(kip.vx) < 0.3);
  }
  function* fill() {
    yield* until(() => !game.charging);
  }

  yield* go('kip', 9);
  yield* fill();
  // 1. Vesper holds the blast door, Kip slips through and powers the lift.
  yield* go('vesper', 17.5);
  yield* go('kip', 36.8);
  yield* tap('act');
  // 2. Vesper rides up and over.
  yield* until(() => game.visit.liftY <= 6);
  yield* go('vesper', 42);
  // 3. Kip rides across the water on Vesper's head.
  yield* go('kip', 38);
  const headed = () => kip.ground && Math.abs(kip.y + kip.h - vesper.y) < 0.05;
  yield* hopTo(40, () => kip.ground && kip.y + kip.h < 9.1);
  yield* hopTo(vesper.x + 0.1, headed);
  yield* go('vesper', 59);
  yield* go('kip', 61.5);
  yield* fill();
  // 4. The cell behind the false wall.
  yield* go('kip', 63);
  controls.press('jump');
  if (game.save.upgrades.thruster) {
    yield* until(() => kip.vy > 0);
    controls.release('jump');
    yield;
    controls.press('jump');
    yield* until(() => kip.y + kip.h < 4.8);
  }
  controls.press('right'); // without the thruster this grips the metal edge
  yield* until(() => kip.x > 72.5);
  controls.releaseAll();
  yield* until(() => kip.ground);
  // 5. Vesper pulls the lever, then swings Kip over the gap.
  yield* go('vesper', 75.8);
  yield* tap('act');
  yield* go('vesper', 80.5);
  yield* go('kip', 81);
  yield* tap('act');
  yield* until(() => !game.visit.swing);
  yield* go('kip', 102);
  yield* hopTo(104, () => kip.ground && kip.y + kip.h < 9.1);
}

/** Waits in front of a crusher or a crane until there is time to run through. */
function machineAhead({ kip: k, objs, visit }: Game): boolean {
  if (!k.ground) return false;
  const path = Array.from({ length: 27 }, (_, i) => ({
    t: i / 10,
    x: k.x + 5.4 * Math.max(0, i / 10 - 0.15),
  }));
  return objs.some((o) => {
    if (o.kind === 'crusher') {
      const gap = o.x + 0.5 - CRUSHER.half - (k.x + k.w);
      if (gap < 0 || gap > 1.6) return false;
      return path.some(({ t, x }) => x < o.x + 2 && slabAt(o, visit.time + t).bottom > o.floor - 2.5);
    }
    if (o.kind !== 'crane') return false;
    const gap = o.x - CRANE.half - k.x;
    if (gap < 1.6 || gap > 3) return false;
    return path.some(({ t, x }) => {
      const magnet = magnetAt(o, visit.time + t);
      return magnet.on && Math.abs(x + 0.5 - magnet.x) < CRANE.reach + 0.4;
    });
  });
}

/** Stays behind a crate until Rook's lamp has just turned away. */
function lightAhead(game: Game): boolean {
  const { kip: k, visit } = game;
  const rook = game.objs.find((o) => o.kind === 'rook' && !o.done);
  if (!rook || !k.ground || k.x < rook.x - SEARCH.reach || k.x > rook.x - 4) return false;
  return sightAngle(game, rook) === null && visit.search.t > 0.5;
}

/** Waits under a screen, or before the corridor, until there is time to run to the next one. */
function scanAhead(game: Game): boolean {
  const { kip: k, visit } = game;
  const o = findWarden(game);
  if (!o || o.done || !k.ground) return false;
  const from = o.x - WARDEN.rail;
  const middle = k.x + k.w / 2;
  const hidden = isCovered(game, middle, k.y);
  if (middle < from - 1.4 || middle > o.x || (middle > from && !hidden)) return false;
  let left = false;
  for (let t = 0; t < 4; t += 0.05) {
    const x = middle + 5.4 * Math.max(0, t - 0.15);
    const covered = isCovered(game, x, k.y);
    if (x > o.x + 1 || (left && covered)) return false;
    if (covered) continue;
    left ||= x > from;
    if (x > from && Math.abs(scannerAt(o, visit.scan.t + t) - x) < WARDEN.half + 0.5) return true;
  }
  return false;
}

/** Turns the dial to the true signal. */
function turnDial(game: Game, controls: Controls): void {
  const { lock, dial } = game.visit.tuning!;
  const off = stationsOf(lock).find((s) => s.real)!.at - dial;
  set(controls, 'right', off > 0.01);
  set(controls, 'left', off < -0.01);
}

/** Runs Endless until `metres`, the end of the run, or the time limit. */
export function playEndless(seed: number, metres: number, limit = 900) {
  let ending: Ending | null = null;
  const controls = new Controls();
  const game = new Game(controls, { ended: (e) => (ending = e) }, emptySave());
  game.startEndless(seed);
  const themes = new Set<string>();
  let minCharge = Infinity;
  let hop: Hop | null = null;
  let hopT = 0;
  for (let t = 0; !ending && t < limit && game.endless!.maxX < metres; t += LOOP.step) {
    const k = game.kip;
    minCharge = Math.min(minCharge, k.charge);
    themes.add(game.world.theme);
    if (hop && hopT > 0.2 && k.ground) hop = null;
    if (!hop && k.ground) {
      const walk = tryOut(game, () => ({ right: true, jump: false }), 0.25);
      if (!walk || walk.gain < 0.5) {
        hop = planHop(game);
        hopT = 0;
      }
    }
    const { right, jump } = hop ? holdFor(hop, hopT) : { right: true, jump: false };
    set(controls, 'right', right);
    set(controls, 'jump', jump);
    hopT += LOOP.step;
    game.update(LOOP.step);
  }
  return { game, ending: ending as Ending | null, minCharge, themes: [...themes] };
}

/** Act 1 only: from waking up to leaving the roof. */
export const playAct1 = (choice: 'act' | 'alt') => playStory({ choice, stopAfter: 'roof' });

/** The three trips of the long night, in the order the bot comes past their doors. */
export const TRIP_ROUTE = ['lighthouse', 'station', 'basement', 'station', 'antenna', 'station'] as const;

type Flags = Partial<SaveData['flags']>;
/** A save at the start of the station, or of one of its halls. */
export const stationSave = (area = 'station', flags: Flags = {}, syncLink = false): SaveData => {
  const save = emptySave();
  return {
    ...save,
    area,
    furthest: 'station',
    checkpoint: { area, x: 3 },
    charge: 100,
    capacity: 125,
    task: 'dontStop',
    upgrades: {
      thruster: true,
      solar: true,
      scanner: true,
      heatCoil: true,
      syncLink,
      arm: true,
      booster: true,
      tuner: true,
      overload: true,
    },
    flags: { ...save.flags, ...flags },
  };
};
