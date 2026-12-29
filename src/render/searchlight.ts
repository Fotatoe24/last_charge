import { SEARCH } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { beamAngle, lampOf, rayLength, type Search } from '../systems/searchlight';
import { P, rr, sx, TS, type Ctx, type View } from './draw';

const RAYS = 12;
const MAX = 30;
const findRook = (game: Game) => game.objs.find((o) => o.kind === 'rook' && !o.done);

/** The light on its way through the tunnel. Crates throw real shadows. */
export function beamShape(v: View, game: Game): Path2D | null {
  const rook = findRook(game);
  const angle = beamAngle(game.visit.search);
  if (!rook || angle === null || rook.x - game.kip.x > SEARCH.wakes) return null;
  const lamp = lampOf(rook);
  const path = new Path2D();
  path.moveTo(sx(v, lamp.x), lamp.y * TS);
  for (let i = 0; i <= RAYS; i++) {
    const a = angle + SEARCH.half * ((i / RAYS) * 2 - 1);
    const r = rayLength(game.world, lamp, a, MAX);
    path.lineTo(sx(v, lamp.x - Math.cos(a) * r), (lamp.y + Math.sin(a) * r) * TS);
  }
  path.closePath();
  return path;
}

/** Drawn over the darkness: the beam, the lamp and the claw. */
export function drawSearchlight(v: View, game: Game): void {
  const rook = findRook(game);
  if (!rook) return;
  const { ctx } = v;
  const { search } = game.visit;
  const lamp = lampOf(rook);
  const [x, y] = [sx(v, lamp.x), lamp.y * TS];
  const beam = beamShape(v, game);
  if (beam) {
    ctx.fillStyle = 'rgba(255,190,110,.2)';
    ctx.fill(beam);
  }
  const waking = beam ? 1 : Math.max(0, 1 - (SEARCH.away - search.t) / SEARCH.warn);
  ctx.save();
  ctx.shadowColor = '#ff9a3c';
  ctx.shadowBlur = 10 + 26 * waking;
  rr(ctx, x - 9, y - 9, 18, 18, 9, waking > 0 ? '#ffd9a0' : '#8a5a34');
  ctx.restore();
  if (search.claw) {
    const out = Math.min(1, search.claw.t / SEARCH.clawTime);
    const tx = x + (sx(v, search.claw.x + 0.5) - x) * out;
    const ty = y + (search.claw.y * TS - y) * out;
    drawClaw(ctx, x, y, tx, ty);
  }
}

function drawClaw(ctx: Ctx, x: number, y: number, tx: number, ty: number): void {
  for (const [color, width] of [
    [P.out, 13],
    ['#8d96a3', 7],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(tx, ty);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(tx, ty);
  ctx.rotate(Math.atan2(ty - y, tx - x));
  for (const bend of [-1, 1]) {
    ctx.save();
    ctx.rotate(bend * 0.6);
    rr(ctx, 0, -6, 40, 12, 5, '#5e6670', P.out, 3);
    ctx.restore();
  }
  rr(ctx, -12, -13, 24, 26, 7, '#a86f45', P.out, 3);
  ctx.restore();
}

/** The mast on Rook's back, bent by the fallen ceiling, with the lamp on top. */
export function drawMast(v: View, rook: Obj, search: Search): void {
  const { ctx } = v;
  const lamp = lampOf(rook);
  const [x, y] = [sx(v, lamp.x), lamp.y * TS];
  for (const [color, width] of [
    [P.out, 20],
    ['#6b4a36', 13],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(sx(v, rook.x - 0.4), (rook.floor - 3) * TS);
    ctx.lineTo(sx(v, rook.x - 0.9), (rook.floor - 4.8) * TS);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(x, y);
  // Turned away, it looks up at the ceiling.
  ctx.rotate(-(beamAngle(search) ?? -0.9));
  rr(ctx, -28, -20, 48, 40, 9, '#4b4541', P.out, 4);
  ctx.restore();
}
