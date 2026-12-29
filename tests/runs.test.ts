import { describe, expect, it } from 'vitest';
import { debugDefaults, debugSave } from '../src/core/debug';
import { Controls, type Action } from '../src/core/input';
import { emptySave, newStorySave, parseSave } from '../src/core/save';
import { DRAIN, LOOP, STORY } from '../src/core/tuning';
import { Game, type Ending } from '../src/game';
import { LEVELS, type AreaId } from '../src/levels/areas';
import { hasHardRuns, winRun } from '../src/systems/runs';
import { BROKEN } from '../src/world/grid';

function setup(area: AreaId, run: string) {
  const options = { ...debugDefaults(), run, damFixed: false };
  const controls = new Controls();
  let ending: Ending | null = null;
  const written: string[] = [];
  const game = new Game(
    controls,
    { ended: (e) => (ending = e), save: (s) => written.push(JSON.stringify(s)) },
    debugSave(emptySave(), area, options),
  );
  const step = (seconds: number) => {
    for (let t = 0; t < seconds; t += LOOP.step) game.update(LOOP.step);
  };
  const go = (name: string) => {
    const m = LEVELS.get(area)!.markers.find((o) => o.name === name)!;
    game.kip.x = m.x;
    game.kip.y = m.y + 1 - game.kip.h;
    step(0.1);
  };
  const tap = (action: Action) => {
    controls.press(action);
    game.update(LOOP.step);
    controls.release(action);
    step(0.05);
  };
  game.continueStory();
  return { game, controls, step, go, tap, written, ending: () => ending };
}

it('open after the first ending, and a won one is remembered', () => {
  const save = emptySave();
  expect(hasHardRuns(save)).toBe(false);
  save.endingsSeen = ['answers'];
  expect(hasHardRuns(save)).toBe(false);
  save.endingsSeen.push('garden');
  expect(hasHardRuns(save)).toBe(true);
  save.run = 'grid';
  winRun(save);
  winRun(save);
  expect(save.runsWon).toEqual(['grid']);
  expect(newStorySave(save)).toMatchObject({ run: '', runsWon: ['grid'] });
  expect(newStorySave(save, 'clean').run).toBe('clean');
  expect(parseSave(JSON.stringify({ ...save, run: 'easy' })).run).toBe('');
  expect(parseSave(JSON.stringify(save)).run).toBe('grid');
});

it('starts the chosen run after the opening', () => {
  const game = new Game(new Controls());
  game.newStory('grid');
  game.skipIntro();
  expect(game.save.run).toBe('grid');
  game.newStory();
  game.skipIntro();
  expect(game.save.run).toBe('');
});

describe('clean hands', () => {
  it.each([
    ['f1_offices', 'R1', 'act'],
    ['pass', 'W3', 'act'],
    ['pass', 'K1', 'act'],
    ['metro', 'M1', 'alt'],
    ['highway', '@3', 'alt'],
  ] as const)('refuses to strip in %s (%s)', (area, name, key) => {
    const { game, go, tap, step } = setup(area, 'clean');
    go(name);
    step(10);
    go(name);
    const { cap, prompt } = game.kip;
    expect(prompt).not.toBeNull();
    tap(key);
    expect(game.save.flags.salvageCount).toBe(0);
    expect(game.kip.cap).toBe(cap);
    expect(game.kip.prompt).toBe(prompt); // the kinder answer is still open
  });
});

describe('no shutdowns', () => {
  it('ends the run at 0%, at once and for good, but not the story', () => {
    const { game, step, written, ending } = setup('downtown', 'steady');
    game.kip.charge = 0;
    game.update(LOOP.step);
    const saved = parseSave(written.at(-1)!);
    expect(saved.run).toBe('');
    expect(saved.charge).toBeGreaterThan(0);
    step(2);
    expect(ending()!.text).toContain('hard run is lost');
    game.reboot();
    expect(game.mode).toBe('story');
    expect(game.save.run).toBe('');
  });
  it('leaves other runs alone', () => {
    const { game } = setup('downtown', 'grid');
    game.kip.charge = 0;
    game.update(LOOP.step);
    expect(game.save.run).toBe('grid');
  });
});

describe('broken grid', () => {
  it('kills every other charger, never the first one or one in the station', () => {
    expect(BROKEN.size).toBeGreaterThan(9);
    expect(BROKEN.has('b1_storage.C1')).toBe(false);
    expect([...BROKEN].some((id) => id.startsWith('station'))).toBe(false);
  });
  it('lets Kip mend one with his own charge', () => {
    const { game, controls, step, go } = setup('dam', 'grid');
    const id = [...BROKEN].find((b) => b.startsWith('dam'))!;
    const charger = () => game.objs.find((o) => o.id === id)!;
    expect(charger().unpowered).toBe(true);
    go(id.split('.')[1]);
    expect(game.kip.prompt).toBe('fixCharger');
    game.kip.charge = DRAIN.fixCharger - 1;
    controls.press('act');
    step(1);
    expect(game.note.text).toContain('15%');
    controls.releaseAll();
    game.kip.charge = 40;
    controls.press('act');
    step(STORY.fixHold - 0.1);
    expect(game.kip.charge).toBeLessThan(40 - DRAIN.fixCharger + 2);
    step(0.3);
    controls.releaseAll();
    expect(charger().unpowered).toBe(false);
    step(2);
    expect(game.kip.charge).toBeGreaterThan(90);
    game.continueStory();
    expect(charger().unpowered).toBe(false);
  });
  it('changes nothing in a normal story', () => {
    expect(setup('dam', '').game.objs.some((o) => o.broken)).toBe(false);
  });
});
