import { expect } from 'vitest';
import { AREA_ORDER } from '../src/levels/areas';
import { playStory, TRIP_ROUTE } from './bot';

/** Bot playthrough of the whole story, up to the last question. */
export function checkWholeStory(choice: 'act' | 'alt'): void {
  const r = playStory({ choice, limit: 1900 });
  expect(r.game.mode).toBe('choice');
  const hall = choice === 'act' ? 'hall_duo' : 'hall';
  expect(r.areas).toEqual([...AREA_ORDER, ...TRIP_ROUTE, hall, 'station']);
  expect(r.minCharge).toBeGreaterThan(0);
  expect(r.game.save.capacity).toBe(choice === 'act' ? 150 : 165);
  expect(r.game.save.flags.salvageCount).toBe(choice === 'act' ? 7 : 4);
  expect(r.game.save.flags.rookState).toBe(choice === 'act' ? 'freed' : 'stripped');
  expect(r.game.save.flags.crewState).toBe(choice === 'act' ? 'stripped' : 'tags');
  expect(r.game.save.flags.packageDelivered).toBe(choice === 'act');
  expect(r.game.save.flags.seedling).toBe(choice === 'act');
  expect(r.game.save.flags.relayOn).toBe(choice === 'act');
  expect(r.game.save.flags.tookDelivery).toBe(choice === 'act');
  expect(r.game.save.flags.truthFound).toBe(choice === 'act');
  expect(r.game.save.flags.pipCarried).toBe(choice === 'act');
  expect(r.game.save.flags.wardenMethod).toBe(choice === 'act' ? 'trick' : 'sneak');
  expect(r.game.save.upgrades.syncLink).toBe(choice === 'act');
}
