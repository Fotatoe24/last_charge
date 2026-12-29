import { describe, expect, it } from 'vitest';
import { debugDefaults, debugSave, type DebugOptions } from '../src/core/debug';
import { Controls, type Action } from '../src/core/input';
import { emptySave, parseSave } from '../src/core/save';
import { FINALE, LOOP } from '../src/core/tuning';
import { Game, type Ending } from '../src/game';
import { LEVELS } from '../src/levels/areas';
import { canSwap } from '../src/modes/finale';
import { choicesSummary } from '../src/story/dialogue';
import { availableEndings, ENDING_ORDER, type EndingId } from '../src/story/endings';

/** Starts in the radio room with the generator running, like the debug menu does. */
function atChoice(options: Partial<DebugOptions> = {}, syncLink = false) {
  const defaults = debugDefaults();
  const upgrades = { ...defaults.upgrades, syncLink };
  const save = debugSave(emptySave(), 'choice', { ...defaults, ...options, upgrades });
  const controls = new Controls();
  const lines: string[] = [];
  const asked: (readonly EndingId[])[] = [];
  let ending: Ending | null = null;
  const game = new Game(controls, { ended: (e) => (ending = e), choice: (o) => asked.push(o) }, save);
  const say = game.voice.say.bind(game.voice);
  game.voice.say = (id) => {
    lines.push(id);
    say(id);
  };
  game.continueStory();
  const step = () => game.update(LOOP.step);
  const tap = (action: Action) => {
    controls.press(action);
    step();
    controls.release(action);
  };
  /** Plays an ending to the credits. With the Sync link it acts like a player who follows the marker. */
  const playOut = (id: EndingId) => {
    game.chooseEnding(id);
    const stages = new Set<string>();
    let steps = 0;
    for (; !ending && steps < 200 / LOOP.step; steps++) {
      const f = game.finale!;
      stages.add(f.stage);
      if (f.playable && !f.card) {
        const body = f.who === 'kip' ? f.kip : f.vesper;
        const tending = f.steps[f.step].tend;
        const goal = f.goal ?? (tending ? 21 : f.stage === 'road' ? -Infinity : null);
        const ahead = goal === null ? 0 : goal - (body.x + body.w / 2);
        controls.releaseAll();
        if (f.prompt && steps % 8 === 0) controls.press('act');
        else if (ahead > 0.3) controls.press('right');
        else if (ahead < -0.3) controls.press('left');
      }
      step();
    }
    return { ending, stages: [...stages], seconds: steps * LOOP.step };
  };
  return { game, controls, lines, asked, step, tap, playOut };
}

describe('the last question', () => {
  it('offers the hidden ending only with the dam running and at most one robot stripped', () => {
    const offered = (options: Partial<DebugOptions>) => availableEndings(atChoice(options).game.save);
    expect(offered({ damFixed: true, salvageCount: 1, rookFreed: true })).toEqual([...ENDING_ORDER]);
    expect(offered({ damFixed: true, salvageCount: 2 })).not.toContain('both');
    expect(offered({ damFixed: false, salvageCount: 0 })).toEqual(['calling', 'garden', 'walk']);
    expect(offered({ damFixed: false, tookDelivery: true })).toContain('both');
    expect(offered({ damFixed: false, tookDelivery: true, salvageCount: 2 })).not.toContain('both');
  });
  it.each([
    [true, 'VO_VESPER_CHOICE_TWO'],
    [false, 'VO_VESPER_CHOICE'],
  ])('is asked when Kip answers Vesper (dam %s), and can wait', (damFixed, line) => {
    const { game, asked, lines, step, tap } = atChoice({ damFixed });
    game.kip.x = LEVELS.get('station')!.markers.find((m) => m.name === 'Y1')!.x - 1;
    step();
    expect(game.kip.prompt).toBe('decide');
    tap('act');
    expect(game.mode).toBe('choice');
    expect(asked).toHaveLength(1);
    expect(lines).toContain(line);
    game.leaveChoice();
    step();
    expect(game.mode).toBe('story');
    expect(game.save.endingsSeen).toEqual([]);
  });
  it.each([
    [true, true, 'VO_VESPER_CHOICE_TWO'],
    [true, false, 'VO_VESPER_CHOICE_TWO'],
    [false, true, 'VO_VESPER_CHOICE_TWO_ROOK'],
    [false, false, 'VO_VESPER_CHOICE'],
  ])('names where the power comes from (dam %s, delivery %s)', (damFixed, tookDelivery, line) => {
    const { game, lines } = atChoice({ damFixed, tookDelivery });
    game.openChoice();
    expect(lines).toEqual([line]);
    expect(game.task).toBe('unassigned');
  });
  it('refuses an ending that is not available', () => {
    const { game } = atChoice({ damFixed: false });
    game.chooseEnding('both');
    expect(game.finale).toBeNull();
  });
});

