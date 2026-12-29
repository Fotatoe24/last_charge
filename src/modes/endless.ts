import { rng, type Rng } from '../core/rng';
import { BATTERY, ENDLESS as T, REACH, STORY, VIEW, VIEW_COLS } from '../core/tuning';
import { createKip } from '../entities/kip';
import type { Game } from '../game';
import type { SaveData } from '../core/save';
import { SCREENS, TEXT, ZONE_NAMES, zoneReached } from '../story/dialogue';
import { OUTDOOR, type Theme } from '../world/world';
import { newVisit } from './story';
import { charge } from '../systems/battery';

/** The scenery along the way. After the snow it starts over. */
export const ZONES = ['endless', 'highway', 'dam', 'pass'] as const satisfies readonly Theme[];
const zoneIndex = (metres: number) => Math.floor(Math.max(0, metres) / T.zoneLength);
export const zoneAt = (metres: number): Theme => ZONES[zoneIndex(metres) % ZONES.length];

/** A date as a number, such as 20270131. Everyone who plays on the same date gets the same course. */
export const dayNumber = (d: Date): number =>
  d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
/** Spreads neighbouring dates far apart. */
export const dailySeed = (day: number): number => Math.imul(day, 2654435761) >>> 0;

export interface EndlessState {
  day: number; // the date of a daily run, or 0 for a free run
  themes: Theme[]; // per column, so that a platform never changes halfway
  zone: number; // the farthest zone reached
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

export function newEndless(seed: number, day = 0): EndlessState {
  return {
    day,
    themes: [],
    zone: 0,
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
    const theme = zoneAt(x0 - T.spawnX);
    for (let i = 0; i < len; i++) {
      E.themes[x0 + i] = theme;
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
    if (x0 >= T.bigGapFrom && E.r() < T.bigGapChance) gap += T.bigGapExtra;
    E.generated += len + gap;
    E.lastGap = gap;
    E.prevTop = top;
  }
}

export function enterEndless(game: Game, seed: number, day = 0): void {
  const E = (game.endless = newEndless(seed, day));
  generate(E, T.initialTiles);
  game.world = {
    width: Infinity,
    name: SCREENS.endless,
    theme: ZONES[0],
    dark: false,
    outdoor: true,
    deco: null,
    get: (x, y) => E.cols[x]?.[y] ?? '.',
    themeAt: (x) => E.themes[x] ?? ZONES[0],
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
  game.note.t = 0; // nothing left over from the story
  game.say(day ? TEXT.daily_intro : TEXT.endless_intro, 4.5);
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

  game.world.theme = zoneAt(k.x - T.spawnX);
  game.world.outdoor = OUTDOOR.has(game.world.theme);
  if (zoneIndex(metres) > E.zone) {
    E.zone = zoneIndex(metres);
    game.emit('ping');
    game.say(zoneReached(metres, ZONE_NAMES[E.zone % ZONES.length]), 4);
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
      game.toast(TEXT.endless_charger, 2, 'charge');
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

/** The distance to beat: today's for a daily run, the best ever for a free one. */
export function bestFor(save: SaveData, day: number): number {
  if (!day) return save.endlessBest;
  return save.daily.day === day ? save.daily.best : 0;
}

/** Saves the distance if it beats the best. Also used when the player quits a run. */
export function recordBest(game: Game): boolean {
  const { save } = game;
  const { day, maxX } = game.endless!;
  const metres = Math.floor(maxX);
  const isBest = metres > bestFor(save, day);
  if (day) {
    if (isBest) save.daily = { day, best: metres };
    save.dailyBest = Math.max(save.dailyBest, metres);
  } else if (isBest) save.endlessBest = metres;
  if (isBest) game.persist();
  return isBest;
}

function endRun(game: Game, title: string, metres: number): void {
  const isBest = recordBest(game);
  game.end({
    kind: 'run',
    title,
    text: SCREENS.runText(metres, bestFor(game.save, game.endless!.day), isBest),
  });
}
