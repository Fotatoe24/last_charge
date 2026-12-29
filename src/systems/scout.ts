import { BATTERY, SCOUT } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Spark } from '../entities/spark';
import type { Game } from '../game';
import { areaIndex } from '../levels/areas';
import { readNote, resolve, showPrompt } from '../modes/story';
import { TEXT } from '../story/dialogue';
import { moveBody, type Body } from '../world/collision';
import type { World } from '../world/world';
import { charge } from './battery';
import { isBrave } from './mood';

// Scout mode: the player steers Spark while Kip waits. Spark flies on 20 units of its own.

/** The switch of an area has been flipped, by Spark or by Kip. */
export const isFlipped = (resolved: readonly string[], area: string): boolean =>
  resolved.includes(`${area}.*1`);

/** Spark can detach from the metro on. With the Sync link in the hall, the same key belongs to Vesper. */
export const canScout = (game: Game): boolean =>
  game.inStory && game.spark !== null && !game.vesper && areaIndex(game.save.area) >= areaIndex(SCOUT.from);

const skies = new WeakMap<World, World>();
/** The world as Spark meets it: grates let it through, and it does not dive. */
function skyOf(world: World): World {
  let sky = skies.get(world);
  if (!sky) {
    sky = {
      ...world,
      get: (x, y) => {
        const c = world.get(x, y);
        return c === 'v' ? '.' : c === '~' ? '#' : c;
      },
    };
    skies.set(world, sky);
  }
  return sky;
}

export function updateScout(game: Game, dt: number): void {
  const { spark, visit, kip, controls } = game;
  if (!spark || game.vesper) return;
  if (kip.dead) visit.scouting = false;
  else if (controls.pressed('swap')) toggle(game);
  if (visit.scouting) fly(game, spark, dt);
  else comeHome(game, spark, dt);
}

function toggle(game: Game): void {
  const { visit, save, spark } = game;
  if (visit.scouting) {
    visit.scouting = false;
    return game.emit('scanOff');
  }
  if (spark!.away > 0) return;
  if (!canScout(game)) return game.toast(TEXT.scout_early, 4);
  if (!isBrave(game)) {
    game.emit('chirp');
    return game.toast(TEXT.scout_scared, 4);
  }
  if (save.flags.sparkCharge < SCOUT.least) return game.toast(TEXT.scout_empty, 4, 'warn');
  visit.scouting = true;
  spark!.vx = spark!.vy = 0;
  // It hovers wherever it likes, so it may be inside something. It starts from Kip then.
  if (blocked(game, spark!)) {
    spark!.x = game.kip.x + game.kip.w / 2;
    spark!.y = game.kip.y + SCOUT.size;
  }
  game.emit('chirpHappy');
  const { resolved } = save.flags;
  if (resolved.includes('spark.scouted')) return;
  resolved.push('spark.scouted');
  game.say(TEXT.scout_help, 9);
}

function blocked(game: Game, s: Spark): boolean {
  const { world } = game;
  const c = world.get(Math.floor(s.x), Math.floor(s.y));
  return s.y < 0.5 || !'.,s_wo'.includes(c);
}

const body: Body = { x: 0, y: 0, w: SCOUT.size, h: SCOUT.size, vx: 0, vy: 0, ground: false };

function fly(game: Game, s: Spark, dt: number): void {
  const { controls, visit, kip, save, world } = game;
  const dir = (controls.held('right') ? 1 : 0) - (controls.held('left') ? 1 : 0);
  const climbing = controls.held('jump') || controls.held('up');
  const ease = Math.min(1, dt * SCOUT.ease);
  s.vx += (dir * SCOUT.speed - s.vx) * ease;
  s.vy += ((climbing ? -SCOUT.rise : controls.held('down') ? SCOUT.rise : SCOUT.sink) - s.vy) * ease;
  if (dir) s.look = dir;

  const half = SCOUT.size / 2;
  body.x = s.x - half;
  body.y = s.y - half;
  body.vx = s.vx;
  body.vy = s.vy;
  moveBody(body, skyOf(world), dt);
  s.vx = body.vx;
  s.vy = body.vy;
  s.y = Math.max(SCOUT.top, Math.min(SCOUT.bottom, body.y + half));
  s.x = body.x + half;
  const from = kip.x + kip.w / 2;
  if (Math.abs(s.x - from) > SCOUT.leash) {
    s.x = from + Math.sign(s.x - from) * SCOUT.leash;
    s.vx = 0;
    if (game.note.t <= 0) game.toast(TEXT.scout_far, 3);
  }
  s.excitedT = Math.max(0, s.excitedT - dt);

  use(game, s);

  const { flags } = save;
  flags.sparkCharge = Math.max(0, flags.sparkCharge - SCOUT.drain * dt);
  if (flags.sparkCharge > 0) return;
  visit.scouting = false;
  game.emit('scanOff');
  game.toast(TEXT.scout_out, 4, 'warn');
}

/** What Spark can do on its own: flip a switch, read, and carry one battery cell. */
function use(game: Game, s: Spark): void {
  const act = game.controls.pressed('act');
  for (const o of game.objs) {
    const dx = Math.abs(s.x - (o.x + 0.5));
    if (dx > SCOUT.reach || s.y > o.floor || s.y < o.floor - SCOUT.reachUp) continue;
    if (o.kind === 'cell' && !o.done && !s.carrying) {
      o.done = true;
      s.carrying = o;
      game.emit('read');
      game.toast(TEXT.scout_cell, 3, 'charge');
    } else if (o.kind === 'switch' && !o.done) {
      showPrompt(game, o, 'flip');
      if (act) flip(game, o);
    } else if ((o.kind === 'note' || o.kind === 'log') && !o.unpowered) {
      showPrompt(game, o, 'read');
      if (act) readNote(game, o);
    }
  }
}

/** Following Kip again: it hands over what it carries, and refills from him, one unit for one unit. */
function comeHome(game: Game, s: Spark, dt: number): void {
  const { kip, save } = game;
  if (kip.dead || s.away > 0) return;
  if (Math.hypot(s.x - (kip.x + kip.w / 2), s.y - (kip.y + kip.h / 2)) > SCOUT.home) return;
  if (s.carrying) {
    charge(kip, BATTERY.cell);
    game.emit('cell');
    resolve(game, s.carrying);
    s.carrying = null;
  }
  const { flags } = save;
  const missing = SCOUT.units - flags.sparkCharge;
  const spare = kip.charge - SCOUT.reserve;
  if (missing <= 0 || spare <= 0) return;
  const amount = Math.min(SCOUT.refill * dt, missing, spare);
  flags.sparkCharge += amount;
  kip.charge -= amount; // not a drain: cold and weight do not change it
}

export function flip(game: Game, o: Obj): void {
  const { save, objs } = game;
  o.done = true;
  resolve(game, o);
  game.emit('wheel');
  game.emit('open');
  if (save.area === 'scrapyard') {
    for (const c of objs) if (c.kind === 'crusher') c.done = true;
    game.say(TEXT.crushers_off, 5);
  } else game.say(TEXT.bridge_out, 5);
}
