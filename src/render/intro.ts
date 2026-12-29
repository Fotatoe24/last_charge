import type { Game } from '../game';
import { SKIP_INTRO } from '../story/dialogue';
import { INTRO_CARDS, voiceLine } from '../story/voice';
import { H, W, type View } from './draw';
import { wrapCached } from './hud';

/** Black title cards for the opening narration. Empty between two lines. */
export function drawIntroCard(v: View, game: Game): void {
  const text = game.voice.speaking ? voiceLine(INTRO_CARDS[game.intro!.card]).text : '';
  fillCard(v, text, SKIP_INTRO);
}

/** After the credits: nothing to see, only the reply. */
export function drawEpilogue(v: View, game: Game): void {
  fillCard(v, ['answer', 'aurora'].includes(game.voice.line?.voice ?? '') ? game.voice.line!.text : '', '');
}

/** White text in the middle of a black screen, with a small hint below it. */
export function fillCard(v: View, text: string, hint: string): void {
  const { ctx } = v;
  ctx.fillStyle = '#07080b';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  if (text) {
    const size = v.touch ? 40 : 34;
    ctx.font = `500 ${size}px "Chakra Petch", sans-serif`;
    ctx.fillStyle = '#eef0f3';
    const lines = text.split('\n').flatMap((line) => wrapCached(ctx, line, 860));
    const top = H / 2 - ((lines.length - 1) * size * 1.5) / 2;
    lines.forEach((line, i) => ctx.fillText(line, W / 2, top + i * size * 1.5));
  }
  ctx.font = `600 ${v.touch ? 24 : 17}px Inter, sans-serif`;
  ctx.fillStyle = '#8a909c';
  ctx.fillText(hint.replace('{act}', v.act), W / 2, H - (v.touch ? 150 : 40));
}
