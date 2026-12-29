import { describe, expect, it } from 'vitest';
import { AREA_ORDER } from '../src/levels/areas';
import { playAct1 } from './bot';

describe('bot playthrough of Act 1', () => {
  it('finishes when it strips every robot and plays the log', () => {
    const r = playAct1('act');
    expect(r.areas).toEqual(AREA_ORDER.slice(0, 5));
    expect(r.game.save.area).toBe('downtown');
    expect(r.minCharge).toBeGreaterThan(0);
    expect(r.game.save).toMatchObject({
      capacity: 125,
      task: 'findSource',
      flags: { salvageCount: 2, logsHeard: ['VO_ARCEO_01'] },
    });
  });

  it('finishes when it leaves every robot alone', () => {
    const r = playAct1('alt');
    expect(r.game.save.area).toBe('downtown');
    expect(r.minCharge).toBeGreaterThan(0);
    expect(r.game.save).toMatchObject({ capacity: 100, flags: { salvageCount: 0, logsHeard: [] } });
    expect(r.game.save.flags.resolved).toEqual(['f1_offices.R1#leave', 'roof.K1#leave', 'roof.P1']);
  });
});
