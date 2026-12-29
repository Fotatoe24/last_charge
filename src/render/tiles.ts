import { isSolid, type World } from '../world/world';
import { P, ROWS, rr, sx, TS, W, type View } from './draw';

export function drawTiles(v: View, world: World): void {
  const { ctx } = v;
  const x0 = Math.floor(v.cam) - 1,
    x1 = x0 + Math.ceil(W / TS) + 2;
  for (let x = x0; x <= x1; x++) {
    if (x < 0) continue;
    for (let y = 0; y < ROWS; y++) {
      const c = world.get(x, y);
      if (c === '.') continue;
      const px = sx(v, x),
        py = y * TS;
      if (c === '#') {
        const topOpen = y > 0 && !isSolid(world, x, y - 1) && world.get(x, y - 1) !== '#';
        ctx.fillStyle = P.fill;
        ctx.fillRect(px, py, TS + 1, TS + 1);
        if (!world.outdoor && y === 0) {
          ctx.fillStyle = '#353944';
          ctx.fillRect(px, py, TS + 1, TS + 1);
          ctx.fillStyle = P.out;
          ctx.fillRect(px, py + TS - 4, TS + 1, 4);
          continue;
        }
        if (topOpen || (y === 10 && world.get(x, 9) === '.')) {
          ctx.fillStyle = P.top;
          ctx.fillRect(px, py, TS + 1, 12);
          ctx.fillStyle = P.topHi;
          ctx.fillRect(px, py, TS + 1, 3);
          ctx.fillStyle = P.out;
          ctx.fillRect(px, py + 12, TS + 1, 3);
        }
        ctx.fillStyle = P.seam;
        ctx.fillRect(px, py + TS / 2, TS + 1, 2);
        if ((x + y) % 2) ctx.fillRect(px + TS / 2, py + TS / 2, 2, TS / 2);
        if (!isSolid(world, x - 1, y)) {
          ctx.fillStyle = P.out;
          ctx.fillRect(px, py, 3, TS + 1);
        }
        if (!isSolid(world, x + 1, y)) {
          ctx.fillStyle = P.out;
          ctx.fillRect(px + TS - 3, py, 3, TS + 1);
        }
      } else if (c === '=') {
        ctx.fillStyle = P.metal;
        ctx.fillRect(px, py, TS + 1, 14);
        ctx.strokeStyle = '#6b7180';
        ctx.lineWidth = 2;
        for (let i = -10; i < TS; i += 10) {
          ctx.beginPath();
          ctx.moveTo(px + i, py + 2);
          ctx.lineTo(px + i + 10, py + 12);
          ctx.stroke();
        }
        ctx.fillStyle = P.out;
        ctx.fillRect(px, py + 13, TS + 1, 3);
        if (x % 2 === 0) {
          ctx.fillStyle = '#5c6270';
          ctx.fillRect(px + 22, py + 16, 8, TS * 1.6);
        }
      } else if (c === 'b') {
        rr(ctx, px + 2, py + 2, TS - 4, TS - 2, 5, P.box, P.out, 3);
        ctx.fillStyle = '#c4aa78';
        ctx.fillRect(px + TS / 2 - 5, py + 3, 10, TS - 4);
      } else if (c === 'd') {
        rr(ctx, px + 2, py + 4, TS - 4, TS - 4, 5, '#606878', P.out, 3);
        ctx.fillStyle = '#76808f';
        ctx.fillRect(px + 3, py + 5, TS - 6, 9);
        rr(ctx, px + 10, py + 22, TS - 20, 14, 3, '#525a68');
        rr(ctx, px + 10, py + 40, TS - 20, 14, 3, '#525a68');
      }
    }
  }
}
