import { P, rr, TS, type Ctx, type View } from './draw';

const BODY = '#7f9aa3';
const SHADE = '#67818a';

export interface VesperPose {
  face: 1 | -1;
  walkT: number;
  /** 0 to 1: how brightly the visor and the chest core glow. */
  power: number;
  /** Where the hand is, in tiles from the shoulder. Hangs down if left out. */
  reach?: { x: number; y: number };
  chestOpen?: boolean;
}

/** `x` is the middle of its feet and `y` the ground, both in pixels. */
export function drawVesper(v: View, x: number, y: number, pose: VesperPose): void {
  const { ctx } = v;
  const t = TS;
  const { face, power } = pose;
  const swing = Math.sin(pose.walkT * Math.PI * 1.3) * 0.14;
  const sway = v.calm ? 0 : Math.sin(v.time * 1.1) * 0.012 * power;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(face, 1);
  // Legs
  for (const [side, move] of [
    [-0.24, -swing],
    [0.2, swing],
  ]) {
    rr(ctx, (side - 0.09 + move * 0.5) * t, -0.95 * t, 0.18 * t, 0.85 * t, 6, SHADE, P.out, 3);
    rr(ctx, (side - 0.17 + move) * t, -0.17 * t, 0.4 * t, 0.17 * t, 5, '#4d6068', P.out, 3);
  }
  ctx.translate(0, sway * t);
  drawArm(ctx, -0.42, pose.reach ? { x: -0.05, y: 0.95 } : { x: -0.05 + swing, y: 0.95 }, SHADE);
  // Body: tall and rounded, with worn paint
  rr(ctx, -0.5 * t, -2.2 * t, 1.0 * t, 1.4 * t, 0.3 * t, BODY, P.out, 3);
  ctx.fillStyle = SHADE;
  ctx.fillRect(-0.47 * t, -1.2 * t, 0.94 * t, 5);
  ctx.fillStyle = 'rgba(255,255,255,.16)';
  ctx.fillRect(-0.34 * t, -2.12 * t, 0.12 * t, 0.8 * t);
  drawChest(v, power, pose.chestOpen ?? false);
  // Head with one wide visor
  rr(ctx, -0.12 * t, -2.32 * t, 0.24 * t, 0.2 * t, 3, '#4d6068', P.out, 2);
  rr(ctx, -0.42 * t, -3 * t, 0.86 * t, 0.72 * t, 0.26 * t, BODY, P.out, 3);
  rr(ctx, -0.22 * t, -2.8 * t, 0.62 * t, 0.26 * t, 0.12 * t, P.screen, P.out, 2);
  ctx.save();
  ctx.globalAlpha = 0.12 + 0.88 * power;
  ctx.fillStyle = P.eye;
  ctx.shadowColor = P.eye;
  ctx.shadowBlur = 12 * power;
  const blink = !v.calm && v.time % 4.3 < 0.13;
  ctx.fillRect(-0.02 * t, (blink ? -2.68 : -2.72) * t, 0.32 * t, (blink ? 0.02 : 0.1) * t);
  ctx.restore();
  drawArm(ctx, 0.36, pose.reach ?? { x: 0.1 - swing, y: 0.95 }, BODY);
  ctx.restore();
}

function drawChest(v: View, power: number, open: boolean): void {
  const { ctx } = v;
  const t = TS;
  if (open) {
    rr(ctx, -0.3 * t, -1.95 * t, 0.62 * t, 0.5 * t, 5, '#2a2320', P.out, 3);
    ctx.save();
    ctx.shadowColor = P.amber;
    ctx.shadowBlur = 16;
    drawSeedTray(ctx, 0.01 * t, -1.5 * t);
    ctx.restore();
    return;
  }
  rr(ctx, -0.17 * t, -1.92 * t, 0.36 * t, 0.36 * t, 0.18 * t, '#2a2d33', P.out, 2);
  ctx.save();
  const pulse = v.calm ? 1 : 0.85 + 0.15 * Math.sin(v.time * 2);
  ctx.globalAlpha = 0.1 + 0.9 * power * pulse;
  ctx.fillStyle = P.amber;
  ctx.shadowColor = P.amber;
  ctx.shadowBlur = 22 * power;
  ctx.beginPath();
  ctx.arc(0.01 * t, -1.74 * t, 0.11 * t, 0, 7);
  ctx.fill();
  ctx.restore();
}

/** A tray of seedling pots. `x` is its middle and `y` its bottom. */
export function drawSeedTray(ctx: Ctx, x: number, y: number): void {
  rr(ctx, x - 16, y - 9, 32, 9, 2, '#8a6a46', P.out, 2);
  ctx.fillStyle = '#e8c07a';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(x - 11 + i * 7.4, y - 11, 2.8, 0, 7);
    ctx.fill();
  }
}

/** A long arm with an elbow. The hand goes to `to`, measured from the shoulder in tiles. */
function drawArm(ctx: Ctx, shoulder: number, to: { x: number; y: number }, color: string): void {
  const t = TS;
  const sx = shoulder * t;
  const sy = -2.0 * t;
  const hx = sx + to.x * t;
  const hy = sy + to.y * t;
  const bend = 0.18 * t;
  const length = Math.hypot(hx - sx, hy - sy) || 1;
  const ex = (sx + hx) / 2 - ((hy - sy) / length) * bend;
  const ey = (sy + hy) / 2 + ((hx - sx) / length) * bend;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [width, style] of [
    [16, P.out],
    [10, color],
  ] as const) {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.lineTo(hx, hy);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';
  ctx.fillStyle = '#4d6068';
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 2;
  for (const [cx, cy, r] of [
    [ex, ey, 7],
    [hx, hy, 9],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 7);
    ctx.fill();
    ctx.stroke();
  }
}
