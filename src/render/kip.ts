import { drawMagnet } from './metro';
import { BATTERY } from '../core/tuning';
import { isWalking, type Kip } from '../entities/kip';
import { blinkedOff, fraction, level, type Level } from '../systems/battery';
import { drawReply } from './reply';
import { LEVEL_COLOR, P, rr, sx, TS, type Ctx, type View } from './draw';

export function drawKip(v: View, k: Kip): void {
  const { ctx } = v;
  const t = TS;
  const walking = isWalking(k);
  const awake = 1 - k.slump;
  const bob = walking ? Math.abs(Math.sin(k.walkT * Math.PI)) * 0.05 : Math.sin(v.time * 2.2) * 0.012 * awake;
  const px = sx(v, k.x);
  const pct = fraction(k);
  // shadow
  if (k.ground) {
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    ctx.beginPath();
    ctx.ellipse(px + 0.5 * t, (k.y + k.h) * t, 0.75 * t, 0.1 * t, 0, 0, 7);
    ctx.fill();
  }
  ctx.save();
  // Squash and slump around the feet.
  const tall = 1 + k.squash - 0.07 * k.slump;
  ctx.translate(px + 0.5 * t, (k.y + k.h - bob) * t);
  ctx.scale(k.face * (1 - k.squash * 0.7), tall);
  ctx.rotate(0.05 * k.slump);
  ctx.translate(-0.5 * t, -k.h * t);
  const lw = 3;
  // thruster flame
  if (k.boosting) {
    ctx.fillStyle = v.calm || Math.random() < 0.5 ? '#ffb648' : '#ffe8a0';
    ctx.beginPath();
    ctx.moveTo(-0.32 * t, 1.02 * t);
    ctx.lineTo(-0.08 * t, 1.02 * t);
    ctx.lineTo(-0.2 * t, (1.5 + (v.calm ? 0.2 : Math.random() * 0.35)) * t);
    ctx.fill();
  }
  if (k.hot && !v.calm) {
    // Steam off the backpack until he has cooled down
    for (let i = 0; i < 3; i++) {
      const p = (v.time * 0.9 + i / 3) % 1;
      ctx.fillStyle = `rgba(226,232,240,${(0.5 * (1 - p)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc((-0.15 + Math.sin(p * 5 + i) * 0.08) * t, (0.25 - p * 0.9) * t, (0.05 + p * 0.09) * t, 0, 7);
      ctx.fill();
    }
  }
  if (k.leap !== 0) {
    ctx.fillStyle = 'rgba(216,246,255,.35)';
    for (let i = 1; i < 4; i++) ctx.fillRect((-0.5 - i * 0.35) * t, (0.1 + i * 0.32) * t, 0.55 * t, 0.07 * t);
  }
  // antenna, drooping backwards when Kip shuts down
  const tipX = (-0.27 - 0.32 * k.slump) * t,
    tipY = (-0.5 + 0.55 * k.slump) * t;
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-0.15 * t, 0.3 * t);
  ctx.quadraticCurveTo((-0.21 - 0.12 * k.slump) * t, (-0.08 - 0.15 * k.slump) * t, tipX, tipY + 0.05 * t);
  ctx.stroke();
  ctx.save();
  ctx.shadowColor = P.teal;
  ctx.shadowBlur = 12 * awake;
  ctx.fillStyle = k.slump > 0.8 ? '#3a3f48' : P.teal;
  ctx.beginPath();
  ctx.arc(tipX, tipY, 0.07 * t, 0, 7);
  ctx.fill();
  ctx.restore();
  if (k.solar > 0) drawSolarPanel(ctx, k.solar);
  // legs/boots
  const s1 = walking ? Math.max(0, Math.sin(k.walkT * Math.PI)) * 0.1 : 0,
    s2 = walking ? Math.max(0, -Math.sin(k.walkT * Math.PI)) * 0.1 : 0;
  const airLift = k.ground ? 0 : 0.06;
  rr(ctx, 0.14 * t, (1.36 - s2 - airLift) * t, 0.34 * t, 0.28 * t, 6, P.bootSh, P.out, lw);
  rr(ctx, 0.55 * t, (1.36 - s1 - airLift) * t, 0.34 * t, 0.28 * t, 6, P.boot, P.out, lw);
  ctx.fillStyle = P.dark;
  ctx.fillRect(0.12 * t, (1.6 - s2 - airLift) * t, 0.38 * t, 0.1 * t);
  ctx.fillRect(0.53 * t, (1.6 - s1 - airLift) * t, 0.38 * t, 0.1 * t);
  ctx.fillStyle = P.dark;
  ctx.fillRect(0.18 * t, 1.28 * t, 0.66 * t, 0.1 * t);
  // backpack
  rr(ctx, -0.33 * t, 0.3 * t, 0.36 * t, 0.82 * t, 7, P.pack, P.out, lw);
  ctx.fillStyle = P.stripe;
  ctx.fillRect(-0.31 * t, 0.86 * t, 0.32 * t, 0.06 * t);
  rr(ctx, -0.3 * t, 0.93 * t, 0.3 * t, 0.17 * t, 4, P.dark);
  rr(ctx, -0.27 * t, 0.36 * t, 0.24 * t, 0.46 * t, 4, '#20232a');
  const segCol = LEVEL_COLOR[level(pct)];
  const lit = Math.ceil(pct * 5 - 0.0001);
  const flash = blinkedOff(pct, v.time, v.calm);
  for (let i = 0; i < 5; i++) {
    const on = 4 - i < lit && !(flash && i === 4);
    const y = (0.39 + i * 0.085) * t;
    if (v.contrast && on) drawSegment(ctx, -0.24 * t, y, 0.18 * t, 0.065 * t, segCol, level(pct));
    else rr(ctx, -0.24 * t, y, 0.18 * t, 0.065 * t, 2, on ? segCol : '#3a3f48');
  }
  // body
  rr(ctx, 0, 0, 1.0 * t, 1.36 * t, 0.3 * t, P.kip, P.out, lw);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, 1.0 * t, 1.36 * t, 0.3 * t);
  ctx.clip();
  ctx.fillStyle = P.kipSh;
  ctx.fillRect(0, 1.05 * t, 1.0 * t, 0.35 * t);
  ctx.fillStyle = P.kipHi;
  ctx.fillRect(0.12 * t, 0.05 * t, 0.6 * t, 0.06 * t);
  ctx.restore();
  rr(ctx, 0, 0, 1.0 * t, 1.36 * t, 0.3 * t, null, P.out, lw);
  if (k.stiff > 0) {
    // Frost, from the top down
    ctx.fillStyle = `rgba(228,241,250,${(0.35 + 0.5 * k.stiff).toFixed(2)})`;
    ctx.beginPath();
    ctx.roundRect(0.05 * t, 0.03 * t, 0.9 * t, 0.12 * t, 0.06 * t);
    for (let i = 0; i < 5; i++)
      ctx.roundRect((0.1 + i * 0.17) * t, 0.08 * t, 0.08 * t, (0.08 + ((i * 7) % 4) * 0.06 * k.stiff) * t, 4);
    ctx.fill();
  }
  if (k.insulated) {
    // Insulated shell: a padded wrap with a glowing coil
    rr(ctx, -0.02 * t, 0.94 * t, 1.04 * t, 0.26 * t, 0.1 * t, '#5f7a8c', P.out, 2);
    ctx.fillStyle = '#ff8a5a';
    for (let i = 0; i < 4; i++) ctx.fillRect((0.5 + i * 0.11) * t, 1.02 * t, 0.05 * t, 0.1 * t);
  }
  // screen face
  rr(ctx, 0.46 * t, 0.17 * t, 0.52 * t, 0.66 * t, 0.13 * t, P.kipHi, P.out, 2);
  rr(ctx, 0.5 * t, 0.21 * t, 0.44 * t, 0.58 * t, 0.1 * t, P.screen);
  const br = pct > BATTERY.low ? 1 : 0.25 + pct * 3;
  const eh = k.blink < 0 ? 0.015 : 0.055;
  ctx.save();
  ctx.globalAlpha = br * awake;
  ctx.shadowColor = P.eye;
  ctx.shadowBlur = 10;
  ctx.fillStyle = ctx.strokeStyle = P.eye;
  if (k.symbol) {
    ctx.translate(0.72 * t, 0.49 * t);
    ctx.scale(k.face, 1); // readable whichever way he faces
    drawReply(ctx, k.symbol, 0, 0, 0.14 * t);
  } else {
    for (const x of [0.62, 0.82]) {
      ctx.beginPath();
      ctx.ellipse(x * t, 0.48 * t, 0.05 * t, eh * t, 0, 0, 7);
      ctx.fill();
    }
  }
  ctx.restore();
  // side camera
  ctx.fillStyle = P.kip;
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0.24 * t, 0.36 * t, 0.13 * t, 0, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#20232a';
  ctx.beginPath();
  ctx.arc(0.24 * t, 0.36 * t, 0.07 * t, 0, 7);
  ctx.fill();
  if (k.arm) drawGripArm(ctx, k.climbing, k.walkT);
  // arm pod + brush
  if (k.cleaning) {
    drawBrushArm(ctx, v.time);
    ctx.restore();
    return;
  }
  const swing = walking ? Math.sin(k.walkT * Math.PI) * 0.05 : 0;
  rr(ctx, (0.12 + swing) * t, 0.7 * t, 0.3 * t, 0.44 * t, 0.14 * t, P.kip, P.out, lw);
  ctx.fillStyle = P.dark;
  ctx.fillRect((0.17 + swing) * t, 1.14 * t, 0.26 * t, 0.06 * t);
  ctx.fillStyle = '#78b0c4';
  for (let i = 0; i < 4; i++) ctx.fillRect((0.19 + swing + i * 0.06) * t, 1.2 * t, 3, 0.06 * t);
  ctx.restore();
}

/** High contrast: a level also has its own shape. Full bars, bars cut in two, or a small dot. */
function drawSegment(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, of: Level): void {
  ctx.fillStyle = color;
  if (of === 'high') ctx.fillRect(x, y, w, h);
  else if (of === 'mid') {
    ctx.fillRect(x, y, w * 0.38, h);
    ctx.fillRect(x + w * 0.62, y, w * 0.38, h);
  } else ctx.fillRect(x + w * 0.33, y, w * 0.34, h);
}

/** The repaired arm: at rest in front of the body, or hauling Kip up a metal wall. */
function drawGripArm(ctx: Ctx, climbing: boolean, walkT: number): void {
  const t = TS;
  const reach = climbing ? Math.sin(walkT * Math.PI) * 0.12 : 0;
  ctx.save();
  ctx.translate(0.84 * t, 0.92 * t);
  ctx.rotate(climbing ? -1.15 + reach : 0.75);
  rr(ctx, -0.1 * t, -0.09 * t, (climbing ? 0.44 : 0.3) * t, 0.18 * t, 0.08 * t, P.kip, P.out, 3);
  drawMagnet(ctx, (climbing ? 0.4 : 0.26) * t, 0, climbing ? 1.15 - reach : 0);
  ctx.restore();
}

/** The arm reaching out and sweeping the brush over a panel. */
function drawBrushArm(ctx: Ctx, time: number): void {
  const t = TS;
  ctx.save();
  ctx.translate(0.3 * t, 0.86 * t);
  ctx.rotate(-2 + Math.sin(time * 13) * 0.25);
  rr(ctx, -0.13 * t, -0.13 * t, 0.26 * t, 0.78 * t, 0.13 * t, P.kip, P.out, 3);
  ctx.fillStyle = P.dark;
  ctx.fillRect(-0.18 * t, 0.63 * t, 0.36 * t, 0.08 * t);
  ctx.fillStyle = '#78b0c4';
  for (let i = 0; i < 5; i++) ctx.fillRect((-0.17 + i * 0.075) * t, 0.71 * t, 3, 0.1 * t);
  ctx.restore();
}

/** Two blue wings that fold out of the backpack. */
function drawSolarPanel(ctx: Ctx, open: number): void {
  const t = TS;
  ctx.save();
  ctx.translate(-0.15 * t, 0.3 * t);
  ctx.rotate(-0.35);
  const w = 1.5 * t * open;
  rr(ctx, -w / 2 - 0.2 * t, -0.2 * t, w, 0.2 * t, 3, '#33567a', P.out, 3);
  ctx.fillStyle = '#6f9ec4';
  for (let i = 0; i < 5; i++)
    ctx.fillRect(-w / 2 - 0.2 * t + (w / 5) * i + 3, -0.16 * t, Math.max(0, w / 5 - 5), 0.1 * t);
  ctx.restore();
}
