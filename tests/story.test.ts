import { describe, expect, it } from 'vitest';
import { Controls } from '../src/core/input';
import { emptySave, type SaveData } from '../src/core/save';
import { BATTERY, LOOP } from '../src/core/tuning';
import { Game, type Ending } from '../src/game';
import { LEVELS } from '../src/levels/areas';
import { CHOICE_SUMMARY } from '../src/story/dialogue';
import { collectLogs } from '../src/systems/logs';
import { playAct1 } from './bot';

function setup(area = 'f1_offices') {
  const save: SaveData = {
    ...emptySave(),
    area,
    furthest: 'roof',
    checkpoint: { area, x: 2 },
    task: 'climbRoof',
    charge: 80,
  };
  const endings: Ending[] = [];
  const controls = new Controls();
  const game = new Game(controls, { ended: (e) => endings.push(e) }, save);
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += LOOP.step) game.update(LOOP.step);
  };
  return { game, controls, endings, run };
}

describe('logs', () => {
  it('starts empty', () => expect(collectLogs(emptySave())).toEqual([]));

  it('has a summary for both answers of every robot in the levels', () => {
    for (const level of LEVELS.values()) {
      for (const m of level.markers.filter((o) => 'RK'.includes(o.char))) {
        const act = level.id === 'halden' ? 'carry' : 'strip'; // Pip gives its memory, not its battery
        expect(CHOICE_SUMMARY).toHaveProperty([`${level.id}.${m.name}#${act}`]);
        expect(CHOICE_SUMMARY).toHaveProperty([`${level.id}.${m.name}#leave`]);
      }
    }
  });

  it('lists every Act 1 note, log and choice after a full playthrough', () => {
    const entries = collectLogs(playAct1('act').game.save);
    expect(entries.map((e) => e.kind)).toEqual(['note', 'choice', 'voice', 'log', 'choice']);
    expect(entries.filter((e) => e.kind === 'choice').map((e) => e.text)).toEqual([
      'You stripped the cleaner.',
      'You stripped your old crew.',
    ]);
    const left = collectLogs(playAct1('alt').game.save);
    expect(left.map((e) => e.text)).toEqual(['You left the cleaner whole.', 'You left your crew in peace.']);
  });
});

describe('prompts', () => {
  it('offers the choice next to the cleaner and drops it once answered', () => {
    const { game, controls, run } = setup();
    game.continueStory();
    run(0.1);
    expect(game.kip.prompt).toBeNull();
    game.kip.x = 32;
    run(0.1);
    expect(game.kip.prompt).toBe('cleaner');
    expect(game.visit.target?.id).toBe('f1_offices.R1');
    controls.press('alt');
    run(0.1);
    expect(game.kip.prompt).toBeNull();
    expect(game.visit.target).toBeNull();
  });
  it('fills while E is held at panel 14 and starts again after walking away', () => {
    const { game, controls, run } = setup('roof');
    game.continueStory();
    game.kip.x = 41;
    controls.press('act');
    run(1);
    expect(game.kip.prompt).toBe('clean');
    expect(game.kip.holdE).toBeGreaterThan(0.9);
    game.kip.x = 36;
    run(0.1);
    expect(game.kip.holdE).toBe(0);
  });
});

describe('pause', () => {
  it('freezes everything and drops keys pressed meanwhile', () => {
    const { game, controls, run } = setup();
    game.continueStory();
    run(0.5);
    controls.press('right');
    game.pause();
    const before = JSON.stringify([game.kip, game.msg, game.time]);
    run(2);
    expect(JSON.stringify([game.kip, game.msg, game.time])).toBe(before);
    expect(game.inStory).toBe(true);
    controls.press('jump');
    game.resume();
    expect(controls.pressed('jump')).toBe(false);
    run(0.2);
    expect(game.kip.x).toBeGreaterThan(2);
  });
  it('travels with the charge Kip has now', () => {
    const { game } = setup();
    game.continueStory();
    game.kip.charge = 12;
    game.pause();
    game.travelTo('b1_storage');
    expect(game.mode).toBe('story');
    expect(game.kip.charge).toBe(12);
  });
  it('keeps the distance of an Endless run that is quit', () => {
    const { game, controls, run } = setup();
    game.startEndless(1);
    controls.press('right');
    run(1.5);
    game.pause();
    expect(game.inStory).toBe(false);
    game.quit();
    expect(game.mode).toBe('menu');
    expect(game.save.endlessBest).toBeGreaterThan(5);
  });
});

describe('shutdown', () => {
  it('names the area and reboots with a reboot message', () => {
    const { game, endings, run } = setup();
    game.continueStory();
    game.kip.charge = 0;
    run(1);
    expect(endings[0]).toMatchObject({ kind: 'shutdown', text: expect.stringContaining('F1 · Offices') });
    game.reboot();
    expect(game.note.text).toBe('SYSTEM REBOOT. Battery 30%.');
    expect(game.kip.charge).toBe(BATTERY.rebootCharge);
  });
});
