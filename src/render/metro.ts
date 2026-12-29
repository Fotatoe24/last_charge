import { ROOK } from '../core/tuning';
import type { Obj } from '../entities/objects';
import { LABELS } from '../story/dialogue';
import { H, label, P, rr, sx, TS, W, type Ctx, type View } from './draw';
import { drawWalker } from './pass';

const SODIUM = '#ff9a3c';
const RIB = 7; // tiles between two tunnel ribs

/** A tiled tunnel with ribs, cables, and lamps that went out long ago. A few still flicker. */
export function drawTunnel(v: View): void {
  const { ctx } = v;
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#26211d';
  for (let y = 5.6 * TS; y < 9 * TS; y += 26) ctx.fillRect(0, y, W, 22);
  ctx.fillStyle = '#7a4a24';
  ctx.fillRect(0, 5.2 * TS, W, 12);
  ctx.strokeStyle = '#100e0d';
  ctx.lineWidth = 5;
  for (const [y, sag] of [
    [1.6, 26],
    [1.9, 40],
  ]) {
    ctx.beginPath();
    for (let x = Math.floor(v.cam / RIB) * RIB; x < v.cam + 30; x += RIB) {
      ctx.moveTo(sx(v, x), y * TS);
      ctx.quadraticCurveTo(sx(v, x + RIB / 2), y * TS + sag, sx(v, x + RIB), y * TS);
    }
    ctx.stroke();
  }
  for (let x = Math.floor(v.cam / RIB) * RIB; x < v.cam + 30; x += RIB) {
    const px = sx(v, x);
    ctx.fillStyle = '#322b26';
    ctx.fillRect(px - 16, TS, 32, 9 * TS);
    ctx.fillStyle = P.out;
    ctx.fillRect(px - 19, TS, 4, 9 * TS);
    ctx.fillRect(px + 15, TS, 4, 9 * TS);
    const lit = x % 3 === 0 && (v.calm || Math.sin(v.time * 9 + x) > -0.7);
    rr(ctx, px - 24, 3.4 * TS, 48, 16, 5, lit ? SODIUM : '#4a4038', P.out, 3);
  }
}

/** A riveted steel plate: the magnet grip holds on it. */
export function drawMetalTile(ctx: Ctx, px: number, py: number): void {
  ctx.fillStyle = '#6f7d8c';
  ctx.fillRect(px, py, TS + 1, TS + 1);
  ctx.fillStyle = '#8797a8';
  ctx.fillRect(px + 5, py + 4, TS - 10, 6);
  ctx.fillStyle = '#4c5763';
  ctx.fillRect(px, py + TS - 3, TS + 1, 4);
  for (const [x, y] of [
    [10, 18],
    [TS - 16, 18],
    [10, TS - 16],
    [TS - 16, TS - 16],
  ])
    ctx.fillRect(px + x, py + y, 6, 6);
  ctx.fillStyle = P.out;
  ctx.fillRect(px, py, 4, TS + 1);
}

/** Robots that walked north and were stripped where they stopped. */
export function drawRobotRow(ctx: Ctx, x: number, g: number): void {
  for (let i = 0; i < 3; i++) {
    const at = x + (i * 1.9 - 1.6) * TS;
    drawWalker(ctx, at, g, i, true, false);
    // The hatch, torn open
    rr(ctx, at - 0.16 * TS, g - 1.3 * TS, 0.3 * TS, 0.5 * TS, 3, '#15120f', P.out, 2);
    ctx.strokeStyle = '#8a5a34';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(at - 0.05 * TS, g - 1.1 * TS);
    ctx.lineTo(at - 0.4 * TS, g - 0.75 * TS);
    ctx.stroke();
  }
}

