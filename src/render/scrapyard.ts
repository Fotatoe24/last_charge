import { rng } from '../core/rng';
import { CRANE, CRUSHER } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { LABELS } from '../story/dialogue';
import { magnetAt, slabAt } from '../systems/scrapyard';
import { H, P, rr, sx, TS, W, type Ctx, type View } from './draw';
import { drawWalker } from './pass';

const REPEAT = 2400;
const heaps = (() => {
  const r = rng(170);
  return Array.from({ length: 15 }, (_, i) => ({
    x: i * 160 + r() * 60,
    w: 240 + r() * 160,
    h: 90 + r() * 150,
    far: i % 2 === 0,
    bits: Array.from({ length: 6 }, () => ({ x: r(), y: r(), s: 14 + r() * 26, turn: r() * 3 })),
  }));
})();

/** Rust-red haze, hills of scrap, and the arms of cranes that no longer move. */
export function drawYard(v: View): void {
  const { ctx } = v;
  for (const [y, color] of [
    [250, '#8a5240'],
    [370, '#9c6148'],
    [470, '#ab7052'],
  ] as const) {
    ctx.fillStyle = color;
    ctx.fillRect(0, y, W, H);
  }
  ctx.fillStyle = '#c98a62';
  ctx.beginPath();
  ctx.arc(960, 330, 54, 0, 7);
  ctx.fill();
  for (const far of [true, false]) {
    const speed = far ? 0.12 : 0.32;
    const color = far ? '#81503f' : '#663d32';
    const off = (v.cam * TS * speed) % REPEAT;
    ctx.fillStyle = ctx.strokeStyle = color;
    for (const [i, heap] of heaps.entries()) {
      if (heap.far !== far) continue;
      for (let x = heap.x - off; x < W + 60; x += REPEAT) {
        if (x + heap.w < -60) continue;
        const top = 600 - heap.h;
        ctx.beginPath();
        ctx.moveTo(x, 620);
        ctx.lineTo(x + heap.w * 0.2, 600 - heap.h * 0.6);
        ctx.lineTo(x + heap.w * 0.42, top);
        ctx.lineTo(x + heap.w * 0.66, top + 16);
        ctx.lineTo(x + heap.w * 0.86, 600 - heap.h * 0.45);
        ctx.lineTo(x + heap.w, 620);
        ctx.fill();
        for (const b of heap.bits) {
          ctx.save();
          ctx.translate(x + heap.w * (0.25 + 0.5 * b.x), 600 - heap.h * (0.35 + 0.6 * b.y));
          ctx.rotate(b.turn);
          ctx.fillRect(-b.s / 2, -b.s / 2, b.s, b.s * 0.7);
          ctx.restore();
        }
        if (i % 5 === 0) {
          ctx.lineWidth = 13;
          ctx.beginPath();
          ctx.moveTo(x + 40, 620);
          ctx.lineTo(x + 40, 210);
          ctx.lineTo(x + 230, 165);
          ctx.moveTo(x + 40, 290);
          ctx.lineTo(x + 130, 190);
          ctx.stroke();
          ctx.fillRect(x + 222, 165, 4, 90);
        }
      }
    }
  }
  ctx.fillStyle = 'rgba(60,34,28,.3)';
  ctx.fillRect(0, 560, W, H);
}

/** Drawn behind Kip: the parts of the yard that stand still. */
export function drawYardObject(v: View, game: Game, o: Obj): void {
  const { ctx } = v;
  const x = sx(v, o.x + 0.5);
  const g = o.floor * TS;
  if (o.kind === 'crusher') {
    const top = g - (CRUSHER.height + 1.1) * TS;
    const half = CRUSHER.half * TS;
    ctx.fillStyle = 'rgba(20,14,12,.35)';
    ctx.fillRect(x - half, top, half * 2, g - top);
    for (const side of [-1, 1]) rr(ctx, x + side * (half + 7) - 7, top, 14, g - top, 3, '#5a4a42', P.out, 3);
    stripes(ctx, x - half, g - 9, half * 2, 9);
  } else if (o.kind === 'crane') {
    const y = CRANE.row * TS;
    for (const side of [-1, 1]) {
      const px = x + side * (CRANE.half + 0.9) * TS;
      rr(ctx, px - 11, y - 14, 22, g - y + 14, 3, '#6a4a3a', P.out, 3);
      rr(ctx, px - 26, g - 16, 52, 16, 3, '#4b4541', P.out, 3);
    }
    rr(ctx, x - (CRANE.half + 1.3) * TS, y - 26, (CRANE.half * 2 + 2.6) * TS, 24, 3, '#b07a34', P.out, 3);
  } else if (o.kind === 'lure') drawLure(v, x, g, o);
  else if (o.kind === 'lock') drawLock(v, x, g, o, game.save.upgrades.tuner);
}

