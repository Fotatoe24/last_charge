import { followCamera } from './core/camera';
import type { Sound } from './core/audio';
import { Controls } from './core/input';
import { keyLabel, mainKey, withKeys, type RemapAction } from './core/keys';
import { emptySave, type SaveData } from './core/save';
import {
  AUDIO,
  BATTERY,
  DRAIN,
  EFFECTS,
  EPILOGUE,
  FADE_RATE,
  SIGNAL,
  STORY,
  VOICE,
  MENU,
} from './core/tuning';
import { SILENT_BACKEND, VoicePlayer, type VoiceBackend } from './core/voice';
import { createKip, updateKip, type Kip, type KipEvents, type KipRules, updateBlink } from './entities/kip';
import { type Obj } from './entities/objects';
import type { Vesper } from './entities/vesper';
import type { Spark } from './entities/spark';
import type { AreaId } from './levels/areas';
import { enterEndless, recordBest, updateEndless, type EndlessState } from './modes/endless';
import {
  hasStory,
  newVisit,
  resumeStory,
  startStory,
  travelTo,
  updateStory,
  type Visit,
  setTask,
} from './modes/story';
import { KipLog } from './systems/kiplog';
import { skipFinale, startFinale, updateFinale, type Finale } from './modes/finale';
import { availableEndings, choiceLines, EPILOGUE_SEEN, hasEpilogue, type EndingId } from './story/endings';
import type { TaskId } from './story/dialogue';
import { INTRO_CARDS } from './story/voice';
import { fraction } from './systems/battery';
import { startle } from './systems/mood';
import { Effects } from './systems/effects';
import type { World } from './world/world';

export type Mode =
  'menu' | 'intro' | 'story' | 'endless' | 'paused' | 'ended' | 'choice' | 'finale' | 'epilogue';

export interface Ending {
  kind: 'shutdown' | 'run' | 'finale';
  title: string;
  text: string;
}

/** Side effects the game asks for. The browser supplies them; tests can leave them out. */
export interface GameHooks {
  ended?(ending: Ending): void;
  /** Kip opened a shelter. The game waits meanwhile. */
  shelter?(): void;
  /** Vesper asked the last question: show the possible answers. */
  choice?(options: readonly EndingId[]): void;
  sound?(sound: Sound, strength: number): void;
  save?(save: SaveData): void;
  /** The epilogue is over. */
  epilogueEnded?(): void;
  /** What to call the key or button of an action. The keyboard's if left out. */
  keyName?(action: RemapAction): string;
}

/** The opening title cards: one spoken line each, with a short silence between them. */
interface Intro {
  card: number;
  gap: number;
}

const BACKDROP_WIDTH = 40;
const HANDS_OFF = new Controls(); // used while a scene plays
const NO_DRAIN = { idle: 0, walk: 0 };

/** The whole game state. Has no DOM or canvas access, so it also runs in Node. */
/** `charge` is good news about the battery, `warn` is trouble, `info` is anything else. */
export type ToastTone = 'charge' | 'warn' | 'info';
export interface Toast {
  text: string;
  t: number;
  age: number;
  tone: ToastTone;
}

