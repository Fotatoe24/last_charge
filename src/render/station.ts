import { drawSeedling } from './workers';
import { hasSeedling } from '../systems/workers';
import { ROOF, ROOK } from '../core/tuning';
import { isRookWaiting } from '../systems/delivery';
import { isFaltering } from '../systems/trips';
import { isHeld } from '../systems/roof';
import { drawRookBody } from './metro';
import { STORY } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { isPowered } from '../systems/station';
import { hasWarmth, lineNow } from '../systems/talk';
import { findWarden } from '../systems/warden';
import { drawDock, drawWarden } from './warden';
import type { World } from '../world/world';
import { H, P, rr, sx, TS, W, type Ctx, type View } from './draw';
import { drawVesper } from './vesper';

const FLOOR = STORY.floorRow * TS;

/** Frosted glass domes with snow against them, or the bare steel of the generator hall. */
export function drawStation(v: View, world: Pick<World, 'cold'>): void {
  if (world.cold) return drawHall(v);
  drawDomes(v);
}

/** `snowing` 0 to 1. */
export function drawDomes(v: View, snowing = 1): void {
  const { ctx } = v;
  ctx.fillStyle = '#a9b8c2';
  ctx.fillRect(0, 0, W, H);
  const span = 13;
  const first = Math.floor(v.cam / span) - 1;
  for (let i = first; i < first + 4; i++) {
    const cx = sx(v, i * span + span / 2);
    const r = (span / 2) * TS - 8;
    ctx.fillStyle = '#c6d3db';
    ctx.strokeStyle = '#7d8d98';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(cx, FLOOR, r, 8.4 * TS, 0, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 3;
    for (const f of [0.33, 0.7]) {
      ctx.beginPath();
      ctx.ellipse(cx, FLOOR, r * f, 8.4 * TS, 0, Math.PI, 0);
      ctx.stroke();
    }
    for (const y of [0.35, 0.68]) {
      const half = r * Math.sqrt(1 - y * y);
      ctx.beginPath();
      ctx.moveTo(cx - half, FLOOR - 8.4 * TS * y);
      ctx.lineTo(cx + half, FLOOR - 8.4 * TS * y);
      ctx.stroke();
    }
    // Snow drifted up outside the glass
    ctx.fillStyle = 'rgba(238,244,248,.8)';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.45, FLOOR, r * 0.5, 1.7 * TS, 0, Math.PI, 0);
    ctx.ellipse(cx + r * 0.5, FLOOR, r * 0.44, 1.1 * TS, 0, Math.PI, 0);
    ctx.fill();
  }
  // The blizzard outside the glass
  ctx.fillStyle = 'rgba(255,255,255,.6)';
  const time = v.calm ? 0 : v.time;
  for (let i = 0; i < 70 * snowing; i++) {
    const depth = 0.4 + (i % 7) / 10;
    const fx = i * 173 - time * 420 * depth - v.cam * TS * 0.5;
    const fy = i * 97 + time * 80 * depth;
    ctx.fillRect(wrap(fx, W + 40) - 40, wrap(fy, FLOOR), 26 * depth, 2 + depth * 2);
  }
  ctx.fillStyle = 'rgba(40,56,68,.16)';
  ctx.fillRect(0, FLOOR - 0.45 * TS, W, 0.45 * TS);
}

const wrap = (n: number, size: number) => ((n % size) + size) % size;

function drawHall(v: View): void {
  const { ctx } = v;
  ctx.fillStyle = '#5b6772';
  ctx.fillRect(0, 0, W, H);
  const first = Math.floor(v.cam) - 1;
  for (let x = first; x < first + 24; x++) {
    const px = sx(v, x);
    if (x % 5 === 0) {
      rr(ctx, px, TS, 22, FLOOR - TS, 2, '#6d7a86', '#48525b', 3);
      ctx.fillStyle = '#48525b';
      for (let y = 1.5; y < 10; y += 1.2) ctx.fillRect(px + 8, y * TS, 6, 6);
    }
    if (x % 10 === 7) {
      // Icicles and frost on a cable tray
      ctx.fillStyle = '#48525b';
      ctx.fillRect(px, 1.7 * TS, 4 * TS, 10);
      ctx.fillStyle = '#c9dbe6';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(px + i * 38, 1.7 * TS + 10);
        ctx.lineTo(px + i * 38 + 12, 1.7 * TS + 10);
        ctx.lineTo(px + i * 38 + 6, 1.7 * TS + 30 + ((x + i * 5) % 4) * 9);
        ctx.fill();
      }
    }
  }
}

