import { SKYLINE_WIDTH, skyline } from '../world/deco';
import { ENDLESS, SUNSET } from '../core/tuning';
import { lampLight } from '../systems/sunset';
import { ZONES } from '../modes/endless';
import { OUTDOOR, type World } from '../world/world';
import { drawStation } from './station';
import { drawDamWalls } from './dam';
import { drawTunnel } from './metro';
import { drawStormSky } from './relay';
import { drawYard } from './scrapyard';
import { drawCamp } from './halden';
import { drawBasement, drawBay, drawCliffs } from './trips';
import { drawMountains } from './pass';
import { drawSuburbs } from './highway';
import { H, P, rr, sx, THEME_COLORS, TS, W, type Ctx, type View } from './draw';

const SKYLINE_LAYERS = [
  { far: true, k: 0.15, c: '#262a38' },
  { far: false, k: 0.35, c: '#2e3344' },
];
type Backdrop = Pick<World, 'theme' | 'outdoor' | 'deco' | 'cold'>;
const ZONE_BACKDROPS: readonly Backdrop[] = ZONES.map((theme) => ({
  theme,
  outdoor: OUTDOOR.has(theme),
  deco: null,
}));
let layer: Ctx | null = null;

/** Endless: the background of the current zone, blending into the next around the border. */
export function drawZones(v: View, kipX: number): void {
  const metres = Math.max(0, kipX - ENDLESS.spawnX);
  const border = Math.round(metres / ENDLESS.zoneLength);
  const t = (metres - border * ENDLESS.zoneLength) / ENDLESS.zoneFade + 0.5;
  const zone = (i: number) => ZONE_BACKDROPS[i % ZONES.length];
  if (border === 0 || t >= 1) return drawZone(v, zone(border));
  drawZone(v, zone(border - 1));
  if (t <= 0) return;
  if (!layer) {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    layer = c.getContext('2d')!;
  }
  drawZone({ ...v, ctx: layer }, zone(border));
  v.ctx.globalAlpha = t;
  v.ctx.drawImage(layer.canvas, 0, 0);
  v.ctx.globalAlpha = 1;
}

function drawZone(v: View, zone: Backdrop): void {
  drawBackground(v, zone);
  if (zone.theme !== 'dam') return;
  // Darker below the walkways, so that a gap never looks like floor.
  v.ctx.fillStyle = 'rgba(6,9,14,.55)';
  v.ctx.fillRect(0, ENDLESS.topMin * TS, W, H);
}

