import { describe, expect, it } from 'vitest';
import type { Sound } from '../src/core/audio';
import { Controls } from '../src/core/input';
import { emptySave, type SaveData } from '../src/core/save';
import { BATTERY, DRAIN, LOOP, STORY } from '../src/core/tuning';
import { Game } from '../src/game';
import { AREA_ORDER, LEVELS } from '../src/levels/areas';
import { collectLogs } from '../src/systems/logs';
import { isFalseWall } from '../src/world/world';
import { playStory } from './bot';

const level = LEVELS.get('dam')!;
const UPPER = 6;
const LOWER = 11;
const find = (id: string) => level.markers.find((m) => m.name === id)!;
const start = (over: Partial<SaveData> = {}, drone = false): SaveData => ({
  ...emptySave(),
  area: 'dam',
  furthest: 'dam',
  checkpoint: { area: 'dam', x: 3 },
  charge: 100,
  capacity: 125,
  task: 'findSource',
  upgrades: { ...emptySave().upgrades, thruster: true, solar: true },
  flags: { ...emptySave().flags, sharedDrone: drone },
  ...over,
});
const withScanner = () => start({ upgrades: { ...start().upgrades, scanner: true } });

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
  const place = (x: number, floor = UPPER) => {
    game.kip.x = x;
    game.kip.y = floor - game.kip.h;
    game.kip.vx = game.kip.vy = 0;
  };
  game.continueStory();
  run(0.1);
  return { game, controls, sounds, run, tap, place };
}

describe('bot playthrough of Hydro dam', () => {
  it.each([
    ['act', false],
    ['alt', false],
    ['act', true],
  ] as const)('reaches the exit with %s (Spark along: %s)', (choice, drone) => {
    const r = playStory({ choice, save: start({}, drone) });
    expect(r.ending?.kind).toBe('act');
    expect(r.minCharge).toBeGreaterThan(20);
    expect(r.wetSeconds).toBe(0);
    expect(r.game.save.task).toBe('dontStop');
    expect(r.game.save.upgrades.scanner).toBe(true);
    expect(r.game.save.upgrades.syncLink).toBe(drone);
    expect(r.game.save.flags.damFixed).toBe(choice === 'act');
  });
  it.each(['act', 'alt'] as const)('plays the whole story so far in one go with %s', (choice) => {
    const r = playStory({ choice, limit: 700 });
    expect(r.ending?.kind).toBe('act');
    expect(r.areas).toEqual(AREA_ORDER.slice(0, r.areas.length));
    expect(r.areas.at(-1)).toBe('dam');
    expect(r.minCharge).toBeGreaterThan(0);
    expect(r.game.save.capacity).toBe(choice === 'act' ? 150 : 125);
    expect(r.game.save.upgrades.syncLink).toBe(choice === 'act');
  });
});

describe('scanner', () => {
  it('does nothing before Kip has it, then toggles and costs 1.5% a second', () => {
    const without = setup();
    without.tap('scan');
    expect(without.game.scanning).toBe(false);

    const { game, sounds, run, tap } = setup(withScanner());
    tap('scan');
    expect(game.scanning).toBe(true);
    const before = game.kip.charge;
    run(2);
    expect(before - game.kip.charge).toBeCloseTo(2 * (DRAIN.scanner + DRAIN.story.idle), 1);
    tap('scan');
    expect(game.scanning).toBe(false);
    expect(sounds).toEqual(expect.arrayContaining(['scanOn', 'scanOff']));
  });
  it('opens a hidden room only while Kip is in it', () => {
    const { game, run, place } = setup();
    expect(game.visit.room.shown).toBe(0);
    place(55);
    run(0.5);
    expect(game.visit.room).toEqual({ from: 52, to: 59, shown: 1 });
    place(45);
    run(0.5);
    expect(game.visit.room.shown).toBe(0);
  });
  it('keeps the turbine room and what is in it behind false walls', () => {
    const { game } = setup();
    for (const id of ['U2', 'C5']) {
      const m = find(id);
      expect(m.y).toBe(LOWER - 1);
      expect(isFalseWall(game.world, m.x, m.y)).toBe(true);
    }
  });
});

describe('the signal', () => {
  it('plays by itself, then changes the task', () => {
    const { game, run, place } = setup();
    place(find('T4').x);
    run(0.1);
    expect(game.voice.line?.id).toBe('VO_SIGNAL_01');
    expect(game.save.task).toBe('dontStop');
    expect(game.task).toBe('findSource');
    run(6);
    expect(game.task).toBe('dontStop');
    expect(game.msg.text).toContain('never a call for rescue');
    const titles = collectLogs(game.save).map((e) => e.title);
    expect(titles[0]).toContain('Signal');
    expect(titles[0]).not.toContain('Vesper');
  });
  it('is kept if the player quits halfway through the line', () => {
    const { game, run, place } = setup();
    place(find('T4').x);
    run(0.5);
    expect(setup(game.save).game.task).toBe('dontStop');
  });
});

