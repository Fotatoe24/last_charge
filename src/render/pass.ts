import { rng } from '../core/rng';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { rampAt } from '../world/world';
import { H, P, rr, sx, TS, W, type Ctx, type View } from './draw';

const REPEAT = 2600;
interface Peak {
  x: number;
  w: number;
  h: number;
}
const { far, near, flakes } = (() => {
  const r = rng(31);
  const range = (step: number, low: number, spread: number): Peak[] => {
    const out: Peak[] = [];
    for (let x = 0; x < REPEAT - step / 2; x += step)
      out.push({ x: x + r() * 60, w: step * 1.7, h: low + r() * spread });
    return out;
  };
  return {
    far: range(330, 260, 160),
    near: range(260, 130, 120),
    flakes: Array.from({ length: 170 }, () => ({
      x: r(),
      y: r(),
      size: 2 + r() * 3,
      depth: 0.4 + r() * 0.8,
    })),
  };
})();

/** White-blue peaks. In the blizzard at the top, one light blinks far to the north. */
export function drawMountains(v: View): void {
  const { ctx } = v;
  ctx.fillStyle = 'rgba(226,234,242,.16)';
  for (const y of [260, 360, 460]) ctx.fillRect(0, y, W, H);
  drawPeaks(v, far, 0.08, '#768a9f', '#c3d2de');
  drawPeaks(v, near, 0.25, '#66788b', '#d5e0e9');
  ctx.fillStyle = '#66788b';
  ctx.fillRect(0, 640, W, H);
}

function drawPeaks(v: View, peaks: readonly Peak[], speed: number, rock: string, snow: string): void {
  const { ctx } = v;
  const off = (v.cam * TS * speed) % REPEAT;
  for (const peak of peaks) {
    for (let x = peak.x - off - REPEAT; x < W; x += REPEAT) {
      if (x + peak.w < 0) continue;
      const top = 640 - peak.h;
      const mid = x + peak.w / 2;
      const slope = peak.w / 2 / peak.h;
      ctx.fillStyle = rock;
      ctx.beginPath();
      ctx.moveTo(x, 640);
      ctx.lineTo(mid, top);
      ctx.lineTo(x + peak.w, 640);
      ctx.fill();
      // Snow cap with a jagged lower edge
      const cap = peak.h * 0.38;
      ctx.fillStyle = snow;
      ctx.beginPath();
      ctx.moveTo(mid, top);
      ctx.lineTo(mid + cap * slope, top + cap);
      ctx.lineTo(mid + cap * slope * 0.45, top + cap * 0.75);
      ctx.lineTo(mid, top + cap * 1.12);
      ctx.lineTo(mid - cap * slope * 0.45, top + cap * 0.75);
      ctx.lineTo(mid - cap * slope, top + cap);
      ctx.fill();
    }
  }
}

function drawStationLight(v: View, seen: number): void {
  const { ctx } = v;
  const on = v.calm ? 1 : 0.15 + 0.85 * Math.max(0, Math.sin(v.time * 2.4));
  ctx.save();
  ctx.globalAlpha = seen * on;
  ctx.fillStyle = '#ffd890';
  ctx.shadowColor = P.amber;
  ctx.shadowBlur = 70;
  ctx.beginPath();
  ctx.arc(860, 170, 13, 0, 7);
  for (let i = 0; i < 4; i++) ctx.fill(); // the glow adds up
  ctx.shadowBlur = 0;
  ctx.fillRect(800, 169, 120, 2);
  ctx.fillRect(859, 125, 2, 90);
  ctx.restore();
}

/** Falling snow in front of everything. The storm adds wind, more flakes and a white haze. */
export function drawSnowfall(v: View, game: Game): void {
  const { ctx } = v;
  const storm = rampAt(game.world.storm, game.kip.x);
  if (storm > 0) {
    ctx.fillStyle = `rgba(214,226,236,${(storm * 0.3).toFixed(2)})`;
    ctx.fillRect(0, 0, W, H);
    drawStationLight(v, storm);
  }
  const time = v.calm ? 0 : v.time;
  const count = Math.floor(flakes.length * (0.4 + 0.6 * storm));
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < count; i++) {
    const f = flakes[i];
    // Every flake keeps its own speed; the storm only stretches it, so nothing jumps as it grows.
    const x = f.x * W - time * 40 * f.depth - v.cam * TS * f.depth * 0.6;
    const y = f.y * H + time * 90 * f.depth;
    const length = f.size + storm * 22 * f.depth;
    ctx.fillRect(wrap(x, W + 40) - 20, wrap(y, H + 10) - 5, length, f.size);
  }
  if (storm <= 0 || v.calm) return;
  // Gusts
  ctx.fillStyle = `rgba(255,255,255,${(storm * 0.35).toFixed(2)})`;
  for (let i = 0; i < 26; i++) {
    const f = flakes[i];
    const x = f.x * W - time * (900 + 500 * f.depth);
    ctx.fillRect(wrap(x, W + 300) - 200, f.y * H, 90 + 70 * f.depth, 2);
  }
}
const wrap = (n: number, size: number) => ((n % size) + size) % size;

