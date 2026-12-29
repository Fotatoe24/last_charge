import { describe, expect, it } from 'vitest';
import { Controls, type Action } from '../src/core/input';
import { parseSave, type SaveData } from '../src/core/save';
import {
  DRAIN,
  GUST,
  LIGHTNING,
  LOAD,
  LOOP,
  SHELLS,
  STORY,
  THIN_ICE,
  TUNER,
  VESPER,
} from '../src/core/tuning';
import { Game } from '../src/game';
import { LEVELS, type AreaId } from '../src/levels/areas';
import { collectLogs } from '../src/systems/logs';
import { availableEndings } from '../src/story/endings';
import { isBlackout } from '../src/systems/station';
import { isAsking } from '../src/systems/talk';
import {
  gustAt,
  isDelivered,
  isFaltering,
  loadOf,
  partId,
  partsDelivered,
  TRIPS,
  type Trip,
} from '../src/systems/trips';
import { playStory, stationSave } from './bot';

const MET = ['station.M1#sneak', 'station.Y1'];
const at = (area: string, name: string) => LEVELS.get(area)!.markers.find((m) => m.name === name)!;

function setup(area: AreaId, flags: Partial<SaveData['flags']> = {}) {
  const controls = new Controls();
  const lines: string[] = [];
  const save = stationSave(area, { ...flags, resolved: [...MET, ...(flags.resolved ?? [])] });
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
  };
  const go = (area: string, name: string) => {
    const m = at(area, name);
    place(m.x, m.y + 1);
    run(0.1);
  };
  /** Turns the dial to a place, straight there, and waits for the signal. */
  const dialTo = (dial: number) => {
    game.visit.lightning.next = 6;
    game.visit.tuning!.dial = dial;
    run(TUNER.hold + 0.2);
  };
  game.continueStory();
  run(0.1);
  return { game, controls, lines, run, tap, place, go, dialTo };
}

describe('the station as a hub', () => {
  it('opens the three doors after the talk, and shuts them when the storm breaks', () => {
    const { game, go, tap } = setup('station');
    go('station', 'O2');
    expect(game.kip.prompt).toBe('lighthouse');
    tap('act');
    expect(game.save.area).toBe('lighthouse');
    const late = setup('station', { resolved: ['station.storm'] });
    late.go('station', 'O2');
    expect(late.game.kip.prompt).toBeNull();
    const early = setup('station');
    early.game.save.flags.resolved = [];
    early.go('station', 'O1');
    expect(early.game.kip.prompt).toBeNull();
  });
  it('holds the storm back until all three parts are here', () => {
    const walkOut = (trips: readonly Trip[]) => {
      const t = setup('station', {
        resolved: trips.flatMap((trip) => [partId(trip), `station.part.${trip}`, `station.told.${trip}`]),
      });
      t.place(at('station', 'E1').x - 1);
      t.game.note.t = 0;
      t.controls.press('right');
      t.run(1);
      return t;
    };
    const two = walkOut(['basement', 'antenna']);
    expect(two.lines).not.toContain('VO_VESPER_STORM');
    expect(two.game.note.text).toContain('2 of 3');
    expect(walkOut(TRIPS).lines).toContain('VO_VESPER_STORM');
  });
  it('lets a story that is already past the storm go on', () => {
    const save = stationSave('station', { resolved: [...MET, 'station.storm'] });
    const r = playStory({ choice: 'alt', save, limit: 60, stopAfter: 'station' });
    expect(r.game.save.area).toBe('hall');
  });
  it('sets the part down on coming home, by the exit or by the map', () => {
    const { game } = setup('lighthouse', { resolved: ['lighthouse.F1'] });
    expect(loadOf(game.save)).toBe(1);
    game.travelTo('station');
    expect(loadOf(game.save)).toBe(0);
    expect(isDelivered(game.save, 'lighthouse')).toBe(true);
    expect(partsDelivered(game.save)).toBe(1);
  });
});

