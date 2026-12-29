import { isBlackout } from './systems/station';
import { isFaltering } from './systems/trips';
import './ui/style.css';
import { GameAudio, type Loops } from './core/audio';
import { keyBindings, keyLabel, mainKey } from './core/keys';
import { TOUCH_LABELS } from './story/dialogue';
import { loadFonts } from './ui/fonts';
import { bindKeyboard, Controls, createGamepadPoller } from './core/input';
import { startLoop } from './core/loop';
import { loadSave, writeSave } from './core/save';
import { RecordedVoice } from './core/voice';
import { Game, type GameHooks } from './game';
import { canSwap } from './modes/finale';
import { clearTextCache } from './render/hud';
import { render, type RenderOptions } from './render/render';
import { fraction } from './systems/battery';
import { MENU } from './core/tuning';
import { reception } from './systems/tuner';
import { canScout } from './systems/scout';
import { rampAt } from './world/world';
import { createScreens } from './ui/screens';

const root = document.querySelector<HTMLElement>('#screen')!;
const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const ctx = canvas.getContext('2d')!;

const coarse = matchMedia('(pointer: coarse)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const audio = new GameAudio();
for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, () => audio.unlock());

const controls = new Controls();
const debugging = new URLSearchParams(location.search).has('debug');
const hooks: GameHooks = {
  ended: (ending) => screens.showEnding(ending),
  epilogueEnded: () => screens.epilogueEnded(),
  shelter: () => screens.showShelter(),
  choice: (options) => screens.showChoice(options),
  sound: (sound, strength) => audio.play(sound, strength),
  save: debugging ? () => {} : writeSave,
  keyName: (action) =>
    coarse.matches ? TOUCH_LABELS[action][0] : keyLabel(mainKey(game.save.settings.keys, action)),
};
const recordings = new RecordedVoice(audio);
const game = new Game(controls, hooks, loadSave(), recordings);

let bindings = keyBindings(game.save.settings.keys);
const applySettings = () => {
  const { settings } = game.save;
  audio.setVolumes(settings.masterVolume, settings.effectsVolume, settings.voiceVolume);
  bindings = keyBindings(settings.keys);
  root.dataset.touch = settings.touchSize;
};

const screens = createScreens(root, game, controls, {
  voices: recordings,
  debugging,
  settingsChanged: applySettings,
});
applySettings();
screens.showMenu();

bindKeyboard(
  controls,
  () => game.playing || game.mode === 'intro' || game.mode === 'finale' || game.mode === 'epilogue',
  () => bindings,
);
const pollGamepad = createGamepadPoller(controls);

// Leaving the page pauses the game, so the battery never drains unseen.
document.addEventListener('visibilitychange', () => {
  const { hidden } = document;
  if (hidden && game.playing) screens.back();
  else if (hidden) game.voice.pause();
  else if (game.mode !== 'paused') game.voice.resume();
  audio.setAsleep(hidden);
});

const options: RenderOptions = {};
const loops: Loops = {
  charging: false,
  charge: 0,
  wind: 0,
  machines: false,
  boosting: false,
  radio: 0,
  speaking: false,
};

startLoop(
  () => {
    const started = pollGamepad();
    if (controls.pressed('pause')) screens.back();
    else if (!game.playing) screens.navigate(started);
  },
  (dt) => game.update(dt),
  () => {
    root.classList.toggle('overload', game.inStory && game.save.upgrades.overload);
    root.classList.toggle('scanner', game.save.upgrades.scanner);
    root.classList.toggle(
      'duo',
      game.vesper !== null || canScout(game) || (!!game.finale && canSwap(game.finale)),
    );
    const { settings } = game.save;
    options.touch = coarse.matches;
    options.calm = settings.reducedMotion || reducedMotion.matches;
    options.shake = settings.shake;
    options.contrast = settings.highContrast;
    render(ctx, game, options);
    const { playing, world, kip } = game;
    const windy = playing && (world.cold || world.theme === 'pass' || world.theme === 'relay');
    const storm = playing && isBlackout(game);
    const gust = storm || (playing && kip.wind !== 0) ? 1 : 0;
    loops.charging = playing && game.charging;
    loops.charge = fraction(kip);
    loops.wind =
      game.mode === 'menu'
        ? MENU.wind
        : windy || storm
          ? 0.4 + 0.6 * Math.max(gust, rampAt(world.storm, kip.x))
          : 0;
    // In the radio room there is nothing but the transmitter's hum.
    loops.machines =
      (playing && (world.theme === 'dam' || world.theme === 'scrapyard' || game.visit.lastLight > 0)) ||
      game.mode === 'epilogue';
    const { tuning } = game.visit;
    const faltering = playing && game.save.area === 'station' && isFaltering(game.save);
    loops.radio = playing && tuning ? 1 - 0.85 * reception(tuning).clear : faltering ? 0.5 : 0;
    loops.boosting = playing && kip.boosting;
    loops.speaking = game.voice.speaking;
    audio.setLoops(loops);
  },
);

void loadFonts(document.querySelector<HTMLLinkElement>('#fonts')).then(() => {
  document.querySelector('#loading')?.remove();
  clearTextCache(); // lines measured with the fallback font
});
