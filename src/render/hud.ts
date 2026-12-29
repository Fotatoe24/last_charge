import type { Obj } from '../entities/objects';
import type { Upgrade } from '../levels/areas';
import type { Game, ToastTone } from '../game';
import { isGlowing } from '../systems/glow';
import { isCold } from '../systems/cold';
import { inDanger } from '../systems/lightning';
import { drawMagnet } from './metro';
import { HEAT, KIP_LOG, SCOUT } from '../core/tuning';
import { HUD, KIP_LOGS, PROMPTS, RUNS, subtitle, TASKS, type Prompt } from '../story/dialogue';
import { bestFor } from '../modes/endless';
import { blinkedOff, fraction, level, type Level } from '../systems/battery';
import { barsShown } from '../systems/signal';
import { hasPackage, hasSeedling } from '../systems/workers';
import { isJammed } from '../systems/scrapyard';
import { isAsking } from '../systems/talk';
import { drawReplyWheel } from './reply';
import { drawRouting } from './puzzles';
import { drawTuner } from './tuner';
import { drawSeedling } from './workers';
import { H, LEVEL_COLOR, P, rr, sx, TS, W, type Ctx, type View } from './draw';

const PALE: ReadonlySet<string> = new Set(['pass', 'station', 'bay']);

export function drawHUD(v: View, game: Game): void {
  const { ctx } = v;
  const { fade } = game;
  const { scene } = game.visit;
  const { talk } = game.visit;
  if (scene) drawBars(ctx, barsShown(scene));
  else if (game.visit.memory) drawBars(ctx, Math.min(1, game.visit.memory.t * 2));
  else if (talk) drawBars(ctx, Math.min(1, talk.t * 2));
  else if (game.visit.lastLight > 0) drawBars(ctx, game.visit.lastLight);
  else drawStatus(v, game);
  if (game.visit.routing && game.inStory) drawRouting(v, game, game.visit.routing);
  if (game.visit.tuning && game.inStory) drawTuner(v, game.visit.tuning);
  if (isAsking(talk) && game.inStory) drawReplyWheel(v, game.kip, talk);
  drawPrompt(v, game);
  if (game.mode !== 'choice') drawMessages(v, game); // the question is on the menu itself
  if (fade > 0) {
    ctx.fillStyle = 'rgba(11,12,16,' + fade + ')';
    ctx.fillRect(0, 0, W, H);
  }
}

/** Black bars above and below while a scene plays. */
export function drawBars(ctx: Ctx, shown: number): void {
  const h = 64 * shown;
  ctx.fillStyle = '#0b0c10';
  ctx.fillRect(0, 0, W, h);
  ctx.fillRect(0, H - h, W, h);
}

