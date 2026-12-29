import { describe, expect, it } from 'vitest';
import { Controls, type Action } from '../src/core/input';
import type { SaveData } from '../src/core/save';
import { LOOP, STORY, VESPER } from '../src/core/tuning';
import { Game, type Ending } from '../src/game';
import { LEVELS, mapArea } from '../src/levels/areas';
import { COUNTED_LOGS } from '../src/story/voice';
import { greetingFor } from '../src/systems/station';
import { stationSave as start } from './bot';

function setup(save: SaveData) {
  const controls = new Controls();
  const lines: string[] = [];
  const endings: Ending[] = [];
  const game = new Game(controls, { ended: (e) => endings.push(e) }, save);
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
  game.continueStory();
  run(0.1);
  return { game, controls, lines, endings, run, tap, place };
}
const at = (area: string, name: string) => LEVELS.get(area)!.markers.find((m) => m.name === name)!.x;

describe('meeting Vesper', () => {
  const heard = COUNTED_LOGS.filter((id) => id !== 'VO_ARCEO_03');
  it('greets Kip by what he has done', () => {
    expect(greetingFor(start())).toBe('VO_VESPER_GREET_STRANGER');
    expect(greetingFor(start('station', { logsHeard: [...heard] }))).toBe('VO_VESPER_GREET_FRIEND');
    expect(greetingFor(start('station', { logsHeard: heard.slice(1) }))).toBe('VO_VESPER_GREET_STRANGER');
    expect(greetingFor(start('station', { logsHeard: [...heard], salvageCount: 3 }))).toBe(
      'VO_VESPER_GREET_WARY',
    );
  });
  it('plays the conversation once, shares 5% and opens the way to the hall', () => {
    const { game, lines, run, place, controls } = setup(start());
    place(78);
    controls.press('right');
    run(0.5);
    controls.releaseAll();
    expect(game.save.area).toBe('station'); // not before talking to Vesper
    const before = game.kip.charge;
    place(at('station', 'Y1') - 1);
    run(70);
    expect(lines).toEqual([
      'VO_VESPER_GREET_STRANGER',
      'VO_VESPER_THANKS',
      'VO_VESPER_ORDER',
      'VO_ARCEO_03',
      'VO_VESPER_SEEDS',
      'VO_VESPER_STORM',
    ]);
    expect(game.visit.talk).toBeNull();
    expect(before - game.kip.charge).toBeGreaterThan(VESPER.share - 0.1);
    expect(game.save.flags.logsHeard).toContain('VO_ARCEO_03');
    place(78);
    controls.press('right');
    run(0.5);
    expect(game.save.area).toBe('hall');
  });
});

describe('the generator hall', () => {
  it('has extra chargers only with power from the dam', () => {
    const working = (damFixed: boolean) =>
      setup(start('hall', { damFixed })).game.objs.filter((o) => o.kind === 'charger' && !o.unpowered).length;
    expect(working(false)).toBe(1);
    expect(working(true)).toBe(3);
  });
  it('opens the far door by radio, and keeps it open', () => {
    const { game, tap, run, place } = setup(start('hall', { tookRadio: true }));
    place(at('hall', 'Q1'));
    run(0.1);
    expect(game.world.get(90, 9)).toBe(':');
    expect(game.kip.prompt).toBe('callVesper');
    tap('act');
    expect(game.world.get(90, 9)).toBe('.');
    expect(setup(game.save).game.world.get(90, 9)).toBe('.');
  });
  it('needs all three fuses', () => {
    const { game, run, place } = setup(start('hall'));
    place(at('hall', 'G1'));
    run(0.1);
    expect(game.kip.prompt).toBeNull();
    expect(game.msg.text).toContain('three fuses');
  });
  it('counts as the station on the map', () => {
    expect(mapArea('hall')).toBe('station');
    expect(mapArea('hall_duo')).toBe('station');
    expect(mapArea('dam')).toBe('dam');
  });
});

describe('two robots', () => {
  const duo = () => setup(start('hall_duo', {}, true));
  it('switches with Tab, one robot at a time', () => {
    const { game, controls, run, tap } = duo();
    const kipX = game.kip.x;
    const vesperX = game.vesper!.x;
    tap('swap');
    controls.press('right');
    run(1);
    controls.releaseAll();
    expect(game.kip.x).toBeCloseTo(kipX, 1);
    const walked = game.vesper!.x - vesperX;
    expect(walked).toBeGreaterThan(2);
    expect(walked).toBeLessThan(VESPER.speed);
  });
  it('drains the shared battery when Vesper walks', () => {
    const { game, controls, run, tap } = duo();
    const idleFrom = game.kip.charge;
    run(1);
    const idle = idleFrom - game.kip.charge;
    tap('swap');
    const from = game.kip.charge;
    controls.press('right');
    run(1);
    expect(from - game.kip.charge).toBeGreaterThan(idle * 4);
  });
  it('holds the blast door only while Vesper stands there', () => {
    const { game } = duo();
    expect(game.world.get(19, 9)).toBe('|');
    game.vesper!.x = 17.7;
    expect(game.world.get(19, 9)).toBe('.');
    game.vesper!.x = 12;
    expect(game.world.get(19, 9)).toBe('|');
    game.kip.x = 19;
    expect(game.world.get(19, 9)).toBe('.'); // never shuts on Kip
  });
  it('never walks Vesper into the gap', () => {
    const { game, controls, run, tap } = duo();
    game.vesper!.x = 78;
    tap('swap');
    controls.press('right');
    run(4);
    expect(game.vesper!.x).toBeLessThan(84);
    expect(game.vesper!.y + game.vesper!.h).toBeCloseTo(STORY.floorRow, 1);
  });
  it('will not swing Kip away from a fuse he still needs', () => {
    const { game, run, place } = duo();
    game.vesper!.x = 80;
    place(81);
    run(0.1);
    expect(game.kip.prompt).toBeNull();
    expect(game.msg.text).toContain('still a fuse');
  });
});