export class Game {
  mode: Mode = 'menu';
  private pausedMode: Mode = 'menu';
  world!: World;
  kip!: Kip;
  objs: Obj[] = [];
  visit: Visit = newVisit();
  endless: EndlessState | null = null;
  cam = 0;
  time = 0;
  fade = 0;
  task: TaskId = 'reachCharger';
  msg = { text: '', t: 0 }; // story and tutorials, in the message box
  note: Toast = { text: '', t: 0, age: 0, tone: 'info' }; // what Kip needs right now, in a small toast
  readonly kipLog = new KipLog();
  intro: Intro | null = null;
  readonly voice: VoicePlayer;
  nextRun = ''; // the hard run the next new story will be
  private lastPct = 1;
  spark: Spark | null = null; // the drone, once Kip has shared charge with it
  wet = false; // standing in deep water
  zapT = 0;
  scanning = false;
  vesper: Vesper | null = null; // only while it can be played
  finale: Finale | null = null; // the ending being shown
  private epilogue = { t: 0, quiet: 0 };
  charging = false; // standing at a working charger
  readonly fx = new Effects();
  private beepT = 0;
  private readonly rules: KipRules = { canBoost: false, drain: NO_DRAIN };
  private readonly kipEvents: KipEvents = {
    step: () => this.emit('step'),
    hop: () => this.emit('hop'),
    land: (speed) => {
      const strength = Math.min(1, speed / EFFECTS.landMax);
      this.emit('land', strength);
      this.fx.puff(this.kip.x + this.kip.w / 2, this.kip.y + this.kip.h, strength);
      if (speed > EFFECTS.shakeFrom) this.fx.bump(EFFECTS.shakeLand);
    },
  };

  constructor(
    readonly controls: Controls,
    readonly hooks: GameHooks = {},
    public save: SaveData = emptySave(),
    voice: VoiceBackend = SILENT_BACKEND,
  ) {
    this.voice = new VoicePlayer(voice, () => this.save.settings);
    this.showMenu();
  }

  get playing(): boolean {
    return this.mode === 'story' || this.mode === 'endless';
  }
  get hasStory(): boolean {
    return hasStory(this);
  }

  say(text: string, seconds: number): void {
    this.msg.text = withKeys(text, this.keyName);
    this.msg.t = seconds;
  }

  /** A short practical notice. It never waits for the story, and never covers it. */
  toast(text: string, seconds: number, tone: ToastTone = 'info'): void {
    const { note } = this;
    note.text = withKeys(text, this.keyName);
    note.t = seconds;
    note.age = 0;
    note.tone = tone;
  }

  readonly keyName = (action: RemapAction): string =>
    this.hooks.keyName?.(action) ?? keyLabel(mainKey(this.save.settings.keys, action));

  emit(sound: Sound, strength = 1): void {
    startle(this, sound);
    this.hooks.sound?.(sound, strength);
  }

  /** Writes the save. During a story it first takes over Kip's battery. */
  persist(): void {
    if (this.mode === 'story') {
      this.save.charge = this.kip.charge;
      this.save.capacity = this.kip.cap;
    }
    this.hooks.save?.(this.save);
  }

  /** True in a story, playing or paused. */
  get inStory(): boolean {
    return (this.mode === 'paused' ? this.pausedMode : this.mode) === 'story';
  }

  pause(): void {
    if (!this.playing) return;
    this.pausedMode = this.mode;
    this.mode = 'paused';
    this.voice.pause();
  }
  resume(): void {
    if (this.mode !== 'paused') return;
    this.controls.endStep();
    this.mode = this.pausedMode;
    this.voice.resume();
  }
  openShelter(): void {
    if (!this.hooks.shelter) return;
    this.pause();
    this.hooks.shelter();
  }
  /** Leaves a paused game for the title. A story continues from its last save. */
  quit(): void {
    if (this.mode === 'paused' && this.pausedMode === 'endless') recordBest(this);
    this.showMenu();
  }

  /** Title backdrop: Kip on a rooftop at night. */
  showMenu(): void {
    const floor = STORY.floorRow;
    this.world = {
      name: '',
      width: BACKDROP_WIDTH,
      theme: 'roof',
      dark: false,
      outdoor: true,
      deco: null,
      get: (x, y) => (y >= floor || x === 0 || x >= BACKDROP_WIDTH - 1 ? '#' : '.'),
    };
    this.voice.stop();
    this.kipLog.clear();
    this.intro = null;
    this.spark = null;
    this.vesper = null;
    this.finale = null;
    this.endless = null;
    this.scanning = false;
    this.wet = false;
    this.fx.clear();
    this.charging = false;
    this.objs = [];
    const { charge, capacity } = this.save;
    this.kip = this.hasStory
      ? createKip(9, floor, charge, capacity)
      : createKip(9, floor, MENU.newCharge, BATTERY.startCapacity);
    this.kip.ground = true;
    this.cam = 0;
    this.mode = 'menu';
  }

