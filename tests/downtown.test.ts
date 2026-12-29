import { describe, expect, it } from 'vitest';
import type { Sound } from '../src/core/audio';
import { Controls } from '../src/core/input';
import { emptySave, type SaveData } from '../src/core/save';
import { DRAIN, LOOP } from '../src/core/tuning';
import { Game } from '../src/game';
import { hasNewlyReachable, LEVELS } from '../src/levels/areas';
import { playStory } from './bot';

const start = (over: Partial<SaveData> = {}): SaveData => ({
  ...emptySave(),
  area: 'downtown',
  furthest: 'downtown',
  checkpoint: { area: 'downtown', x: 3 },
  charge: 80,
  task: 'findSource',
  ...over,
});

function setup(save = start()) {
  const controls = new Controls();
  const sounds: Sound[] = [];
  const game = new Game(controls, { sound: (s) => sounds.push(s) }, save);
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += LOOP.step) game.update(LOOP.step);
  };
  const tap = (action: 'act' | 'alt') => {
    controls.press(action);
    game.update(LOOP.step);
    controls.release(action);
  };
  game.continueStory();
  run(0.1);
  const place = (x: number, floor: number) => {
    game.kip.x = x;
    game.kip.y = floor - game.kip.h;
    game.kip.vy = 0;
  };
  return { game, controls, sounds, run, tap, place };
}

describe('bot playthrough of Flooded downtown', () => {
  it.each(['act', 'alt'] as const)('reaches the exit dry, answering with %s', (choice) => {
    const r = playStory({ choice, save: start(), stopAfter: 'downtown' });
    expect(r.game.save.area).toBe('metro');
    expect(r.minCharge).toBeGreaterThan(10);
    expect(r.wetSeconds).toBe(0);
    expect(r.game.save.upgrades.thruster).toBe(true);
    expect(r.game.save.flags.sharedDrone).toBe(choice === 'act');
  });
  it('cannot leave without the thruster', () => {
    const level = LEVELS.get('downtown')!;
    const row = level.grid[10];
    expect(/_+/.exec(row)?.[0]).toHaveLength(2);
    expect([...row.matchAll(/_+/g)].map((m) => m[0].length)).toEqual([2, 6]);
    const { game, controls, run, place } = setup();
    place(119, 10);
    controls.press('right');
    while (game.kip.x < 124.5) game.update(LOOP.step);
    controls.press('jump');
    run(0.6);
    controls.release('right');
    run(1.5);
    expect(game.note.text).toContain('Too wide to hop');
    expect(game.kip.x).toBeLessThan(125);
  });
});

describe('water', () => {
  it('drains 10% a second and stops when Kip gets out', () => {
    const { game, sounds, run, place } = setup();
    place(14.8, 11);
    const before = game.kip.charge;
    run(1);
    expect(before - game.kip.charge).toBeCloseTo(DRAIN.water + DRAIN.story.idle, 0);
    expect(sounds).toContain('splash');
    expect(game.note.text).toContain('drains 10%');
    place(18, 10);
    const dry = game.kip.charge;
    run(1);
    expect(dry - game.kip.charge).toBeLessThan(0.5);
  });
  it('shorts the charger that stands in it', () => {
    const { game, run, place } = setup();
    const wet = game.objs.find((o) => o.kind === 'charger' && o.wet)!;
    expect(wet.id).toBe('downtown.C1');
    place(wet.x, 11);
    const before = game.kip.charge;
    run(0.5);
    expect(game.kip.charge).toBeLessThan(before);
    expect(game.save.checkpoint.x).toBe(3);
    expect(game.note.text).toContain('Shorted out');
  });
  it('always leaves a way out without the thruster', () => {
    const { grid } = LEVELS.get('downtown')!;
    const solid = (x: number, y: number) => '#=bdc^'.includes(grid[y][x]);
    // From the bottom (row 11) Kip can climb two tiles, so one side of every pool has to be that low.
    for (const pool of grid[10].matchAll(/[~c]+/g)) {
      const [left, right] = [pool.index - 1, pool.index + pool[0].length];
      const low = (x: number) => !solid(x, 8);
      expect(low(left) || low(right), `pool at ${pool.index}`).toBe(true);
    }
  });
});

describe('Spark', () => {
  it('joins for 10% charge and is still there after a reload', () => {
    const { game, sounds, run, tap, place } = setup();
    place(85, 7);
    run(0.1);
    expect(game.kip.prompt).toBe('spark');
    const before = game.kip.charge;
    tap('act');
    expect(before - game.kip.charge).toBeCloseTo(10, 1);
    expect(sounds).toContain('chirpHappy');
    expect(game.spark).not.toBeNull();
    run(2);
    expect(Math.hypot(game.spark!.x - game.kip.x, game.spark!.y - game.kip.y)).toBeLessThan(3.5);
    expect(setup(game.save).game.spark).not.toBeNull();
  });
  it('is not freed when Kip has too little charge, and the choice stays open', () => {
    const { game, run, tap, place } = setup(start({ charge: 9 }));
    place(85, 7);
    run(0.1);
    tap('act');
    expect(game.save.flags.sharedDrone).toBe(false);
    expect(game.note.text).toContain('Not enough charge');
    run(0.1);
    expect(game.kip.prompt).toBe('spark');
    tap('alt');
    expect(game.save.flags.resolved).toEqual(['downtown.D1#leave']);
  });
  it('chirps near something worth finding', () => {
    const save = start();
    save.flags.sharedDrone = true;
    const { game, sounds, run, place } = setup(save);
    run(3);
    expect(sounds).not.toContain('chirp');
    place(80, 7);
    run(0.3);
    expect(sounds).toContain('chirp');
    expect(game.spark!.excitedT).toBeGreaterThan(0);
  });
});

describe('pickups', () => {
  it('gives a battery cell once', () => {
    const { game, run, place } = setup();
    place(82, 6.2);
    const before = game.kip.charge;
    run(0.05);
    expect(game.kip.charge).toBeCloseTo(before + 14, 0);
    expect(setup(game.save).game.objs.find((o) => o.id === 'downtown.+1')?.done).toBe(true);
  });
  it('gives the thruster, which marks F3 on the map', () => {
    const { game, sounds, run, tap, place } = setup();
    place(111, 10);
    run(0.1);
    tap('act');
    expect(game.save.upgrades.thruster).toBe(true);
    expect(sounds).toContain('upgrade');
    expect(game.msg.text).toContain('Burns 14% a second');
    expect(hasNewlyReachable(game.save, 'f3_server')).toBe(true);
  });
});
