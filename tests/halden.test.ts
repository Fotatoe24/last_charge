import { describe, expect, it } from 'vitest';
import type { Sound } from '../src/core/audio';
import { Controls } from '../src/core/input';
import { emptySave, parseSave, type SaveData } from '../src/core/save';
import { DRAIN, LOOP, RIDE } from '../src/core/tuning';
import { Game } from '../src/game';
import { AREA_META, LEVELS } from '../src/levels/areas';
import { choicesSummary, TEXT } from '../src/story/dialogue';
import { COUNTED_LOGS } from '../src/story/voice';
import { collectLogs } from '../src/systems/logs';
import { playStory } from './bot';

const level = LEVELS.get('halden')!;
const find = (name: string) => level.markers.find((m) => m.name === name)!;

const start = (over: Partial<SaveData> = {}, flags: Partial<SaveData['flags']> = {}): SaveData => {
  const base = emptySave();
  return {
    ...base,
    area: 'halden',
    furthest: 'halden',
    checkpoint: { area: 'halden', x: 3 },
    charge: 80,
    capacity: 125,
    task: 'dontStop',
    upgrades: { ...base.upgrades, thruster: true, solar: true, arm: true, heatCoil: true },
    ...over,
    flags: { ...base.flags, ...flags },
  };
};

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
  const goTo = (name: string) => {
    game.kip.x = find(name).x;
    game.kip.y = 10 - game.kip.h;
    game.kip.vx = game.kip.vy = 0;
    run(0.1);
  };
  game.continueStory();
  run(0.1);
  return { game, controls, sounds, run, tap, goTo };
}

describe('bot playthrough of Port Halden', () => {
  it.each(['act', 'alt'] as const)('reaches the station with %s', (choice) => {
    const r = playStory({ choice, save: start(), stopAfter: 'halden' });
    expect(r.game.save.area).toBe('station');
    expect(r.minCharge).toBeGreaterThan(10);
    expect(r.falls).toBe(0);
    expect(r.wetSeconds).toBe(0);
    expect(r.game.save.flags.pipCarried).toBe(choice === 'act');
  });
  it('can be finished after a reboot at every charger', () => {
    for (const { x } of level.markers.filter((m) => m.char === 'C')) {
      const save = start({ charge: 30, checkpoint: { area: 'halden', x } });
      expect(playStory({ choice: 'act', save, stopAfter: 'halden' }).game.save.area).toBe('station');
    }
  });
});

describe("Nell's recorder", () => {
  it('plays one message per press, in order, for free, and then again', () => {
    const { game, run, tap, goTo } = setup();
    goTo('T1');
    const before = game.kip.charge;
    const heard: string[] = [];
    for (let i = 0; i < 4; i++) {
      expect(game.kip.prompt).toBe('recorder');
      tap('act');
      heard.push(game.voice.line!.id);
      run(0.1);
      expect(game.kip.prompt).toBeNull(); // not while a message plays
      game.voice.skip();
      run(0.1);
    }
    expect(heard).toEqual(['VO_NELL_01', 'VO_NELL_02', 'VO_NELL_03', 'VO_NELL_01']);
    expect(before - game.kip.charge).toBeLessThan(1);
  });
  it('shows up in the Logs, but not among the ten counted ones', () => {
    const { game, tap, goTo } = setup();
    goTo('T1');
    tap('act');
    expect(collectLogs(game.save).map((l) => l.title)).toEqual(['Voice log · Nell · Port Halden']);
    expect(COUNTED_LOGS.some((id) => id.startsWith('VO_NELL'))).toBe(false);
  });
});

describe('Pip', () => {
  it('gives its chip to Kip, which then costs a little all the time', () => {
    const { game, run, tap, goTo } = setup();
    const idle = () => {
      const before = game.kip.charge;
      run(4);
      return before - game.kip.charge;
    };
    goTo('R1');
    const without = idle();
    expect(game.kip.prompt).toBe('pip');
    tap('act');
    expect(game.save.flags).toMatchObject({ pipCarried: true, salvageCount: 0 });
    expect(idle() - without).toBeCloseTo(DRAIN.chip * 4, 1);
    const later = setup({ ...game.save, area: 'station', checkpoint: { area: 'station', x: 3 } });
    const before = later.game.kip.charge;
    later.run(4);
    expect(before - later.game.kip.charge).toBeCloseTo((DRAIN.story.idle + DRAIN.chip) * 4, 1);
  });
  it('can be left waiting', () => {
    const { game, run, tap, goTo } = setup();
    goTo('R1');
    tap('alt');
    run(0.1);
    expect(game.save.flags).toMatchObject({ pipCarried: false, resolved: ['halden.R1#leave'] });
    expect(game.kip.prompt).toBeNull();
    expect(choicesSummary(game.save.flags, 10)).toContain('You left Pip waiting.');
  });
});

describe('the cable car', () => {
  it('takes 5% charge and carries Kip up to the station', () => {
    const { game, run, tap, goTo } = setup();
    goTo('E1');
    expect(game.kip.prompt).toBe('cableCar');
    const before = game.kip.charge;
    tap('act');
    run(RIDE.length / 2);
    expect(game.save.area).toBe('halden');
    expect(game.kip.y).toBeLessThan(7);
    run(RIDE.length / 2 + 0.1);
    expect(game.save.area).toBe('station');
    expect(before - game.kip.charge).toBeGreaterThan(DRAIN.cableCar);
    expect(before - game.kip.charge).toBeLessThan(DRAIN.cableCar + 0.5);
  });
  it('can be skipped, and does not start on an empty battery', () => {
    const { game, run, tap, goTo } = setup();
    goTo('E1');
    game.kip.charge = 4;
    tap('act');
    expect(game.visit.ride).toBeNull();
    expect(game.note.text).toContain('Not enough charge');
    game.kip.charge = 50;
    tap('act');
    run(1);
    tap('act');
    run(RIDE.fade + 0.1);
    expect(game.save.area).toBe('station');
  });
  it('does not let Kip walk past it', () => {
    const { game, controls, run, goTo } = setup();
    goTo('E1');
    controls.press('right');
    run(3);
    expect(game.save.area).toBe('halden');
    expect(game.kip.x).toBeLessThan(find('E1').x + 2);
  });
});

it("Nell's drawings line the whole road", () => {
  const drawn = Object.entries(AREA_META).filter(([, m]) => Object.values(m.looks ?? {}).includes('chalk'));
  expect(drawn.map(([area]) => area)).toEqual(['metro', 'highway', 'dam', 'relay', 'pass', 'halden']);
  for (const [, m] of drawn) {
    const marker = Object.keys(m.looks!).find((k) => m.looks![k] === 'chalk')!;
    expect(TEXT[m.texts![marker]].toLowerCase()).toContain('chalk');
  }
});

it('reads saves from before Port Halden', () => {
  expect(parseSave('{"version":1,"area":"station"}').flags.pipCarried).toBe(false);
});
