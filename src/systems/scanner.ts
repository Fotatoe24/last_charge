import { DRAIN, STORY } from '../core/tuning';
import type { Game } from '../game';
import { isFalseWall } from '../world/world';
import { drain } from './battery';

/** The hidden room Kip is in, or was in last: its columns, and how far it has opened up (0 to 1). */
export interface HiddenRoom {
  from: number;
  to: number;
  shown: number;
}

export function updateScanner(game: Game, dt: number): void {
  const { kip, controls, save } = game;
  if (controls.pressed('scan') && save.upgrades.scanner) setScanner(game, !game.scanning);
  if (game.scanning) {
    drain(kip, DRAIN.scanner * dt);
    if (kip.charge <= 0) setScanner(game, false);
  }
  updateHiddenRoom(game, dt);
}

function setScanner(game: Game, on: boolean): void {
  game.scanning = on;
  game.emit(on ? 'scanOn' : 'scanOff');
}

function updateHiddenRoom({ kip, world, visit }: Game, dt: number): void {
  const { room } = visit;
  const y = Math.floor(kip.y + kip.h / 2);
  let from = Math.floor(kip.x + kip.w / 2);
  const inside = isFalseWall(world, from, y);
  if (inside && (room.shown === 0 || from < room.from || from > room.to)) {
    let to = from;
    while (isFalseWall(world, from - 1, y)) from--;
    while (isFalseWall(world, to + 1, y)) to++;
    room.from = from;
    room.to = to;
  }
  const step = dt / STORY.revealTime;
  room.shown = Math.max(0, Math.min(1, room.shown + (inside ? step : -step)));
}
