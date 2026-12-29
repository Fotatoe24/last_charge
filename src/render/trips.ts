import { GUST, SHELLS, THIN_ICE, TUNER } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { LABELS } from '../story/dialogue';
import { gustAt, type Trip } from '../systems/trips';
import { H, label, P, rr, sx, TS, W, type Ctx, type View } from './draw';

const TOWER = { left: 63, right: 72.9, lamp: 67.5 }; // columns of the keeper's house and the lighthouse
const DARK_ICE = '#5f8ba6';

const wrap = (n: number, size: number) => ((n % size) + size) % size;

// --- The frozen bay ---

/** Flat ice to the horizon under a white sky, and the light that still turns. */
export function drawBay(v: View): void {
  const { ctx } = v;
  ctx.fillStyle = '#b9cbd8';
  ctx.fillRect(0, 250, W, 200);
  ctx.fillStyle = '#93a9b9';
  ctx.fillRect(0, 440, W, H);
  // Far cliffs, and ice pushed up along the shore
  ctx.fillStyle = '#7f95a6';
  const off = v.cam * TS * 0.08;
  for (let i = 0; i < 9; i++) {
    const x = wrap(i * 290 - off, 2600) - 400;
    ctx.beginPath();
    ctx.moveTo(x, 442);
    ctx.lineTo(x + 60, 390 - (i % 3) * 26);
    ctx.lineTo(x + 250, 402 - (i % 4) * 18);
    ctx.lineTo(x + 330, 442);
    ctx.fill();
  }
  ctx.fillStyle = '#cfdfe8';
  const near = v.cam * TS * 0.3;
  for (let i = 0; i < 12; i++) {
    const x = wrap(i * 210 - near, 2520) - 200;
    ctx.beginPath();
    ctx.moveTo(x, 600);
    ctx.lineTo(x + 34, 560 - (i % 3) * 14);
    ctx.lineTo(x + 70, 578);
    ctx.lineTo(x + 104, 566 - (i % 2) * 16);
    ctx.lineTo(x + 150, 600);
    ctx.fill();
  }
  drawLighthouse(v);
}

