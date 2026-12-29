import { expect, it } from 'vitest';
import { AREA_ORDER } from '../src/levels/areas';
import { playStory } from './bot';

it.each(['act', 'alt'] as const)('plays the whole story in one go with %s', (choice) => {
  const r = playStory({ choice, limit: 1500 });
  expect(r.ending?.kind).toBe('act');
  const hall = choice === 'act' ? 'hall_duo' : 'hall';
  expect(r.areas).toEqual([...AREA_ORDER, hall, 'station']);
  expect(r.minCharge).toBeGreaterThan(0);
  expect(r.game.save.capacity).toBe(choice === 'act' ? 150 : 125);
  expect(r.game.save.flags.salvageCount).toBe(choice === 'act' ? 4 : 0);
  expect(r.game.save.upgrades.syncLink).toBe(choice === 'act');
});
