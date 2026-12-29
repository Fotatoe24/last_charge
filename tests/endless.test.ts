import { describe, expect, it } from 'vitest';
import { Controls } from '../src/core/input';
import { emptySave, newStorySave, parseSave } from '../src/core/save';
import { DRAIN, ENDLESS, LOOP } from '../src/core/tuning';
import { createKip, updateKip, type Kip } from '../src/entities/kip';
import { Game } from '../src/game';
import { bestFor, dailySeed, dayNumber, generate, newEndless, zoneAt } from '../src/modes/endless';
import type { World } from '../src/world/world';
import { playEndless } from './bot';

const SEEDS = 200;
const METRES = 2000;
const FLOOR = 8; // leaves room for a step down of two

/** One platform and the gap after it. Heights are in tiles above this platform's own surface. */
interface Crossing {
  crates: number[]; // per column
  gap: number;
  rise: number; // how much higher the next platform is
  ahead: number[]; // crates on the next platform's first columns
  canBoost: boolean;
}

function crossings(seed: number): Crossing[] {
  const E = newEndless(seed);
  generate(E, METRES + ENDLESS.spawnX + 40);
  const platforms: { x: number; top: number; crates: number[] }[] = [];
  for (let x = 0; x < E.cols.length; x++) {
    const col = E.cols[x];
    if (!col) continue;
    if (!E.cols[x - 1]) platforms.push({ x, top: col.indexOf('#'), crates: [] });
    platforms.at(-1)!.crates.push(col.filter((c) => c === 'b').length);
  }
  return platforms.slice(0, -1).map((p, i) => {
    const next = platforms[i + 1];
    const end = p.x + p.crates.length;
    return {
      crates: p.crates,
      gap: next.x - end,
      rise: p.top - next.top,
      ahead: next.crates.slice(0, 3),
      canBoost: end - 1 - ENDLESS.spawnX >= ENDLESS.thrusterAt,
    };
  });
}

/** Free columns far from anything do not matter, so many crossings are really the same one. */
function shorten(c: Crossing): Crossing {
  const first = c.crates.findIndex((n) => n > 0);
  const spare = (first < 0 ? c.crates.length : first) - 5;
  return spare > 0 ? { ...c, crates: c.crates.slice(spare) } : c;
}

const SILENT = { step() {}, hop() {}, land() {} };
const HOPS = [0, 0.35].flatMap((run) =>
  [1.6, 1, 0.7, 0.5, 0.3, 0.15].flatMap((right) =>
    [0, 0.3, 0.6, 0.9].map((boost) => ({ run, right, boost })),
  ),
);

