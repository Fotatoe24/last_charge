import { rng } from '../core/rng';
import { LIGHTNING } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { conducts, humming, isGrounded, type Lightning } from '../systems/lightning';
import { H, P, ROWS, rr, sx, TS, W, type Ctx, type View } from './draw';
import { drawRookBody } from './metro';
import { drawZaps } from './spark';

const SPARK = '#d9ccff';
const STEEL = '#4b4563';
const TOWER = { left: 68, right: 113, mast: 96 }; // columns
const HILLS_WIDTH = 2400;

const { clouds, hills, drops } = (() => {
  const r = rng(77);
  return {
    clouds: Array.from({ length: 16 }, (_, i) => ({
      x: i * 150 + r() * 60,
      y: 20 + r() * 130,
      w: 150 + r() * 140,
    })),
    hills: Array.from({ length: 9 }, (_, i) => ({
      x: i * 270 + r() * 70,
      w: 420 + r() * 200,
      h: 90 + r() * 130,
    })),
    drops: Array.from({ length: 90 }, () => ({ x: r(), y: r(), depth: 0.5 + r() * 0.7 })),
  };
})();

/** Violet storm clouds over dark hills, with the frame of the relay tower in front of them. */
export function drawStormSky(v: View): void {
  const { ctx } = v;
  ctx.fillStyle = '#3f3857';
  ctx.fillRect(0, 330, W, H);
  ctx.fillStyle = '#2c2740';
  const drift = v.cam * TS * 0.06 + (v.calm ? 0 : v.time * 6);
  for (const c of clouds) {
    const x = ((((c.x - drift) % HILLS_WIDTH) + HILLS_WIDTH) % HILLS_WIDTH) - 300;
    ctx.beginPath();
    ctx.ellipse(x, c.y, c.w, 58, 0, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = '#2f2a42';
  const off = (v.cam * TS * 0.2) % HILLS_WIDTH;
  for (const h of hills)
    for (const x of [h.x - off, h.x - off + HILLS_WIDTH]) {
      if (x > W || x + h.w < 0) continue;
      ctx.beginPath();
      ctx.ellipse(x + h.w / 2, 640, h.w / 2, h.h, 0, Math.PI, 0);
      ctx.fill();
    }
  ctx.fillRect(0, 638, W, H);
  drawTower(v);
}

/** Legs, girders and cross braces behind the platforms, and the mast on top. */
function drawTower(v: View): void {
  const { ctx } = v;
  if (sx(v, TOWER.left) > W || sx(v, TOWER.right) < 0) return;
  ctx.strokeStyle = STEEL;
  ctx.lineWidth = 9;
  ctx.beginPath();
  for (let x = TOWER.left; x < TOWER.right; x += 5) {
    const top = x < 89 ? 7 : 4;
    const [a, b] = [sx(v, x), sx(v, x + 5)];
    ctx.moveTo(a, top * TS);
    ctx.lineTo(a, 10 * TS);
    for (let y = top; y < 10; y += 3) {
      ctx.moveTo(a, y * TS);
      ctx.lineTo(b, (y + 3) * TS);
      ctx.moveTo(b, y * TS);
      ctx.lineTo(a, (y + 3) * TS);
      ctx.moveTo(a, (y + 3) * TS);
      ctx.lineTo(b, (y + 3) * TS);
    }
  }
  const mast = sx(v, TOWER.mast);
  ctx.moveTo(mast - 60, 4 * TS);
  ctx.lineTo(mast, 24);
  ctx.lineTo(mast + 60, 4 * TS);
  ctx.moveTo(mast - 40, 2.8 * TS);
  ctx.lineTo(mast + 40, 2.8 * TS);
  ctx.moveTo(mast - 21, 1.7 * TS);
  ctx.lineTo(mast + 21, 1.7 * TS);
  ctx.stroke();
}

/** The metal glows brighter as a strike comes near, and flashes when it hits. */
export function drawFrameCharge(v: View, game: Game): void {
  const { ctx } = v;
  const { lightning } = game.visit;
  const hum = humming(lightning);
  const hit = Math.max(0, 1 - lightning.since / LIGHTNING.flash);
  if (hum <= 0 && hit <= 0) return;
  const beat = v.calm ? 0 : Math.floor(v.time * 14);
  const x0 = Math.max(0, Math.floor(v.cam));
  ctx.strokeStyle = ctx.fillStyle = SPARK;
  ctx.lineWidth = 3;
  for (let x = x0; x <= x0 + W / TS + 1; x++) {
    if (isGrounded(game, x)) break;
    for (let y = 0; y < ROWS; y++) {
      if (!conducts(game.world, x, y)) continue;
      const px = sx(v, x);
      const py = y * TS;
      const tall = game.world.get(x, y) === 'm' ? TS : 14;
      ctx.globalAlpha = Math.max(0.2 + hum * 0.5, hit * 0.8);
      ctx.fillRect(px, py, TS + 1, tall);
      ctx.globalAlpha = 1;
      if ((x + y * 2 + beat) % 3 !== 0) continue;
      ctx.beginPath();
      ctx.moveTo(px + 6, py - 2);
      ctx.lineTo(px + 20, py - 14);
      ctx.lineTo(px + 28, py - 3);
      ctx.lineTo(px + 46, py - 18);
      ctx.stroke();
    }
  }
}

/** Rain, and the lightning itself. Reduced motion keeps the bolt but leaves out the rain and the flash. */
export function drawStorm(v: View, game: Game): void {
  const { ctx } = v;
  const { since } = game.visit.lightning;
  if (since < LIGHTNING.flash) {
    const left = 1 - since / LIGHTNING.flash;
    if (!v.calm) {
      ctx.fillStyle = `rgba(217,204,255,${(left * 0.22).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.globalAlpha = left;
    drawBolt(v, game);
    ctx.globalAlpha = 1;
  }
  if (v.calm) return;
  ctx.strokeStyle = 'rgba(200,196,226,.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const d of drops) {
    const x = (((d.x * W - v.time * 160 - v.cam * TS * d.depth) % W) + W) % W;
    const y = (d.y * H + v.time * 900 * d.depth) % (H + 40);
    ctx.moveTo(x, y - 40);
    ctx.lineTo(x - 7, y - 40 + 34 * d.depth);
  }
  ctx.stroke();
}

function drawBolt(v: View, game: Game): void {
  const { ctx } = v;
  const mast = sx(v, TOWER.mast);
  const onScreen = mast > 0 && mast < W;
  const seed = Math.round((game.visit.time - game.visit.lightning.since) * 10); // the same bolt while it lasts
  const jag = (i: number) => (((seed + 3) * (i + 1) * 7919) % 100) / 50 - 1;
  const endX = onScreen ? mast : W * (0.55 + jag(9) * 0.3);
  const endY = onScreen ? 24 : 470;
  const steps = onScreen ? 2 : 7;
  for (const [color, width] of [
    ['rgba(170,140,255,.5)', 14],
    ['#f6f1ff', 5],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(endX + jag(8) * 90, -10);
    for (let i = 1; i < steps; i++) ctx.lineTo(endX + jag(i) * 60, (endY * i) / steps);
    ctx.lineTo(endX, endY);
    if (onScreen) {
      // It runs down both legs of the mast.
      ctx.moveTo(endX - 60, 4 * TS);
      ctx.lineTo(endX, endY);
      ctx.lineTo(endX + 60, 4 * TS);
    }
    ctx.stroke();
  }
}

/** Rook at the foot of the tower, holding the ground cable. */
export function drawAnchor(v: View, o: Obj, { since }: Lightning): void {
  const { ctx } = v;
  const x = sx(v, o.x + 0.5);
  const g = o.floor * TS;
  ctx.strokeStyle = '#b8703a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x + 3.4 * TS, g - 0.9 * TS);
  ctx.quadraticCurveTo(x + 4.6 * TS, g - 0.1 * TS, sx(v, TOWER.left), g - 1.6 * TS);
  ctx.stroke();
  ctx.save();
  ctx.translate(x, g);
  ctx.scale(-1, 1);
  drawRookBody(v, o, 1, 0);
  ctx.restore();
  if (since < LIGHTNING.flash) {
    drawZaps(v, o.x + 4, o.floor - 1);
    drawZaps(v, o.x + 1.6, o.floor - 0.4);
  }
}

/** A bench with the signal booster: a small dish that Kip can wear. */
export function drawBooster(v: View, o: Obj): void {
  const { ctx } = v;
  const x = sx(v, o.x + 0.5);
  const g = o.floor * TS;
  rr(ctx, x - 1.1 * TS, g - 1 * TS, 2.2 * TS, TS, 6, '#5a5470', P.out, 3);
  rr(ctx, x - 0.95 * TS, g - 0.8 * TS, 0.8 * TS, 0.3 * TS, 3, '#3d384f');
  if (o.done) return;
  ctx.save();
  ctx.shadowColor = '#c3a6ff';
  ctx.shadowBlur = v.calm ? 12 : 12 + Math.sin(v.time * 3) * 6;
  drawDish(ctx, x + 6, g - 1.35 * TS, 26);
  ctx.restore();
}

function drawDish(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.fillStyle = P.pack;
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r, 0.15 * Math.PI, 1.15 * Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + r * 0.7, y - r * 0.8);
  ctx.stroke();
  ctx.fillStyle = '#c3a6ff';
  ctx.beginPath();
  ctx.arc(x + r * 0.7, y - r * 0.8, r * 0.2, 0, 7);
  ctx.fill();
}

/** The relay cabinet with its big switch. Lit once it runs again. */
export function drawRelay(v: View, o: Obj): void {
  const { ctx } = v;
  const x = sx(v, o.x + 0.5);
  const g = o.floor * TS;
  const on = o.done && !o.left;
  ctx.fillStyle = '#6a6480';
  ctx.fillRect(x - 4, g - 3 * TS, 8, TS);
  drawDish(ctx, x, g - 2.7 * TS, 34);
  rr(ctx, x - 0.9 * TS, g - 2.1 * TS, 1.8 * TS, 2.1 * TS, 8, '#5a5470', P.out, 4);
  rr(ctx, x - 0.65 * TS, g - 1.85 * TS, 1.3 * TS, 0.7 * TS, 4, '#17151f', P.out, 2);
  for (let i = 0; i < 4; i++) {
    const lit = on && (v.calm || Math.sin(v.time * 5 + i * 1.7) > -0.5);
    rr(ctx, x + (-0.52 + i * 0.29) * TS, g - 1.7 * TS, 0.18 * TS, 0.4 * TS, 3, lit ? P.teal : '#3b364b');
  }
  // The switch: up is on
  ctx.strokeStyle = P.stripe;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, g - 0.55 * TS);
  ctx.lineTo(x + 0.35 * TS, g - (on ? 0.95 : 0.2) * TS);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

export function drawWarningSign(ctx: Ctx, x: number, g: number): void {
  const mid = x + 0.5 * TS;
  ctx.fillStyle = '#6a6480';
  ctx.fillRect(mid - 4, g - 1.4 * TS, 8, 1.4 * TS);
  rr(ctx, mid - 0.9 * TS, g - 2.6 * TS, 1.8 * TS, 1.3 * TS, 6, '#cf9a35', P.out, 3);
  ctx.fillStyle = P.out;
  ctx.beginPath();
  ctx.moveTo(mid + 8, g - 2.45 * TS);
  ctx.lineTo(mid - 14, g - 1.85 * TS);
  ctx.lineTo(mid - 1, g - 1.85 * TS);
  ctx.lineTo(mid - 8, g - 1.42 * TS);
  ctx.lineTo(mid + 14, g - 2.05 * TS);
  ctx.lineTo(mid + 1, g - 2.05 * TS);
  ctx.fill();
}
