import { followCamera } from './core/camera';
import type { Controls } from './core/input';
import { emptySave, type SaveData } from './core/save';
import { BATTERY, DRAIN, FADE_RATE, STORY } from './core/tuning';
import { createKip, updateKip, type Kip } from './entities/kip';
import { createObject, type Obj } from './entities/objects';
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
} from './modes/story';
import type { TaskId } from './story/dialogue';
import type { World } from './world/world';

export type Mode = 'menu' | 'story' | 'endless' | 'paused' | 'ended';

export interface Ending {
  kind: 'shutdown' | 'act' | 'run';
  title: string;
  text: string;
}

/** Side effects the game asks for. The browser supplies them; tests can leave them out. */
export interface GameHooks {
  ended?(ending: Ending): void;
  ping?(): void;
  save?(save: SaveData): void;
}

const BACKDROP_WIDTH = 40;

/** The whole game state. Has no DOM or canvas access, so it also runs in Node. */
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
  msg = { text: '', t: 0 };

  constructor(
    readonly controls: Controls,
    readonly hooks: GameHooks = {},
    public save: SaveData = emptySave(),
  ) {
    this.showMenu();
  }

  get playing(): boolean {
    return this.mode === 'story' || this.mode === 'endless';
  }
  get hasStory(): boolean {
    return hasStory(this);
  }

  say(text: string, seconds: number): void {
    this.msg = { text, t: seconds };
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
  }
  resume(): void {
    if (this.mode !== 'paused') return;
    this.controls.endStep();
    this.mode = this.pausedMode;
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
    this.objs = [createObject('menu.C1', { kind: 'charger' }, 14, floor)];
    this.kip = createKip(9, floor, 62, BATTERY.startCapacity);
    this.kip.ground = true;
    this.cam = 0;
    this.mode = 'menu';
  }

  startStory(): void {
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
  startEndless(seed: number): void {
    this.controls.endStep();
    enterEndless(this, seed);
  }

  end(ending: Ending): void {
    this.mode = 'ended';
    this.hooks.ended?.(ending);
  }

  update(dt: number): void {
    if (this.mode === 'paused') return this.controls.endStep();
    this.time += dt;
    if (this.msg.t > 0) this.msg.t -= dt;
    this.fade = Math.max(0, this.fade - dt * FADE_RATE);

    if (this.mode === 'story') {
      updateKip(this.kip, this.controls, this.world, { canBoost: false, drain: DRAIN.story }, dt);
      updateStory(this, dt);
    } else if (this.mode === 'endless') {
      const canBoost = this.endless!.unlocked;
      updateKip(this.kip, this.controls, this.world, { canBoost, drain: DRAIN.endless }, dt);
      updateEndless(this, dt);
    }
    if (this.playing) this.cam = followCamera(this.cam, this.kip.x, this.world.width, dt);
    this.controls.endStep();
  }
}
