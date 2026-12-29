import { DRAIN, EFFECTS, SEARCH } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { TEXT } from '../story/dialogue';
import { isSolid, type World } from '../world/world';
import { drain } from './battery';

/** Rook cannot move, but its lamp still searches the tunnel and its claw still collects. */
export interface Search {
  t: number; // seconds into the current turn of the lamp
  seen: number; // seconds Kip has been in the light
  claw: { t: number; x: number; y: number } | null; // on its way to where Kip was seen
  rest: number; // seconds until the claw can go out again
}
export const newSearch = (): Search => ({ t: 0, seen: 0, claw: null, rest: 0 });

export const lampOf = (rook: Obj) => ({ x: rook.x + SEARCH.lampX, y: rook.floor - SEARCH.lampUp });

/** Where the light points, in radians below the horizon, looking south. Null while it is turned away. */
export function beamAngle({ t }: Search): number | null {
  if (t < SEARCH.away) return null;
  return SEARCH.far + ((t - SEARCH.away) / SEARCH.sweep) * (SEARCH.near - SEARCH.far);
}

/** How far light travels from the lamp at this angle before something solid stops it. */
export function rayLength(world: World, lamp: { x: number; y: number }, angle: number, max: number): number {
  const [dx, dy] = [-Math.cos(angle), Math.sin(angle)];
  for (let r = 0; r < max; r += SEARCH.grain)
    if (isSolid(world, Math.floor(lamp.x + dx * r), Math.floor(lamp.y + dy * r))) return r;
  return max;
}

/** Kip's chest, seen from the lamp. Null if something solid is in between, or if he is too far or too close. */
export function sightAngle(game: Game, rook: Obj, x = game.kip.x, y = game.kip.y): number | null {
  const lamp = lampOf(rook);
  const dx = lamp.x - (x + game.kip.w / 2);
  const dy = y + game.kip.h / 2 - lamp.y;
  if (dx <= 0 || dx > SEARCH.reach) return null;
  const angle = Math.atan2(dy, dx);
  if (angle > SEARCH.near) return null;
  const distance = Math.hypot(dx, dy);
  return rayLength(game.world, lamp, angle, distance) < distance ? null : angle;
}

export function updateSearchlight(game: Game, rook: Obj, dt: number): void {
  const { kip, visit } = game;
  const { search } = visit;
  if (rook.done || kip.dead) {
    search.claw = null;
    search.seen = 0;
    return;
  }
  if (rook.x - kip.x > SEARCH.wakes) return;
  search.t += dt;
  if (search.t > SEARCH.away + SEARCH.sweep) search.t = 0;
  search.rest -= dt;

  const beam = beamAngle(search);
  const sight = sightAngle(game, rook);
  const lit = beam !== null && sight !== null && Math.abs(beam - sight) < SEARCH.half;
  if (lit && !visit.told.has('searchlight')) {
    visit.told.add('searchlight');
    game.toast(TEXT.searchlight, 6, 'warn');
  }

  const { claw } = search;
  if (claw) {
    claw.t += dt;
    if (claw.t < SEARCH.clawTime) return;
    search.claw = null;
    search.rest = SEARCH.rest;
    const missed = Math.abs(kip.x - claw.x) > SEARCH.grip || sight === null;
    game.emit(missed ? 'land' : 'zap');
    if (missed) return;
    drain(kip, Math.min(DRAIN.claw, Math.max(0, kip.charge - 1)));
    kip.vx = -SEARCH.throwBack;
    kip.vy = -SEARCH.throwUp;
    kip.ground = false;
    game.fx.bump(EFFECTS.shakeFall);
    game.toast(TEXT.claw_hit, 4, 'warn');
    return;
  }
  search.seen = lit ? search.seen + dt : 0;
  if (search.seen < SEARCH.notice || search.rest > 0) return;
  search.seen = 0;
  search.claw = { t: 0, x: kip.x, y: kip.y + kip.h / 2 };
  game.emit('wheel');
}