/** Nell's drawing: a girl, a round robot and an arrow north. */
export function drawChalk(ctx: Ctx, x: number, g: number): void {
  ctx.save();
  ctx.translate(x, g - 2.6 * TS);
  ctx.strokeStyle = 'rgba(240,236,220,.85)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  // The girl
  ctx.moveTo(14, 18);
  ctx.arc(0, 18, 14, 0, 7);
  ctx.moveTo(0, 32);
  ctx.lineTo(-16, 66);
  ctx.lineTo(16, 66);
  ctx.closePath();
  ctx.moveTo(-7, 66);
  ctx.lineTo(-7, 84);
  ctx.moveTo(7, 66);
  ctx.lineTo(7, 84);
  ctx.moveTo(5, 44);
  ctx.lineTo(34, 54);
  // Pip
  ctx.moveTo(78, 58);
  ctx.arc(54, 58, 24, 0, 7);
  ctx.moveTo(49, 54);
  ctx.arc(46, 54, 3, 0, 7);
  ctx.moveTo(65, 54);
  ctx.arc(62, 54, 3, 0, 7);
  ctx.moveTo(54, 34);
  ctx.lineTo(54, 22);
  // The way north
  ctx.moveTo(96, 40);
  ctx.lineTo(146, 40);
  ctx.moveTo(130, 26);
  ctx.lineTo(148, 40);
  ctx.lineTo(130, 54);
  ctx.stroke();
  ctx.restore();
}

/** The maintenance depot: a workbench with a spare arm for Kip's model. */
export function drawDepot(v: View, o: Obj): void {
  const { ctx } = v;
  const x = sx(v, o.x + 0.5);
  const g = o.floor * TS;
  rr(ctx, x - 2.1 * TS, g - 4.4 * TS, 4.2 * TS, 2.1 * TS, 6, '#2d2a28', P.out, 3);
  ctx.strokeStyle = '#6b6259';
  ctx.lineWidth = 6;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    ctx.moveTo(x + (i - 1.6) * TS, g - 4.1 * TS);
    ctx.lineTo(x + (i - 1.6) * TS, g - (3.4 - (i % 2) * 0.3) * TS);
  }
  ctx.stroke();
  rr(ctx, x - 1.5 * TS, g - 0.9 * TS, 3 * TS, 0.9 * TS, 4, '#5b4a3a', P.out, 3);
  rr(ctx, x - 1.7 * TS, g - 1.1 * TS, 3.4 * TS, 0.26 * TS, 4, '#8a7050', P.out, 3);
  if (o.done) return;
  ctx.save();
  ctx.translate(x - 0.5 * TS, g - 1.3 * TS);
  ctx.shadowColor = P.kipHi;
  ctx.shadowBlur = v.calm ? 12 : 12 + Math.sin(v.time * 3) * 6;
  rr(ctx, 0, -0.14 * TS, 0.8 * TS, 0.28 * TS, 8, P.kip, P.out, 3);
  ctx.restore();
  drawMagnet(ctx, x + 0.42 * TS, g - 1.3 * TS, 0);
}

/** Kip's magnet: a red horseshoe with bright tips, opening toward `angle`. */
export function drawMagnet(ctx: Ctx, x: number, y: number, angle: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  for (const side of [-1, 1]) {
    rr(ctx, 0, side * 7 - 4, 13, 8, 2, P.stripe, P.out, 2);
    rr(ctx, 12, side * 7 - 4, 7, 8, 1, P.pack, P.out, 2);
  }
  rr(ctx, -5, -11, 9, 22, 4, P.stripe, P.out, 2);
  ctx.restore();
}

/** A grate at the top of the air shaft, with daylight behind it. */
export function drawShaftExit(ctx: Ctx, x: number, g: number): void {
  rr(ctx, x, g - 1.9 * TS, 2.2 * TS, 1.9 * TS, 6, '#b7a58c', P.out, 4);
  ctx.fillStyle = '#4c5763';
  for (let i = 1; i < 6; i++) ctx.fillRect(x + i * 0.36 * TS, g - 1.9 * TS + 4, 6, 1.9 * TS - 6);
  label(ctx, LABELS.shaft, x + 3.6 * TS, g - 0.8 * TS);
}

