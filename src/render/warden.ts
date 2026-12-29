import { WARDEN } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { LABELS } from '../story/dialogue';
import { findWarden, scannerAt } from '../systems/warden';
import { isSolid } from '../world/world';
import { label, P, rr, sx, TS, W, type Ctx, type View } from './draw';

const RAIL = 1.35; // row of the rail, just under the ceiling
const LENS = 2.75;
const STRIPS = 8;

/** The rail, the bunk curtains and the robot itself, behind Kip. */
export function drawWarden(v: View, game: Game, o: Obj): void {
  const { ctx } = v;
  const south = o.x - WARDEN.rail;
  const [left, right] = [sx(v, south - 1.2), sx(v, o.x + 1.4)];
  if (right < -200 || left > W + 200) return;
  rr(ctx, left, RAIL * TS - 7, right - left, 14, 3, '#596771', P.out, 3);
  for (let x = south; x <= o.x; x += 4) rr(ctx, sx(v, x) - 6, TS, 12, RAIL * TS - TS, 2, '#48525b', P.out, 2);
  // The corridor it guards, taped off on the floor
  for (const x of [south - 0.4, o.x + 0.6]) {
    ctx.fillStyle = '#d2a546';
    for (let i = 0; i < 3; i++) ctx.fillRect(sx(v, x) + i * 18, o.floor * TS + 3, 10, 7);
  }
  drawScreens(v, game, south, o);

  const { wardenMethod } = game.save.flags;
  const down = o.done && wardenMethod === 'thruster';
  const at = o.done ? o.x : scannerAt(o, game.visit.scan.t);
  const x = sx(v, at);
  const y = RAIL * TS;
  const sag = down ? 26 : 0;
  const eye =
    game.visit.scan.blind > 0
      ? '#f4f6f8'
      : !o.done
        ? P.red
        : wardenMethod === 'trick'
          ? P.teal
          : down
            ? '#2a2d33'
            : '#8a5a34';
  // Wheels on the rail, neck, a wide white head and folded arms
  for (const dx of [-24, 24]) rr(ctx, x + dx - 9, y - 12, 18, 18, 9, '#48525b', P.out, 3);
  rr(ctx, x - 8, y + 4, 16, 26 + sag, 3, '#596771', P.out, 3);
  ctx.save();
  ctx.translate(x, y + 26 + sag);
  if (down) ctx.rotate(0.16);
  for (const side of [-1, 1]) {
    rr(ctx, side * 50 - 8, 8, 16, 44, 7, '#c3ccd2', P.out, 3);
    rr(ctx, side * 50 - 11, 46, 22, 14, 5, '#596771', P.out, 3);
  }
  rr(ctx, -46, 0, 92, 50, 14, '#e4e9ec', P.out, 4);
  ctx.fillStyle = '#b0443c';
  ctx.fillRect(-42, 13, 84, 8);
  rr(ctx, -20, 36, 40, 24, 9, '#181a1f', P.out, 3);
  ctx.save();
  ctx.shadowColor = eye;
  ctx.shadowBlur = down ? 0 : 16;
  rr(ctx, -10, 45, 20, 10, 5, eye);
  ctx.restore();
  ctx.restore();
}

/** Curtains hang from the bunk frames, so it is clear where the light cannot reach. */
function drawScreens(v: View, game: Game, south: number, o: Obj): void {
  const { ctx } = v;
  const { world } = game;
  for (let x = Math.ceil(south); x < o.x; x++) {
    if (world.get(x, 7) !== '=') continue;
    const px = sx(v, x);
    const top = 7 * TS + 16;
    const first = world.get(x - 1, 7) !== '=';
    const last = world.get(x + 1, 7) !== '=';
    ctx.fillStyle = 'rgba(58,82,98,.5)'; // the shade under it
    ctx.fillRect(px, top, TS + 1, o.floor * TS - top);
    if (!first && !last) continue;
    const edge = first ? px : px + TS - 26;
    rr(ctx, edge, top, 26, 2.4 * TS, 4, '#7fa3a0', P.out, 3);
    ctx.fillStyle = '#6a8d8a';
    ctx.fillRect(edge + 8, top + 4, 4, 2.4 * TS - 8);
    ctx.fillRect(edge + 17, top + 4, 4, 2.4 * TS - 8);
  }
}

