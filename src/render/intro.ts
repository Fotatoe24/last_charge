import type { Game } from '../game';
import { SKIP_INTRO } from '../story/dialogue';
import { INTRO_CARDS, voiceLine } from '../story/voice';
import { H, W, type View } from './draw';
import { wrapCached } from './hud';

/** Black title cards for the opening narration. Empty between two lines. */
export function drawIntroCard(v: View, game: Game): void {
  const { ctx } = v;
  ctx.fillStyle = '#07080b';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  if (game.voice.speaking) {
    const size = v.touch ? 40 : 34;
    ctx.font = `500 ${size}px "Chakra Petch", sans-serif`;
    ctx.fillStyle = '#eef0f3';
    const lines = wrapCached(ctx, voiceLine(INTRO_CARDS[game.intro!.card]).text, 860);
    const top = H / 2 - ((lines.length - 1) * size * 1.5) / 2;
    lines.forEach((line, i) => ctx.fillText(line, W / 2, top + i * size * 1.5));
  }
  ctx.font = `600 ${v.touch ? 24 : 17}px Inter, sans-serif`;
  ctx.fillStyle = '#8a909c';
  ctx.fillText(SKIP_INTRO, W / 2, H - (v.touch ? 150 : 40));
}
