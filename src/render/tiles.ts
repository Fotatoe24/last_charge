import { WATER } from '../core/tuning';
import type { HiddenRoom } from '../systems/scanner';
import { isFalseWall, isSolid, isWater, type World } from '../world/world';
import { drawContainerTile } from './halden';
import { drawMetalTile } from './metro';
import { drawJamTile } from './puzzles';
import { drawGrateTile, drawPlateTile } from './spark';
import { drawGateTile } from './scrapyard';
import { drawThinIce } from './trips';
import { P, ROWS, rr, sx, tileColors, TS, W, type Ctx, type View } from './draw';

export function drawTiles(v: View, world: World, room: HiddenRoom): void {
  const { ctx } = v;
  const x0 = Math.floor(v.cam) - 1,
    x1 = x0 + Math.ceil(W / TS) + 2;
  // A false wall has to look like part of the wall next to it, until its room opens up.
  const looksSolid = (x: number, y: number) =>
    isSolid(world, x, y) || (isFalseWall(world, x, y) && !isOpen(room, x));
  for (let x = x0; x <= x1; x++) {
    if (x < 0) continue;
    const theme = world.themeAt?.(x) ?? world.theme;
    const tile = tileColors(theme);
    for (let y = 0; y < ROWS; y++) {
      const c = world.get(x, y);
      if (c === '.') continue;
      const px = sx(v, x),
        py = y * TS;
      if (c === '#') {
        const topOpen = y > 0 && !looksSolid(x, y - 1) && world.get(x, y - 1) !== '#';
        ctx.fillStyle = tile.fill;
        ctx.fillRect(px, py, TS + 1, TS + 1);
        if (!world.outdoor && y === 0) {
          ctx.fillStyle = '#353944';
          ctx.fillRect(px, py, TS + 1, TS + 1);
          ctx.fillStyle = P.out;
          ctx.fillRect(px, py + TS - 4, TS + 1, 4);
          continue;
        }
        if (topOpen || (y === 10 && world.get(x, 9) === '.')) {
          ctx.fillStyle = tile.top;
          ctx.fillRect(px, py, TS + 1, 12);
          ctx.fillStyle = tile.topHi;
          ctx.fillRect(px, py, TS + 1, 3);
          ctx.fillStyle = P.out;
          ctx.fillRect(px, py + 12, TS + 1, 3);
        }
        if (topOpen && (theme === 'pass' || theme === 'halden' || theme === 'bay' || theme === 'cliffs')) {
          // Deep snow with an uneven edge
          ctx.fillStyle = tile.top;
          ctx.fillRect(px, py + 10, TS + 1, 10);
          ctx.beginPath();
          ctx.ellipse(px + 18, py + 20, 20, 7, 0, 0, 7);
          ctx.ellipse(px + 46, py + 19, 15, 10, 0, 0, 7);
          ctx.fill();
        }
        if (topOpen && theme === 'highway' && x % 4 < 2) {
          ctx.fillStyle = 'rgba(214,204,160,.4)'; // faded lane line
          ctx.fillRect(px + 8, py + 5, TS - 16, 4);
        }
        ctx.fillStyle = tile.seam;
        ctx.fillRect(px, py + TS / 2, TS + 1, 2);
        if ((x + y) % 2) ctx.fillRect(px + TS / 2, py + TS / 2, 2, TS / 2);
        if (!looksSolid(x - 1, y)) {
          ctx.fillStyle = P.out;
          ctx.fillRect(px, py, 3, TS + 1);
        }
        if (!looksSolid(x + 1, y)) {
          ctx.fillStyle = P.out;
          ctx.fillRect(px + TS - 3, py, 3, TS + 1);
        }
      } else if (c === '=' && world.theme === 'downtown' && y < ROWS - 2) {
        // Shop awning: striped cloth with a scalloped edge.
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = (x * 3 + i) % 2 ? '#a39f8d' : '#7c4f47';
          ctx.fillRect(px + i * 20, py, 21, 16);
          ctx.beginPath();
          ctx.arc(px + i * 20 + 10, py + 16, 10, 0, Math.PI);
          ctx.fill();
        }
        ctx.fillStyle = P.out;
        ctx.fillRect(px, py, TS + 1, 3);
      } else if (c === '=') {
        ctx.fillStyle = P.metal;
        ctx.fillRect(px, py, TS + 1, 14);
        ctx.strokeStyle = '#6b7180';
        ctx.lineWidth = 2;
        for (let i = -10; i < TS; i += 10) {
          ctx.beginPath();
          ctx.moveTo(px + i, py + 2);
          ctx.lineTo(px + i + 10, py + 12);
          ctx.stroke();
        }
        ctx.fillStyle = P.out;
        ctx.fillRect(px, py + 13, TS + 1, 3);
        if (x % 2 === 0) {
          ctx.fillStyle = '#5c6270';
          ctx.fillRect(px + 22, py + 16, 8, TS * 1.6);
        }
      } else if (c === 's') {
        ctx.fillStyle = 'rgba(255,214,140,.16)';
        const left = Math.floor(px);
        ctx.fillRect(left, py, Math.floor(px + TS) - left, TS);
        if (isSolid(world, x, y + 1)) {
          ctx.fillStyle = 'rgba(255,226,160,.5)';
          ctx.fillRect(left, py + TS - 4, Math.floor(px + TS) - left, 4);
        }
      } else if (c === '|' || c === ':') {
        if (world.theme === 'scrapyard') drawGateTile(ctx, px, py);
        else drawDoorTile(ctx, px, py, c === ':');
      } else if (c === 'k') {
        drawContainerTile(ctx, world, x, y, px, py);
      } else if (c === 'j') {
        drawJamTile(ctx, px, py, y);
      } else if (c === 'v') {
        drawGrateTile(ctx, px, py);
      } else if (c === 'n' || c === 'o') {
        drawPlateTile(ctx, px, py, c === 'n');
      } else if (c === 'm') {
        drawMetalTile(ctx, px, py);
      } else if (c === '^') {
        drawIce(ctx, px, py);
      } else if (c === 'i') {
        drawThinIce(ctx, px, py);
      } else if (c === 'w') {
        if (isSolid(world, x, y + 1)) drawVentSteam(v, px, py + TS, x);
      } else if (c === 'b') {
        rr(ctx, px + 2, py + 2, TS - 4, TS - 2, 5, P.box, P.out, 3);
        ctx.fillStyle = '#c4aa78';
        ctx.fillRect(px + TS / 2 - 5, py + 3, 10, TS - 4);
      } else if (c === 'd') {
        rr(ctx, px + 2, py + 4, TS - 4, TS - 4, 5, '#606878', P.out, 3);
        ctx.fillStyle = '#76808f';
        ctx.fillRect(px + 3, py + 5, TS - 6, 9);
        rr(ctx, px + 10, py + 22, TS - 20, 14, 3, '#525a68');
        rr(ctx, px + 10, py + 40, TS - 20, 14, 3, '#525a68');
      }
    }
  }
  drawCars(v, world, x0 - 5, x1);
}

