import { rng, type Rng } from '../core/rng';
import { BATTERY, ENDLESS as T, REACH, STORY, VIEW, VIEW_COLS } from '../core/tuning';
import { createKip } from '../entities/kip';
import type { Game } from '../game';
import { SCREENS, TEXT } from '../story/dialogue';
import { newVisit } from './story';
import { charge } from '../systems/battery';

export interface EndlessState {
  cols: (string[] | undefined)[]; // undefined = gap
  cells: { x: number; y: number; taken: boolean }[];
  chargers: { x: number; top: number; used: boolean }[];
  generated: number;
  prevTop: number;
  lastGap: number;
  lastCharger: number;
  maxX: number;
  unlocked: boolean;
  deadT: number;
  r: Rng;
}

export function newEndless(seed: number): EndlessState {
  return {
    cols: [],
    cells: [],
    chargers: [],
    generated: 0,
    prevTop: T.topMax,
    lastGap: 0,
    lastCharger: 0,
    maxX: 0,
    unlocked: false,
    deadT: 0,
    r: rng(seed),
  };
}

/** Generates rooftops until at least column `toX`. The order of r() calls matters: it defines a seed. */
export function generate(E: EndlessState, toX: number): void {
  const int = (n: number) => Math.floor(E.r() * n);
  while (E.generated < toX) {
    const first = E.generated === 0;
    const x0 = E.generated;
    const len = first ? T.firstLength : T.lengthMin + int(T.lengthSpread);
    let top: number = T.topMax;
    if (!first) {
      const change = E.lastGap >= T.wideGap ? int(3) : int(5) - 2;
      top = Math.max(T.topMin, Math.min(T.topMax, E.prevTop + change));
    }
    for (let i = 0; i < len; i++) {
      E.cols[x0 + i] = Array.from({ length: VIEW.rows }, (_, y) => (y >= top ? '#' : '.'));
    }

    if (!first && len > 6 && E.r() < T.crateChance) {
      const cx = x0 + 2 + int(len - 4);
      E.cols[cx]![top - 1] = 'b';
      if (E.r() < T.stackChance && cx + 1 < x0 + len - 1) {
        E.cols[cx + 1]![top - 1] = 'b';
        E.cols[cx + 1]![top - 2] = 'b';
      }
    }
    const middle = x0 + Math.floor(len / 2);
    if (!first && E.r() < T.cellChance)
      E.cells.push({ x: middle + 0.2, y: top - T.cellHeight, taken: false });
    if (x0 - E.lastCharger > T.chargerEvery && len >= T.chargerMinLength) {
      E.chargers.push({ x: middle - 1, top, used: false });
      E.lastCharger = x0;
    }

    let gap = T.gapMin + int(T.gapSpread);
    if (E.unlocked && E.r() < T.bigGapChance) gap += T.bigGapExtra;
    E.generated += len + gap;
    E.lastGap = gap;
    E.prevTop = top;
  }
}

export function enterEndless(game: Game, seed: number): void {
  const E = (game.endless = newEndless(seed));
  generate(E, T.initialTiles);
  game.world = {
    width: Infinity,
    name: SCREENS.endless,
    theme: 'endless',
    dark: false,
    outdoor: true,
    deco: null,
    get: (x, y) => E.cols[x]?.[y] ?? '.',
  };
  game.voice.stop();
  game.objs = [];
  game.spark = null;
  game.vesper = null;
  game.finale = null;
  game.scanning = false;
  game.wet = false;
  game.visit = newVisit();
  game.fx.clear();
  game.kip = createKip(T.spawnX, STORY.floorRow, BATTERY.endlessStart, BATTERY.startCapacity);
  game.task = 'endless';
  game.cam = 0;
  game.fade = 1;
  game.mode = 'endless';
  game.say(TEXT.endless_intro, 4.5);
}

export function updateEndless(game: Game, dt: number): void {
  const k = game.kip;
  const E = game.endless!;
  generate(E, Math.floor(game.cam + VIEW_COLS + T.lookahead));
  E.maxX = Math.max(E.maxX, k.x - T.spawnX);
  const metres = Math.floor(E.maxX);
  if (!E.unlocked && metres >= T.thrusterAt) {
    E.unlocked = true;
    game.say(TEXT.thruster_online, 6);
  }

  const midX = k.x + k.w / 2;
  const midY = k.y + k.h / 2;
  for (const c of E.cells) {
    if (!c.taken && Math.abs(midX - c.x) < REACH.cell.x && Math.abs(midY - c.y) < REACH.cell.y) {
      c.taken = true;
      charge(k, BATTERY.cell);
      game.emit('cell');
    }
  }
  for (const c of E.chargers) {
    if (!c.used && k.ground && Math.abs(midX - (c.x + 0.5)) < T.chargerReach) {
      c.used = true;
      charge(k, T.chargerCharge);
      game.emit('charger');
      game.voice.say('SYS_CHARGER');
      game.say(TEXT.endless_charger, 2);
    }
  }

  if (k.y > VIEW.rows + STORY.fallMargin) {
    game.emit('fall');
    return endRun(game, SCREENS.fellTitle, metres);
  }
  if (k.charge <= 0 && !k.dead) {
    k.dead = true;
    game.emit('shutdown');
    game.voice.say('SYS_SHUTDOWN');
  }
  if (k.dead) {
    E.deadT += dt;
    if (E.deadT >= STORY.shutdownDelay) endRun(game, SCREENS.powerTitle, metres);
  }
}

/** Saves the distance if it beats the best. Also used when the player quits a run. */
export function recordBest(game: Game): boolean {
  const metres = Math.floor(game.endless!.maxX);
  if (metres <= game.save.endlessBest) return false;
  game.save.endlessBest = metres;
  game.persist();
  return true;
}

function endRun(game: Game, title: string, metres: number): void {
  const isBest = recordBest(game);
  game.end({ kind: 'run', title, text: SCREENS.runText(metres, game.save.endlessBest, isBest) });
}
