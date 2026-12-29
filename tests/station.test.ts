import { describe, expect, it } from 'vitest';
import { Controls, type Action } from '../src/core/input';
import type { SaveData } from '../src/core/save';
import { LOOP, ROOF, STORY, VESPER } from '../src/core/tuning';
import { Game, type Ending } from '../src/game';
import { LEVELS, mapArea } from '../src/levels/areas';
import { COUNTED_LOGS } from '../src/story/voice';
import { greetingFor, isBlackout } from '../src/systems/station';
import { deliveredId, partId, toldId, TRIPS } from '../src/systems/trips';
import { isAsking } from '../src/systems/talk';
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
  /** Plays the whole first meeting, past the Warden, and always answers yes. */
  const meet = () => {
    game.objs.find((o) => o.kind === 'warden')!.done = true;
    place(at('station', 'Y1') - 1);
    run(0.1);
    for (let i = 0; i < 400 && game.visit.talk; i++) {
      run(0.5);
      if (isAsking(game.visit.talk)) tap('act');
    }
  };
  return { game, controls, lines, endings, run, tap, place, meet };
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
    const { game, lines, run, place, controls, meet } = setup(start());
    place(at('station', 'E1') - 1);
    controls.press('right');
    run(0.5);
    controls.releaseAll();
    expect(game.save.area).toBe('station'); // not before talking to Vesper
    const before = game.kip.charge;
    meet();
    expect(lines).toEqual([
      'VO_VESPER_GREET_STRANGER',
      'VO_VESPER_TALK_01',
      'VO_VESPER_THANKS',
      'VO_VESPER_ORDER',
      'VO_ARCEO_03',
      'VO_VESPER_SEEDS',
    ]);
    expect(game.visit.talk).toBeNull();
    expect(before - game.kip.charge).toBeGreaterThan(VESPER.share - 0.1);
    expect(game.save.flags.logsHeard).toContain('VO_ARCEO_03');
    expect(isBlackout(game)).toBe(false); // the long night first
    for (const trip of TRIPS) game.save.flags.resolved.push(partId(trip), deliveredId(trip), toldId(trip));
    place(at('station', 'E1') - 1);
    controls.press('right');
    run(1);
    expect(lines.at(-1)).toBe('VO_VESPER_STORM');
    expect(isBlackout(game)).toBe(true);
    run(9);
    expect(game.save.area).toBe('hall');
  });
});

describe('the new storyline in the station', () => {
  const talk = (flags: Partial<SaveData['flags']>) => {
    const { lines, meet } = setup(start('station', flags));
    meet();
    return lines.filter((id) => !id.startsWith('VO_VESPER_TALK'));
  };
  it("adds Vesper's lines about Pip and the relay after Dr. Arceo's", () => {
    expect(talk({ pipCarried: true, relayOn: true }).slice(3, 7)).toEqual([
      'VO_ARCEO_03',
      'VO_VESPER_PIP',
      'VO_VESPER_RELAY',
      'VO_VESPER_SEEDS',
    ]);
    expect(talk({ relayOn: true })).not.toContain('VO_VESPER_PIP');
    const line = 'VO_VESPER_SEEDLING';
    expect(talk({ relayOn: true, seedling: true }).slice(4, 7)).toEqual([
      'VO_VESPER_RELAY',
      line,
      'VO_VESPER_SEEDS',
    ]);
  });
  it("shows Dr. Vos's sealed terminal only with the signal booster, for free", () => {
    const save = start();
    const { game, lines, run, tap, place } = setup(save);
    place(at('station', 'T1'));
    run(0.1);
    expect(game.kip.prompt).toBe('playFree');
    const before = game.kip.charge;
    tap('act');
    expect(lines).toContain('VO_VOS_04');
    expect(before - game.kip.charge).toBeLessThan(0.1);
    save.upgrades.booster = false;
    save.flags.resolved = [];
    const without = setup(save);
    without.place(at('station', 'T1'));
    without.run(0.1);
    expect(without.game.kip.prompt).toBeNull();
  });
  it.each(['hall', 'hall_duo'])('drops the roof in %s, unless Rook holds it', (area) => {
    const under = (rookState: string) => {
      const t = setup(start(area, { rookState }, area === 'hall_duo'));
      t.place(at(area, 'M1') + 0.8);
      const before = t.game.kip.charge;
      t.run(4);
      return { ...t, lost: before - t.game.kip.charge };
    };
    const held = under('freed');
    expect(held.lines).toContain('VO_ROOK_ROOF');
    expect(held.lost).toBeLessThan(2);
    const falls = under('none');
    expect(falls.lines).not.toContain('VO_ROOK_ROOF');
    expect(falls.lost).toBeGreaterThan(ROOF.hit);
    const again = setup(falls.game.save);
    again.place(at(area, 'M1') + 0.8);
    const before = again.game.kip.charge;
    again.run(4);
    expect(before - again.game.kip.charge).toBeLessThan(2);
  });
  it('never lets the roof take the last of the battery', () => {
    const { game, run, place } = setup(start('hall'));
    place(at('hall', 'M1') + 0.8);
    game.kip.charge = 4;
    run(3);
    expect(game.kip.dead).toBe(false);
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
    expect(game.note.text).toContain('three fuses');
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
    expect(game.note.text).toContain('still a fuse');
  });
});