/** Tries moves with the real movement code until Kip stands on the next platform. */
function canCross({ crates, gap, rise, ahead, canBoost }: Crossing): boolean {
  const target = crates.length + gap;
  const heights = [
    ...crates,
    ...Array<number>(gap).fill(-99),
    ...ahead.map((n) => n + rise),
    rise,
    rise,
    rise,
  ];
  const world = { get: (x: number, y: number) => (y >= FLOOR - (heights[x] ?? -99) ? '#' : '.') } as World;
  const rules = { canBoost, drain: DRAIN.endless };
  const controls = new Controls();
  const attempt = (from: Kip, { run, right, boost }: (typeof HOPS)[number]): Kip | null => {
    const kip = { ...from };
    const press = (action: 'right' | 'jump', on: boolean) =>
      on ? controls.press(action) : controls.release(action);
    controls.releaseAll();
    for (let t = 0; t < 4; t += LOOP.step) {
      const air = t - run;
      press('right', air < right);
      press('jump', air >= 0 && (air < 0.3 || (air >= 0.35 && air < 0.35 + boost)));
      updateKip(kip, controls, world, rules, SILENT, LOOP.step);
      controls.endStep();
      if (kip.y > FLOOR + 5) return null;
      if (air > right && air > 0.4 && kip.ground && Math.abs(kip.vx) < 0.1) return kip;
    }
    return null;
  };
  const start = createKip(0.05, FLOOR, 100, 100);
  start.ground = true;
  const open = [start];
  const seen = new Set<string>();
  while (open.length) {
    open.sort((a, b) => a.x - b.x);
    const from = open.pop()!;
    for (const hop of HOPS) {
      if (hop.boost && !canBoost) continue;
      const kip = attempt(from, hop);
      if (!kip) continue;
      if (kip.x + kip.w > target) return true;
      const key = `${Math.round(kip.x * 4)},${Math.round(kip.y)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      open.push({ ...kip, charge: 100 });
    }
  }
  return false;
}

describe('fairness', () => {
  it(`every gap and step in ${SEEDS} courses of ${METRES} m can be crossed`, () => {
    const checked = new Map<string, boolean>();
    let total = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
      for (const crossing of crossings(seed)) {
        const c = shorten(crossing);
        const key = JSON.stringify(c);
        total++;
        if (!checked.has(key)) checked.set(key, canCross(c));
      }
    }
    expect(total).toBeGreaterThan(SEEDS * 100);
    expect([...checked].filter(([, ok]) => !ok).map(([key]) => key)).toEqual([]);
  }, 60_000);
  it('the check itself notices an impossible gap', () => {
    const flat = { crates: [0, 0, 0, 0, 0], rise: 0, ahead: [0, 0, 0] };
    expect(canCross({ ...flat, gap: 3, canBoost: false })).toBe(true);
    expect(canCross({ ...flat, gap: 7, canBoost: false })).toBe(false);
    expect(canCross({ ...flat, gap: 2, rise: 4, canBoost: false })).toBe(false);
  });
  it('gaps wider than a hop only come after the thruster', () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      for (const c of crossings(seed)) if (c.gap > 3) expect(c.canBoost).toBe(true);
    }
  });
  it('chargers keep coming', () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const E = newEndless(seed);
      generate(E, METRES);
      const at = [0, ...E.chargers.map((c) => c.x)];
      for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeLessThan(190);
    }
  });
  it.each([3, 11])(
    'a bot runs %s past every kind of scenery',
    (seed) => {
      const r = playEndless(seed, 1600);
      expect(r.ending).toBeNull();
      expect(r.minCharge).toBeGreaterThan(0);
      expect(r.themes).toEqual(['endless', 'highway', 'dam', 'pass']);
    },
    30_000,
  );
});

describe('scenery', () => {
  it('changes every 500 m and starts over', () => {
    expect([0, 499, 500, 1000, 1500, 1999, 2000].map(zoneAt)).toEqual([
      'endless',
      'endless',
      'highway',
      'dam',
      'pass',
      'pass',
      'endless',
    ]);
  });
  it('never changes in the middle of a platform', () => {
    const E = newEndless(4);
    generate(E, METRES);
    for (let x = 1; x < E.cols.length; x++) {
      if (E.cols[x] && E.cols[x - 1]) expect(E.themes[x]).toBe(E.themes[x - 1]);
    }
  });
});

describe('daily run', () => {
  const day = dayNumber(new Date(2027, 0, 31));
  it('has one course per date', () => {
    expect(day).toBe(20270131);
    expect(dailySeed(day)).toBe(dailySeed(20270131));
    expect(dailySeed(day)).not.toBe(dailySeed(20270130));
  });
  it('is the same course however fast Kip runs', () => {
    const [slow, fast] = [newEndless(9, day), newEndless(9, day)];
    generate(fast, 900);
    fast.unlocked = slow.unlocked = true;
    for (let x = 0; x <= 900; x += 7) generate(slow, x);
    generate(slow, 900);
    const both = Math.min(slow.cols.length, fast.cols.length);
    expect(slow.cols.slice(0, both)).toEqual(fast.cols.slice(0, both));
  });
  const runFor = (game: Game, metres: number, date: number) => {
    game.startEndless(dailySeed(date), date);
    game.endless!.maxX = metres;
    game.pause();
    game.quit();
  };
  it('keeps its own best, and starts fresh the next day', () => {
    const game = new Game(new Controls(), {}, emptySave());
    runFor(game, 300, day);
    runFor(game, 200, day);
    expect(bestFor(game.save, day)).toBe(300);
    runFor(game, 120, day + 1);
    expect(game.save).toMatchObject({ daily: { day: day + 1, best: 120 }, dailyBest: 300, endlessBest: 0 });
    game.startEndless(5);
    game.endless!.maxX = 80;
    game.pause();
    game.quit();
    expect(game.save).toMatchObject({ endlessBest: 80, dailyBest: 300 });
    expect(newStorySave(parseSave(JSON.stringify(game.save)))).toMatchObject({
      endlessBest: 80,
      dailyBest: 300,
      daily: { day: day + 1, best: 120 },
    });
  });
});

it('leaves the notices of the story behind', () => {
  const game = new Game(new Controls());
  game.toast('Back online.', 4);
  game.startEndless(1);
  expect(game.note.t).toBe(0);
});
