import { describe, expect, it } from 'vitest';
import { debugDefaults, debugSave } from '../src/core/debug';
import { Controls, type Action } from '../src/core/input';
import { emptySave, parseSave, type SaveData } from '../src/core/save';
import { BOARD, DRAIN, LIGHTNING, LOOP, OVERLOAD, STORY, VALVE, WARDEN } from '../src/core/tuning';
import { Game } from '../src/game';
import { LEVELS, type AreaId } from '../src/levels/areas';
import { choicesSummary } from '../src/story/dialogue';
import { supplyOf } from '../src/systems/puzzles';
import { isSolid } from '../src/world/world';
import { unitsOf } from '../src/world/power';

const at = (area: string, name: string) => LEVELS.get(area)!.markers.find((m) => m.name === name)!;

function setup(area: AreaId, flags: Partial<SaveData['flags']> = {}, edit?: (save: SaveData) => void) {
  const options = debugDefaults();
  options.upgrades.syncLink = false;
  options.sharedDrone = options.damFixed = false;
  const save = debugSave(emptySave(), area, options);
  Object.assign(save.flags, flags);
  edit?.(save);
  const controls = new Controls();
  const lines: string[] = [];
  const game = new Game(controls, {}, save);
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
  const place = (x: number, floor: number = STORY.floorRow) => {
    game.kip.x = x;
    game.kip.y = floor - game.kip.h;
    game.kip.vx = game.kip.vy = 0;
    run(0.1);
  };
  const go = (name: string, off = 0) => {
    const m = at(area, name);
    place(m.x + off, m.y + 1);
  };
  const obj = (name: string) => game.objs.find((o) => o.id === `${area}.${name}`)!;
  game.continueStory();
  run(0.1);
  return { game, controls, lines, run, tap, place, go, obj };
}

