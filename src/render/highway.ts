import { rng } from '../core/rng';
import type { Obj } from '../entities/objects';
import { LABELS } from '../story/dialogue';
import { isSolid, type World } from '../world/world';
import { H, P, ROWS, rr, sx, TS, W, type Ctx, type View } from './draw';

const HORIZON = 600;
const REPEAT = 3000;

interface Roof {
  x: number;
  w: number;
  h: number;
}
const { stars, hills, roofs } = (() => {
  const r = rng(77);
  const starList = Array.from({ length: 110 }, () => ({ x: r() * W, y: r() * 420, size: 1 + r() * 2 }));
  const hillList = Array.from({ length: 10 }, (_, i) => ({
    x: i * 300 + r() * 80,
    w: 420,
    h: 110 + r() * 130,
  }));
  const roofList: Roof[] = [];
  for (let x = 0; x < REPEAT - 180; x += 200 + r() * 130) {
    roofList.push({ x, w: 130 + r() * 50, h: 70 + r() * 40 });
  }
  return { stars: starList, hills: hillList, roofs: roofList };
})();

/** Grey dusk that turns into a starry night, with hills, dark houses and power lines. */
export function drawSuburbs(v: View, night: number): void {
  const { ctx } = v;
  ctx.fillStyle = 'rgba(196,140,120,.10)';
  for (const y of [300, 380, 460]) ctx.fillRect(0, y, W, H);
  if (night > 0) {
    ctx.globalAlpha = night;
    ctx.fillStyle = '#12141f';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#eef0f3';
    for (const s of stars) {
      ctx.globalAlpha = night * (v.calm ? 0.9 : 0.75 + 0.25 * Math.sin(v.time * 1.5 + s.x));
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }
    ctx.globalAlpha = 1;
  }

  ctx.fillStyle = '#322d3e';
  eachRepeat(v, 0.1, hills, (x, hill) => {
    ctx.beginPath();
    ctx.ellipse(x + hill.w / 2, HORIZON, hill.w / 2, hill.h, 0, Math.PI, 0);
    ctx.fill();
  });

  eachRepeat(v, 0.35, roofs, (x, roof) => {
    ctx.fillStyle = '#2a2735';
    ctx.fillRect(x, HORIZON - roof.h, roof.w, H);
    ctx.beginPath();
    ctx.moveTo(x - 14, HORIZON - roof.h);
    ctx.lineTo(x + roof.w / 2, HORIZON - roof.h - 48);
    ctx.lineTo(x + roof.w + 14, HORIZON - roof.h);
    ctx.fill();
    ctx.fillStyle = '#221f2b';
    ctx.fillRect(x + 22, HORIZON - roof.h + 20, 24, 26);
    ctx.fillRect(x + roof.w - 46, HORIZON - roof.h + 20, 24, 26);
  });

  // Power lines
  const gap = 440;
  const first = -((v.cam * TS * 0.6) % gap);
  ctx.strokeStyle = '#24212d';
  ctx.fillStyle = '#24212d';
  ctx.lineWidth = 2;
  for (let x = first - gap; x < W + gap; x += gap) {
    ctx.fillRect(x, 250, 9, HORIZON);
    ctx.fillRect(x - 34, 268, 77, 7);
    for (const side of [-30, 34]) {
      ctx.beginPath();
      ctx.moveTo(x + side + 4, 268);
      ctx.quadraticCurveTo(x + side + gap / 2, 350, x + side + gap + 4, 268);
      ctx.stroke();
    }
  }
}

function eachRepeat<T extends { x: number; w: number }>(
  v: View,
  speed: number,
  items: readonly T[],
  draw: (x: number, item: T) => void,
): void {
  const off = (v.cam * TS * speed) % REPEAT;
  for (const item of items) {
    for (let x = item.x - off; x < W + 20; x += REPEAT) if (x + item.w > -20) draw(x, item);
  }
}

