import { TUNER } from '../core/tuning';
import { HUD } from '../story/dialogue';
import { reception, type Tuning } from '../systems/tuner';
import { P, rr, W, type View } from './draw';

/** The dial, in the middle of the screen, with the sound drawn as a line for those who cannot hear it. */
export function drawTuner(v: View, tuning: Tuning): void {
  const { ctx } = v;
  const s = v.touch ? 1.35 : 1;
  const w = 520 * s;
  const h = 214 * s;
  const x = (W - w) / 2;
  const y = v.touch ? 138 : 96;
  const { station, clear } = reception(tuning);
  const color = !station ? '#a7adba' : station.real ? P.teal : P.red;
  rr(ctx, x, y, w, h, 16 * s, 'rgba(14,15,20,.94)', '#4a5060', 3);

  // The wave: noise between the stations, and the rhythm of the signal on one
  const left = x + 24 * s;
  const wide = w - 48 * s;
  const middle = y + 58 * s;
  rr(ctx, left, y + 20 * s, wide, 76 * s, 8 * s, '#0b1416');
  ctx.strokeStyle = color;
  ctx.lineWidth = 3 * s;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  const shift = v.calm ? 0 : v.time * 0.5;
  for (let i = 0; i <= 130; i++) {
    const p = i / 130;
    const noise =
      Math.sin(i * 12.9 + Math.floor(v.calm ? tuning.dial * 60 : v.time * 24) * 7.3) * (1 - clear);
    const at = (p + shift) % 1;
    // Three beeps and a rest, or beeps all the way
    const beeping = station?.real ? at < 0.54 && (at * 5.55) % 1 < 0.6 : (at * 12) % 1 < 0.55;
    const tone = station && beeping ? Math.sin(i * 1.9) * clear : 0;
    const py = middle - (noise * 0.55 + tone) * 30 * s;
    if (i) ctx.lineTo(left + p * wide, py);
    else ctx.moveTo(left, py);
  }
  ctx.stroke();

  // The dial
  const row = y + 128 * s;
  ctx.fillStyle = '#6b7180';
  for (let i = 0; i <= 40; i++)
    ctx.fillRect(left + (i / 40) * wide - 1, row - (i % 5 ? 7 : 13) * s, 2, (i % 5 ? 14 : 26) * s);
  rr(ctx, left + tuning.dial * wide - 3 * s, row - 20 * s, 6 * s, 40 * s, 3 * s, P.kip);

  // How long the signal has been held
  const need = station?.real ? TUNER.hold : TUNER.falseHold;
  rr(ctx, left, y + 158 * s, wide, 8 * s, 4 * s, '#2c2f37');
  const held = Math.min(1, tuning.held / need);
  if (held > 0.02) rr(ctx, left, y + 158 * s, wide * held, 8 * s, 4 * s, color);

  ctx.font = `700 ${17 * s}px "Chakra Petch", sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillStyle = color;
  const clearly = clear > TUNER.clear / 2;
  ctx.fillText(
    !station || !clearly ? HUD.tunerNoise : station.real ? HUD.tunerTrue : HUD.tunerFalse,
    left,
    y + 194 * s,
  );
  ctx.font = `600 ${15 * s}px Inter, sans-serif`;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#d7dae0';
  ctx.fillText(HUD.tunerHelp(v.alt), left + wide, y + 194 * s);
}
