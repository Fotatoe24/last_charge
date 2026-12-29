import { bindTouchButton, type Action, type Controls } from '../core/input';
import type { Ending, Game } from '../game';
import { AREA_ORDER, hasNewlyReachable, isUnlocked } from '../levels/areas';
import { AREA_NAMES, CONTROLS_HELP, HUD, SCREENS, TASKS, TOUCH_LABELS } from '../story/dialogue';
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
  /** Moves through and presses menu buttons with a gamepad. */
  navigate(actions: Action[]): void;
}

export function createScreens(root: HTMLElement, game: Game, controls: Controls): Screens {
  const overlay = el('section', 'over');
  const touch = createTouchButtons(controls);
  root.append(touch, overlay);

  const button = (text: string, onClick: () => void, alt = false) => {
    const b = el('button', alt ? 'btn alt' : 'btn', text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  };
  const show = (title: string, heading: 'h1' | 'h2', ...content: Child[]) => {
    overlay.replaceChildren(el(heading, '', title), ...content);
    overlay.hidden = false;
    touch.classList.remove('on');
    overlay.querySelector<HTMLButtonElement>('button:enabled')?.focus();
  };
  const play = (start: () => void) => () => {
    overlay.hidden = true;
    touch.classList.add('on');
    start();
  };

  const endless = play(() => game.startEndless(Date.now()));

  const startStory = play(() => game.startStory());

  let goBack = () => {};

  const showMenu = () => {
    game.quit();
    goBack = () => {};
    const best = game.save.endlessBest;
    const saved = game.hasStory;
    const help = CONTROLS_HELP.map(([keys, what]) =>
      el('span', '', ...keys.flatMap((k) => [el('kbd', '', k), ' ']), what),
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
        button(SCREENS.endless, endless, true),
      ),
      ...(best ? [el('p', 'stat', SCREENS.best(best))] : []),
      el('div', 'keys', ...help),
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
        button(SCREENS.quit, showMenu, true),
      ),
    );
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
      const here = save.area === id;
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
      act: () => button(SCREENS.playEndless, endless),
      run: () => button(SCREENS.retry, endless),
      shutdown: () =>
        button(
          SCREENS.reboot,
          play(() => game.reboot()),
        ),
    }[kind]();
    show(title, 'h2', el('p', '', text), el('div', 'row', next, button(SCREENS.menu, showMenu, true)));
  };

  const navigate = (actions: Action[]) => {
    const buttons = [...overlay.querySelectorAll<HTMLElement>('button:enabled, [tabindex="0"]')];
    if (!buttons.length) return;
    const at = buttons.indexOf(document.activeElement as HTMLElement);
    if (actions.includes('jump') || actions.includes('act')) buttons[Math.max(0, at)].click();
    else if (actions.includes('right')) buttons[(at + 1) % buttons.length].focus();
    else if (actions.includes('left')) buttons.at(at <= 0 ? -1 : at - 1)!.focus();
  };

  return { back: () => (game.playing ? showPause() : goBack()), showMenu, showEnding, navigate };
}

function createTouchButtons(controls: Controls): HTMLElement {
  const make = (action: keyof typeof TOUCH_LABELS) => {
    const [symbol, name] = TOUCH_LABELS[action];
    const b = el('button', `t-${action}`, symbol);
    b.type = 'button';
    b.setAttribute('aria-label', name);
    bindTouchButton(controls, b, action);
    return b;
  };
  return el(
    'div',
    'touch',
    make('pause'),
    el('div', '', make('left'), make('right')),
    el('div', '', make('act'), make('alt'), make('jump')),
  );
}