export function drawBeds(ctx: Ctx, x: number, g: number): void {
  for (let i = 0; i < 3; i++) {
    const left = x + (i * 3.1 - 4) * TS;
    rr(ctx, left, g - 0.75 * TS, 2.5 * TS, 0.35 * TS, 4, '#e4e9ec', P.out, 3);
    rr(ctx, left + 0.8 * TS, g - 0.8 * TS, 1.7 * TS, 0.34 * TS, 4, '#6f93a8', P.out, 3);
    rr(ctx, left + 0.1 * TS, g - 0.95 * TS, 0.6 * TS, 0.25 * TS, 5, '#f6f8f9', P.out, 2);
    ctx.fillStyle = '#596771';
    ctx.fillRect(left + 8, g - 0.4 * TS, 6, 0.4 * TS);
    ctx.fillRect(left + 2.4 * TS - 8, g - 0.4 * TS, 6, 0.4 * TS);
    ctx.fillRect(left - 4, g - 1.2 * TS, 6, 1.2 * TS);
  }
  // The list of names
  rr(ctx, x, g - 3.1 * TS, 1.1 * TS, 1.4 * TS, 3, '#f1efe6', P.out, 3);
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = '#7c7a70';
    ctx.fillRect(x + 10, g - 2.95 * TS + i * 11, 40 - ((i * 7) % 13), 3);
    if (i === 6) continue;
    ctx.fillStyle = '#b0443c';
    ctx.fillRect(x + 7, g - 2.95 * TS + i * 11 + 1, 46, 2);
  }
}

export function drawGreenhouse(ctx: Ctx, x: number, g: number): void {
  for (let i = 0; i < 4; i++) drawPlanter(ctx, x + (i * 2.7 - 4.8) * TS, g, i, 0);
}

/** A raised bed. `alive` is 0 for dead stems, up to 1 for fully grown plants. */
export function drawPlanter(ctx: Ctx, left: number, g: number, seed: number, alive: number, count = 4): void {
  rr(ctx, left, g - 0.95 * TS, 2.3 * TS, 0.45 * TS, 4, '#8a6a46', P.out, 3);
  ctx.fillStyle = '#4b3a2c';
  ctx.fillRect(left + 5, g - 0.92 * TS, 2.3 * TS - 10, 8);
  ctx.fillStyle = '#596771';
  ctx.fillRect(left + 12, g - 0.5 * TS, 7, 0.5 * TS);
  ctx.fillRect(left + 2.3 * TS - 19, g - 0.5 * TS, 7, 0.5 * TS);
  const top = g - 0.95 * TS;
  for (let p = 0; p < count; p++) {
    const px = left + (count === 1 ? 1.15 * TS : 20 + p * 32);
    const tall = 20 + ((seed * 5 + p * 7) % 4) * 7;
    ctx.lineWidth = 3;
    ctx.strokeStyle = alive > 0 ? '#4f8a48' : '#7d6a4e';
    ctx.fillStyle = alive > 0 ? '#6fb35e' : '#8f7a58';
    if (alive <= 0) {
      // Dead stems hang over.
      ctx.beginPath();
      ctx.moveTo(px, top);
      ctx.quadraticCurveTo(px + 2, top - tall, px + 15, top - tall * 0.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(px + 15, top - tall * 0.4, 7, 3.5, 1, 0, 7);
      ctx.fill();
      continue;
    }
    const height = tall * 2.2 * alive;
    ctx.beginPath();
    ctx.moveTo(px, top);
    ctx.lineTo(px, top - height);
    ctx.stroke();
    // Two leaves at first, then more pairs up the stem.
    const pairs = alive > 0.6 ? 3 : alive > 0.3 ? 2 : 1;
    for (let l = 0; l < pairs; l++) {
      const ly = top - height * (1 - l * 0.3);
      const size = Math.min(1, 0.25 + alive);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(px + side * 9 * size, ly, 10 * size, 5 * size, side * -0.5, 0, 7);
        ctx.fill();
      }
    }
  }
}

