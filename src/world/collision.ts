import { isSolid, type World } from './world';

export interface Body {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  ground: boolean;
}

const SKIN = 0.001;
const EDGE = 0.05; // the feet are a little narrower than the body

/** Axis-separated AABB movement: move X and resolve, then move Y and resolve. */
export function moveBody(b: Body, world: World, dt: number): void {
  b.x += b.vx * dt;
  resolveX(b, world);
  b.y += b.vy * dt;
  b.ground = false;
  resolveY(b, world);
}

function resolveX(b: Body, world: World): void {
  if (b.vx === 0) return;
  const right = b.vx > 0;
  const tx = Math.floor(right ? b.x + b.w : b.x);
  const y1 = Math.floor(b.y + b.h - SKIN);
  for (let y = Math.floor(b.y); y <= y1; y++) {
    if (!isSolid(world, tx, y)) continue;
    b.x = right ? tx - b.w - SKIN : tx + 1 + SKIN;
    b.vx = 0;
    return;
  }
}

function resolveY(b: Body, world: World): void {
  if (b.vy === 0) return;
  const down = b.vy > 0;
  const ty = Math.floor(down ? b.y + b.h : b.y);
  const x1 = Math.floor(b.x + b.w - EDGE);
  for (let x = Math.floor(b.x + EDGE); x <= x1; x++) {
    if (!isSolid(world, x, ty)) continue;
    b.y = down ? ty - b.h : ty + 1 + SKIN;
    b.vy = 0;
    b.ground = down;
    return;
  }
}
