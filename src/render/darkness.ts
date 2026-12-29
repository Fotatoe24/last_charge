import { LIGHT } from '../core/tuning';
import type { Kip } from '../entities/kip';
import { fraction } from '../systems/battery';
import { H, sx, TS, W, type View } from './draw';

export function drawDarkness(v: View, k: Kip): void {
  const { ctx } = v;
  const r = (LIGHT.base + LIGHT.perCharge * fraction(k)) * TS;
  const cx = sx(v, k.x + 0.5),
    cy = (k.y + 0.6) * TS;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
  ctx.fillStyle = 'rgba(5,6,9,0.94)';
  ctx.fill('evenodd');
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2, true);
  ctx.fillStyle = 'rgba(5,6,9,0.45)';
  ctx.fill('evenodd');
  ctx.restore();
}
