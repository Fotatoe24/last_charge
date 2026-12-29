import { expect, it } from 'vitest';
import { playStory } from './bot';

it('can finish the clean run without a shutdown (act)', () => {
  const r = playStory({ choice: 'act', run: 'clean', limit: 2100 });
  expect(r.game.mode).toBe('choice');
  expect(r.minCharge).toBeGreaterThan(0);
  expect(r.game.save.run).toBe('clean');
  expect(r.game.save.capacity).toBe(100);
  expect(r.game.save.flags.salvageCount).toBe(0);
}, 90_000);
