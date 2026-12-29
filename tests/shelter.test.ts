import { describe, expect, it } from 'vitest';
import { debugDefaults, debugSave } from '../src/core/debug';
import { Controls, type Action } from '../src/core/input';
import { emptySave, type SaveData } from '../src/core/save';
import { DRAIN, HEAT, LOOP, SHELTER } from '../src/core/tuning';
import { Game } from '../src/game';
import { AREA_ORDER, LEVELS, type AreaId } from '../src/levels/areas';
import { collectObjects, collectRadio } from '../src/systems/shelter';
import { playStory, stationSave } from './bot';

function setup(area: AreaId, edit?: (save: SaveData) => void) {
  const options = debugDefaults();
  options.damFixed = options.sharedDrone = options.upgrades.syncLink = false;
  const save = debugSave(emptySave(), area, options);
  edit?.(save);
  const controls = new Controls();
  let opened = 0;
  const sounds: string[] = [];
  const game = new Game(controls, { shelter: () => opened++, sound: (s) => sounds.push(s) }, save);
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += LOOP.step) game.update(LOOP.step);
  };
  const tap = (action: Action) => {
    controls.press(action);
    game.update(LOOP.step);
    controls.release(action);
    game.update(LOOP.step);
  };
  const place = (x: number, floor = 10) => {
    game.kip.x = x;
    game.kip.y = floor - game.kip.h;
    game.kip.vx = game.kip.vy = 0;
    run(0.05);
  };
  game.continueStory();
  run(0.1);
  return { game, controls, run, tap, place, sounds, opened: () => opened };
}
const shelterOf = (area: string) => LEVELS.get(area)!.markers.find((m) => m.char === ']')!;

describe('shelters', () => {
  it('stand once in every region, on solid ground and beside a charger', () => {
    const tower = ['f1_offices', 'f2_break', 'f3_server', 'roof'];
    for (const area of AREA_ORDER.filter((a) => !tower.includes(a))) {
      const { markers, grid } = LEVELS.get(area)!;
      const all = markers.filter((m) => m.char === ']');
      expect(all, area).toHaveLength(1);
      const { x, y } = all[0];
      for (const dx of [-1, 0, 1]) expect(grid[y + 1][x + dx], `${area} ${x + dx}`).toBe('#');
      expect(markers.some((m) => m.char === 'C' && Math.abs(m.x - x) <= SHELTER.charger)).toBe(true);
    }
  });
  it('wait in the dark for a little charge, then open, save and stay lit', () => {
    const { game, tap, place, opened } = setup('metro');
    place(shelterOf('metro').x);
    expect(game.kip.prompt).toBe('wakeShelter');
    const before = game.kip.charge;
    tap('act');
    expect(before - game.kip.charge).toBeCloseTo(DRAIN.shelter, 1);
    expect(opened()).toBe(0);
    expect(game.kip.prompt).toBe('shelter');
    tap('act');
    expect(opened()).toBe(1);
    expect(game.mode).toBe('paused');
    expect(game.save.checkpoint).toEqual({ area: 'metro', x: 8 });
    const { charge } = game.kip;
    game.update(1);
    expect(game.kip.charge).toBe(charge);
    game.resume();
    game.continueStory();
    place(shelterOf('metro').x);
    expect(game.kip.prompt).toBe('shelter');
  });
  it('do not take the last charge', () => {
    const { game, tap, place } = setup('metro');
    place(shelterOf('metro').x);
    game.kip.charge = DRAIN.shelter;
    tap('act');
    expect(game.kip.prompt).toBe('wakeShelter');
    expect(game.note.text).toContain('Not enough charge');
  });
  it('light up by themselves once the dam runs, and Spark says hello', () => {
    const { game, place, sounds } = setup('halden', (s) => {
      s.flags.damFixed = s.flags.sharedDrone = true;
    });
    sounds.length = 0;
    place(shelterOf('halden').x);
    expect(game.kip.prompt).toBe('shelter');
    expect(sounds.filter((s) => s === 'chirpHappy')).toHaveLength(1);
  });
  it('hold what Kip has found, and nothing he has not', () => {
    const save = emptySave();
    expect([...collectRadio(save), ...collectObjects(save)]).toEqual([]);
    save.upgrades.tuner = true;
    Object.assign(save.flags, {
      seedling: true,
      pipCarried: true,
      crewState: 'tags',
      relayOn: true,
      wardenMethod: 'trick',
      logsHeard: ['VO_ARCEO_02', 'VO_ARCEO_04'],
      resolved: ['roof.P1', 'metro.N1', 'dam.N2', 'highway.@1#take', 'halden.$1', 'pass.O1#leave'],
    });
    expect(collectObjects(save).map((e) => e.place)).toEqual([
      'Nell’s drawings',
      'Package 104',
      'The seedling',
      'Four ID tags',
      'A paper crown',
      'Pip’s memory chip',
    ]);
    expect(collectObjects(save)[0].about).toBe('2 / 6');
    const radio = collectRadio(save);
    expect(radio).toHaveLength(7);
    expect(radio.every((e) => e.sound || e.line)).toBe(true);
    save.flags.packageDelivered = true;
    expect(collectObjects(save).map((e) => e.place)).not.toContain('Package 104');
  });
});

