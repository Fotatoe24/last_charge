import { MENU } from '../core/tuning';
import type { Game } from '../game';
import { rng } from '../core/rng';
import { skyline, SKYLINE_WIDTH } from '../world/deco';
import { H, P, rr, TS, W, type View } from './draw';
import { drawKip } from './kip';
import { drawRings } from './objects';

const ROOF = { x: 610, y: 590 };
const KIP = { x: 880, scale: 2.3 }; // where his feet are, and how much bigger than in the game
const MOON = { x: 905, y: 330, r: 218 };
const TOWER = { x: 1206, top: 236 };

const LAYERS = [
  { far: true, speed: 5, color: '#232737', windows: '', base: 640, tall: 0.62 },
  { far: false, speed: 13, color: '#171a26', windows: '#1f2331', base: 700, tall: 0.8 },
];
const stars = (() => {
  const r = rng(7);
  return Array.from({ length: 70 }, () => ({
    x: r() * W,
    y: r() * 430,
    size: r() < 0.2 ? 3 : 2,
    at: r() * 7,
  }));
})();

/** The title screen: Kip on a roof at night, listening to a signal from the north. */
export function drawTitle(v: View, game: Game): void {
  const { ctx } = v;
  const time = v.calm ? 0 : v.time;
  const pingT = v.time % MENU.pingEvery;

  ctx.fillStyle = '#1b1f2d';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#dfe4f0';
  for (const s of stars) {
    ctx.globalAlpha = 0.45 + 0.3 * Math.sin(time * 1.3 + s.at);
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;

  drawMoon(v);
  drawCity(v, time);
  drawTower(v, pingT);
  drawRoof(v);

  const { kip } = game;
  // Beeps reach the antenna a moment after the tower sends them.
  const t = TS * KIP.scale;
  if (!v.calm) drawRings(ctx, KIP.x - 0.77 * t, ROOF.y - 2.15 * t, pingT - MENU.pingTravel, 150);
  ctx.save();
  ctx.translate(KIP.x, ROOF.y);
  ctx.scale(KIP.scale, KIP.scale);
  ctx.translate(-(kip.x + kip.w / 2 - v.cam) * TS, -(kip.y + kip.h) * TS);
  drawKip(v, kip);
  ctx.restore();
}

function drawMoon({ ctx }: View): void {
  ctx.fillStyle = '#5b6480';
  ctx.beginPath();
  ctx.arc(MOON.x, MOON.y, MOON.r, 0, 7);
  ctx.fill();
  ctx.fillStyle = '#525a75';
  for (const [x, y, r] of [
    [-120, -70, 40],
    [95, -120, 30],
    [150, 20, 46],
    [-60, -150, 18],
    [-150, 50, 24],
  ]) {
    ctx.beginPath();
    ctx.arc(MOON.x + x, MOON.y + y, r, 0, 7);
    ctx.fill();
  }
}

function drawCity({ ctx }: View, time: number): void {
  for (const layer of LAYERS) {
    const off = (time * layer.speed) % SKYLINE_WIDTH;
    for (const b of skyline) {
      if (b.far !== layer.far) continue;
      const x = b.x - off < -b.w ? b.x - off + SKYLINE_WIDTH : b.x - off;
      if (x > W) continue;
      const top = layer.base - b.h * layer.tall;
      ctx.fillStyle = layer.color;
      ctx.fillRect(x, top, b.w, H);
      if (!layer.windows) continue;
      ctx.fillStyle = layer.windows;
      for (let wy = top + 20; wy < H; wy += 34)
        for (let wx = x + 14; wx < x + b.w - 14; wx += 28) ctx.fillRect(wx, wy, 12, 16);
    }
  }
}

/** The radio mast in the north. Its light blinks with each beep. */
function drawTower({ ctx, calm }: View, pingT: number): void {
  const { x, top } = TOWER;
  ctx.strokeStyle = '#10121b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 26, H);
  ctx.lineTo(x, top);
  ctx.lineTo(x + 26, H);
  for (let y = top + 60; y < ROOF.y; y += 44) {
    const half = ((y - top) / (H - top)) * 26;
    const next = ((y + 44 - top) / (H - top)) * 26;
    ctx.moveTo(x - half, y);
    ctx.lineTo(x + half, y);
    ctx.lineTo(x - next, y + 44);
  }
  ctx.stroke();
  const lit = calm || MENU.beeps.some((at) => pingT >= at && pingT < at + 0.28);
  ctx.save();
  if (lit) {
    ctx.shadowColor = P.teal;
    ctx.shadowBlur = 34;
  }
  ctx.fillStyle = lit ? P.teal : '#2c5a58';
  ctx.beginPath();
  ctx.arc(x, top, 8, 0, 7);
  ctx.fill();
  ctx.restore();
  if (!calm) drawRings(ctx, x, top, pingT, 120);
}

function drawRoof({ ctx }: View): void {
  const { x, y } = ROOF;
  // An old air conditioner
  rr(ctx, 1046, y - 74, 116, 80, 8, '#5d6473', P.out, 4);
  ctx.fillStyle = '#3c414e';
  for (let i = 0; i < 4; i++) ctx.fillRect(1062, y - 58 + i * 14, 84, 6);

  ctx.fillStyle = P.out;
  ctx.fillRect(x - 4, y - 4, W, H);
  ctx.fillStyle = P.fill;
  ctx.fillRect(x + 26, y, W, H);
  ctx.strokeStyle = P.seam;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let row = 0; row < 2; row++) {
    const top = y + 34 + row * 54;
    ctx.moveTo(x + 26, top);
    ctx.lineTo(W, top);
    for (let bx = x + 110 + (row % 2) * 60; bx < W; bx += 120) {
      ctx.moveTo(bx, top);
      ctx.lineTo(bx, top + 54);
    }
  }
  ctx.stroke();
  // The ledge sticks out a little over the wall
  ctx.fillStyle = P.top;
  ctx.fillRect(x, y, W, 30);
  ctx.fillStyle = P.topHi;
  ctx.fillRect(x, y, W, 7);
  ctx.fillStyle = P.out;
  ctx.fillRect(x, y + 30, W, 4);
}
