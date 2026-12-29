import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { drawingsFound, isShelterLit } from '../systems/shelter';
import { hasSeedling } from '../systems/workers';
import { P, rr, sx, TS, type Ctx, type View } from './draw';
import { drawSeedling } from './workers';

/** A maintenance shelter: a steel cabin, open to the front. It fills up as the journey goes on. */
export function drawShelter(v: View, game: Game, o: Obj): void {
  const { ctx } = v;
  const t = TS;
  const lit = isShelterLit(game, o);
  ctx.save();
  ctx.translate(sx(v, o.x + 0.5), o.floor * t);
  rr(ctx, -1.4 * t, -2.75 * t, 2.8 * t, 2.75 * t, 8, '#565d6b', P.out);
  rr(ctx, -1.24 * t, -2.45 * t, 2.48 * t, 2.45 * t, 4, lit ? '#6b5a45' : '#191b21', P.out);
  // the shutter, rolled up
  ctx.fillStyle = '#7b8392';
  for (let i = 0; i < 3; i++) ctx.fillRect(-1.24 * t, (-2.68 + i * 0.08) * t, 2.48 * t, 0.045 * t);
  if (lit) {
    ctx.fillStyle = 'rgba(255,214,140,.16)';
    ctx.beginPath();
    ctx.moveTo(0.72 * t, -2.2 * t);
    ctx.lineTo(1.22 * t, 0);
    ctx.lineTo(-0.3 * t, 0);
    ctx.lineTo(0.5 * t, -2.2 * t);
    ctx.fill();
  }
  // lamp
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0.6 * t, -2.45 * t);
  ctx.lineTo(0.6 * t, -2.25 * t);
  ctx.stroke();
  rr(ctx, 0.38 * t, -2.27 * t, 0.44 * t, 0.14 * t, 4, lit ? '#ffd68c' : '#3a3f48', P.out, 2);
  drawBench(ctx, lit);
  if (lit) {
    drawPinned(ctx, drawingsFound(game.save));
    if (hasSeedling(game)) {
      ctx.save();
      ctx.translate(0.62 * t, -0.86 * t);
      ctx.scale(0.8, 0.8);
      drawSeedling(ctx, 0, 0);
      ctx.restore();
    }
    if (game.save.flags.sharedDrone) {
      // Spark's corner: a cushion, and a small ring to land on
      rr(ctx, -1.16 * t, -0.2 * t, 0.62 * t, 0.2 * t, 9, '#a4573f', P.out, 2);
      ctx.strokeStyle = P.teal;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-0.85 * t, -0.27 * t, 0.17 * t, 0.05 * t, 0, 0, 7);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** The workbench with the radio on it. */
function drawBench(ctx: Ctx, lit: boolean): void {
  const t = TS;
  ctx.fillStyle = P.out;
  ctx.fillRect(-0.3 * t, -0.8 * t, 0.08 * t, 0.8 * t);
  ctx.fillRect(1 * t, -0.8 * t, 0.08 * t, 0.8 * t);
  rr(ctx, -0.42 * t, -0.86 * t, 1.58 * t, 0.14 * t, 3, lit ? '#8a6a46' : '#30333b', P.out, 2);
  rr(ctx, -0.3 * t, -1.32 * t, 0.66 * t, 0.46 * t, 5, lit ? '#4a5060' : '#262930', P.out, 2);
  rr(ctx, -0.23 * t, -1.25 * t, 0.34 * t, 0.2 * t, 2, lit ? P.teal : '#1b1e24');
  ctx.fillStyle = lit ? P.amber : '#1b1e24';
  ctx.beginPath();
  ctx.arc(0.23 * t, -1.14 * t, 0.06 * t, 0, 7);
  ctx.fill();
}

/** Nell's drawings on the back wall, one sheet for each that Kip has found. */
function drawPinned(ctx: Ctx, count: number): void {
  const t = TS;
  for (let i = 0; i < count; i++) {
    const x = (-1.1 + (i % 3) * 0.42) * t;
    const y = (-2.26 + Math.floor(i / 3) * 0.42) * t;
    ctx.fillStyle = '#e6e2d6';
    ctx.fillRect(x, y, 0.33 * t, 0.33 * t);
    ctx.strokeStyle = ['#c9574a', '#4a7fb0', '#5d9a5a'][i % 3];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 0.11 * t, y + 0.13 * t, 0.055 * t, 0, 7);
    ctx.moveTo(x + 0.3 * t, y + 0.25 * t);
    ctx.arc(x + 0.24 * t, y + 0.21 * t, 0.06 * t, 0.5, 7);
    ctx.stroke();
  }
}
