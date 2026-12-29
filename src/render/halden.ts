import { rng } from '../core/rng';
import type { Obj } from '../entities/objects';
import { LABELS } from '../story/dialogue';
import { rideOffset, type Ride } from '../systems/halden';
import type { World } from '../world/world';
import { H, label, P, rr, sx, TS, W, type Ctx, type View } from './draw';

const LANTERN = '#ffd27a';
const SNOW = '#d8d3c4';
const REPEAT = 2700;
const LENGTH = 5; // tiles
const PAINT = ['#7d4a3c', '#4d6670', '#8a7442', '#5b6a52'];

const { tents, far } = (() => {
  const r = rng(58);
  const row = (count: number, step: number) =>
    Array.from({ length: count }, (_, i) => ({
      x: i * step + r() * 40,
      w: step * (0.62 + r() * 0.3),
      h: 0.7 + r() * 0.5,
    }));
  return { tents: row(12, 225), far: row(27, 100) };
})();

/** Dusk over the harbour: the cliff with the station on top, and tents as far as the eye can see. */
export function drawCamp(v: View): void {
  const { ctx } = v;
  ctx.fillStyle = '#69604c';
  ctx.fillRect(0, 250, W, 180);
  ctx.fillStyle = '#7a6e53';
  ctx.fillRect(0, 380, W, 80);
  // The cliff, with one light on it
  const cliff = 1010 - v.cam * TS * 0.05;
  ctx.fillStyle = '#4a4539';
  ctx.beginPath();
  ctx.moveTo(cliff - 180, 640);
  ctx.lineTo(cliff - 60, 210);
  ctx.lineTo(cliff + 60, 170);
  ctx.lineTo(W + 900, 130);
  ctx.lineTo(W + 900, 640);
  ctx.fill();
  for (const dx of [130, 210, 300]) {
    ctx.beginPath();
    ctx.arc(cliff + dx, 164, 34, Math.PI, 0);
    ctx.fill();
  }
  ctx.save();
  ctx.fillStyle = LANTERN;
  ctx.shadowColor = LANTERN;
  ctx.shadowBlur = 40;
  ctx.globalAlpha = v.calm ? 1 : 0.35 + 0.65 * Math.max(0, Math.sin(v.time * 2.4));
  ctx.beginPath();
  ctx.arc(cliff + 210, 122, 6, 0, 7);
  ctx.fill();
  ctx.fill();
  ctx.restore();
  drawTents(v, far, 0.14, 520, 62, '#575040', '#6d6450');
  ctx.fillStyle = '#575040';
  ctx.fillRect(0, 519, W, H);
  drawTents(v, tents, 0.36, 604, 120, '#49443a', '#8d8063');
  ctx.fillStyle = '#49443a';
  ctx.fillRect(0, 603, W, H);
  drawLanterns(v);
}

function drawTents(
  v: View,
  row: readonly { x: number; w: number; h: number }[],
  speed: number,
  ground: number,
  height: number,
  dark: string,
  snow: string,
): void {
  const { ctx } = v;
  const off = (v.cam * TS * speed) % REPEAT;
  for (const [i, t] of row.entries()) {
    for (const x of [t.x - off, t.x - off + REPEAT]) {
      if (x > W || x + t.w < 0) continue;
      const top = ground - height * t.h;
      const mid = x + t.w / 2;
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(x, ground);
      ctx.lineTo(mid, top);
      ctx.lineTo(x + t.w, ground);
      ctx.fill();
      ctx.fillStyle = snow;
      ctx.beginPath();
      ctx.moveTo(mid, top - 4);
      ctx.lineTo(x + t.w * 0.94, ground - 8);
      ctx.lineTo(mid + t.w * 0.12, top + height * t.h * 0.5);
      ctx.lineTo(mid - t.w * 0.2, top + height * t.h * 0.45);
      ctx.fill();
      if (i % 3 !== 0) continue;
      // A lamp left on inside
      ctx.fillStyle = 'rgba(255,210,122,.5)';
      ctx.beginPath();
      ctx.moveTo(mid - t.w * 0.08, ground);
      ctx.lineTo(mid, top + height * t.h * 0.55);
      ctx.lineTo(mid + t.w * 0.08, ground);
      ctx.fill();
    }
  }
}

