import { describe, expect, it } from 'vitest';
import { Controls } from '../src/core/input';
import { emptySave, parseSave, type SaveData } from '../src/core/save';
import { BATTERY, DRAIN, LOOP, STORY } from '../src/core/tuning';
import { Game } from '../src/game';
import { AREA_META, AREA_ORDER, LEVELS, type AreaId } from '../src/levels/areas';
import { CHOICE_SUMMARY } from '../src/story/dialogue';
import { collectLogs } from '../src/systems/logs';
import { hasPackage, hasSeedling } from '../src/systems/workers';

const at = (area: string, name: string) => LEVELS.get(area)!.markers.find((m) => m.name === name)!;

function setup(area: AreaId, over: Partial<SaveData> = {}, flags: Partial<SaveData['flags']> = {}) {
  const base = emptySave();
  const save: SaveData = {
    ...base,
    area,
    furthest: 'station',
    checkpoint: { area, x: 3 },
    charge: 80,
    task: 'findSource',
    upgrades: { ...base.upgrades, thruster: true, scanner: true, heatCoil: true },
    ...over,
    flags: { ...base.flags, ...flags },
  };
  const controls = new Controls();
  const game = new Game(controls, {}, save);
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += LOOP.step) game.update(LOOP.step);
  };
  const tap = (action: 'act' | 'alt' | 'scan') => {
    controls.press(action);
    game.update(LOOP.step);
    controls.release(action);
  };
  const go = (name: string) => {
    const m = at(area, name);
    Object.assign(game.kip, { x: m.x, y: m.y + 1 - game.kip.h, vx: 0, vy: 0 });
    run(0.1);
  };
  game.continueStory();
  run(0.1);
  return { game, controls, run, tap, go };
}

it('every robot with a last task has a summary for each answer', () => {
  const answers = {
    caretaker: ['light', 'leave'],
    carrier: ['take', 'leave'],
    janitor: ['help', 'leave'],
    gardener: ['help', 'strip'],
    switch: ['side', 'ahead'],
    gauge: [],
    guard: [],
    sorter: [],
  };
  const met = new Set<string>();
  for (const area of AREA_ORDER)
    for (const [name, job] of Object.entries(AREA_META[area]?.jobs ?? {})) {
      met.add(job);
      for (const a of answers[job]) expect(CHOICE_SUMMARY).toHaveProperty([`${area}.${name}#${a}`]);
    }
  expect([...met].sort()).toEqual(Object.keys(answers).sort());
});

describe('the caretaker', () => {
  it('gets its room lit for some charge, and nothing else', () => {
    const { game, tap, go, run } = setup('downtown');
    go('@1');
    expect(game.kip.prompt).toBe('caretaker');
    const { charge, cap } = game.kip;
    tap('act');
    expect(game.kip.charge).toBeCloseTo(charge - DRAIN.ward, 0);
    expect(game.kip.cap).toBe(cap);
    run(0.1);
    expect(game.kip.prompt).toBeNull();
    expect(game.save.flags.resolved).toEqual(['downtown.@1', 'downtown.@1#light']);
    expect(collectLogs(game.save).map((e) => e.kind)).toEqual(['robot', 'choice']);
    expect(setup('downtown', {}, game.save.flags).game.objs.find((o) => o.kind === 'worker')!.done).toBe(
      true,
    );
  });
  it('is not lit with too little charge', () => {
    const { game, tap, go } = setup('downtown', { charge: 6 });
    go('@1');
    tap('act');
    expect(game.save.flags.resolved).toEqual([]);
    expect(game.kip.charge).toBeGreaterThan(5);
  });
});

it('the park robot is helped by holding E, and can be left', () => {
  const { game, controls, run, go } = setup('highway');
  go('@2');
  const { charge } = game.kip;
  controls.press('act');
  run(STORY.sweepHold / 2);
  expect(game.save.flags.resolved).toEqual([]);
  run(STORY.sweepHold / 2 + 0.1);
  expect(game.save.flags.resolved).toContain('highway.@2#help');
  expect(charge - game.kip.charge).toBeGreaterThan(DRAIN.sweep - 0.1);
  const other = setup('highway');
  other.go('@2');
  other.tap('alt');
  expect(other.game.save.flags.resolved).toContain('highway.@2#leave');
});

