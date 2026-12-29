import './ui/style.css';
import { GameAudio } from './core/audio';
import { bindKeyboard, Controls, createGamepadPoller } from './core/input';
import { startLoop } from './core/loop';
import { loadSave, writeSave } from './core/save';
import { RecordedVoice } from './core/voice';
import { Game, type GameHooks } from './game';
import { render } from './render/render';
import { fraction } from './systems/battery';
import { rampAt } from './world/world';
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
const recordings = new RecordedVoice(audio);
const game = new Game(controls, hooks, loadSave(), recordings);
audio.setVoiceVolume(game.save.settings.voiceVolume);

const root = document.querySelector<HTMLElement>('#screen')!;
const screens = createScreens(root, game, controls, {
  voices: recordings,
  settingsChanged: () => audio.setVoiceVolume(game.save.settings.voiceVolume),
});
screens.showMenu();

bindKeyboard(controls, () => game.playing || game.mode === 'intro');
const pollGamepad = createGamepadPoller(controls);

startLoop(
  () => {
    const started = pollGamepad();
    if (controls.pressed('pause')) screens.back();
    else if (!game.playing) screens.navigate(started);
  },
  (dt) => game.update(dt),
  () => {
    root.classList.toggle('scanner', game.save.upgrades.scanner);
    root.classList.toggle('duo', game.vesper !== null);
    render(ctx, game, { touch: coarse.matches, calm: reducedMotion.matches });
    audio.setLoops({
      charging: game.playing && game.charging,
      charge: fraction(game.kip),
      wind: !game.playing || !game.world.cold ? 0 : 0.4 + 0.6 * rampAt(game.world.storm, game.kip.x),
      machines: game.playing && game.world.theme === 'dam',
      boosting: game.playing && game.kip.boosting,
      speaking: game.voice.speaking,
    });
  },
);