const POLES = 9; // tiles between two lantern poles
function drawLanterns(v: View): void {
  const { ctx } = v;
  const first = Math.floor(v.cam / POLES) * POLES;
  for (let x = first; x < v.cam + 24; x += POLES) {
    const px = sx(v, x);
    ctx.fillStyle = '#3a362e';
    ctx.fillRect(px - 4, 4.4 * TS, 8, 5.6 * TS);
    ctx.strokeStyle = '#3a362e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px, 4.5 * TS);
    ctx.quadraticCurveTo(px + (POLES / 2) * TS, 6 * TS, px + POLES * TS, 4.5 * TS);
    ctx.stroke();
    for (let i = 1; i < 6; i++) {
      const p = i / 6;
      const lx = px + p * POLES * TS;
      const ly = (4.5 + 3 * p * (1 - p)) * TS + 9;
      const lit = (x + i * 5) % 4 !== 0;
      if (lit) {
        ctx.fillStyle = 'rgba(255,210,122,.13)';
        ctx.beginPath();
        ctx.arc(lx, ly, 34, 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = lit ? LANTERN : '#5c5545';
      ctx.beginPath();
      ctx.arc(lx, ly, 7, 0, 7);
      ctx.fill();
    }
  }
}

/** A shipping container, drawn tile by tile: two rows high, snow on top. */
export function drawContainerTile(
  ctx: Ctx,
  world: World,
  x: number,
  y: number,
  px: number,
  py: number,
): void {
  const is = (dx: number, dy: number) => world.get(x + dx, y + dy) === 'k';
  let start = x;
  while (world.get(start - 1, y) === 'k') start--;
  const along = x - start; // each container is five tiles long
  ctx.fillStyle = PAINT[(start + Math.floor(along / LENGTH) + Math.floor(y / 2)) % PAINT.length];
  ctx.fillRect(px, py, TS + 1, TS + 1);
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  for (let i = 0; i < 4; i++) ctx.fillRect(px + 4 + i * 15, py, 6, TS + 1);
  ctx.fillStyle = P.out;
  if (y % 2 === 1 || !is(0, 1)) ctx.fillRect(px, py + TS - 4, TS + 1, 5);
  if (along % LENGTH === 0) ctx.fillRect(px, py, 4, TS + 1);
  if (!is(1, 0) || along % LENGTH === LENGTH - 1) ctx.fillRect(px + TS - 3, py, 4, TS + 1);
  if (is(0, -1)) return;
  ctx.fillRect(px, py, TS + 1, 4);
  ctx.fillStyle = SNOW;
  ctx.fillRect(px, py, TS + 1, 9);
  ctx.beginPath();
  ctx.ellipse(px + 30, py + 9, 26, 6, 0, 0, Math.PI);
  ctx.fill();
}

export function drawCampSign(ctx: Ctx, x: number, g: number): void {
  const mid = x + 0.5 * TS;
  ctx.fillStyle = '#4d4639';
  for (const dx of [-60, 52]) ctx.fillRect(mid + dx, g - 2.9 * TS, 8, 2.9 * TS);
  rr(ctx, mid - 86, g - 3.1 * TS, 172, 96, 5, '#d9cfae', P.out, 3);
  ctx.fillStyle = '#4d4639';
  ctx.fillRect(mid - 70, g - 3.1 * TS + 14, 140, 12);
  // Tally marks
  for (let i = 0; i < 18; i++) ctx.fillRect(mid - 70 + i * 8, g - 3.1 * TS + 40 + (i % 2), 3, 16);
  for (let i = 0; i < 13; i++) ctx.fillRect(mid - 70 + i * 8, g - 3.1 * TS + 66 + (i % 2), 3, 16);
}

/** A tent at the path, with a note pinned next to its door. */
export function drawTent(ctx: Ctx, x: number, g: number): void {
  const mid = x + 1.6 * TS;
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 3;
  ctx.fillStyle = '#8f7f58';
  ctx.beginPath();
  ctx.moveTo(mid - 2.3 * TS, g);
  ctx.lineTo(mid, g - 3 * TS);
  ctx.lineTo(mid + 2.3 * TS, g);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3c3527';
  ctx.beginPath();
  ctx.moveTo(mid - 0.6 * TS, g);
  ctx.lineTo(mid, g - 2.1 * TS);
  ctx.lineTo(mid + 0.6 * TS, g);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,210,122,.45)';
  ctx.fill();
  ctx.fillStyle = SNOW;
  ctx.beginPath();
  ctx.moveTo(mid, g - 3.1 * TS);
  ctx.lineTo(mid + 1.7 * TS, g - 0.95 * TS);
  ctx.lineTo(mid + 0.5 * TS, g - 1.9 * TS);
  ctx.lineTo(mid - 0.7 * TS, g - 1.95 * TS);
  ctx.fill();
  rr(ctx, x + 0.3 * TS, g - 1.3 * TS, 28, 34, 2, '#e6e2d6', P.out, 2);
}

/** The container where Nell's family lived, open to the path. The toy recorder is on a small box. */
export function drawHome(v: View, o: Obj): void {
  const { ctx } = v;
  const x = sx(v, o.x);
  const g = o.floor * TS;
  const left = x - 2.6 * TS;
  const w = 8.2 * TS;
  const top = g - 3.6 * TS;
  rr(ctx, left, top, w, 3.6 * TS, 4, '#7d4a3c', P.out, 4);
  rr(ctx, left + 14, top + 16, w - 28, 3.6 * TS - 16, 2, '#372a24', P.out, 3);
  ctx.fillStyle = 'rgba(0,0,0,.2)';
  for (let i = left + 30; i < left + w - 24; i += 26) ctx.fillRect(i, top + 18, 9, 3.6 * TS - 20);
  // The lamp on top, as in the drawing, and its light inside
  ctx.fillStyle = '#3a362e';
  ctx.fillRect(left + 5.8 * TS, top - 26, 6, 26);
  ctx.save();
  ctx.fillStyle = ctx.shadowColor = LANTERN;
  ctx.shadowBlur = 24;
  ctx.beginPath();
  ctx.arc(left + 5.8 * TS + 3, top - 32, 9, 0, 7);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,210,122,.10)';
  ctx.fillRect(left + 14, top + 16, w - 28, 3.6 * TS - 16);
  ctx.fillStyle = SNOW;
  ctx.fillRect(left - 3, top - 5, w + 6, 10);
  // Beds, one of them small
  rr(ctx, left + 0.5 * TS, g - 0.55 * TS, 1.6 * TS, 0.35 * TS, 4, '#6d7a80', P.out, 2);
  rr(ctx, left + 4.3 * TS, g - 0.5 * TS, 1.1 * TS, 0.3 * TS, 4, '#a56a5c', P.out, 2);
  // The recorder: yellow plastic, two reels, one red button
  rr(ctx, x - 6, g - 0.75 * TS, 72, 0.75 * TS, 4, P.box, P.out, 3);
  rr(ctx, x, g - 1.4 * TS, 60, 0.62 * TS, 9, '#e8b83e', P.out, 3);
  const turning = v.calm ? 0 : v.time * 3;
  for (const dx of [17, 40]) {
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath();
    ctx.arc(x + dx, g - 1.13 * TS, 9, 0, 7);
    ctx.fill();
    ctx.strokeStyle = P.out;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + dx - Math.cos(turning) * 8, g - 1.13 * TS - Math.sin(turning) * 8);
    ctx.lineTo(x + dx + Math.cos(turning) * 8, g - 1.13 * TS + Math.sin(turning) * 8);
    ctx.stroke();
  }
  ctx.fillStyle = P.stripe;
  ctx.fillRect(x + 48, g - 0.98 * TS, 7, 7);
}

