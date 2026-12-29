import { describe, expect, it } from 'vitest';
import script from '../docs/VOICE_SCRIPT.md?raw';
import { Controls } from '../src/core/input';
import { emptySave, parseSave } from '../src/core/save';
import { LOOP, VOICE } from '../src/core/tuning';
import {
  subtitleTime,
  voiceLevel,
  VoicePlayer,
  type Clip,
  type VoiceBackend,
  type VoiceSettings,
} from '../src/core/voice';
import { Game } from '../src/game';
import { AREA_ORDER, LEVELS, PLANNED_AREAS } from '../src/levels/areas';
import { VOICE_EVENTS, VOICE_LINES, voiceLine } from '../src/story/voice';

describe('voice.ts and VOICE_SCRIPT.md', () => {
  const rows = [...script.matchAll(/^\| `(\w+)` \| (\w+).*? \| .* \| (.*) \|\r?$/gm)];
  it('list the same lines with the same words', () => {
    expect(rows).toHaveLength(75);
    expect(VOICE_LINES.map((l) => [l.id, l.voice, l.text])).toEqual(rows.map((r) => [r[1], r[2], r[3]]));
    expect(new Set(VOICE_LINES.map((l) => l.id)).size).toBe(VOICE_LINES.length);
  });
  it('use triggers that exist', () => {
    for (const { id, trigger } of VOICE_LINES) {
      const [area, moment] = trigger.split('.');
      if (!moment) expect(VOICE_EVENTS, id).toContain(trigger);
      else expect([...AREA_ORDER, ...PLANNED_AREAS], id).toContain(area);
      const level = LEVELS.get(area);
      if (level && /^[A-Z]\d+$/.test(moment))
        expect(
          level.markers.map((m) => m.name),
          id,
        ).toContain(moment);
    }
  });
});

/** A backend whose clips the test ends by hand. */
function fakeVoice(over: Partial<VoiceSettings> = {}) {
  const clips: { id: string; state: Clip['state']; paused: boolean }[] = [];
  const backend: VoiceBackend = {
    preload() {},
    start(line) {
      const clip = {
        id: line.id,
        state: 'playing' as Clip['state'],
        paused: false,
        pause: () => void (clip.paused = true),
        resume: () => void (clip.paused = false),
        stop: () => void (clip.state = 'ended'),
      };
      clips.push(clip);
      return clip;
    },
  };
  const settings = { voiceVolume: 90, subtitles: true, systemVoice: true, ...over };
  return { clips, backend, player: new VoicePlayer(backend, () => settings) };
}

describe('voice player', () => {
  it('queues story lines and drops system lines while something is playing', () => {
    const { clips, player } = fakeVoice();
    player.say('VO_ARCEO_01');
    player.say('SYS_CHARGER');
    player.say('VO_ARCEO_02');
    expect(clips.map((c) => c.id)).toEqual(['VO_ARCEO_01']);
    clips[0].state = 'ended';
    player.update(0.1);
    expect(clips.map((c) => c.id)).toEqual(['VO_ARCEO_01', 'VO_ARCEO_02']);
  });
  it('does not repeat a system line within 10 seconds', () => {
    const { clips, player } = fakeVoice();
    const sayAndEnd = () => {
      player.say('SYS_CHARGER');
      clips.at(-1)!.state = 'ended';
      player.update(0.1);
    };
    sayAndEnd();
    player.update(5);
    sayAndEnd();
    expect(clips).toHaveLength(1);
    player.update(5);
    sayAndEnd();
    expect(clips).toHaveLength(2);
  });
  it('shows a line without a recording long enough to read, even with subtitles off', () => {
    const { clips, player } = fakeVoice({ subtitles: false });
    player.say('VO_ARCEO_01');
    expect(player.showsStoryLine).toBe(false);
    clips[0].state = 'failed';
    expect(player.showsStoryLine).toBe(true);
    player.update(subtitleTime(voiceLine('VO_ARCEO_01')) - 0.1);
    expect(player.speaking).toBe(true);
    player.update(0.2);
    expect(player.speaking).toBe(false);
  });
  it('stays quiet when the system voice is off', () => {
    const { clips, player } = fakeVoice({ systemVoice: false });
    player.say('SYS_LOW');
    expect(clips).toHaveLength(0);
  });
});