const RUST = '#7d5238';
const RUST_DARK = '#583827';
const RUST_LIGHT = '#a86f45';

/** R-00K. It lies under the ceiling, and gets up and walks off if Kip frees it. */
export function drawRook(v: View, o: Obj): void {
  const { ctx } = v;
  const g = o.floor * TS;
  const x = sx(v, o.x + 0.5);
  const freed = o.done && !o.stripped;
  const up = freed ? Math.min(1, o.since / ROOK.rise) : 0;
  const walked = freed ? Math.max(0, o.since - ROOK.rise - 1) : 0;
  if (!freed || o.since < ROOK.gone) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, (ROOK.gone - (freed ? o.since : 0)) / 2.5));
    const step = v.calm ? 0 : Math.abs(Math.sin(walked * 3.2)) * 6;
    ctx.translate(x + walked * ROOK.speed * TS, g - step);
    if (walked > 0) ctx.scale(-1, 1);
    drawRookBody(v, o, up, walked);
    ctx.restore();
  }
  drawRubble(ctx, x, g, freed);
}

export function drawRookBody(
  { ctx, time, calm }: View,
  o: Pick<Obj, 'stripped'>,
  up: number,
  walked: number,
): void {
  const t = TS;
  const lift = up * 2.1 * t; // how far the body is off the ground
  const swing = Math.sin(walked * 3.2) * 0.35 * t;
  // Legs
  for (const [lx, dir] of [
    [1.1, 1],
    [-1.2, -1],
  ]) {
    const foot = lx * t + dir * swing;
    ctx.strokeStyle = P.out;
    ctx.lineWidth = 46;
    ctx.beginPath();
    ctx.moveTo(lx * t, -lift - 0.7 * t);
    ctx.lineTo(foot, -0.35 * t);
    ctx.stroke();
    ctx.strokeStyle = RUST_DARK;
    ctx.lineWidth = 38;
    ctx.stroke();
    rr(ctx, foot - 0.75 * t, -0.5 * t, 1.5 * t, 0.5 * t, 8, '#3f3a37', P.out, 4);
  }
  ctx.save();
  ctx.translate(0, -lift);
  ctx.rotate(-0.07 * (1 - up));
  // Scrap basket on its back
  rr(ctx, 1.1 * t, -4.1 * t, 1.9 * t, 1.5 * t, 6, '#4b4541', P.out, 4);
  rr(ctx, 1.4 * t, -4.6 * t, 0.7 * t, 0.7 * t, 10, '#7f8f9c', P.out, 3);
  rr(ctx, 2.1 * t, -4.4 * t, 0.6 * t, 0.5 * t, 6, '#8f8578', P.out, 3);
  // Body
  rr(ctx, -2.4 * t, -3.3 * t, 5 * t, 3 * t, 34, RUST, P.out, 5);
  ctx.fillStyle = RUST_DARK;
  ctx.fillRect(-2.15 * t, -1.1 * t, 4.5 * t, 0.62 * t);
  ctx.fillStyle = RUST_LIGHT;
  ctx.fillRect(-1.9 * t, -3.12 * t, 3.9 * t, 9);
  // Hazard stripes
  ctx.save();
  ctx.beginPath();
  ctx.rect(-0.9 * t, -2.75 * t, 3.2 * t, 0.36 * t);
  ctx.clip();
  ctx.fillStyle = '#2a2624';
  ctx.fillRect(-0.9 * t, -2.75 * t, 3.2 * t, 0.36 * t);
  ctx.strokeStyle = '#cf9a35';
  ctx.lineWidth = 12;
  ctx.beginPath();
  for (let i = -1; i < 9; i++) {
    ctx.moveTo((-0.9 + i * 0.45) * t, -2.3 * t);
    ctx.lineTo((-0.6 + i * 0.45) * t, -2.85 * t);
  }
  ctx.stroke();
  ctx.restore();
  // Battery hatch
  rr(ctx, 0.5 * t, -2.1 * t, 1.3 * t, 0.9 * t, 6, '#1a1715', P.out, 4);
  if (o.stripped) {
    ctx.strokeStyle = '#8a5a34';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0.8 * t, -1.9 * t);
    ctx.lineTo(0.7 * t, -1.0 * t);
    ctx.moveTo(1.3 * t, -1.9 * t);
    ctx.lineTo(1.5 * t, -1.1 * t);
    ctx.stroke();
  } else {
    for (let i = 0; i < 4; i++)
      rr(ctx, (0.62 + i * 0.28) * t, -1.95 * t, 0.2 * t, 0.6 * t, 3, i === 0 ? P.red : '#3a3430');
  }
  // Head, low between the shoulders, with one wide lamp
  rr(ctx, -3.25 * t, -2.75 * t, 1.5 * t, 1.25 * t, 16, '#6b4a36', P.out, 5);
  rr(ctx, -3.12 * t, -2.42 * t, 1.05 * t, 0.42 * t, 8, '#171310', P.out, 3);
  if (!o.stripped) {
    ctx.save();
    ctx.shadowColor = SODIUM;
    ctx.shadowBlur = 26;
    ctx.globalAlpha *= calm || up > 0 ? 1 : 0.6 + 0.4 * Math.sin(time * 2.1);
    const look = calm ? 0 : Math.sin(time * 0.7) * 0.14 * t;
    rr(ctx, -2.85 * t + look, -2.33 * t, 0.5 * t, 0.24 * t, 6, SODIUM);
    ctx.restore();
  }
  ctx.restore();
  // The long arm with its claw, on the ground until it stands
  const shoulder = [-1.5 * t, -lift - 1.6 * t];
  const elbow = [-2.7 * t, -lift * 0.75 - 0.95 * t];
  const claw = [-3.5 * t, -0.35 * t - up * 0.5 * t];
  ctx.lineJoin = 'round';
  for (const [color, width] of [
    [P.out, 34],
    [RUST_LIGHT, 25],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(shoulder[0], shoulder[1]);
    ctx.lineTo(elbow[0], elbow[1]);
    ctx.lineTo(claw[0], claw[1]);
    ctx.stroke();
  }
  for (const bend of [-1, 1]) {
    ctx.save();
    ctx.translate(claw[0], claw[1]);
    ctx.rotate(bend * 0.45);
    rr(ctx, -0.85 * t, -7, 0.9 * t, 14, 5, '#5e6670', P.out, 3);
    ctx.restore();
  }
}

/** The piece of ceiling that came down. It breaks apart when Rook gets up. */
function drawRubble(ctx: Ctx, x: number, g: number, freed: boolean): void {
  const slab = (cx: number, y: number, w: number, h: number, turn: number) => {
    ctx.save();
    ctx.translate(x + cx * TS, g - y * TS);
    ctx.rotate(turn);
    rr(ctx, (-w / 2) * TS, (-h / 2) * TS, w * TS, h * TS, 5, '#4b4743', P.out, 4);
    ctx.fillStyle = '#5f5a54';
    ctx.fillRect((-w / 2) * TS + 5, (-h / 2) * TS + 5, w * TS - 10, 6);
    ctx.restore();
  };
  if (freed) {
    slab(3.6, 0.35, 1.5, 0.6, 0.1);
    slab(-1.2, 0.25, 1.1, 0.5, -0.12);
    slab(2.2, 0.28, 1, 0.55, 0.2);
    return;
  }
  slab(1.2, 4.3, 4.6, 0.8, -0.16);
  slab(3.4, 2.2, 0.8, 4.4, 0.13);
  slab(2.9, 0.5, 1.8, 1, 0.1);
  slab(-0.4, 3.75, 1.4, 0.7, 0.3);
}
