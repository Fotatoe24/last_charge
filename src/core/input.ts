export const ACTIONS = [
  'left',
  'right',
  'jump',
  'act',
  'alt',
  'scan',
  'swap',
  'overload',
  'pause',
  'up',
  'down',
] as const; // up and down only work in menus
export type Action = (typeof ACTIONS)[number];

/** Standard-mapping gamepad buttons. */
const PAD_BUTTONS: readonly (readonly [button: number, Action])[] = [
  [0, 'jump'],
  [1, 'alt'],
  [2, 'act'],
  [3, 'scan'],
  [4, 'swap'],
  [5, 'swap'],
  [6, 'overload'],
  [7, 'overload'],
  [9, 'pause'],
  [12, 'up'],
  [13, 'down'],
  [14, 'left'],
  [15, 'right'],
];
const STICK_DEADZONE = 0.35;

/**
 * What the player is holding, and what was pressed since the last game step.
 * An action stays held until every source (key, button, finger) lets go of it.
 * This class has no DOM access, so tests and bots can drive it directly.
 */
export class Controls {
  private sources = new Map<Action, Set<string>>(ACTIONS.map((a) => [a, new Set<string>()]));
  private fresh = new Set<Action>();

  press(action: Action, source = 'default'): void {
    const held = this.sources.get(action)!;
    if (held.size === 0) this.fresh.add(action);
    held.add(source);
  }
  release(action: Action, source = 'default'): void {
    this.sources.get(action)!.delete(source);
  }
  held(action: Action): boolean {
    return this.sources.get(action)!.size > 0;
  }
  pressed(action: Action): boolean {
    return this.fresh.has(action);
  }
  /** Call at the end of each game step so a press is seen exactly once. */
  endStep(): void {
    this.fresh.clear();
  }
  releaseAll(): void {
    for (const held of this.sources.values()) held.clear();
    this.fresh.clear();
  }
}

export function bindKeyboard(
  controls: Controls,
  isPlaying: () => boolean,
  keys: () => ReadonlyMap<string, Action>,
): void {
  addEventListener('keydown', (e) => {
    const action = keys().get(e.code);
    if (!action || e.ctrlKey || e.metaKey || e.altKey) return;
    if (isPlaying()) e.preventDefault();
    if (!e.repeat) controls.press(action, e.code);
  });
  addEventListener('keyup', (e) => {
    const action = keys().get(e.code);
    if (action) controls.release(action, e.code);
  });
  addEventListener('blur', () => controls.releaseAll());
}

export function bindTouchButton(controls: Controls, button: HTMLElement, action: Action): void {
  button.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    controls.press(action, 'touch');
    button.setPointerCapture(e.pointerId);
  });
  const up = () => controls.release(action, 'touch');
  button.addEventListener('pointerup', up);
  button.addEventListener('pointercancel', up);
  button.addEventListener('contextmenu', (e) => e.preventDefault());
}

/** ◀ and ▶ as one pad: a thumb can slide from one to the other without letting go. */
export function bindTouchPad(controls: Controls, pad: HTMLElement): void {
  const buttons = [...pad.children] as HTMLElement[];
  const aim = (e: PointerEvent) => {
    const box = pad.getBoundingClientRect();
    const right = e.clientX > box.left + box.width / 2;
    controls.release(right ? 'left' : 'right', 'touch');
    controls.press(right ? 'right' : 'left', 'touch');
    buttons.forEach((b, i) => b.classList.toggle('held', (i === 1) === right));
  };
  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    pad.setPointerCapture(e.pointerId);
    aim(e);
  });
  pad.addEventListener('pointermove', (e) => {
    if (pad.hasPointerCapture(e.pointerId)) aim(e);
  });
  const up = () => {
    controls.release('left', 'touch');
    controls.release('right', 'touch');
    for (const b of buttons) b.classList.remove('held');
  };
  pad.addEventListener('pointerup', up);
  pad.addEventListener('pointercancel', up);
  pad.addEventListener('contextmenu', (e) => e.preventDefault());
}

/** Reads the first connected gamepad. Returns the actions that went down since the last poll. */
export function createGamepadPoller(controls: Controls): () => Action[] {
  const down = new Set<Action>();
  const now = new Set<Action>();
  const started: Action[] = [];
  return () => {
    now.clear();
    started.length = 0;
    const pad = navigator.getGamepads?.().find((p) => p?.connected);
    if (pad) {
      for (const [index, action] of PAD_BUTTONS) {
        if (pad.buttons[index]?.pressed) now.add(action);
      }
      if (pad.axes[0] < -STICK_DEADZONE) now.add('left');
      if (pad.axes[0] > STICK_DEADZONE) now.add('right');
      if (pad.axes[1] < -STICK_DEADZONE) now.add('up');
      if (pad.axes[1] > STICK_DEADZONE) now.add('down');
    }
    for (const action of ACTIONS) {
      if (now.has(action) && !down.has(action)) {
        down.add(action);
        started.push(action);
        controls.press(action, 'pad');
      } else if (!now.has(action) && down.has(action)) {
        down.delete(action);
        controls.release(action, 'pad');
      }
    }
    return started;
  };
}
