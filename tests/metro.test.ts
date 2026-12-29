import { describe, expect, it } from 'vitest';
import type { Sound } from '../src/core/audio';
import { Controls } from '../src/core/input';
import { emptySave, parseSave, type SaveData } from '../src/core/save';
import { BATTERY, DRAIN, LOOP, ROOK } from '../src/core/tuning';
import { Game } from '../src/game';
import { subtitle } from '../src/story/dialogue';
import { voiceLine } from '../src/story/voice';
import { playStory } from './bot';

const start = (over: Partial<SaveData> = {}, flags: Partial<SaveData['flags']> = {}): SaveData => {
  const base = emptySave();
  return {
    ...base,
    area: 'metro',
    furthest: 'metro',
    checkpoint: { area: 'metro', x: 3 },
    charge: 60,
    task: 'findSource',
    upgrades: { ...base.upgrades, thruster: true },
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
  game.continueStory();
  run(0.1);
  const place = (x: number, floor: number) => {
    game.kip.x = x;
    game.kip.y = floor - game.kip.h;
    game.kip.vx = game.kip.vy = 0;
  };
  return { game, controls, sounds, run, tap, place };
}
const withArm = () => {
  const save = start({ charge: 100 });
  save.upgrades.arm = true;
  return setup(save);
};

describe('bot playthrough of the metro', () => {
  it.each([
    ['act', false],
    ['act', true],
    ['alt', false],
    ['alt', true],
  ] as const)('reaches the highway, answering with %s (Spark: %s)', (choice, sharedDrone) => {
    const r = playStory({ choice, save: start({}, { sharedDrone }), stopAfter: 'metro' });
    expect(r.game.save.area).toBe('highway');
    expect(r.minCharge).toBeGreaterThan(8);
    expect(r.wetSeconds).toBe(0);
    expect(r.game.save.upgrades.arm).toBe(true);
    expect(r.game.save.flags.rookState).toBe(choice === 'act' ? 'freed' : 'stripped');
  });
});

describe("Kip's glow", () => {
  it('costs charge while walking, unless Spark lights the way', () => {
    const walked = (sharedDrone: boolean) => {
      const { game, controls, run, place } = setup(start({}, { sharedDrone }));
      place(40, 10);
      run(0.1);
      const before = game.kip.charge;
      controls.press('right');
      run(1);
      return before - game.kip.charge;
    };
    expect(walked(false) - walked(true)).toBeCloseTo(DRAIN.glow, 1);
  });
});

describe('Rook', () => {
  it('speaks up when Kip comes near, in capital letters', () => {
    const { game, run, place } = setup();
    place(90, 10);
    run(0.1);
    expect(game.voice.line?.id).toBe('VO_ROOK_TRAPPED');
    expect(subtitle(voiceLine('VO_ROOK_FREED'))).toBe('Rook: LOAD LIFTED. LOGGED. YOU ARE NOT ON MY LIST.');
  });
  it('is freed by holding E, for 25% charge, and Kip can take a break', () => {
    const { game, controls, sounds, run, place } = setup();
    place(96, 10);
    run(0.1);
    const before = game.kip.charge;
    controls.press('act');
    run(ROOK.jackTime / 2);
    controls.release('act');
    run(1);
    expect(game.save.flags.rookState).toBe('none');
    controls.press('act');
    run(ROOK.jackTime / 2 + 0.1);
    controls.release('act');
    expect(game.save.flags).toMatchObject({ rookState: 'freed', salvageCount: 0 });
    expect(game.save.flags.resolved).toContain('metro.M1#free');
    expect(before - game.kip.charge).toBeGreaterThan(DRAIN.jack);
    expect(before - game.kip.charge).toBeLessThan(DRAIN.jack + 3);
    expect(sounds).toContain('gates');
  });
  it('cannot be freed with too little charge, and the choice stays open', () => {
    const { game, controls, run, place } = setup(start({ charge: 20 }));
    place(96, 10);
    run(0.1);
    controls.press('act');
    run(1);
    expect(game.note.text).toContain('Not enough charge');
    expect(game.kip.charge).toBeGreaterThan(19);
    expect(game.kip.prompt).toBe('rook');
  });
  it('loses its battery to Kip, which counts for three robots', () => {
    const { game, run, tap, place } = setup();
    place(96, 10);
    run(0.1);
    tap('alt');
    expect(game.kip.cap).toBe(BATTERY.startCapacity + BATTERY.rookCapacity);
    expect(game.kip.charge).toBeGreaterThan(98);
    expect(game.save.flags).toMatchObject({ rookState: 'stripped', salvageCount: 3 });
    const again = setup(game.save).game;
    expect(again.objs.find((o) => o.kind === 'rook')).toMatchObject({ done: true, stripped: true });
    expect(again.kip.cap).toBe(140);
  });
});

describe('magnet grip', () => {
  it('climbs a metal wall while Kip holds toward it', () => {
    const { game, controls, run, place } = withArm();
    place(130.5, 10);
    controls.press('right');
    run(1);
    expect(game.kip.climbing).toBe(true);
    expect(game.kip.y + game.kip.h).toBeLessThan(9);
    controls.release('right');
    run(1);
    expect(game.kip.ground).toBe(true);
    controls.press('right');
    run(3);
    expect(game.kip.y + game.kip.h).toBeLessThanOrEqual(6);
    expect(game.kip.x).toBeGreaterThan(132);
  });
  it('does not work with a broken arm, and the way out needs it', () => {
    const { game, controls, run, place } = setup();
    place(130.5, 10);
    controls.press('right');
    run(1);
    expect(game.kip.climbing).toBe(false);
    expect(game.kip.y + game.kip.h).toBeCloseTo(10, 1);
    place(142, 3);
    run(6);
    expect(game.save.area).toBe('metro');
    expect(game.note.text).toContain('two arms');
  });
});

it('reads saves from before the metro', () => {
  const old = JSON.stringify({
    version: 1,
    area: 'dam',
    upgrades: { thruster: true },
    flags: { rookState: 'x' },
  });
  const save = parseSave(old);
  expect(save.upgrades).toMatchObject({ thruster: true, arm: false });
  expect(save.flags.rookState).toBe('none');
});
