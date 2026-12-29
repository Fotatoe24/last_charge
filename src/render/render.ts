import type { Game } from '../game';
import { drawBackground } from './background';
import { drawDarkness } from './darkness';
import { H, W, type Ctx, type View } from './draw';
import { drawHUD } from './hud';
import { drawKip } from './kip';
import { drawEndlessObjects, drawObjects } from './objects';
import { drawTiles } from './tiles';

const view: View = { ctx: null as unknown as Ctx, cam: 0, time: 0, touch: false };

export function render(ctx: Ctx, game: Game, touch = false): void {
  view.ctx = ctx;
  view.cam = game.cam;
  view.time = game.time;
  view.touch = touch;
  ctx.clearRect(0, 0, W, H);
  drawBackground(view, game.world);
  drawTiles(view, game.world);
  if (game.world.theme === 'endless') drawEndlessObjects(view, game.endless!);
  else drawObjects(view, game);
  drawKip(view, game.kip);
  if (game.mode === 'menu') return;
  if (game.world.dark) drawDarkness(view, game.kip);
  drawHUD(view, game);
}
