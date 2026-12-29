import { EFFECTS, LAST_LIGHT, LIGHTNING, SCOUT, SUNSET, VESPER } from '../core/tuning';
import type { Game } from '../game';
import { nightness } from '../systems/daylight';
import { isStormy } from '../systems/lightning';
import { memoryGlow } from '../systems/memory';
import { isBlackout } from '../systems/station';
import { daylightLeft } from '../systems/sunset';
import { drawBackground, drawZones } from './background';
import { drawDarkness } from './darkness';
import { H, sx, TS, W, type Ctx, type View } from './draw';
import { drawHUD } from './hud';
import { drawReflectors } from './highway';
import { drawFinale } from './finale';
import { drawEpilogue, drawIntroCard } from './intro';
import { drawKip } from './kip';
import { drawEndlessObjects, drawObjects } from './objects';
import { drawDuoBehind, drawStormInside } from './station';
import { drawFrameCharge, drawStorm } from './relay';
import { drawSnowfall } from './pass';
import { drawBeam, drawPools } from './puzzles';
import { drawScan } from './scan';
import { drawYardFront } from './scrapyard';
import { drawSearchlight } from './searchlight';
import { drawSpark, drawSparkCharge, drawZaps } from './spark';
import { drawWardenLight } from './warden';
import { drawCliffBolt, drawCracks, drawGust } from './trips';
import { drawTitle } from './title';
import { drawFalseWalls, drawTiles, drawWater } from './tiles';

export interface RenderOptions {
  touch?: boolean;
  calm?: boolean;
  shake?: boolean;
  contrast?: boolean;
}

const WATER_THEMES: ReadonlySet<string> = new Set(['downtown', 'metro', 'dam', 'halden', 'station', 'bay']);
const view: View = {
  ctx: null as unknown as Ctx,
  cam: 0,
  time: 0,
  calm: false,
  touch: false,
  contrast: false,
  act: '',
  alt: '',
  overload: '',
};

export function render(
  ctx: Ctx,
  game: Game,
  { touch = false, calm = false, shake: canShake = true, contrast = false }: RenderOptions = {},
): void {
  view.ctx = ctx;
  view.cam = game.cam;
  view.time = game.time;
  view.touch = touch;
  view.calm = calm;
  view.contrast = contrast;
  view.act = game.keyName('act');
  view.alt = game.keyName('alt');
  view.overload = game.keyName('overload');
  ctx.clearRect(0, 0, W, H);
  if (game.mode === 'intro') return drawIntroCard(view, game);
  if (game.mode === 'epilogue') return drawEpilogue(view, game);
  if (game.mode === 'menu') return drawTitle(view, game);
  if (game.finale) return drawFinale(view, game, game.finale);

  const { shake } = game.fx;
  const shaking = shake > 0 && canShake && !calm && game.playing;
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
  if (game.endless) drawZones(view, game.kip.x);
  else drawBackground(view, game.world, night, daylightLeft(game), game.visit.sunset?.t);
  drawTiles(view, game.world, game.visit.room);
  if (game.endless) drawEndlessObjects(view, game.endless);
  else drawObjects(view, game);
  if (isStormy(game.world)) drawFrameCharge(view, game);
  if (game.world.theme === 'bay') drawCracks(view, game);
  drawFalseWalls(view, game.world, game.visit.room, game.scanning);
  drawDust(view, game);
  if (game.world.theme === 'station') drawDuoBehind(view, game);
  drawKip(view, game.kip);
  if (game.world.theme === 'station') drawWardenLight(view, game);
  if (game.spark && game.spark.away <= 0) drawSpark(view, game.spark);
  if (game.world.surface) drawPools(view, game);
  else if (WATER_THEMES.has(game.world.theme)) drawWater(view, game.world);
  if (!game.endless) drawBeam(view, game);
  if (game.wet) drawZaps(view, game.kip.x + 0.5, game.kip.y + 1);
  const { sunset, memory } = game.visit;
  const { lastLight } = game.visit;
  const darkness = game.world.dark
    ? 1
    : lastLight > 0
      ? lastLight * LAST_LIGHT.dark
      : isBlackout(game)
        ? VESPER.blackout
        : (sunset?.gloom ?? 0) * SUNSET.dark || night;
  if (darkness > 0) drawDarkness(view, game, darkness);
  if (isBlackout(game)) drawStormInside(view);
  if (game.world.theme === 'metro') drawSearchlight(view, game);
  if (game.world.theme === 'scrapyard') drawYardFront(view, game);
  if (night > 0) drawReflectors(view, game.world, night);
  if (game.world.theme === 'relay') drawStorm(view, game);
  if (game.world.theme === 'cliffs') {
    const { since } = game.visit.lightning;
    if (since < LIGHTNING.flash) drawCliffBolt(view, game, 1 - since / LIGHTNING.flash);
    drawGust(view, game);
  }
  if (game.world.theme === 'pass' || game.world.theme === 'halden' || game.world.theme === 'bay')
    drawSnowfall(view, game);
  if (game.scanning) drawScan(view, game);
  const { spark } = game;
  if (spark && spark.away <= 0 && (game.visit.scouting || game.save.flags.sparkCharge < SCOUT.units - 0.05))
    drawSparkCharge(view, spark, game.save.flags.sparkCharge);
  if (memory) {
    // The old day shows through the snow.
    ctx.fillStyle = `rgba(255,186,104,${(0.3 * memoryGlow(memory)).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();

  drawHUD(view, game);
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