const isOpen = (room: HiddenRoom, x: number) => room.shown > 0.5 && x >= room.from && x <= room.to;

/** Drawn over objects, so that what is behind a false wall stays hidden. The scanner makes it see-through. */
export function drawFalseWalls(v: View, world: World, room: HiddenRoom, scanning: boolean): void {
  const { ctx } = v;
  const tile = tileColors(world.theme);
  const wall = (x: number, y: number) => isSolid(world, x, y) || isFalseWall(world, x, y);
  const x0 = Math.max(0, Math.floor(v.cam) - 1);
  ctx.save();
  for (let x = x0; x <= x0 + W / TS + 3; x++) {
    const shown = x >= room.from && x <= room.to ? room.shown : 0;
    ctx.globalAlpha = (1 - shown) * (scanning ? 0.35 : 1);
    if (ctx.globalAlpha === 0) continue;
    for (let y = 0; y < ROWS; y++) {
      if (!isFalseWall(world, x, y)) continue;
      const px = Math.floor(sx(v, x));
      const w = Math.floor(sx(v, x + 1)) - px;
      const py = y * TS;
      ctx.fillStyle = tile.fill;
      ctx.fillRect(px, py, w, TS);
      ctx.fillStyle = tile.seam;
      ctx.fillRect(px, py + TS / 2, w, 2);
      if ((x + y) % 2) ctx.fillRect(px + TS / 2, py + TS / 2, 2, TS / 2);
      ctx.fillStyle = P.out;
      if (!wall(x - 1, y)) ctx.fillRect(px, py, 3, TS);
      if (!wall(x + 1, y)) ctx.fillRect(px + w - 3, py, 3, TS);
    }
  }
  ctx.restore();
}

function drawDoorTile(ctx: Ctx, px: number, py: number, remote: boolean): void {
  ctx.fillStyle = remote ? '#5c6f86' : '#7c828c';
  ctx.fillRect(px + 6, py, TS - 12, TS + 1);
  ctx.fillStyle = remote ? P.teal : '#d2a546';
  ctx.fillRect(px + 14, py + 8, TS - 28, 8);
  ctx.fillStyle = P.out;
  ctx.fillRect(px + 4, py, 4, TS + 1);
  ctx.fillRect(px + TS - 8, py, 4, TS + 1);
  ctx.fillRect(px + 6, py + TS - 3, TS - 12, 3);
}