  /** A new story, starting with the opening narration. The old save stays until the story itself begins. */
  newStory(run = ''): void {
    this.nextRun = run;
    this.controls.endStep();
    this.voice.stop();
    this.mode = 'intro';
    this.intro = { card: 0, gap: 0 };
    for (const id of INTRO_CARDS) this.voice.preload(id);
    this.voice.say(INTRO_CARDS[0]);
  }
  skipIntro(): void {
    if (this.mode === 'intro') this.startStory();
  }
  startStory(): void {
    this.intro = null;
    this.controls.endStep();
    startStory(this);
  }
  continueStory(): void {
    this.controls.endStep();
    resumeStory(this);
  }
  /** After a shutdown: back to the last checkpoint with a little charge. */
  reboot(): void {
    this.controls.endStep();
    resumeStory(this, true);
  }
  travelTo(area: AreaId): void {
    this.controls.endStep();
    travelTo(this, area);
  }
  /** `day` is set for a daily run. */
  startEndless(seed: number, day = 0): void {
    this.controls.endStep();
    enterEndless(this, seed, day);
  }

  end(ending: Ending): void {
    this.mode = 'ended';
    this.hooks.ended?.(ending);
  }

  /** Vesper asks who gets the power. */
  openChoice(): void {
    const options = availableEndings(this.save);
    setTask(this, 'unassigned');
    this.persist();
    this.mode = 'choice';
    this.voice.stop();
    choiceLines(this.save).forEach((line) => this.voice.say(line));
    this.hooks.choice?.(options);
  }
  /** Back to the radio room without an answer. */
  leaveChoice(): void {
    if (this.mode !== 'choice') return;
    this.controls.endStep();
    this.voice.stop();
    this.mode = 'story';
  }
  chooseEnding(id: EndingId): void {
    this.controls.endStep();
    startFinale(this, id);
  }
  /** True on the credits of an ending after which someone answers. */
  get epilogueWaits(): boolean {
    return this.mode === 'ended' && !!this.finale && hasEpilogue(this.finale.id, this.save);
  }
  /** A black screen, the hum of the radio room, the call. And then a reply. */
  startEpilogue(): void {
    if (!this.epilogueWaits) return;
    this.controls.endStep();
    this.voice.stop();
    this.voice.preload('VO_ANSWER_01');
    if (this.save.flags.truthFound) this.voice.preload('VO_ANSWER_02');
    this.epilogue = { t: 0, quiet: 0 };
    this.mode = 'epilogue';
  }
  endEpilogue(): void {
    if (this.mode !== 'epilogue') return;
    this.voice.stop();
    this.controls.endStep();
    this.mode = 'ended';
    this.finale = null;
    this.hooks.epilogueEnded?.();
  }
  private updateEpilogue(dt: number): void {
    const e = this.epilogue;
    const before = e.t;
    e.t += dt;
    const at = (moment: number) => before < moment && e.t >= moment;
    if (at(EPILOGUE.ping)) this.emit('ping');
    if (at(EPILOGUE.answer)) {
      this.voice.say('VO_ANSWER_01');
      if (this.save.flags.truthFound) this.voice.say('VO_ANSWER_02'); // Kip knows who they are
      const { endingsSeen } = this.save;
      if (!endingsSeen.includes(EPILOGUE_SEEN)) endingsSeen.push(EPILOGUE_SEEN);
      this.persist();
    }
    if (e.t < EPILOGUE.answer || this.voice.speaking) return;
    e.quiet += dt;
    if (e.quiet >= EPILOGUE.end) this.endEpilogue();
  }
  skipFinale(): void {
    if (this.mode === 'finale') skipFinale(this, this.finale!);
  }

