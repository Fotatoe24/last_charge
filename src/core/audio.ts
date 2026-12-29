import { AUDIO, SIGNAL, SONG, VOICE } from './tuning';

/** One-shot sounds the game can ask for. */
export type Sound =
  | 'step'
  | 'hop'
  | 'land'
  | 'fall'
  | 'cell'
  | 'charger'
  | 'read'
  | 'strip'
  | 'leave'
  | 'brush'
  | 'open'
  | 'lowBattery'
  | 'ping'
  | 'pingFaint'
  | 'shutdown'
  | 'reboot'
  | 'splash'
  | 'zap'
  | 'chirp'
  | 'chirpHappy'
  | 'upgrade'
  | 'scanOn'
  | 'scanOff'
  | 'wheel'
  | 'gates'
  | 'crackle'
  | 'thunder'
  | 'bait'
  | 'slam'
  | 'ice'
  | 'magnet'
  | 'beepTrue'
  | 'beepFalse'
  | 'menuMove'
  | 'menuPick'
  | 'overload'
  | 'mimicAlarm'
  | 'mimicBell'
  | 'mimicVoice'
  | 'song'; // its strength is the number of the note

/** Sounds that keep going while something is true, set once per frame. */
export interface Loops {
  charging: boolean;
  charge: number; // 0 to 1, raises the hum's pitch
  boosting: boolean;
  wind: number; // 0 to 1, how hard it blows
  machines: boolean; // the low hum of the dam
  radio: number; // 0 to 1, noise between the stations
  speaking: boolean; // lowers the ambience
}

interface Tone {
  from: number;
  to?: number;
  length: number;
  volume: number;
  wave?: OscillatorType;
  delay?: number;
}

/** Everything is synthesized. If the browser has no audio, every call quietly does nothing. */
export class GameAudio {
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private noise!: AudioBuffer;
  private hum!: { osc: OscillatorNode; gain: GainNode };
  private jet!: GainNode;
  private machines!: GainNode;
  private wind!: GainNode;
  private ambience!: GainNode;
  private radio!: GainNode;
  private voice!: GainNode;
  private hissing!: GainNode;
  private effects!: GainNode; // everything that is not a voice
  private volumes = { master: 1, effects: 1, voice: 1 };
  private stepSide = false;

  /** Browsers only allow sound after a key press, click or tap, so call this from one. */
  unlock(): void {
    try {
      if (!this.ctx) this.build();
      if (this.ctx!.state === 'suspended') void this.ctx!.resume().catch(() => {});
    } catch {
      this.ctx = null;
    }
  }

  private build(): void {
    const ctx = new AudioContext();
    this.out = ctx.createGain();
    this.effects = ctx.createGain();
    this.effects.connect(this.out);
    this.out.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);

    this.ambience = ctx.createGain();
    this.ambience.connect(this.effects);
    this.voice = ctx.createGain();
    this.voice.connect(this.out);

    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const gain = ctx.createGain();
    gain.gain.value = 0;
    osc.connect(gain).connect(this.ambience);
    osc.start();
    this.hum = { osc, gain };

    const turbine = ctx.createOscillator();
    turbine.frequency.value = 54;
    this.machines = ctx.createGain();
    this.machines.gain.value = 0;
    turbine.connect(this.machines).connect(this.ambience);
    turbine.start();

