import { describe, expect, it } from 'vitest';
import { playStory, stationSave as start } from './bot';

describe('bot playthrough of the station', () => {
  it.each([
    [false, true, true],
    [false, false, true],
    [false, true, false],
    [false, false, false],
  ])('reaches the final choice (sync link %s, dam %s, radio %s)', (syncLink, damFixed, tookRadio) => {
    const save = start('station', { damFixed, tookRadio }, syncLink);
    const r = playStory({ choice: 'act', save, limit: 400 });
    expect(r.ending?.kind).toBe('act');
    expect(r.areas).toEqual(['station', syncLink ? 'hall_duo' : 'hall', 'station']);
    expect(r.minCharge).toBeGreaterThan(5);
    expect(r.falls).toBe(0);
  });
});
