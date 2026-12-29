import { bindTouchButton, bindTouchPad, type Action, type Controls } from '../core/input';
import { assignKey, defaultKeys, keyLabel, mainKey, REMAPPABLE, withKeys, type KeyMap } from '../core/keys';
import { TOUCH_SIZES } from '../core/save';
import type { Clip, VoiceBackend } from '../core/voice';
import type { Ending, Game } from '../game';
import { AREA_ORDER, hasNewlyReachable, isUnlocked, mapArea } from '../levels/areas';
import {
  ACTION_NAMES,
  AREA_NAMES,
  CONTROLS_HELP,
  CREDITS,
  ENDINGS,
  HUD,
  SCREENS,
  subtitle,
  TASKS,
  TOUCH_LABELS,
} from '../story/dialogue';
import { bestFor, dailySeed, dayNumber } from '../modes/endless';
import { ENDING_ORDER, type EndingId } from '../story/endings';
import { debugDefaults, debugSave } from '../core/debug';
import type { VoiceLine } from '../story/voice';
import { collectLogs, type LogEntry } from '../systems/logs';

type Child = Node | string;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', ...children: Child[]) {
  const node = document.createElement(tag);
  node.className = className;
  node.append(...children);
  return node;
}

export interface Screens {
  showMenu(): void;
  /** Esc or Start: pauses, resumes, or goes back one screen. */
  back(): void;
  showEnding(ending: Ending): void;
  /** The last question of the story. */
  showChoice(options: readonly EndingId[]): void;
  /** Moves through and presses menu buttons with a gamepad. */
  navigate(actions: Action[]): void;
}

export interface ScreenLinks {
  debugging: boolean; // `?debug` in the URL
  voices: VoiceBackend; // for replaying logs while the game is paused
  settingsChanged(): void;
}

