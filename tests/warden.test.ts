import { describe, expect, it } from 'vitest';
import { Controls, type Action } from '../src/core/input';
import { debugDefaults, debugSave } from '../src/core/debug';
import { emptySave, parseSave, type SaveData } from '../src/core/save';
import { DRAIN, KIP, LAST_LIGHT, LOOP, REPLY, STORY, TUNER, VESPER, WARDEN } from '../src/core/tuning';
import { Game } from '../src/game';
import { hasClosedGaps, LEVELS } from '../src/levels/areas';
import { choicesSummary } from '../src/story/dialogue';
import { drainSparing } from '../src/systems/battery';
import { isAsking, REPLIES } from '../src/systems/talk';
import { isCovered, SCAN_CYCLE, scannerAt } from '../src/systems/warden';
import { stationSave } from './bot';

const at = (name: string) => LEVELS.get('station')!.markers.find((m) => m.name === name)!.x;
const WARDEN_X = at('M1');
const SOUTH = WARDEN_X - WARDEN.rail;

function setup(save: SaveData = stationSave()) {
  const controls = new Controls();
  const lines: string[] = [];
  const sounds: string[] = [];
  const game = new Game(controls, { sound: (s) => sounds.push(s) }, save);
  const say = game.voice.say.bind(game.voice);
  game.voice.say = (id) => {
    lines.push(id);
    say(id);
  };
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += LOOP.step) game.update(LOOP.step);
  };
  const tap = (action: Action) => {
    controls.press(action);
    game.update(LOOP.step);
    controls.release(action);
    game.update(LOOP.step);
  };
  const place = (x: number) => {
    game.kip.x = x;
    game.kip.y = STORY.floorRow - game.kip.h;
    game.kip.vx = game.kip.vy = 0;
  };
  game.continueStory();
  run(0.1);
  return { game, controls, lines, sounds, run, tap, place };
}

describe("the Warden's scan", () => {
  it('runs from the radio room to the south end and back, faster than Kip', () => {
    const o = { x: WARDEN_X };
    expect(scannerAt(o, 0)).toBe(WARDEN_X);
    expect(scannerAt(o, SCAN_CYCLE / 2 - 0.01)).toBe(SOUTH);
    expect(scannerAt(o, SCAN_CYCLE - 0.01)).toBe(WARDEN_X);
    expect(WARDEN.speed).toBeGreaterThan(KIP.maxSpeed);
  });
  it('sends Kip back for 5%, but never shuts him down', () => {
    const { game, lines, run, place } = setup();
    place(SOUTH + 7);
    expect(isCovered(game, game.kip.x + 0.5, game.kip.y)).toBe(false);
    const before = game.kip.charge;
    run(SCAN_CYCLE / 2);
    expect(lines).toEqual(['VO_WARDEN_SCAN']);
    expect(game.kip.x).toBeLessThan(SOUTH);
    expect(before - game.kip.charge).toBeGreaterThan(DRAIN.warden);
    expect(game.save.flags.wardenMethod).toBe('none');
    game.kip.charge = 3;
    place(SOUTH + 7);
    run(SCAN_CYCLE / 2);
    expect(game.kip.dead).toBe(false);
  });
  it('cannot see under the screens', () => {
    const { game, lines, run, place } = setup();
    const screens = [...LEVELS.get('station')!.grid[7]].flatMap((c, x) => (c === '=' ? [x] : []));
    expect(screens).toHaveLength(9);
    for (const x of [screens[1], screens[4], screens[7]]) {
      place(x);
      run(SCAN_CYCLE);
      expect(game.kip.x).toBeCloseTo(x, 1);
    }
    expect(lines).toEqual([]);
  });
  it('remembers that Kip slipped past, and lets him come and go', () => {
    const t = setup();
    t.place(WARDEN_X + 2);
    t.run(0.1);
    expect(t.game.save.flags.wardenMethod).toBe('sneak');
    const again = setup(parseSave(JSON.stringify(t.game.save)));
    again.place(SOUTH + 7);
    again.run(SCAN_CYCLE);
    expect(again.lines).toEqual([]);
    expect(again.game.kip.x).toBeCloseTo(SOUTH + 7, 1);
  });
  it('leaves stories alone that had already met Vesper', () => {
    const t = setup(stationSave('station', { resolved: ['station.Y1'] }));
    t.place(SOUTH + 7);
    t.run(SCAN_CYCLE);
    expect(t.lines).toEqual([]);
    expect(t.game.save.flags.wardenMethod).toBe('none');
  });
});