describe('Emergency Overload', () => {
  const beforeDam = (save: SaveData) => {
    save.furthest = 'dam';
    save.upgrades.overload = false;
  };
  it('is learned from the surge at the dam, which also fills the battery', () => {
    const { game, tap, go } = setup('dam', {}, beforeDam);
    tap('overload');
    expect(game.save.flags.overheated).toBe(false);
    game.kip.charge = 30;
    go('&1');
    expect(game.save.upgrades.overload).toBe(true);
    expect(game.kip.charge).toBeGreaterThan(game.kip.cap - 1);
  });
  it('opens the jammed door for good', () => {
    const { game, tap, go, lines } = setup('dam');
    const door = at('dam', '!1').x + 1;
    expect(isSolid(game.world, door, 3)).toBe(true);
    go('!1', -1);
    expect(game.kip.prompt).toBe('overDoor');
    const before = game.kip.charge;
    tap('overload');
    expect(before - game.kip.charge).toBeCloseTo(DRAIN.overload, 0);
    expect(lines).toContain('SYS_OVERLOAD');
    expect(isSolid(game.world, door, 3)).toBe(false);
    game.continueStory();
    expect(isSolid(game.world, door, 3)).toBe(false);
  });
  it('needs a rest at a charger before the next one, also after loading', () => {
    const { game, tap, go, run, place, lines } = setup('highway');
    place(6);
    tap('overload');
    run(2);
    const x = game.kip.x;
    const charge = game.kip.charge;
    tap('overload');
    expect(game.note.text).toContain('Too hot');
    expect(game.kip.x).toBeCloseTo(x, 1);
    expect(charge - game.kip.charge).toBeLessThan(1);
    expect(parseSave(JSON.stringify(game.save)).flags.overheated).toBe(true);
    game.continueStory();
    expect(game.kip.hot).toBe(true);
    go('C1');
    run(OVERLOAD.rest + 0.1);
    expect(game.kip.hot).toBe(false);
    expect(lines).toContain('SYS_OVERLOAD_READY');
  });
  it('never takes more than Kip has', () => {
    const { game, tap, place } = setup('highway');
    place(6);
    game.kip.charge = DRAIN.overload;
    tap('overload');
    expect(game.save.flags.overheated).toBe(false);
    expect(game.note.text).toContain('Not enough');
  });
  it('leaps much farther than a hop, and can be held back', () => {
    const far = (held?: Action) => {
      const { game, controls, run, place } = setup('basement');
      place(10);
      controls.press('overload');
      if (held) controls.press(held);
      run(0.05);
      while (!game.kip.ground) run(LOOP.step);
      return game.kip.x - 10;
    };
    expect(far()).toBeGreaterThan(7);
    expect(far('left')).toBeLessThan(4);
  });
  it('blinds the Warden for one round, and that counts as a way past it', () => {
    const t = setup('station');
    const warden = at('station', 'M1');
    t.place(warden.x - WARDEN.rail - 1.2);
    expect(t.game.kip.prompt).toBe('overWarden');
    t.tap('overload');
    t.controls.press('right');
    const charge = t.game.kip.charge;
    t.run((WARDEN.rail + WARDEN.past + 5) / 5.5);
    expect(t.game.save.flags.wardenMethod).toBe('overload');
    expect(charge - t.game.kip.charge).toBeLessThan(DRAIN.warden + 12);
    expect(t.lines).not.toContain('VO_WARDEN_SCAN');
    expect(t.game.save.flags.resolved).toContain('station.M1#overload');
    expect(parseSave(JSON.stringify(t.game.save)).flags.wardenMethod).toBe('overload');
    expect(choicesSummary(t.game.save.flags, 0)).toContain('blinded the Warden');
  });
  it('sees again if Kip does not run', () => {
    const { game, tap, place, run } = setup('station');
    place(at('station', 'M1').x - WARDEN.rail - 3);
    tap('overload');
    run(20);
    expect(game.visit.scan.blind).toBeLessThanOrEqual(0);
    expect(game.save.flags.wardenMethod).toBe('none');
  });
  it('frees Rook without the jack', () => {
    const { game, tap, go } = setup('metro');
    go('M1', -1);
    tap('overload');
    expect(game.save.flags.rookState).toBe('freed');
  });
  it('kick-starts a dead charger in the generator hall', () => {
    const { game, tap, go, obj } = setup('hall');
    expect(obj('C2').unpowered).toBe(true);
    go('C2');
    expect(game.kip.prompt).toBe('overStart');
    tap('overload');
    expect(obj('C2').unpowered).toBe(false);
    game.continueStory();
    expect(obj('C2').unpowered).toBe(false);
    expect(obj('C3').unpowered).toBe(true);
  });
  it('wakes a walker for three steps, once', () => {
    const { game, tap, go, run, obj } = setup('pass');
    go('W1');
    expect(game.kip.prompt).toBe('overWake');
    tap('overload');
    run(OVERLOAD.wake + 2);
    expect(obj('W1').progress).toBeGreaterThan(0);
    expect(game.save.flags.kipLog).toContain('threeSteps');
    expect(game.save.flags.salvageCount).toBe(0);
    game.save.flags.overheated = false;
    go('W1');
    expect(game.kip.prompt).toBeNull();
  });
});

it('does not surge through the floor, into the tunnel below', () => {
  const { game, place } = setup('dam', {}, (save) => {
    save.furthest = 'dam';
    save.upgrades.overload = false;
  });
  place(at('dam', '&1').x, 11);
  expect(game.save.upgrades.overload).toBe(false);
});

it('keeps things that use the same key out of reach of each other', () => {
  for (const level of LEVELS.values()) {
    const using = level.markers.filter((m) => '[/(NLTQJ!*'.includes(m.char));
    for (const m of using.filter((o) => '[/(*'.includes(o.char)))
      for (const other of using)
        if (other !== m && Math.abs(other.y - m.y) < 3)
          expect(Math.abs(other.x - m.x), `${level.id}: ${m.name} and ${other.name}`).toBeGreaterThan(2.6);
  }
});

describe('mirrors', () => {
  it.each([
    ['highway', 10],
    ['halden', 8],
  ] as const)('bring the sun to a dead charger (%s)', (area, floor) => {
    const { game, tap, go, run, obj } = setup(area);
    expect(at(area, '/2').y + 1).toBe(floor);
    const socket = obj('<1');
    expect(socket.unpowered).toBe(true);
    for (const name of ['/1', '/2']) {
      go(name);
      expect(game.kip.prompt).toBe('mirror');
      for (let i = 0; i < 4 && socket.unpowered; i++) {
        const aimed = LEVELS.get(area) && obj(name).progress;
        const right = { highway: [2, 1], halden: [3, 2] }[area][Number(name[1]) - 1];
        if (aimed === right) break;
        tap('act');
      }
    }
    expect(socket.unpowered).toBe(false);
    game.kip.charge = 40;
    go('<1');
    run(2.5);
    expect(game.kip.charge).toBeGreaterThan(110);
    game.continueStory();
    expect(obj('<1').unpowered).toBe(false);
  });
});

