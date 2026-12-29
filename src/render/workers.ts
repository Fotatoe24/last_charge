import { STORY } from '../core/tuning';
import type { Obj } from '../entities/objects';
import { P, rr, sx, TS, type Ctx, type View } from './draw';
import { drawSorter } from './scrapyard';
import { drawPlanter } from './station';

type Worker = Extract<Obj, { kind: 'worker' }>;
const LEAF = ['#8a5a3a', '#a06a3c', '#75523a'];

/** The robots that kept doing their last job, each with the place it was looking after. */
export function drawWorker(v: View, o: Worker): void {
  const x = sx(v, o.x);
  const g = o.floor * TS;
  switch (o.job) {
    case 'caretaker':
      return drawCaretaker(v, x, g, o.done && !o.left);
    case 'carrier':
      return drawCarrier(v.ctx, x, g, o.done && !o.left);
    case 'janitor':
      return drawJanitor(v, x, g, o);
    case 'gardener':
      return drawGardener(v, x, g, o);
    case 'gauge':
      return drawGauge(v.ctx, x, g);
    case 'guard':
      return drawSchool(v.ctx, x, g);
    case 'sorter':
      return drawSorter(v, x, g);
    case 'switch':
      return drawSwitch(v, x, g, o.done);
  }
}

/** Two boots, a rounded body and a dark face. `lit` gives it eyes. */
function drawBody(
  ctx: Ctx,
  mid: number,
  g: number,
  tall: number,
  color: string,
  face: number,
  lit = false,
): void {
  for (const dx of [-20, 4]) rr(ctx, mid + dx, g - 17, 17, 17, 5, '#4a4f58', P.out, 3);
  rr(ctx, mid - 30, g - 14 - tall, 60, tall, 19, color, P.out, 3);
  const fx = face > 0 ? mid - 4 : mid - 26;
  rr(ctx, fx, g - 4 - tall, 30, 26, 7, P.screen, P.out, 2);
  if (!lit) return;
  ctx.fillStyle = P.eye;
  ctx.fillRect(fx + 7, g + 5 - tall, 5, 8);
  ctx.fillRect(fx + 18, g + 5 - tall, 5, 8);
}

/** A nurse robot at the window of the last ward. The room behind it is dark until Kip lights it. */
function drawCaretaker(v: View, x: number, g: number, lit: boolean): void {
  const { ctx } = v;
  const left = x - 0.45 * TS;
  const top = g - 3 * TS;
  rr(ctx, left, top, 3 * TS, 2.35 * TS, 5, '#7e8a86', P.out, 3);
  rr(ctx, left + 10, top + 10, 3 * TS - 20, 2.35 * TS - 20, 3, lit ? '#c99f62' : '#1d2524', P.out, 2);
  if (lit) {
    ctx.save();
    ctx.shadowColor = '#ffd68c';
    ctx.shadowBlur = 22;
    rr(ctx, left + 84, top + 14, 30, 9, 3, '#ffeebe');
    ctx.restore();
    // An empty bed, made with care, and the card
    rr(ctx, left + 70, top + 92, 92, 20, 4, '#e8e4da', P.out, 2);
    rr(ctx, left + 134, top + 82, 26, 15, 5, '#f6f2e6', P.out, 2);
    rr(ctx, left + 88, top + 52, 26, 30, 2, '#f3e3c0', P.out, 2);
    ctx.fillStyle = P.stripe;
    ctx.beginPath();
    ctx.arc(left + 97, top + 64, 4, 0, 7);
    ctx.arc(left + 104, top + 64, 4, 0, 7);
    ctx.fill();
  }
  const mid = x + 0.3 * TS;
  drawBody(ctx, mid, g, 104, '#aebbb4', 1);
  ctx.fillStyle = '#b0443c';
  ctx.fillRect(mid - 20, g - 62, 20, 6);
  ctx.fillRect(mid - 13, g - 69, 6, 20);
  rr(ctx, mid + 14, g - 82, 36, 12, 5, '#98a69f', P.out, 3); // its hand on the glass
}

/** A small mail robot in front of Nell's house, still holding the box out. */
function drawCarrier(ctx: Ctx, x: number, g: number, taken: boolean): void {
  const mid = x + 0.5 * TS;
  drawBody(ctx, mid, g, 74, '#5f7894', -1);
  rr(ctx, mid - 26, g - 96, 52, 12, 5, '#49617b', P.out, 3); // its cap
  rr(ctx, mid - 52, g - 48, 44, 11, 5, '#4f6680', P.out, 3);
  if (!taken) drawPackage(ctx, mid - 50, g - 48);
}