  update(dt: number): void {
    if (this.mode === 'paused') return this.controls.endStep();
    this.time += dt;
    this.voice.update(dt);
    if (this.mode === 'intro') return this.updateIntro(dt);
    if (this.mode === 'epilogue') return this.updateEpilogue(dt);
    if (this.mode === 'choice') return this.controls.endStep();
    // A message that arrives while a story line is on screen waits for its turn.
    if (this.msg.t > 0 && !this.voice.showsStoryLine) this.msg.t -= dt;
    if (this.note.t > 0) {
      this.note.t -= dt;
      this.note.age += dt;
    }
    this.kipLog.update(dt);
    this.fade = Math.max(0, this.fade - dt * FADE_RATE);

    if (this.mode === 'finale') {
      updateFinale(this, this.finale!, dt);
      return this.controls.endStep();
    }

    if (this.mode === 'menu') {
      updateBlink(this.kip, dt);
      // The signal, very quietly.
      if (Math.floor(this.time / MENU.pingEvery) > Math.floor((this.time - dt) / MENU.pingEvery))
        this.emit('pingFaint');
    }
    this.fx.update(dt);
    this.charging = false;

    if (this.mode === 'story') {
      const { visit } = this;
      const scene =
        visit.scene !== null ||
        visit.memory !== null ||
        visit.talk !== null ||
        visit.swing !== null ||
        visit.tuning !== null ||
        visit.routing !== null ||
        visit.lift !== null ||
        visit.ride !== null;
      const handsOff = scene || visit.asVesper || visit.scouting;
      if (scene) this.kip.wind = 0;
      this.rules.canBoost = this.save.upgrades.thruster;
      this.rules.drain = scene ? NO_DRAIN : DRAIN.story;
      updateKip(this.kip, handsOff ? HANDS_OFF : this.controls, this.world, this.rules, this.kipEvents, dt);
      updateStory(this, dt);
    } else if (this.mode === 'endless') {
      this.rules.canBoost = this.endless!.unlocked;
      this.rules.drain = DRAIN.endless;
      updateKip(this.kip, this.controls, this.world, this.rules, this.kipEvents, dt);
      updateEndless(this, dt);
    }
    if (this.playing) {
      const look = this.visit.scene ? SIGNAL.lookAhead : 0;
      this.cam = followCamera(
        this.cam,
        this.visit.scouting && this.spark
          ? this.spark.x
          : this.visit.asVesper && this.vesper
            ? this.vesper.x
            : this.kip.x,
        this.world.width,
        dt,
        look,
      );
      this.warnLowBattery(dt);
    }
    this.controls.endStep();
  }

  private updateIntro(dt: number): void {
    const intro = this.intro!;
    if (this.controls.pressed('act')) return this.startStory();
    this.controls.endStep();
    if (this.voice.speaking) return;
    intro.gap += dt;
    if (intro.gap < VOICE.cardGap) return;
    intro.gap = 0;
    intro.card++;
    if (intro.card >= INTRO_CARDS.length) this.startStory();
    else this.voice.say(INTRO_CARDS[intro.card]);
  }

  private warnLowBattery(dt: number): void {
    const pct = fraction(this.kip);
    const dropped = (below: number) => this.lastPct >= below && pct < below;
    if (pct > 0) {
      if (dropped(BATTERY.critical)) this.voice.say('SYS_CRITICAL');
      else if (dropped(BATTERY.low)) this.voice.say('SYS_LOW');
    }
    this.lastPct = pct;

    this.beepT -= dt;
    const low = pct < BATTERY.critical && !this.kip.dead && !this.charging;
    if (!low || this.beepT > 0) return;
    this.beepT = AUDIO.lowBatteryEvery;
    this.emit('lowBattery');
  }
}
