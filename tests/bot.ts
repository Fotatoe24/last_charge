import { ACTIONS, Controls, type Action } from '../src/core/input';
import { LOOP, STORY } from '../src/core/tuning';
import { Game, type Ending } from '../src/game';
import { isSolid } from '../src/world/world';

export interface BotResult {
  ending: Ending | null;
  seconds: number;
  minCharge: number;
  levels: number[];
  game: Game;
}

/** Holds right, hops walls and gaps, fills up at chargers, answers every choice with `choice`. */
export function playAct1(choice: 'act' | 'alt', limit = 240): BotResult {
  let ending: Ending | null = null;
  const controls = new Controls();
  const game = new Game(controls, { ended: (e) => (ending = e) });
  game.startStory();

  const set = (action: Action, on: boolean) => (on ? controls.press(action) : controls.release(action));
  const result: BotResult = { ending: null, seconds: 0, minCharge: Infinity, levels: [], game };
  let steps = 0;
  while (!ending && steps * LOOP.step < limit) {
    const { kip: k, world } = game;
    if (result.levels.at(-1) !== game.story.level) result.levels.push(game.story.level);
    result.minCharge = Math.min(result.minCharge, k.charge);

    const charging = game.objs.some((o) => o.kind === 'charger' && o.wasNear) && k.charge < k.cap - 0.5;
    const cleaning =
      game.objs.some((o) => o.kind === 'panel' && Math.abs(k.x - o.x) < 1) && !game.story.cleaned;
    set('right', !charging && !cleaning);

    const ahead = Math.floor(k.x + k.w + 0.6);
    const feet = Math.floor(k.y + k.h - 0.01);
    const wall = isSolid(world, ahead, feet);
    const gap = !isSolid(world, Math.floor(k.x + k.w + 0.1), STORY.floorRow) && feet === STORY.floorRow - 1;
    set('jump', k.ground && !charging && !cleaning && !controls.held('jump') && (wall || gap));

    const tap = steps % 20 === 0;
    set('act', cleaning || (choice === 'act' && tap && !!k.prompt));
    set('alt', choice === 'alt' && tap && !!k.prompt);

    game.update(LOOP.step);
    steps++;
  }
  for (const a of ACTIONS) controls.release(a);
  return { ...result, ending, seconds: steps * LOOP.step };
}
