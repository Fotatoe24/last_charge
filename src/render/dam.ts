import type { Obj } from '../entities/objects';
import { H, P, rr, sx, THEME_COLORS, TS, W, type Ctx, type View } from './draw';

const UPPER_FLOOR = 6;

/** Cold concrete halls above, with windows onto the spillway. A dim service level below. */
export function drawDamWalls(v: View): void {
  const { ctx } = v;
  const { wall, seam } = THEME_COLORS.dam;
  const floor = UPPER_FLOOR * TS;
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, W, floor);
  ctx.fillStyle = '#28333f';
  ctx.fillRect(0, floor, W, H - floor);
  const first = Math.floor(v.cam) - 8;
  for (let x = first; x < first + 40; x++) {
    if (x % 4 === 0) {
      ctx.fillStyle = seam;
      ctx.fillRect(sx(v, x), TS, 3, floor - TS);
      ctx.fillStyle = '#222b36';
      ctx.fillRect(sx(v, x), floor, 3, H - floor);
    }
    if (x % 16 === 6) drawSpillway(v, sx(v, x), 1.6 * TS);
    if (x % 16 === 14) drawGauges(v, sx(v, x), x);
  }
  // Pipes along both ceilings
  for (const [y, h, color] of [
    [TS + 4, 16, '#5f7388'],
    [TS + 26, 10, '#7a5a48'],
    [8 * TS + 6, 14, '#3a4858'],
  ] as const) {
    ctx.fillStyle = P.out;
    ctx.fillRect(0, y - 2, W, h + 4);
    ctx.fillStyle = color;
    ctx.fillRect(0, y, W, h);
  }
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.fillRect(0, floor - 0.4 * TS, W, 0.4 * TS);
}

/** A window onto falling water and mist. */
function drawSpillway(v: View, x: number, y: number): void {
  const { ctx } = v;
  const w = 4.4 * TS;
  const h = 2.6 * TS;
  if (x > W || x + w < 0) return;
  rr(ctx, x, y, w, h, 8, '#8fa9bd', '#2d3a4c', 6);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 5, y + 5, w - 10, h - 10);
  ctx.clip();
  ctx.fillStyle = '#b6cad8';
  for (let i = 0; i < 9; i++) {
    const fall = v.calm ? 0 : (v.time * 190 + i * 67) % 90;
    for (let sy = y - 90 + fall; sy < y + h; sy += 90) ctx.fillRect(x + 14 + i * 29, sy, 7, 52);
  }
  ctx.fillStyle = 'rgba(226,236,242,.55)';
  for (let i = 0; i < 6; i++) {
    const drift = v.calm ? 0 : Math.sin(v.time * 0.8 + i * 2) * 10;
    ctx.beginPath();
    ctx.ellipse(x + 20 + i * 48 + drift, y + h, 46, 30, 0, 0, 7);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#2d3a4c';
  ctx.fillRect(x + w / 2 - 3, y, 6, h);
}

function drawGauges(v: View, x: number, seed: number): void {
  const { ctx } = v;
  if (x > W || x < -200) return;
  rr(ctx, x, 2.3 * TS, 2.2 * TS, 1.4 * TS, 6, '#56677b', P.out, 3);
  for (let i = 0; i < 2; i++) {
    const cx = x + 36 + i * 60;
    const cy = 2.95 * TS;
    ctx.fillStyle = '#e2e4dc';
    ctx.strokeStyle = P.out;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, 7);
    ctx.fill();
    ctx.stroke();
    const angle = -2.2 + i * 0.7 + (v.calm ? 0 : Math.sin(v.time * 3 + seed + i) * 0.08);
    ctx.strokeStyle = '#b0443c';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * 16, cy + Math.sin(angle) * 16);
    ctx.stroke();
  }
}

/** An inspection robot that stopped with its scanner dish still pointed at the wall. */
export function drawInspector(v: View, o: Obj): void {
  const { ctx } = v;
  const x = sx(v, o.x + 0.5);
  const g = o.floor * TS;
  ctx.fillStyle = '#23272f';
  ctx.fillRect(x - 40, g - 16, 80, 16);
  for (const dx of [-28, 0, 28]) {
    ctx.fillStyle = '#4a5060';
    ctx.beginPath();
    ctx.arc(x + dx, g - 9, 7, 0, 7);
    ctx.fill();
  }
  rr(ctx, x - 30, g - 92, 60, 78, 14, '#7d8f86', P.out, 3);
  rr(ctx, x - 6, g - 80, 32, 24, 7, P.screen);
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x - 4, g - 92);
  ctx.lineTo(x + 14, g - 122);
  ctx.stroke();
  if (o.done) return;
  ctx.save();
  ctx.shadowColor = P.teal;
  ctx.shadowBlur = v.calm ? 14 : 14 + Math.sin(v.time * 3) * 6;
  ctx.translate(x + 18, g - 128);
  ctx.rotate(-0.4);
  ctx.fillStyle = '#c9cdd6';
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 26, -Math.PI / 2, Math.PI / 2, true);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = P.teal;
  ctx.beginPath();
  ctx.arc(6, 0, 6, 0, 7);
  ctx.fill();
  ctx.restore();
}