describe('other ways past the Warden', () => {
  it('believes the all-clear, and opens the sealed terminal without the booster', () => {
    const save = stationSave();
    save.upgrades.booster = false;
    const { game, controls, lines, run, tap, place } = setup(save);
    place(at('T1'));
    run(0.1);
    expect(game.kip.prompt).toBeNull();
    place(at('Q1'));
    run(0.1);
    expect(game.kip.prompt).toBe('tune');
    tap('act');
    const clear = TUNER.warden.find((s) => s.real)!.at;
    for (let i = 0; i < 900 && game.visit.tuning; i++) {
      const off = clear - game.visit.tuning.dial;
      controls.releaseAll();
      if (Math.abs(off) > 0.01) controls.press(off > 0 ? 'right' : 'left');
      run(LOOP.step);
    }
    controls.releaseAll();
    expect(lines).toEqual(['VO_WARDEN_TRICK']);
    expect(game.save.flags.wardenMethod).toBe('trick');
    expect(game.save.flags.resolved).toContain('station.M1#trick');
    place(at('T1'));
    run(0.1);
    expect(game.kip.prompt).toBe('playFree');
  });
  it('bites when its own order is held for too long', () => {
    const { game, run, tap, place } = setup();
    place(at('Q1'));
    run(0.1);
    tap('act');
    const before = game.kip.charge;
    game.visit.tuning!.dial = TUNER.warden[0].at;
    run(TUNER.falseHold + 0.1);
    expect(before - game.kip.charge).toBeGreaterThan(DRAIN.beacon - 0.1);
    expect(game.note.text).toContain('its own order');
  });
  it('takes the thruster for good, but only if E is held', () => {
    const { game, controls, lines, run, tap, place } = setup();
    place(at('J1'));
    run(0.1);
    expect(game.kip.prompt).toBe('wardenDock');
    tap('act');
    expect(game.save.upgrades.thruster).toBe(true);
    controls.press('act');
    run(WARDEN.dockHold + 0.1);
    controls.releaseAll();
    expect(lines).toEqual(['VO_WARDEN_DOWN']);
    expect(game.save.upgrades.thruster).toBe(false);
    expect(game.save.flags.wardenMethod).toBe('thruster');
    expect(hasClosedGaps(game.save, 'downtown')).toBe(true);
    expect(hasClosedGaps(game.save, 'halden')).toBe(false);
    run(1);
    expect(game.kip.prompt).toBeNull();
  });
  it('shows up in the summary, and damaged saves fall back', () => {
    const { flags } = stationSave('station', { wardenMethod: 'trick' });
    expect(choicesSummary(flags, 10)).toContain('You ended the lockdown.');
    const save = emptySave();
    save.flags.wardenMethod = 'magic';
    expect(parseSave(JSON.stringify(save)).flags.wardenMethod).toBe('none');
    const options = debugDefaults();
    options.upgrades.thruster = false;
    expect(debugSave(emptySave(), 'hall', options).flags.wardenMethod).toBe('thruster');
  });
});

describe('the Last Light', () => {
  it('falls when Kip enters the radio room, with a clear ping, and ends with his warmth', () => {
    const { game, sounds, run, tap, place } = setup();
    game.objs.find((o) => o.kind === 'warden')!.done = true;
    place(at('C2'));
    run(3);
    expect(game.visit.lastLight).toBe(0);
    sounds.length = 0;
    place(at('Y1') - LAST_LIGHT.from + 0.5);
    run(LAST_LIGHT.fade + 0.2);
    expect(game.visit.lastLight).toBe(1);
    expect(sounds).toContain('ping');
    place(at('Y1') - 1);
    run(0.1);
    const before = game.kip.charge;
    for (let i = 0; i < 100 && game.visit.lastLight > 0; i++) {
      run(0.5);
      if (isAsking(game.visit.talk)) tap('act');
    }
    expect(game.visit.lastLight).toBe(0);
    expect(before - game.kip.charge).toBeCloseTo(VESPER.share, 0);
  });
});

describe('the reply wheel', () => {
  /** Starts at the first question and sends the reply at `turns` steps to the right. */
  function asked(flags: Partial<SaveData['flags']> = {}) {
    const t = setup(stationSave('station', { resolved: ['station.Y1'], ...flags }));
    t.place(at('Y1') - 1);
    t.run(0.1);
    const send = (turns: number) => {
      t.place(at('Y1') - 1);
      t.run(0.1);
      expect(t.game.kip.prompt).toBe('reply');
      t.tap('act');
      t.run(REPLY.settle + 0.1);
      expect(isAsking(t.game.visit.talk)).toBe(true);
      for (let i = 0; i < Math.abs(turns); i++) t.tap(turns > 0 ? 'right' : 'left');
      expect(t.game.kip.symbol).toBe(REPLIES[(turns + 4) % 4]);
      t.tap('act');
      const { text } = t.game.msg;
      t.run(12);
      expect(t.game.visit.talk).toBeNull();
      expect(t.game.kip.symbol).toBeNull();
      return text;
    };
    return { ...t, send };
  }
  it('is misread aloud the first time, and in silence after that', () => {
    const { lines, send } = asked();
    send(0);
    send(2);
    expect(lines).toEqual(['VO_VESPER_TALK_01', 'VO_VESPER_TALK_02']);
    expect(send(0)).toContain('battery');
    expect(send(1)).toContain('One long blink');
    expect(send(-1)).toContain('A heart');
    expect(lines).toHaveLength(2);
  });
  it('asks three times in the first meeting', () => {
    const { game, run, tap, place } = setup(stationSave('station', { crewState: 'tags', sharedDrone: true }));
    game.objs.find((o) => o.kind === 'warden')!.done = true;
    place(at('Y1') - 1);
    run(0.1);
    const texts = new Set<string>();
    let questions = 0;
    for (let i = 0; i < 400 && game.visit.talk; i++) {
      run(0.5);
      texts.add(game.msg.text);
      if (!isAsking(game.visit.talk)) continue;
      questions++;
      run(REPLY.settle);
      tap('act');
    }
    expect(questions).toBe(3);
    const all = [...texts].join(' ');
    expect(all).toContain('Spark blinks');
    expect(all).toContain('K2R. K3L. K4T. K5M.');
  });
});

it('never lets a blow take the last charge, whatever multiplies the drain', () => {
  const b = { charge: 6, cap: 100, strain: 2.5 };
  drainSparing(b, 8);
  expect(b.charge).toBe(1);
  b.charge = 0.4;
  drainSparing(b, 8);
  expect(b.charge).toBe(0.4);
});
