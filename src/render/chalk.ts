import type { TextId } from '../story/dialogue';
import { P, rr, TS, type Ctx } from './draw';

/** Lines of one drawing. The space is about 160 wide and 90 high; 84 is the ground. */
type Sketch = (ctx: Ctx) => void;

const line = (ctx: Ctx, ...points: number[]) => {
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
};
const circle = (ctx: Ctx, x: number, y: number, r: number) => {
  ctx.moveTo(x + r, y);
  ctx.arc(x, y, r, 0, 7);
};
function girl(ctx: Ctx, x: number, y: number): void {
  circle(ctx, x, y - 66, 14);
  line(ctx, x, y - 52, x - 16, y - 18, x + 16, y - 18, x, y - 52);
  line(ctx, x - 7, y - 18, x - 7, y);
  line(ctx, x + 7, y - 18, x + 7, y);
  line(ctx, x + 5, y - 40, x + 28, y - 34);
}
function pip(ctx: Ctx, x: number, y: number): void {
  circle(ctx, x, y - 24, 24);
  circle(ctx, x - 8, y - 28, 3);
  circle(ctx, x + 8, y - 28, 3);
  line(ctx, x, y - 48, x, y - 60);
}
const arrow = (ctx: Ctx, x: number, y: number) => {
  line(ctx, x, y, x + 50, y);
  line(ctx, x + 34, y - 14, x + 52, y, x + 34, y + 14);
};

/** Every place on the road where Nell drew Pip. */
const SKETCHES: Partial<Record<TextId, Sketch>> = {
  metro_chalk(ctx) {
    girl(ctx, 0, 84);
    pip(ctx, 54, 82);
    arrow(ctx, 96, 40);
  },
  highway_chalk(ctx) {
    line(ctx, -14, 66, -14, 44, 122, 44, 122, 66, -14, 66);
    line(ctx, 8, 44, 22, 6, 96, 6, 108, 44);
    circle(ctx, 16, 72, 11);
    circle(ctx, 92, 72, 11);
    circle(ctx, 40, 28, 10);
    circle(ctx, 78, 28, 13);
    circle(ctx, 74, 26, 2);
    circle(ctx, 83, 26, 2);
  },
  dam_chalk(ctx) {
    pip(ctx, 56, 84);
    ctx.moveTo(14, 20);
    ctx.arc(56, 20, 42, Math.PI, 0);
    line(ctx, 14, 20, 98, 20);
    line(ctx, 88, 20, 88, 62);
    for (const [x, y] of [
      [-6, 4],
      [2, 40],
      [112, 8],
      [118, 46],
      [-10, 66],
    ])
      line(ctx, x, y, x - 5, y + 14);
  },
  relay_chalk(ctx) {
    ctx.moveTo(0, 84);
    ctx.quadraticCurveTo(50, -12, 104, 84);
    line(ctx, 0, 84, 104, 84);
    for (const x of [34, 42, 60, 70]) circle(ctx, x, 62, 2.5);
    line(ctx, 124, -8, 108, 22, 122, 22, 106, 52);
  },
  pass_chalk(ctx) {
    pip(ctx, 50, 84);
    circle(ctx, 50, -6, 10);
    line(ctx, 50, 4, 38, 30, 62, 30, 50, 4);
    line(ctx, 52, 12, 74, 4);
    for (const [x, y] of [
      [0, 10],
      [104, 14],
      [8, 56],
      [110, 60],
    ]) {
      line(ctx, x - 7, y, x + 7, y);
      line(ctx, x, y - 7, x, y + 7);
    }
  },
  halden_chalk(ctx) {
    line(ctx, 10, 84, 10, 40, 130, 40, 130, 84, 10, 84);
    for (let x = 30; x < 130; x += 20) line(ctx, x, 46, x, 78);
    ctx.save();
    ctx.translate(46, 0);
    ctx.scale(0.6, 0.6);
    pip(ctx, 0, 64);
    ctx.restore();
    line(ctx, 106, 40, 106, 18);
    circle(ctx, 106, 9, 8);
    for (const [dx, dy] of [
      [-20, -4],
      [20, -4],
      [0, -20],
    ])
      line(ctx, 106 + dx * 0.7, 9 + dy * 0.7, 106 + dx, 9 + dy);
  },
};

/** Nell's chalk drawing. Outdoors it is on a slab of its own; `slab` is its colour. */
export function drawChalk(ctx: Ctx, x: number, g: number, id: TextId, slab: string | null): void {
  if (slab) rr(ctx, x - 0.65 * TS, g - 2.45 * TS, 3.4 * TS, 2.45 * TS, 7, slab, P.out, 3);
  ctx.save();
  ctx.translate(x, g - (slab ? 1.85 : 2.6) * TS);
  ctx.strokeStyle = 'rgba(240,236,220,.85)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  SKETCHES[id]?.(ctx);
  ctx.stroke();
  ctx.restore();
}
