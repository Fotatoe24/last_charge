import { describe, expect, it } from 'vitest';
import { Controls } from '../src/core/input';
import type { SaveData } from '../src/core/save';
import { BATTERY, LOOP } from '../src/core/tuning';
import { Game, type Ending } from '../src/game';
import { generate, newEndless } from '../src/modes/endless';

function setup() {
  const endings: Ending[] = [];
  const saves: SaveData[] = [];
  const controls = new Controls();
  const game = new Game(controls, {
    ended: (e) => endings.push(e),
    save: (s) => saves.push(structuredClone(s)),
  });
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += LOOP.step) game.update(LOOP.step);
  };
  return { game, controls, endings, saves, run };
}

describe('story', () => {
  it('shuts down at 0% and reboots at the last charger with 30%', () => {
    const { game, controls, endings, run } = setup();
    game.startStory();
    controls.press('right');
    run(1.1);
    controls.release('right');
    run(3);
    expect(game.kip.charge).toBe(BATTERY.startCapacity);
    game.kip.x = 13; // away from the charger, or it refills at once
    game.kip.charge = 0;
    run(1);
    expect(endings.map((e) => e.kind)).toEqual(['shutdown']);
    game.reboot();
    expect(game.kip).toMatchObject({ x: 8, charge: BATTERY.rebootCharge });
    expect(game.mode).toBe('story');
  });
});

describe('endless', () => {
  it('generates the same rooftops for the same seed', () => {
    const [a, b] = [newEndless(5), newEndless(5)];
    generate(a, 500);
    generate(b, 500);
    expect(a.cols).toEqual(b.cols);
    expect(a.chargers.length).toBeGreaterThan(2);
  });

  it('ends the run on a fall and records the best distance', () => {
    const { game, controls, endings, saves, run } = setup();
    game.startEndless(1);
    controls.press('right');
    run(6);
    expect(endings.map((e) => e.kind)).toEqual(['run']);
    expect(saves.at(-1)?.endlessBest).toBe(game.save.endlessBest);
    expect(game.save.endlessBest).toBeGreaterThan(5);
  });

  it('gives lift from the thruster only once it is unlocked', () => {
    const peak = (unlocked: boolean) => {
      const { game, controls, run } = setup();
      game.startEndless(1);
      run(0.1);
      game.endless!.unlocked = unlocked;
      controls.press('jump');
      run(0.3);
      controls.release('jump');
      controls.press('jump');
      let top = game.kip.y;
      for (let i = 0; i < 100; i++) {
        game.update(LOOP.step);
        top = Math.min(top, game.kip.y);
      }
      return top;
    };
    expect(peak(true)).toBeLessThan(peak(false) - 2);
  });
});