export function createScreens(
  root: HTMLElement,
  game: Game,
  controls: Controls,
  links: ScreenLinks,
): Screens {
  const overlay = el('section', 'over');
  const touch = createTouchButtons(controls);
  root.append(touch, overlay);

  const button = (text: string, onClick: () => void, alt = false) => {
    const b = el('button', alt ? 'btn alt' : 'btn', text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  };
  const coarse = matchMedia('(pointer: coarse)');
  root.append(el('p', 'rotate', SCREENS.rotate));
  let replay: Clip | null = null;
  const show = (title: string, heading: 'h1' | 'h2', ...content: Child[]) => {
    replay?.stop();
    replay = null;
    overlay.replaceChildren(el(heading, '', title), ...content);
    overlay.hidden = false;
    touch.classList.remove('on');
    overlay.querySelector<HTMLButtonElement>('button:enabled')?.focus();
  };
  const play = (start: () => void) => () => {
    replay?.stop();
    replay = null;
    overlay.hidden = true;
    touch.classList.add('on');
    start();
  };

  const freeRun = play(() => game.startEndless(Date.now()));
  const dailyRun = play(() => {
    const day = dayNumber(new Date());
    game.startEndless(dailySeed(day), day);
  });

  const startStory = play(() => game.newStory());

  /** Hides the browser's bars on a phone, and turns the screen where that is allowed. */
  const toggleFullscreen = () => {
    if (document.fullscreenElement) return void document.exitFullscreen().catch(() => {});
    const { orientation } = screen as { orientation?: { lock?(to: string): Promise<void> } };
    document.documentElement
      .requestFullscreen()
      .then(() => orientation?.lock?.('landscape'))
      .catch(() => {});
  };

  let goBack = () => {};

  const showMenu = () => {
    game.quit();
    goBack = () => {};
    const saved = game.hasStory;
    const help = CONTROLS_HELP.map(([keys, what]) =>
      el('span', '', ...keys.flatMap((k) => [el('kbd', '', withKeys(k, game.keyName)), ' ']), what),
    );
    show(
      SCREENS.title,
      'h1',
      el('p', '', SCREENS.titleText),
      el(
        'div',
        'row',
        ...(saved
          ? [
              button(
                SCREENS.continue,
                play(() => game.continueStory()),
              ),
            ]
          : []),
        button(SCREENS.newStory, saved ? confirmNewStory : startStory, saved),
        button(SCREENS.endless, showEndless, true),
        button(SCREENS.settings, () => showSettings(showMenu), true),
        ...(coarse.matches && document.fullscreenEnabled
          ? [button(SCREENS.fullscreen, toggleFullscreen, true)]
          : []),
        ...(links.debugging ? [button(SCREENS.debug, showDebug, true)] : []),
      ),
      ...(game.save.endingsSeen.length ? [endingsList()] : []),
      el('div', 'keys', ...help),
    );
  };

  const showEndless = () => {
    goBack = showMenu;
    const { save } = game;
    const now = new Date();
    const date = now.toLocaleDateString('en', { day: 'numeric', month: 'long' });
    const option = (name: string, start: () => void, ...details: string[]) => {
      const b = button('', start);
      b.className = 'stop answer';
      b.append(el('strong', '', name), ...details.map((d) => el('span', '', d)));
      return b;
    };
    show(
      SCREENS.endless,
      'h2',
      el('p', '', SCREENS.endlessText),
      el(
        'div',
        'answers',
        option(SCREENS.freeRun, freeRun, SCREENS.best(save.endlessBest)),
        option(
          `${SCREENS.dailyRun} · ${date}`,
          dailyRun,
          SCREENS.dailyToday(bestFor(save, dayNumber(now))),
          SCREENS.dailyBest(save.dailyBest),
        ),
      ),
      el('div', 'row', button(SCREENS.back, showMenu, true)),
    );
  };

  /** The endings found so far. The others stay a secret. */
  const endingsList = () => {
    const seen = ENDING_ORDER.filter((id) => game.save.endingsSeen.includes(id));
    const names = ENDING_ORDER.map((id) =>
      seen.includes(id) ? el('li', 'found', ENDINGS[id].title) : el('li', '', SCREENS.endingUnknown),
    );
    return el(
      'div',
      'endings',
      el('p', 'stat', SCREENS.endingsFound(seen.length, ENDING_ORDER.length)),
      el('ul', '', ...names),
    );
  };

  const showChoice = (options: readonly EndingId[]) => {
    goBack = play(() => game.leaveChoice());
    const cards = options.map((id) => {
      const card = button(
        '',
        play(() => game.chooseEnding(id)),
      );
      card.className = 'stop answer';
      card.append(el('strong', '', ENDINGS[id].choice), el('span', '', ENDINGS[id].detail));
      return card;
    });
    show(
      SCREENS.choiceTitle,
      'h2',
      ...(game.voice.line ? [el('p', '', subtitle(game.voice.line))] : []),
      el('div', 'answers', ...cards),
      el('div', 'row', button(SCREENS.choiceLater, goBack, true)),
    );
  };

  const debug = debugDefaults();
  const showDebug = () => {
    goBack = showMenu;
    const toggle = (text: string, value: boolean, set: (on: boolean) => void) => {
      const box = el('input');
      box.type = 'checkbox';
      box.checked = value;
      box.addEventListener('change', () => set(box.checked));
      return el('label', 'setting', el('span', '', text), box);
    };
    const salvage = el('input');
    salvage.type = 'number';
    salvage.min = '0';
    salvage.max = '4';
    salvage.value = String(debug.salvageCount);
    salvage.addEventListener('change', () => (debug.salvageCount = Number(salvage.value)));
    const upgrades = Object.keys(debug.upgrades) as (keyof typeof debug.upgrades)[];
    const start = (target: Parameters<typeof debugSave>[1], name: string) =>
      button(
        name,
        play(() => {
          game.save = debugSave(game.save, target, debug);
          game.continueStory();
        }),
        true,
      );
    const hall = debug.upgrades.syncLink ? 'hall_duo' : 'hall';
    const flags = ['sharedDrone', 'damFixed', 'tookRadio'] as const;
    show(
      SCREENS.debug,
      'h2',
      el('p', '', SCREENS.debugText),
      el(
        'div',
        'settings debug',
        ...upgrades.map((u) =>
          toggle(u, debug.upgrades[u], (on) => {
            debug.upgrades[u] = on;
            if (u === 'syncLink') showDebug(); // the hall depends on it
          }),
        ),
        ...flags.map((f) => toggle(f, debug[f], (on) => (debug[f] = on))),
        toggle(SCREENS.debugLogs, debug.allLogs, (on) => (debug.allLogs = on)),
        el('label', 'setting', el('span', '', SCREENS.debugSalvage), salvage),
      ),
      el('h3', '', SCREENS.debugJump),
      el(
        'div',
        'row',
        ...AREA_ORDER.map((id) => start(id, AREA_NAMES[id])),
        start(hall, AREA_NAMES[hall]),
        start('choice', SCREENS.debugChoice),
      ),
      el('div', 'row', button(SCREENS.back, showMenu, true)),
    );
  };

  const confirmNewStory = () => {
    goBack = showMenu;
    show(
      SCREENS.confirmTitle,
      'h2',
      el('p', '', SCREENS.confirmText),
      el('div', 'row', button(SCREENS.confirmNo, showMenu), button(SCREENS.confirmYes, startStory, true)),
    );
  };

  const resume = play(() => game.resume());

  const showPause = () => {
    game.pause();
    goBack = resume;
    show(
      SCREENS.pauseTitle,
      'h2',
      ...(game.inStory ? [el('p', 'stat', HUD.task(TASKS[game.task])), el('p', '', SCREENS.pauseText)] : []),
      el(
        'div',
        'row',
        button(SCREENS.resume, resume),
        ...(game.inStory ? [button(SCREENS.map, showMap, true), button(SCREENS.logs, showLogs, true)] : []),
        button(SCREENS.settings, () => showSettings(showPause), true),
        button(SCREENS.quit, showMenu, true),
      ),
    );
  };

  const showSettings = (from: () => void) => {
    goBack = from;
    const { settings } = game.save;
    const changed = () => {
      links.settingsChanged();
      game.persist();
    };
    const slider = (text: string, key: 'masterVolume' | 'effectsVolume' | 'voiceVolume') => {
      const input = el('input');
      input.type = 'range';
      input.min = '0';
      input.max = '100';
      input.step = '5';
      input.value = String(settings[key]);
      const shown = el('output', '', input.value);
      input.addEventListener('input', () => {
        settings[key] = Number(input.value);
        shown.textContent = input.value;
        changed();
      });
      return el('label', 'setting', el('span', '', text), input, shown);
    };
    type Toggle = 'subtitles' | 'systemVoice' | 'shake' | 'reducedMotion' | 'highContrast';
    const toggle = (text: string, key: Toggle) => {
      const box = el('input');
      box.type = 'checkbox';
      box.checked = settings[key];
      box.addEventListener('change', () => {
        settings[key] = box.checked;
        changed();
      });
      return el('label', 'setting', el('span', '', text), box);
    };
    const size = button(
      `${SCREENS.touchSize}: ${SCREENS.touchSizes[settings.touchSize]}`,
      () => {
        const at = (TOUCH_SIZES as readonly string[]).indexOf(settings.touchSize);
        settings.touchSize = TOUCH_SIZES[(at + 1) % TOUCH_SIZES.length];
        size.textContent = `${SCREENS.touchSize}: ${SCREENS.touchSizes[settings.touchSize]}`;
        changed();
      },
      true,
    );
    show(
      SCREENS.settings,
      'h2',
      el(
        'div',
        'settings wide',
        slider(SCREENS.masterVolume, 'masterVolume'),
        slider(SCREENS.effectsVolume, 'effectsVolume'),
        slider(SCREENS.voiceVolume, 'voiceVolume'),
        toggle(SCREENS.subtitles, 'subtitles'),
        toggle(SCREENS.systemVoice, 'systemVoice'),
        toggle(SCREENS.shake, 'shake'),
        toggle(SCREENS.reducedMotion, 'reducedMotion'),
        toggle(SCREENS.highContrast, 'highContrast'),
      ),
      el(
        'div',
        'row',
        button(SCREENS.back, from),
        coarse.matches ? size : button(SCREENS.keys, () => showKeys(() => showSettings(from)), true),
      ),
    );
  };

  /** Choose an action, press a key. */
  const showKeys = (from: () => void) => {
    goBack = from;
    const { settings } = game.save;
    const save = (keys: KeyMap) => {
      settings.keys = keys;
      links.settingsChanged();
      game.persist();
    };
    const list = REMAPPABLE.map((action) => {
      const cap = el('kbd', '', keyLabel(mainKey(settings.keys, action)));
      const b = button('', () => {
        cap.textContent = SCREENS.keyWaiting;
        const listen = (e: KeyboardEvent) => {
          e.preventDefault();
          e.stopImmediatePropagation();
          stop();
          save(assignKey(settings.keys, action, e.code));
          showKeys(from);
          overlay.querySelectorAll<HTMLElement>('.key')[REMAPPABLE.indexOf(action)].focus();
        };
        const cancel = () => {
          stop();
          cap.textContent = keyLabel(mainKey(settings.keys, action));
        };
        const stop = () => {
          removeEventListener('keydown', listen, true);
          b.removeEventListener('blur', cancel);
        };
        addEventListener('keydown', listen, true);
        b.addEventListener('blur', cancel);
      });
      b.className = 'setting key';
      b.append(el('span', '', ACTION_NAMES[action]), cap);
      return b;
    });
    show(
      SCREENS.keys,
      'h2',
      el('p', '', SCREENS.keysText),
      el('div', 'settings wide', ...list),
      el(
        'div',
        'row',
        button(SCREENS.back, from),
        button(
          SCREENS.keysReset,
          () => {
            save(defaultKeys());
            showKeys(from);
          },
          true,
        ),
      ),
    );
  };

  /** Plays a found voice log again for free. */
  const replayButton = (line: VoiceLine) => {
    const b = button(
      SCREENS.replay,
      () => {
        const wasPlaying = b.textContent === SCREENS.stopReplay;
        replay?.stop();
        replay = null;
        if (wasPlaying) return;
        const clip = links.voices.start(line);
        replay = clip;
        b.textContent = SCREENS.stopReplay;
        const watch = setInterval(() => {
          if (clip.state === 'loading' || clip.state === 'playing') return;
          clearInterval(watch);
          b.textContent = clip.state === 'failed' ? SCREENS.noRecording : SCREENS.replay;
          b.disabled = clip.state === 'failed';
        }, 100);
      },
      true,
    );
    b.classList.add('small');
    return b;
  };

  const showLogs = () => {
    goBack = showPause;
    const entries = collectLogs(game.save);
    const section = (title: string, part: LogEntry[]) =>
      part.length
        ? [
            el('h3', '', title),
            ...part.map((e) => {
              const entry = el('article', 'entry', el('h4', '', e.title), el('p', '', e.text));
              if (e.line) entry.append(replayButton(e.line));
              entry.tabIndex = 0; // lets keyboards and gamepads scroll through the list
              return entry;
            }),
          ]
        : [];
    const list = el(
      'div',
      'logs',
      ...section(
        SCREENS.logsNotes,
        entries.filter((e) => e.kind !== 'choice'),
      ),
      ...section(
        SCREENS.logsChoices,
        entries.filter((e) => e.kind === 'choice'),
      ),
    );
    show(
      SCREENS.logsTitle,
      'h2',
      entries.length ? list : el('p', '', SCREENS.logsEmpty),
      el('div', 'row', button(SCREENS.back, showPause, true)),
    );
  };

  const showMap = () => {
    goBack = showPause;
    const { save } = game;
    const stops = AREA_ORDER.map((id) => {
      const open = isUnlocked(save, id);
      const here = mapArea(save.area) === id;
      const fresh = hasNewlyReachable(save, id);
      const status = !open ? SCREENS.mapLocked : fresh ? SCREENS.mapNew : here ? SCREENS.mapHere : '';
      const stop = button(
        '',
        play(() => game.travelTo(id)),
      );
      stop.className = `stop${here ? ' here' : ''}${fresh ? ' fresh' : ''}`;
      stop.disabled = !open;
      stop.append(el('strong', '', AREA_NAMES[id]), el('small', '', status));
      return el('li', '', stop);
    });
    show(
      SCREENS.mapTitle,
      'h2',
      el('p', '', SCREENS.mapText),
      el('ol', 'map', ...stops),
      el('div', 'row', button(SCREENS.back, showPause, true)),
    );
    overlay.querySelector<HTMLButtonElement>('.here')?.focus();
  };

  const showEnding = ({ kind, title, text }: Ending) => {
    goBack = showMenu;
    const next = {
      finale: () =>
        button(
          SCREENS.otherEnding,
          play(() => game.continueStory()),
        ),
      run: () => button(SCREENS.retry, game.endless?.day ? dailyRun : freeRun),
      shutdown: () =>
        button(
          SCREENS.reboot,
          play(() => game.reboot()),
        ),
    }[kind]();
    const credits = CREDITS.flatMap(([what, who]) => [el('dt', '', what), el('dd', '', who)]);
    show(
      title,
      'h2',
      el('p', '', text),
      ...(kind === 'finale' ? [el('dl', 'credits', ...credits), endingsList()] : []),
      el('div', 'row', next, button(SCREENS.menu, showMenu, true)),
    );
  };

  const navigate = (actions: Action[]) => {
    const buttons = [...overlay.querySelectorAll<HTMLElement>('button:enabled, input, [tabindex="0"]')];
    if (!buttons.length || overlay.hidden) return;
    const at = buttons.indexOf(document.activeElement as HTMLElement);
    if (actions.includes('jump') || actions.includes('act')) {
      const target = buttons[Math.max(0, at)];
      if (target instanceof HTMLInputElement && target.type === 'range') {
        target.value = String((Number(target.value) + 10) % 110); // a gamepad steps through the volume
        target.dispatchEvent(new Event('input'));
      } else target.click();
    } else if (actions.includes('right')) buttons[(at + 1) % buttons.length].focus();
    else if (actions.includes('left')) buttons.at(at <= 0 ? -1 : at - 1)!.focus();
  };

  const back = () => {
    if (game.mode === 'intro') game.skipIntro();
    else if (game.mode === 'finale') game.skipFinale();
    else if (game.playing) showPause();
    else goBack();
  };
  return { back, showMenu, showChoice, showEnding, navigate };
}

function createTouchButtons(controls: Controls): HTMLElement {
  const make = (action: keyof typeof TOUCH_LABELS, alone = true) => {
    const [symbol, name] = TOUCH_LABELS[action];
    const b = el('button', `t-${action}`, symbol);
    b.type = 'button';
    b.setAttribute('aria-label', name);
    if (alone) bindTouchButton(controls, b, action);
    return b;
  };
  // One pad instead of two buttons, so a thumb can slide across.
  const pad = el('div', 'pad', make('left', false), make('right', false));
  bindTouchPad(controls, pad);
  return el(
    'div',
    'touch',
    make('pause'),
    pad,
    el('div', '', make('swap'), make('scan'), make('act'), make('alt'), make('jump')),
  );
}