describe('voice in the game', () => {
  const setup = (area = '') => {
    const voice = fakeVoice();
    const save = {
      ...emptySave(),
      area,
      furthest: area,
      checkpoint: { area, x: 2 },
      charge: 80,
      task: 'climbRoof',
    };
    const controls = new Controls();
    const game = new Game(controls, {}, save, voice.backend);
    const run = (seconds: number) => {
      for (let t = 0; t < seconds; t += LOOP.step) game.update(LOOP.step);
    };
    return { ...voice, game, controls, run };
  };

  it('speaks the three title cards with pauses, then wakes Kip', () => {
    const { game, clips, run } = setup();
    game.newStory();
    for (const id of ['N_INTRO_01', 'N_INTRO_02', 'N_INTRO_03']) {
      expect(clips.at(-1)!.id).toBe(id);
      expect(game.mode).toBe('intro');
      clips.at(-1)!.state = 'ended';
      run(VOICE.cardGap - 0.1);
      expect(game.voice.speaking).toBe(false);
      run(0.2);
    }
    expect(game.save.area).toBe('b1_storage');
    expect(clips.at(-1)!.id).toBe('SYS_REBOOT');
  });
  it('skips the cards with E, and works with no recordings at all', () => {
    const { game, controls, clips } = setup();
    game.newStory();
    controls.press('act');
    game.update(LOOP.step);
    expect(game.mode).toBe('story');
    expect(clips[0].state).toBe('ended');

    const silent = new Game(new Controls());
    silent.newStory();
    for (let t = 0; t < 25; t += LOOP.step) silent.update(LOOP.step);
    expect(silent.save.area).toBe('b1_storage');
  });
  it('plays a terminal log once for 2%, pauses with the game and stops when leaving', () => {
    const { game, controls, clips, run } = setup('f2_break');
    game.continueStory();
    game.kip.x = 33;
    run(0.1);
    const before = game.kip.charge;
    controls.press('act');
    run(0.1);
    expect(game.kip.charge).toBeCloseTo(before - 2, 0);
    expect(game.save.flags.logsHeard).toEqual(['VO_ARCEO_01']);
    const log = clips.find((c) => c.id === 'VO_ARCEO_01')!;
    game.pause();
    expect(log.paused).toBe(true);
    game.resume();
    expect(log.paused).toBe(false);
    game.kip.x = 49;
    run(0.1);
    expect(game.save.area).toBe('f3_server');
    expect(log.state).toBe('ended');
  });
  it('announces a low battery once per drop', () => {
    const { game, clips, run } = setup('f1_offices');
    game.continueStory();
    const said = () => clips.map((c) => c.id);
    game.kip.charge = 24;
    run(0.5);
    clips.at(-1)!.state = 'ended';
    run(12);
    expect(said()).toEqual(['SYS_LOW']);
    game.kip.charge = 9;
    run(0.1);
    expect(said()).toEqual(['SYS_LOW', 'SYS_CRITICAL']);
  });
  it('recognises the log id used by older saves', () => {
    expect(parseSave('{"version":1,"flags":{"logsHeard":["f2_arceo"]}}').flags.logsHeard).toEqual([
      'VO_ARCEO_01',
    ]);
  });
});

describe('recordings', () => {
  const files = Object.keys(import.meta.glob('../public/audio/voice/*.mp3')).map((f) => f.split('/').at(-1)!);
  it('are all named after a line in the script', () => {
    const ids = VOICE_LINES.map((l) => `${l.id}.mp3`);
    expect(files.filter((f) => !ids.includes(f))).toEqual([]);
    expect(files.length).toBeGreaterThan(0);
  });
  it('play the far signal much softer than the rest', () => {
    expect(voiceLevel(voiceLine('VO_SIGNAL_02'))).toBeLessThan(voiceLevel(voiceLine('VO_SIGNAL_01')) / 2);
  });
});
