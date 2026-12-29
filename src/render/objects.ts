import { STORY } from '../core/tuning';
import type { Game } from '../game';
import type { EndlessState } from '../modes/endless';
import { LABELS } from '../story/dialogue';
import { H, label, P, rr, sx, TS, W, type Ctx, type View } from './draw';

export function drawObjects(v: View, game: Game): void {
  const { ctx } = v;
  const { kip, story } = game;
  for (const o of game.objs) {
    const x = sx(v, o.x);
    if (x < -300 || x > W + 300) continue;
    const g = STORY.floorRow * TS;
    if (o.kind === 'charger') drawCharger(v, o.x, STORY.floorRow, true);
    if (o.kind === 'exit') {
      if (o.style === 'escape') {
        ctx.strokeStyle = '#6a7080';
        ctx.lineWidth = 6;
        [x + 10, x + TS * 1.4].forEach((px) => {
          ctx.beginPath();
          ctx.moveTo(px, g - 2.2 * TS);
          ctx.lineTo(px, H);
          ctx.stroke();
        });
        for (let y = g - 2 * TS; y < H; y += 26) {
          ctx.beginPath();
          ctx.moveTo(x + 10, y);
          ctx.lineTo(x + TS * 1.4, y);
          ctx.stroke();
        }
      } else if (o.style === 'hatch') {
        rr(ctx, x, g - 3.4 * TS, 2 * TS, 3.4 * TS, 6, '#22252c', '#50e2c8', 3);
        ctx.fillStyle = '#50e2c8';
        ctx.font = '600 18px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('↑', x + TS, g - 1.6 * TS);
      } else {
        // stairs going up
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = i % 2 ? '#5a606c' : '#646a77';
          ctx.fillRect(x + i * 0.5 * TS, g - (i + 1) * 0.8 * TS, 2.5 * TS - i * 0.5 * TS, 0.8 * TS);
        }
        ctx.strokeStyle = P.out;
        ctx.lineWidth = 3;
        ctx.strokeRect(x, g - 3.2 * TS, 2.5 * TS, 3.2 * TS);
      }
      label(ctx, LABELS[o.style], x + TS, g - 3.6 * TS);
    }
    if (o.kind === 'note') {
      rr(ctx, x, g - 1.15 * TS, TS * 0.9, TS * 0.2, 2, '#8a6a46');
      rr(ctx, x + 0.2 * TS, g - 1.55 * TS, 0.32 * TS, 0.4 * TS, 3, '#e6e2d6', P.out, 2);
      rr(ctx, x + 0.55 * TS, g - 1.4 * TS, 0.3 * TS, 0.25 * TS, 1, '#d6cdb2');
    }
    if (o.kind === 'log' || o.kind === 'terminal') {
      rr(ctx, x - 0.3 * TS, g - 3.4 * TS, 1.6 * TS, 1.2 * TS, 6, '#4a5060', P.out, 3);
      rr(ctx, x - 0.15 * TS, g - 3.25 * TS, 1.3 * TS, 0.9 * TS, 3, '#141820');
      ctx.fillStyle = o.done ? '#3a3f48' : P.teal;
      for (let i = 0; i < 3; i++) ctx.fillRect(x - 0.05 * TS, g - 3.1 * TS + i * 14, (1 - i * 0.25) * TS, 4);
      ctx.fillStyle = '#4a5060';
      ctx.fillRect(x + 0.45 * TS, g - 2.2 * TS, 8, 2.2 * TS);
    }
    if (o.kind === 'sealed') {
      ctx.setLineDash([10, 8]);
      rr(ctx, x - 0.4 * TS, 5 * TS - 3 * TS, 1.8 * TS, 3 * TS, 6, null, '#a7adba', 3);
      ctx.setLineDash([]);
      label(ctx, LABELS.sealed, x + 0.5 * TS, 1.6 * TS);
    }
    if (o.kind === 'cleaner') drawDeadCleaner(ctx, x, g, o.stripped);
    if (o.kind === 'crew') {
      drawCrew(ctx, x, g, o.stripped);
      drawCrew(ctx, x + 1.8 * TS, g, o.stripped);
    }
    if (o.kind === 'panel') {
      ctx.fillStyle = '#8a909c';
      ctx.fillRect(x + TS * 0.45, g - 1.3 * TS, 8, 1.3 * TS);
      ctx.beginPath();
      ctx.moveTo(x - 0.5 * TS, g - 1.3 * TS);
      ctx.lineTo(x + 1.6 * TS, g - 2.3 * TS);
      ctx.lineTo(x + 1.6 * TS, g - 1.8 * TS);
      ctx.lineTo(x - 0.5 * TS, g - 0.8 * TS);
      ctx.closePath();
      ctx.fillStyle = story.cleaned ? '#4a82d0' : '#3a4a66';
      ctx.fill();
      ctx.strokeStyle = P.out;
      ctx.lineWidth = 3;
      ctx.stroke();
      if (!story.cleaned) {
        ctx.fillStyle = 'rgba(150,140,120,.55)';
        for (let i = 0; i < 14; i++)
          ctx.fillRect(x - 0.3 * TS + i * 8, g - 1.2 * TS - i * 3.9 + ((i * 7) % 5), 4, 4);
      }
      label(ctx, LABELS.panel, x + 0.5 * TS, g - 2.7 * TS);
      if (kip.holdE > 0 && !story.cleaned) {
        rr(ctx, x - 0.2 * TS, g - 3.2 * TS, 1.4 * TS, 10, 5, '#2c2f37');
        rr(ctx, x - 0.2 * TS, g - 3.2 * TS, 1.4 * TS * (kip.holdE / STORY.panelHold), 10, 5, P.teal);
      }
      if (o.pingT !== null && o.pingT < 6) {
        ctx.strokeStyle = 'rgba(80,226,200,' + (1 - o.pingT / 6) + ')';
        ctx.lineWidth = 3;
        for (let i = 0; i < 3; i++) {
          const r = ((o.pingT * 120 + i * 90) % 270) + 20;
          ctx.beginPath();
          ctx.arc(sx(v, kip.x + 0.5) - 20, kip.y * TS - 30, r, -Math.PI * 0.9, -Math.PI * 0.1);
          ctx.stroke();
        }
      }
    }
  }
}

