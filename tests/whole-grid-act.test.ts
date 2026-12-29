import { expect, it } from 'vitest';
import { playStory } from './bot';

it('can finish the grid run without a shutdown (act)', () => {
  const r = playStory({ choice: 'act', run: 'grid', limit: 2100 });
  expect(r.game.mode).toBe('choice');
  expect(r.minCharge).toBeGreaterThan(0);
  expect(r.game.save.run).toBe('grid');
}, 90_000);
