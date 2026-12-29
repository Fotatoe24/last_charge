import { HUD } from '../story/dialogue';
import { REPLIES, type Reply, type Talk } from '../systems/talk';
import type { Kip } from '../entities/kip';
import { P, rr, sx, TS, W, type Ctx, type View } from './draw';

/** One of Kip's four symbols, around the middle of `x`, `y`. `size` is about half its width. */
export function drawReply(ctx: Ctx, reply: Reply, x: number, y: number, size: number): void {
  const s = size;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = s * 0.36;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  switch (reply) {
    case 'yes':
      ctx.moveTo(-s * 0.8, s * 0.1);
      ctx.lineTo(-s * 0.2, s * 0.65);
      ctx.lineTo(s * 0.8, -s * 0.6);
      ctx.stroke();
      break;
    case 'no':
      ctx.moveTo(-s * 0.6, -s * 0.6);
      ctx.lineTo(s * 0.6, s * 0.6);
      ctx.moveTo(s * 0.6, -s * 0.6);
      ctx.lineTo(-s * 0.6, s * 0.6);
      ctx.stroke();
      break;
    case 'question':
      ctx.arc(0, -s * 0.4, s * 0.48, Math.PI, Math.PI * 2.4);
      ctx.lineTo(0, s * 0.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, s * 0.82, s * 0.2, 0, 7);
      ctx.fill();
      break;
    case 'heart':
      ctx.moveTo(0, s * 0.85);
      ctx.bezierCurveTo(-s * 1.5, -s * 0.2, -s * 0.7, -s * 1.2, 0, -s * 0.35);
      ctx.bezierCurveTo(s * 0.7, -s * 1.2, s * 1.5, -s * 0.2, 0, s * 0.85);
      ctx.fill();
      break;
  }
  ctx.restore();
}

/** The reply wheel, over Kip's head. */
export function drawReplyWheel(v: View, kip: Kip, talk: Talk): void {
  const { ctx } = v;
  const s = v.touch ? 1.3 : 1;
  const cx = Math.max(250 * s, Math.min(W - 250 * s, sx(v, kip.x + 0.5)));
  const cy = kip.y * TS - 96 * s; // above Vesper's head as well
  const open = v.calm ? 1 : Math.min(1, talk.lineT * 5);
  ctx.save();
  ctx.globalAlpha = open;
  REPLIES.forEach((reply, i) => {
    const angle = Math.PI * (1.1 + i * 0.2667);
    const picked = i === talk.pick;
    const r = (picked ? 40 : 32) * s;
    const x = cx + Math.cos(angle) * 142 * s * open;
    const y = cy + Math.sin(angle) * 100 * s * open;
    rr(ctx, x - r, y - r, r * 2, r * 2, r, 'rgba(14,15,20,.92)', picked ? P.eye : '#4a5060', picked ? 4 : 3);
    ctx.fillStyle = ctx.strokeStyle = picked ? P.eye : '#a7adba';
    drawReply(ctx, reply, x, y, r * 0.45);
  });
  const name = HUD.replies[REPLIES[talk.pick]];
  const help = HUD.replyHelp(v.act);
  const top = cy - 188 * s;
  ctx.font = `600 ${15 * s}px Inter, sans-serif`;
  const helpWide = ctx.measureText(help).width;
  ctx.font = `700 ${19 * s}px "Chakra Petch", sans-serif`;
  const nameWide = ctx.measureText(name).width;
  const w = helpWide + nameWide + 50 * s;
  rr(ctx, cx - w / 2, top, w, 36 * s, 10 * s, 'rgba(14,15,20,.9)', '#4a5060', 2);
  ctx.textAlign = 'left';
  ctx.fillStyle = P.eye;
  ctx.fillText(name, cx - w / 2 + 16 * s, top + 25 * s);
  ctx.font = `600 ${15 * s}px Inter, sans-serif`;
  ctx.fillStyle = '#d7dae0';
  ctx.fillText(help, cx - w / 2 + 34 * s + nameWide, top + 24 * s);
  ctx.restore();
}
