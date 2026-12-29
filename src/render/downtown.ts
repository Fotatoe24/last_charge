import type { Obj } from '../entities/objects';
import { LABELS } from '../story/dialogue';
import { label, P, rr, sx, TS, type Ctx, type View } from './draw';
import { drawDroneBody } from './spark';

/** A floating battery cell. `y` is its middle. */
export function drawCell(v: View, tileX: number, tileY: number): void {
  const { ctx } = v;
  const x = sx(v, tileX);
  const y = tileY * TS + (v.calm ? 0 : Math.sin(v.time * 3 + tileX) * 6);
  ctx.save();
  ctx.shadowColor = P.teal;
  ctx.shadowBlur = 18;
  rr(ctx, x - 12, y - 20, 24, 40, 6, P.pack, P.out, 3);
  ctx.restore();
  rr(ctx, x - 6, y - 12, 12, 26, 3, P.teal);
}

export function drawHospitalDoor(ctx: Ctx, x: number, g: number): void {
  const left = x - 0.9 * TS;
  const top = g - 3.1 * TS;
  rr(ctx, left - 14, top - 58, 2.8 * TS + 28, 3.1 * TS + 58, 6, '#7e8a86', P.out, 3);
  rr(ctx, left + 10, top - 46, 2.8 * TS - 20, 36, 4, '#d9dcd6', P.out, 2);
  ctx.fillStyle = '#b0443c';
  ctx.fillRect(left + 20, top - 32, 20, 7);
  ctx.fillRect(left + 26.5, top - 38.5, 7, 20);
  ctx.font = '700 18px "Chakra Petch", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(LABELS.hospital, left + 48, top - 22);
  for (const side of [0, 1]) {
    const dx = left + side * 1.4 * TS;
    rr(ctx, dx, top, 1.4 * TS, 3.1 * TS, 3, '#56635f', P.out, 3);
    rr(ctx, dx + 16, top + 18, 1.4 * TS - 32, 1.1 * TS, 4, '#2b3432', P.out, 2);
  }
  rr(ctx, x + 0.25 * TS, g - 1.75 * TS, 30, 36, 2, '#e6e2d6', P.out, 2);
  ctx.fillStyle = '#8a8675';
  for (let i = 0; i < 3; i++) ctx.fillRect(x + 0.25 * TS + 6, g - 1.75 * TS + 9 + i * 8, 18, 3);
}

/** The scout drone hanging in torn wires between two poles. */
export function drawStuckSpark(v: View, o: Obj): void {
  const { ctx } = v;
  const x = sx(v, o.x + 0.5);
  const g = o.floor * TS;
  ctx.fillStyle = '#59645f';
  ctx.fillRect(x - 74, g - 2.6 * TS, 8, 2.6 * TS);
  ctx.fillRect(x + 66, g - 2.6 * TS, 8, 2.6 * TS);
  const taken = o.done && !o.left;
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 3;
  for (const sag of taken ? [70, 95] : [95, 112, 124]) {
    ctx.beginPath();
    ctx.moveTo(x - 70, g - 2.5 * TS);
    ctx.quadraticCurveTo(x, g - 2.5 * TS + sag * 1.5, x + 70, g - 2.5 * TS);
    ctx.stroke();
  }
  if (taken) return;
  const tremble = v.calm || o.left ? 0 : Math.sin(v.time * 40) * (v.time % 3 < 0.4 ? 1.5 : 0);
  drawDroneBody(ctx, x + tremble, g - 1.1 * TS, -1, o.left ? 0.1 : 0.35, !v.calm && v.time % 2.4 < 0.25);
}

/** A shop window with a delivery robot frozen in mid-flight behind the broken glass. */
export function drawDeliveryShop(v: View, o: Obj): void {
  const { ctx } = v;
  const x = sx(v, o.x + 0.5);
  const g = o.floor * TS;
  const left = x - 2.2 * TS;
  rr(ctx, left - 12, g - 4.7 * TS, 4.4 * TS + 24, 4.7 * TS, 6, '#6e6a5c', P.out, 3);
  rr(ctx, left + 6, g - 4.5 * TS, 4.4 * TS - 12, 40, 4, '#3b5a66', P.out, 2);
  ctx.font = '700 22px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e0ddd0';
  ctx.fillText(LABELS.shop, x, g - 4.5 * TS + 28);
  rr(ctx, left, g - 3.7 * TS, 4.4 * TS, 3.4 * TS, 4, '#232b2c', P.out, 3);

  // The robot: rounded cargo body, one eye, folded arms round a parcel.
  const y = g - 1.75 * TS;
  if (!o.done) {
    ctx.save();
    ctx.shadowColor = P.amber;
    ctx.shadowBlur = v.calm ? 14 : 14 + Math.sin(v.time * 3) * 6;
    for (const side of [-1, 1]) rr(ctx, x + side * 40 - 9, y - 6, 18, 40, 6, '#c08a3e', P.out, 3);
    ctx.restore();
    ctx.fillStyle = '#e8c07a';
    for (const side of [-1, 1]) ctx.fillRect(x + side * 40 - 5, y + 24, 10, 6);
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.08);
  rr(ctx, -32, -44, 64, 74, 20, '#8f9a93', P.out, 3);
  rr(ctx, -20, -34, 40, 24, 9, '#181a1f');
  ctx.fillStyle = '#4a5250';
  ctx.beginPath();
  ctx.arc(2, -22, 5, 0, 7);
  ctx.fill();
  rr(ctx, -20, 0, 40, 26, 3, P.box, P.out, 2);
  ctx.fillStyle = '#c4aa78';
  ctx.fillRect(-3, 1, 6, 24);
  ctx.restore();

  // Broken glass
  ctx.fillStyle = 'rgba(170,200,200,.16)';
  ctx.beginPath();
  ctx.moveTo(left + 4, g - 3.6 * TS);
  ctx.lineTo(left + 90, g - 3.6 * TS);
  ctx.lineTo(left + 30, g - 2.2 * TS);
  ctx.lineTo(left + 52, g - 1.6 * TS);
  ctx.lineTo(left + 4, g - 0.4 * TS);
  ctx.fill();
}

export function drawRoadSign(ctx: Ctx, x: number, g: number, text: string): void {
  ctx.fillStyle = '#59645f';
  ctx.fillRect(x + 0.4 * TS, g - 3 * TS, 9, 3 * TS);
  ctx.fillRect(x + 2.1 * TS, g - 3 * TS, 9, 3 * TS);
  rr(ctx, x - 0.2 * TS, g - 3.7 * TS, 3.1 * TS, 1.3 * TS, 8, '#3f6a58', P.out, 3);
  ctx.strokeStyle = '#d6dcd2';
  ctx.lineWidth = 3;
  ctx.strokeRect(x - 0.2 * TS + 8, g - 3.7 * TS + 8, 3.1 * TS - 16, 1.3 * TS - 16);
  label(ctx, text, x + 1.35 * TS, g - 2.95 * TS);
}