describe('Vesper learns to read Kip', () => {
  const tell = (trip: Trip, turns: number) => {
    const t = setup('station', { resolved: [partId(trip)] });
    t.go('station', 'Y1');
    for (let i = 0; i < 200 && !isAsking(t.game.visit.talk); i++) t.run(0.25);
    t.run(0.5);
    for (let i = 0; i < turns; i++) t.tap('right');
    t.tap('act');
    for (let i = 0; i < 200 && t.game.visit.talk; i++) t.run(0.25);
    return t;
  };
  it('speaks about the basement after that trip only', () => {
    expect(tell('basement', 0).lines).toEqual(['VO_VESPER_BASEMENT', 'VO_VESPER_TALK_03']);
    expect(tell('antenna', 3).lines).toEqual(['VO_VESPER_TALK_04']);
  });
  it('tells each trip once', () => {
    const { game, run } = tell('lighthouse', 1);
    expect(game.save.flags.resolved).toContain('station.told.lighthouse');
    run(1);
    expect(game.visit.talk).toBeNull();
    expect(game.kip.prompt).toBe('reply');
  });
});

describe('the last return', () => {
  const ALL = TRIPS.flatMap((t) => [partId(t), `station.part.${t}`]);
  const told = (...trips: Trip[]) => trips.map((t) => `station.told.${t}`);
  const back = (flags: Partial<SaveData['flags']>) => {
    const t = setup('station', flags);
    t.go('station', 'Y1');
    const before = t.game.kip.charge;
    for (let i = 0; i < 400 && t.game.visit.talk; i++) {
      t.run(0.25);
      if (isAsking(t.game.visit.talk)) t.tap('act');
    }
    return { ...t, spent: before - t.game.kip.charge };
  };
  it('finds Vesper failing, takes 5% to keep it awake, and then the storm breaks', () => {
    const save = setup('station', { resolved: [...ALL, ...told('basement', 'lighthouse')] }).game.save;
    expect(isFaltering(save)).toBe(true);
    const { game, lines, spent } = back({ resolved: [...ALL, ...told('basement', 'lighthouse')] });
    expect(spent).toBeGreaterThan(VESPER.share - 0.1);
    expect(lines.at(-1)).toBe('VO_VESPER_STORM');
    expect(isBlackout(game)).toBe(true);
    expect(isFaltering(game.save)).toBe(false);
  });
  it('does not come before the last part', () => {
    const { game, spent } = back({ resolved: ['antenna.F1', 'station.part.antenna'] });
    expect(spent).toBeLessThan(1);
    expect(isBlackout(game)).toBe(false);
  });
});

describe("Rook's delivery", () => {
  const TWO = ['antenna', 'basement'].flatMap((t) => [`${t}.F1`, `station.part.${t}`, `station.told.${t}`]);
  const door = (flags: Partial<SaveData['flags']>) => {
    const t = setup('station', { rookState: 'freed', resolved: TWO, ...flags });
    t.go('station', 'R1');
    return t;
  };
  it('comes with the second part, and only from a Rook that was freed', () => {
    expect(door({}).game.kip.prompt).toBe('delivery');
    expect(door({}).lines).toContain('VO_ROOK_DELIVERY');
    expect(door({ crewState: 'tags' }).game.kip.prompt).toBe('deliveryCrew');
    expect(door({ rookState: 'stripped' }).game.kip.prompt).toBeNull();
    expect(door({ resolved: TWO.slice(0, 3) }).game.kip.prompt).toBeNull();
  });
  it.each([
    ['act', true, 'take'],
    ['alt', false, 'leave'],
  ] as const)('is settled for good by %s', (key, took, answer) => {
    const t = door({});
    t.tap(key);
    expect(t.game.save.flags.tookDelivery).toBe(took);
    expect(t.game.save.flags.resolved).toContain(`station.R1#${answer}`);
    expect(availableEndings(t.game.save).includes('both')).toBe(took);
    expect(availableEndings(t.game.save)).toContain('trade');
    t.game.continueStory();
    t.go('station', 'R1');
    expect(t.game.kip.prompt).toBeNull();
  });
  it('needs an answer before Kip leaves for the hall', () => {
    const leave = (extra: string[]) => {
      const t = setup('station', {
        rookState: 'freed',
        resolved: [...TWO, 'station.storm', ...extra],
      });
      t.place(at('station', 'E1').x - 1);
      t.game.note.t = 0;
      t.controls.press('right');
      t.run(1);
      return t.game;
    };
    expect(leave([]).save.area).toBe('station');
    expect(leave(['station.R1#leave']).save.area).toBe('hall');
  });
});

