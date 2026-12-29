import type { Action } from './input';

/** The first key of an action is the one shown on screen. */
const DEFAULTS = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  jump: ['Space', 'ArrowUp', 'KeyW'],
  act: ['KeyE'],
  alt: ['KeyQ'],
  scan: ['KeyF'],
  swap: ['Tab'],
  overload: ['KeyR', 'KeyX'],
} as const satisfies Partial<Record<Action, readonly string[]>>;

export type RemapAction = keyof typeof DEFAULTS;
export const REMAPPABLE = Object.keys(DEFAULTS) as RemapAction[];
/** The player's own keys, as `KeyboardEvent.code`. An empty string keeps the default keys. */
export type KeyMap = Record<RemapAction, string>;
export const defaultKeys = (): KeyMap => ({
  left: '',
  right: '',
  jump: '',
  act: '',
  alt: '',
  scan: '',
  swap: '',
  overload: '',
});

const PAUSE = 'Escape'; // always works, so nobody can lock themselves out of the menu
/** The key shown for an action: the player's own, or its first default key that no other action has taken. */
export const mainKey = (keys: KeyMap, action: RemapAction): string =>
  keys[action] ||
  (DEFAULTS[action].find((code) => !REMAPPABLE.some((a) => keys[a] === code)) ?? DEFAULTS[action][0]);

/** Which key does what. The player's own keys win over the default ones. */
export function keyBindings(keys: KeyMap): ReadonlyMap<string, Action> {
  const map = new Map<string, Action>();
  for (const action of REMAPPABLE)
    if (!keys[action]) for (const code of DEFAULTS[action]) map.set(code, action);
  for (const action of REMAPPABLE) if (keys[action]) map.set(keys[action], action);
  return map.set(PAUSE, 'pause');
}

/** Gives an action a new key. If another action used it, the two trade places, so nothing is left without one. */
export function assignKey(keys: KeyMap, action: RemapAction, code: string): KeyMap {
  if (code === PAUSE) return keys;
  const next = { ...keys };
  const other = REMAPPABLE.find((a) => a !== action && mainKey(keys, a) === code);
  if (other) next[other] = mainKey(keys, action);
  next[action] = code;
  return next;
}

const NAMES: Record<string, string> = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' };
export function keyLabel(code: string): string {
  return (
    NAMES[code] ??
    code
      .replace(/^(Key|Digit)/, '')
      .replace(/^(\w+)(Left|Right)$/, '$2 $1')
      .replace(/^Numpad(.+)$/, 'Num $1')
  );
}

/** Fills in key names: "{act} · skip" becomes "E · skip". */
export const withKeys = (text: string, name: (action: RemapAction) => string): string =>
  text.includes('{') ? text.replace(/\{(\w+)\}/g, (_, action: RemapAction) => name(action)) : text;
