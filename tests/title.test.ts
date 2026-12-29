import { describe, expect, it } from 'vitest';
import { Controls } from '../src/core/input';
import { emptySave } from '../src/core/save';
import { MENU } from '../src/core/tuning';
import { Game } from '../src/game';

describe('title screen', () => {
  it('shows Kip as he wakes up when there is no story yet', () => {
    const game = new Game(new Controls(), {}, emptySave());
    game.quit();
    expect(game.mode).toBe('menu');
    expect(game.kip.charge).toBe(MENU.newCharge);
  });
  it('shows the saved battery, and does not drain it', () => {
    const game = new Game(new Controls(), {}, emptySave());
    game.startStory();
    Object.assign(game.save, { charge: 78, capacity: 125 });
    game.quit();
    for (let i = 0; i < 1200; i++) game.update(1 / 120);
    expect([game.kip.charge, game.kip.cap]).toEqual([78, 125]);
  });
  it('repeats the signal quietly', () => {
    const heard: string[] = [];
    const game = new Game(new Controls(), { sound: (s) => heard.push(s) }, emptySave());
    game.quit();
    for (let i = 0; i < 120 * (MENU.pingEvery * 3 + 1); i++) game.update(1 / 120);
    expect(heard).toEqual(['pingFaint', 'pingFaint', 'pingFaint']);
  });
});
