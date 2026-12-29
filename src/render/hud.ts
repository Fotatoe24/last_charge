import type { Game } from '../game';
import { AREA_NAMES, HUD } from '../story/dialogue';
import { blinkedOff, fraction, level } from '../systems/battery';
import { H, label, LEVEL_COLOR, P, rr, sx, TS, W, type Ctx, type View } from './draw';

export function drawHUD(v: View, game: Game): void {
  const { ctx } = v;
  const { msg, fade, world, endless } = game;
  const run = world.theme === 'endless' ? endless : null;
  const k = game.kip,
    pct = fraction(k);
  rr(ctx, 24, 22, 300, 64, 14, 'rgba(14,15,20,.78)');
  rr(ctx, 40, 38, 170, 32, 7, '#20232a', '#4a5060', 2);
  rr(ctx, 210, 46, 8, 16, 3, '#4a5060');
  const col = LEVEL_COLOR[level(pct)];
  if (!blinkedOff(pct, v.time)) rr(ctx, 44, 42, Math.max(0, 162 * pct), 24, 5, col);
  ctx.fillStyle = '#eef0f3';
  ctx.font = '700 26px "Chakra Petch", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(Math.ceil(pct * 100) + '%', 232, 63);
  if (k.cap > 100) {
    ctx.font = '600 13px Inter, sans-serif';
    ctx.fillStyle = '#a7adba';
    ctx.fillText(HUD.capacity(k.cap), 232, 80);
  }
  // task + area
  ctx.textAlign = 'right';
  ctx.font = '600 17px Inter, sans-serif';
  ctx.fillStyle = '#a7adba';
  ctx.fillText(run ? HUD.distance : AREA_NAMES[world.theme], W - 30, 44);
  ctx.font = '700 24px "Chakra Petch", sans-serif';
  ctx.fillStyle = run ? P.teal : '#eef0f3';
  ctx.fillText(run ? HUD.metres(Math.floor(run.maxX)) : HUD.task(game.task), W - 30, 74);
  if (run?.unlocked) {
    ctx.font = '600 15px Inter, sans-serif';
    ctx.fillStyle = '#ffb648';
    ctx.fillText(HUD.thruster, W - 30, 98);
  }
  // prompt
  if (k.prompt) {
    label(ctx, k.prompt, sx(v, k.x + 0.5), (k.y - 0.9) * TS);
  }
  // message
  if (msg.t > 0 && msg.text) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, msg.t * 2);
    ctx.font = '500 21px Inter, sans-serif';
    ctx.textAlign = 'center';
    const lines = wrap(ctx, msg.text, 900);
    const h = lines.length * 30 + 26;
    rr(ctx, W / 2 - 480, H - 40 - h, 960, h, 14, 'rgba(14,15,20,.85)', '#3a3f4a', 2);
    ctx.fillStyle = '#eef0f3';
    lines.forEach((l, i) => ctx.fillText(l, W / 2, H - 40 - h + 36 + i * 30));
    ctx.restore();
  }
  if (fade > 0) {
    ctx.fillStyle = 'rgba(11,12,16,' + fade + ')';
    ctx.fillRect(0, 0, W, H);
  }
}

function wrap(ctx: Ctx, t: string, maxW: number): string[] {
  const words = t.split(' '),
    out: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      out.push(line);
      line = w;
    } else line = test;
  }
  if (line) out.push(line);
  return out;
}