/** Drawn over Kip: slabs that come down in front of him, and the magnets. */
export function drawYardFront(v: View, game: Game): void {
  const { ctx } = v;
  const { time, lift } = game.visit;
  for (const o of game.objs) {
    const x = sx(v, o.x + 0.5);
    if (x < -600 || x > W + 600) continue;
    if (o.kind === 'crusher') {
      const slab = slabAt(o, time);
      const shake = slab.warn && !v.calm ? Math.sin(v.time * 60) * 3 : 0;
      const half = CRUSHER.half * TS;
      const top = (o.floor - CRUSHER.height - 1.1) * TS;
      const bottom = slab.bottom * TS;
      rr(ctx, x - 12, top - 30, 24, bottom - top, 2, '#8d96a3', P.out, 3);
      rr(ctx, x - half + 2 + shake, bottom - 62, half * 2 - 4, 62, 5, '#6d5a50', P.out, 4);
      stripes(ctx, x - half + 6 + shake, bottom - 16, half * 2 - 12, 12);
      rr(ctx, x - half - 16, top - 44, half * 2 + 32, 46, 6, '#4b3f39', P.out, 4);
      lamp(ctx, x, top - 21, slab.warn || slab.bottom > o.floor - CRUSHER.height ? P.red : P.teal);
    }
    if (o.kind === 'crane') {
      const magnet = magnetAt(o, time);
      const held = lift?.crane === o;
      const mx = held ? sx(v, game.kip.x + 0.5) : sx(v, magnet.x);
      const y = CRANE.row * TS;
      const on = magnet.on || held;
      const my = y + 22;
      if (on) {
        ctx.fillStyle = 'rgba(255,110,84,.17)';
        ctx.beginPath();
        ctx.moveTo(mx - 34, my + 28);
        ctx.lineTo(mx + 34, my + 28);
        ctx.lineTo(mx + CRANE.reach * TS, o.floor * TS);
        ctx.lineTo(mx - CRANE.reach * TS, o.floor * TS);
        ctx.fill();
      }
      ctx.fillStyle = P.out;
      ctx.fillRect(mx - 3, y - 6, 6, 30);
      rr(ctx, mx - 30, y - 34, 60, 34, 6, '#4b4541', P.out, 3);
      rr(ctx, mx - 44, my, 88, 30, 9, '#7c828c', P.out, 4);
      rr(ctx, mx - 34, my + 24, 68, 9, 3, P.stripe, P.out, 2);
      lamp(ctx, mx, y - 17, on ? P.red : magnet.warn ? P.amber : P.teal);
    }
  }
}

function lamp(ctx: Ctx, x: number, y: number, color: string): void {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  rr(ctx, x - 9, y - 7, 18, 14, 5, color);
  ctx.restore();
}

function stripes(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = '#2a2624';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#cf9a35';
  ctx.lineWidth = 9;
  ctx.beginPath();
  for (let i = -20; i < w + 20; i += 26) {
    ctx.moveTo(x + i, y + h + 4);
    ctx.lineTo(x + i + h + 8, y - 4);
  }
  ctx.stroke();
  ctx.restore();
}

/** A gate of steel bars, as high as the screen. */
export function drawGateTile(ctx: Ctx, px: number, py: number): void {
  ctx.fillStyle = '#4b3f39';
  ctx.fillRect(px + 4, py + 24, TS - 8, 12);
  for (const x of [8, 26, 44]) {
    ctx.fillStyle = P.out;
    ctx.fillRect(px + x - 3, py, 14, TS + 1);
    ctx.fillStyle = '#93705a';
    ctx.fillRect(px + x, py, 8, TS + 1);
  }
}

function drawLock(v: View, x: number, g: number, o: Obj, hears: boolean): void {
  const { ctx } = v;
  ctx.fillStyle = '#4b4541';
  ctx.fillRect(x - 6, g - 1.1 * TS, 12, 1.1 * TS);
  rr(ctx, x - 32, g - 2.35 * TS, 64, 80, 8, '#6d5a50', P.out, 3);
  rr(ctx, x - 22, g - 2.2 * TS, 44, 28, 4, '#0b1416', P.out, 2);
  ctx.strokeStyle = o.done ? P.teal : hears ? P.amber : '#5c6270';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 18; i++) {
    const wave = o.done ? 0 : Math.sin(i * 1.4 + (v.calm ? 0 : v.time * 5)) * 7;
    ctx.lineTo(x - 18 + i * 2, g - 2.2 * TS + 14 + wave);
  }
  ctx.stroke();
  ctx.fillStyle = '#c9cdd6';
  ctx.beginPath();
  ctx.arc(x, g - 1.38 * TS, 11, 0, 7);
  ctx.fill();
  ctx.fillStyle = P.out;
  ctx.fillRect(x - 2, g - 1.38 * TS - 10, 4, 11);
}