/** The light, in front of Kip. Whatever is in its way throws a real shadow. */
export function drawWardenLight(v: View, game: Game): void {
  const o = findWarden(game);
  if (!o || o.done || game.visit.scan.blind > 0) return;
  const { ctx } = v;
  const at = scannerAt(o, game.visit.scan.t);
  const x = sx(v, at);
  if (x < -100 || x > W + 100) return;
  ctx.fillStyle = 'rgba(255,90,78,.3)';
  const wide = (WARDEN.half * 2) / STRIPS;
  for (let i = 0; i < STRIPS; i++) {
    const tile = at - WARDEN.half + (i + 0.5) * wide;
    let row = 2;
    while (row < o.floor && !isSolid(game.world, Math.floor(tile), row)) row++;
    const [a, b] = [i / STRIPS - 0.5, (i + 1) / STRIPS - 0.5];
    const full = WARDEN.half * 2 * TS;
    const spread = (row - LENS) / (o.floor - LENS);
    const width = 20 + (full - 20) * spread;
    ctx.beginPath();
    ctx.moveTo(x + a * 20, LENS * TS);
    ctx.lineTo(x + b * 20, LENS * TS);
    ctx.lineTo(x + b * width, row * TS);
    ctx.lineTo(x + a * width, row * TS);
    ctx.fill();
    ctx.fillRect(x + a * width, row * TS - 4, (b - a) * width, 4);
  }
}

export function drawDock(ctx: Ctx, x: number, g: number, used: boolean, open: boolean): void {
  rr(ctx, x - 4, g - 1.9 * TS, 68, 1.9 * TS, 6, '#dfe5e8', P.out, 3);
  ctx.fillStyle = '#b0443c';
  ctx.fillRect(x, g - 1.7 * TS, 60, 7);
  rr(ctx, x + 12, g - 1.4 * TS, 36, 44, 5, '#20232a', P.out, 3);
  if (used) rr(ctx, x + 19, g - 1.32 * TS, 22, 34, 4, P.kip, P.out, 2);
  ctx.fillStyle = used ? '#3a3f48' : open ? P.amber : '#3a3f48';
  ctx.fillRect(x + 20, g - 0.5 * TS, 20, 7);
}

export function drawQuarantineSign(ctx: Ctx, x: number, g: number): void {
  rr(ctx, x + 26, g - 1.5 * TS, 8, 1.5 * TS, 2, '#596771', P.out, 2);
  rr(ctx, x - 32, g - 2.9 * TS, 124, 1.5 * TS, 6, '#f1efe6', P.out, 3);
  ctx.fillStyle = '#b0443c';
  ctx.fillRect(x - 29, g - 2.85 * TS, 118, 30);
  ctx.fillStyle = '#f1efe6';
  ctx.font = '700 15px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(LABELS.quarantine, x + 30, g - 2.85 * TS + 21);
  ctx.fillStyle = '#7c7a70';
  for (let i = 0; i < 4; i++) ctx.fillRect(x - 18, g - 2.2 * TS + i * 11, 96 - ((i * 23) % 40), 4);
}

/** The weather, on the wall of the radio room. */
export function drawDisplay(v: View, x: number, g: number): void {
  const { ctx } = v;
  rr(ctx, x - 50, g - 3.5 * TS, 160, 1.9 * TS, 8, '#48525b', P.out, 3);
  rr(ctx, x - 42, g - 3.37 * TS, 144, 1.63 * TS, 5, '#141820', P.out, 2);
  ctx.strokeStyle = P.amber;
  ctx.lineWidth = 3;
  const turn = v.calm ? 0.4 : v.time * 0.6;
  for (let arm = 0; arm < 3; arm++) {
    ctx.beginPath();
    for (let i = 0; i < 14; i++) {
      const a = turn + (arm * Math.PI * 2) / 3 + i * 0.22;
      ctx.lineTo(x + 30 + Math.cos(a) * (5 + i * 2.2), g - 2.75 * TS + Math.sin(a) * (4 + i * 1.7));
    }
    ctx.stroke();
  }
  if (v.calm || v.time % 1.6 < 1.1) label(ctx, LABELS.storm, x + 0.5 * TS, g - 3.8 * TS);
}
