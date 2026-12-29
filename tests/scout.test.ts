import { describe, expect, it } from 'vitest';
import type { Sound } from '../src/core/audio';
import { debugDefaults, debugSave } from '../src/core/debug';
import { Controls, type Action } from '../src/core/input';
import { emptySave, parseSave, type SaveData } from '../src/core/save';
import { BATTERY, LOOP, SCOUT, SONG, STORY } from '../src/core/tuning';
import { Game } from '../src/game';
import { LEVELS, type AreaId } from '../src/levels/areas';
import { collectLogs } from '../src/systems/logs';
import { canScout } from '../src/systems/scout';
import { SONG_END } from '../src/systems/song';
import { isSolid } from '../src/world/world';

const at = (area: string, name: string) => LEVELS.get(area)!.markers.find((m) => m.name === name)!;

function setup(area: AreaId, flags: Partial<SaveData['flags']> = {}, syncLink = false) {
  const options = debugDefaults();
  options.upgrades.syncLink = syncLink;
  const save = debugSave(emptySave(), area, options);
  Object.assign(save.flags, flags);
  const controls = new Controls();
  const sounds: { sound: Sound; strength: number }[] = [];
  const game = new Game(controls, { sound: (sound, strength) => sounds.push({ sound, strength }) }, save);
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
    run(0.6);
  };
  /** Steers Spark there with the keys, sideways first and then up or down. */
  const flyTo = (x: number, y: number, seconds = 8) => {
    const s = game.spark!;
    for (let t = 0; t < seconds && Math.hypot(s.x - x, s.y - y) > 0.4; t += LOOP.step) {
      const set = (a: Action, on: boolean) => (on ? controls.press(a) : controls.release(a));
      set('right', x - s.x > 0.2);
      set('left', s.x - x > 0.2);
      set('jump', s.y > y);
      game.update(LOOP.step);
    }
    controls.releaseAll();
    return Math.hypot(s.x - x, s.y - y) <= 0.4;
  };
  game.continueStory();
  run(0.1);
  return { game, controls, sounds, run, tap, place, flyTo };
}

describe('scout mode', () => {
  it('belongs to players who shared their charge, from the metro on', () => {
    expect(canScout(setup('downtown').game)).toBe(false);
    expect(canScout(setup('metro').game)).toBe(true);
    expect(canScout(setup('metro', { sharedDrone: false }).game)).toBe(false);
    expect(canScout(setup('hall').game)).toBe(true);
    expect(canScout(setup('hall_duo', {}, true).game)).toBe(false);
    const { game, tap } = setup('downtown');
    tap('swap');
    expect(game.visit.scouting).toBe(false);
    expect(game.note.text).toContain('not ready');
  });
  it('moves Spark and not Kip, on its own battery', () => {
    const { game, tap, controls, run } = setup('metro');
    tap('swap');
    const [kip, spark, charge] = [game.kip.x, game.spark!.x, game.kip.charge];
    controls.press('right');
    run(2);
    expect(game.kip.x).toBeCloseTo(kip, 3);
    expect(game.spark!.x).toBeGreaterThan(spark + 8);
    expect(game.save.flags.sparkCharge).toBeCloseTo(SCOUT.units - 2 * SCOUT.drain, 0);
    expect(charge - game.kip.charge).toBeLessThan(1);
    controls.releaseAll();
    tap('swap');
    controls.press('right');
    run(0.5);
    expect(game.kip.x).toBeGreaterThan(kip + 1);
  });
  it('sends Spark home when it is empty, and refills it one unit for one unit', () => {
    const { game, tap, run, place } = setup('metro', { sparkCharge: 3 });
    place(16);
    game.save.flags.sparkCharge = 3;
    tap('swap');
    run(3.2);
    expect(game.visit.scouting).toBe(false);
    const [mine, its] = [game.kip.charge, game.save.flags.sparkCharge];
    run(1);
    const gained = game.save.flags.sparkCharge - its;
    expect(gained).toBeGreaterThan(3);
    expect(mine - game.kip.charge).toBeCloseTo(gained + 0.2, 0);
    game.kip.charge = 10;
    game.save.flags.sparkCharge = 1;
    run(1);
    expect(game.save.flags.sparkCharge).toBe(1); // Kip needs the rest himself
    tap('swap');
    expect(game.visit.scouting).toBe(false);
    expect(game.note.text).toContain('empty');
  });
  it('stays on its leash, and out of water and pits', () => {
    const { game, tap, controls, run, place } = setup('metro');
    place(45);
    tap('swap');
    controls.press('right');
    controls.press('down');
    run(6);
    expect(game.spark!.x).toBeLessThanOrEqual(game.kip.x + 0.5 + SCOUT.leash + 0.01);
    expect(game.spark!.y).toBeLessThanOrEqual(SCOUT.bottom);
  });
  it('brings Kip a battery cell', () => {
    const { game, tap, place, flyTo, run } = setup('metro');
    const cell = at('metro', '+1');
    place(27);
    tap('swap');
    expect(flyTo(cell.x + 0.5, cell.y + 0.2)).toBe(true);
    expect(game.spark!.carrying?.id).toBe('metro.+1');
    expect(game.save.flags.resolved).not.toContain('metro.+1');
    game.kip.charge = 50;
    tap('swap');
    run(3);
    expect(game.save.flags.resolved).toContain('metro.+1');
    expect(game.kip.charge).toBeGreaterThan(50 + BATTERY.cell - SCOUT.units);
  });
  it('comes back when Kip runs dry', () => {
    const { game, tap, run } = setup('metro');
    tap('swap');
    game.kip.charge = 0.01;
    run(0.3);
    expect(game.visit.scouting).toBe(false);
  });
  it('does not press things that stand next to Kip', () => {
    const { game, tap, place } = setup('metro');
    place(at('metro', 'N1').x);
    tap('swap');
    game.spark!.x = game.kip.x + 8;
    game.spark!.y = 6;
    tap('act');
    expect(game.save.flags.resolved).not.toContain('metro.N1');
  });
});