/** The transmitter Vesper has been wired into for years. */
export function drawTransmitter(v: View, x: number, g: number, on: boolean): void {
  const { ctx } = v;
  rr(ctx, x + 1.2 * TS, g - 4.4 * TS, 3.4 * TS, 4.4 * TS, 8, '#5d6c77', P.out, 4);
  rr(ctx, x + 1.5 * TS, g - 4.05 * TS, 2.8 * TS, 1.4 * TS, 5, '#141820', P.out, 3);
  ctx.strokeStyle = on ? P.teal : '#3d6e66';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const px = x + 1.6 * TS + i * 3.9;
    const wave = Math.sin(i * 0.9 - (v.calm ? 0 : v.time * 5)) * (on ? 20 : 6) * Math.sin((i / 40) * Math.PI);
    if (i) ctx.lineTo(px, g - 3.35 * TS + wave);
    else ctx.moveTo(px, g - 3.35 * TS + wave);
  }
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    rr(ctx, x + 1.55 * TS + i * 27, g - 2.3 * TS, 18, 18, 9, i % 3 === 1 ? P.amber : '#7e8c96', P.out, 2);
  }
  rr(ctx, x + 1.5 * TS, g - 1.7 * TS, 2.8 * TS, 1.2 * TS, 4, '#4d5b65', P.out, 3);
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + 3 * TS, g - 4.4 * TS);
  ctx.lineTo(x + 3 * TS, TS);
  ctx.stroke();
}

function drawWires(ctx: Ctx, x: number, g: number): void {
  ctx.lineWidth = 5;
  for (const [i, color] of ['#b0443c', '#d2a546', '#2f3a42'].entries()) {
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + (0.55 + i * 0.05) * TS, g - (1.9 - i * 0.2) * TS);
    ctx.quadraticCurveTo(x + 1.1 * TS, g - (0.7 - i * 0.2) * TS, x + 1.5 * TS, g - (1.4 - i * 0.3) * TS);
    ctx.stroke();
  }
}

export function drawStationObject(v: View, game: Game, o: Obj): void {
  const { ctx } = v;
  const x = sx(v, o.x);
  const g = o.floor * TS;
  switch (o.kind) {
    case 'vesper': {
      if (game.world.dark || game.vesper) return;
      const on = isPowered(game.save);
      const { talk } = game.visit;
      const weak = isFaltering(game.save) && !(talk && hasWarmth(talk));
      drawTransmitter(v, x, g, !weak);
      const line = lineNow(talk);
      const awake = o.done || game.save.flags.resolved.includes(o.id) || (talk !== null && hasWarmth(talk));
      const face = game.kip.x > o.x ? 1 : -1;
      const flicker = v.calm || v.time % 3 > 0.2 ? 0.16 : 0.05;
      drawVesper(v, x + 0.5 * TS, g, {
        face,
        walkT: 0,
        power: on ? 0.7 : weak ? flicker * 0.7 : awake ? 0.45 : flicker + 0.5 * game.visit.lastLight,
        chestOpen: line === 'VO_VESPER_SEEDS',
      });
      drawWires(ctx, x, g);
      if (game.save.flags.seedling && !hasSeedling(game)) drawSeedling(ctx, x + 1.9 * TS, g);
      // Rook has followed the light too, and waits to make its offer.
      if (on && game.save.flags.rookState === 'freed') {
        ctx.save();
        ctx.translate(x + 7 * TS, g);
        drawRookBody(v, ROOK_HERE, 1, 0);
        ctx.restore();
      }
      break;
    }
    case 'delivery':
      drawDelivery(v, game, o);
      break;
    case 'warden':
      drawWarden(v, game, o);
      break;
    case 'dock':
      drawDock(ctx, x, g, o.done || game.save.flags.wardenMethod === 'thruster', !findWarden(game)?.done);
      break;
    case 'roof':
      drawRoof(v, o, isHeld(game));
      break;
    case 'generator':
      drawGenerator(v, x, g, isPowered(game.save));
      break;
    case 'junction':
      rr(ctx, x, g - 1.5 * TS, TS, 1.1 * TS, 5, '#6d7a86', P.out, 3);
      ctx.fillStyle = '#48525b';
      ctx.fillRect(x + 26, g - 0.4 * TS, 8, 0.4 * TS);
      ctx.fillStyle = o.done ? P.teal : P.red;
      ctx.fillRect(x + 14, g - 1.32 * TS, 32, 9);
      ctx.fillStyle = '#1f2328';
      ctx.fillRect(x + 18, g - 0.95 * TS, 8, 14);
      ctx.fillRect(x + 34, g - 0.95 * TS, 8, 14);
      break;
    case 'lever':
      rr(ctx, x + 4, g - 3.6 * TS, 52, 0.8 * TS, 5, '#6d7a86', P.out, 3);
      ctx.save();
      ctx.translate(x + 30, g - 3.2 * TS);
      ctx.rotate(o.done ? 0.9 : -0.9);
      rr(ctx, -5, -40, 10, 42, 4, '#4a5060', P.out, 2);
      rr(ctx, -9, -50, 18, 16, 8, P.red, P.out, 2);
      ctx.restore();
      break;
    case 'swing':
      // Hazard stripes at the edge of the broken walkway
      ctx.fillStyle = '#d2a546';
      for (let i = 0; i < 4; i++) ctx.fillRect(x + i * 40, g + 3, 20, 6);
      break;
    case 'doorPanel':
      rr(ctx, x + 12, g - 1.7 * TS, 36, 50, 5, '#4a5060', P.out, 3);
      ctx.fillStyle = game.world.get(o.x + 2, o.floor - 1) === ':' ? P.red : P.teal;
      ctx.fillRect(x + 20, g - 1.55 * TS, 20, 8);
      break;
  }
}

