import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { isFalseWall } from '../world/world';
import { H, P, ROWS, sx, TS, W, type View } from './draw';

/** What the scanner marks: half width and height of the outline in tiles. */
const PARTS: Partial<Record<Obj['kind'], readonly [half: number, height: number]>> = {
  cell: [0.5, 1.1],
  upgrade: [1.3, 2.2],
  vent: [0.8, 1.2],
  sealed: [1, 3.1],
  cleaner: [1.5, 1.4],
  crew: [1.7, 2],
  walker: [0.9, 2],
  worker: [0.9, 2],
  radioWalker: [0.9, 2.6],
  rook: [3.2, 4.6],
  lock: [0.7, 2],
  lure: [0.8, 5],
  relay: [1, 3],
  fuse: [0.6, 1.2],
  part: [0.8, 1.3],
  junction: [0.8, 1.6],
  lever: [0.7, 3.6],
  spark: [0.6, 1.6],
};

/** The scanner overlay: outlines of false walls, hidden rooms and useful parts. */
export function drawScan(v: View, game: Game): void {
  const { ctx } = v;
  const { world } = game;
  ctx.save();
  ctx.fillStyle = 'rgba(80,226,200,.06)';
  ctx.fillRect(0, 0, W, H);
  if (!v.calm) ctx.fillRect(((v.time * 0.5) % 1) * (W + 200) - 200, 0, 90, H);

  ctx.strokeStyle = P.teal;
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  ctx.lineDashOffset = v.calm ? 0 : -v.time * 20;
  ctx.beginPath();
  const x0 = Math.max(0, Math.floor(v.cam) - 1);
  for (let x = x0; x <= x0 + W / TS + 3; x++) {
    for (let y = 0; y < ROWS; y++) {
      if (!isFalseWall(world, x, y)) continue;
      const px = sx(v, x);
      const py = y * TS;
      if (!isFalseWall(world, x - 1, y)) line(v, px, py, px, py + TS);
      if (!isFalseWall(world, x + 1, y)) line(v, px + TS, py, px + TS, py + TS);
      if (!isFalseWall(world, x, y - 1)) line(v, px, py, px + TS, py);
      if (!isFalseWall(world, x, y + 1)) line(v, px, py + TS, px + TS, py + TS);
    }
  }
  ctx.stroke();

  for (const o of game.objs) {
    const size = PARTS[o.kind];
    if (!size || o.done || (o.kind === 'vent' && game.save.upgrades.syncLink)) continue;
    const [half, height] = size;
    const x = sx(v, o.x + 0.5);
    if (x < -200 || x > W + 200) continue;
    ctx.strokeRect(x - half * TS, (o.floor - height) * TS, half * 2 * TS, height * TS);
  }
  ctx.restore();
}

function line({ ctx }: View, x1: number, y1: number, x2: number, y2: number): void {
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
}
