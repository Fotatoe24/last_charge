import { bindTouchButton, type Action, type Controls } from '../core/input';
import type { Ending, Game } from '../game';
import { CONTROLS_HELP, SCREENS, TOUCH_LABELS } from '../story/dialogue';

type Child = Node | string;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', ...children: Child[]) {
  const node = document.createElement(tag);
  node.className = className;
  node.append(...children);
  return node;
}

export interface Screens {
  showMenu(): void;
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
    overlay.querySelector('button')?.focus();
  };
  const play = (start: () => void) => () => {
    overlay.hidden = true;
    touch.classList.add('on');
    start();
  };

  const endless = play(() => game.startEndless(Date.now()));

  const showMenu = () => {
    game.showMenu();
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
        button(
          SCREENS.story,
          play(() => game.startStory()),
        ),
        button(SCREENS.endless, endless, true),
      ),
      ...(game.best ? [el('p', 'stat', SCREENS.best(game.best))] : []),
      el('div', 'keys', ...help),
    );
  };

  const showEnding = ({ kind, title, text }: Ending) => {
    const next =
      kind === 'act'
        ? button(SCREENS.playEndless, endless)
        : button(SCREENS.retry, kind === 'run' ? endless : play(() => game.reboot()));
    show(title, 'h2', el('p', '', text), el('div', 'row', next, button(SCREENS.menu, showMenu, true)));
  };

  const navigate = (actions: Action[]) => {
    const buttons = [...overlay.querySelectorAll('button')];
    if (!buttons.length) return;
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (actions.includes('jump') || actions.includes('act')) buttons[Math.max(0, at)].click();
    else if (actions.includes('right')) buttons[(at + 1) % buttons.length].focus();
    else if (actions.includes('left')) buttons.at(at <= 0 ? -1 : at - 1)!.focus();
  };

  return { showMenu, showEnding, navigate };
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