const ROOK_HERE = { stripped: false };

/** The station's outer door, tall enough for machines. Rook stands in it with a battery in its claw. */
function drawDelivery(v: View, game: Game, o: Obj): void {
  const { ctx } = v;
  const x = sx(v, o.x + 0.5);
  const g = o.floor * TS;
  const waiting = isRookWaiting(game.save);
  const leaving = o.done && o.since < ROOK.leaves;
  const open = waiting || leaving;
  const left = x - 3.6 * TS;
  const top = g - 7.4 * TS;
  rr(ctx, left - 16, top - 16, 7.2 * TS + 32, 7.4 * TS + 16, 6, '#6d7a86', P.out, 4);
  ctx.fillStyle = open ? '#26323f' : '#8b99a4';
  ctx.fillRect(left, top, 7.2 * TS, 7.4 * TS);
  if (!open) {
    ctx.fillStyle = '#7a8893';
    for (let y = top + 34; y < g; y += 40) ctx.fillRect(left, y, 7.2 * TS, 5);
    return;
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, 7.2 * TS, 7.4 * TS);
  ctx.clip();
  // Night and snow outside, blowing in
  ctx.fillStyle = 'rgba(255,255,255,.7)';
  for (let i = 0; i < 34; i++) {
    const t = v.calm ? 0 : v.time * (260 + (i % 5) * 60);
    ctx.fillRect(left + wrap(i * 97 - t, 7.2 * TS + 40) - 40, top + ((i * 61) % (7.2 * TS)), 22, 3);
  }
  const gone = leaving ? o.since : 0;
  ctx.save();
  ctx.translate(x + 0.5 * TS - gone * ROOK.speed * TS, g); // back south
  drawRookBody(v, ROOK_HERE, 0.75, gone);
  ctx.restore();
  ctx.restore();
  if (!waiting) return;
  // The battery it holds out
  const by = g - 1.75 * TS;
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 20;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 1.6 * TS, g - 3 * TS);
  ctx.lineTo(x - 2.9 * TS, by - 6);
  ctx.stroke();
  ctx.strokeStyle = '#8a4b32';
  ctx.lineWidth = 13;
  ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.save();
  ctx.shadowColor = P.teal;
  ctx.shadowBlur = v.calm ? 14 : 14 + Math.sin(v.time * 3) * 5;
  rr(ctx, x - 3.4 * TS, by, 0.8 * TS, 0.95 * TS, 7, P.pack, P.out, 3);
  ctx.restore();
  ctx.fillStyle = P.stripe;
  ctx.fillRect(x - 3.4 * TS + 4, by + 11, 0.8 * TS - 8, 6);
  ctx.fillStyle = P.teal;
  for (let i = 0; i < 2; i++) ctx.fillRect(x - 3.4 * TS + 11, by + 25 + i * 12, 0.8 * TS - 22, 8);
}

