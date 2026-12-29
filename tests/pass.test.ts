import { describe, expect, it } from 'vitest';
import type { Sound } from '../src/core/audio';
import { Controls } from '../src/core/input';
import { emptySave, type SaveData } from '../src/core/save';
import { BATTERY, DRAIN, LOOP } from '../src/core/tuning';
import { subtitleTime } from '../src/core/voice';
import { Game } from '../src/game';
import { LEVELS } from '../src/levels/areas';
import { voiceLine } from '../src/story/voice';
import { collectLogs } from '../src/systems/logs';
import { playStory } from './bot';

const level = LEVELS.get('pass')!;
const find = (id: string) => level.markers.find((m) => m.name === id)!;
const start = (heatCoil = false, over: Partial<SaveData> = {}): SaveData => ({
  ...emptySave(),
  area: 'pass',
  furthest: 'pass',
  checkpoint: { area: 'pass', x: 3 },
  charge: 100,
  capacity: 125,
  task: 'dontStop',
  upgrades: {
    thruster: true,
    solar: true,
    scanner: true,
    heatCoil,
    syncLink: false,
    arm: true,
    booster: true,
    tuner: true,
    overload: true,
  },
  ...over,
});

function setup(save = start()) {
  const controls = new Controls();
  const sounds: Sound[] = [];
  const game = new Game(controls, { sound: (s) => sounds.push(s) }, save);
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += LOOP.step) game.update(LOOP.step);
  };
  const tap = (action: 'act' | 'alt' | 'scan') => {
    controls.press(action);
    game.update(LOOP.step);
    controls.release(action);
  };
  const place = (x: number, floor?: number) => {
    const ground = level.grid.findIndex((row, y) => y > 4 && '#^'.includes(row[x]));
    game.kip.x = x;
    game.kip.y = (floor ?? ground) - game.kip.h;
    game.kip.vx = game.kip.vy = 0;
  };
  const drainOver = (seconds: number) => {
    const before = game.kip.charge;
    run(seconds);
    return before - game.kip.charge;
  };
  game.continueStory();
  run(0.1);
  return { game, controls, sounds, run, tap, place, drainOver };
}

describe('bot playthrough of the frozen pass', () => {
  it.each(['act', 'alt'] as const)('reaches the exit with %s', (choice) => {
    const r = playStory({ choice, save: start(), stopAfter: 'pass' });
    expect(r.game.save.area).toBe('halden');
    expect(r.minCharge).toBeGreaterThan(10);
    expect(r.falls).toBe(0);
    expect(r.game.save.upgrades.heatCoil).toBe(true);
    expect(r.game.save.flags).toMatchObject({
      salvageCount: choice === 'act' ? 6 : 0,
      tookRadio: choice === 'act',
    });
  });
});

describe('cold', () => {
  it('doubles every drain', () => {
    const { game, controls, run, drainOver, place } = setup();
    expect(drainOver(2)).toBeCloseTo(2 * 2 * DRAIN.story.idle, 1);
    place(5);
    run(0.1);
    const before = game.kip.charge;
    controls.press('jump');
    run(0.1);
    expect(before - game.kip.charge).toBeGreaterThan(2 * DRAIN.hop);
  });
  it('stops in a warm vent, and for good with the heat coil', () => {
    const vent = level.grid[8].indexOf('w');
    const cold = setup();
    cold.place(vent + 1);
    cold.run(0.1);
    expect(cold.drainOver(2)).toBeCloseTo(2 * DRAIN.story.idle, 1);
    expect(setup(start(true)).drainOver(2)).toBeCloseTo(2 * DRAIN.story.idle, 1);
  });
  it('ends the moment Kip puts the heat coil on', () => {
    const { game, sounds, run, tap, place } = setup();
    place(find('U1').x);
    run(0.1);
    expect(game.kip).toMatchObject({ prompt: 'takeHeatCoil', strain: 2 });
    tap('act');
    run(0.1);
    expect(game.kip.strain).toBe(1);
    expect(sounds).toContain('upgrade');
    expect(setup(game.save).game.kip.strain).toBe(1);
  });
  it('does not follow Kip out of the pass', () => {
    const { game } = setup();
    expect(game.kip.strain).toBe(2);
    game.travelTo('dam');
    game.update(LOOP.step);
    expect(game.kip.strain).toBe(1);
  });
});

it('ice makes Kip slide', () => {
  const slide = (x: number) => {
    const { game, controls, run, place } = setup();
    place(x);
    run(0.1);
    game.kip.vx = 4;
    controls.releaseAll();
    run(0.4);
    return game.kip.x - x;
  };
  expect(slide(level.grid[9].indexOf('^'))).toBeGreaterThan(2 * slide(9));
});