export function drawEndlessObjects(v: View, endless: EndlessState): void {
  const { ctx } = v;
  for (const c of endless.chargers) if (onScreen(v, c.x)) drawCharger(v, c.x, c.top, !c.used);
  for (const c of endless.cells) {
    if (c.taken || !onScreen(v, c.x)) continue;
    const x = sx(v, c.x),
      y = c.y * TS + Math.sin(v.time * 3 + c.x) * 6;
    ctx.save();
    ctx.shadowColor = P.teal;
    ctx.shadowBlur = 18;
    rr(ctx, x - 12, y - 20, 24, 40, 6, P.pack, P.out, 3);
    ctx.restore();
    rr(ctx, x - 6, y - 12, 12, 26, 3, P.teal);
  }
}
const onScreen = (v: View, x: number) => sx(v, x) > -120 && sx(v, x) < W + 120;

function drawCharger(v: View, tx: number, groundRow: number, active: boolean): void {
  const { ctx } = v;
  const x = sx(v, tx),
    g = groundRow * TS;
  ctx.save();
  if (active) {
    ctx.shadowColor = P.teal;
    ctx.shadowBlur = 30 + Math.sin(v.time * 3) * 8;
  }
  rr(ctx, x + 6, g - 2.4 * TS, TS - 12, 1.9 * TS, 10, '#cecac0', P.out, 3);
  ctx.restore();
  rr(ctx, x + 16, g - 2.2 * TS, TS - 32, 1.45 * TS, 6, '#1e2228');
  for (let i = 0; i < 5; i++)
    rr(ctx, x + 21, g - 2.1 * TS + i * 16, TS - 42, 11, 3, active ? P.teal : '#3a3f48');
  ctx.fillStyle = '#4a5060';
  ctx.fillRect(x + TS / 2 - 4, g - 0.5 * TS, 8, 0.5 * TS);
}

function drawDeadCleaner(ctx: Ctx, x: number, g: number, stripped: boolean): void {
  rr(ctx, x - 0.4 * TS, g - 1.05 * TS, 2.6 * TS, 1.0 * TS, 26, '#7888a0', P.out, 3);
  rr(ctx, x + 1.45 * TS, g - 0.9 * TS, 0.6 * TS, 0.6 * TS, 10, '#141820');
  ctx.fillStyle = '#3a404c';
  ctx.beginPath();
  ctx.arc(x + 1.75 * TS, g - 0.6 * TS, 5, 0, 7);
  ctx.fill();
  if (!stripped) {
    rr(ctx, x - 0.7 * TS, g - 0.9 * TS, 0.35 * TS, 0.7 * TS, 6, '#b0aca4', P.out, 2);
    rr(ctx, x - 0.64 * TS, g - 0.78 * TS, 0.22 * TS, 0.45 * TS, 3, P.amber);
  }
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 0.3 * TS, g - 1.05 * TS);
  ctx.lineTo(x + 0.1 * TS, g - 1.6 * TS);
  ctx.lineTo(x - 0.1 * TS, g - 1.7 * TS);
  ctx.stroke();
}

function drawCrew(ctx: Ctx, x: number, g: number, stripped: boolean): void {
  rr(ctx, x, g - 1.75 * TS, 1.15 * TS, 1.45 * TS, 22, '#b08048', P.out, 3);
  rr(ctx, x + 0.55 * TS, g - 1.55 * TS, 0.5 * TS, 0.6 * TS, 9, '#e8d6b4');
  rr(ctx, x + 0.62 * TS, g - 1.48 * TS, 0.36 * TS, 0.46 * TS, 6, '#141820');
  if (!stripped) {
    rr(ctx, x - 0.3 * TS, g - 1.45 * TS, 0.32 * TS, 0.9 * TS, 6, '#bebab2', P.out, 2);
  }
  rr(ctx, x + 0.1 * TS, g - 0.32 * TS, 0.4 * TS, 0.32 * TS, 5, '#a0523a');
  rr(ctx, x + 0.62 * TS, g - 0.32 * TS, 0.4 * TS, 0.32 * TS, 5, '#a0523a');
}
