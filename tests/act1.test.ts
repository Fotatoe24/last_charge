import { describe, expect, it } from 'vitest';
import { playAct1 } from './bot';

describe('bot playthrough of Act 1', () => {
  it('finishes when it strips every robot and plays the log', () => {
    const r = playAct1('act');
    expect(r.ending?.kind).toBe('act');
    expect(r.levels).toEqual([0, 1, 2, 3, 4]);
    expect(r.minCharge).toBeGreaterThan(0);
    expect(r.game.story).toMatchObject({ salvage: 2, logs: 1, cap: 125, cleaned: true });
  });

  it('finishes when it leaves every robot alone', () => {
    const r = playAct1('alt');
    expect(r.ending?.kind).toBe('act');
    expect(r.minCharge).toBeGreaterThan(0);
    expect(r.game.story).toMatchObject({ salvage: 0, logs: 0, cap: 100 });
    expect(r.game.story.choices).toEqual(['cleaner_leave', 'crew_leave']);
  });
});
