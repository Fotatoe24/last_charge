import { describe, expect, it } from 'vitest';
import type { Sound } from '../src/core/audio';
import { Controls } from '../src/core/input';
import { emptySave, type SaveData } from '../src/core/save';
import { LOOP, SIGNAL, SUNSET } from '../src/core/tuning';
import { Game } from '../src/game';
import { blinkedOff } from '../src/systems/battery';
import { collectLogs, kipLogEntry } from '../src/systems/logs';
import { daylightLeft, lampLight } from '../src/systems/sunset';

function setup(area: string, thruster = false) {
  const save: SaveData = { ...emptySave(), area, furthest: 'roof', checkpoint: { area, x: 2 }, charge: 80 };
  save.task = 'cleanPanel';
  save.upgrades.thruster = thruster;
  const sounds: Sound[] = [];
  const saves: SaveData[] = [];
  const controls = new Controls();
  const game = new Game(
    controls,
    { sound: (s) => sounds.push(s), save: (s) => saves.push(structuredClone(s)) },
    save,
  );
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += LOOP.step) game.update(LOOP.step);
  };
  const tap = (action: 'act' | 'jump') => {
    controls.press(action);
    game.update(LOOP.step);
    controls.release(action);
  };
  game.continueStory();
  run(0.2);
  sounds.length = 0;
  return { game, controls, sounds, saves, run, tap };
}

describe('sounds', () => {
  it('plays steps while walking, then a hop and a landing', () => {
    const { controls, sounds, run, tap } = setup('b1_storage');
    controls.press('right');
    run(0.5);
    controls.release('right');
    expect(new Set(sounds)).toEqual(new Set(['step']));
    expect(sounds.length).toBeGreaterThan(2);
    run(0.5);
    sounds.length = 0;
    tap('jump');
    run(1);
    expect(sounds).toEqual(['hop', 'land']);
  });
  it('beeps below 10% but not while charging, and shuts down once', () => {
    const { game, sounds, run } = setup('b1_storage');
    game.kip.charge = 5;
    run(3);
    expect(sounds.filter((s) => s === 'lowBattery').length).toBeGreaterThanOrEqual(2);
    game.kip.x = 8;
    run(0.05);
    expect(game.charging).toBe(true);
    run(4);
    expect(game.charging).toBe(false); // full
    game.kip.x = 13;
    game.kip.charge = 0;
    run(2);
    expect(sounds.filter((s) => s === 'shutdown')).toHaveLength(1);
    expect(game.kip.slump).toBe(1);
  });
});

describe('the signal scene', () => {
  const clean = () => {
    const s = setup('roof');
    s.game.kip.x = 41;
    s.controls.press('act');
    while (!s.game.visit.scene) s.game.update(LOOP.step);
    return s;
  };
  it('saves first, holds Kip still for free, pings, then gives the new task', () => {
    const { game, controls, sounds, saves, run } = clean();
    expect(saves.at(-1)).toMatchObject({ task: 'findSource', flags: { resolved: ['roof.P1'] } });
    expect(game.task).toBe('cleanPanel');
    controls.press('right');
    const { x, charge } = game.kip;
    run(SIGNAL.messageAt + 0.1);
    expect(game.kip).toMatchObject({ x, charge });
    expect(sounds).toContain('ping');
    expect(game.task).toBe('findSource');
    run(SIGNAL.length - SIGNAL.messageAt);
    expect(game.visit.scene).toBeNull();
    run(0.3);
    expect(game.kip.x).toBeGreaterThan(x);
  });
  it('can be skipped without missing the message or the task', () => {
    const { game, controls, run, tap } = clean();
    controls.release('act');
    run(SIGNAL.skipAfter + 0.1);
    tap('jump');
    expect(game.visit.scene).toBeNull();
    expect(game.task).toBe('findSource');
    expect(game.msg.text).toContain('ping from the north');
  });
  it('keeps pinging faintly on the roof', () => {
    const { sounds, run } = clean();
    expect(sounds).not.toContain('pingFaint');
    run(SIGNAL.length + SIGNAL.repeatEvery + 1);
    expect(sounds).toContain('pingFaint');
  });
});

