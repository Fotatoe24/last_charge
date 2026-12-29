import { LIGHT, SCOUT, VESPER } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { isHeld } from '../systems/roof';
import { fraction } from '../systems/battery';
import { isShelterLit } from '../systems/shelter';
import { beamShape } from './searchlight';
import { H, sx, TS, W, type Ctx, type View } from './draw';

/** Glow of objects that shine through the dark: height above their floor, radius (tiles), strength. */
const GLOWS: Partial<Record<Obj['kind'], [up: number, radius: number, strength: number]>> = {
  charger: [1.4, 2.6, 0.95],
  exit: [1.7, 2.2, 0.6],
  log: [2.8, 1.5, 0.65],
  terminal: [2.8, 1.5, 0.65],
  part: [0.5, 1.3, 0.75],
  tripDoor: [1.7, 1.8, 0.5],
  generator: [1.5, 2.4, 0.6],
  junction: [1, 1.2, 0.6],
  lever: [3, 1.2, 0.6],
  doorPanel: [1.4, 1, 0.6],
  upgrade: [1.6, 2, 0.6],
  switch: [0.5, 1.1, 0.6],
  board: [1.7, 1.5, 0.7],
};
const SCALE = 0.5; // the overlay is blurry anyway, so half size is enough
const SPOT = 256;

let nightShade: CanvasGradient | null = null;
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

/** The sky stays lighter than the ground, so the stars are visible. Drawn once. */
function makeNightShade(ctx: Ctx): CanvasGradient {
  const g = ctx.createLinearGradient(0, 0, 0, H * SCALE);
  g.addColorStop(0, `rgba(5,6,14,${LIGHT.nightSky})`);
  g.addColorStop(0.3, `rgba(5,6,14,${LIGHT.nightSky})`);
  g.addColorStop(0.7, `rgba(5,6,14,${LIGHT.night})`);
  g.addColorStop(1, `rgba(5,6,14,${LIGHT.night})`);
  return g;
}

/** Near-black over everything, with soft holes around Kip and around things that glow. `amount` 0 to 1. */
export function drawDarkness(v: View, game: Game, amount: number): void {
  layer ??= canvas(W * SCALE, H * SCALE);
  spot ??= makeSpot();
  const { kip } = game;

  layer.globalCompositeOperation = 'source-over';
  layer.globalAlpha = 1;
  layer.clearRect(0, 0, W * SCALE, H * SCALE);
  nightShade ??= makeNightShade(layer);
  layer.fillStyle = game.world.night ? nightShade : 'rgba(5,6,9,.95)';
  layer.fillRect(0, 0, W * SCALE, H * SCALE);
  layer.globalCompositeOperation = 'destination-out';

  const radius =
    (LIGHT.base + LIGHT.perCharge * fraction(kip) + (game.spark && !game.visit.scouting ? LIGHT.spark : 0)) *
    LIGHT.softEdge;
  const dim = Math.max(kip.slump, game.visit.lastLight);
  shine(v, kip.x + 0.5, kip.y + 0.6, radius * (1 - 0.6 * dim), 1);
  if (game.spark && game.spark.away <= 0)
    shine(v, game.spark.x, game.spark.y, game.visit.scouting ? SCOUT.light : 1.6, 0.9);
  const { vesper } = game;
  if (vesper) shine(v, vesper.x + vesper.w / 2, vesper.y + 1.3, VESPER.light, 1);
  for (const o of game.objs) {
    if (o.wet || o.unpowered) continue;
    if (game.visit.lastLight > 0 && o.kind !== 'vesper') continue; // everything else goes out
    if (o.kind === 'cell' && !o.done) shine(v, o.x + 0.5, o.floor - 0.5, 1.4, 0.9);
    if (o.look === 'photos') shine(v, o.x + 0.5, o.floor - 1, 3.4, 0.85);
    if (o.kind === 'worker' && o.job === 'switch') shine(v, o.x + 0.5, o.floor - 1.8, 1.5, 0.7);
    // The Last Light: a visor, and the wave on the transmitter's screen
    if (o.kind === 'vesper' && !vesper) {
      shine(v, o.x + 0.6, o.floor - 2.6, 1.5, 0.9);
      shine(v, o.x + 2.9, o.floor - 3.3, 1.5, 0.45);
    }
    if (o.kind === 'shelter' && isShelterLit(game, o)) shine(v, o.x + 0.5, o.floor - 1.5, 2.6, 0.85);
    const glow = GLOWS[o.kind];
    if (glow) shine(v, o.x + (o.kind === 'exit' ? 1 : 0.5), o.floor - glow[0], glow[1], glow[2]);
    // Rook's lamp, high enough to show how big it is
    if (o.kind === 'rook' && !o.stripped && o.since > 100) {
      if (!o.done) shine(v, o.x - 1.8, o.floor - 2.3, 2.7, 0.8);
    } else if (o.kind === 'rook' && !o.stripped) {
      shine(v, o.x, o.floor - 3, 5, Math.max(0, 0.9 - o.since / 9));
    }
    // Rook under the roof, or the places where slabs come down
    if (o.kind === 'roof' && o.done) shine(v, o.x + 0.5, o.floor - 3, isHeld(game) ? 5 : 4.4, 0.75);
    if (o.kind === 'sealed' && o.done) shine(v, o.x + 0.5, o.floor - 1.5, 2.4, 0.8);
  }
  if (game.world.theme === 'metro') {
    const beam = beamShape(v, game);
    if (beam) {
      layer.globalAlpha = 0.6;
      layer.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      layer.fill(beam);
      layer.setTransform(1, 0, 0, 1, 0, 0);
    }
  }
  v.ctx.globalAlpha = amount;
  v.ctx.drawImage(layer.canvas, 0, 0, W, H);
  v.ctx.globalAlpha = 1;
}

function shine(v: View, x: number, y: number, radius: number, strength: number): void {
  const px = sx(v, x);
  const r = radius * TS;
  if (px + r < 0 || px - r > W) return;
  layer!.globalAlpha = strength;
  layer!.drawImage(spot!, (px - r) * SCALE, (y * TS - r) * SCALE, r * 2 * SCALE, r * 2 * SCALE);
}