/** The storm has the station: red lamps under the domes, and snow blowing through the broken glass. */
export function drawStormInside(v: View): void {
  const { ctx } = v;
  const pulse = v.calm ? 0.6 : 0.35 + 0.35 * Math.sin(v.time * 2.2);
  for (let i = Math.floor(v.cam / 13) - 1; i < v.cam / 13 + 3; i++) {
    const x = sx(v, i * 13 + 13);
    ctx.save();
    ctx.shadowColor = P.red;
    ctx.shadowBlur = 90 * pulse;
    rr(ctx, x - 20, TS, 40, 15, 4, pulse > 0.25 ? P.red : '#7a3a36', P.out, 3);
    if (pulse > 0.25) ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(236,243,248,.5)';
  for (let i = 0; i < 46; i++) {
    const depth = 0.5 + (i % 6) / 8;
    const fx = i * 211 - (v.calm ? 0 : v.time * 640 * depth) - v.cam * TS * depth;
    const fy = i * 83 + (v.calm ? 0 : v.time * 130 * depth);
    ctx.fillRect(wrap(fx, W + 60) - 60, wrap(fy, FLOOR), 34 * depth, 3);
  }
}

/** The ceiling over the generator: cracked, held up by Rook, or on the floor. */
function drawRoof(v: View, o: Obj, held: boolean): void {
  const { ctx } = v;
  const x = sx(v, o.x + 0.5);
  const g = o.floor * TS;
  if (!o.done) {
    ctx.strokeStyle = '#1f262c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (const [dx, dy] of [
      [-2.6, 0.9],
      [0.8, 1.3],
      [3.2, 0.8],
    ]) {
      ctx.moveTo(x + dx * TS, TS);
      ctx.lineTo(x + (dx + 0.25) * TS, TS + dy * 30);
      ctx.lineTo(x + (dx - 0.1) * TS, TS + dy * 60);
    }
    ctx.stroke();
    return;
  }
  if (held) {
    // Rook runs in from the dark, and the roof comes to rest on its back.
    const away = 9 * Math.max(0, 1 - o.since / 0.7);
    const sag = Math.min(1, Math.max(0, o.since / 0.5 - 1));
    ctx.save();
    ctx.translate(x - away * TS, g);
    ctx.scale(-1, 1);
    drawRookBody(v, ROOK_HERE, 0.94, away);
    ctx.restore();
    const y = g - (6.6 - 0.75 * sag) * TS;
    slab(ctx, x - 1.6 * TS, y, 4.2, 0.7, 0.05 * sag);
    slab(ctx, x + 2 * TS, y + 6, 3.4, 0.6, -0.08 * sag);
    return;
  }
  for (const s of ROOF.slabs) {
    const sx0 = x + s.x * TS;
    const left = s.at - o.since;
    if (left > ROOF.drop) {
      // Dust marks the spot where the next one comes down.
      ctx.fillStyle = 'rgba(214,222,228,.5)';
      for (let i = 0; i < 6; i++) {
        const fall = v.calm ? i / 6 : (v.time * 1.4 + i / 6) % 1;
        ctx.fillRect(sx0 + (((i * 37) % 11) - 5) * 9, TS + fall * (g - TS), 4, 12);
      }
      ctx.fillStyle = 'rgba(255,90,78,.35)';
      ctx.fillRect(sx0 - ROOF.reach * TS, g - 5, ROOF.reach * 2 * TS, 5);
      continue;
    }
    const p = Math.min(1, 1 - left / ROOF.drop);
    slab(ctx, sx0, TS + (g - 0.3 * TS - TS) * p * p, 2.2, 0.6, 0.08 * Math.sign(s.x));
  }
}