function drawStatus(v: View, game: Game): void {
  const { ctx } = v;
  const { world, endless } = game;
  const run = endless;
  const k = game.kip,
    pct = fraction(k);
  rr(ctx, 24, 22, 300, 64, 14, 'rgba(14,15,20,.78)');
  rr(ctx, 40, 38, 170, 32, 7, '#20232a', '#4a5060', 2);
  rr(ctx, 210, 46, 8, 16, 3, '#4a5060');
  const col = LEVEL_COLOR[level(pct)];
  if (!blinkedOff(pct, v.time, v.calm)) rr(ctx, 44, 42, Math.max(0, 162 * pct), 24, 5, col);
  if (v.contrast) drawBarPattern(ctx, 162 * pct, level(pct));
  ctx.fillStyle = '#eef0f3';
  ctx.font = '700 26px "Chakra Petch", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(Math.ceil(pct * 100) + '%', 232, 63);
  if (k.cap > 100) {
    ctx.font = '600 13px Inter, sans-serif';
    ctx.fillStyle = '#a7adba';
    ctx.fillText(HUD.capacity(k.cap), 232, 80);
  }
  if (!run) {
    const { upgrades } = game.save;
    let x = 40;
    const carried: [boolean, DrawIcon][] = [
      [game.save.flags.pipCarried, drawChipIcon],
      [hasPackage(game), drawPackageIcon],
      [hasSeedling(game), drawSeedlingIcon],
      [k.load > 0, drawPartIcon],
    ];
    for (const [name, draw] of UPGRADE_ICONS) {
      if (!upgrades[name]) continue;
      draw(ctx, x, 94, name === 'overload' ? k.hot : name === 'scanner' && game.scanning);
      x += 40;
    }
    for (const [has, draw] of carried) {
      if (!has) continue;
      draw(ctx, x, 94, false);
      x += 40;
    }
  }
  const glowing = isGlowing(game);
  const danger = inDanger(game);
  const jammed = isJammed(game);
  const cold = isCold(game);
  const windy = k.wind !== 0;
  if (world.cold && !run) drawHeat(v, k.heat, k.stiff > 0, game.visit.coilOn);
  if (cold || glowing || danger || jammed || windy || k.load > 0 || k.stiff > 0) {
    const chip = danger
      ? HUD.surge
      : jammed
        ? HUD.jammed
        : glowing
          ? HUD.glow
          : windy
            ? HUD.gust
            : cold
              ? HUD.cold
              : k.load > 0
                ? HUD.load
                : HUD.stiff;
    ctx.font = '600 15px Inter, sans-serif';
    rr(ctx, 336, 22, ctx.measureText(chip).width + 28, 34, 10, 'rgba(14,15,20,.78)');
    ctx.fillStyle = danger || glowing || jammed || (!windy && !cold && k.load > 0) ? P.amber : '#a8d8f0';
    ctx.textAlign = 'left';
    ctx.fillText(chip, 350, 44);
  }
  if (game.save.area === 'basement' && game.inStory && game.visit.shells > 0) {
    ctx.textAlign = 'center';
    ctx.font = '700 24px "Chakra Petch", sans-serif';
    rr(ctx, W / 2 - 96, 22, 192, 44, 12, 'rgba(14,15,20,.78)');
    ctx.fillStyle = P.kip;
    ctx.fillText(HUD.shells(game.visit.shells), W / 2, 53);
  }
  // task + area
  // The snow is nearly as light as the text, so it gets a dark plate.
  const best = run ? Math.max(bestFor(game.save, run.day), Math.floor(run.maxX)) : 0;
  const rule = RUNS[game.save.run]?.name;
  const small = run ? HUD.best(best) : rule ? HUD.areaInRun(world.name, rule) : world.name;
  const large = run ? HUD.metres(Math.floor(run.maxX)) : HUD.task(TASKS[game.task]);
  if (run || PALE.has(world.theme)) {
    ctx.font = '700 24px "Chakra Petch", sans-serif';
    const w = Math.max(ctx.measureText(large).width, run ? 120 : 0) + 36;
    rr(ctx, W - 12 - w, 18, w, run?.unlocked ? 94 : 70, 14, 'rgba(14,15,20,.78)');
  }
  ctx.textAlign = 'right';
  ctx.font = '600 17px Inter, sans-serif';
  ctx.fillStyle = '#a7adba';
  ctx.fillText(small, W - 30, 44);
  ctx.font = '700 24px "Chakra Petch", sans-serif';
  ctx.fillStyle = run ? P.teal : '#eef0f3';
  ctx.fillText(large, W - 30, 74);
  if (run?.unlocked) {
    ctx.font = '600 15px Inter, sans-serif';
    ctx.fillStyle = '#ffb648';
    ctx.fillText(HUD.thruster, W - 30, 98);
  }
}

/** The second meter, only in the cold. The mark shows where Kip's joints start to stiffen. */
function drawHeat({ ctx }: View, heat: number, stiff: boolean, coilOn: boolean): void {
  rr(ctx, 336, 60, 186, 26, 9, 'rgba(14,15,20,.78)', coilOn ? '#ff8a5a' : undefined, 2);
  ctx.font = '700 14px "Chakra Petch", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = stiff ? '#a8d8f0' : '#ffb08a';
  ctx.fillText(HUD.heat, 346, 78);
  rr(ctx, 390, 67, 122, 12, 4, '#20232a', '#4a5060', 2);
  if (heat > 0.02) rr(ctx, 392, 69, 118 * heat, 8, 3, stiff ? '#a8d8f0' : '#ff8a5a');
  ctx.fillStyle = '#eef0f3';
  ctx.fillRect(392 + 118 * HEAT.stiffFrom - 1, 65, 2, 16);
}