/** Pip, frozen at the door, still holding out Nell's coat. */
export function drawPip(ctx: Ctx, x: number, g: number, carried: boolean): void {
  const mid = x + 0.5 * TS;
  const y = g - 0.72 * TS;
  for (const dx of [-15, 9]) rr(ctx, mid + dx, g - 12, 13, 12, 4, '#5a6470', P.out, 3);
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(mid, y - 32);
  ctx.lineTo(mid, y - 50);
  ctx.stroke();
  ctx.fillStyle = '#8fa9a4';
  ctx.beginPath();
  ctx.arc(mid, y, 33, 0, 7);
  ctx.fill();
  ctx.stroke();
  rr(ctx, mid - 4, y - 16, 34, 22, 9, P.screen);
  ctx.fillStyle = '#4a5250';
  for (const dx of [6, 20]) {
    ctx.beginPath();
    ctx.arc(mid + dx, y - 5, 3.5, 0, 7);
    ctx.fill();
  }
  // The hatch of the memory chip
  rr(ctx, mid - 25, y - 8, 15, 15, 3, carried ? '#1d2329' : '#73908a', P.out, 2);
  if (!carried) {
    ctx.fillStyle = P.amber;
    ctx.fillRect(mid - 20, y - 3, 5, 5);
  }
  // The coat: red, far too small for the weather
  rr(ctx, mid + 18, y + 4, 26, 9, 4, '#73908a', P.out, 2);
  ctx.fillStyle = '#b8483c';
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(mid + 34, y - 2);
  ctx.lineTo(mid + 58, y - 2);
  ctx.lineTo(mid + 70, y + 20);
  ctx.lineTo(mid + 61, y + 24);
  ctx.lineTo(mid + 64, y + 40);
  ctx.lineTo(mid + 30, y + 40);
  ctx.lineTo(mid + 32, y + 24);
  ctx.lineTo(mid + 24, y + 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f3e3c0';
  for (const dy of [8, 18, 28]) ctx.fillRect(mid + 45, y + dy, 4, 4);
  ctx.fillStyle = SNOW;
  ctx.beginPath();
  ctx.ellipse(mid, y - 27, 21, 8, 0, 0, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(mid + 4, g + 1, 44, 8, 0, Math.PI, 0);
  ctx.fill();
}

/** The lower station of the cable car. The cabin leaves with Kip in it. */
export function drawCableCar(v: View, o: Obj, ride: Ride | null): void {
  const { ctx } = v;
  const x = sx(v, o.x + 0.5);
  const g = o.floor * TS;
  ctx.fillStyle = '#3a362e';
  for (const dx of [-2.2, 2.1]) ctx.fillRect(x + dx * TS, g - 4.6 * TS, 10, 4.6 * TS);
  rr(ctx, x - 2.6 * TS, g - 4.9 * TS, 5.2 * TS, 0.4 * TS, 4, '#5e5645', P.out, 3);
  ctx.fillStyle = SNOW;
  ctx.fillRect(x - 2.6 * TS, g - 4.98 * TS, 5.2 * TS, 9);
  // The cable climbs along the way of the cabin
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 2.2 * TS, g - 3.9 * TS);
  ctx.lineTo(x, g - 3.7 * TS);
  ctx.lineTo(x + 13 * TS, g - 15.7 * TS);
  ctx.stroke();
  if (!ride) label(ctx, LABELS.cableCar, x, g - 5.2 * TS);
  const { x: dx, y: dy } = rideOffset(ride);
  ctx.save();
  ctx.translate(x + dx * TS, g + dy * TS);
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, -3.7 * TS);
  ctx.lineTo(0, -2.7 * TS);
  ctx.stroke();
  rr(ctx, -1.5 * TS, -2.8 * TS, 3 * TS, 2.85 * TS, 14, '#a8483a', P.out, 4);
  rr(ctx, -1.3 * TS, -2.5 * TS, 2.6 * TS, 1.5 * TS, 8, ride ? '#6d5f3e' : '#2c2a26', P.out, 3);
  ctx.fillStyle = SNOW;
  ctx.fillRect(-1.3 * TS, -0.75 * TS, 2.6 * TS, 6);
  ctx.beginPath();
  ctx.ellipse(0, -2.8 * TS, 1.3 * TS, 8, 0, Math.PI, 0);
  ctx.fill();
  ctx.restore();
}

/** Inside the open container: a dark, dry corner with a paper crown and a card. */
export function drawBirthday(ctx: Ctx, x: number, g: number): void {
  ctx.fillStyle = '#2b2d35';
  ctx.fillRect(x - 5 * TS, g - TS, 4 * TS, TS);
  ctx.fillRect(x - TS, g - 2 * TS, 5 * TS, 2 * TS);
  ctx.fillStyle = 'rgba(255,255,255,.05)';
  for (let i = 0; i < 8; i++) ctx.fillRect(x - TS + 10 + i * 38, g - 2 * TS, 10, 2 * TS);
  rr(ctx, x - 14, g - 30, 88, 30, 3, '#8a6a46', P.out, 3);
  ctx.beginPath();
  ctx.moveTo(x - 4, g - 32);
  for (const [dx, dy] of [
    [-6, -58],
    [6, -46],
    [16, -62],
    [26, -46],
    [38, -58],
    [36, -32],
  ])
    ctx.lineTo(x + dx, g + dy);
  ctx.closePath();
  ctx.fillStyle = '#e0b04a';
  ctx.fill();
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 3;
  ctx.stroke();
  rr(ctx, x + 44, g - 54, 24, 24, 2, '#e6e2d6', P.out, 2);
}