describe('the ways only Spark can take', () => {
  it('slides a bridge over the wide gap in the metro', () => {
    const { game, tap, place, flyTo, run, controls } = setup('metro');
    const sw = at('metro', '*1');
    place(41);
    expect(isSolid(game.world, 43, 5)).toBe(true); // the grate stops Kip
    expect(isSolid(game.world, 66, 10)).toBe(false);
    tap('swap');
    expect(flyTo(41.5, 5.5)).toBe(true);
    expect(flyTo(sw.x + 0.5, 5.5)).toBe(true);
    expect(game.kip.prompt).toBe('flip');
    tap('act');
    expect(isSolid(game.world, 66, 10)).toBe(true);
    tap('swap');
    place(62.5);
    controls.press('right');
    run(1.5);
    expect(game.kip.x).toBeGreaterThan(70);
    game.continueStory();
    expect(isSolid(game.world, 66, 10)).toBe(true);
  });
  it('stops the crushers for good', () => {
    const { game, tap, place, flyTo, run } = setup('scrapyard', { resolved: ['spark.brave'] });
    place(73);
    tap('swap');
    expect(flyTo(at('scrapyard', '*1').x + 0.5, 8)).toBe(true);
    tap('act');
    tap('swap');
    game.kip.x = at('scrapyard', 'M1').x;
    run(8);
    expect(game.kip.dead).toBe(false);
    game.continueStory();
    expect(game.objs.filter((o) => o.kind === 'crusher').every((o) => o.done)).toBe(true);
  });
  it('finds the birthday in Port Halden, which Kip can reach as well', () => {
    const spark = setup('halden');
    const find = at('halden', '$1');
    spark.place(20);
    spark.tap('swap');
    expect(spark.flyTo(21, 9.5)).toBe(true);
    expect(spark.flyTo(find.x + 0.5, 9.5)).toBe(true);
    spark.tap('act');
    expect(spark.game.msg.text).toContain('PIP IS 3 TODAY');
    expect(collectLogs(spark.game.save).some((e) => e.text.includes('PIP IS 3'))).toBe(true);

    const kip = setup('halden', { sharedDrone: false });
    kip.place(32.2);
    kip.controls.press('left');
    kip.run(1);
    kip.controls.releaseAll();
    kip.game.kip.x = find.x;
    kip.run(0.1);
    kip.tap('act');
    expect(kip.game.msg.text).toContain('PIP IS 3 TODAY');
    // And out again, over the north side
    kip.place(32.5);
    kip.controls.press('right');
    kip.controls.press('jump');
    kip.run(1.5);
    expect(kip.game.kip.x).toBeGreaterThan(34);
  });
});

