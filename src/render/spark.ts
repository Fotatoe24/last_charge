import type { Spark } from '../entities/spark';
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
  }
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
