import { bindTouchButton, bindTouchPad, type Action, type Controls } from '../core/input';
import { assignKey, defaultKeys, keyLabel, mainKey, REMAPPABLE, withKeys, type KeyMap } from '../core/keys';
import { RUN_IDS, TOUCH_SIZES } from '../core/save';
import type { Clip, VoiceBackend } from '../core/voice';
import type { Ending, Game } from '../game';
import { hasHardRuns } from '../systems/runs';
import { collectObjects, collectRadio } from '../systems/shelter';
import { TRIPS } from '../systems/trips';
import { AREA_ORDER, hasNewlyReachable, hasClosedGaps, isUnlocked, mapArea } from '../levels/areas';
import {
  ACTION_NAMES,
  AREA_NAMES,
  BUILT_FOR,
  CONTROLS_HELP,
  CREDITS,
  ENDINGS,
  HUD,
  RUNS,
  SCREENS,
  subtitle,
  TASKS,
  TOUCH_LABELS,
} from '../story/dialogue';
import { bestFor, dailySeed, dayNumber } from '../modes/endless';
import { choiceLines, ENDING_ORDER, EPILOGUE_SEEN, foundMemory, type EndingId } from '../story/endings';
import { debugDefaults, debugSave } from '../core/debug';
import { fraction, level } from '../systems/battery';
import { voiceLine } from '../story/voice';
import { collectLogs, kipLogEntry, type LogEntry } from '../systems/logs';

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
  /** Inside a shelter. */
  showShelter(): void;
  epilogueEnded(): void;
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
  // Moving through a menu ticks, choosing something clicks.
  let quiet = false;
  const focusQuietly = (target: HTMLElement | null) => {
    quiet = true;
    target?.focus();
    quiet = false;
  };
  overlay.addEventListener('focusin', () => {
    if (!quiet) game.emit('menuMove');
  });
  overlay.addEventListener('click', (e) => {
    if ((e.target as Element).closest('button')) game.emit('menuPick');
  });
  // The mouse moves the same marker as the keys, so only one row is ever lit.
  overlay.addEventListener('pointerover', (e) => {
    // Not while a slider is dragged or a new key is being chosen
    if (e.buttons || overlay.querySelector('.waiting')) return;
    const row = (e.target as Element).closest<HTMLElement>('.item, .side .setting');
    const item = row?.querySelector('input') ?? row;
    if (item && item !== document.activeElement) item.focus({ preventScroll: true });
  });
  overlay.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    navigate([e.key === 'ArrowUp' ? 'up' : 'down']);
  });
  let replay: Clip | null = null;
  const show = (title: string, heading: 'h1' | 'h2', ...content: Child[]) => {
    replay?.stop();
    replay = null;
    overlay.replaceChildren(el(heading, '', title), ...content);
    overlay.hidden = false;
    overlay.classList.remove('title', 'side', 'home', 'down');
    touch.classList.remove('on');
    focusQuietly(overlay.querySelector<HTMLButtonElement>('button:enabled'));
  };
  /** A screen in the style of the title: a list on a panel at the left, the picture beside it. */
  const showSide = (title: string, ...content: Child[]) => {
    show(title, 'h2', ...content);
    overlay.classList.add('side');
    overlay.classList.toggle('home', game.mode === 'menu');
    overlay.scrollTop = 0;
    focusQuietly(overlay.querySelector<HTMLElement>('.item, .setting input, .key'));
  };
  /** One line of a menu, with an optional detail at its right end. */
  const item = (text: string, onClick: () => void, detail = '') => {
    const b = el('button', 'item', el('span', '', text));
    b.type = 'button';
    if (detail) b.append(el('small', '', detail));
    b.addEventListener('click', onClick);
    return b;
  };
  const batteryGauge = () => {
    const charge = Math.ceil(fraction(game.kip) * 100);
    const cells = Array.from({ length: 5 }, (_, i) => el('i', i * 20 < charge ? 'full' : ''));
    return el('div', `gauge ${level(charge / 100)}`, ...cells, el('span', '', SCREENS.battery(charge)));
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

  const startRun = (run = '') => play(() => game.newStory(run));
  const startStory = startRun();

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
    const items = [
      item(
        SCREENS.newStory,
        links.debugging || hasHardRuns(game.save) ? showRuns : saved ? confirmNewStory : startStory,
      ),
      item(SCREENS.endless, showEndless),
      item(SCREENS.settings, () => showSettings(showMenu)),
    ];
    if (saved) {
      const start = play(() => game.continueStory());
      items.unshift(item(SCREENS.continue, start, AREA_NAMES[game.save.area as keyof typeof AREA_NAMES]));
    }
    if (coarse.matches && document.fullscreenEnabled) items.push(item(SCREENS.fullscreen, toggleFullscreen));
    if (links.debugging) items.push(item(SCREENS.debug, showDebug));
    show(
      SCREENS.title,
      'h1',
      batteryGauge(),
      el('nav', 'menu', ...items),
      el('div', 'foot', el('div', 'keys', ...help), ...(game.save.endingsSeen.length ? [endingsList()] : [])),
    );
    // One word on each line
    overlay
      .querySelector('h1')!
      .replaceChildren(...SCREENS.title.split(' ').flatMap((w) => [el('span', '', w), ' ']));
    overlay.classList.add('title');
  };

  const showEndless = () => {
    goBack = showMenu;
    const { save } = game;
    const now = new Date();
    const date = now.toLocaleDateString('en', { day: 'numeric', month: 'long' });
    showSide(
      SCREENS.endless,
      el('p', 'hint', SCREENS.endlessText),
      el(
        'nav',
        'menu',
        item(SCREENS.freeRun, freeRun, SCREENS.best(save.endlessBest)),
        item(SCREENS.dailyRun, dailyRun, SCREENS.dailyToday(bestFor(save, dayNumber(now)))),
        item(SCREENS.back, showMenu),
      ),
      el('p', 'hint', SCREENS.dailyInfo(date, save.dailyBest)),
    );
  };

  /** The endings found so far. The others stay a secret. */
  const endingsList = () => {
    const seen = ENDING_ORDER.filter((id) => game.save.endingsSeen.includes(id));
    const names = ENDING_ORDER.map((id) =>
      seen.includes(id) ? el('li', 'found', ENDINGS[id].title) : el('li', '', SCREENS.endingUnknown),
    );
    if (game.save.endingsSeen.includes(EPILOGUE_SEEN)) names.push(el('li', 'found', SCREENS.epilogue));
    for (const id of RUN_IDS)
      if (game.save.runsWon.includes(id)) names.push(el('li', 'found', RUNS[id].name));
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
      el('p', 'own', `${foundMemory(game.save) ? `${BUILT_FOR} ` : ''}${HUD.task(TASKS.unassigned)}.`),
      ...choiceLines(game.save).map((id) => el('p', '', subtitle(voiceLine(id)))),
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
    salvage.max = '10';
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
    const flags = [
      'sharedDrone',
      'damFixed',
      'tookRadio',
      'rookFreed',
      'relayOn',
      'pipCarried',
      'tookDelivery',
      'package104',
      'seedling',
      'truthFound',
      'crewSpared',
      'partsFound',
    ] as const;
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
        item(
          SCREENS.debugRun,
          () => {
            const all = ['', ...RUN_IDS];
            debug.run = all[(all.indexOf(debug.run) + 1) % all.length];
            showDebug();
          },
          RUNS[debug.run]?.name ?? SCREENS.runNormal,
        ),
      ),
      el('h3', '', SCREENS.debugJump),
      el(
        'div',
        'row',
        ...AREA_ORDER.map((id) => start(id, AREA_NAMES[id])),
        ...TRIPS.map((id) => start(id, AREA_NAMES[id])),
        start(hall, AREA_NAMES[hall]),
        start('choice', SCREENS.debugChoice),
      ),
      el('div', 'row', button(SCREENS.back, showMenu, true)),
    );
  };

  /** After the first ending: a normal story, or one with an extra rule. */
  const showRuns = () => {
    goBack = showMenu;
    const about = el('div', 'reader');
    about.setAttribute('aria-live', 'polite');
    const runs = RUN_IDS.map((id) => {
      const b = item(RUNS[id].name, startRun(id), game.save.runsWon.includes(id) ? SCREENS.runWon : '');
      b.addEventListener('focus', () =>
        about.replaceChildren(el('h3', '', RUNS[id].name), el('p', '', RUNS[id].detail)),
      );
      return b;
    });
    const normal = item(SCREENS.runNormal, startStory);
    const back = item(SCREENS.back, showMenu);
    for (const b of [normal, back]) b.addEventListener('focus', () => about.replaceChildren());
    showSide(
      SCREENS.runsTitle,
      el('p', 'hint', game.hasStory ? SCREENS.runsErase : SCREENS.runsText),
      el('nav', 'menu', normal, ...runs, back),
      about,
    );
  };

  const confirmNewStory = () => {
    goBack = showMenu;
    showSide(
      SCREENS.confirmTitle,
      el('p', 'lead', SCREENS.confirmText),
      el('nav', 'menu', item(SCREENS.confirmNo, showMenu), item(SCREENS.confirmYes, startStory)),
    );
  };

  const resume = play(() => game.resume());

  const showPause = () => {
    game.pause();
    goBack = resume;
    const { inStory } = game;
    showSide(
      SCREENS.pauseTitle,
      batteryGauge(),
      ...(inStory ? [el('p', 'task', HUD.task(TASKS[game.task]))] : []),
      el(
        'nav',
        'menu',
        item(SCREENS.resume, resume),
        ...(inStory ? [item(SCREENS.map, showMap), item(SCREENS.logs, () => showLogs(showPause))] : []),
        item(SCREENS.settings, () => showSettings(showPause)),
        item(SCREENS.quit, showMenu),
      ),
      ...(inStory ? [el('p', 'hint', SCREENS.pauseText)] : []),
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
    const sizeName = () => SCREENS.touchSizes[settings.touchSize];
    const size = item(
      SCREENS.touchSize,
      () => {
        const at = (TOUCH_SIZES as readonly string[]).indexOf(settings.touchSize);
        settings.touchSize = TOUCH_SIZES[(at + 1) % TOUCH_SIZES.length];
        size.querySelector('small')!.textContent = sizeName();
        changed();
      },
      sizeName(),
    );
    showSide(
      SCREENS.settings,
      el(
        'div',
        'menu options',
        slider(SCREENS.masterVolume, 'masterVolume'),
        slider(SCREENS.effectsVolume, 'effectsVolume'),
        slider(SCREENS.voiceVolume, 'voiceVolume'),
        toggle(SCREENS.subtitles, 'subtitles'),
        toggle(SCREENS.systemVoice, 'systemVoice'),
        toggle(SCREENS.shake, 'shake'),
        toggle(SCREENS.reducedMotion, 'reducedMotion'),
        toggle(SCREENS.highContrast, 'highContrast'),
        coarse.matches ? size : item(SCREENS.keys, () => showKeys(() => showSettings(from))),
        item(SCREENS.back, from),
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
        b.classList.add('waiting');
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
          b.classList.remove('waiting');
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
    showSide(
      SCREENS.keys,
      el('p', 'hint', SCREENS.keysText),
      el(
        'div',
        'menu options',
        ...list,
        item(SCREENS.keysReset, () => {
          save(defaultKeys());
          showKeys(from);
        }),
        item(SCREENS.back, from),
      ),
    );
  };

  /** A found entry. The one under the marker is shown in `reader`. Voice logs can be played again for free. */
  const logItem = ({ title, place, about, text, line, sound }: LogEntry, reader: HTMLElement) => {
    const label = (state: string) => (line || sound ? [about, state].filter(Boolean).join(' · ') : about);
    const read = () => reader.replaceChildren(el('h3', '', title), el('p', '', text));
    let playing: Clip | null = null;
    const b = item(
      place,
      () => {
        const wasPlaying = playing !== null && playing === replay;
        if (!line && !sound) return;
        replay?.stop();
        replay = null;
        if (!line) return game.emit(sound!);
        if (wasPlaying) return;
        const clip = links.voices.start(line);
        replay = playing = clip;
        const detail = b.querySelector('small')!;
        detail.textContent = label(SCREENS.stopReplay);
        const watch = setInterval(() => {
          if (clip.state === 'loading' || clip.state === 'playing') return;
          clearInterval(watch);
          if (playing !== clip) return; // started again in the meantime
          playing = null;
          detail.textContent = label(clip.state === 'failed' ? SCREENS.noRecording : SCREENS.replay);
        }, 100);
      },
      label(SCREENS.replay),
    );
    b.addEventListener('focus', read);
    return b;
  };

  const showLogs = (from: () => void) => {
    goBack = from;
    const entries = collectLogs(game.save);
    const own = kipLogEntry(game.save);
    const back = item(SCREENS.back, from);
    if (!entries.length && !own) {
      showSide(SCREENS.logsTitle, el('p', 'hint', SCREENS.logsEmpty), el('nav', 'menu', back));
      return;
    }
    const reader = el('div', 'reader');
    reader.setAttribute('aria-live', 'polite');
    const section = (title: string, part: LogEntry[]) =>
      part.length ? [el('h3', '', title), ...part.map((e) => logItem(e, reader))] : [];
    const list = el(
      'div',
      'menu log-list',
      ...(own ? [logItem(own, reader)] : []),
      ...section(
        SCREENS.logsNotes,
        entries.filter((e) => e.kind !== 'choice'),
      ),
      ...section(
        SCREENS.logsChoices,
        entries.filter((e) => e.kind === 'choice'),
      ),
    );
    showSide(SCREENS.logsTitle, list, el('nav', 'menu', back), reader);
  };

  const showShelter = () => {
    goBack = resume;
    const { save } = game;
    const radio = collectRadio(save);
    const objects = collectObjects(save);
    const logs = collectLogs(save).filter((e) => e.kind !== 'choice');
    const shelf = (title: string, entries: LogEntry[], empty: string) => () => {
      goBack = showShelter;
      const back = item(SCREENS.back, showShelter);
      const reader = el('div', 'reader');
      reader.setAttribute('aria-live', 'polite');
      if (!entries.length) return showSide(title, el('p', 'hint', empty), el('nav', 'menu', back));
      const list = entries.map((e) => logItem(e, reader));
      showSide(title, el('div', 'menu log-list', ...list), el('nav', 'menu', back), reader);
    };
    showSide(
      SCREENS.shelterTitle,
      batteryGauge(),
      el('p', 'hint', SCREENS.shelterText),
      el(
        'nav',
        'menu',
        item(SCREENS.shelterLogs, () => showLogs(showShelter), String(logs.length)),
        item(
          SCREENS.shelterRadio,
          shelf(SCREENS.shelterRadio, radio, SCREENS.radioEmpty),
          String(radio.length),
        ),
        item(
          SCREENS.shelterObjects,
          shelf(SCREENS.shelterObjects, objects, SCREENS.shelterEmpty),
          String(objects.length),
        ),
        item(SCREENS.shelterLeave, resume),
      ),
    );
  };

  const showMap = () => {
    goBack = showPause;
    const { save } = game;
    const stops = AREA_ORDER.map((id) => {
      const open = isUnlocked(save, id);
      const here = mapArea(save.area) === id;
      const fresh = hasNewlyReachable(save, id);
      const closed = hasClosedGaps(save, id);
      const status = !open
        ? SCREENS.mapLocked
        : closed
          ? SCREENS.mapClosed
          : fresh
            ? SCREENS.mapNew
            : here
              ? SCREENS.mapHere
              : '';
      const stop = item(
        AREA_NAMES[id],
        play(() => game.travelTo(id)),
        status,
      );
      stop.disabled = !open;
      return el('li', `stop-row${here ? ' here' : ''}${fresh ? ' fresh' : ''}`, stop);
    });
    showSide(
      SCREENS.mapTitle,
      el('p', 'hint', SCREENS.mapText),
      el('ol', 'menu options route', ...stops, el('li', '', item(SCREENS.back, showPause))),
    );
    focusQuietly(overlay.querySelector<HTMLButtonElement>('.here .item'));
  };

  let afterEpilogue = showMenu;
  /** Leaving the credits. If the call can still be answered, that comes first. */
  const leaveCredits = (go: () => void) => () => {
    if (!game.epilogueWaits) return go();
    afterEpilogue = go;
    play(() => game.startEpilogue())();
  };
  const epilogueEnded = () => afterEpilogue();

  const showEnding = ({ kind, title, text }: Ending) => {
    goBack = leaveCredits(showMenu);
    if (kind !== 'finale') {
      const next =
        kind === 'run'
          ? item(SCREENS.retry, game.endless?.day ? dailyRun : freeRun)
          : item(
              SCREENS.reboot,
              play(() => game.reboot()),
            );
      showSide(
        title,
        batteryGauge(),
        el('p', 'lead', text),
        el('nav', 'menu', next, item(SCREENS.menu, showMenu)),
      );
      overlay.classList.add('down');
      return;
    }
    const credits = CREDITS.flatMap(([what, who]) => [el('dt', '', what), el('dd', '', who)]);
    show(
      title,
      'h2',
      el('p', '', text),
      el('dl', 'credits', ...credits),
      endingsList(),
      ...(game.save.run ? [el('p', 'stat', SCREENS.runDone(RUNS[game.save.run].name))] : []),
      ...(game.epilogueWaits ? [el('p', 'radio-on', SCREENS.radioOn)] : []),
      el(
        'div',
        'row',
        button(SCREENS.otherEnding, leaveCredits(play(() => game.continueStory()))),
        button(SCREENS.menu, leaveCredits(showMenu), true),
      ),
    );
  };

  const navigate = (actions: Action[]) => {
    const buttons = [...overlay.querySelectorAll<HTMLElement>('button:enabled, input, [tabindex="0"]')];
    if (!buttons.length || overlay.hidden) return;
    const at = buttons.indexOf(document.activeElement as HTMLElement);
    const target = buttons[Math.max(0, at)];
    const slider = target instanceof HTMLInputElement && target.type === 'range' ? target : null;
    if (slider && (actions.includes('left') || actions.includes('right'))) {
      slider.valueAsNumber += actions.includes('right') ? 10 : -10; // the browser keeps it within 0 to 100
      slider.dispatchEvent(new Event('input'));
    } else if (actions.includes('jump') || actions.includes('act')) {
      if (!slider) target.click();
    } else if (actions.includes('right') || actions.includes('down'))
      buttons[(at + 1) % buttons.length].focus();
    else if (actions.includes('left') || actions.includes('up')) buttons.at(at <= 0 ? -1 : at - 1)!.focus();
  };

  const back = () => {
    if (game.mode === 'intro') game.skipIntro();
    else if (game.mode === 'finale') game.skipFinale();
    else if (game.mode === 'epilogue') game.endEpilogue();
    else if (game.playing) showPause();
    else goBack();
  };
  return { back, showMenu, showChoice, showEnding, showShelter, epilogueEnded, navigate };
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
    el('div', '', make('overload'), make('swap'), make('scan'), make('act'), make('alt'), make('jump')),
  );
}
