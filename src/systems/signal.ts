import type { Controls } from '../core/input';
import { SIGNAL } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { TEXT } from '../story/dialogue';

/**
 * The roof scene after panel 14 is clean: Kip stops, the ping arrives, the task changes.
 * Kip cannot move and uses no power. Progress is already saved when it starts.
 */
export interface SignalScene {
  t: number;
  panel: Obj;
}

export function startSignalScene(game: Game, panel: Obj): void {
  game.visit.scene = { t: 0, panel };
  game.kip.face = 1; // north
  game.say(TEXT.panel_clean, SIGNAL.pingAt);
}

export function updateSignalScene(game: Game, scene: SignalScene, controls: Controls, dt: number): void {
  const before = scene.t;
  scene.t += dt;
  const at = (moment: number) => before < moment && scene.t >= moment;

  if (at(SIGNAL.pingAt)) {
    scene.panel.pingT = 0;
    game.emit('ping');
  }
  if (scene.panel.pingT !== null) scene.panel.pingT += dt;
  const skipped = scene.t > SIGNAL.skipAfter && (controls.pressed('jump') || controls.pressed('act'));
  if (skipped) scene.t = Math.max(scene.t, SIGNAL.length);
  if (at(SIGNAL.messageAt)) {
    game.task = 'findSource';
    game.say(TEXT.signal, 7);
    game.voice.say('SYS_TASK_SOURCE');
  }
  if (scene.t >= SIGNAL.length) {
    scene.panel.pingT ??= 0;
    game.visit.scene = null;
  }
}

/** While Kip stays on the roof the ping keeps repeating, faintly. */
export function repeatPing(game: Game, panel: Obj, dt: number): void {
  panel.pingT = (panel.pingT ?? 0) + dt;
  if (panel.pingT < SIGNAL.repeatEvery) return;
  panel.pingT = 0;
  game.emit('pingFaint');
}

/** 0 to 1: how far the cinema bars have slid in. */
export function barsShown(scene: SignalScene): number {
  return Math.max(0, Math.min(1, scene.t / SIGNAL.barTime, (SIGNAL.length - scene.t) / SIGNAL.barTime));
}
