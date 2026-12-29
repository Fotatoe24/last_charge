import { STORY, VESPER } from '../core/tuning';
import type { Game } from '../game';
import { CRADLE, PLANTERS, WINDOW, type Finale } from '../modes/finale';
import { CREDITS, FINALE_TEXT, HUD, OWN_TASKS, SKIP_INTRO, TASKS } from '../story/dialogue';
import { fillCard } from './intro';
import { H, P, rr, sx, TS, W, type Ctx, type View } from './draw';
import { drawBars, drawMessages } from './hud';
import { drawKip } from './kip';
import { drawPlanter, drawDomes, drawTransmitter } from './station';
import { drawRookBody } from './metro';
import { drawSpark } from './spark';
import { drawSeedTray, drawVesper } from './vesper';
import { drawSeedling } from './workers';

const FLOOR = STORY.floorRow * TS;

export function drawFinale(v: View, game: Game, f: Finale): void {
  const { ctx } = v;
  if (f.card) {
    const line = game.voice.line;
    const spoken = line && line.voice !== 'system' ? line.text : null;
    return game.mode === 'ended' ? fillCard(v, '', '') : fillCard(v, spoken ?? OWN_TASKS[f.id], SKIP_INTRO);
  }
  v.cam = f.cam;
  ctx.save();
  zoomIn(v, f);
  if (f.stage === 'road') drawRoad(v, f);
  else drawRoom(v, f);
  drawRobots(v, f);
  ctx.restore();

  if (f.goal !== null && f.playable && !f.prompt) drawGoal(v, f.goal);
  drawBars(ctx, 1);
  if (f.stage === 'road' && f.id === 'both') drawRollingCredits(v, f);
  if (f.stage === 'road' && f.id === 'walk') {
    ctx.textAlign = 'right';
    ctx.font = '700 24px "Chakra Petch", sans-serif';
    ctx.fillStyle = P.eye;
    ctx.fillText(HUD.task(TASKS.findSomeone), W - 30, 42);
  }
  if (f.prompt) drawAction(v, f, FINALE_TEXT.actions[f.prompt]);
  drawMessages(v, game);
  if (game.fade > 0) {
    ctx.fillStyle = `rgba(11,12,16,${game.fade})`;
    ctx.fillRect(0, 0, W, H);
  }
}

/** *Keep calling* ends close to the sprout. */
function zoomIn(v: View, f: Finale): void {
  if (f.id !== 'calling' || f.bloom <= 0) return;
  const p = v.calm ? 1 : f.bloom * f.bloom * (3 - 2 * f.bloom);
  const x = PLANTERS.radio[0] * TS;
  const y = FLOOR - 1.2 * TS;
  const zoom = 1 + 1.3 * p;
  v.ctx.translate(x + (W / 2 - x) * p, y + (H / 2 - y) * p);
  v.ctx.scale(zoom, zoom);
  v.ctx.translate(-x, -y);
}

function drawRoom(v: View, f: Finale): void {
  const { ctx } = v;
  const garden = f.stage === 'garden';
  drawDomes(v, 1 - f.bloom);
  const warm = garden ? 0.42 : 0.12 + 0.2 * f.bloom;
  ctx.fillStyle = `rgba(255,176,84,${warm.toFixed(3)})`;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#5a6772';
  ctx.fillRect(0, FLOOR, W, H - FLOOR);
  ctx.fillStyle = garden ? '#e9d3ad' : '#d8dfe3';
  ctx.fillRect(0, FLOOR, W, 9);
  ctx.fillStyle = P.out;
  ctx.fillRect(0, FLOOR + 9, W, 3);
  if (garden) {
    drawOvergrowth(ctx, f.bloom);
    drawLamps(v, Math.max(f.kipPower, f.bloom));
  } else {
    drawTransmitter(v, -0.6 * TS, FLOOR, f.vesperPower > 0.2);
    drawWindow(ctx, sx(v, WINDOW + 0.9), f.bloom);
    if (f.stage === 'radio' && f.rook !== null) drawGuest(v, f, f.rook);
  }
  PLANTERS[f.stage].forEach((x, i) => {
    const grown = f.plants[i] ?? -1;
    if (garden || grown < 0) drawPlanter(ctx, sx(v, x) - 1.15 * TS, FLOOR, i, Math.max(0, grown));
    else drawPlanter(ctx, sx(v, x) - 1.15 * TS, FLOOR, i, grown, 1);
    if (i === 0 && f.seedling && grown > 0)
      drawSeedling(ctx, sx(v, x) + 0.62 * TS, FLOOR - 0.95 * TS, Math.min(1, grown * 2), false);
  });
}

