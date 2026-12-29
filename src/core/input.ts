export const ACTIONS = ['left', 'right', 'jump', 'act', 'alt', 'scan', 'swap', 'pause'] as const;
export type Action = (typeof ACTIONS)[number];

const KEYS: Record<string, Action> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Space: 'jump',
  ArrowUp: 'jump',
  KeyW: 'jump',
  KeyE: 'act',
  KeyQ: 'alt',
  KeyF: 'scan',
  Tab: 'swap',
  Escape: 'pause',
};

/** Standard-mapping gamepad buttons. */
const PAD_BUTTONS: Record<number, Action> = {
  0: 'jump',
  1: 'alt',
  2: 'act',
  3: 'scan',
  4: 'swap',
  5: 'swap',
  9: 'pause',
  14: 'left',
  15: 'right',
};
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

export function bindKeyboard(controls: Controls, isPlaying: () => boolean): void {
  addEventListener('keydown', (e) => {
    const action = KEYS[e.code];
    if (!action || e.ctrlKey || e.metaKey || e.altKey) return;
    if (isPlaying()) e.preventDefault();
    if (!e.repeat) controls.press(action, e.code);
  });
  addEventListener('keyup', (e) => {
    const action = KEYS[e.code];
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

/** Reads the first connected gamepad. Returns the actions that went down since the last poll. */
export function createGamepadPoller(controls: Controls): () => Action[] {
  const down = new Set<Action>();
  return () => {
    const now = new Set<Action>();
    const pad = navigator.getGamepads?.().find((p) => p?.connected);
    if (pad) {
      for (const [index, action] of Object.entries(PAD_BUTTONS)) {
        if (pad.buttons[Number(index)]?.pressed) now.add(action);
      }
      if (pad.axes[0] < -STICK_DEADZONE) now.add('left');
      if (pad.axes[0] > STICK_DEADZONE) now.add('right');
    }
    const started: Action[] = [];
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