describe('the First Sunset', () => {
  const start = () => {
    const s = setup('roof');
    s.game.kip.x = 41;
    s.controls.press('act');
    while (!s.game.visit.sunset) s.game.update(LOOP.step);
    s.controls.releaseAll();
    return s;
  };
  it('lets Kip walk around until the last lamp is out, then the signal comes', () => {
    const { game, controls, run } = start();
    const { x } = game.kip;
    expect(daylightLeft(game)).toBeCloseTo(1, 1);
    controls.press('left');
    run(1);
    controls.releaseAll();
    expect(game.kip.x).toBeLessThan(x - 1);
    run(SUNSET.logAt);
    expect(game.save.flags.kipLog).toContain('nextUnknown');
    expect(daylightLeft(game)).toBe(0);
    expect(game.visit.sunset!.gloom).toBe(1);
    for (let i = 0; i < SUNSET.lamps; i++) expect(lampLight(i, SUNSET.logAt, true)).toBe(0);
    run(SUNSET.end - SUNSET.logAt);
    expect(game.visit.scene).not.toBeNull();
    run(SIGNAL.length + SUNSET.adapt + 0.5);
    expect(game.visit.sunset!.gloom).toBe(0);
  });
  it('shows every lamp on before the first one fails', () => {
    for (let i = 0; i < SUNSET.lamps; i++) expect(lampLight(i, SUNSET.failFrom - 0.1, true)).toBe(1);
  });
  it('does not let Kip leave without the signal', () => {
    const { game, controls, run } = start();
    controls.press('right');
    run(6);
    expect(game.save.area).toBe('roof');
    expect(game.visit.scene).not.toBeNull();
    run(SIGNAL.length + 2);
    expect(game.save.area).toBe('downtown');
    expect(game.task).toBe('findSource');
  });
});

describe('the sealed room in F3', () => {
  it('stays shut without the thruster', () => {
    const { game, run } = setup('f3_server');
    game.kip.x = 23;
    run(0.2);
    expect(game.msg.text).toContain('Come back with a thruster');
    expect(game.kip.prompt).toBeNull();
  });
  it('can be reached by flying, opens once and adds the crew log', () => {
    const { game, controls, run, tap } = setup('f3_server', true);
    game.kip.x = 17.5;
    run(0.3);
    controls.press('jump');
    run(0.3);
    controls.release('jump');
    game.update(LOOP.step);
    controls.press('jump');
    run(0.75);
    controls.press('right');
    run(0.95);
    controls.releaseAll();
    run(0.5);
    expect(game.kip.y + game.kip.h).toBeCloseTo(5);
    game.kip.x = 23;
    run(0.1);
    expect(game.kip.prompt).toBe('open');
    const before = game.kip.charge;
    tap('act');
    expect(game.kip.charge).toBeCloseTo(before + 14, 1);
    run(0.1);
    expect(game.kip.prompt).toBe('read');
    tap('act');
    expect(game.kip.charge).toBeLessThan(before + 14);
    expect(collectLogs(game.save).map((e) => e.text)).toEqual([expect.stringContaining('Crew K1–K5')]);
  });
});

it('does not blink the battery with reduced motion', () => {
  const times = Array.from({ length: 20 }, (_, i) => i / 7);
  expect(times.some((t) => blinkedOff(0.05, t))).toBe(true);
  expect(times.some((t) => blinkedOff(0.05, t, true))).toBe(false);
});

it('keeps what Kip writes about himself, once, for the Logs screen', () => {
  const { game } = setup('b1_storage');
  expect(kipLogEntry(game.save)).toBeNull();
  game.startStory();
  expect(kipLogEntry(game.save)!.text).toBe('MEMORY: GAP DETECTED.');
  game.travelTo('b1_storage');
  expect(game.save.flags.kipLog).toEqual(['gap']);
});