/** The mast with the false signal: speakers, a hard red lamp, and claws at its foot. */
function drawLure(v: View, x: number, g: number, o: Obj): void {
  const { ctx } = v;
  const top = g - 5.2 * TS;
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x - 38, g);
  ctx.lineTo(x - 8, top);
  ctx.moveTo(x + 38, g);
  ctx.lineTo(x + 8, top);
  for (let i = 0; i < 5; i++) {
    const wide = 34 - i * 6;
    ctx.moveTo(x - wide, g - (i + 0.35) * TS);
    ctx.lineTo(x + wide - 5, g - (i + 1.1) * TS);
  }
  ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + side * 10, top + 34);
    ctx.lineTo(x + side * 58, top + 10);
    ctx.lineTo(x + side * 58, top + 72);
    ctx.lineTo(x + side * 10, top + 52);
    ctx.closePath();
    ctx.fillStyle = '#8d6a52';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.save();
    ctx.translate(x + side * 62, g - 6);
    ctx.rotate(side * (o.done && !o.left ? 0.35 : 0.95));
    rr(ctx, -6, -62, 12, 64, 5, '#5e6670', P.out, 3);
    ctx.restore();
  }
  const calling = !o.done || o.left;
  lamp(ctx, x, top - 10, calling ? P.red : '#5c4038');
  if (!calling) return;
  ctx.strokeStyle = P.red;
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const age = v.calm ? i / 4 : (v.time * 0.9 + i / 4) % 1;
    ctx.globalAlpha = (1 - age) * 0.7;
    ctx.beginPath();
    ctx.arc(x, top - 10, 14 + age * 130, 0, 7);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** The yard office: a container with a window, and the tuner on the desk. */
export function drawOffice(v: View, o: Obj): void {
  const { ctx } = v;
  const x = sx(v, o.x + 0.5);
  const g = o.floor * TS;
  rr(ctx, x - 2.6 * TS, g - 3.5 * TS, 5.2 * TS, 3.5 * TS, 5, '#5f6d64', P.out, 4);
  rr(ctx, x - 2.4 * TS, g - 3.2 * TS, 4.8 * TS, 3.2 * TS, 3, '#2b2b29', P.out, 3);
  rr(ctx, x - 2.05 * TS, g - 2.8 * TS, 1.5 * TS, 1.05 * TS, 3, '#a86a4e', P.out, 3);
  for (let i = 0; i < 3; i++)
    rr(ctx, x + (0.6 + i * 0.5) * TS, g - (2.7 - i * 0.1) * TS, 22, 30, 1, '#cfc6ad', P.out, 2);
  rr(ctx, x - 1.1 * TS, g - 0.9 * TS, 2.2 * TS, 12, 3, '#7d5f43', P.out, 3);
  for (const side of [-1, 1])
    rr(ctx, x + side * 0.9 * TS - 5, g - 0.7 * TS, 10, 0.7 * TS, 2, '#5b4a3a', P.out, 2);
  if (o.done) return;
  ctx.save();
  ctx.shadowColor = '#ff9a6a';
  ctx.shadowBlur = v.calm ? 14 : 14 + Math.sin(v.time * 3) * 6;
  rr(ctx, x - 26, g - 0.9 * TS - 32, 52, 32, 5, '#c0704c', P.out, 3);
  ctx.restore();
  rr(ctx, x - 20, g - 0.9 * TS - 26, 26, 12, 2, '#ffe0b0');
  ctx.fillStyle = P.stripe;
  ctx.fillRect(x - 6, g - 0.9 * TS - 26, 3, 12);
  rr(ctx, x + 10, g - 0.9 * TS - 20, 11, 11, 6, '#e8e4da', P.out, 2);
}

