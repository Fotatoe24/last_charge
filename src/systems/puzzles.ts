import { BOARD, DRAIN, REACH, VALVE } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { AREA_META, isAreaId } from '../levels/areas';
import { holdJob, near, showPrompt } from '../modes/story';
import { TEXT } from '../story/dialogue';
import { boardOf, isLit, isRouted, saveUnits, unitsOf } from '../world/power';

// ---- Mirrors: turn them until the sun reaches the panel of a dead charger.

export const lightOf = (area: string) => (isAreaId(area) ? AREA_META[area]?.light : undefined);
const indexOf = (o: Obj) => Number(o.id.split('./')[1]) - 1;
/** Which way a mirror points now: its `progress`. */
export const isAimed = (game: Game, o: Obj): boolean =>
  isLit(game.save.flags.resolved, game.save.area) ||
  o.progress === lightOf(game.save.area)!.right[indexOf(o)];

export function updateMirror(game: Game, o: Obj): void {
  const { save, objs, controls } = game;
  const { resolved } = save.flags;
  if (isLit(resolved, save.area) || !near(game, o, REACH.use)) return;
  showPrompt(game, o, 'mirror');
  if (!controls.pressed('act')) return;
  o.progress = (o.progress + 1) % lightOf(save.area)!.places;
  game.emit('wheel');
  if (!objs.every((m) => m.kind !== 'mirror' || isAimed(game, m))) return;
  resolved.push(`${save.area}.light`);
  connect(game);
  game.emit('charger');
  game.say(TEXT.mirrors_done, 5);
  game.persist();
}

function connect({ objs }: Game, live = true): void {
  for (const o of objs) if (o.socket) o.unpowered = !live;
}

// ---- Valves: one lets the water out of the south pool, the other out of the north one. It comes back.

export interface Pools {
  south: number; // seconds since its valve was turned
  north: number;
}
export const fullPools = (): Pools => ({ south: Infinity, north: Infinity });

/** The row of the water's surface in a pool: normally VALVE.surface, one lower for each row it has lost. */
export function surfaceOf(t: number): number {
  const down = Math.min(t / VALVE.falls, (VALVE.open - t) / VALVE.rises, 1);
  return VALVE.surface + VALVE.depth * Math.max(0, down);
}
export const poolAt = (x: number): keyof Pools => (x < VALVE.between ? 'south' : 'north');

export function updatePools({ visit }: Game, dt: number): void {
  visit.pools.south += dt;
  visit.pools.north += dt;
}

export function updateValve(game: Game, o: Obj, dt: number): void {
  const pool = o.id.endsWith('(1') ? 'south' : 'north';
  const { visit } = game;
  if (visit.pools[pool] < VALVE.open || !near(game, o, REACH.use)) return;
  showPrompt(game, o, 'valve');
  if (!holdJob(game, o, dt, { seconds: VALVE.hold, cost: DRAIN.valve, poor: 'gate_poor' })) return;
  o.progress = 0;
  game.kip.holdE = 0;
  game.kip.cleaning = false;
  visit.pools[pool] = 0;
  game.emit('gates');
  game.say(TEXT.valve_open, 5);
}

// ---- Power boards: a few units for more machines than they can feed. Kip can lend some of his own.

export interface Routing {
  at: number; // the machine that is selected
}

/** Units that are not on any machine, and how many of those in use came from Kip. */
export function supplyOf(game: Game): { free: number; lent: number } {
  const board = boardOf(game.save.area)!;
  const used = unitsOf(game.save.flags.resolved, game.save.area).reduce((a, b) => a + b, 0);
  return { free: Math.max(0, board.supply - used), lent: Math.max(0, used - board.supply) };
}

export function updateBoard(game: Game, o: Obj): void {
  if (!near(game, o, REACH.use)) return;
  showPrompt(game, o, 'board');
  if (!game.controls.pressed('act')) return;
  game.kip.prompt = null;
  game.scanning = false;
  game.visit.routing = { at: 0 };
  game.emit('scanOn');
}

/** Left and right choose a machine. E gives it a unit, or empties it once it has all it needs. */
export function updateRouting(game: Game, routing: Routing): void {
  const { controls, visit, save } = game;
  const { machines } = boardOf(save.area)!;
  if (controls.pressed('alt')) {
    visit.routing = null;
    game.emit('scanOff');
    game.persist();
    return;
  }
  const step = Number(controls.pressed('right')) - Number(controls.pressed('left'));
  if (step) {
    routing.at = (routing.at + step + machines.length) % machines.length;
    game.emit('menuMove');
  }
  if (controls.pressed('act')) route(game, routing.at);
}

function route(game: Game, at: number): void {
  const { save, kip } = game;
  const { resolved } = save.flags;
  const { machines, lend } = boardOf(save.area)!;
  const units = unitsOf(resolved, save.area);
  const { free, lent } = supplyOf(game);
  const full = units[at] >= machines[at].needs;
  const cannot =
    free > 0 ? null : lent >= lend ? 'none' : kip.charge <= BOARD.unit + BOARD.spare ? 'poor' : null;
  if (full || (cannot && units[at] > 0)) units[at] = 0;
  else if (cannot) return game.toast(cannot === 'none' ? TEXT.board_empty : TEXT.board_poor, 4, 'warn');
  else units[at]++;
  saveUnits(resolved, save.area, units);
  // What Kip lends is charge. He gets it back when he takes the unit back.
  kip.charge = Math.min(kip.cap, kip.charge + (lent - supplyOf(game).lent) * BOARD.unit);
  game.emit(units[at] >= machines[at].needs ? 'charger' : 'read');
  if (isRouted(resolved, save.area, 'lights')) game.world.dark = false;
  else if (machines.some((m) => m.id === 'lights')) game.world.dark = true;
  connect(game, isRouted(resolved, save.area, 'socket'));
}