/** Amber road reflectors at the edges of gaps. They show through the night, so a fall is never a surprise. */
export function drawReflectors(v: View, world: World, night: number): void {
  const { ctx } = v;
  const row = ROWS - 2;
  const x0 = Math.max(1, Math.floor(v.cam) - 1);
  ctx.save();
  ctx.globalAlpha = night;
  ctx.fillStyle = P.amber;
  ctx.shadowColor = P.amber;
  ctx.shadowBlur = 10;
  for (let x = x0; x < x0 + W / TS + 3; x++) {
    if (!isSolid(world, x, row)) continue;
    if (!isSolid(world, x - 1, row)) ctx.fillRect(sx(v, x) + 4, row * TS + 3, 12, 6);
    if (!isSolid(world, x + 1, row)) ctx.fillRect(sx(v, x + 1) - 16, row * TS + 3, 12, 6);
  }
  ctx.restore();
}

/** A house front. A note or a child's drawing hangs on the door at `x`. */
export function drawHouse(ctx: Ctx, x: number, g: number, drawing: boolean): void {
  const left = x - 2.2 * TS;
  const w = 5.4 * TS;
  const top = g - 3.5 * TS;
  rr(ctx, left, top, w, 3.5 * TS, 4, drawing ? '#6a5d62' : '#5d6470', P.out, 3);
  ctx.fillStyle = 'rgba(0,0,0,.12)';
  for (let y = top + 24; y < g; y += 24) ctx.fillRect(left + 3, y, w - 6, 3);
  ctx.beginPath();
  ctx.moveTo(left - 26, top + 4);
  ctx.lineTo(left + w / 2, top - 1.5 * TS);
  ctx.lineTo(left + w + 26, top + 4);
  ctx.closePath();
  ctx.fillStyle = '#45404c';
  ctx.fill();
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Boarded window
  const wx = x + 1.35 * TS;
  rr(ctx, wx, g - 2.6 * TS, 1.4 * TS, 1.2 * TS, 3, '#1f2129', P.out, 3);
  for (const y of [0.15, 0.65]) rr(ctx, wx - 8, g - (2.6 - y) * TS, 1.4 * TS + 16, 16, 2, P.boxD, P.out, 2);
  // Door
  rr(ctx, x - 0.35 * TS, g - 2.6 * TS, 1.5 * TS, 2.6 * TS, 3, drawing ? '#4f6a70' : '#7a4f42', P.out, 3);
  ctx.fillStyle = '#c4b27a';
  ctx.beginPath();
  ctx.arc(x + 0.95 * TS, g - 1.2 * TS, 5, 0, 7);
  ctx.fill();
  if (!drawing) {
    rr(ctx, x + 0.12 * TS, g - 1.95 * TS, 32, 38, 2, '#e6e2d6', P.out, 2);
    ctx.fillStyle = '#8a8675';
    for (let i = 0; i < 3; i++) ctx.fillRect(x + 0.12 * TS + 6, g - 1.95 * TS + 9 + i * 9, 20, 3);
    return;
  }
  const px = x - 0.12 * TS;
  const py = g - 2.05 * TS;
  rr(ctx, px, py, 60, 46, 2, '#efeadb', P.out, 2);
  // Three stick people and a small orange robot
  ctx.lineWidth = 2;
  for (const [dx, size, color] of [
    [10, 20, '#4a6fa0'],
    [23, 18, '#a04a5c'],
    [35, 12, '#4f8a58'],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.arc(px + dx, py + 38 - size, 3.5, 0, 7);
    ctx.moveTo(px + dx, py + 41 - size);
    ctx.lineTo(px + dx, py + 36);
    ctx.moveTo(px + dx - 5, py + 46 - size);
    ctx.lineTo(px + dx + 5, py + 46 - size);
    ctx.stroke();
  }
  rr(ctx, px + 43, py + 26, 10, 12, 3, P.kip);
}

/** An abandoned car with its door open. The radio on the dashboard still has a light on. */
export function drawRadioCar(v: View, x: number, g: number, played: boolean): void {
  const { ctx } = v;
  const left = x - 1.4 * TS;
  for (const wheel of [left + 48, left + 192]) {
    ctx.fillStyle = '#1b1e22';
    ctx.beginPath();
    ctx.arc(wheel, g - 16, 17, 0, 7);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(left + 44, g - 74);
  ctx.lineTo(left + 72, g - 124);
  ctx.lineTo(left + 160, g - 124);
  ctx.lineTo(left + 192, g - 74);
  ctx.closePath();
  ctx.fillStyle = '#5f6d62';
  ctx.fill();
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 3;
  ctx.stroke();
  rr(ctx, left, g - 78, 240, 54, 11, '#5f6d62', P.out, 3);
  rr(ctx, left + 76, g - 116, 84, 84, 5, '#1f2328', P.out, 3); // open doorway
  rr(ctx, left + 224, g - 66, 10, 12, 3, '#c9c3a2');
  rr(ctx, left + 104, g - 74, 44, 22, 4, '#3a3f48', P.out, 2);
  ctx.save();
  ctx.fillStyle = played ? '#5c6270' : P.amber;
  ctx.shadowColor = P.amber;
  ctx.shadowBlur = played ? 0 : 12;
  ctx.fillRect(left + 110, g - 68, 20, 9);
  ctx.restore();
  if (played) return;
  ctx.strokeStyle = P.amber;
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const phase = v.calm ? i / 3 : (v.time * 0.7 + i / 3) % 1;
    ctx.globalAlpha = 1 - phase;
    ctx.beginPath();
    ctx.arc(left + 126, g - 72, 16 + phase * 46, -2.2, -0.9);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** A dead gas station. Its one working machine is the charger at `x`. */
export function drawGasStation(ctx: Ctx, x: number, g: number): void {
  const left = x - 3 * TS;
  const w = 7 * TS;
  for (const px of [left + 40, left + w - 56])
    rr(ctx, px, g - 4.2 * TS, 16, 4.2 * TS, 2, '#6d717c', P.out, 3);
  rr(ctx, left, g - 5 * TS, w, 0.9 * TS, 5, '#8a4a42', P.out, 3);
  ctx.fillStyle = '#c9c5b8';
  ctx.fillRect(left + 4, g - 4.35 * TS, w - 8, 8);
  ctx.font = '700 28px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d8d2c0';
  ctx.fillText(LABELS.gas, left + w / 2, g - 4.45 * TS);
  for (const px of [left + 1.3 * TS, left + 5 * TS]) {
    rr(ctx, px, g - 1.7 * TS, 46, 1.7 * TS, 6, '#77706a', P.out, 3);
    rr(ctx, px + 8, g - 1.5 * TS, 30, 24, 3, '#1f2328');
    ctx.strokeStyle = P.out;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(px + 46, g - 1.2 * TS);
    ctx.quadraticCurveTo(px + 72, g - 0.2 * TS, px + 56, g - 0.9 * TS);
    ctx.stroke();
  }
}

/** A road repair robot, tipped on a broken wheel. Its solar panel is the upgrade. */
export function drawUtilityRobot(v: View, o: Obj): void {
  const { ctx } = v;
  const x = sx(v, o.x + 0.5);
  const g = o.floor * TS;
  ctx.fillStyle = '#1b1e22';
  for (const [dx, dy] of [
    [-50, -16],
    [44, -8],
  ]) {
    ctx.beginPath();
    ctx.arc(x + dx, g + dy, 18, 0, 7);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(x, g - 26);
  ctx.rotate(0.09);
  rr(ctx, -76, -66, 152, 66, 12, '#a08a4c', P.out, 3);
  ctx.fillStyle = '#3a3d44';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(-68 + i * 30, -8);
    ctx.lineTo(-56 + i * 30, -8);
    ctx.lineTo(-46 + i * 30, -24);
    ctx.lineTo(-58 + i * 30, -24);
    ctx.fill();
  }
  rr(ctx, 22, -120, 58, 58, 12, '#a08a4c', P.out, 3);
  rr(ctx, 34, -108, 38, 28, 7, P.screen);
  if (!o.done) {
    ctx.shadowColor = P.amber;
    ctx.shadowBlur = v.calm ? 14 : 14 + Math.sin(v.time * 3) * 6;
    rr(ctx, -78, -92, 92, 18, 3, '#33567a', P.out, 3);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#6f9ec4';
    for (let i = 0; i < 5; i++) ctx.fillRect(-73 + i * 17, -88, 13, 10);
    rr(ctx, -56, -56, 26, 26, 4, P.pack, P.out, 2);
    rr(ctx, -50, -50, 14, 14, 2, P.teal);
  } else {
    rr(ctx, -56, -56, 26, 26, 4, '#1f2328', P.out, 2);
  }
  ctx.restore();
}