function slab(ctx: Ctx, x: number, y: number, w: number, h: number, turn: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  rr(ctx, (-w / 2) * TS, (-h / 2) * TS, w * TS, h * TS, 5, '#5a6772', P.out, 4);
  ctx.fillStyle = '#76848f';
  ctx.fillRect((-w / 2) * TS + 6, (-h / 2) * TS + 5, w * TS - 12, 6);
  ctx.restore();
}

function drawGenerator(v: View, x: number, g: number, on: boolean): void {
  const { ctx } = v;
  const shake = on && !v.calm ? Math.sin(v.time * 50) * 1.2 : 0;
  const left = x - 1.4 * TS + shake;
  rr(ctx, left, g - 2.9 * TS, 4.6 * TS, 2.9 * TS, 10, '#6b7a4e', P.out, 4);
  rr(ctx, left + 14, g - 2.65 * TS, 1.5 * TS, 1.5 * TS, 45, '#3b4430', P.out, 3);
  ctx.save();
  ctx.translate(left + 14 + 0.75 * TS, g - 1.9 * TS);
  if (on && !v.calm) ctx.rotate(v.time * 9);
  ctx.fillStyle = '#93a37a';
  for (let i = 0; i < 5; i++) {
    ctx.rotate((Math.PI * 2) / 5);
    ctx.fillRect(-5, -36, 10, 36);
  }
  ctx.restore();
  for (let i = 0; i < 3; i++) {
    const fx = left + 2 * TS + i * 44;
    // Three empty bays, until the parts are in
    rr(ctx, fx, g - 2.4 * TS, 32, 56, 4, '#1f2328', P.out, 3);
    if (on) rr(ctx, fx + 5, g - 2.3 * TS, 22, 44, 3, ['#7f9aa3', '#c9803e', '#59637a'][i], P.out, 2);
  }
  rr(ctx, left + 2 * TS, g - 1.15 * TS, 2.2 * TS, 0.6 * TS, 4, on ? '#2c5a50' : '#20232a', P.out, 3);
  if (on) {
    ctx.fillStyle = P.teal;
    ctx.fillRect(left + 2 * TS + 10, g - 0.95 * TS, 2.2 * TS - 20, 9);
  }
}

/** The lift and Vesper, drawn behind Kip. */
export function drawDuoBehind(v: View, game: Game): void {
  const { ctx } = v;
  const { world, visit, vesper, kip } = game;
  for (let x = Math.max(0, Math.floor(v.cam) - 1); x < v.cam + W / TS + 1; x++) {
    if (world.get(x, STORY.floorRow) !== '-') continue;
    const px = sx(v, x);
    const y = visit.liftY * TS;
    ctx.fillStyle = '#2f3a44';
    ctx.fillRect(px + 24, y, 12, (STORY.floorRow + 1) * TS - y);
    rr(ctx, px, y, TS + 1, 20, 2, '#d2a546', P.out, 3);
  }
  if (!vesper) return;
  const cx = sx(v, vesper.x + vesper.w / 2);
  const ground = (vesper.y + vesper.h) * TS;
  let reach: { x: number; y: number } | undefined;
  let face = vesper.face;
  if (visit.swing) {
    // The hand follows Kip for as long as the arm can reach.
    face = 1;
    const dx = kip.x + 0.5 - (vesper.x + vesper.w / 2) - 0.36;
    const dy = kip.y + 0.3 - (vesper.y + 1);
    const far = Math.max(1, Math.hypot(dx, dy) / 3.6);
    reach = { x: dx / far, y: dy / far };
  } else if (world.get(Math.floor(vesper.x + vesper.w + 0.6), STORY.floorRow - 3) === '#' && face === 1) {
    reach = { x: 0.75, y: -0.35 }; // pushing the blast door up
  }
  drawVesper(v, cx, ground, { face, walkT: vesper.walkT, power: 0.85, reach });
  if (game.mode !== 'story') return;
  // A small marker over whichever robot the player controls
  const active = visit.asVesper ? vesper : kip;
  const mx = sx(v, active.x + active.w / 2);
  const my = (active.y - (visit.asVesper ? 0.35 : 0.9)) * TS;
  ctx.fillStyle = P.amber;
  ctx.beginPath();
  ctx.moveTo(mx - 9, my - 8);
  ctx.lineTo(mx + 9, my - 8);
  ctx.lineTo(mx, my + 5);
  ctx.fill();
}
