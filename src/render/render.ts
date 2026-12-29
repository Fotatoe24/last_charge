import { EFFECTS } from '../core/tuning';
import type { Game } from '../game';
import { nightness } from '../systems/daylight';
import { drawBackground } from './background';
import { drawDarkness } from './darkness';
import { H, sx, TS, W, type Ctx, type View } from './draw';
import { drawHUD } from './hud';
import { drawReflectors } from './highway';
import { drawIntroCard } from './intro';
import { drawKip } from './kip';
import { drawEndlessObjects, drawObjects } from './objects';
import { drawSpark, drawZaps } from './spark';
import { drawTiles, drawWater } from './tiles';

export interface RenderOptions {
  touch?: boolean;
  calm?: boolean;
}

const view: View = { ctx: null as unknown as Ctx, cam: 0, time: 0, calm: false, touch: false };

export function render(ctx: Ctx, game: Game, { touch = false, calm = false }: RenderOptions = {}): void {
  view.ctx = ctx;
  view.cam = game.cam;
  view.time = game.time;
  view.touch = touch;
  view.calm = calm;
  ctx.clearRect(0, 0, W, H);
  if (game.mode === 'intro') return drawIntroCard(view, game);

  const { shake } = game.fx;
  const shaking = shake > 0 && !calm && game.playing;
  ctx.save();
  if (shaking) {
    const reach = shake * EFFECTS.shakePixels;
    // Zoom in slightly so the moved picture never shows an empty edge.
    const zoom = 1 + (reach * 2) / H;
    ctx.translate(W / 2 + (Math.random() * 2 - 1) * reach, H / 2 + (Math.random() * 2 - 1) * reach);
    ctx.scale(zoom, zoom);
    ctx.translate(-W / 2, -H / 2);
  }
  const night = nightness(game.world, game.kip.x);
  drawBackground(view, game.world, night);
  drawTiles(view, game.world);
  if (game.world.theme === 'endless') drawEndlessObjects(view, game.endless!);
  else drawObjects(view, game);
  drawDust(view, game);
  drawKip(view, game.kip);
  if (game.spark) drawSpark(view, game.spark);
  if (game.world.theme === 'downtown') drawWater(view, game.world);
  if (game.wet) drawZaps(view, game.kip.x + 0.5, game.kip.y + 1);
  const darkness = game.world.dark ? 1 : night;
  if (darkness > 0 && game.mode !== 'menu') drawDarkness(view, game, darkness);
  if (night > 0) drawReflectors(view, game.world, night);
  ctx.restore();

  if (game.mode !== 'menu') drawHUD(view, game);
}

function drawDust(v: View, game: Game): void {
  const { ctx } = v;
  ctx.fillStyle = '#b9bdc8';
  for (const d of game.fx.dust) {
    if (d.life <= 0) continue;
    ctx.globalAlpha = d.life * 0.5;
    ctx.beginPath();
    ctx.arc(sx(v, d.x), d.y * TS, 4 + (1 - d.life) * 8, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