/** The flood gate and its wheel. The gauge next to it shows the power going north. */
export function drawGate(v: View, o: Obj): void {
  const { ctx } = v;
  const x = sx(v, o.x + 0.5);
  const g = o.floor * TS;
  const fixed = o.done && !o.left;
  const open = fixed ? 1 : o.progress / 10;
  // Gate behind the wheel, rising as it turns
  const left = x + 0.9 * TS;
  rr(ctx, left, g - 4.1 * TS, 3 * TS, 4.1 * TS, 6, '#1d2733', P.out, 4);
  ctx.save();
  ctx.beginPath();
  ctx.rect(left + 4, g - 4.1 * TS + 4, 3 * TS - 8, 4.1 * TS - 8);
  ctx.clip();
  ctx.fillStyle = '#7fa3b8';
  ctx.fillRect(left, g - open * 2.6 * TS, 3 * TS, open * 2.6 * TS);
  ctx.fillStyle = '#b6cad8';
  for (let i = 0; i < 6; i++) {
    const wave = v.calm ? 0 : (v.time * 160 + i * 41) % 60;
    if (open > 0) ctx.fillRect(left + 12 + i * 29, g - open * 2.6 * TS + wave - 20, 6, 34);
  }
  const lift = open * 2.6 * TS;
  for (let i = 0; i < 5; i++)
    rr(ctx, left + 4, g - (5 - i) * 0.82 * TS - lift, 3 * TS - 8, 46, 3, '#66788c', P.out, 3);
  ctx.restore();
  // Power gauge
  rr(ctx, x - 0.32 * TS, g - 3.6 * TS, 0.64 * TS, 1.1 * TS, 5, '#20232a', P.out, 3);
  const bars = fixed ? 4 : 1;
  for (let i = 0; i < 4; i++) {
    rr(ctx, x - 11, g - 2.62 * TS - i * 14 - 8, 22, 9, 2, i < bars ? (fixed ? P.teal : P.red) : '#3a3f48');
  }
  // Wheel
  ctx.fillStyle = '#4a5060';
  ctx.fillRect(x - 6, g - 1.2 * TS, 12, 1.2 * TS);
  ctx.save();
  ctx.translate(x, g - 1.35 * TS);
  ctx.rotate(o.progress * 1.8);
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, 7);
  ctx.stroke();
  ctx.strokeStyle = '#b0443c';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, 7);
  for (const a of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
    ctx.moveTo(Math.cos(a) * -32, Math.sin(a) * -32);
    ctx.lineTo(Math.cos(a) * 32, Math.sin(a) * 32);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawVent(ctx: Ctx, x: number, g: number): void {
  rr(ctx, x - 0.25 * TS, g - 1.05 * TS, 1.5 * TS, 0.95 * TS, 5, '#66788c', P.out, 3);
  ctx.fillStyle = '#151a21';
  for (let i = 0; i < 4; i++) ctx.fillRect(x - 0.1 * TS, g - 0.92 * TS + i * 12, (i < 3 ? 1.2 : 0.7) * TS, 6);
}

/** The sealed turbine room: a still-spinning turbine, with the Sync link in its console. */
export function drawTurbine(v: View, o: Obj, taken: boolean): void {
  const { ctx } = v;
  const x = sx(v, o.x + 0.5);
  const g = o.floor * TS;
  const cx = x - 2.3 * TS;
  const cy = g - 1.9 * TS;
  ctx.fillStyle = '#56677b';
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 1.55 * TS, 0, 7);
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.translate(cx, cy);
  if (!v.calm) ctx.rotate(v.time * 1.6);
  ctx.fillStyle = '#93a9c0';
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-7, -1.3 * TS, 14, 1.3 * TS);
  }
  ctx.fillStyle = '#36455a';
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, 7);
  ctx.fill();
  ctx.restore();
  rr(ctx, x - 0.55 * TS, g - 1.1 * TS, 1.1 * TS, 1.1 * TS, 6, '#66788c', P.out, 3);
  if (taken) return;
  ctx.save();
  ctx.shadowColor = P.amber;
  ctx.shadowBlur = v.calm ? 16 : 16 + Math.sin(v.time * 3) * 6;
  rr(ctx, x - 14, g - 1.55 * TS, 28, 22, 4, P.amber, P.out, 3);
  ctx.restore();
  ctx.fillStyle = '#20232a';
  ctx.fillRect(x - 6, g - 1.55 * TS + 6, 12, 10);
}