describe('the generator hall', () => {
  it('is a crossing with all three parts on his back', () => {
    const { game, go, tap } = setup('hall');
    expect(loadOf(game.save)).toBe(LOAD.hall);
    go('hall', 'G1');
    expect(game.kip.prompt).toBe('insertParts');
    tap('act');
    expect(loadOf(game.save)).toBe(0);
  });
  it.each([
    [false, 'ONE'],
    [true, 'TWO'],
  ])('shows on the display how far its power goes (dam %s)', (damFixed, units) => {
    const { game, go, tap } = setup('station', { damFixed, resolved: ['station.storm', 'station.power'] });
    go('station', 'L2');
    tap('act');
    expect(game.msg.text).toContain(units);
  });
});

describe('carrying a part', () => {
  const measure = (resolved: string[]) => {
    const t = setup('basement', { resolved });
    t.place(14);
    t.run(0.2);
    const { kip } = t.game;
    const from = kip.y;
    let top = from;
    t.controls.press('jump');
    for (let s = 0; s < 0.7; s += LOOP.step) {
      t.game.update(LOOP.step);
      if (s > 0.1) t.controls.release('jump');
      top = Math.min(top, kip.y);
    }
    t.controls.press('right');
    t.run(1);
    const before = kip.charge;
    t.run(1);
    return { hop: from - top, speed: kip.vx, drain: before - kip.charge };
  };
  it('means shorter hops, slower steps and more drain', () => {
    const free = measure([]);
    const loaded = measure(['basement.F1']);
    expect(loaded.hop).toBeLessThan(free.hop - 0.2);
    expect(loaded.hop).toBeGreaterThan(2); // still over two crates
    expect(loaded.speed).toBeLessThan(free.speed);
    expect(loaded.drain).toBeGreaterThan(free.drain * 1.1);
  });
});

describe('the frozen bay', () => {
  const thin = LEVELS.get('lighthouse')!.grid[10].indexOf('iiiiii');
  const cross = (stop: boolean, resolved: string[] = []) => {
    const t = setup('lighthouse', { resolved });
    t.place(thin - 5);
    t.controls.press('right');
    for (let i = 0; i < 2000 && t.game.kip.x < thin + 2; i++) t.game.update(LOOP.step);
    if (stop) {
      t.controls.releaseAll();
      t.game.kip.vx = 0;
    }
    let deepest = 0;
    for (let s = 0; s < 1.5; s += LOOP.step) {
      t.game.update(LOOP.step);
      deepest = Math.max(deepest, t.game.kip.y);
    }
    return { ...t, fell: deepest > STORY.floorRow };
  };
  it('holds a robot that keeps walking, and not one that stands still', () => {
    expect(cross(false).fell).toBe(false);
    expect(cross(true).fell).toBe(true);
  });
  it('does not hold him with the coil in his arms', () => {
    const t = setup('lighthouse', { resolved: ['lighthouse.F1'] });
    t.place(thin - 5);
    t.controls.press('right');
    let deepest = 0;
    for (let s = 0; s < 3; s += LOOP.step) {
      t.game.update(LOOP.step);
      deepest = Math.max(deepest, t.game.kip.y);
    }
    expect(deepest).toBeGreaterThan(STORY.floorRow);
  });
  it('puts him back on thick ice, and freezes over again', () => {
    const { game, controls, run } = cross(true);
    controls.releaseAll();
    run(2);
    const under = game.world.get(Math.floor(game.kip.x + 0.5), 10);
    expect(['^', '#']).toContain(under);
    run(THIN_ICE.refreeze + 1);
    expect(LEVELS.get('lighthouse')!.grid[10][thin + 2]).toBe('i');
    expect(game.world.get(thin + 2, 10)).toBe('i');
  });
  it("charges 2% for Dr. Vos's last log, which does not count", () => {
    const { game, go, tap } = setup('lighthouse');
    go('lighthouse', 'T1');
    expect(game.kip.prompt).toBe('play');
    const before = game.kip.charge;
    tap('act');
    expect(before - game.kip.charge).toBeGreaterThan(DRAIN.voiceLog - 0.1);
  });
});