function drawIce(ctx: Ctx, px: number, py: number): void {
  ctx.fillStyle = '#8fb4cc';
  ctx.fillRect(px, py, TS + 1, TS + 1);
  ctx.fillStyle = '#c4e0ee';
  ctx.fillRect(px, py, TS + 1, 10);
  ctx.fillStyle = P.out;
  ctx.fillRect(px, py, TS + 1, 3);
  ctx.strokeStyle = 'rgba(255,255,255,.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(px + 12, py + 40);
  ctx.lineTo(px + 28, py + 18);
  ctx.moveTo(px + 30, py + 46);
  ctx.lineTo(px + 50, py + 20);
  ctx.stroke();
}

/** Warm air rising from a grate in the snow. */
function drawVentSteam({ ctx, time, calm }: View, px: number, ground: number, seed: number): void {
  rr(ctx, px + 6, ground - 8, TS - 12, 10, 3, '#4a5060', P.out, 2);
  for (let i = 0; i < 4; i++) {
    const t = ((calm ? 0 : time * 0.28) + i / 4 + seed * 0.37) % 1;
    ctx.fillStyle = `rgba(255,214,170,${(0.4 * (1 - t)).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(px + TS / 2 + Math.sin(t * 6 + seed) * 12, ground - 14 - t * 4.6 * TS, 12 + t * 20, 0, 7);
    ctx.fill();
  }
}

const CAR_COLORS = ['#7d5a4c', '#5a6f7d', '#7b7a5c', '#6d6470'];

/** One car per group of `c` tiles: a body, and a cabin where there is a shorter row on top. */
function drawCars(v: View, world: World, x0: number, x1: number): void {
  const { ctx } = v;
  for (let y = 1; y < ROWS; y++) {
    for (let x = Math.max(0, x0); x <= x1; x++) {
      if (world.get(x, y) !== 'c' || world.get(x - 1, y) === 'c') continue;
      let n = 1;
      while (world.get(x + n, y) === 'c') n++;
      const px = sx(v, x);
      const py = y * TS;
      const w = n * TS;
      const cabin = world.get(x, y + 1) === 'c';
      const color = CAR_COLORS[(cabin ? x - 1 : x) % CAR_COLORS.length];
      if (cabin) {
        ctx.beginPath();
        ctx.moveTo(px + 2, py + TS + 2);
        ctx.lineTo(px + 14, py + 2);
        ctx.lineTo(px + w - 14, py + 2);
        ctx.lineTo(px + w - 2, py + TS + 2);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = P.out;
        ctx.lineWidth = 3;
        ctx.stroke();
        rr(ctx, px + 20, py + 12, w / 2 - 25, TS - 18, 4, '#27302f');
        rr(ctx, px + w / 2 + 5, py + 12, w / 2 - 25, TS - 18, 4, '#27302f');
      } else {
        for (const wheel of [px + 0.7 * TS, px + w - 0.7 * TS]) {
          ctx.fillStyle = '#1b1e22';
          ctx.beginPath();
          ctx.arc(wheel, py + TS - 6, 17, 0, 7);
          ctx.fill();
        }
        rr(ctx, px + 2, py + 2, w - 4, TS - 16, 10, color, P.out, 3);
        rr(ctx, px + w - 16, py + 14, 10, 12, 3, '#c9c3a2');
        ctx.fillStyle = 'rgba(0,0,0,.18)';
        ctx.fillRect(px + 5, py + TS - 28, w - 10, 11);
      }
    }
  }
}

/** Water is drawn over Kip, so he stands in it. */
export function drawWater(v: View, world: World): void {
  const { ctx } = v;
  const x0 = Math.max(0, Math.floor(v.cam) - 1);
  const drop = WATER.surface * TS;
  for (let x = x0; x <= x0 + Math.ceil(W / TS) + 2; x++) {
    for (let y = 0; y < ROWS; y++) {
      if (!isWater(world, x, y) && !(world.get(x, y) === 'c' && y === ROWS - 2)) continue;
      const surface = !isWater(world, x, y - 1) && !'^i'.includes(world.get(x, y - 1));
      const px = Math.floor(sx(v, x));
      const w = Math.floor(sx(v, x + 1)) - px; // see-through, so tiles must not overlap
      const py = y * TS + (surface ? drop : 0);
      ctx.fillStyle = world.theme !== 'downtown' ? 'rgba(72,112,136,.5)' : 'rgba(60,80,96,.78)';
      ctx.fillRect(px, py, w, (y + 1) * TS - py);
      if (!surface) continue;
      ctx.fillStyle = 'rgba(150,180,184,.75)';
      ctx.fillRect(px, py, w, 3);
      const drift = v.calm ? 0 : Math.sin(v.time * 1.3 + x * 1.7) * 9;
      ctx.fillStyle = 'rgba(150,180,184,.3)';
      ctx.fillRect(px + 14 + drift, py + 13, 26, 3);
    }
  }
}