describe('the walkers', () => {
  it('show their last task to the scanner, and keep it in the logs', () => {
    const { game, run, tap, place } = setup();
    place(find('W1').x - 1);
    run(0.2);
    expect(collectLogs(game.save)).toHaveLength(0);
    tap('scan');
    run(0.1);
    expect(game.msg.text).toContain('Deliver medicine');
    expect(collectLogs(game.save)[0]).toMatchObject({ kind: 'walker' });
    expect(game.kip.prompt).toBe('overWake'); // nothing to take, but Kip could wake it
  });
  it('can be stripped, twice at most, also after a scan and a reload', () => {
    expect(level.markers.filter((m) => m.char === 'W').length).toBeGreaterThan(4);
    const first = setup();
    first.place(find('W3').x);
    first.tap('scan');
    first.run(0.1);
    const { game, run, tap, place } = setup(first.game.save);
    place(find('W3').x);
    run(0.1);
    expect(game.kip.prompt).toBe('walker');
    game.kip.charge = 50;
    tap('act');
    expect(game.kip.charge).toBeCloseTo(50 + BATTERY.walkerCharge, 0);
    expect(game.save.flags.salvageCount).toBe(1);
    run(0.1);
    expect(game.kip.prompt).toBeNull();
    const charged = game.objs.filter((o) => o.kind === 'walker' && o.charged);
    expect(charged).toHaveLength(2);
  });
});

describe('the radio walker', () => {
  it('keeps calling until its radio is taken', () => {
    const { game, sounds, run, tap, place } = setup();
    const x = find('O1').x;
    place(x);
    run(0.1);
    expect(sounds).toContain('pingFaint');
    tap('act');
    expect(game.save.flags.tookRadio).toBe(true);
    expect(game.save.flags.resolved).toContain('pass.O1#take');
    sounds.length = 0;
    run(8);
    expect(sounds).not.toContain('pingFaint');
  });
  it('goes on calling when Kip leaves it', () => {
    const { game, sounds, run, tap, place } = setup();
    place(find('O1').x);
    run(0.1);
    tap('alt');
    sounds.length = 0;
    run(8);
    expect(sounds).toContain('pingFaint');
    expect(game.save.flags).toMatchObject({ tookRadio: false, resolved: ['pass.O1#leave'] });
    expect(game.kip.prompt).toBeNull();
  });
});

describe('the old crew', () => {
  const meet = (over: Partial<SaveData> = {}) => {
    const s = setup(start(true, over));
    s.place(find('K1').x - 1);
    s.run(0.1);
    return s;
  };
  it('brings the memory back first, for free, and then asks', () => {
    const { game, controls, run } = meet();
    expect(game.visit.memory).not.toBeNull();
    const { x, charge } = game.kip;
    controls.press('right');
    run(4);
    expect(game.kip).toMatchObject({ x, charge, prompt: null });
    controls.releaseAll();
    run(5);
    expect(game.visit.memory).toBeNull();
    expect(game.kip.prompt).toBe('crew');
    expect(game.save.flags.kipLog).toEqual(['crewFound', 'memoryRestored', 'crewStatus']);
    expect(setup(game.save).game.objs.find((o) => o.kind === 'crew')!.done).toBe(false);
  });
  it('can be skipped without losing a line, and is not shown twice', () => {
    const { game, run, tap } = meet();
    run(1);
    tap('act');
    run(0.1);
    expect(game.save.flags.kipLog).toHaveLength(3);
    const again = setup(game.save);
    again.place(find('K1').x - 1);
    again.run(0.1);
    expect(again.game.visit.memory).toBeNull();
    expect(again.game.kip.prompt).toBe('crew');
  });
  it.each([
    ['act', 'stripped', 4, BATTERY.crewCharge],
    ['alt', 'tags', 0, 0],
  ] as const)('is stripped or named (%s)', (action, crewState, salvageCount, gain) => {
    const { game, run, tap } = meet();
    run(10);
    game.kip.charge = 40;
    tap(action);
    expect(game.save.flags).toMatchObject({ crewState, salvageCount });
    expect(game.kip.charge).toBeCloseTo(40 + gain, 0);
    run(0.1);
    expect(game.kip.prompt).toBeNull();
    expect(game.save.flags.resolved).toContain(`pass.K1#${action === 'act' ? 'strip' : 'tags'}`);
  });
  it('makes Kip read dead robots by what he has taken', () => {
    const read = (salvageCount: number) => {
      const s = setup(start(true, { flags: { ...emptySave().flags, salvageCount } }));
      s.place(find('W1').x - 1);
      s.tap('scan');
      s.run(0.1);
      return s.game.save.flags.kipLog;
    };
    expect(read(1)).toEqual(['unitUnfinished']);
    expect(read(3)).toEqual(['unitUsable']);
  });
});

it('shows the station through the blizzard once', () => {
  const { game, run, place } = setup(start(true));
  place(138);
  run(0.1);
  expect(game.msg.text).toContain('one small light');
  game.say('', 0);
  run(0.5);
  expect(game.msg.text).toBe('');
});

it('gives long lines without a recording more time', () => {
  expect(subtitleTime(voiceLine('VO_ARCEO_02'))).toBe(10);
  expect(subtitleTime(voiceLine('VO_SIGNAL_01'))).toBeGreaterThan(6);
  expect(subtitleTime(voiceLine('SYS_FULL'))).toBe(5);
});