describe('endings', () => {
  const cards = { calling: 'CALLING', garden: 'GARDEN', walk: 'WALK', trade: 'TRADE', both: 'BOTH' };
  const cases = ENDING_ORDER.flatMap((id) => [false, true].map((sync) => [id, sync] as const));
  it.each(cases)('plays "%s" to the credits (sync link %s)', (id, sync) => {
    const { game, lines, playOut } = atChoice({ rookFreed: id === 'trade' }, sync);
    const r = playOut(id);
    expect(r.ending?.kind).toBe('finale');
    expect(r.seconds).toBeLessThan(150);
    expect(lines).toContain(`VO_VESPER_END_${cards[id]}`);
    expect(lines.indexOf(`N_END_${cards[id]}`)).toBeGreaterThan(lines.indexOf(`VO_VESPER_END_${cards[id]}`));
    expect(r.stages.includes('road')).toBe(id === 'walk' || id === 'both');
    expect(game.save.endingsSeen).toEqual([id]);
    expect(parseSave(JSON.stringify(game.save)).endingsSeen).toEqual([id]);
    game.continueStory(); // and the other endings are still there
    expect(game.finale).toBeNull();
    expect(game.save.area).toBe('station');
  });
  it('brings Spark along only if it was saved', () => {
    const line = 'N_END_WALK_SPARK';
    const saved = atChoice({ sharedDrone: true });
    saved.playOut('walk');
    expect(saved.lines).toContain(line);
    expect(saved.lines.at(-1)).toBe('SYS_TASK_SOMEONE');
    const left = atChoice({ sharedDrone: false });
    left.playOut('walk');
    expect(left.lines).not.toContain(line);
  });
  it('lets the radio walker call on only if Kip left it its radio', () => {
    for (const tookRadio of [true, false]) {
      const { lines, playOut } = atChoice({ tookRadio });
      playOut('calling');
      expect(lines.includes('VO_SIGNAL_02')).toBe(!tookRadio);
    }
  });
  it('says every line once', () => {
    for (const id of ENDING_ORDER) {
      const { lines, playOut } = atChoice({ rookFreed: true, pipCarried: true, tookRadio: false });
      playOut(id);
      expect(new Set(lines).size).toBe(lines.length);
    }
  });
  it('ends the garden by itself if the player does nothing', () => {
    const { game, step } = atChoice({}, true);
    game.chooseEnding('garden');
    for (let t = 0; t < FINALE.tend + 4; t += LOOP.step) step();
    expect(game.finale!.steps[game.finale!.step].tend).toBeUndefined();
  });
  it('switches robots only where both can act', () => {
    const { game, step, tap } = atChoice({}, true);
    game.chooseEnding('garden');
    for (let t = 0; t < 2.2; t += LOOP.step) step();
    expect(canSwap(game.finale!)).toBe(true);
    expect(game.finale!.who).toBe('kip');
    tap('swap');
    expect(game.finale!.who).toBe('vesper');
    game.chooseEnding('calling');
    expect(canSwap(game.finale!)).toBe(false);
  });
  it('can be skipped to the card, which still counts', () => {
    const { game } = atChoice();
    game.chooseEnding('garden');
    game.skipFinale();
    expect(game.finale!.card).toBe(true);
    expect(game.save.endingsSeen).toEqual(['garden']);
    game.skipFinale();
    expect(game.mode).toBe('ended');
  });
});

describe('the First Green', () => {
  const grown = (id: EndingId, sync: boolean) => {
    const t = atChoice({ rookFreed: true }, sync);
    t.game.chooseEnding(id);
    for (let s = 0; s < 40 && !t.game.finale!.steps[t.game.finale!.step].green; s += LOOP.step) {
      const f = t.game.finale!;
      const body = f.who === 'kip' ? f.kip : f.vesper;
      const ahead = f.goal === null ? 0 : f.goal - (body.x + body.w / 2);
      t.controls.releaseAll();
      if (f.prompt) t.controls.press('act');
      else if (ahead > 0.3) t.controls.press('right');
      else if (ahead < -0.3) t.controls.press('left');
      t.step();
    }
    t.controls.releaseAll();
    return t;
  };
  it.each(['calling', 'trade', 'both'] as const)('leaves the player in control in %s', (id) => {
    for (const sync of [true, false]) {
      const { game, controls, step } = grown(id, sync);
      const f = game.finale!;
      const { step: at, who } = f;
      const body = who === 'kip' ? f.kip : f.vesper;
      const { x } = body;
      const before = f.plants[0];
      controls.press('left');
      for (let s = 0; s < 1; s += LOOP.step) step();
      expect(body.x).toBeLessThan(x - 1);
      expect(f.plants[0]).toBeGreaterThan(before);
      expect(f.step).toBe(at);
      for (let s = 0; s < 12 && f.step === at; s += LOOP.step) step(); // out of the room
      expect(f.step).toBe(at + 1);
    }
  });
  it('is there in the garden too, until the power fades', () => {
    const { game, step } = atChoice();
    game.chooseEnding('garden');
    for (let s = 0; s < 28; s += LOOP.step) step();
    const f = game.finale!;
    expect(f.plants.every((p) => p > 0)).toBe(true);
    expect(f.steps[f.step].tend).toBe(true);
  });
});