/** Package 104. `y` is the ground it stands on. */
export function drawPackage(ctx: Ctx, x: number, y: number): void {
  rr(ctx, x - 17, y - 27, 36, 27, 3, '#b98a54', P.out, 3);
  ctx.fillStyle = '#d6b27c';
  ctx.fillRect(x - 3, y - 25, 7, 23);
  ctx.fillStyle = '#e6e2d6';
  ctx.fillRect(x + 6, y - 20, 9, 7);
}

/** The park: a bench, two bare trees, and one corner that is not swept yet. */
function drawJanitor(v: View, x: number, g: number, o: Worker): void {
  const { ctx } = v;
  for (const [dx, h] of [
    [-3.6, 3.4],
    [3.3, 2.9],
  ]) {
    const tx = x + dx * TS;
    ctx.strokeStyle = '#3b343a';
    ctx.lineCap = 'round';
    for (const [w, x1, y1, x2, y2] of [
      [13, 0, 0, 0, h * 0.62],
      [8, 0, h * 0.55, -0.7, h * 0.9],
      [8, 0, h * 0.6, 0.6, h],
      [5, -0.35, h * 0.72, -0.2, h],
    ]) {
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(tx + x1 * TS, g - y1 * TS);
      ctx.lineTo(tx + x2 * TS, g - y2 * TS);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }
  for (const y of [0.55, 0.85, 1.1]) rr(ctx, x - 2.9 * TS, g - y * TS, 1.7 * TS, 9, 2, '#7d5f43', P.out, 2);
  for (const dx of [-2.75, -1.45]) rr(ctx, x + dx * TS, g - 0.55 * TS, 8, 0.55 * TS, 2, '#4a4f58', P.out, 2);

  const done = o.done && !o.left;
  const swept = done ? 1 : o.progress / STORY.sweepHold;
  for (let i = 0; i < 16; i++) {
    if (i / 16 < swept) continue;
    ctx.fillStyle = LEAF[i % 3];
    ctx.beginPath();
    ctx.ellipse(x + 1.25 * TS + ((i * 37) % 92), g - 4 - ((i * 13) % 15), 9, 5, (i % 5) / 2, 0, 7);
    ctx.fill();
  }
  const mid = x + 0.4 * TS;
  const busy = o.progress > 0 && !o.done && !v.calm ? Math.sin(v.time * 9) * 0.16 : 0;
  // At 1% its eyes are still on. When the work is done it switches itself off.
  drawBody(ctx, mid, g, 76, '#7f8f62', 1, !o.done || o.left);
  ctx.save();
  ctx.translate(mid + 24, g - 44);
  ctx.rotate(done ? 1.35 : -0.45 + busy);
  ctx.fillStyle = '#9a7a50';
  ctx.fillRect(-3, -34, 6, 70);
  rr(ctx, -13, 32, 26, 13, 3, '#c9a45e', P.out, 2);
  ctx.restore();
}

/** A fallen-in greenhouse behind a house, with one plant that is still being watered. */
function drawGardener(v: View, x: number, g: number, o: Worker): void {
  const { ctx } = v;
  const left = x - 2.6 * TS;
  const w = 6 * TS;
  ctx.fillStyle = 'rgba(190,214,205,.12)';
  ctx.fillRect(left, g - 2.6 * TS, w, 2.6 * TS);
  ctx.strokeStyle = '#66707a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  for (const dx of [0, 0.25, 0.5, 0.78, 1]) {
    ctx.moveTo(left + dx * w, g);
    ctx.lineTo(left + dx * w, g - (dx === 0.78 ? 1.5 : 2.6) * TS);
  }
  ctx.moveTo(left - 8, g - 2.6 * TS);
  ctx.lineTo(left + 0.3 * w, g - 3.7 * TS);
  ctx.lineTo(left + 0.62 * w, g - 2.7 * TS); // the roof has come down here
  ctx.moveTo(left + 0.72 * w, g - 1.9 * TS);
  ctx.lineTo(left + w + 6, g - 2.6 * TS);
  ctx.stroke();
  const helped = o.done && !o.stripped;
  drawPlanter(ctx, x + 1.1 * TS, g, 3, helped ? 0.62 : 0.34, 1);
  // The water line: brown and dripping, or mended
  ctx.strokeStyle = helped ? '#5f9fb8' : '#77643f';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(left + w - 6, g - 1.9 * TS);
  ctx.lineTo(x + 2.4 * TS, g - 1.9 * TS);
  ctx.lineTo(x + 2.4 * TS, g - 1.62 * TS);
  ctx.stroke();
  const fall = v.calm ? 0.5 : (v.time * 1.1) % 1;
  if (!o.stripped) {
    ctx.fillStyle = helped ? '#8fd0e6' : '#8d7748';
    ctx.beginPath();
    ctx.arc(x + 2.4 * TS, g - (1.55 - 0.5 * fall) * TS, 4, 0, 7);
    ctx.fill();
  }
  const mid = x + 0.35 * TS;
  drawBody(ctx, mid, g, 82, o.stripped ? '#6b7565' : '#6f9468', 1, !o.stripped);
  rr(ctx, mid - 38, g - 105, 76, 11, 5, '#b99a5b', P.out, 3); // a straw hat
  rr(ctx, mid - 20, g - 118, 40, 16, 7, '#b99a5b', P.out, 3);
  rr(ctx, mid + 20, g - 56, 28, 20, 4, '#8a909c', P.out, 3); // the watering can
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(mid + 47, g - 46);
  ctx.lineTo(mid + 60, g - 60);
  ctx.stroke();
}