describe('how Spark grows', () => {
  it('does not scout in the scrapyard until Kip has gone first', () => {
    const { game, tap, place } = setup('scrapyard');
    tap('swap');
    expect(game.visit.scouting).toBe(false);
    expect(game.note.text).toContain('crane');
    place(41);
    expect(game.save.flags.kipLog).toContain('sparkBrave');
    tap('swap');
    expect(game.visit.scouting).toBe(true);
  });
  it('hides behind Kip at first, and flies ahead from the metro on', () => {
    const early = setup('downtown');
    early.place(6);
    early.run(1);
    expect(early.game.spark!.x).toBeLessThan(early.game.kip.x + 0.5);
    const late = setup('metro');
    late.place(17);
    late.run(1);
    expect(late.game.spark!.x).toBeGreaterThan(late.game.kip.x + 1);
  });
  it('plays back what it hears on the highway', () => {
    const { game, sounds, place } = setup('highway');
    place(27);
    expect(sounds.map((s) => s.sound)).toContain('mimicAlarm');
    expect(game.save.flags.kipLog).toEqual(expect.arrayContaining(['heardAlarm', 'notAlarm']));
    expect(sounds.map((s) => s.sound)).not.toContain('mimicBell');
    place(59);
    expect(sounds.map((s) => s.sound)).toContain('mimicBell');
  });
  it('recognises the crew before Kip does', () => {
    const { game, place } = setup('pass');
    place(at('pass', 'K1').x - 9, 5);
    expect(game.save.flags.kipLog).toContain('sparkMark');
    expect(game.save.flags.kipLog).not.toContain('crewFound');
  });
});

describe('the song', () => {
  const night = (flags: Partial<SaveData['flags']> = {}) => {
    const t = setup('highway', flags);
    const c = at('highway', 'C2');
    t.place(c.x);
    t.game.kip.charge = 40;
    return t;
  };
  const notes = (t: ReturnType<typeof setup>) =>
    t.sounds.filter((s) => s.sound === 'song').map((s) => s.strength);
  it('plays twice, and the battery is full when it ends', () => {
    const t = night();
    t.run(SONG_END - 3);
    expect(t.game.save.flags.kipLog).toContain('audioUnknown');
    expect(t.game.kip.charge).toBeLessThan(t.game.kip.cap - 3);
    t.run(3);
    const once = SONG.notes.map((_, i) => i);
    expect(notes(t)).toEqual([...once, ...once]);
    expect(t.game.save.flags.kipLog).toContain('audioStillUnknown');
    expect(t.game.kip.charge).toBeGreaterThan(t.game.kip.cap - 1);
    t.run(5);
    expect(notes(t)).toHaveLength(once.length * 2);
  });
  it('stops when Kip walks away, and starts over when he comes back', () => {
    const t = night();
    t.run(5);
    const heard = notes(t).length;
    t.place(at('highway', 'C2').x - 6);
    t.run(5);
    expect(notes(t)).toHaveLength(heard);
    t.place(at('highway', 'C2').x);
    t.run(3);
    expect(notes(t)[heard]).toBe(0);
  });
  it('is only for those who have Spark', () => {
    const t = night({ sharedDrone: false });
    t.run(5);
    expect(notes(t)).toEqual([]);
    expect(t.game.kip.charge).toBeGreaterThan(t.game.kip.cap - 1);
  });
});

it('keeps the charge of Spark in the save, within its limits', () => {
  const save = emptySave();
  expect(save.flags.sparkCharge).toBe(SCOUT.units);
  save.flags.sparkCharge = 500;
  expect(parseSave(JSON.stringify(save)).flags.sparkCharge).toBe(SCOUT.units);
});
