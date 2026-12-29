import { describe, expect, it } from 'vitest';
import type { Sound } from '../src/core/audio';
import { Controls, type Action } from '../src/core/input';
import { emptySave, parseSave, type SaveData } from '../src/core/save';
import { CRANE, CRUSHER, DRAIN, LOOP, SEARCH, TUNER } from '../src/core/tuning';
import { Game, type Ending } from '../src/game';
import type { AreaId } from '../src/levels/areas';
import { dropAt, isJammed, magnetAt, slabAt } from '../src/systems/scrapyard';
import { beamAngle, sightAngle } from '../src/systems/searchlight';
import { reception, stationsOf } from '../src/systems/tuner';
import { playStory } from './bot';

function setup(area: AreaId = 'scrapyard', tuner = false, flags: Partial<SaveData['flags']> = {}) {
  const base = emptySave();
  const save: SaveData = {
    ...base,
    area,
    furthest: 'scrapyard',
    checkpoint: { area, x: 3 },
    charge: 90,
    task: 'findSource',
    upgrades: { ...base.upgrades, thruster: true, arm: true, tuner },
    flags: { ...base.flags, ...flags },
  };
  const controls = new Controls();
  const sounds: Sound[] = [];
  const endings: Ending[] = [];
  const game = new Game(controls, { sound: (s) => sounds.push(s), ended: (e) => endings.push(e) }, save);
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += LOOP.step) game.update(LOOP.step);
  };
  const until = (done: () => boolean, limit = 20) => {
    for (let t = 0; t < limit && !done(); t += LOOP.step) game.update(LOOP.step);
    expect(done()).toBe(true);
  };
  const tap = (action: Action) => {
    controls.press(action);
    game.update(LOOP.step);
    controls.release(action);
  };
  const place = (x: number) => Object.assign(game.kip, { x, y: 10 - game.kip.h, vx: 0, vy: 0 });
  const find = (id: string) => game.objs.find((o) => o.id === `${area}.${id}`)!;
  const go = (id: string) => {
    place(find(id).x);
    run(0.05);
  };
  game.continueStory();
  run(0.1);
  return { game, controls, sounds, endings, run, until, tap, place, find, go };
}

describe('bot playthrough of the scrapyard', () => {
  it.each(['act', 'alt', 'none'] as const)('reaches the dam unhurt, answering with %s', (choice) => {
    const save = setup().game.save;
    const r = playStory({ choice, save: { ...save, charge: 50 }, stopAfter: 'scrapyard' });
    expect(r.game.save.area).toBe('dam');
    expect(r.minCharge).toBeGreaterThan(15);
    expect(r.falls).toBe(0);
    expect(r.game.note.text).not.toContain('magnet crane');
    expect(r.game.save.upgrades.tuner).toBe(true);
  });
});

describe('the second signal', () => {
  it('drowns out the first near the end of the highway, once', () => {
    const { game, sounds, run, place } = setup('highway');
    place(game.world.width - 20);
    run(0.1);
    expect(sounds).toContain('bait');
    expect(game.save.flags.kipLog).toEqual(['signalSecond']);
  });
  it('costs a lot to answer, but never the last charge', () => {
    const { game, tap, go } = setup();
    go('O1');
    expect(game.kip.prompt).toBe('lure');
    const { charge } = game.kip;
    tap('act');
    expect(charge - game.kip.charge).toBeCloseTo(DRAIN.lure, 0);
    expect(game.save.flags.resolved).toEqual(['scrapyard.O1#answer']);
    const weak = setup();
    weak.game.kip.charge = 5;
    weak.go('O1');
    weak.tap('act');
    expect(weak.game.kip.charge).toBeGreaterThan(0.9);
  });
  it('can be left alone', () => {
    const { game, tap, go } = setup();
    go('O1');
    const { charge } = game.kip;
    tap('alt');
    expect(game.kip.charge).toBeCloseTo(charge, 0);
    expect(game.save.flags.resolved).toEqual(['scrapyard.O1#leave']);
  });
});

describe('crushers', () => {
  const under = (t: ReturnType<typeof setup>) => {
    const o = t.find('M1');
    t.until(() => slabAt(o, t.game.visit.time).warn);
    t.place(o.x);
    return o;
  };
  it('shut Kip down at once', () => {
    const t = setup();
    under(t);
    t.run(CRUSHER.warn + CRUSHER.slam + 0.1);
    expect(t.game.kip.dead).toBe(true);
    t.run(1);
    expect(t.endings[0].kind).toBe('shutdown');
  });
  it('push Kip out if he only stands at the edge', () => {
    const t = setup();
    const o = under(t);
    t.place(o.x + 0.5 - CRUSHER.half - 0.9);
    t.run(CRUSHER.warn + CRUSHER.slam + 0.1);
    expect(t.game.kip.dead).toBe(false);
    expect(t.game.kip.x + 1).toBeCloseTo(o.x + 0.5 - CRUSHER.half, 1);
  });
  it('stay open long enough to run through', () => {
    expect(CRUSHER.open).toBeGreaterThan((CRUSHER.half * 2 + 2) / 4.5);
  });
});

