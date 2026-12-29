import { describe, expect, it } from 'vitest';
import type { Sound } from '../src/core/audio';
import { Controls } from '../src/core/input';
import { emptySave, parseSave, type SaveData } from '../src/core/save';
import { DRAIN, LIGHTNING, LOOP, STORY } from '../src/core/tuning';
import { Game } from '../src/game';
import { LEVELS } from '../src/levels/areas';
import { isHidden } from '../src/modes/story';
import { COUNTED_LOGS } from '../src/story/voice';
import { collectLogs } from '../src/systems/logs';
import { playStory } from './bot';

const level = LEVELS.get('relay')!;
const find = (name: string) => level.markers.find((m) => m.name === name)!;

const start = (over: Partial<SaveData> = {}, flags: Partial<SaveData['flags']> = {}): SaveData => {
  const base = emptySave();
  return {
    ...base,
    area: 'relay',
    furthest: 'relay',
    checkpoint: { area: 'relay', x: 3 },
    charge: 100,
    capacity: 125,
    task: 'dontStop',
    upgrades: { ...base.upgrades, thruster: true, solar: true, scanner: true, arm: true },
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
  /** Stands still on a spot until just after the next strike. Returns the charge it took. */
  const struckAt = (x: number, floor: number) => {
    place(x, floor);
    game.visit.lightning.next = 0.5;
    run(0.4);
    const before = game.kip.charge;
    run(0.2);
    return before - game.kip.charge;
  };
  return { game, controls, sounds, run, tap, place, struckAt };
}

describe('bot playthrough of relay hill', () => {
  it.each([
    ['act', 'freed'],
    ['act', 'none'],
    ['alt', 'stripped'],
    ['alt', 'none'],
  ] as const)('reaches the pass, answering with %s (Rook: %s)', (choice, rookState) => {
    const r = playStory({ choice, save: start({}, { rookState }), stopAfter: 'relay' });
    expect(r.game.save.area).toBe('pass');
    expect(r.minCharge).toBeGreaterThan(8);
    expect(r.game.save.upgrades.booster).toBe(true);
    expect(r.game.save.flags.relayOn).toBe(choice === 'act');
  });
  it('can still be climbed after a reboot at the foot of the tower', () => {
    const save = start({ charge: 30, checkpoint: { area: 'relay', x: find('C2').x } });
    const r = playStory({ choice: 'alt', save, stopAfter: 'relay' });
    expect(r.game.save.area).toBe('pass');
  });
});

describe('lightning', () => {
  it('surges through metal, and throws Kip off', () => {
    const { game, sounds, struckAt } = setup();
    expect(struckAt(38, 10)).toBeGreaterThan(DRAIN.surge - 1);
    expect(game.kip.ground).toBe(false);
    expect(game.note.text).toContain('off the metal');
    expect(sounds).toContain('zap');
  });
  it('hums before every strike', () => {
    const { game, sounds, run } = setup();
    game.visit.lightning.next = LIGHTNING.warn + 0.1;
    run(0.2);
    expect(sounds).toContain('crackle');
    expect(sounds).not.toContain('thunder');
    run(LIGHTNING.warn);
    expect(sounds).toContain('thunder');
  });
  it('leaves Kip alone on concrete', () => {
    const { struckAt } = setup();
    expect(struckAt(30, 10)).toBeLessThan(0.5);
    expect(struckAt(71, 7)).toBeLessThan(0.5);
  });
  it('breaks the magnet grip for a moment', () => {
    const { game, controls, run, place } = setup();
    place(67, 10);
    controls.press('right');
    game.visit.lightning.next = 0.4;
    run(0.35);
    expect(game.kip.climbing).toBe(true);
    run(0.2);
    expect(game.kip.climbing).toBe(false);
    run(LIGHTNING.numb + 0.3);
    expect(game.kip.climbing).toBe(true);
  });
  it('is grounded by Rook at the tower, but not on the bridge before it', () => {
    const freed = setup(start({}, { rookState: 'freed' }));
    expect(freed.struckAt(78, 7)).toBeLessThan(0.5);
    expect(freed.struckAt(38, 10)).toBeGreaterThan(DRAIN.surge - 1);
    expect(setup(start({}, { rookState: 'stripped' })).struckAt(78, 7)).toBeGreaterThan(DRAIN.surge - 1);
  });
  it('leaves enough time to cross every stretch of metal', () => {
    const quiet = LIGHTNING.every;
    const longest = Math.max(...level.grid.flatMap((row) => row.match(/=+/g) ?? ['']).map((s) => s.length));
    expect(longest / 5).toBeLessThan(quiet / 2);
  });
});

describe('Rook at the tower', () => {
  it('speaks once, and only if it was freed', () => {
    const { game, run, place } = setup(start({}, { rookState: 'freed' }));
    place(60, 10);
    run(0.1);
    expect(game.voice.line?.id).toBe('VO_ROOK_RELAY');
    const again = setup(game.save);
    again.place(60, 10);
    again.run(0.1);
    expect(again.game.voice.line?.id).not.toBe('VO_ROOK_RELAY');
    const stripped = setup(start({}, { rookState: 'stripped' }));
    stripped.place(60, 10);
    stripped.run(0.1);
    expect(stripped.game.voice.line?.id).not.toBe('VO_ROOK_RELAY');
  });
});

describe('signal booster', () => {
  it('reveals the hidden terminal', () => {
    const { game, run, tap, place } = setup();
    const terminal = game.objs.find((o) => o.id === 'relay.T3')!;
    place(find('T3').x, 4);
    run(0.1);
    expect(isHidden(game, terminal)).toBe(true);
    expect(game.kip.prompt).toBeNull();
    place(find('U1').x, 4);
    run(0.1);
    expect(game.kip.prompt).toBe('takeBooster');
    tap('act');
    place(find('T3').x, 4);
    run(0.1);
    expect(game.kip.prompt).toBe('play');
    tap('act');
    expect(game.save.flags.logsHeard).toEqual(['VO_VOS_03']);
    expect(collectLogs(game.save).some((l) => l.title.includes('Dr. Vos'))).toBe(true);
  });
});

describe('the relay', () => {
  it('is repaired by holding E, for 40% charge', () => {
    const { game, controls, run, place } = setup();
    place(find('B1').x, 4);
    run(0.1);
    const before = game.kip.charge;
    controls.press('act');
    run(STORY.relayHold + 0.1);
    expect(game.save.flags).toMatchObject({ relayOn: true, resolved: ['relay.B1#repair'] });
    expect(before - game.kip.charge).toBeGreaterThan(DRAIN.relay);
    expect(before - game.kip.charge).toBeLessThan(DRAIN.relay + 4);
  });
  it('can be left off, for good', () => {
    const { game, run, tap, place } = setup();
    place(find('B1').x, 4);
    run(0.1);
    tap('alt');
    run(0.1);
    expect(game.save.flags.relayOn).toBe(false);
    expect(game.kip.prompt).toBeNull();
  });
  it('needs enough charge', () => {
    const { game, controls, run, place } = setup(start({ charge: 35 }));
    place(find('B1').x, 4);
    run(0.1);
    controls.press('act');
    run(1);
    expect(game.note.text).toContain('Not enough charge');
    expect(game.kip.charge).toBeGreaterThan(34);
  });
});

it('counts ten logs, and reads saves from before relay hill', () => {
  expect(COUNTED_LOGS).toHaveLength(10);
  const save = parseSave(JSON.stringify({ version: 1, area: 'pass', upgrades: { arm: true } }));
  expect(save.upgrades).toMatchObject({ arm: true, booster: false });
  expect(save.flags.relayOn).toBe(false);
});
