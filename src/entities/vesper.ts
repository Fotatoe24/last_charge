import type { Controls } from '../core/input';
import { KIP, VESPER } from '../core/tuning';
import { moveBody, type Body } from '../world/collision';
import { isSolid, type World } from '../world/world';

/** The caretaker robot while the player can control it. It has no battery of its own: Kip's feeds both. */
export interface Vesper extends Body {
  face: 1 | -1;
  walkT: number;
}

export function createVesper(x: number, floorRow: number): Vesper {
  return {
    x,
    y: floorRow - VESPER.height,
    w: VESPER.width,
    h: VESPER.height,
    vx: 0,
    vy: 0,
    ground: true,
    face: 1,
    walkT: 0,
  };
}

const TOE = 0.01;
const STEP_ON = 0.12; // enough for the edge of a step to carry it

/** Slow and heavy: cannot jump, but steps over anything one tile high and never walks off into a pit. */
export function updateVesper(v: Vesper, controls: Controls | null, world: World, dt: number): void {
  const dir = controls ? Number(controls.held('right')) - Number(controls.held('left')) : 0;
  if (dir !== 0) v.face = dir > 0 ? 1 : -1;
  const target = dir * VESPER.speed;
  const change = VESPER.accel * dt;
  v.vx += Math.max(-change, Math.min(change, target - v.vx));
  if (dir !== 0 && !hasFloorAhead(v, world, dir)) v.vx = 0;

  if (dir !== 0 && canStepUp(v, world, dir)) return stepUp(v, dir, dt);
  v.vy = Math.min(v.vy + KIP.gravity * dt, KIP.maxFall);
  moveBody(v, world, dt);
  if (v.ground) v.walkT += Math.abs(v.vx) * dt;
}

/** Lifts one foot up the step, then puts its weight on it. */
function stepUp(v: Vesper, dir: number, dt: number): void {
  const top = Math.floor(v.y + v.h - TOE);
  v.vy = 0;
  v.ground = true;
  v.walkT += VESPER.speed * dt * 0.5;
  v.y = Math.max(top - v.h, v.y - VESPER.climb * dt);
  if (v.y > top - v.h) return;
  v.x += dir * STEP_ON;
  v.vx = dir * VESPER.speed;
}

const frontColumn = (v: Vesper, dir: number) => Math.floor(dir > 0 ? v.x + v.w + 0.05 : v.x - 0.05);

function canStepUp(v: Vesper, world: World, dir: number): boolean {
  const x = frontColumn(v, dir);
  const foot = Math.floor(v.y + v.h - TOE);
  if (!isSolid(world, x, foot)) return false;
  for (let up = 1; up <= VESPER.height; up++) if (isSolid(world, x, foot - up)) return false;
  return true;
}

function hasFloorAhead(v: Vesper, world: World, dir: number): boolean {
  const x = frontColumn(v, dir);
  for (let y = Math.floor(v.y + v.h - TOE); y < 12; y++) if (isSolid(world, x, y)) return true;
  return false;
}
