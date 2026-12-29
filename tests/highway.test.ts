import { describe, expect, it } from 'vitest';
import type { Sound } from '../src/core/audio';
import { Controls } from '../src/core/input';
import { emptySave, type SaveData } from '../src/core/save';
import { BATTERY, DRAIN, LOOP } from '../src/core/tuning';
import { Game } from '../src/game';
import { LEVELS } from '../src/levels/areas';
import { nightness } from '../src/systems/daylight';
import { collectLogs } from '../src/systems/logs';
import { parseLevel } from '../src/world/parser';
import { playStory } from './bot';

const level = LEVELS.get('highway')!;
const start = (solar = false, over: Partial<SaveData> = {}): SaveData => ({
  ...emptySave(),
  area: 'highway',
  furthest: 'highway',
  checkpoint: { area: 'highway', x: 3 },
  charge: 60,
  task: 'findSource',
  upgrades: { ...emptySave().upgrades, thruster: true, solar },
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
  const place = (x: number, floor = 10) => {
    game.kip.x = x;
    game.kip.y = floor - game.kip.h;
    game.kip.vx = game.kip.vy = 0;
  };
  return { game, controls, sounds, run, tap, place };
}
const find = (id: string) => level.markers.find((m) => m.name === id)!;
const sunX = level.grid[9].indexOf('s') + 2;

describe('bot playthrough of Highway and suburbs', () => {
  it.each(['act', 'alt'] as const)('reaches the exit, answering with %s', (choice) => {
    const r = playStory({ choice, save: start(), stopAfter: 'highway' });
    expect(r.game.save.area).toBe('scrapyard');
    expect(r.minCharge).toBeGreaterThan(20);
    expect(r.falls).toBe(0);
    expect(r.game.save.upgrades.solar).toBe(true);
  });
  it('can be finished without touching the switch', () => {
    const r = playStory({ choice: 'none', save: start(), stopAfter: 'highway' });
    expect(r.game.save.area).toBe('scrapyard');
    expect(r.game.save.flags.resolved.filter((id) => id.includes('@'))).toEqual([]);
    expect(r.minCharge).toBeGreaterThan(20);
    expect(r.falls).toBe(0);
  });
});

describe('solar panel', () => {
  it('adds capacity and stays after a reload', () => {
    const { game, sounds, run, tap, place } = setup();
    place(find('U1').x);
    run(0.1);
    expect(game.kip.prompt).toBe('takeSolar');
    tap('act');
    expect(sounds).toContain('upgrade');
    expect(game.msg.text).toContain('3% a second');
    const again = setup(game.save).game;
    expect(again.kip.cap).toBe(BATTERY.startCapacity + BATTERY.solarCapacity);
    expect(again.save.upgrades.solar).toBe(true);
  });
  it('charges 3% a second while Kip stands still in sunlight', () => {
    const { game, run, place } = setup(start(true));
    place(sunX);
    run(0.1);
    const before = game.kip.charge;
    run(2);
    expect(game.kip.charge - before).toBeCloseTo(2 * (BATTERY.solarRate - DRAIN.story.idle), 1);
    expect(game.charging).toBe(true);
    expect(game.kip.solar).toBe(1);
  });
  it('does nothing while walking, in the shade, or without the panel', () => {
    const walking = setup(start(true));
    walking.place(sunX - 1);
    walking.controls.press('right');
    walking.run(0.3);
    let before = walking.game.kip.charge;
    walking.run(0.3);
    expect(walking.game.kip.charge).toBeLessThan(before);

    for (const [solar, x] of [
      [true, 5],
      [false, sunX],
    ] as const) {
      const { game, run, place } = setup(start(solar));
      place(x);
      run(0.1);
      before = game.kip.charge;
      run(1);
      expect(game.kip.charge).toBeLessThan(before);
    }
  });
  it('stops at full', () => {
    const { game, run, place } = setup(start(true, { charge: 99 }));
    place(sunX);
    run(2);
    expect(game.kip.charge).toBeGreaterThan(99);
    expect(game.kip.charge).toBeLessThanOrEqual(100);
    expect(game.charging).toBe(false);
  });
});

describe('nightfall', () => {
  it('goes from day to night along the road and says so once', () => {
    const { game, run, place } = setup();
    expect(nightness(game.world, 3)).toBe(0);
    expect(nightness(game.world, 150)).toBe(1);
    place(level.night!.to + 0.5);
    run(0.1);
    expect(game.msg.text).toContain('Night falls');
    game.say('', 0);
    run(0.5);
    expect(game.msg.text).toBe('');
  });
  it('is not announced again when Kip starts at the gas station', () => {
    const gas = find('C2').x;
    const { game } = setup(start(true, { checkpoint: { area: 'highway', x: gas } }));
    expect(game.kip.x).toBe(gas);
    expect(game.note.text).toContain('Back online');
  });
  it('has no sunlight, and one charger that always works, once it is dark', () => {
    for (const row of level.grid) expect(row.slice(level.night!.from)).not.toContain('s');
    const dark = level.markers.filter((m) => m.char === 'C' && m.x > level.night!.from);
    expect(dark.map((m) => m.name)).toEqual(['C2', 'C3', 'C4']); // C3 and C4 share a switch
  });
  it('rejects a broken night header', () => {
    const rows = ['#'.repeat(5), ...Array(9).fill('#...#'), '#####', '#####'];
    rows[9] = '#S.E#';
    const source = (night: string) =>
      `id: x\ntheme: highway\nnight: ${night}\ntask: t\nintro: i\n---\n${rows.join('\n')}`;
    expect(parseLevel(source('1-3')).night).toEqual({ from: 1, to: 3 });
    expect(() => parseLevel(source('3-1'))).toThrow('night');
    expect(() => parseLevel(source('soon'))).toThrow('night');
  });
});

describe('what people left behind', () => {
  it('plays the car radio once for 2% and lists it in the logs with the door notes', () => {
    const { game, run, tap, place } = setup();
    place(find('T1').x);
    run(0.1);
    const before = game.kip.charge;
    tap('act');
    expect(before - game.kip.charge).toBeCloseTo(DRAIN.voiceLog, 1);
    expect(game.save.flags.logsHeard).toEqual(['VO_ARCEO_02']);
    for (const id of ['N1', 'N2']) {
      place(find(id).x);
      run(0.1);
      tap('act');
    }
    const texts = collectLogs(game.save).map((e) => e.text);
    expect(texts.some((t) => t.includes('Gone north to the station'))).toBe(true);
    expect(texts.some((t) => t.includes('little robot'))).toBe(true);
    expect(texts.some((t) => t.includes('To anyone still in the cities'))).toBe(true);
  });
});