it('a magnet crane carries Kip back to its south side, for some charge', () => {
  const t = setup();
  const o = t.find('A1');
  t.until(() => magnetAt(o, t.game.visit.time).on);
  const { charge } = t.game.kip;
  t.place(magnetAt(o, t.game.visit.time).x - 0.5);
  t.run(0.1);
  expect(t.game.visit.lift).not.toBeNull();
  t.run(CRANE.liftTime + CRANE.carryTime + 1);
  expect(t.game.visit.lift).toBeNull();
  expect(t.game.kip.x).toBeCloseTo(dropAt(o), 0);
  expect(t.game.kip.ground).toBe(true);
  expect(charge - t.game.kip.charge).toBeCloseTo(DRAIN.crane, 0);
});

describe('the radio tuner', () => {
  it('lies in the yard office, before the first gate, and ends the jamming', () => {
    const { game, tap, go } = setup();
    expect(isJammed(game)).toBe(true);
    go('U1');
    tap('act');
    expect(game.save.upgrades.tuner).toBe(true);
    expect(isJammed(game)).toBe(false);
    expect(parseSave(JSON.stringify(game.save)).upgrades.tuner).toBe(true);
  });
  it('is needed for the locks, and the gate holds until then', () => {
    const { game, controls, run, go } = setup();
    go('Q1');
    expect(game.kip.prompt).toBeNull();
    expect(game.note.text).toContain('jammed');
    controls.press('right');
    run(2);
    expect(game.kip.x + 1).toBeLessThan(69.1);
  });
  it('opens a gate for good on the true signal', () => {
    const { game, controls, sounds, run, until, tap, go, find } = setup('scrapyard', true);
    go('Q1');
    tap('act');
    const at = game.kip.x;
    controls.press('right');
    until(() => reception(game.visit.tuning!).clear > 0.95);
    controls.release('right');
    run(TUNER.hold + 0.1);
    expect(game.visit.tuning).toBeNull();
    expect(game.kip.x).toBe(at);
    expect(sounds).toContain('beepTrue');
    expect(find('Q1').done).toBe(true);
    expect(game.world.get(69, 9)).toBe('.');
    expect(game.world.get(141, 9)).toBe(':');
    expect(setup('scrapyard', true, game.save.flags).game.world.get(69, 9)).toBe('.');
  });
  it('is bitten by the false signal when Kip listens too long, but not when he only passes it', () => {
    const { game, controls, sounds, run, until, tap, go } = setup('scrapyard', true);
    go('Q2');
    tap('act');
    const tuning = game.visit.tuning!;
    const { charge } = game.kip;
    controls.press('right');
    until(() => reception(tuning).clear > 0.9);
    controls.release('right');
    expect(reception(tuning).station!.real).toBe(false);
    run(TUNER.falseHold + 0.2);
    expect(charge - game.kip.charge).toBeCloseTo(DRAIN.beacon, 1);
    expect(sounds).toContain('beepFalse');
    controls.press('left');
    until(() => tuning.dial < stationsOf(tuning.lock)[1].at);
    expect(charge - game.kip.charge).toBeCloseTo(DRAIN.beacon, 1);
    controls.release('left');
    run(TUNER.hold + 0.1);
    expect(game.world.get(141, 9)).toBe('.');
  });
  it('can be put down again', () => {
    const { game, tap, go } = setup('scrapyard', true);
    go('Q1');
    tap('act');
    expect(game.visit.tuning).not.toBeNull();
    tap('alt');
    expect(game.visit.tuning).toBeNull();
  });
});

describe('Rook’s searchlight', () => {
  const hits = (t: ReturnType<typeof setup>) => t.sounds.filter((s) => s === 'zap').length;
  it('drains whoever stands in the open, throws him back, and never takes the last charge', () => {
    const t = setup('metro');
    t.place(80);
    t.game.kip.charge = 6;
    t.until(() => hits(t) === 1);
    expect(t.game.note.text).toContain('claw');
    expect(t.game.kip.charge).toBeGreaterThan(0.5);
    expect(t.game.kip.vx).toBeLessThan(0);
  });
  it('cannot see Kip behind the crates, before them, or right under the lamp', () => {
    const t = setup('metro');
    const rook = t.find('M1');
    for (const x of [71, 76.5, 82.5, 87.8, rook.x - 2.4, rook.x + 1]) {
      t.place(x);
      t.game.kip.charge = 90;
      t.run(2 * (SEARCH.away + SEARCH.sweep));
      expect(hits(t), `at ${x}`).toBe(0);
    }
  });
  it('leaves enough time between two hiding places', () => {
    const t = setup('metro');
    t.place(76.8);
    t.until(() => beamAngle(t.game.visit.search) !== null);
    t.until(() => beamAngle(t.game.visit.search) === null);
    expect(sightAngle(t.game, t.find('M1'))).toBeNull();
    t.controls.press('jump');
    t.controls.press('right');
    t.until(() => t.game.kip.x > 81.5);
    t.controls.releaseAll();
    t.run(SEARCH.away + SEARCH.sweep);
    expect(hits(t)).toBe(0);
  });
  it('goes out for good once Rook is free or stripped', () => {
    const t = setup('metro', false, { resolved: ['metro.M1#free'], rookState: 'freed' });
    t.place(80);
    t.run(12);
    expect(hits(t)).toBe(0);
  });
});