    const wind = ctx.createBufferSource();
    wind.buffer = this.noise;
    wind.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 500;
    this.jet = ctx.createGain();
    this.jet.gain.value = 0;
    wind.connect(filter).connect(this.jet).connect(this.ambience);
    const howl = ctx.createBiquadFilter();
    howl.type = 'lowpass';
    howl.frequency.value = 380;
    this.wind = ctx.createGain();
    this.wind.gain.value = 0;
    wind.connect(howl).connect(this.wind).connect(this.ambience);
    this.radio = ctx.createGain();
    this.radio.gain.value = 0;
    wind.connect(this.radio).connect(this.effects);
    this.hissing = ctx.createGain();
    this.hissing.gain.value = 0;
    wind.connect(this.hissing).connect(this.voice);
    wind.start();
    this.ctx = ctx;
    this.applyVolumes();
  }

  /** Volumes in percent. */
  setVolumes(master: number, effects: number, voice: number): void {
    this.volumes = { master: master / 100, effects: effects / 100, voice: voice / 100 };
    this.applyVolumes();
  }
  private applyVolumes(): void {
    if (!this.ctx) return;
    this.out.gain.value = AUDIO.master * this.volumes.master;
    this.effects.gain.value = this.volumes.effects;
    this.voice.gain.value = this.volumes.voice;
  }

  /** Silence while the page is in the background. */
  setAsleep(asleep: boolean): void {
    if (!this.ctx) return;
    void (asleep ? this.ctx.suspend() : this.ctx.resume()).catch(() => {});
  }

  /** Routes a recording into the mix. Returns false if there is no audio graph yet. */
  connectVoice(el: HTMLAudioElement, filter: 'radio' | 'toy' | null, level: number): boolean {
    if (!this.ctx) return false;
    const source = this.ctx.createMediaElementSource(el);
    const gain = this.ctx.createGain();
    gain.gain.value = level;
    gain.connect(this.voice);
    if (!filter) {
      source.connect(gain);
      return true;
    }
    const low = this.ctx.createBiquadFilter();
    low.type = 'highpass';
    low.frequency.value = filter === 'toy' ? 500 : 300;
    const high = this.ctx.createBiquadFilter();
    high.type = 'lowpass';
    high.frequency.value = filter === 'toy' ? 4000 : 3400;
    source.connect(low).connect(high).connect(gain);
    return true;
  }

  /** Radio static under a recording. */
  setStatic(level: number): void {
    if (this.ctx) this.hissing.gain.setTargetAtTime(level, this.ctx.currentTime, 0.05);
  }

  setLoops(loops: Loops): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.hum.gain.gain.setTargetAtTime(loops.charging ? AUDIO.hum : 0, now, 0.08);
    this.hum.osc.frequency.setTargetAtTime(95 + 85 * loops.charge, now, 0.1);
    this.ambience.gain.setTargetAtTime(loops.speaking ? VOICE.duck : 1, now, 0.15);
    this.machines.gain.setTargetAtTime(loops.machines ? AUDIO.machines : 0, now, 0.4);
    this.wind.gain.setTargetAtTime(loops.wind * AUDIO.wind, now, 0.6);
    this.radio.gain.setTargetAtTime(loops.radio * AUDIO.radio, now, 0.05);
    this.jet.gain.setTargetAtTime(loops.boosting ? AUDIO.jet : 0, now, 0.04);
  }

  /** `strength` (0 to 1) makes landings louder or softer. */
  play(sound: Sound, strength = 1): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    switch (sound) {
      case 'step':
        this.stepSide = !this.stepSide;
        return this.hiss(0.045, 0.16, this.stepSide ? 900 : 700);
      case 'hop':
        return this.tone({ from: 210, to: 430, length: 0.13, volume: 0.13, wave: 'triangle' });
      case 'land':
        this.hiss(0.09, 0.4 * strength, 420);
        return this.tone({ from: 120, to: 60, length: 0.1, volume: 0.25 * strength });
      case 'fall':
        return this.tone({ from: 420, to: 90, length: 0.5, volume: 0.14, wave: 'triangle' });
      case 'cell':
        this.tone({ from: 660, length: 0.1, volume: 0.12 });
        return this.tone({ from: 990, length: 0.18, volume: 0.12, delay: 0.08 });
      case 'charger':
        this.tone({ from: 330, length: 0.14, volume: 0.12, wave: 'triangle' });
        return this.tone({ from: 495, length: 0.25, volume: 0.12, wave: 'triangle', delay: 0.11 });
      case 'read':
        return this.tone({ from: 740, length: 0.05, volume: 0.08, wave: 'square' });
      case 'strip':
        this.hiss(0.14, 0.3, 1800);
        return this.tone({ from: 180, to: 70, length: 0.4, volume: 0.2, wave: 'sawtooth', delay: 0.08 });
      case 'leave':
        return this.tone({ from: 440, to: 392, length: 0.35, volume: 0.08 });
      case 'brush':
        return this.hiss(0.13, 0.1, 3200);
      case 'open':
        this.hiss(0.5, 0.25, 600);
        return this.tone({ from: 70, to: 130, length: 0.5, volume: 0.25, wave: 'triangle' });
      case 'lowBattery':
        return this.tone({ from: 520, length: 0.09, volume: 0.09, wave: 'square' });
      case 'ping':
      case 'pingFaint':
        for (const delay of SIGNAL.beeps) {
          this.tone({ from: 880, length: 0.3, volume: sound === 'ping' ? 0.24 : 0.05, delay });
        }
        return;
      case 'menuMove':
        return this.tone({ from: 640, length: 0.05, volume: 0.05, wave: 'triangle' });
      case 'menuPick':
        this.tone({ from: 440, length: 0.07, volume: 0.09, wave: 'triangle' });
        return this.tone({ from: 660, length: 0.12, volume: 0.09, wave: 'triangle', delay: 0.06 });
      case 'shutdown':
        return this.tone({ from: 300, to: 38, length: 1.1, volume: 0.2, wave: 'sawtooth' });
      case 'splash':
        this.hiss(0.28, 0.35, 1300);
        return this.tone({ from: 260, to: 90, length: 0.2, volume: 0.12 });
      case 'zap':
        this.hiss(0.07, 0.16, 5000);
        return this.tone({ from: 1400, to: 200, length: 0.08, volume: 0.06, wave: 'square' });
      case 'chirp':
        this.tone({ from: 1500, to: 2100, length: 0.07, volume: 0.06 });
        return this.tone({ from: 1800, to: 2500, length: 0.08, volume: 0.06, delay: 0.1 });
      case 'chirpHappy':
        [1300, 1650, 2100, 2600].forEach((from, i) =>
          this.tone({ from, to: from * 1.15, length: 0.09, volume: 0.07, delay: i * 0.09 }),
        );
        return;
      case 'upgrade':
        [262, 330, 392, 523].forEach((from, i) =>
          this.tone({ from, length: 0.3, volume: 0.12, wave: 'triangle', delay: i * 0.11 }),
        );
        return;
      case 'scanOn':
        return this.tone({ from: 500, to: 1500, length: 0.18, volume: 0.07 });
      case 'scanOff':
        return this.tone({ from: 1200, to: 450, length: 0.15, volume: 0.06 });
      case 'wheel':
        this.hiss(0.1, 0.12, 900);
        return this.tone({ from: 95, to: 70, length: 0.22, volume: 0.12, wave: 'sawtooth' });
      case 'gates':
        this.hiss(1.6, 0.4, 500);
        this.tone({ from: 60, to: 40, length: 1.2, volume: 0.25, wave: 'triangle' });
        return this.tone({ from: 110, to: 220, length: 1.6, volume: 0.12, wave: 'triangle', delay: 0.5 });
      case 'crackle':
        for (const delay of [0, 0.35, 0.6, 0.8, 0.95, 1.08, 1.2, 1.3, 1.4])
          this.tone({ from: 90 + delay * 160, length: 0.09, volume: 0.05, wave: 'sawtooth', delay });
        return;
      case 'thunder':
        this.hiss(0.12, 0.35, 6000);
        this.hiss(1.9, 0.45, 240);
        return this.tone({ from: 70, to: 32, length: 1.5, volume: 0.2, wave: 'triangle' });
      case 'bait':
        for (let i = 0; i < 6; i++)
          this.tone({ from: 620, length: 0.09, volume: 0.05, wave: 'square', delay: i * 0.16 });
        return;
      case 'ice':
        this.hiss(0.05 + 0.12 * strength, 0.3 * strength, 3200);
        return this.tone({ from: 900, to: 180, length: 0.16, volume: 0.1 * strength, wave: 'triangle' });
      case 'slam':
        this.hiss(0.3, 0.4, 700);
        return this.tone({ from: 90, to: 34, length: 0.35, volume: 0.3 });
      case 'magnet':
        this.hiss(0.1, 0.2, 2400);
        return this.tone({ from: 70, to: 140, length: 0.7, volume: 0.14, wave: 'sawtooth' });
      case 'beepTrue':
        return this.tone({ from: 880, length: 0.16, volume: 0.04 + 0.14 * strength });
      case 'beepFalse':
        return this.tone({ from: 620, length: 0.09, volume: 0.02 + 0.06 * strength, wave: 'square' });
      // Spark's small speaker: high, thin and a little off
      case 'overload':
        this.hiss(0.35, 0.4, 4200);
        this.tone({ from: 110, to: 880, length: 0.3, volume: 0.14, wave: 'sawtooth' });
        return this.tone({ from: 160, to: 50, length: 0.7, volume: 0.2, wave: 'triangle', delay: 0.25 });
      case 'mimicAlarm':
        for (let i = 0; i < 4; i++)
          this.tone({
            from: i % 2 ? 1180 : 1480,
            length: 0.16,
            volume: 0.045,
            wave: 'square',
            delay: i * 0.19,
          });
        return;
      case 'mimicBell':
        this.tone({ from: 1320, length: 0.4, volume: 0.08 });
        return this.tone({ from: 1050, length: 0.6, volume: 0.08, delay: 0.42 });
      case 'mimicVoice':
        // The rise and fall of a sentence, without the words
        for (const [i, from] of [520, 610, 560, 690, 580, 470].entries())
          this.tone({ from, to: from * 0.9, length: 0.13, volume: 0.05, wave: 'sawtooth', delay: i * 0.17 });
        return;
      case 'song': {
        const [semitones, beats] = SONG.notes[strength];
        const from = SONG.base * 2 ** (semitones / 12);
        const length = beats * SONG.beat;
        this.hiss(length, 0.012, 5200); // the old recording
        this.tone({ from: from * 2, length: length * 0.5, volume: SONG.volume * 0.25 });
        return this.tone({
          from,
          to: from * 0.994,
          length: length * 1.15,
          volume: SONG.volume,
          wave: 'triangle',
        });
      }
      case 'reboot':
        return this.tone({ from: 90, to: 360, length: 0.5, volume: 0.13, wave: 'triangle' });
    }
  }

  private tone({ from, to = from, length, volume, wave = 'sine', delay = 0 }: Tone): void {
    const at = this.ctx!.currentTime + delay;
    const osc = this.ctx!.createOscillator();
    osc.type = wave;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + length);
    osc.connect(this.envelope(at, length, volume)).connect(this.effects);
    osc.start(at);
    osc.stop(at + length + 0.05);
  }

  private hiss(length: number, volume: number, cutoff: number): void {
    const at = this.ctx!.currentTime;
    const source = this.ctx!.createBufferSource();
    source.buffer = this.noise;
    const filter = this.ctx!.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    source
      .connect(filter)
      .connect(this.envelope(at, length, volume))
      .connect(this.effects);
    source.start(at, Math.random() * 0.4, length + 0.05);
  }

  private envelope(at: number, length: number, volume: number): GainNode {
    const gain = this.ctx!.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), at + Math.min(0.02, length / 4));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    return gain;
  }
}
