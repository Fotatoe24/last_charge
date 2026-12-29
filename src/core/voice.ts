import type { VoiceId, VoiceLine } from '../story/voice';
import { voiceLine } from '../story/voice';
import type { GameAudio } from './audio';
import { VOICE } from './tuning';

/** One recording being played. */
export interface Clip {
  /** 'failed' covers a missing file and a browser that refuses to play. */
  readonly state: 'loading' | 'playing' | 'ended' | 'failed';
  pause(): void;
  resume(): void;
  stop(): void;
}
export interface VoiceBackend {
  preload(id: VoiceId): void;
  start(line: VoiceLine): Clip;
}

export interface VoiceSettings {
  voiceVolume: number; // 0 to 100
  subtitles: boolean;
  systemVoice: boolean;
}

/** Seconds to read a line that has no recording. */
export function subtitleTime({ text }: VoiceLine): number {
  return Math.max(VOICE.subtitleMin, Math.min(VOICE.subtitleMax, text.length / VOICE.readingSpeed));
}

/** How loud a recording is played, before the volume setting. */
export const voiceLevel = ({ voice, faint }: VoiceLine): number =>
  VOICE.levels[voice] * (faint ? VOICE.faint : 1);

const filterOf = ({ radio, toy }: VoiceLine) => (radio ? 'radio' : toy ? 'toy' : null);

const SILENT_CLIP: Clip = { state: 'failed', pause() {}, resume() {}, stop() {} };
export const SILENT_BACKEND: VoiceBackend = { preload() {}, start: () => SILENT_CLIP };

/**
 * Decides which line is spoken when. Story lines wait their turn; system lines are dropped if anything
 * else is speaking. Without a recording the line still takes its turn as a subtitle.
 */
export class VoicePlayer {
  private current: { line: VoiceLine; clip: Clip; t: number } | null = null;
  private queue: VoiceLine[] = [];
  private lastSystem = new Map<string, number>();
  private clock = 0;

  constructor(
    private readonly backend: VoiceBackend,
    private readonly settings: () => VoiceSettings,
  ) {}

  get speaking(): boolean {
    return this.current !== null;
  }
  /** The line being spoken, for the subtitle. */
  get line(): VoiceLine | null {
    return this.current?.line ?? null;
  }
  /** True while a story line should be on screen. With subtitles off, only a line without sound is. */
  get showsStoryLine(): boolean {
    if (!this.current || this.current.line.voice === 'system') return false;
    return this.settings().subtitles || this.current.clip.state === 'failed';
  }
  get showsSystemLine(): boolean {
    return this.current?.line.voice === 'system' && this.settings().subtitles;
  }

  preload(id: VoiceId): void {
    this.backend.preload(id);
  }

  say(id: VoiceId): void {
    const line = voiceLine(id);
    if (line.voice === 'system') {
      if (!this.settings().systemVoice || this.current || this.queue.length) return;
      if (this.clock - (this.lastSystem.get(id) ?? -Infinity) < VOICE.systemRepeat) return;
      this.lastSystem.set(id, this.clock);
    }
    this.queue.push(line);
    if (!this.current) this.next();
  }

  update(dt: number): void {
    this.clock += dt;
    const c = this.current;
    if (!c) return;
    c.t += dt;
    if (c.clip.state === 'loading' && c.t > VOICE.loadTimeout) {
      c.clip.stop();
      c.clip = SILENT_CLIP;
    }
    if (c.clip.state === 'ended' || (c.clip.state === 'failed' && c.t >= subtitleTime(c.line))) this.next();
  }

  private next(): void {
    const line = this.queue.shift();
    this.current = line ? { line, clip: this.backend.start(line), t: 0 } : null;
  }

  /** Ends the current line early. */
  skip(): void {
    this.current?.clip.stop();
    this.next();
  }

  pause(): void {
    this.current?.clip.pause();
  }
  resume(): void {
    this.current?.clip.resume();
  }
  stop(): void {
    this.current?.clip.stop();
    this.current = null;
    this.queue = [];
  }
}

/** Recordings of these voices come from far away. */
const HEAVY_STATIC: ReadonlySet<string> = new Set(['vesper', 'answer', 'aurora']);

/** Plays public/audio/voice/<ID>.mp3 through the game's audio graph. */
export class RecordedVoice implements VoiceBackend {
  private readonly files = new Map<string, { el: HTMLAudioElement; connected: boolean }>();
  private readonly missing = new Set<string>();

  constructor(private readonly audio: GameAudio) {}

  preload(id: string): void {
    if (!this.missing.has(id)) this.file(id);
  }

  private file(id: string) {
    let file = this.files.get(id);
    if (!file) {
      const el = new Audio();
      el.preload = 'auto';
      el.addEventListener('error', () => this.missing.add(id));
      el.src = `${import.meta.env.BASE_URL}audio/voice/${id}.mp3`;
      file = { el, connected: false };
      this.files.set(id, file);
    }
    return file;
  }

  start(line: VoiceLine): Clip {
    if (this.missing.has(line.id)) return SILENT_CLIP;
    const file = this.file(line.id);
    const { el } = file;
    if (!file.connected) file.connected = this.audio.connectVoice(el, filterOf(line), voiceLevel(line));

    let state: Clip['state'] = 'loading';
    let paused = false;
    const setStatic = (on: boolean) => {
      if (!filterOf(line)) return;
      // The decoded signal comes from far away; the recordings are close.
      const level = line.toy
        ? VOICE.toyHiss
        : line.faint
          ? VOICE.static * VOICE.faint
          : HEAVY_STATIC.has(line.voice)
            ? VOICE.heavyStatic
            : VOICE.static;
      this.audio.setStatic(on ? level : 0);
    };
    const finish = (how: 'ended' | 'failed') => {
      if (state === 'ended' || state === 'failed') return;
      state = how;
      setStatic(false);
      el.removeEventListener('ended', onEnded);
      el.removeEventListener('error', onError);
    };
    const onEnded = () => finish('ended');
    const onError = () => finish('failed');
    el.addEventListener('ended', onEnded);
    el.addEventListener('error', onError);
    const play = () => {
      el.play().then(
        () => {
          if (state !== 'loading' || paused) return;
          state = 'playing';
          setStatic(true);
        },
        // pause() before the sound starts also rejects; that is not a failure.
        () => !paused && finish('failed'),
      );
    };
    el.currentTime = 0;
    play();
    return {
      get state() {
        return state;
      },
      pause() {
        paused = true;
        setStatic(false);
        el.pause();
      },
      resume() {
        if (!paused) return;
        paused = false;
        if (state === 'loading') play();
        else if (state === 'playing') {
          setStatic(true);
          el.play().catch(() => finish('failed'));
        }
      },
      stop() {
        finish('ended');
        el.pause();
      },
    };
  }
}