export function drawBackground(v: View, world: Backdrop, night = 0, daylight = 0, sunset = 0): void {
  const { ctx } = v;
  const th = THEME_COLORS[world.theme];
  if (world.outdoor) {
    ctx.fillStyle = th.wall;
    ctx.fillRect(0, 0, W, H);
    if (world.theme === 'downtown') return drawFloodedCity(v);
    if (world.theme === 'highway') return drawSuburbs(v, night);
    if (world.theme === 'scrapyard') return drawYard(v);
    if (world.theme === 'relay') return drawStormSky(v);
    if (world.theme === 'halden') return drawCamp(v);
    if (world.theme === 'pass') return drawMountains(v);
    if (world.theme === 'bay') return drawBay(v);
    if (world.theme === 'cliffs') return drawCliffs(v);
    if (daylight > 0) drawEvening(ctx, daylight);
    // moon
    ctx.fillStyle = '#3a3f52';
    ctx.globalAlpha = 1 - daylight;
    ctx.beginPath();
    ctx.arc(1040, 120, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    for (const layer of SKYLINE_LAYERS) {
      ctx.fillStyle = layer.c;
      const off = (v.cam * TS * layer.k) % SKYLINE_WIDTH;
      for (const b of skyline) {
        if (b.far !== layer.far) continue;
        for (let rep = 0; rep <= SKYLINE_WIDTH; rep += SKYLINE_WIDTH) {
          const x = b.x - off + rep;
          if (x > W || x + b.w < 0) continue;
          ctx.fillRect(x, 600 - b.h * (layer.far ? 1 : 0.75), b.w, 400);
          if (!layer.far) {
            ctx.fillStyle = '#272b39';
            for (let wy = 600 - b.h * 0.75 + 20; wy < 600; wy += 34)
              for (let wx = x + 14; wx < x + b.w - 14; wx += 28) ctx.fillRect(wx, wy, 12, 16);
            ctx.fillStyle = layer.c;
          }
        }
      }
    }
    if (sunset > 0) drawStreetlights(v, sunset);
    return;
  }
  if (world.theme === 'station') return drawStation(v, world);
  if (world.theme === 'dam') return drawDamWalls(v);
  if (world.theme === 'metro') return drawTunnel(v);
  if (world.theme === 'basement') return drawBasement(v);
  ctx.fillStyle = th.wall;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = th.seam;
  ctx.lineWidth = 3;
  const startX = Math.floor(v.cam);
  for (let x = startX; x < startX + 24; x++) {
    if (x % 4 === 0) {
      ctx.beginPath();
      ctx.moveTo(sx(v, x), TS);
      ctx.lineTo(sx(v, x), 10 * TS);
      ctx.stroke();
    }
  }
  if (world.theme === 'storage') {
    ctx.strokeStyle = '#26292e';
    for (let y = 1; y < 10; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * TS);
      ctx.lineTo(W, y * TS);
      ctx.stroke();
    }
  }
  if (world.theme === 'break') {
    ctx.strokeStyle = '#333a45';
    ctx.lineWidth = 2;
    for (let y = 1; y < 10; y += 0.5) {
      ctx.beginPath();
      ctx.moveTo(0, y * TS);
      ctx.lineTo(W, y * TS);
      ctx.stroke();
    }
    for (let x = startX; x < startX + 24; x += 0.5) {
      ctx.beginPath();
      ctx.moveTo(sx(v, x), TS);
      ctx.lineTo(sx(v, x), 10 * TS);
      ctx.stroke();
    }
  }
  // baseboard
  ctx.fillStyle = 'rgba(0,0,0,.22)';
  ctx.fillRect(0, 9.55 * TS, W, 0.45 * TS);
  const d = world.deco;
  if (!d) return;
  for (const x of d.windows) {
    if (sx(v, x) > W || sx(v, x + 2.4) < 0) continue;
    rr(ctx, sx(v, x), 2.6 * TS, 2.4 * TS, 2.4 * TS, 6, '#6a7080', P.out, 3);
    ctx.fillStyle = '#141824';
    ctx.fillRect(sx(v, x) + 10, 2.6 * TS + 10, 2.4 * TS - 20, 2.4 * TS - 20);
    ctx.fillStyle = '#22293a';
    [
      [0.1, 0.9],
      [0.5, 1.4],
      [0.95, 0.7],
      [1.35, 1.6],
      [1.8, 1.1],
    ].forEach(([bx, bh]) =>
      ctx.fillRect(sx(v, x) + 10 + bx * TS, 5.0 * TS - 10 - bh * TS * 0.7, 0.36 * TS, bh * TS * 0.7),
    );
    ctx.fillStyle = '#6a7080';
    ctx.fillRect(sx(v, x) + 1.2 * TS - 3, 2.6 * TS, 6, 2.4 * TS);
  }
  for (const x of d.racks) {
    if (sx(v, x) > W || sx(v, x + 1.6) < 0) continue;
    if (world.theme === 'server') {
      rr(ctx, sx(v, x), 3 * TS, 1.6 * TS, 7 * TS, 6, '#22252c', P.out, 3);
      for (let y = 3.3; y < 9.7; y += 0.6) {
        rr(ctx, sx(v, x) + 8, y * TS, 1.6 * TS - 16, 0.45 * TS, 3, '#2a2e36');
        ctx.fillStyle = Math.floor((v.calm ? 0 : v.time * 2) + x + y * 3) % 7 === 0 ? '#ff5a4e' : '#3a3f48';
        ctx.beginPath();
        ctx.arc(sx(v, x) + 18, y * TS + 13, 3, 0, 7);
        ctx.fill();
      }
    } else {
      ctx.strokeStyle = '#5a606c';
      ctx.lineWidth = 5;
      [sx(v, x) + 4, sx(v, x) + 2 * TS - 4].forEach((px) => {
        ctx.beginPath();
        ctx.moveTo(px, 4 * TS);
        ctx.lineTo(px, 10 * TS);
        ctx.stroke();
      });
      for (const y of [5.6, 7.8, 9.9]) {
        ctx.fillStyle = '#6a7080';
        ctx.fillRect(sx(v, x), y * TS, 2 * TS, 8);
      }
      rr(ctx, sx(v, x) + 10, 4.8 * TS, 0.8 * TS, 0.8 * TS, 4, P.box, P.out, 2);
      rr(ctx, sx(v, x) + 0.9 * TS, 7.1 * TS, 0.9 * TS, 0.7 * TS, 4, P.boxD, P.out, 2);
    }
  }
  for (const l of d.lamps) {
    const x = sx(v, l.x + 0.5);
    if (x < -200 || x > W + 200) continue;
    ctx.strokeStyle = P.out;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, TS);
    ctx.lineTo(x, 1.6 * TS);
    ctx.stroke();
    const on = l.on && (v.calm || Math.sin(v.time * 13 + l.x) > -0.6);
    if (on) {
      ctx.fillStyle = 'rgba(255,230,160,.07)';
      ctx.beginPath();
      ctx.moveTo(x - 20, 2 * TS);
      ctx.lineTo(x + 20, 2 * TS);
      ctx.lineTo(x + 130, 10 * TS);
      ctx.lineTo(x - 130, 10 * TS);
      ctx.fill();
    }
    ctx.fillStyle = '#505664';
    ctx.beginPath();
    ctx.moveTo(x - 22, 2.05 * TS);
    ctx.lineTo(x + 22, 2.05 * TS);
    ctx.lineTo(x + 12, 1.6 * TS);
    ctx.lineTo(x - 12, 1.6 * TS);
    ctx.fill();
    rr(ctx, x - 10, 2.0 * TS, 20, 8, 3, on ? '#ffeebe' : '#7a7f8a');
  }
}

