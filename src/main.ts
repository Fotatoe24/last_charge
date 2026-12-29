import './ui/style.css';
import { playPing } from './core/audio';
import { bindKeyboard, Controls, createGamepadPoller } from './core/input';
import { startLoop } from './core/loop';
import { loadBest, saveBest } from './core/save';
import { Game } from './game';
import { render } from './render/render';
import { createScreens } from './ui/screens';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const ctx = canvas.getContext('2d')!;

const controls = new Controls();
const game = new Game(controls, {
  ended: (ending) => screens.showEnding(ending),
  ping: playPing,
  newBest: saveBest,
});
game.best = loadBest();

const screens = createScreens(document.querySelector<HTMLElement>('#screen')!, game, controls);
screens.showMenu();

bindKeyboard(controls, () => game.playing);
const pollGamepad = createGamepadPoller(controls);

startLoop(
  () => {
    const started = pollGamepad();
    if (!game.playing) screens.navigate(started);
    else if (controls.pressed('pause')) screens.showMenu();
  },
  (dt) => game.update(dt),
  () => render(ctx, game),
);