function drawWindow(ctx: Ctx, x: number, spring: number): void {
  const y = FLOOR - 3.6 * TS;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 1.7 * TS, 0, 7);
  ctx.fillStyle = '#8fb0c6';
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = `rgba(255,214,150,${(0.25 + 0.6 * spring).toFixed(2)})`;
  ctx.fillRect(x - 2 * TS, y - 2 * TS, 4 * TS, 4 * TS);
  ctx.fillStyle = '#eef4f8';
  ctx.beginPath();
  ctx.ellipse(x - 40, y + 1.7 * TS, 110, 60, 0, 0, 7);
  ctx.ellipse(x + 70, y + 1.8 * TS, 100, 80, 0, 0, 7);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.arc(x, y, 1.7 * TS, 0, 7);
  ctx.stroke();
  ctx.strokeStyle = '#7d8d98';
  ctx.lineWidth = 10;
  ctx.stroke();
}

function drawLamps(v: View, power: number): void {
  const { ctx } = v;
  for (let i = 0; i < 4; i++) {
    const x = (3 + i * 5) * TS;
    ctx.fillStyle = P.out;
    ctx.fillRect(x - 2, 64, 4, 70);
    rr(ctx, x - 46, 130, 92, 16, 6, '#7d8d98', P.out, 3);
    ctx.save();
    ctx.globalAlpha = 0.2 + 0.8 * power;
    ctx.shadowColor = P.amber;
    ctx.shadowBlur = 26 * power;
    ctx.fillStyle = '#ffdc9a';
    ctx.fillRect(x - 38, 144, 76, 7);
    ctx.restore();
  }
}

/** Years of leaves climbing the glass. */
function drawOvergrowth(ctx: Ctx, bloom: number): void {
  if (bloom <= 0) return;
  const colors = ['#5d9a52', '#6fb35e', '#4f8a48'];
  for (let i = 0; i < 90; i++) {
    const appears = ((i * 37) % 90) / 90;
    const size = Math.max(0, Math.min(1, (bloom * 1.3 - appears) * 3));
    if (size <= 0) continue;
    const side = i % 2 ? 1 : -1;
    const along = (i * 53) % 100;
    const x = W / 2 + side * (W / 2 - (along * along) / 45);
    const y = FLOOR - 30 - along * 4.6 - ((i * 29) % 50);
    ctx.fillStyle = colors[i % 3];
    ctx.beginPath();
    ctx.ellipse(x, y, 30 * size, 14 * size, (i % 7) / 2, 0, 7);
    ctx.fill();
    if (i % 9 !== 0) continue;
    ctx.fillStyle = '#ffd9a0';
    ctx.beginPath();
    ctx.arc(x, y - 8, 7 * size, 0, 7);
    ctx.fill();
  }
}

function drawRoad(v: View, f: Finale): void {
  const { ctx } = v;
  ctx.fillStyle = '#e9c9a4';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#f4dcb8';
  ctx.beginPath();
  ctx.arc(330, FLOOR - 150, 74, 0, 7);
  ctx.fill();
  const layers = [
    [0.15, '#b9a7a8', 190, 430],
    [0.35, '#94909e', 120, 330],
  ] as const;
  for (const [speed, color, height, width] of layers) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, FLOOR);
    const shift = (((-v.cam * TS * speed) % width) + width) % width;
    for (let x = shift - 2 * width; x < W + width; x += width) {
      ctx.lineTo(x, FLOOR - height * 0.35);
      ctx.lineTo(x + width * 0.45, FLOOR - height);
      ctx.lineTo(x + width * 0.7, FLOOR - height * 0.6);
    }
    ctx.lineTo(W, FLOOR);
    ctx.fill();
  }
  ctx.fillStyle = '#e6ecf2';
  ctx.fillRect(0, FLOOR, W, H - FLOOR);
  ctx.fillStyle = '#c6d0da';
  ctx.fillRect(0, FLOOR + 22, W, 5);
  // Old road posts lead south.
  for (let i = Math.floor(v.cam / 6) - 1; i < v.cam / 6 + 5; i++) {
    const x = sx(v, i * 6);
    rr(ctx, x, FLOOR - 62, 10, 62, 3, '#7a808c', P.out, 3);
    ctx.fillStyle = P.kip;
    ctx.fillRect(x + 2, FLOOR - 52, 6, 10);
  }
  if (f.id !== 'both') return;
  ctx.fillStyle = 'rgba(30,32,38,.12)';
  ctx.fillRect(0, 0, W, FLOOR);
}

function drawRobots(v: View, f: Finale): void {
  const { ctx } = v;
  const { kip, vesper } = f;
  const vx = sx(v, vesper.x + vesper.w / 2);
  const alone = f.stage === 'road' && f.id === 'walk';
  if (!alone) {
    drawVesper(v, vx, FLOOR, {
      face: vesper.face,
      walkT: vesper.walkT,
      power: f.vesperPower,
      reach: f.carried
        ? { x: 0.75, y: 0.75 }
        : f.seeds === 'vesper' && f.id !== 'garden'
          ? { x: 0.45, y: 0.7 }
          : undefined,
    });
    if (f.seeds === 'vesper' && !f.carried && f.id !== 'garden') {
      drawSeedTray(ctx, vx + vesper.face * 0.85 * TS, FLOOR - 1.32 * TS);
    }
  }
  drawKip(v, kip);
  if (f.seeds === 'kip') drawSeedTray(ctx, sx(v, kip.x + 0.5 + kip.face * 0.75), (kip.y + 1.15) * TS);
  if (f.seeds === 'kip' && f.seedling)
    drawSeedling(ctx, sx(v, kip.x + 0.5 + kip.face * 0.75), (kip.y + 1.15) * TS - 9, 0, false);
  if (f.spark) drawSpark(v, f.spark);
  if (f.pingT !== null) {
    if (f.stage === 'radio') drawRings(v, 2.4 * TS, 1.6 * TS, f.pingT);
    else drawRings(v, sx(v, kip.x + 0.5 - kip.face * 0.6), (kip.y - 0.3) * TS, f.pingT);
    if (f.id === 'both' && f.stage === 'road') drawRings(v, vx, FLOOR - VESPER.height * TS, f.pingT - 0.5);
  }
}

