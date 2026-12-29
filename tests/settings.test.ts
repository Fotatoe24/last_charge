import { describe, expect, it } from 'vitest';
import { Controls } from '../src/core/input';
import {
  assignKey,
  defaultKeys,
  keyBindings,
  keyLabel,
  mainKey,
  REMAPPABLE,
  withKeys,
} from '../src/core/keys';
import { emptySave, newStorySave, parseSave } from '../src/core/save';
import { Game } from '../src/game';
import { PROMPTS, TEXT } from '../src/story/dialogue';

describe('keys', () => {
  it('start with the defaults', () => {
    const keys = keyBindings(defaultKeys());
    expect(['ArrowLeft', 'KeyA', 'Space', 'KeyW', 'KeyE', 'Tab', 'Escape'].map((k) => keys.get(k))).toEqual([
      'left',
      'left',
      'jump',
      'jump',
      'act',
      'swap',
      'pause',
    ]);
  });
  it('replace the old key of an action', () => {
    const keys = keyBindings(assignKey(defaultKeys(), 'act', 'KeyT'));
    expect(keys.get('KeyT')).toBe('act');
    expect(keys.get('KeyE')).toBeUndefined();
  });
  it('show the next key when an older save already uses the first one', () => {
    const keys = { ...defaultKeys(), act: 'KeyR' };
    expect(mainKey(keys, 'overload')).toBe('KeyX');
    expect(keyBindings(keys).get('KeyX')).toBe('overload');
  });
  it('trade places when a key is already used', () => {
    const map = assignKey(defaultKeys(), 'act', 'KeyQ');
    expect(mainKey(map, 'act')).toBe('KeyQ');
    expect(mainKey(map, 'alt')).toBe('KeyE');
  });
  it('never leave an action without a key, whatever the player does', () => {
    let map = defaultKeys();
    const codes = ['KeyA', 'KeyW', 'Space', 'KeyE', 'ArrowUp', 'KeyD', 'Tab', 'KeyF', 'KeyQ', 'KeyX'];
    for (let i = 0; i < 300; i++) {
      map = assignKey(map, REMAPPABLE[(i * 5) % REMAPPABLE.length], codes[(i * 7 + (i >> 3)) % codes.length]);
      const bound = keyBindings(map);
      for (const action of REMAPPABLE) expect(bound.get(mainKey(map, action))).toBe(action);
      expect(bound.get('Escape')).toBe('pause');
    }
  });
  it('cannot take Esc', () => {
    expect(assignKey(defaultKeys(), 'jump', 'Escape')).toEqual(defaultKeys());
  });
  it('have readable names', () => {
    expect(['KeyE', 'Digit4', 'ArrowLeft', 'Space', 'ShiftLeft', 'Numpad5'].map(keyLabel)).toEqual([
      'E',
      '4',
      '←',
      'Space',
      'Left Shift',
      'Num 5',
    ]);
  });
  it('show up in the game texts', () => {
    const save = emptySave();
    const game = new Game(new Controls(), {}, save);
    game.say(TEXT.b1_hint, 1);
    expect(game.msg.text).toBe('← → walk · Space hop · E use. Stand at a charger to refill.');
    save.settings.keys = assignKey(save.settings.keys, 'act', 'KeyR');
    game.say(TEXT.b1_hint, 1);
    expect(game.msg.text).toContain('R use');
  });
  it('are filled in for every text that mentions one', () => {
    for (const text of Object.values(TEXT)) {
      expect(withKeys(text, (a) => (REMAPPABLE.includes(a) ? 'ok' : '{bad}'))).not.toMatch(/[{}]/);
      expect(text).not.toMatch(/\b(press|hold) [EQFR]\b|\bTab\b/i);
    }
    for (const p of Object.values(PROMPTS))
      for (const o of p.options) expect(['E', 'Q', 'R']).toContain(o.key);
  });
});

describe('settings', () => {
  it('are kept through a reload and a new story', () => {
    const save = emptySave();
    Object.assign(save.settings, { masterVolume: 40, shake: false, highContrast: true, touchSize: 'large' });
    save.settings.keys = assignKey(save.settings.keys, 'jump', 'KeyJ');
    const back = newStorySave(parseSave(JSON.stringify(save)));
    expect(back.settings).toEqual(save.settings);
  });
  it('get sensible values from an older or damaged save', () => {
    const old = { version: 1, settings: { voiceVolume: 30, masterVolume: 900, touchSize: 'huge', keys: 7 } };
    const { settings } = parseSave(JSON.stringify(old));
    expect(settings).toMatchObject({ voiceVolume: 30, masterVolume: 100, effectsVolume: 100, shake: true });
    expect(settings.touchSize).toBe('medium');
    expect(settings.keys).toEqual(defaultKeys());
  });
});