describe('gate choice', () => {
  it('takes 10 seconds and 30% charge, and can be done in two goes', () => {
    const { game, controls, run, place } = setup();
    place(find('G1').x);
    run(0.1);
    expect(game.kip.prompt).toBe('gate');
    const before = game.kip.charge;
    controls.press('act');
    run(4);
    controls.release('act');
    run(1);
    expect(game.save.flags.damFixed).toBe(false);
    controls.press('act');
    run(STORY.gateHold - 4 + 0.1);
    expect(game.save.flags.damFixed).toBe(true);
    expect(before - game.kip.charge).toBeCloseTo(DRAIN.gate + 11 * DRAIN.story.idle, 0);
    expect(game.save.flags.resolved).toContain('dam.G1#fix');
  });
  it('does not start without enough charge', () => {
    const { game, controls, run, place } = setup(start({ charge: 25 }));
    place(find('G1').x);
    run(0.1);
    controls.press('act');
    run(1);
    expect(game.msg.text).toContain('Not enough charge');
    expect(game.kip.charge).toBeGreaterThan(24);
  });
  it('can be left alone for good', () => {
    const { game, run, tap, place } = setup();
    place(find('G1').x);
    run(0.1);
    tap('alt');
    run(0.1);
    expect(game.kip.prompt).toBeNull();
    expect(game.save.flags).toMatchObject({ damFixed: false, resolved: ['dam.G1#leave'] });
  });
});

describe('the Sync link', () => {
  it('is fetched by Spark through the vent', () => {
    const { game, run, tap, place } = setup(start({}, true));
    place(find('V1').x);
    run(0.1);
    expect(game.kip.prompt).toBe('sendSpark');
    tap('act');
    run(1);
    expect(game.save.upgrades.syncLink).toBe(false);
    run(STORY.fetchTime);
    expect(game.save.upgrades.syncLink).toBe(true);
    expect(game.kip.prompt).toBeNull();
    expect(setup(game.save).game.objs.find((o) => o.id === 'dam.U2')?.done).toBe(true);
  });
  it('cannot be reached through the vent without Spark', () => {
    const { game, run, tap, place } = setup();
    place(find('V1').x);
    run(0.1);
    tap('act');
    run(5);
    expect(game.kip.prompt).toBeNull();
    expect(game.save.upgrades.syncLink).toBe(false);
  });

  /** Through the tunnel in one direction, hopping whenever Kip stands in water or against a step. */
  function swim(t: ReturnType<typeof setup>, dir: 'left' | 'right', done: () => boolean) {
    const { game, controls } = t;
    controls.press(dir);
    for (let s = 0; s < 40 && !done() && game.mode === 'story'; s += LOOP.step) {
      const stuck = game.kip.y > UPPER && Math.abs(game.kip.vx) < 0.1;
      if (game.kip.ground && (game.wet || stuck)) controls.press('jump');
      game.update(LOOP.step);
      controls.release('jump');
    }
    controls.release(dir);
  }
  const shaft = level.grid[UPPER].indexOf('.');

  it('can be reached through the flooded tunnel with a good battery, and Kip can climb back out', () => {
    const t = setup(start({ charge: 125, checkpoint: { area: 'dam', x: find('C3').x } }));
    const { game, controls, run, tap } = t;
    const before = game.kip.charge;
    swim(t, 'right', () => game.kip.x > find('U2').x - 0.5);
    run(0.3);
    expect(game.kip.charge).toBeGreaterThan(0);
    // What the water took, not counting the battery cell halfway. A perfect run pays this; players pay more.
    expect(before - game.kip.charge + BATTERY.cell).toBeGreaterThan(70);
    expect(game.kip.prompt).toBe('takeSync');
    tap('act');
    expect(game.save.upgrades.syncLink).toBe(true);

    swim(t, 'right', () => game.kip.x > find('C5').x - 0.5);
    run(4);
    expect(game.kip.charge).toBeGreaterThan(120);
    swim(t, 'left', () => game.kip.x < shaft + 1.2);
    run(0.5);
    expect(game.mode).toBe('story');
    controls.press('jump');
    run(0.3);
    controls.release('jump');
    run(0.02);
    controls.press('jump');
    run(0.75);
    controls.press('left');
    run(0.8);
    controls.releaseAll();
    run(0.5);
    expect(game.kip.y + game.kip.h).toBeCloseTo(UPPER, 1);
  });
  it('is too far for a Kip that has just rebooted', () => {
    const t = setup(start({ charge: 30, checkpoint: { area: 'dam', x: find('L1').x } }));
    t.place(shaft + 1, LOWER - 1);
    swim(t, 'right', () => t.game.kip.x > find('U2').x - 0.5);
    expect(t.game.save.upgrades.syncLink).toBe(false);
    expect(t.game.kip.dead).toBe(true);
  });
});
