import { GUST, LOAD, REACH, SHELLS, THIN_ICE } from '../core/tuning';
import type { SaveData } from '../core/save';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { enterArea, near, resolve, setTask, showPrompt } from '../modes/story';
import { TEXT } from '../story/dialogue';
import { isSolid, type World } from '../world/world';
import { think } from './kiplog';
import { startTuning } from './tuner';
import { hasStormed, hasTalked, isPowered, returnToRadioRoom } from './station';

/** The three trips of the long night, in the order of their doors in the station. */
export const TRIPS = ['basement', 'lighthouse', 'antenna'] as const;
export type Trip = (typeof TRIPS)[number];

const has = (save: SaveData, id: string) => save.flags.resolved.includes(id);
export const isTrip = (id: string): id is Trip => (TRIPS as readonly string[]).includes(id);
export const partId = (trip: Trip): string => `${trip}.F1`;
export const deliveredId = (trip: Trip): string => `station.part.${trip}`;
export const toldId = (trip: Trip): string => `station.told.${trip}`;

export const isDelivered = (save: SaveData, trip: Trip): boolean => has(save, deliveredId(trip));
export const partsDelivered = (save: SaveData): number => TRIPS.filter((t) => isDelivered(save, t)).length;
/** The trips are open from the first talk with Vesper until the storm breaks. */
export const areTripsOpen = (save: SaveData): boolean =>
  hasTalked(save) && !hasStormed(save) && !isPowered(save);
/** The next part Kip has brought back but not yet shown to Vesper. */
export const tripToTell = (save: SaveData): Trip | undefined =>
  areTripsOpen(save) ? TRIPS.find((t) => isDelivered(save, t) && !has(save, toldId(t))) : undefined;

/** 0 to 1: how heavy the part in Kip's arms is. */
export const loadOf = (save: SaveData): number =>
  save.area.startsWith('hall') && !isPowered(save) ? LOAD.hall : tripLoad(save);
const tripLoad = (save: SaveData): number =>
  Math.max(0, ...TRIPS.map((t) => (has(save, partId(t)) && !isDelivered(save, t) ? LOAD.of[t] : 0)));

/** The last part is here, and Vesper has nothing left. True until Kip has shared a little more with it. */
export const isFaltering = (save: SaveData): boolean => {
  const trip = tripToTell(save);
  return (
    !!trip && partsDelivered(save) === TRIPS.length && TRIPS.every((t) => t === trip || has(save, toldId(t)))
  );
};

/** Coming home, Kip sets down what he carries. */
export function deliverParts({ flags }: SaveData): void {
  for (const trip of TRIPS)
    if (flags.resolved.includes(partId(trip)) && !flags.resolved.includes(deliveredId(trip)))
      flags.resolved.push(deliveredId(trip));
}

export const tripOf = (door: Obj): Trip => TRIPS[Number(door.id.split('.O')[1]) - 1];

export function updateTripDoor(game: Game, o: Obj): void {
  const { save, kip, controls } = game;
  if (!near(game, o, REACH.use)) {
    o.wasNear = false;
    return;
  }
  if (!areTripsOpen(save)) {
    if (!o.wasNear) game.toast(hasTalked(save) ? TEXT.trip_stormed : TEXT.trip_early, 4);
    o.wasNear = true;
    return;
  }
  const trip = tripOf(o);
  showPrompt(game, o, trip);
  if (controls.pressed('act')) enterArea(game, trip, { charge: kip.charge });
}

export function goHome(game: Game): void {
  const carried = isTrip(game.save.area) && loadOf(game.save) > 0;
  returnToRadioRoom(game, () => (carried ? TEXT.part_home : TEXT.trip_empty));
}

export function updatePart(game: Game, o: Obj): void {
  const { save, controls, objs } = game;
  if (o.done || !near(game, o, REACH.use)) {
    o.wasNear = false;
    return;
  }
  const dish = objs.find((d) => d.kind === 'dish');
  if (dish && !dish.done && save.upgrades.tuner) {
    if (!o.wasNear) game.toast(TEXT.part_locked, 5);
    o.wasNear = true;
    return;
  }
  showPrompt(game, o, 'takePart');
  if (!controls.pressed('act')) return;
  o.done = true;
  game.emit('strip');
  resolve(game, o);
  game.say(TEXT[`part_${save.area as Trip}`], 7);
}

/** The station's own dish, blown off its mark. Once it points true, it hears one thing more, deeper down. */
export function updateDish(game: Game, o: Obj): void {
  const { save, controls } = game;
  if (!near(game, o, REACH.use)) {
    o.wasNear = false;
    return;
  }
  if (!save.upgrades.tuner) {
    if (!o.wasNear) game.toast(TEXT.lock_deaf, 4);
    o.wasNear = true;
    return;
  }
  if (o.done && save.flags.logsHeard.includes('VO_AURORA_01')) return;
  if (game.voice.showsStoryLine) return;
  showPrompt(game, o, o.done ? 'tuneDeep' : 'tuneDish');
  if (controls.pressed('act')) startTuning(game, o);
}

