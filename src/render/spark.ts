import { SCOUT } from '../core/tuning';
import type { Spark } from '../entities/spark';
import { drawCell } from './cell';
import { P, rr, sx, TS, type Ctx, type View } from './draw';

/** The drone's body around its centre. `power` 0 to 1 sets how bright the eye is. */
export function drawDroneBody(
  ctx: Ctx,
  x: number,
  y: number,
  look: number,
  power: number,
  blink: boolean,
): void {
  rr(ctx, x - 15, y - 13, 30, 26, 12, '#c9cdd6', P.out, 3);
  ctx.fillStyle = '#9da3b0';
  ctx.fillRect(x - 11, y + 5, 22, 4);
  ctx.fillStyle = P.screen;
  ctx.beginPath();
  ctx.arc(x + look * 4, y - 1, 7, 0, 7);
  ctx.fill();
  if (blink) return;
  ctx.save();
  ctx.globalAlpha = 0.25 + 0.75 * power;
  ctx.shadowColor = P.teal;
  ctx.shadowBlur = 12 * power;
  ctx.fillStyle = P.teal;
  ctx.beginPath();
  ctx.arc(x + look * 5, y - 1, 3.6, 0, 7);
  ctx.fill();
  ctx.restore();
}

export function drawSpark(v: View, s: Spark): void {
  const { ctx } = v;
  const x = sx(v, s.x);
  const y = s.y * TS;
  if (s.carrying) drawCell(v, s.x, s.y + 0.7);
  ctx.fillStyle = P.out;
  ctx.fillRect(x - 1.5, y - 20, 3, 8);
  // Blurred rotor
  ctx.fillStyle = 'rgba(220,226,236,.45)';
  ctx.beginPath();
  ctx.ellipse(x, y - 20, v.calm ? 20 : 18 + Math.sin(v.time * 60) * 4, 3.5, 0, 0, 7);
  ctx.fill();
  const excited = s.excitedT > 0;
  // Blinks fast when excited, slowly when calm.
  const blink = !v.calm && v.time % (excited ? 0.3 : 3.1) < 0.1;
  drawDroneBody(ctx, x, y, s.look, 1, blink);
  if (excited) {
    ctx.font = '700 24px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = P.teal;
    ctx.fillText('!', x, y - 30);
  } else if (s.singT > 0) {
    ctx.font = '700 24px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = P.amber;
    ctx.fillText('♪', x + 16, y - 26 - (v.calm ? 0 : Math.sin(v.time * 5) * 3));
  }
}

/** Spark's own battery, only while it matters. */
export function drawSparkCharge(v: View, s: Spark, units: number): void {
  const { ctx } = v;
  const x = sx(v, s.x);
  const y = s.y * TS - 58;
  const part = units / SCOUT.units;
  rr(ctx, x - 26, y, 52, 14, 5, '#20232a', '#4a5060', 2);
  if (part > 0) rr(ctx, x - 23, y + 3, Math.max(3, 46 * part), 8, 3, part > 0.25 ? P.teal : P.red);
}

/** The box on the wall that Spark can reach and Kip often cannot. */
export function drawSwitch(ctx: Ctx, x: number, g: number, on: boolean): void {
  rr(ctx, x + 12, g - 46, 36, 44, 5, '#565d6b', P.out, 3);
  ctx.strokeStyle = '#c9cdd6';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + 30, g - 22);
  ctx.lineTo(x + (on ? 42 : 18), g - 37);
  ctx.stroke();
  ctx.fillStyle = on ? P.teal : P.amber;
  ctx.beginPath();
  ctx.arc(x + 30, g - 11, 5, 0, 7);
  ctx.fill();
}

/** A grate that only something palm-sized fits through. */
export function drawGrateTile(ctx: Ctx, px: number, py: number): void {
  rr(ctx, px + 1, py + 1, TS - 2, TS - 2, 4, '#15171c', P.out, 3);
  ctx.fillStyle = '#7b8291';
  for (let i = 0; i < 4; i++) ctx.fillRect(px + 9 + i * 12.5, py + 5, 4, TS - 10);
  ctx.fillRect(px + 4, py + 5, TS - 8, 4);
  ctx.fillRect(px + 4, py + TS - 9, TS - 8, 4);
}

/** Steel plates that slide out over a gap. Folded in, only their rail shows. */
export function drawPlateTile(ctx: Ctx, px: number, py: number, out: boolean): void {
  if (!out) {
    ctx.fillStyle = 'rgba(160,168,184,.28)';
    ctx.fillRect(px + 8, py + 6, TS - 16, 4);
    return;
  }
  ctx.fillStyle = '#8b93a3';
  ctx.fillRect(px, py, TS + 1, 18);
  ctx.fillStyle = '#d2a546';
  ctx.fillRect(px + 6, py + 5, 14, 5);
  ctx.fillStyle = P.out;
  ctx.fillRect(px, py, TS + 1, 3);
  ctx.fillRect(px, py + 16, TS + 1, 3);
  ctx.fillRect(px, py, 2, 18);
}

/** Short electric arcs around something wet. */
export function drawZaps(v: View, x: number, y: number): void {
  const { ctx } = v;
  const beat = v.calm ? 0 : Math.floor(v.time * 9);
  if (!v.calm && beat % 3 === 2) return;
  const px = sx(v, x);
  const py = y * TS;
  ctx.strokeStyle = '#d8f6ff';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 3; i++) {
    const angle = beat * 2.4 + i * 2.1;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    ctx.beginPath();
    ctx.moveTo(px + dx * 26, py + dy * 26);
    ctx.lineTo(px + dx * 36 - dy * 7, py + dy * 36 + dx * 7);
    ctx.lineTo(px + dx * 42 + dy * 5, py + dy * 42 - dx * 5);
    ctx.lineTo(px + dx * 54, py + dy * 54);
    ctx.stroke();
  }
}
