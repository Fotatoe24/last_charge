import './ui/style.css';
import { GameAudio } from './core/audio';
import { bindKeyboard, Controls, createGamepadPoller } from './core/input';
import { startLoop } from './core/loop';
import { loadSave, writeSave } from './core/save';
import { Game, type GameHooks } from './game';
import { render } from './render/render';
import { fraction } from './systems/battery';
import { createScreens } from './ui/screens';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const ctx = canvas.getContext('2d')!;

const coarse = matchMedia('(pointer: coarse)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const audio = new GameAudio();
for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, () => audio.unlock());

const controls = new Controls();
const hooks: GameHooks = {
  ended: (ending) => screens.showEnding(ending),
  sound: (sound, strength) => audio.play(sound, strength),
  save: writeSave,
};
const game = new Game(controls, hooks, loadSave());

const screens = createScreens(document.querySelector<HTMLElement>('#screen')!, game, controls);
screens.showMenu();

bindKeyboard(controls, () => game.playing);
const pollGamepad = createGamepadPoller(controls);

startLoop(
  () => {
    const started = pollGamepad();
    if (controls.pressed('pause')) screens.back();
    else if (!game.playing) screens.navigate(started);
  },
  (dt) => game.update(dt),
  () => {
    render(ctx, game, { touch: coarse.matches, calm: reducedMotion.matches });
    audio.setLoops({
      charging: game.playing && game.charging,
      charge: fraction(game.kip),
      boosting: game.playing && game.kip.boosting,
    });
  },
);