/** Flat bands of evening sky and a low sun, sinking behind the skyline. `left` runs from 1 to 0. */
function drawEvening(ctx: Ctx, left: number): void {
  ctx.globalAlpha = left;
  EVENING.forEach(([color, top]) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, top, W, H - top);
  });
  ctx.fillStyle = '#ffd08a';
  ctx.beginPath();
  ctx.arc(820, 400 + (1 - left) * 230, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}
const EVENING = [
  ['#3a3350', 0],
  ['#573f58', 130],
  ['#7d4f5a', 250],
  ['#a8655a', 350],
  ['#cf8460', 430],
] as const;

/** The last solar streetlights, along the raised road between the towers. */
function drawStreetlights(v: View, t: number): void {
  const { ctx } = v;
  const off = v.cam * TS * 0.35;
  ctx.fillStyle = '#1b1e29';
  ctx.fillRect(0, 566, W, 9);
  for (let i = 0; i < SUNSET.lamps; i++) {
    const x = 330 + i * 122 - off;
    const light = lampLight(i, t, v.calm);
    ctx.fillStyle = '#1b1e29';
    ctx.fillRect(x - 2, 496, 5, 74);
    ctx.fillRect(x - 2, 496, 26, 4);
    ctx.fillStyle = '#33507a';
    ctx.fillRect(x - 13, 489, 24, 5); // its little solar panel
    if (light > 0) {
      ctx.save();
      ctx.globalAlpha = light;
      ctx.fillStyle = 'rgba(255,214,140,.16)';
      ctx.beginPath();
      ctx.moveTo(x + 14, 502);
      ctx.lineTo(x + 24, 502);
      ctx.lineTo(x + 48, 566);
      ctx.lineTo(x - 10, 566);
      ctx.fill();
      ctx.shadowColor = '#ffd68c';
      ctx.shadowBlur = 24;
      ctx.fillStyle = '#ffe9bd';
      ctx.fillRect(x + 11, 499, 15, 6);
      ctx.restore();
    } else {
      ctx.fillStyle = '#4a4f5e';
      ctx.fillRect(x + 11, 499, 15, 6);
    }
  }
}

/** Grey-green haze: the farther a building is, the closer it is to the colour of the sky. */
function drawFloodedCity(v: View): void {
  const { ctx } = v;
  ctx.fillStyle = 'rgba(190,200,180,.10)';
  ctx.fillRect(0, 250, W, 90);
  for (const [far, speed, color, window] of CITY_LAYERS) {
    const off = (v.cam * TS * speed) % SKYLINE_WIDTH;
    for (const b of skyline) {
      if (b.far !== far) continue;
      const height = b.h * (far ? 1.15 : 0.95);
      for (let x = b.x - off; x < W; x += SKYLINE_WIDTH) {
        if (x + b.w < 0) continue;
        ctx.fillStyle = color;
        ctx.fillRect(x, 640 - height, b.w, H);
        ctx.fillStyle = window;
        for (let wy = 640 - height + 24; wy < 600; wy += 44)
          for (let wx = x + 16; wx < x + b.w - 22; wx += 36) ctx.fillRect(wx, wy, 16, 22);
      }
    }
    ctx.fillStyle = 'rgba(102,115,108,.35)';
    ctx.fillRect(0, 440, W, H);
  }
}
const CITY_LAYERS = [
  [true, 0.12, '#5b6861', '#54605a'],
  [false, 0.3, '#4f5b55', '#46514c'],
] as const;
