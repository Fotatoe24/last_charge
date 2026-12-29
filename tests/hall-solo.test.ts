import { describe, expect, it } from 'vitest';
import { playStory, type BotOptions, stationSave as start } from './bot';

describe('bot playthrough of the station', () => {
  it.each<[boolean, boolean, boolean, BotOptions['warden']?]>([
    [false, true, true],
    [false, false, true],
    [false, true, false],
    [false, false, false],
    [false, true, true, 'trick'],
    [false, false, false, 'thruster'],
    [false, true, true, 'thruster'],
  ])(
    'reaches the final choice (sync link %s, dam %s, radio %s, warden %s)',
    (syncLink, damFixed, tookRadio, warden = 'sneak') => {
      const save = start('station', { damFixed, tookRadio }, syncLink);
      const r = playStory({ choice: 'act', warden, save, limit: 400 });
      expect(r.game.mode).toBe('choice');
      expect(r.areas).toEqual(['station', syncLink ? 'hall_duo' : 'hall', 'station']);
      expect(r.minCharge).toBeGreaterThan(5);
      expect(r.falls).toBe(0);
      expect(r.game.save.flags.wardenMethod).toBe(warden);
      expect(r.game.save.upgrades.thruster).toBe(warden !== 'thruster');
    },
  );
});
