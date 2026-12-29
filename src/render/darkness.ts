import { LIGHT } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { fraction } from '../systems/battery';
import { H, sx, TS, W, type Ctx, type View } from './draw';

/** Glow of objects that shine through the dark: height above their floor, radius (tiles), strength. */
const GLOWS: Partial<Record<Obj['kind'], [up: number, radius: number, strength: number]>> = {
  charger: [1.4, 2.6, 0.95],
  exit: [1.7, 2.2, 0.6],
  log: [2.8, 1.5, 0.65],
  terminal: [2.8, 1.5, 0.65],
};
const SCALE = 0.5; // the overlay is blurry anyway, so half size is enough
const SPOT = 256;

let layer: Ctx | null = null;
let spot: HTMLCanvasElement | null = null;

function canvas(width: number, height: number): Ctx {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  return c.getContext('2d')!;
}

/** A round, soft-edged brush, drawn once and then scaled for every light. */
function makeSpot(): HTMLCanvasElement {
  const c = canvas(SPOT, SPOT);
  const g = c.createRadialGradient(SPOT / 2, SPOT / 2, 0, SPOT / 2, SPOT / 2, SPOT / 2);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(0.55, 'rgba(0,0,0,.95)');
  g.addColorStop(0.8, 'rgba(0,0,0,.5)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, SPOT, SPOT);
  return c.canvas;
}

/** Near-black over everything, with soft holes around Kip and around things that glow. */
export function drawDarkness(v: View, game: Game): void {
  layer ??= canvas(W * SCALE, H * SCALE);
  spot ??= makeSpot();
  const { kip } = game;

  layer.globalCompositeOperation = 'source-over';
  layer.globalAlpha = 1;
  layer.clearRect(0, 0, W * SCALE, H * SCALE);
  layer.fillStyle = 'rgba(5,6,9,.95)';
  layer.fillRect(0, 0, W * SCALE, H * SCALE);
  layer.globalCompositeOperation = 'destination-out';

  const radius =
    (LIGHT.base + LIGHT.perCharge * fraction(kip) + (game.spark ? LIGHT.spark : 0)) * LIGHT.softEdge;
  shine(v, kip.x + 0.5, kip.y + 0.6, radius * (1 - 0.6 * kip.slump), 1);
  if (game.spark) shine(v, game.spark.x, game.spark.y, 1.6, 0.9);
  for (const o of game.objs) {
    if (o.wet) continue;
    if (o.kind === 'cell' && !o.done) shine(v, o.x + 0.5, o.floor - 0.5, 1.4, 0.9);
    const glow = GLOWS[o.kind];
    if (glow) shine(v, o.x + (o.kind === 'exit' ? 1 : 0.5), o.floor - glow[0], glow[1], glow[2]);
    if (o.kind === 'sealed' && o.done) shine(v, o.x + 0.5, o.floor - 1.5, 2.4, 0.8);
  }
  v.ctx.drawImage(layer.canvas, 0, 0, W, H);
}

function shine(v: View, x: number, y: number, radius: number, strength: number): void {
  const px = sx(v, x);
  const r = radius * TS;
  if (px + r < 0 || px - r > W) return;
  layer!.globalAlpha = strength;
  layer!.drawImage(spot!, (px - r) * SCALE, (y * TS - r) * SCALE, r * 2 * SCALE, r * 2 * SCALE);
}