describe('the antenna field', () => {
  it('blows in gusts, with a warning, and not behind cover', () => {
    expect(gustAt(0)).toBe(0);
    expect(gustAt(GUST.calm - 0.1)).toBe(-1);
    expect(gustAt(GUST.calm + 0.1)).toBe(1);
    const pushed = (x: number, floor: number) => {
      const { game, run, place } = setup('antenna');
      game.visit.time = GUST.calm + 0.1;
      place(x, floor);
      run(1);
      return x - game.kip.x;
    };
    expect(pushed(40, 8)).toBeGreaterThan(1.5);
    expect(pushed(56, 8)).toBeLessThan(0.1); // behind the crate
  });
  it("plays Dr. Arceo's hidden log when the dish points true, and only then lets go of the breaker", () => {
    const { game, go, tap, lines, dialTo } = setup('antenna');
    go('antenna', 'F1');
    expect(game.kip.prompt).toBeNull();
    go('antenna', 'Q1');
    tap('act');
    expect(game.visit.tuning).not.toBeNull();
    const before = game.kip.charge;
    dialTo(TUNER.dish.find((s) => s.real)!.at);
    expect(lines).toEqual(['VO_ARCEO_04']);
    expect(before - game.kip.charge).toBeLessThan(1); // free
    go('antenna', 'F1');
    expect(game.kip.prompt).toBe('takePart');
  });
  it('hears the Aurora deeper down, for those who keep listening', () => {
    const { game, go, tap, lines, dialTo } = setup('antenna', { resolved: ['antenna.Q1'] });
    go('antenna', 'Q1');
    expect(game.kip.prompt).toBe('tuneDeep');
    tap('act');
    dialTo(TUNER.deep.find((s) => s.real)!.at);
    expect(lines).toEqual(['VO_AURORA_01']);
    expect(collectLogs(game.save).map((e) => e.line?.id)).toContain('VO_AURORA_01');
  });
  it('knocks the needle off when lightning strikes the dish', () => {
    const { game, go, tap, run } = setup('antenna');
    go('antenna', 'Q1');
    tap('act');
    game.visit.lightning.next = 0.2;
    const before = game.kip.charge;
    run(0.21);
    expect(game.visit.tuning!.dial).toBeCloseTo(TUNER.thrown, 1);
    expect(before - game.kip.charge).toBeCloseTo(DRAIN.jolt, 0);
    expect(game.visit.lightning.next).toBeGreaterThan(LIGHTNING.every - 1);
  });
});

describe('the basement', () => {
  it('counts 214 shells on the way to the part', () => {
    const { game, controls, place, run } = setup('basement');
    place(SHELLS.from + 10);
    run(0.1);
    expect(game.visit.shells).toBeGreaterThan(20);
    expect(game.visit.shells).toBeLessThan(SHELLS.count);
    place(SHELLS.to);
    controls.press('right');
    run(0.3);
    expect(game.visit.shells).toBe(214);
    expect(game.save.flags.kipLog).toEqual(['shellCount', 'signalCost']);
    expect(game.task).toBe('keepVesperDoubt');
  });
});

describe('the truth', () => {
  it('takes both the manifest and the hidden log', () => {
    const read = (logsHeard: string[]) => {
      const t = setup('lighthouse', { logsHeard });
      t.go('lighthouse', 'N2');
      t.tap('act');
      return t.game.save;
    };
    expect(read([]).flags.truthFound).toBe(false);
    const save = read(['VO_ARCEO_04']);
    expect(save.flags.truthFound).toBe(true);
    expect(parseSave(JSON.stringify(save)).flags.truthFound).toBe(true);
    expect(parseSave('{"version":1,"flags":{}}').flags.truthFound).toBe(false);
  });
});

describe.each([
  ['with the thruster', true, 'act'],
  ['without the thruster', false, 'alt'],
] as const)('bot, %s', (_name, thruster, choice) => {
  it('brings all three parts home', () => {
    const save = stationSave('station', { wardenMethod: thruster ? 'none' : 'thruster' });
    save.upgrades.thruster = thruster;
    const r = playStory({ choice, save, limit: 500, stopAfter: 'antenna' });
    expect(partsDelivered(r.game.save)).toBe(3);
    expect(r.falls).toBe(0);
    expect(r.minCharge).toBeGreaterThan(20);
    expect(r.game.save.flags.truthFound).toBe(choice === 'act');
  });
});
