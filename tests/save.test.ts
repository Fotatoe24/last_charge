import { afterEach, describe, expect, it, vi } from 'vitest';
import { Controls } from '../src/core/input';
import { emptySave, loadSave, parseSave, writeSave, type SaveData } from '../src/core/save';
import { BATTERY, LOOP } from '../src/core/tuning';
import { Game } from '../src/game';
import { AREA_ORDER, hasNewlyReachable, isUnlocked } from '../src/levels/areas';
import { playAct1 } from './bot';

/** A game whose saves go through JSON, like the browser's. */
function boot(json: string | null = null) {
  const disk = { json };
  const controls = new Controls();
  const game = new Game(controls, { save: (s) => (disk.json = JSON.stringify(s)) }, parseSave(json));
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += LOOP.step) game.update(LOOP.step);
  };
  return { game, controls, disk, run };
}
const reached = (furthest: string, over: Partial<SaveData> = {}): SaveData => ({
  ...emptySave(),
  area: furthest,
  furthest,
  checkpoint: { area: furthest, x: 2 },
  task: 'climbRoof',
  charge: 80,
  ...over,
});

afterEach(() => vi.unstubAllGlobals());

describe('save file', () => {
  it('survives a round trip', () => {
    const save = playAct1('act').game.save;
    expect(parseSave(JSON.stringify(save))).toEqual(save);
  });
  it('falls back to a new game when damaged', () => {
    for (const bad of [null, '', '{oops', '[]', '{"version":2}']) expect(parseSave(bad)).toEqual(emptySave());
    const patched = parseSave('{"version":1,"charge":"lots","capacity":-5,"flags":{"resolved":["a",3]}}');
    expect(patched).toMatchObject({ charge: BATTERY.storyStart, capacity: 100, flags: { resolved: ['a'] } });
  });
  it('still works when storage throws, and picks up the old Endless best', () => {
    expect(loadSave()).toEqual(emptySave()); // Node has no localStorage at all
    expect(() => writeSave(emptySave())).not.toThrow();
    vi.stubGlobal('localStorage', { getItem: (k: string) => (k === 'lastcharge.best' ? '321' : null) });
    expect(loadSave().endlessBest).toBe(321);
  });
});

describe('continuing a story', () => {
  it('has nothing to continue on a first visit', () => {
    expect(boot().game.hasStory).toBe(false);
  });
  it('resumes at the last charger with the charge gained there', () => {
    const a = boot();
    a.game.startStory();
    a.controls.press('right');
    a.run(1.1);
    a.controls.release('right');
    a.run(3);
    a.controls.press('right');
    a.run(0.7);
    expect(a.game.kip.x).toBeGreaterThan(11);

    const b = boot(a.disk.json);
    expect(b.game.hasStory).toBe(true);
    b.game.continueStory();
    expect(b.game.save.area).toBe('b1_storage');
    expect(b.game.kip.x).toBe(8);
    expect(b.game.kip.charge).toBeGreaterThan(95);
    expect(b.game.task).toBe('climbStairs');
    b.run(0.5);
    expect(b.game.note.text).toMatch(/^Back online/);
  });
  it('keeps a choice made after the last charger, even through a shutdown', () => {
    const a = boot(JSON.stringify(reached('f1_offices')));
    a.game.continueStory();
    a.game.kip.x = 32;
    a.controls.press('act');
    a.run(0.1);
    expect(a.game.kip.cap).toBe(125);
    a.game.kip.charge = 0;
    a.run(1);
    a.game.reboot();
    const b = boot(a.disk.json);
    b.game.continueStory();
    for (const { game } of [a, b]) {
      expect(game.kip).toMatchObject({ cap: 125, charge: BATTERY.rebootCharge });
      expect(game.objs.find((o) => o.kind === 'cleaner')).toMatchObject({ done: true, stripped: true });
      expect(game.save.flags.salvageCount).toBe(1);
    }
  });
  it('starts over without losing endings or the Endless best', () => {
    const { game } = boot(JSON.stringify(reached('roof', { endingsSeen: ['garden'], endlessBest: 400 })));
    game.startStory();
    expect(game.save).toMatchObject({ furthest: 'b1_storage', endingsSeen: ['garden'], endlessBest: 400 });
    expect(game.kip.charge).toBe(BATTERY.storyStart);
  });
});

describe('falling', () => {
  it('costs 3% and returns Kip to the ledge he left', () => {
    const { game, controls, run } = boot(JSON.stringify(reached('f2_break')));
    game.continueStory();
    controls.press('right');
    let before = 0;
    while (!game.note.text.startsWith('Kip fell')) {
      before = game.kip.charge;
      game.update(LOOP.step);
    }
    controls.release('right');
    expect(before - game.kip.charge).toBeCloseTo(3, 1);
    run(0.5);
    expect(game.kip.ground).toBe(true);
    expect(game.kip.x).toBeGreaterThan(10);
    expect(game.kip.x + game.kip.w).toBeLessThan(13);
  });
});

describe('map', () => {
  it('unlocks areas up to the furthest one', () => {
    const save = reached('f2_break');
    expect(AREA_ORDER.filter((id) => isUnlocked(save, id))).toEqual(['b1_storage', 'f1_offices', 'f2_break']);
    const { game } = boot(JSON.stringify(save));
    game.travelTo('roof');
    expect(game.mode).toBe('menu');
  });
  it('goes back without losing progress or the task', () => {
    const { game } = boot(JSON.stringify(reached('roof', { task: 'findSource' })));
    game.travelTo('b1_storage');
    expect(game.save).toMatchObject({ area: 'b1_storage', furthest: 'roof', task: 'findSource', charge: 80 });
  });
  it('marks the sealed room once Kip has the thruster', () => {
    const save = reached('roof');
    expect(hasNewlyReachable(save, 'f3_server')).toBe(false);
    save.upgrades.thruster = true;
    expect(AREA_ORDER.filter((id) => hasNewlyReachable(save, id))).toEqual(['f3_server']);
    save.flags.resolved.push('f3_server.Z1');
    expect(hasNewlyReachable(save, 'f3_server')).toBe(false);
  });
});