describe('the new storyline in the endings', () => {
  it('lets Rook make its offer only if it was freed', () => {
    const ask = (rookFreed: boolean) => {
      const t = atChoice({ rookFreed });
      t.game.openChoice();
      return { lines: t.lines, options: t.asked[0] };
    };
    expect(ask(true).lines).toEqual(['VO_VESPER_CHOICE_TWO', 'VO_VESPER_ROOK']);
    expect(ask(true).options).toContain('trade');
    expect(ask(false).lines).toEqual(['VO_VESPER_CHOICE_TWO']);
    expect(ask(false).options).not.toContain('trade');
  });
  it('plays The trade in the order of the script', () => {
    const { game, lines, playOut } = atChoice({ rookFreed: true });
    playOut('trade');
    expect(lines.filter((l) => l !== 'VO_SIGNAL_02')).toEqual([
      'VO_ROOK_TRADE',
      'VO_VESPER_END_TRADE',
      'N_END_TRADE',
    ]);
    expect(game.finale).toMatchObject({ rook: 0, kipPower: 1, vesperPower: 1 });
  });
  it.each([...ENDING_ORDER])("plays Nell's last message in %s, if Pip came along", (id) => {
    const heard = (pipCarried: boolean) => {
      const t = atChoice({ pipCarried, rookFreed: true });
      t.playOut(id);
      return t.lines;
    };
    const lines = heard(true);
    const card = lines.findIndex((l) => l.startsWith('N_END'));
    expect(lines.indexOf('VO_NELL_04')).toBeGreaterThanOrEqual(0);
    expect(lines.indexOf('VO_NELL_04')).toBeLessThan(card);
    expect(heard(false)).not.toContain('VO_NELL_04');
  });
  it('is answered after three of the endings, if the relay is on', () => {
    const waits = (id: EndingId, relayOn: boolean) => {
      const t = atChoice({ relayOn, rookFreed: true });
      t.playOut(id);
      return t.game.epilogueWaits;
    };
    expect(ENDING_ORDER.filter((id) => waits(id, true))).toEqual(['calling', 'trade', 'both']);
    expect(ENDING_ORDER.filter((id) => waits(id, false))).toEqual([]);
  });
  it('lets the Aurora answer by name, if Kip knows of it', () => {
    const { game, lines, step, playOut } = atChoice({ relayOn: true, truthFound: true });
    playOut('calling');
    game.startEpilogue();
    for (let t = 0; t < 30; t += LOOP.step) step();
    expect(lines.slice(-2)).toEqual(['VO_ANSWER_01', 'VO_ANSWER_02']);
  });
  it('plays the epilogue once and then lets go', () => {
    const { game, lines, step, playOut } = atChoice({ relayOn: true });
    let over = 0;
    game.hooks.epilogueEnded = () => over++;
    playOut('calling');
    game.startEpilogue();
    expect(game.mode).toBe('epilogue');
    for (let t = 0; t < 25; t += LOOP.step) step();
    expect(lines.at(-1)).toBe('VO_ANSWER_01');
    expect(over).toBe(1);
    expect(game.epilogueWaits).toBe(false);
    expect(game.save.endingsSeen).toEqual(['calling', 'answers']);
  });
});

it('sums up the choices', () => {
  const flags = {
    ...emptySave().flags,
    salvageCount: 2,
    damFixed: true,
    logsHeard: ['a', 'b', 'c', 'd', 'e'],
  };
  const text = choicesSummary(flags, 10);
  expect(text).toContain('You stripped 2 robots. You heard 5 of 10 voice logs. You fixed the dam.');
});

it('the debug menu can start at every area', () => {
  for (const id of LEVELS.keys()) {
    const save = debugSave(emptySave(), id as Parameters<typeof debugSave>[1], debugDefaults());
    const game = new Game(new Controls(), {}, save);
    game.continueStory();
    game.update(LOOP.step);
    expect(game.save.area).toBe(id);
    expect(game.mode).toBe('story');
  }
});