/** The meter reader of the dam, between its gauges. */
function drawGauge(ctx: Ctx, x: number, g: number): void {
  const mid = x + 0.5 * TS;
  rr(ctx, mid - 66, g - 2.9 * TS, 132, 66, 6, '#5b6b80', P.out, 3);
  for (const [i, turn] of [-0.7, 0.2, 0.75].entries()) {
    const cx = mid - 42 + i * 42;
    const cy = g - 2.9 * TS + 33;
    ctx.fillStyle = '#e4e1d5';
    ctx.strokeStyle = P.out;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 17, 0, 7);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = P.stripe;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.sin(turn) * 13, cy - Math.cos(turn) * 13);
    ctx.stroke();
  }
  drawBody(ctx, mid, g, 78, '#8d8567', -1);
  rr(ctx, mid - 48, g - 56, 30, 38, 3, '#e6e2d6', P.out, 2); // a long roll of reports
  ctx.fillStyle = '#e6e2d6';
  ctx.fillRect(mid - 45, g - 20, 24, 20);
  ctx.fillStyle = '#8a8675';
  for (let i = 0; i < 6; i++) ctx.fillRect(mid - 43, g - 50 + i * 8, 20, 2);
}

/** The school container. The guard still faces the door; the roll-call board hangs at the back. */
function drawSchool(ctx: Ctx, x: number, g: number): void {
  const left = x - 1.6 * TS;
  const w = 9 * TS;
  const top = g - 3.6 * TS;
  rr(ctx, left, top, w, 3.6 * TS, 4, '#4d6670', P.out, 4);
  rr(ctx, left + 14, top + 16, w - 28, 3.6 * TS - 16, 2, '#29333a', P.out, 3);
  ctx.fillStyle = 'rgba(0,0,0,.2)';
  for (let i = left + 30; i < left + w - 24; i += 26) ctx.fillRect(i, top + 18, 9, 3.6 * TS - 20);
  ctx.fillStyle = '#d8d3c4';
  ctx.fillRect(left - 3, top - 5, w + 6, 10);
  // Paper stars on a string, and small chairs
  ctx.strokeStyle = '#8a8675';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left + 14, top + 26);
  ctx.quadraticCurveTo(left + w / 2, top + 64, left + w - 14, top + 26);
  ctx.stroke();
  for (let i = 1; i < 8; i++) {
    const p = i / 8;
    ctx.fillStyle = ['#e8b83e', '#a56a5c', '#8fa9a4'][i % 3];
    rr(ctx, left + 14 + p * (w - 28) - 6, top + 26 + 76 * p * (1 - p), 12, 12, 3, ctx.fillStyle as string);
  }
  for (const dx of [2.2, 3, 3.8, 7, 7.7]) {
    rr(ctx, left + dx * TS, g - 25, 24, 6, 2, '#b0854e', P.out, 2);
    rr(ctx, left + dx * TS, g - 44, 6, 44, 2, '#b0854e', P.out, 2);
    ctx.fillStyle = P.out;
    ctx.fillRect(left + dx * TS + 19, g - 20, 4, 20);
  }
  const mid = x + 0.5 * TS;
  drawBody(ctx, mid, g, 112, '#5c6478', -1);
  rr(ctx, mid - 30, g - 72, 60, 11, 2, '#c9a23e', P.out, 2); // a high-visibility band
  rr(ctx, mid - 50, g - 84, 26, 13, 5, '#4d5466', P.out, 3);
}