/** High contrast: stripes at a middling charge, a dotted line at a low one. */
function drawBarPattern(ctx: Ctx, width: number, of: Level): void {
  if (of === 'high') return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(44, 42, width, 24);
  ctx.clip();
  ctx.fillStyle = ctx.strokeStyle = '#14151a';
  ctx.lineWidth = 5;
  for (let x = 44; x < 44 + width + 24; x += 16) {
    if (of === 'low') ctx.fillRect(x + 3, 50, 7, 7);
    else {
      ctx.beginPath();
      ctx.moveTo(x, 68);
      ctx.lineTo(x + 14, 40);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawThrusterIcon(ctx: Ctx, x: number, y: number): void {
  rr(ctx, x - 16, y, 34, 34, 8, 'rgba(14,15,20,.78)');
  rr(ctx, x - 6, y + 6, 14, 13, 3, '#9aa0ae');
  ctx.fillStyle = P.amber;
  ctx.beginPath();
  ctx.moveTo(x - 5, y + 20);
  ctx.lineTo(x + 7, y + 20);
  ctx.lineTo(x + 1, y + 30);
  ctx.fill();
}

function drawSolarIcon(ctx: Ctx, x: number, y: number): void {
  rr(ctx, x - 16, y, 34, 34, 8, 'rgba(14,15,20,.78)');
  ctx.fillStyle = '#6f9ec4';
  for (let i = 0; i < 6; i++) ctx.fillRect(x - 10 + (i % 3) * 8, y + 9 + (i > 2 ? 9 : 0), 6, 7);
}

function drawScannerIcon(ctx: Ctx, x: number, y: number, on: boolean): void {
  rr(ctx, x - 16, y, 34, 34, 8, on ? '#1f6f68' : 'rgba(14,15,20,.78)', on ? P.teal : undefined, 2);
  ctx.strokeStyle = P.teal;
  ctx.lineWidth = 2.5;
  for (const r of [4, 10]) {
    ctx.beginPath();
    ctx.arc(x + 1, y + 17, r, 0, 7);
    ctx.stroke();
  }
}

function drawSyncIcon(ctx: Ctx, x: number, y: number): void {
  rr(ctx, x - 16, y, 34, 34, 8, 'rgba(14,15,20,.78)');
  ctx.strokeStyle = P.amber;
  ctx.lineWidth = 3;
  for (const dx of [-4, 6]) {
    ctx.beginPath();
    ctx.arc(x + dx, y + 17, 7, 0, 7);
    ctx.stroke();
  }
}

/** A bolt: teal when it is ready, red while Kip is still hot. */
function drawOverloadIcon(ctx: Ctx, x: number, y: number, hot: boolean): void {
  rr(ctx, x - 16, y, 34, 34, 8, 'rgba(14,15,20,.78)');
  ctx.fillStyle = hot ? P.red : P.teal;
  ctx.beginPath();
  for (const [dx, dy] of [
    [5, 5],
    [-7, 19],
    [0, 19],
    [-3, 30],
    [10, 14],
    [2, 14],
  ])
    ctx.lineTo(x + dx, y + dy);
  ctx.fill();
}

function drawArmIcon(ctx: Ctx, x: number, y: number): void {
  rr(ctx, x - 16, y, 34, 34, 8, 'rgba(14,15,20,.78)');
  drawMagnet(ctx, x - 5, y + 17, 0);
}

function drawTunerIcon(ctx: Ctx, x: number, y: number): void {
  rr(ctx, x - 16, y, 34, 34, 8, 'rgba(14,15,20,.78)');
  ctx.fillStyle = '#ff9a6a';
  for (let i = 0; i < 5; i++) ctx.fillRect(x - 10 + i * 5, y + 9, 2, i % 2 ? 5 : 8);
  ctx.fillRect(x + 2, y + 6, 3, 21);
  ctx.fillRect(x - 10, y + 24, 22, 3);
}

function drawBoosterIcon(ctx: Ctx, x: number, y: number): void {
  rr(ctx, x - 16, y, 34, 34, 8, 'rgba(14,15,20,.78)');
  ctx.strokeStyle = '#c3a6ff';
  ctx.lineWidth = 2.5;
  for (const r of [5, 11]) {
    ctx.beginPath();
    ctx.arc(x - 6, y + 23, r + 4, -Math.PI / 2, 0);
    ctx.stroke();
  }
  ctx.fillStyle = '#c3a6ff';
  ctx.fillRect(x - 8, y + 20, 5, 5);
}

/** Pip's memory chip: not an upgrade, but it needs its place and its warmth. */
function drawChipIcon(ctx: Ctx, x: number, y: number): void {
  rr(ctx, x - 16, y, 34, 34, 8, 'rgba(14,15,20,.78)');
  ctx.fillStyle = '#8fa9a4';
  for (let i = 0; i < 3; i++) ctx.fillRect(x - 9, y + 9 + i * 7, 20, 3);
  rr(ctx, x - 6, y + 7, 14, 20, 3, '#8fa9a4');
  rr(ctx, x - 2, y + 13, 6, 8, 2, P.amber);
}

function drawPackageIcon(ctx: Ctx, x: number, y: number): void {
  rr(ctx, x - 16, y, 34, 34, 8, 'rgba(14,15,20,.78)');
  rr(ctx, x - 10, y + 8, 22, 18, 2, '#b98a54');
  ctx.fillStyle = '#e8d0a4';
  ctx.fillRect(x - 1, y + 8, 4, 18);
}

function drawSeedlingIcon(ctx: Ctx, x: number, y: number): void {
  rr(ctx, x - 16, y, 34, 34, 8, 'rgba(14,15,20,.78)');
  ctx.save();
  ctx.translate(x + 1, y + 30);
  ctx.scale(0.7, 0.7);
  drawSeedling(ctx, 0, 0);
  ctx.restore();
}

/** A generator part in Kip's arms. */
function drawPartIcon(ctx: Ctx, x: number, y: number): void {
  rr(ctx, x - 16, y, 34, 34, 8, 'rgba(14,15,20,.78)');
  for (let i = 0; i < 4; i++) rr(ctx, x - 10 + i * 6, y + 9, 5, 17, 2, i % 2 ? '#c9803e' : '#a8642c');
}

function drawHeatIcon(ctx: Ctx, x: number, y: number): void {
  rr(ctx, x - 16, y, 34, 34, 8, 'rgba(14,15,20,.78)');
  ctx.strokeStyle = '#ff8a5a';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 9, y + 10);
  for (let i = 0; i < 3; i++) {
    ctx.lineTo(x + 11, y + 12 + i * 6);
    ctx.lineTo(x - 9, y + 14 + i * 6);
  }
  ctx.stroke();
}

type DrawIcon = (ctx: Ctx, x: number, y: number, on: boolean) => void;
const UPGRADE_ICONS: readonly (readonly [Upgrade, DrawIcon])[] = [
  ['thruster', drawThrusterIcon],
  ['solar', drawSolarIcon],
  ['scanner', drawScannerIcon],
  ['heatCoil', drawHeatIcon],
  ['arm', drawArmIcon],
  ['tuner', drawTunerIcon],
  ['booster', drawBoosterIcon],
  ['syncLink', drawSyncIcon],
  ['overload', drawOverloadIcon],
];

/** Story subtitles come first, then the game's own messages. Practical notices are a toast of their own. */
export function drawMessages(v: View, game: Game): void {
  const { msg, note, voice } = game;
  // The crew stands high up, so during the memory the box stays at the bottom, also on touch screens.
  const low = !v.touch || (game.inStory && game.visit.memory !== null);
  let bottom = 0;
  if (voice.showsStoryLine) bottom = drawMessage(v, subtitle(voice.line!), 1, low);
  else if (msg.t > 0 && msg.text) bottom = drawMessage(v, msg.text, Math.min(1, msg.t * 2), low);

  // On touch screens the message box is at the top as well, so the toast hangs below it.
  // High up it would cover Kip, so there it moves to the lower half.
  const high = game.playing && game.kip.y < 4;
  const top = high ? 480 : low ? 100 : Math.max(134, bottom + 12);
  if (note.t > 0) {
    const shown = v.calm ? 1 : Math.min(1, note.age * 6);
    drawToast(v, game, note.text, note.tone, top - 14 * (1 - shown), Math.min(shown, note.t * 3));
  } else if (voice.showsSystemLine) {
    const tone = SYSTEM_TONES[voice.line!.id] ?? 'info';
    // Other system lines repeat what the message box already says.
    if (tone !== 'info' || !bottom) drawToast(v, game, subtitle(voice.line!), tone, top, 1);
  }
  drawKipLog(v, game, low ? 100 : Math.max(100, bottom + 12));
}

/** What Kip writes about himself, typed under his task. */
function drawKipLog(v: View, game: Game, top: number): void {
  const { ctx } = v;
  const s = v.touch ? 1.4 : 1;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = `600 ${17 * s}px "Chakra Petch", sans-serif`;
  game.kipLog.lines.forEach(({ id, age }, i) => {
    const text = KIP_LOGS[id];
    const w = ctx.measureText(text).width + 26 * s;
    const y = top + i * 36 * s;
    ctx.globalAlpha = Math.max(0, Math.min(1, age * 5, (KIP_LOG.life - age) * 2));
    rr(ctx, W - 12 - w, y, w, 30 * s, 8, 'rgba(14,15,20,.82)');
    ctx.fillStyle = P.kip;
    ctx.fillRect(W - 12 - w, y + 6 * s, 3, 18 * s);
    ctx.fillStyle = P.eye;
    ctx.fillText(v.calm ? text : text.slice(0, Math.ceil(age * 32)), W + 2 * s - w, y + 21 * s);
  });
  ctx.restore();
}
const SYSTEM_TONES: Partial<Record<string, ToastTone>> = {
  SYS_CHARGER: 'charge',
  SYS_FULL: 'charge',
  SYS_LOW: 'warn',
  SYS_CRITICAL: 'warn',
};

/** A small notice in the top middle, only as wide as its text. About the battery, it shows the battery. */
function drawToast(v: View, game: Game, text: string, tone: ToastTone, top: number, opacity: number): void {
  const { ctx } = v;
  const s = v.touch ? 1.5 : 1;
  ctx.save();
  ctx.globalAlpha = Math.max(0, opacity);
  ctx.font = `600 ${16 * s}px Inter, sans-serif`;
  const lines = wrapCached(ctx, text, 370 * s);
  let textW = 0;
  for (const line of lines) textW = Math.max(textW, ctx.measureText(line).width);
  const w = textW + 72 * s;
  const h = (lines.length * 21 + 19) * s;
  const x = (W - w) / 2;
  const middle = top + h / 2;
  const color = tone === 'charge' ? P.teal : tone === 'warn' ? P.amber : '#a7adba';
  rr(ctx, x, top, w, h, 12 * s, 'rgba(14,15,20,.9)', color, 2);

  const ix = x + 14 * s;
  if (tone === 'info') {
    rr(ctx, ix + 4 * s, middle - 10 * s, 20 * s, 20 * s, 10 * s, color);
    ctx.fillStyle = '#14151a';
    ctx.fillRect(ix + 12.5 * s, middle - 6 * s, 3 * s, 7 * s);
    ctx.fillRect(ix + 12.5 * s, middle + 3 * s, 3 * s, 3 * s);
  } else {
    const pct = fraction(game.kip);
    rr(ctx, ix, middle - 8 * s, 26 * s, 16 * s, 4 * s, '#20232a', '#a7adba', 2);
    rr(ctx, ix + 27 * s, middle - 4 * s, 3 * s, 8 * s, 1, '#a7adba');
    rr(ctx, ix + 3 * s, middle - 5 * s, Math.max(3, 20 * s * pct), 10 * s, 2, LEVEL_COLOR[level(pct)]);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = '#eef0f3';
  for (let i = 0; i < lines.length; i++) ctx.fillText(lines[i], x + 54 * s, top + (25 + i * 21) * s);
  ctx.restore();
}

/**
 * The message box sits at the bottom. On touch screens it moves under the HUD with larger text,
 * because the buttons cover the bottom corners and the whole game is drawn smaller.
 * Returns where it ends.
 */
function drawMessage(v: View, text: string, opacity: number, low: boolean): number {
  const { ctx } = v;
  const [size, line, width] = v.touch ? [30, 40, 1080] : [21, 30, 960];
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.font = `500 ${size}px Inter, sans-serif`;
  ctx.textAlign = 'center';
  const lines = wrapCached(ctx, text, width - 60);
  const h = lines.length * line + 26;
  const top = low ? H - 40 - h : 134;
  rr(ctx, (W - width) / 2, top, width, h, 14, 'rgba(14,15,20,.85)', '#3a3f4a', 2);
  ctx.fillStyle = '#eef0f3';
  for (let i = 0; i < lines.length; i++) ctx.fillText(lines[i], W / 2, top + 6 + line * (i + 1));
  ctx.restore();
  return top + h;
}

const BUBBLE = 'rgba(14,15,20,.9)';
const EDGE = '#4a5060';

const keyOf = (v: View, key: string) => (key === 'Q' ? v.alt : key === 'R' ? v.overload : v.act);

/** A bubble above Kip for a single action, or a card above the object for a choice. */
const box = { x: 0, y: 0, w: SCOUT.size, h: 1 };
/** Where the bubble hangs over Spark, above its battery. */
function sparkBox(s: { x: number; y: number }): typeof box {
  box.x = s.x - box.w / 2;
  box.y = s.y - 0.55;
  return box;
}

function drawPrompt(v: View, game: Game): void {
  const { kip } = game;
  const { target, asVesper, scouting } = game.visit;
  const actor = scouting && game.spark ? sparkBox(game.spark) : asVesper && game.vesper ? game.vesper : kip;
  if (!kip.prompt || !target || !game.inStory) return;
  const { ctx } = v;
  const prompt: Prompt = PROMPTS[kip.prompt];
  const s = v.touch ? 1.4 : 1;
  const optionFont = `600 ${18 * s}px Inter, sans-serif`;
  const row = 40 * s;
  const pad = 14 * s;

  ctx.font = optionFont;
  const capWidth = (key: string) => Math.max(27 * s, ctx.measureText(key).width + 14 * s);
  let options = -24 * s;
  for (const o of prompt.options) {
    options += 33 * s + capWidth(keyOf(v, o.key)) + ctx.measureText(o.text).width;
  }

  let w = options + pad * 2;
  let title: readonly string[] = [];
  if (prompt.title) {
    ctx.font = `400 ${17 * s}px Inter, sans-serif`;
    title = wrapCached(ctx, prompt.title, Math.max(options, 330 * s));
    for (const line of title) w = Math.max(w, ctx.measureText(line).width + pad * 2);
  }
  const titleH = title.length ? title.length * 23 * s + 10 * s : 0;
  const h = titleH + row + 8 * s;

  const anchorX = prompt.title
    ? sx(v, target.x + (CARD_OFFSET[target.kind] ?? 0.5))
    : sx(v, actor.x + actor.w / 2);
  const tip = prompt.title
    ? (target.floor - (target.kind === 'rook' && !v.touch ? 4.9 : 2.75)) * TS
    : (actor.y - 0.65) * TS;
  const x = Math.max(16, Math.min(W - 16 - w, anchorX - w / 2));
  // High up there is no room above: the card hangs below the floor instead.
  const below = tip - 12 - h < CARD_MIN_TOP;
  const end = below ? (prompt.title ? target.floor : actor.y + actor.h) * TS + 18 : tip;
  const top = below ? end + 12 : end - 12 - h;
  const edge = below ? top + 1 : top + h - 1;

  rr(ctx, x, top, w, h, 12, BUBBLE, EDGE, 2);
  ctx.beginPath();
  ctx.moveTo(anchorX - 11, edge);
  ctx.lineTo(anchorX, end);
  ctx.lineTo(anchorX + 11, edge);
  ctx.fillStyle = BUBBLE;
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#d7dae0';
  if (title.length) ctx.font = `400 ${17 * s}px Inter, sans-serif`;
  for (let i = 0; i < title.length; i++) ctx.fillText(title[i], x + w / 2, top + (30 + i * 23) * s);

  ctx.font = optionFont;
  let ox = x + (w - options) / 2;
  const cy = top + titleH + 4 * s + row / 2;
  for (const o of prompt.options) {
    const key = keyOf(v, o.key);
    const cap = capWidth(key);
    const tall = 27 * s;
    const held = o.hold ? Math.min(1, kip.holdE / game.visit.holdTime) : 0;
    rr(ctx, ox, cy - tall / 2, cap, tall, 6, '#2c2f37', '#8a909c', 2);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#eef0f3';
    ctx.fillText(key, ox + cap / 2, cy + 6.5 * s);
    ctx.textAlign = 'left';
    ctx.fillText(o.text, ox + cap + 9 * s, cy + 6.5 * s);
    if (o.hold) {
      rr(ctx, x + pad, top + h - 9 * s, w - pad * 2, 5 * s, 2, '#2c2f37');
      if (held > 0) rr(ctx, x + pad, top + h - 9 * s, (w - pad * 2) * held, 5 * s, 2, P.teal);
    }
    ox += cap + 9 * s + ctx.measureText(o.text).width + 24 * s;
  }
}
/** Tiles from an object's column to the middle of its drawing. */
const CARD_MIN_TOP = 8;
const CARD_OFFSET: Partial<Record<Obj['kind'], number>> = {
  cleaner: 0.8,
  crew: 0.95,
  spark: 0.5,
  gate: 0.5,
  walker: 0.5,
  radioWalker: 0.5,
};

const wrapped = new Map<string, string[]>();
/** Wrapping measures every word, so each text is only wrapped once per font and width. */
export const clearTextCache = (): void => wrapped.clear();

export function wrapCached(ctx: Ctx, text: string, maxW: number): string[] {
  const key = `${ctx.font}|${Math.round(maxW)}|${text}`;
  let lines = wrapped.get(key);
  if (!lines) {
    if (wrapped.size > 50) wrapped.clear();
    wrapped.set(key, (lines = wrap(ctx, text, maxW)));
  }
  return lines;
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