/** Rook by the window. In *The trade* it gives its battery, sinks down, and the snow drifts in over it. */
function drawGuest(v: View, f: Finale, power: number): void {
  const { ctx } = v;
  const trade = f.id === 'trade';
  // In the other endings it only watches, from the back of the room
  const x = sx(v, trade ? CRADLE : 6.2);
  if (trade && power > 0 && f.step === 0) {
    // The cable to Vesper's cradle, with the charge running along it
    ctx.strokeStyle = P.out;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(x - 1.2 * TS, FLOOR - 2 * TS);
    ctx.bezierCurveTo(x - 4 * TS, FLOOR + 10, 8 * TS, FLOOR + 6, 2 * TS, FLOOR - 1.6 * TS);
    ctx.stroke();
    ctx.strokeStyle = P.amber;
    ctx.lineWidth = 4;
    ctx.setLineDash([16, 22]);
    ctx.lineDashOffset = v.calm ? 0 : v.time * -90;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.save();
  ctx.translate(x, FLOOR);
  if (!trade) ctx.scale(-1, 1);
  drawRookBody(v, { stripped: false, power }, trade ? 0.12 + 0.88 * power : 1, 0);
  ctx.restore();
  if (f.snow <= 0) return;
  ctx.fillStyle = '#eef4f8';
  ctx.beginPath();
  ctx.ellipse(x + 0.2 * TS, FLOOR - 3.45 * TS, 2.2 * TS * f.snow, 0.42 * TS * f.snow, -0.07, 0, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x - 2.5 * TS, FLOOR - 2.95 * TS, 0.7 * TS * f.snow, 0.2 * TS * f.snow, 0, 0, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + 0.4 * TS, FLOOR + 6, 3.4 * TS * f.snow, 1.1 * TS * f.snow, 0, Math.PI, 0);
  ctx.fill();
}

function drawRings(v: View, x: number, y: number, t: number): void {
  const { ctx } = v;
  ctx.strokeStyle = P.teal;
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const age = t - i * 0.3;
    if (age < 0 || age > 1.6) continue;
    ctx.globalAlpha = 0.8 * (1 - age / 1.6);
    ctx.beginPath();
    ctx.arc(x, y, 14 + age * 90, 0, 7);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawGoal(v: View, at: number): void {
  const { ctx } = v;
  const x = sx(v, at);
  const y = FLOOR - 3.7 * TS + (v.calm ? 0 : Math.sin(v.time * 4) * 5);
  ctx.fillStyle = P.amber;
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 14, y - 18);
  ctx.lineTo(x + 14, y - 18);
  ctx.lineTo(x, y + 4);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
}

function drawAction(v: View, f: Finale, text: string): void {
  const { ctx } = v;
  const body = f.who === 'kip' ? f.kip : f.vesper;
  const s = v.touch ? 1.4 : 1;
  ctx.font = `600 ${18 * s}px Inter, sans-serif`;
  const label = `${v.act} · ${text}`;
  const w = ctx.measureText(label).width + 32 * s;
  const x = Math.max(12, Math.min(W - w - 12, sx(v, body.x + body.w / 2) - w / 2));
  const y = (body.y - 1.1) * TS;
  rr(ctx, x, y, w, 42 * s, 12, 'rgba(14,15,20,.9)', '#4a5060', 2);
  ctx.fillStyle = '#eef0f3';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + 27 * s);
}

function drawRollingCredits(v: View, f: Finale): void {
  const { ctx } = v;
  ctx.textAlign = 'center';
  ctx.fillStyle = P.out;
  CREDITS.forEach((line, i) => {
    // Without motion the credits stand still, one at a time.
    const slot = v.calm ? Math.floor(f.t / 2.6) : -1;
    if (v.calm && slot !== i) return;
    const y = v.calm ? 200 : 400 + i * 72 - f.t * 36;
    if (y < 110 || y > 400) return;
    ctx.globalAlpha = Math.min(1, (y - 110) / 50, (400 - y) / 50 + (v.calm ? 1 : 0));
    ctx.font = '600 17px Inter, sans-serif';
    ctx.fillText(line[0], W / 2, y - 24);
    ctx.font = '700 26px "Chakra Petch", sans-serif';
    ctx.fillText(line[1], W / 2, y + 4);
  });
  ctx.globalAlpha = 1;
}