export function dishTuned(game: Game, dish: Obj): void {
  const { logsHeard } = game.save.flags;
  const line = dish.done ? 'VO_AURORA_01' : 'VO_ARCEO_04';
  if (!logsHeard.includes(line)) logsHeard.push(line);
  game.emit('scanOff');
  game.msg.t = 0;
  game.voice.say(line);
  if (dish.done) {
    think(game, 'aurora');
    game.persist();
    return;
  }
  dish.done = true;
  game.emit('gates');
  game.say(TEXT.aurora_message, 9); // once the log has ended
  weighTruth(game);
  resolve(game, dish);
}

/** The Aurora's manifest, and Dr. Arceo's last log. Together they are the truth. */
export function weighTruth(game: Game): void {
  const { flags } = game.save;
  if (flags.truthFound || !flags.resolved.includes('lighthouse.N2')) return;
  if (!flags.logsHeard.includes('VO_ARCEO_04')) return;
  flags.truthFound = true;
  think(game, 'truth');
}

// --- Thin ice on the frozen bay ---

/** Columns of thin ice under strain. `gone` counts down until the water has frozen over again. */
export type Ice = Map<number, { strain: number; gone: number }>;
export const isBroken = (ice: Ice, x: number): boolean => (ice.get(x)?.gone ?? 0) > 0;

export function updateIce(game: Game, dt: number): void {
  const { kip, world, visit } = game;
  if (world.theme !== 'bay') return;
  const { ice } = visit;
  const from = Math.floor(kip.x + 0.1);
  const to = Math.floor(kip.x + kip.w - 0.1);
  const row = Math.floor(kip.y + kip.h + 0.01);
  for (const [x, tile] of ice) {
    const under = x >= from && x <= to;
    if (tile.gone > 0) {
      if (!under) tile.gone -= dt;
    } else if (!under || !kip.ground) tile.strain = Math.max(0, tile.strain - dt / THIN_ICE.heals);
  }
  if (!kip.ground) return;
  const holds = kip.load >= THIN_ICE.heavy ? THIN_ICE.holdsLoaded : THIN_ICE.holds;
  for (let x = from; x <= to; x++) {
    if (world.get(x, row) !== 'i') continue;
    const tile = ice.get(x) ?? { strain: 0, gone: 0 };
    ice.set(x, tile);
    if (tile.strain === 0) game.emit('ice', 0.4);
    tile.strain += dt / holds;
    if (!visit.told.has('ice')) {
      visit.told.add('ice');
      game.toast(TEXT.ice_thin, 5, 'warn');
    }
    if (tile.strain < 1) continue;
    tile.strain = 0;
    tile.gone = THIN_ICE.refreeze;
    game.emit('ice');
    game.emit('splash');
  }
}

// --- Wind on the cliffs ---

/** 0 while it is calm, 1 while it blows. Negative while the next gust is on its way. */
export function gustAt(t: number): number {
  const at = t % GUST.every;
  if (at < GUST.calm - GUST.warn) return 0;
  return at < GUST.calm ? -1 : 1;
}

/** The wind comes from the north. Anything solid on that side keeps it off. */
export function isSheltered(world: World, x: number, y: number): boolean {
  for (let dx = 1; dx <= GUST.shelter; dx++)
    if (isSolid(world, Math.floor(x + dx), Math.floor(y))) return true;
  return false;
}

export function updateWind(game: Game): void {
  const { kip, world, visit } = game;
  kip.wind = 0;
  if (world.theme !== 'cliffs' || kip.x < GUST.from) return;
  const gust = gustAt(visit.time);
  if (gust < 0 && !visit.told.has('gust')) {
    visit.told.add('gust');
    game.toast(TEXT.gust, 5, 'warn');
  }
  if (gust > 0 && !isSheltered(world, kip.x + kip.w - 0.5, kip.y + kip.h - 0.5)) kip.wind = -GUST.push;
}

// --- The basement ---

/** Kip counts the empty shells as he passes them. */
export function updateShells(game: Game): void {
  const { save, visit, kip } = game;
  if (save.area !== 'basement') return;
  const part = (kip.x - SHELLS.from) / (SHELLS.to - SHELLS.from);
  const seen = has(save, partId('basement')) ? 1 : Math.max(0, Math.min(1, part));
  visit.shells = Math.max(visit.shells, Math.floor(seen * SHELLS.count));
  if (visit.shells < SHELLS.count || visit.told.has('shells')) return;
  visit.told.add('shells');
  think(game, 'shellCount', 'signalCost');
  if (areTripsOpen(save)) setTask(game, 'keepVesperDoubt');
}

/** What carrying something heavy does to every drain. */
export const loadDrain = (load: number): number => 1 + LOAD.drain * load;
