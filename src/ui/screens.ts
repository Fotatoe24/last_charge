import { bindTouchButton, type Action, type Controls } from '../core/input';
import type { Ending, Game } from '../game';
import { AREA_ORDER, hasNewlyReachable, isUnlocked } from '../levels/areas';
import { AREA_NAMES, CONTROLS_HELP, SCREENS, TOUCH_LABELS } from '../story/dialogue';

type Child = Node | string;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', ...children: Child[]) {
  const node = document.createElement(tag);
  node.className = className;
  node.append(...children);
  return node;
}

export interface Screens {
  showMenu(): void;
  /** Esc or Start: from a game or any other screen to the title. */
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

  const showMenu = () => {
    game.showMenu();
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
        ...(saved ? [button(SCREENS.map, showMap, true)] : []),
        button(SCREENS.endless, endless, true),
      ),
      ...(best ? [el('p', 'stat', SCREENS.best(best))] : []),
      el('div', 'keys', ...help),
    );
  };

  const confirmNewStory = () =>
    show(
      SCREENS.confirmTitle,
      'h2',
      el('p', '', SCREENS.confirmText),
      el('div', 'row', button(SCREENS.confirmNo, showMenu), button(SCREENS.confirmYes, startStory, true)),
    );

  const showMap = () => {
    const { save } = game;
    const stops = AREA_ORDER.map((id) => {
      const open = isUnlocked(save, id);
      const here = save.checkpoint.area === id;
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
      el('div', 'row', button(SCREENS.back, showMenu, true)),
    );
    overlay.querySelector<HTMLButtonElement>('.here')?.focus();
  };

  const showEnding = ({ kind, title, text }: Ending) => {
    const next =
      kind === 'act'
        ? button(SCREENS.playEndless, endless)
        : button(SCREENS.retry, kind === 'run' ? endless : play(() => game.reboot()));
    show(title, 'h2', el('p', '', text), el('div', 'row', next, button(SCREENS.menu, showMenu, true)));
  };

  const navigate = (actions: Action[]) => {
    const buttons = [...overlay.querySelectorAll<HTMLButtonElement>('button:enabled')];
    if (!buttons.length) return;
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (actions.includes('jump') || actions.includes('act')) buttons[Math.max(0, at)].click();
    else if (actions.includes('right')) buttons[(at + 1) % buttons.length].focus();
    else if (actions.includes('left')) buttons.at(at <= 0 ? -1 : at - 1)!.focus();
  };

  return { back: showMenu, showMenu, showEnding, navigate };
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