describe('heat', () => {
  const noCoil = (s: SaveData) => void (s.upgrades.heatCoil = false);
  const hop = (t: ReturnType<typeof setup>) => {
    t.controls.press('jump');
    t.game.update(LOOP.step);
    t.controls.release('jump');
    return -t.game.kip.vy;
  };
  it('runs out in the cold, and makes hops shorter', () => {
    const warm = setup('pass', noCoil);
    warm.place(20 - 4);
    const high = hop(warm);
    const t = setup('pass', noCoil);
    t.place(20 - 4);
    t.run(HEAT.lasts + 1);
    expect(t.game.kip.heat).toBe(0);
    expect(t.game.kip.stiff).toBe(1);
    expect(t.game.note.text).toContain('stiff');
    expect(hop(t)).toBeLessThan(high * 0.93);
  });
  it('comes back in a warm vent', () => {
    const t = setup('pass', noCoil);
    t.place(24, 9);
    t.game.kip.heat = 0;
    t.run(1 / HEAT.vent + 0.2);
    expect(t.game.kip.heat).toBe(1);
    expect(t.game.kip.stiff).toBe(0);
  });
  it('comes back with the coil when Kip stands still, for charge', () => {
    const t = setup('pass');
    t.place(16);
    t.game.kip.heat = 0.2;
    const before = t.game.kip.charge;
    t.run(3);
    expect(t.game.kip.heat).toBeGreaterThan(0.9);
    expect(before - t.game.kip.charge).toBeGreaterThan(2);
    t.game.kip.heat = 0.2;
    t.game.kip.charge = HEAT.spare - 1;
    t.run(3);
    expect(t.game.kip.heat).toBeLessThan(0.2);
  });
  it('does not exist where it is not cold', () => {
    const t = setup('dam');
    t.run(5);
    expect(t.game.kip.heat).toBe(1);
  });
  // However cold Kip is, every hop on the way stays possible.
  const frozen = (area: string, save: SaveData) =>
    playStory({
      choice: 'act',
      save: { ...save, area, checkpoint: { area, x: 3 } },
      stopAfter: area,
      each: (game) => void (game.kip.heat = 0),
    });
  it.each(['pass', 'halden'] as const)('never closes the way through %s', (area) => {
    const save = stationSave(area);
    save.furthest = area;
    save.upgrades.heatCoil = area !== 'pass';
    const r = frozen(area, save);
    expect(r.ending).toBeNull();
    expect(r.game.save.area).not.toBe(area);
    expect(r.falls).toBe(0);
  });
  it.each(['lighthouse', 'antenna', 'hall'] as const)('never closes the way through %s', (area) => {
    const all = ['basement', 'lighthouse', 'antenna'];
    const done = area === 'hall' ? all : all.filter((t) => t !== area);
    const resolved = ['station.M1#sneak', 'station.Y1', ...(area === 'hall' ? ['station.storm'] : [])];
    for (const t of done) resolved.push(`${t}.F1`, `station.part.${t}`, `station.told.${t}`);
    const r = frozen(area, stationSave(area, { wardenMethod: 'sneak', resolved }));
    expect(r.ending).toBeNull();
    expect(r.game.save.area).toBe('station');
  });
});