const WALKER_COLORS = ['#7f8f9c', '#8f8578', '#76868a'];

/** A robot frozen mid-step, leaning into the wind, with snow on its head and feet. */
export function drawWalker(
  ctx: Ctx,
  x: number,
  g: number,
  seed: number,
  stripped: boolean,
  snow = true,
): void {
  ctx.save();
  ctx.translate(x + 0.5 * TS, g);
  ctx.rotate(0.1);
  ctx.translate(-0.5 * TS, 0);
  rr(ctx, 0.02 * TS, -0.36 * TS, 0.36 * TS, 0.34 * TS, 5, '#5a6470', P.out, 3);
  rr(ctx, 0.66 * TS, -0.42 * TS, 0.36 * TS, 0.34 * TS, 5, '#5a6470', P.out, 3);
  if (!stripped) rr(ctx, -0.3 * TS, -1.45 * TS, 0.34 * TS, 0.85 * TS, 6, '#aeb4ba', P.out, 2);
  rr(ctx, 0, -1.75 * TS, 1.05 * TS, 1.42 * TS, 20, WALKER_COLORS[seed % WALKER_COLORS.length], P.out, 3);
  rr(ctx, 0.52 * TS, -1.52 * TS, 0.42 * TS, 0.52 * TS, 7, '#1d2329', P.out, 2);
  // An arm reaching north
  rr(ctx, 0.5 * TS, -0.86 * TS, 0.85 * TS, 0.24 * TS, 7, '#6b7782', P.out, 3);
  if (!snow) return ctx.restore();
  ctx.fillStyle = '#eef3f7';
  ctx.beginPath();
  ctx.ellipse(0.5 * TS, -1.74 * TS, 0.52 * TS, 0.14 * TS, 0, 0, 7);
  ctx.ellipse(0.9 * TS, -0.87 * TS, 0.36 * TS, 0.07 * TS, 0, 0, 7);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#eef3f7';
  ctx.beginPath();
  ctx.ellipse(x + 0.5 * TS, g + 2, 0.95 * TS, 0.17 * TS, 0, Math.PI, 0);
  ctx.fill();
}

/** For three steps, somebody is there. */
export function drawWokenEyes(ctx: Ctx, x: number, g: number): void {
  ctx.save();
  ctx.shadowColor = ctx.fillStyle = '#ffe8a0';
  ctx.shadowBlur = 14;
  for (const dx of [0.78, 0.94]) {
    ctx.beginPath();
    ctx.arc(x + dx * TS, g - 1.3 * TS, 4.5, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}

/** The radio on the last walker's back, or the empty bracket. */
export function drawRadio(ctx: Ctx, x: number, g: number, taken: boolean): void {
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 0.05 * TS, g - 1.4 * TS);
  ctx.lineTo(x + 0.2 * TS, g - (taken ? 1.7 : 2.35) * TS);
  ctx.stroke();
  if (taken) return;
  rr(ctx, x - 0.45 * TS, g - 1.6 * TS, 0.5 * TS, 0.6 * TS, 5, '#a0503e', P.out, 3);
  ctx.fillStyle = P.teal;
  ctx.fillRect(x - 0.35 * TS, g - 1.48 * TS, 0.28 * TS, 6);
  ctx.beginPath();
  ctx.arc(x + 0.2 * TS, g - 2.35 * TS, 5, 0, 7);
  ctx.fill();
}

/** A supply crate dropped for people who never came. It holds the insulated shell and heat coil. */
export function drawSupplyCrate(v: View, o: Obj): void {
  const { ctx } = v;
  const x = sx(v, o.x + 0.5);
  const g = o.floor * TS;
  rr(ctx, x - 70, g - 74, 140, 74, 6, '#8a5a3e', P.out, 3);
  ctx.fillStyle = '#d9d4c4';
  ctx.fillRect(x - 12, g - 60, 24, 46);
  ctx.fillRect(x - 24, g - 49, 48, 24);
  if (o.done) {
    ctx.save();
    ctx.translate(x - 70, g - 74);
    ctx.rotate(-0.9);
    rr(ctx, 0, -14, 140, 14, 4, '#75492f', P.out, 3);
    ctx.restore();
    return;
  }
  rr(ctx, x - 74, g - 90, 148, 18, 4, '#75492f', P.out, 3);
  ctx.save();
  ctx.shadowColor = '#ff8a5a';
  ctx.shadowBlur = v.calm ? 14 : 14 + Math.sin(v.time * 3) * 6;
  ctx.fillStyle = '#ff8a5a';
  ctx.fillRect(x - 56, g - 72, 112, 4);
  ctx.restore();
  ctx.fillStyle = '#eef3f7';
  ctx.beginPath();
  ctx.ellipse(x - 10, g - 90, 58, 8, 0, Math.PI, 0);
  ctx.fill();
}