describe('valves', () => {
  it('empty one pool for a moment, and then the water is back', () => {
    const { game, controls, go, run } = setup('dam');
    const wet = (x: number) => game.world.get(x, 10) === '~';
    expect([wet(80), wet(100)]).toEqual([true, true]);
    go('(1');
    expect(game.kip.prompt).toBe('valve');
    controls.press('act');
    run(VALVE.hold + VALVE.falls + 0.2);
    controls.releaseAll();
    expect([wet(80), wet(100)]).toEqual([false, true]);
    run(VALVE.open);
    expect(wet(80)).toBe(true);
    go('(2');
    controls.press('act');
    run(VALVE.hold + VALVE.falls + 0.2);
    expect([wet(80), wet(100)]).toEqual([true, false]);
  });
  it('leave enough time to run from one to the other', () => {
    const { game, controls, go, run } = setup('dam');
    go('(1');
    controls.press('act');
    run(VALVE.hold + 0.05);
    controls.releaseAll();
    let wet = 0;
    const step = () => {
      game.update(LOOP.step);
      if (game.wet) wet += LOOP.step;
    };
    controls.press('left');
    for (let t = 0; t < 2 && game.kip.y < 6; t += LOOP.step) step();
    controls.release('left');
    controls.press('right');
    const ledge = at('dam', '(2').x;
    for (let t = 0; t < 9 && game.kip.x < ledge - 0.5; t += LOOP.step) {
      if (game.kip.ground && game.kip.vx === 0) controls.press('jump');
      step();
      controls.release('jump');
    }
    expect(game.kip.x).toBeGreaterThan(ledge - 1);
    expect(wet).toBeLessThan(0.5);
  });
});

describe('power boards', () => {
  const open = (area: AreaId) => {
    const t = setup(area);
    t.go('[1');
    t.tap('act');
    expect(t.game.visit.routing).not.toBeNull();
    return t;
  };
  const units = (t: ReturnType<typeof setup>) => unitsOf(t.game.save.flags.resolved, t.game.save.area);
  it('light the server room and its charger, if Kip lends two units', () => {
    const t = open('f3_server');
    const before = t.game.kip.charge;
    for (let i = 0; i < 2; i++) t.tap('act');
    expect(t.game.world.dark).toBe(false);
    t.tap('right');
    for (let i = 0; i < 3; i++) t.tap('act');
    expect(units(t)).toEqual([2, 3]);
    expect(before - t.game.kip.charge).toBeCloseTo(2 * BOARD.unit, 1);
    expect(t.obj('<1').unpowered).toBe(false);
    // Taking them back returns what he lent.
    t.tap('act');
    expect(units(t)).toEqual([2, 0]);
    expect(before - t.game.kip.charge).toBeLessThan(0.1);
    expect(t.obj('<1').unpowered).toBe(true);
    t.tap('alt');
    expect(t.game.visit.routing).toBeNull();
    t.game.continueStory();
    expect(t.game.world.dark).toBe(false);
  });
  it('cannot feed both machines on relay hill', () => {
    const t = open('relay');
    for (let i = 0; i < 3; i++) t.tap('act');
    t.tap('right');
    for (let i = 0; i < 2; i++) t.tap('act');
    expect(supplyOf(t.game)).toEqual({ free: 0, lent: 2 });
    t.tap('act'); // nothing left: this empties it again
    expect(units(t)).toEqual([3, 0]);
    expect(t.obj('<1').unpowered).toBe(true);
    t.tap('alt');
    t.game.visit.lightning.next = 0.01;
    t.run(0.05);
    expect(t.game.visit.lightning.next).toBeGreaterThan(LIGHTNING.every * 1.5);
  });
  it('do not take what Kip needs himself', () => {
    const t = open('f3_server');
    for (let i = 0; i < 2; i++) t.tap('act');
    t.tap('right');
    t.tap('act');
    t.game.kip.charge = BOARD.unit;
    t.tap('left');
    t.tap('right');
    t.tap('act');
    expect(units(t)[1]).toBe(0);
    expect(t.game.kip.charge).toBeGreaterThan(BOARD.unit - 1);
  });
});