export function drawYardSign(ctx: Ctx, x: number, g: number): void {
  const left = x - 1.3 * TS;
  for (const dx of [0.35, 3]) rr(ctx, left + dx * TS, g - 1.6 * TS, 12, 1.6 * TS, 2, '#5a4a42', P.out, 3);
  rr(ctx, left, g - 3.2 * TS, 3.6 * TS, 1.7 * TS, 5, '#a86f45', P.out, 4);
  stripes(ctx, left + 5, g - 3.2 * TS + 5, 3.6 * TS - 10, 13);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2a2220';
  ctx.font = '700 32px "Chakra Petch", sans-serif';
  ctx.fillText('R-00K', left + 1.8 * TS, g - 2.35 * TS);
  ctx.font = '700 20px "Chakra Petch", sans-serif';
  ctx.fillText(LABELS.yard, left + 1.65 * TS, g - 1.85 * TS);
  lamp(ctx, left + 2.8 * TS, g - 1.97 * TS, P.amber);
}

/** The loading bay: empty battery shells, all with the same address. */
export function drawShells(ctx: Ctx, x: number, g: number): void {
  const left = x - 2.2 * TS;
  rr(ctx, left - 14, g - 4.1 * TS, 5.6 * TS, 16, 3, '#5a4a42', P.out, 3);
  for (const dx of [0, 5.15]) rr(ctx, left - 8 + dx * TS, g - 4 * TS, 12, 4 * TS, 2, '#5a4a42', P.out, 3);
  for (let row = 0; row < 5; row++) {
    for (let i = 0; i < 8 - (row > 3 ? 3 : 0); i++) {
      const [px, py] = [left + 6 + i * 38, g - (row + 1) * 42];
      rr(ctx, px, py, 34, 40, 6, (i + row) % 3 ? '#cfcabd' : '#b5ae9d', P.out, 3);
      ctx.fillStyle = '#9a4038';
      ctx.fillRect(px + 3, py + 9, 28, 5);
      ctx.fillStyle = '#26282d'; // the empty cradle
      ctx.fillRect(px + 9, py + 20, 16, 13);
    }
  }
  ctx.save();
  ctx.translate(x + 0.55 * TS, g - 1.5 * TS);
  ctx.rotate(-0.05);
  rr(ctx, -96, -20, 192, 40, 3, '#e6e2d6', P.out, 3);
  ctx.font = '700 21px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9a2f28';
  ctx.fillText(LABELS.deliver, 0, 7);
  ctx.restore();
}

/** The sorting robot, stopped over three piles. The one with the robots is by far the largest. */
export function drawSorter(v: View, x: number, g: number): void {
  const { ctx } = v;
  const bit = (px: number, py: number, w: number, h: number, turn: number, color: string) => {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(turn);
    rr(ctx, -w / 2, -h / 2, w, h, 4, color, P.out, 3);
    ctx.restore();
  };
  const metal = x - 2.6 * TS;
  bit(metal, g - 12, 60, 22, 0, '#8d96a3');
  bit(metal + 16, g - 30, 40, 16, 0.4, '#6f7d8c');
  const plastic = x - 1.3 * TS;
  bit(plastic, g - 12, 46, 24, 0, '#7f9a8c');
  bit(plastic + 6, g - 32, 26, 22, 0.3, '#b98a54');
  const units = x + 1.6 * TS;
  for (const [dx, up, turn, i] of [
    [0, 0, 0.2, 0],
    [1.3, 0, -0.3, 1],
    [2.5, 0, 0.25, 2],
    [0.7, 0.95, -0.25, 2],
    [1.9, 0.95, 0.35, 0],
    [1.3, 1.8, -0.1, 1],
  ]) {
    ctx.save();
    ctx.translate(units + dx * TS, g - up * TS);
    ctx.rotate(turn);
    drawWalker(ctx, -0.5 * TS, 0, i, true, false);
    ctx.restore();
  }
  // The robot: tracks, a cabin and a long arm that points at the last pile
  const mid = x + 0.4 * TS;
  rr(ctx, mid - 50, g - 26, 100, 26, 13, '#3f3a37', P.out, 4);
  ctx.lineJoin = 'round';
  for (const [color, width] of [
    [P.out, 24],
    ['#c08a3c', 15],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(mid, g - 80);
    ctx.lineTo(mid + 20, g - 3.9 * TS);
    ctx.lineTo(mid + 1.9 * TS, g - 4 * TS);
    ctx.stroke();
  }
  rr(ctx, mid - 34, g - 96, 66, 72, 14, '#c08a3c', P.out, 3);
  rr(ctx, mid - 6, g - 86, 32, 24, 6, P.screen, P.out, 2);
  ctx.fillStyle = P.out;
  ctx.fillRect(mid + 1.9 * TS - 2, g - 4 * TS, 4, 36);
  rr(ctx, mid + 1.9 * TS - 20, g - 3.4 * TS, 40, 14, 4, P.stripe, P.out, 3);
}