/** Forty names, forty ticks, one word. */
export function drawRollCall(ctx: Ctx, x: number, g: number): void {
  const left = x - 0.75 * TS;
  const top = g - 3 * TS;
  rr(ctx, left, top, 2.5 * TS, 1.75 * TS, 4, '#2f4a42', '#8a6a46', 6);
  ctx.fillStyle = 'rgba(238,240,243,.75)';
  for (let i = 0; i < 40; i++) {
    const cx = left + 12 + (i % 8) * 16.5;
    const cy = top + 13 + Math.floor(i / 8) * 11;
    ctx.fillRect(cx, cy, 8, 2);
    ctx.fillRect(cx + 10, cy - 2, 2, 5);
  }
  ctx.font = '700 25px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SOUTH', left + 1.25 * TS, top + 1.75 * TS - 11);
}

/** A box where two lines meet. There is only enough left for one. */
function drawSwitch(v: View, x: number, g: number, done: boolean): void {
  const { ctx } = v;
  const mid = x + 0.5 * TS;
  ctx.fillStyle = '#3a3d44';
  ctx.fillRect(mid - 5, g - 1.2 * TS, 10, 1.2 * TS);
  rr(ctx, mid - 30, g - 2.4 * TS, 60, 78, 6, '#6d717c', P.out, 3);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.shadowColor = P.amber;
    const blink = v.calm || Math.sin(v.time * 5 + side) > 0;
    ctx.shadowBlur = done || !blink ? 0 : 12;
    rr(ctx, mid + side * 15 - 6, g - 2.4 * TS + 10, 12, 8, 2, done || !blink ? '#4a4f58' : P.amber);
    ctx.restore();
  }
  rr(ctx, mid - 5, g - 2.4 * TS + 28, 10, 36, 3, '#c9cdd6', P.out, 2);
}

/** The car at the end of the side road, full of boxes. The photos lie on the dashboard. */
export function drawPhotoCar(v: View, x: number, g: number, lit: boolean): void {
  const { ctx } = v;
  const left = x - 1.4 * TS;
  for (const wheel of [left + 48, left + 180]) {
    ctx.fillStyle = '#1b1e22';
    ctx.beginPath();
    ctx.arc(wheel, g - 16, 17, 0, 7);
    ctx.fill();
  }
  for (const [dx, w, h] of [
    [58, 46, 30],
    [108, 54, 24],
    [76, 42, 52],
  ])
    rr(ctx, left + dx, g - 124 - h, w, h, 3, dx === 108 ? '#7d5f43' : '#966e40', P.out, 3); // tied to the roof
  ctx.beginPath();
  ctx.moveTo(left + 34, g - 74);
  ctx.lineTo(left + 58, g - 124);
  ctx.lineTo(left + 170, g - 124);
  ctx.lineTo(left + 196, g - 74);
  ctx.closePath();
  ctx.fillStyle = '#7a4f4a';
  ctx.fill();
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 3;
  ctx.stroke();
  rr(ctx, left + 66, g - 116, 96, 42, 4, lit ? '#8a6f4c' : '#1f2328', P.out, 2);
  rr(ctx, left, g - 78, 228, 54, 11, '#7a4f4a', P.out, 3);
  if (!lit) return;
  for (const [i, tilt] of [-0.15, 0.1, -0.05].entries()) {
    ctx.save();
    ctx.translate(left + 86 + i * 28, g - 92);
    ctx.rotate(tilt);
    rr(ctx, -10, -12, 20, 24, 1, '#f3ecd8', P.out, 2);
    ctx.fillStyle = ['#8fb0c6', '#d9a05c', '#7f9a6a'][i];
    ctx.fillRect(-7, -9, 14, 13);
    ctx.restore();
  }
}

/** The gardener's shoot, in a tin with soil. `y` is what it stands on; `grown` runs from 0 to 1. */
export function drawSeedling(ctx: Ctx, x: number, y: number, grown = 0, pot = true): void {
  if (pot) rr(ctx, x - 10, y - 16, 20, 16, 3, '#a8a08c', P.out, 2);
  const base = pot ? y - 16 : y;
  const tall = 18 + 26 * grown;
  ctx.strokeStyle = '#4f8a48';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.lineTo(x, base - tall);
  ctx.stroke();
  ctx.fillStyle = '#7cc46a';
  for (let i = 0; i < (grown > 0.5 ? 3 : 2); i++) {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(x + side * 7, base - tall + i * 10, 8, 4, side * -0.5, 0, 7);
      ctx.fill();
    }
  }
}