describe('the gardener', () => {
  it('gives a seedling for a mended water line, which the cold makes Kip pay for', () => {
    const { game, controls, run, go } = setup('highway');
    go('@3');
    controls.press('act');
    run(STORY.waterHold + 0.1);
    expect(game.save.flags).toMatchObject({ seedling: true, salvageCount: 0 });
    expect(parseSave(JSON.stringify(game.save)).flags.seedling).toBe(true);
    const lost = (seedling: boolean) => {
      const s = setup('halden', {}, { seedling });
      const before = s.game.kip.charge;
      s.run(10);
      return before - s.game.kip.charge;
    };
    expect(lost(true) - lost(false)).toBeCloseTo(10 * DRAIN.seedling, 1);
  });
  it('can be stripped, which counts', () => {
    const { game, tap, go } = setup('highway', { charge: 50 });
    go('@3');
    const { charge } = game.kip;
    tap('alt');
    expect(game.save.flags).toMatchObject({ seedling: false, salvageCount: 1 });
    expect(game.kip.charge).toBeCloseTo(charge + BATTERY.walkerCharge, 0);
  });
  it('is carried until it stands beside Vesper', () => {
    expect(hasSeedling(setup('halden', {}, { seedling: true }).game)).toBe(true);
    const met = { seedling: true, resolved: ['station.Y1'] };
    expect(hasSeedling(setup('station', {}, met).game)).toBe(false);
  });
});

describe('package 104', () => {
  it('goes from the mail robot to Pip, whatever Kip decided about the chip', () => {
    const { game, tap, go } = setup('highway');
    go('@1');
    tap('act');
    expect(hasPackage(game)).toBe(true);
    for (const answer of ['act', 'alt'] as const) {
      const h = setup('halden', {}, structuredClone(game.save.flags));
      h.go('R1');
      expect(h.game.kip.prompt).toBe('pip');
      h.tap(answer);
      h.run(0.1);
      expect(h.game.kip.prompt).toBe('givePackage');
      h.tap('act');
      h.run(0.1);
      expect(h.game.save.flags.packageDelivered).toBe(true);
      expect(h.game.kip.prompt).toBeNull();
      expect(h.game.save.flags.kipLog).toEqual(['packagePending', 'packageDelivered']);
    }
  });
  it('cannot be left with Pip if Kip does not have it', () => {
    const { game, tap, go, run } = setup('halden');
    go('R1');
    tap('act');
    run(0.1);
    expect(game.kip.prompt).toBeNull();
  });
});

describe('the two chargers', () => {
  const powered = (game: Game) =>
    ['C3', 'C4', 'N4'].filter((n) => !game.objs.find((o) => o.id === `highway.${n}`)!.unpowered);
  it.each([
    ['act', 'side', ['C3', 'N4']],
    ['alt', 'ahead', ['C4']],
  ] as const)('only one line can be switched on (%s)', (action, answer, on) => {
    const { game, tap, go } = setup('highway');
    expect(powered(game)).toEqual([]);
    go('@4');
    expect(game.kip.prompt).toBe('switch');
    tap(action);
    expect(powered(game)).toEqual(on);
    expect(game.save.flags.resolved).toEqual([`highway.@4#${answer}`]);
    expect(powered(setup('highway', {}, game.save.flags).game)).toEqual(on);
  });
  it('the photos can only be seen in the light', () => {
    const { game, go, tap } = setup('highway');
    go('N4');
    expect(game.kip.prompt).toBeNull();
    expect(game.note.text).toContain('Too dark');
    go('@4');
    tap('act');
    go('N4');
    expect(game.kip.prompt).toBe('read');
  });
});

it.each([
  ['dam', 'day 1,904'],
  ['scrapyard', 'UNITS'],
  ['halden', 'CHILDREN NOT PRESENT'],
] as const)('the robot in %s only has a status to read', (area, text) => {
  const { game, go, tap } = setup(area);
  go('@1');
  expect(game.kip.prompt).toBe('read');
  tap('act');
  expect(game.msg.text).toContain(text);
  expect(game.save.flags.resolved).toEqual([`${area}.@1`]);
});

it('the cleaner can be scanned without using up the choice', () => {
  const { game, go, tap, run } = setup('f1_offices');
  go('R1');
  tap('scan');
  run(0.1);
  expect(game.msg.text).toContain('CLEAN FLOOR 22');
  expect(setup('f1_offices', {}, game.save.flags).game.objs.find((o) => o.kind === 'cleaner')!.done).toBe(
    false,
  );
});

it('a checkpoint from an older layout goes to the nearest charger', () => {
  const x = (at1: number, area: AreaId) => setup(area, { checkpoint: { area, x: at1 } }).game.kip.x;
  expect(x(106, 'highway')).toBeCloseTo(at('highway', 'C2').x, 0);
  expect(x(128, 'pass')).toBeCloseTo(at('pass', 'C3').x, 0);
  expect(x(3, 'highway')).toBeCloseTo(3, 0);
});
