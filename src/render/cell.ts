import { P, rr, sx, TS, type View } from './draw';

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