/** Two slow beams, and the tower they come from. The keeper's house stands in the way of the ice. */
function drawLighthouse(v: View): void {
  const { ctx } = v;
  const x = sx(v, TOWER.lamp);
  const lampY = 1.1 * TS;
  const turn = v.calm ? 0.5 : v.time * 0.35;
  for (const side of [0, Math.PI]) {
    const reach = Math.cos(turn + side);
    if (Math.abs(reach) < 0.08) continue;
    ctx.fillStyle = `rgba(255,240,196,${(0.14 + 0.16 * Math.abs(reach)).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(x, lampY - 8);
    ctx.lineTo(x + reach * 2600, lampY - 130);
    ctx.lineTo(x + reach * 2600, lampY + 190);
    ctx.lineTo(x, lampY + 8);
    ctx.fill();
  }
  if (sx(v, TOWER.right) < -120 || sx(v, TOWER.left) > W + 120) return;
  // The tower, behind the house
  for (let i = 0; i < 5; i++) {
    const top = lampY + 34 + i * 110;
    const [a, b] = [52 + i * 9, 61 + i * 9];
    ctx.fillStyle = i % 2 ? '#e4e8ea' : '#a9564b';
    ctx.beginPath();
    ctx.moveTo(x - a, top);
    ctx.lineTo(x + a, top);
    ctx.lineTo(x + b, top + 111);
    ctx.lineTo(x - b, top + 111);
    ctx.fill();
  }
  rr(ctx, x - 64, lampY + 22, 128, 14, 3, '#4a5560', P.out, 3);
  ctx.save();
  ctx.shadowColor = '#ffe9b0';
  ctx.shadowBlur = 40;
  rr(ctx, x - 30, lampY - 26, 60, 50, 4, '#fff0c6', P.out, 3);
  ctx.restore();
  ctx.fillStyle = '#a9564b';
  ctx.beginPath();
  ctx.moveTo(x - 42, lampY - 25);
  ctx.lineTo(x, lampY - 58);
  ctx.lineTo(x + 42, lampY - 25);
  ctx.fill();
  // The keeper's rooms: a wall behind the floor Kip walks on, and the house below it
  const left = sx(v, TOWER.left);
  const w = (TOWER.right - TOWER.left) * TS;
  rr(ctx, left, 5 * TS, w, 5 * TS, 0, '#8d6a58', P.out, 4);
  for (let i = 0; i < 3; i++) {
    rr(ctx, left + 70 + i * 190, 6.5 * TS, 84, 96, 4, '#2a333d', P.out, 3);
    ctx.fillStyle = '#e4e8ea';
    ctx.fillRect(left + 64 + i * 190, 6.5 * TS + 94, 96, 8);
  }
}

/** Dark, thin ice, with cracks that grow while Kip stands on it. */
export function drawThinIce(ctx: Ctx, px: number, py: number): void {
  ctx.fillStyle = DARK_ICE;
  ctx.fillRect(px, py, TS + 1, 26);
  ctx.fillStyle = '#6e8da1'; // the water under it
  ctx.fillRect(px, py + 26, TS + 1, TS - 26);
  ctx.fillStyle = '#86aec4';
  ctx.fillRect(px, py, TS + 1, 5);
  ctx.fillStyle = P.out;
  ctx.fillRect(px, py, TS + 1, 3);
}

export function drawCracks(v: View, game: Game): void {
  const { ctx } = v;
  ctx.lineWidth = 3;
  for (const [x, { strain, gone }] of game.visit.ice) {
    const px = sx(v, x);
    if (px < -TS || px > W) continue;
    if (gone > 0) {
      // Loose pieces, drifting until the water has frozen over
      const bob = v.calm ? 0 : Math.sin(v.time * 3 + x) * 3;
      ctx.fillStyle = `rgba(134,174,196,${(1 - (gone / THIN_ICE.refreeze) * 0.6).toFixed(2)})`;
      ctx.fillRect(px + 4, 10 * TS + 14 + bob, 20, 8);
      ctx.fillRect(px + 33, 10 * TS + 18 - bob, 22, 7);
    } else if (strain > 0) {
      ctx.strokeStyle = `rgba(255,255,255,${Math.min(1, 0.4 + strain).toFixed(2)})`;
      const spread = 6 + 26 * strain;
      ctx.beginPath();
      for (const [dx, dy] of [
        [-1, 0.5],
        [-0.4, 0.8],
        [0.5, 0.75],
        [1, 0.4],
      ]) {
        ctx.moveTo(px + TS / 2, 10 * TS + 3);
        ctx.lineTo(px + TS / 2 + dx * spread * 0.5, 10 * TS + 3 + dy * spread * 0.3);
        ctx.lineTo(px + TS / 2 + dx * spread, 10 * TS + 3 + dy * Math.min(24, spread));
      }
      ctx.stroke();
    }
  }
}

// --- The antenna field ---

/** Dark sea far below, and a row of dishes that point at nothing. */
export function drawCliffs(v: View): void {
  const { ctx } = v;
  ctx.fillStyle = '#4a5873';
  ctx.fillRect(0, 270, W, 200);
  ctx.fillStyle = '#2b3549';
  ctx.fillRect(0, 470, W, H);
  ctx.fillStyle = 'rgba(200,214,232,.16)';
  for (let i = 0; i < 16; i++) {
    const x = wrap(i * 170 - v.cam * TS * 0.12 + (v.calm ? 0 : v.time * 9), W + 200) - 100;
    ctx.fillRect(x, 500 + ((i * 53) % 190), 74, 3);
  }
  for (let i = 0; i < 7; i++) {
    const x = wrap(i * 420 - v.cam * TS * 0.35, 2940) - 300;
    const s = 0.8 + (i % 3) * 0.2;
    ctx.fillStyle = '#374259';
    ctx.fillRect(x - 6 * s, 430, 12 * s, 260);
    ctx.save();
    ctx.translate(x, 430);
    ctx.rotate(-0.5 + (i % 4) * 0.42);
    ctx.beginPath();
    ctx.arc(0, 0, 70 * s, 0, Math.PI);
    ctx.fill();
    ctx.restore();
  }
}

/** Snow torn sideways off the cliffs: a few streaks as a warning, then a wall of them. */
export function drawGust(v: View, game: Game): void {
  if (game.kip.x < GUST.from) return;
  const gust = gustAt(game.visit.time);
  if (gust === 0) return;
  const { ctx } = v;
  const count = gust > 0 ? 34 : 9;
  ctx.fillStyle = gust > 0 ? 'rgba(232,240,248,.55)' : 'rgba(232,240,248,.4)';
  for (let i = 0; i < count; i++) {
    const y = (i * 137) % H;
    const speed = 900 + ((i * 71) % 500);
    const x = wrap(i * 263 - (v.calm ? 0 : v.time * speed), W + 300) - 200;
    ctx.fillRect(x, y, 90 + (i % 4) * 34, 3);
  }
}

/** The lightning on the cliffs always finds the dish. */
export function drawCliffBolt(v: View, game: Game, left: number): void {
  const dish = game.objs.find((o) => o.kind === 'dish');
  if (!dish) return;
  const { ctx } = v;
  const inSight = sx(v, dish.x) > -100 && sx(v, dish.x) < W + 100;
  const x = inSight ? sx(v, dish.x + 0.5) : W * 0.8;
  const y = inSight ? (dish.floor - 4.2) * TS : 470;
  if (!v.calm) {
    ctx.fillStyle = `rgba(217,226,255,${(left * 0.22).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.globalAlpha = left;
  for (const [color, width] of [
    ['rgba(150,170,255,.5)', 14],
    ['#f3f6ff', 5],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x + 70, -10);
    ctx.lineTo(x + 22, y * 0.35);
    ctx.lineTo(x + 48, y * 0.55);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** The station's own dish. It turns with the dial, and stays put once it points true. */
export function drawStationDish(v: View, o: Obj, game: Game): void {
  const { ctx } = v;
  const x = sx(v, o.x + 0.5);
  const g = o.floor * TS;
  const { tuning } = game.visit;
  const dial = tuning && !o.done ? tuning.dial : o.done ? TUNER.dish[2].at : 0.8;
  rr(ctx, x - 9, g - 3.2 * TS, 18, 3.2 * TS, 3, '#6b7688', P.out, 3);
  ctx.save();
  ctx.translate(x, g - 3.6 * TS);
  ctx.rotate(-0.9 + dial * 1.5);
  ctx.beginPath();
  ctx.arc(0, 0, 84, 0.08 * Math.PI, 0.92 * Math.PI);
  ctx.closePath();
  ctx.fillStyle = '#dfe4ea';
  ctx.fill();
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-50, 18);
  ctx.lineTo(0, -52);
  ctx.lineTo(50, 18);
  ctx.stroke();
  ctx.fillStyle = o.done ? P.teal : P.amber;
  ctx.beginPath();
  ctx.arc(0, -52, 9, 0, 7);
  ctx.fill();
  ctx.restore();
  rr(ctx, x - 30, g - 1.5 * TS, 60, 1.5 * TS, 6, '#4f596b', P.out, 3);
  rr(ctx, x - 20, g - 1.32 * TS, 40, 26, 4, '#0b1416', P.out, 2);
  ctx.fillStyle = o.done ? P.teal : P.amber;
  ctx.fillRect(x - 14, g - 1.32 * TS + 11, 28, 4);
}

// --- The basement ---

/** Bare concrete, and shelves of empty batteries as far as the light goes. */
export function drawBasement(v: View): void {
  const { ctx } = v;
  ctx.fillStyle = '#2b3038';
  ctx.fillRect(0, 0, W, H);
  const from = Math.max(SHELLS.from - 2, Math.floor(v.cam) - 4);
  for (let x = from; x < Math.min(SHELLS.to + 2, v.cam + W / TS + 1); x++) {
    if ((x - SHELLS.from) % 5 !== 0) continue;
    const px = sx(v, x);
    ctx.fillStyle = '#4b4f58';
    for (const dx of [0, 4.2 * TS]) ctx.fillRect(px + dx, 4 * TS, 9, 6 * TS);
    for (let row = 0; row < 4; row++) {
      const y = (5.4 + row * 1.5) * TS;
      ctx.fillStyle = '#5a5f69';
      ctx.fillRect(px, y, 4.35 * TS, 8);
      for (let i = 0; i < 5; i++) {
        const bx = px + 20 + i * 47;
        rr(ctx, bx, y - 50, 38, 49, 6, (i + row + x) % 3 ? '#a9a59a' : '#918c80', P.out, 3);
        ctx.fillStyle = '#7e3a34';
        ctx.fillRect(bx + 3, y - 40, 32, 5);
        ctx.fillStyle = '#1d2026'; // the empty cradle
        ctx.fillRect(bx + 10, y - 27, 18, 16);
      }
    }
  }
}

// --- Things to use ---

const DOOR_COLORS: Record<Trip, string> = {
  basement: '#3d4652',
  lighthouse: '#a9564b',
  antenna: '#4d6186',
};

/** A door out of the radio room, and its name above it. A lamp shows if its part is still out there. */
export function drawTripDoor(ctx: Ctx, x: number, g: number, trip: Trip, back: boolean, open: boolean): void {
  rr(ctx, x - 0.3 * TS, g - 2.9 * TS, 1.6 * TS, 2.9 * TS, 6, DOOR_COLORS[trip], P.out, 4);
  if (trip === 'basement') {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? '#262c35' : '#20252d';
      ctx.fillRect(x - 0.1 * TS + i * 9, g - 2.3 * TS + i * 34, 1.2 * TS - i * 9, 34);
    }
  } else {
    rr(ctx, x + 0.05 * TS, g - 2.5 * TS, 0.9 * TS, 0.9 * TS, 26, '#dfeaf1', P.out, 3);
    ctx.fillStyle = '#20252d';
    ctx.fillRect(x + 0.95 * TS, g - 1.3 * TS, 12, 5);
  }
  ctx.fillStyle = back ? P.teal : open ? P.amber : '#5c6270';
  ctx.beginPath();
  ctx.arc(x + 0.5 * TS, g - 3.05 * TS, 7, 0, 7);
  ctx.fill();
  label(ctx, LABELS[trip], x + 0.5 * TS, g - 3.4 * TS);
}

/** The three generator parts: a copper coil, a regulator with fins, a breaker with a lever. */
export function drawPart(ctx: Ctx, x: number, g: number, trip: Trip): void {
  if (trip === 'lighthouse') {
    for (let i = 0; i < 6; i++)
      rr(ctx, x - 40 + i * 13, g - 52, 14, 48, 6, i % 2 ? '#c9803e' : '#a8642c', P.out, 2);
    rr(ctx, x - 50, g - 36, 10, 16, 2, '#6b7180', P.out, 2);
    rr(ctx, x + 38, g - 36, 10, 16, 2, '#6b7180', P.out, 2);
  } else if (trip === 'basement') {
    rr(ctx, x - 30, g - 40, 60, 40, 5, '#7f9aa3', P.out, 3);
    for (let i = 0; i < 5; i++) rr(ctx, x - 26 + i * 11, g - 54, 7, 18, 1, '#5c7078', P.out, 2);
    ctx.fillStyle = P.teal;
    ctx.fillRect(x - 18, g - 22, 36, 5);
  } else {
    rr(ctx, x - 27, g - 46, 54, 46, 5, '#59637a', P.out, 3);
    ctx.fillStyle = P.stripe;
    ctx.fillRect(x - 5, g - 66, 10, 34);
    ctx.fillStyle = P.amber;
    ctx.fillRect(x - 18, g - 14, 36, 5);
  }
}
