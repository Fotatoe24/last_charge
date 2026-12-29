import { followCamera } from './core/camera';
import type { Controls } from './core/input';
import { BATTERY, DRAIN, FADE_RATE, STORY } from './core/tuning';
import { createKip, updateKip, type Kip } from './entities/kip';
import { spawnObject, type Obj } from './entities/objects';
import { buildGrid } from './levels/act1';
import { enterEndless, updateEndless, type EndlessState } from './modes/endless';
import { enterLevel, newStory, reboot, updateStory, type StoryState } from './modes/story';
import { makeDeco } from './world/deco';
import type { World } from './world/world';

export type Mode = 'menu' | 'story' | 'endless' | 'ended';

export interface Ending {
  kind: 'shutdown' | 'act' | 'run';
  title: string;
  text: string;
}

/** Side effects the game asks for. The browser supplies them; tests can leave them out. */
export interface GameHooks {
  ended?(ending: Ending): void;
  ping?(): void;
  newBest?(metres: number): void;
}

/** The whole game state. Has no DOM or canvas access, so it also runs in Node. */
export class Game {
  mode: Mode = 'menu';
  world!: World;
  kip!: Kip;
  objs: Obj[] = [];
  story: StoryState = newStory();
  endless: EndlessState | null = null;
  cam = 0;
  time = 0;
  fade = 0;
  task = '';
  msg = { text: '', t: 0 };
  best = 0;

  constructor(
    readonly controls: Controls,
    readonly hooks: GameHooks = {},
  ) {
    this.showMenu();
  }

  get playing(): boolean {
    return this.mode === 'story' || this.mode === 'endless';
  }

  say(text: string, seconds: number): void {
    this.msg = { text, t: seconds };
  }

  /** Title backdrop: Kip on a rooftop at night. */
  showMenu(): void {
    const width = 40;
    const grid = buildGrid({ width, outdoor: true });
    this.world = {
      width,
      theme: 'roof',
      dark: false,
      outdoor: true,
      deco: makeDeco('roof', width, 1),
      get: (x, y) => grid[y]?.[x] ?? '#',
    };
    this.objs = [spawnObject({ kind: 'charger', x: 14 })];
    this.kip = createKip(9, STORY.floorRow, 62, BATTERY.startCapacity);
    this.kip.ground = true;
    this.cam = 0;
    this.mode = 'menu';
  }

  startStory(): void {
    this.controls.endStep();
    this.story = newStory();
    enterLevel(this, 0, BATTERY.storyStart);
  }

  startEndless(seed: number): void {
    this.controls.endStep();
    enterEndless(this, seed);
  }

  reboot(): void {
    this.controls.endStep();
    reboot(this);
  }

  end(ending: Ending): void {
    this.mode = 'ended';
    this.hooks.ended?.(ending);
  }

  update(dt: number): void {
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
