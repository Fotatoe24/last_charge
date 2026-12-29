import { newStorySave, type SaveData } from '../core/save';
import { BATTERY, DRAIN, EFFECTS, KIP_LOG, REACH, SCOUT, STORY, VIEW, VOICE } from '../core/tuning';
import { createKip } from '../entities/kip';
import { spawnObjects, type Obj } from '../entities/objects';
import { createSpark, updateSpark } from '../entities/spark';
import type { Game } from '../game';
import {
  AREA_META,
  areaIndex,
  FIRST_AREA,
  isAreaId,
  gaveThruster,
  hasClosedGaps,
  isUnlocked,
  LEVELS,
  type AreaId,
  type Upgrade,
} from '../levels/areas';
import {
  AREA_NAMES,
  leaveWarning,
  partsMissing,
  rebooted,
  resumed,
  SCREENS,
  sealedOpened,
  TEXT,
  type PromptId,
  type TaskId,
  type TextId,
} from '../story/dialogue';
import { choiceLines } from '../story/endings';
import { COUNTED_LOGS, HALL_LINES, type VoiceId } from '../story/voice';
import { charge, drain, fraction } from '../systems/battery';
import { updateCold, updateHeat } from '../systems/cold';
import { isRun, keepsHandsClean, loseRun, updateBrokenCharger } from '../systems/runs';
import { updateShelter } from '../systems/shelter';
import { nightness, updateDaylight } from '../systems/daylight';
import { think, thinkAgain } from '../systems/kiplog';
import { updateCrew, updateMemory, type Memory } from '../systems/memory';
import { repeatPing, updateSignalScene, type SignalScene } from '../systems/signal';
import { hurrySunset, startSunset, updateSunset, type Sunset } from '../systems/sunset';
import {
  updateCableCar,
  updateChip,
  updatePip,
  updateRecorder,
  updateRide,
  type Ride,
} from '../systems/halden';
import { updateGlow } from '../systems/glow';
import {
  newLightning,
  updateAnchor,
  updateLightning,
  updateRelay,
  type Lightning,
} from '../systems/lightning';
import { updateRoof } from '../systems/roof';
import { updateRook } from '../systems/rook';
import { readLastTask, updateSeedling, updateWorker } from '../systems/workers';
import { newSearch, updateSearchlight, type Search } from '../systems/searchlight';
import {
  updateCrane,
  updateCrusher,
  updateFalseSignal,
  updateLift,
  updateLure,
  type Lift,
} from '../systems/scrapyard';
import { updateLock, updateTuning, type Tuning } from '../systems/tuner';
import { updateMood, moodOf } from '../systems/mood';
import { flip, isFlipped, updateScout } from '../systems/scout';
import { updateSong } from '../systems/song';
import { updateOverload, updateRest, updateSurge } from '../systems/overload';
import {
  fullPools,
  poolAt,
  surfaceOf,
  updateBoard,
  updateMirror,
  updatePools,
  updateRouting,
  updateValve,
  type Pools,
  type Routing,
} from '../systems/puzzles';
import { isRouted } from '../world/power';
import { updateScanner, type HiddenRoom } from '../systems/scanner';
import { updateWater } from '../systems/water';
import { isDoorOpen, placeVesper, updateDuo } from '../systems/duo';
import {
  canEnterHall,
  hasStormed,
  hasTalked,
  interactStation,
  STATION_KINDS,
  isPowered,
} from '../systems/station';
import { breakStorm, updateLastLight, updateTalk, type Talk } from '../systems/talk';
import { isLockdownOver, newScan, updateDock, updateWarden, type Scan } from '../systems/warden';
import {
  deliverParts,
  goHome,
  isBroken,
  isTrip,
  updateDish,
  updateIce,
  updatePart,
  updateShells,
  updateTripDoor,
  updateWind,
  partsDelivered,
  weighTruth,
  type Ice,
} from '../systems/trips';
import { isRookWaiting, updateDelivery } from '../systems/delivery';
import { makeDeco } from '../world/deco';
import { isSolid, OUTDOOR, rampAt } from '../world/world';

/** What only matters while Kip is in the current area. Everything that lasts is in the save. */
export interface Visit {
  time: number;
  scene: SignalScene | null;
  sunset: Sunset | null; // the First Sunset, from the moment panel 14 is clean
  memory: Memory | null; // Kip has just found his old crew
  hint: TextId | null;
  deadT: number;
  toldWater: boolean;
  toldNight: boolean;
  toldStorm: boolean;
  lightning: Lightning;
  ride: Ride | null; // in the cable car
  search: Search; // Rook's searchlight
  scan: Scan; // the Warden's
  lastLight: number; // 0 to 1: only Vesper's visor is left
  pingT: number; // seconds until the next clear ping
  tuning: Tuning | null; // turning the dial at a frequency lock
  lift: Lift | null; // hanging from a magnet crane
  room: HiddenRoom;
  fetching: Obj | null; // the vent Spark is in
  turning: boolean; // the signal was just decoded: the task changes when it ends
  holdTime: number; // how long E has to be held for the current prompt
  talk: Talk | null; // the conversation in the radio room
  asVesper: boolean; // the player controls Vesper
  scouting: boolean; // the player controls Spark
  song: number | null; // seconds into Spark's song
  routing: Routing | null; // at a power board
  pools: Pools; // the water under the dam
  rest: number; // seconds at a charger since the last Overload
  liftY: number;
  doorX: number; // column of the blast door at floor level, or -1
  swing: { t: number; from: { x: number; y: number } } | null; // Kip is in the air on Vesper's arm
  ice: Ice; // thin ice on the bay
  shells: number; // empty batteries counted in the basement
  still: number; // seconds Kip has not moved
  coilOn: boolean; // the heat coil is warming him up
  lostRun: boolean; // this shutdown ended a hard run
  told: Set<string>; // things that are only said once per visit
  target: Obj | null; // the object the prompt is about
  ledge: { x: number; y: number }; // where Kip returns after a fall
}
export const newVisit = (): Visit => ({
  time: 0,
  scene: null,
  sunset: null,
  memory: null,
  hint: null,
  deadT: 0,
  toldWater: false,
  toldNight: false,
  toldStorm: false,
  lightning: newLightning(),
  ride: null,
  search: newSearch(),
  scan: newScan(),
  lastLight: 0,
  pingT: 0,
  tuning: null,
  lift: null,
  room: { from: 0, to: 0, shown: 0 },
  fetching: null,
  turning: false,
  holdTime: STORY.panelHold,
  talk: null,
  asVesper: false,
  scouting: false,
  song: null,
  routing: null,
  pools: fullPools(),
  rest: 0,
  liftY: STORY.floorRow,
  doorX: -1,
  swing: null,
  ice: new Map(),
  shells: 0,
  still: 0,
  coilOn: false,
  lostRun: false,
  told: new Set(),
  target: null,
  ledge: { x: 0, y: 0 },
});

export function startStory(game: Game): void {
  game.save = newStorySave(game.save, game.nextRun);
  enterArea(game, FIRST_AREA, { charge: BATTERY.storyStart });
  game.voice.say('SYS_REBOOT');
  think(game, 'gap');
}

export function hasStory(game: Game): boolean {
  return LEVELS.has(game.save.checkpoint.area) && isAreaId(game.save.checkpoint.area);
}

/** Back to the last checkpoint: with the saved charge, or a small one when rebooting after a shutdown. */
export function resumeStory(game: Game, rebooting = false): void {
  const { area, x } = game.save.checkpoint;
  if (!isAreaId(area)) return startStory(game);
  const startCharge = rebooting ? BATTERY.rebootCharge : game.save.charge;
  if (rebooting) game.emit('reboot');
  enterArea(game, area, { charge: startCharge, at: x, greeting: rebooting ? rebooted : resumed });
}

/** Travels from the map with the charge Kip has now, so it cannot be used to refill. */
export function travelTo(game: Game, id: AreaId): void {
  if (isUnlocked(game.save, id))
    enterArea(game, id, { charge: game.inStory ? game.kip.charge : game.save.charge, greeting: resumed });
}

/** The charger of a checkpoint. If the level has changed since it was saved, the nearest one to it. */
function chargerAt(objs: readonly Obj[], x: number | undefined): Obj | undefined {
  const chargers = objs.filter((o) => o.kind === 'charger' && !o.wet && !o.unpowered);
  const exact = objs.find((o) => o.kind === 'charger' && o.x === x);
  if (exact || x === undefined || x < STORY.nearSpawn) return exact;
  return chargers.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
}

interface Arrival {
  charge: number;
  at?: number; // column of the charger to start from; the spawn if left out
  greeting?: (percent: number) => string; // replaces the area's intro
}

export function enterArea(game: Game, id: AreaId, arrival: Arrival): void {
  const { save } = game;
  game.voice.stop();
  game.finale = null;
  game.endless = null;
  const level = LEVELS.get(id)!;
  if (id === 'station') deliverParts(save);
  game.world = {
    name: AREA_NAMES[id],
    width: level.width,
    theme: level.theme,
    dark: level.dark && !isRouted(save.flags.resolved, id, 'lights'),
    night: level.night,
    storm: level.storm,
    cold: level.cold,
    outdoor: OUTDOOR.has(level.theme),
    deco: makeDeco(level.theme, level.width, 7 + areaIndex(id)),
    surface: id === 'dam' ? (x) => surfaceOf(game.visit.pools[poolAt(x)]) : undefined,
    get: (x, y) => {
      const c = level.grid[y]?.[x] ?? '#';
      if (c === 'i' && isBroken(game.visit.ice, x)) return '~';
      if (c === 'j' && save.flags.resolved.includes(`${id}.!1`)) return '.';
      if (c === '~' && id === 'dam' && surfaceOf(game.visit.pools[poolAt(x)]) > y + 0.8) return '.';
      if (c === 'n' && !isFlipped(save.flags.resolved, id)) return 'o'; // the plates are still folded in
      return (c === '|' || c === ':') && isDoorOpen(game, c, x, y) ? '.' : c;
    },
  };
  game.objs = spawnObjects(level, save.flags.resolved, save.flags.damFixed, save.run);

  const charger = chargerAt(game.objs, arrival.at);
  if (charger) charger.done = true; // Kip starts here, so it needs no introduction
  const x = charger?.x ?? level.spawn.x;
  game.kip = createKip(x, charger?.floor ?? level.spawn.y + 1, arrival.charge, save.capacity);
  game.visit = newVisit();
  game.visit.toldNight = nightness(game.world, x) > 0.5;
  game.visit.toldStorm = rampAt(game.world.storm, x) >= 1;
  game.kip.arm = save.upgrades.arm;
  game.kip.hot = save.flags.overheated;
  // Stories that were past the dam before it could be learned there.
  if (areaIndex(save.furthest) > areaIndex('dam')) save.upgrades.overload = true;
  updateCold(game);
  if (id === 'hall' || id === 'hall_duo') HALL_LINES.forEach((line) => game.voice.preload(line));
  if (id === 'station' && isPowered(save)) choiceLines(save).forEach((line) => game.voice.preload(line));
  save.area = id;
  game.vesper = placeVesper(game, x);
  game.visit.doorX = level.grid[STORY.floorRow - 1].indexOf('|');
  game.wet = false;
  game.scanning = false;
  game.visit.ledge = { x, y: game.kip.y };

  if (areaIndex(id) > areaIndex(save.furthest)) {
    save.furthest = id;
    save.task = level.task;
    game.visit.hint = AREA_META[id]?.hint ?? null;
  }
  game.task = save.task as TaskId;
  game.msg.t = game.note.t = 0;
  game.kipLog.clear();
  if (id === 'f1_offices') think(game, 'people');
  if (arrival.greeting) game.toast(arrival.greeting(percent(game)), 4, 'charge');
  else game.say(TEXT[level.intro as TextId], 5.5);
  game.spark = save.flags.sharedDrone ? createSpark(game.kip) : null;
  game.cam = 0;
  game.fx.clear();
  game.fade = 1;
  game.mode = 'story';

  if (id === 'roof' && game.task === 'cleanPanel') game.voice.say('SYS_TASK_PANEL');

  save.area = id;
  save.checkpoint = { area: id, x };
  game.persist();
}

const percent = (game: Game) => Math.round(fraction(game.kip) * 100);

/** Changes the task on the HUD and in the save. */
export function setTask(game: Game, task: TaskId): void {
  game.task = game.save.task = task;
}

/** Records that an object was used, and the answer if it was a choice. Saved at once: choices are permanent. */
export function resolve(
  game: Game,
  o: Obj,
  answer?:
    | 'strip'
    | 'leave'
    | 'share'
    | 'fix'
    | 'take'
    | 'free'
    | 'repair'
    | 'carry'
    | 'tags'
    | 'light'
    | 'help'
    | 'side'
    | 'ahead'
    | 'package'
    | 'answer'
    | 'sneak'
    | 'trick'
    | 'thruster'
    | 'overload'
    | 'start',
): void {
  const entry = answer ? `${o.id}#${answer}` : o.id;
  const { resolved } = game.save.flags;
  if (!resolved.includes(entry)) resolved.push(entry);
  game.persist();
}

/** What still happens to Kip while the player is with Spark. */
const WHILE_SCOUTING: ReadonlySet<Obj['kind']> = new Set([
  'charger',
  'crusher',
  'crane',
  'warden',
  'roof',
  'rook',
]);

export function updateStory(game: Game, dt: number): void {
  const { kip, visit, save } = game;

  kip.prompt = null;
  visit.target = null;
  kip.cleaning = false;
  kip.symbol = null;
  updateLastLight(game, dt);
  if (visit.scene || visit.memory || visit.talk || visit.ride || visit.tuning || visit.lift)
    visit.scouting = false;
  if (visit.scene) return updateSignalScene(game, visit.scene, game.controls, dt);
  if (visit.memory) return updateMemory(game, visit.memory, dt);
  if (visit.talk) return updateTalk(game, visit.talk, dt);
  if (visit.ride) return updateRide(game, visit.ride, dt);
  if (visit.tuning) return updateTuning(game, visit.tuning, dt);
  if (visit.routing) return updateRouting(game, visit.routing);
  if (visit.lift) return updateLift(game, visit.lift, dt);
  updateDuo(game, dt);
  if (visit.swing) return;
  updateScout(game, dt);
  updateMood(game);

  visit.time += dt;
  if (visit.hint && visit.time >= STORY.hintDelay) {
    game.say(TEXT[visit.hint], 6);
    visit.hint = null;
  }

  if (visit.sunset) updateSunset(game, visit.sunset, dt);
  if (visit.scene) return;
  if (game.spark && visit.time > KIP_LOG.spark && !visit.told.has('spark')) {
    visit.told.add('spark');
    thinkAgain(game, moodOf(game) === 'ahead' ? 'sparkAhead' : 'sparkBehind');
  }
  if (game.spark && save.area === 'metro' && visit.time > SCOUT.hintAt && !visit.told.has('scout')) {
    visit.told.add('scout');
    if (!save.flags.resolved.includes('spark.scouted')) game.toast(TEXT.scout_ready, 6);
  }

  updateCold(game);
  updateHeat(game, dt);
  updateGlow(game, dt);
  updateChip(game, dt);
  updateSeedling(game, dt);
  updateLightning(game, dt);
  updateIce(game, dt);
  updateWind(game);
  updateShells(game);
  updatePools(game, dt);
  updateWater(game, dt);
  updateDaylight(game, dt);
  updateFalseSignal(game);
  updateScanner(game, dt);
  updateFetch(game, dt);
  if (visit.turning && !game.voice.speaking) {
    visit.turning = false;
    game.task = 'dontStop';
    game.say(TEXT.turning, 7);
    game.voice.say('SYS_TASK_STOP');
  }
  if (kip.ground && !game.wet && isSafeLedge(game)) {
    visit.ledge.x = kip.x;
    visit.ledge.y = kip.y;
  } else if (kip.y > VIEW.rows + STORY.fallMargin) {
    drain(kip, DRAIN.fall);
    kip.x = visit.ledge.x;
    kip.y = visit.ledge.y;
    kip.vx = kip.vy = 0;
    const hint = AREA_META[game.save.area as AreaId]?.fallHint;
    if (hasClosedGaps(game.save, game.save.area)) game.toast(TEXT.gap_given, 5, 'warn');
    else if (hint && !game.save.upgrades[hint.without]) game.toast(TEXT[hint.text], 5, 'warn');
    else game.toast(game.world.outdoor ? TEXT.fell_outside : TEXT.fell, 3, 'warn');
    game.emit('fall');
    game.fx.bump(EFFECTS.shakeFall);
  }

  for (const o of game.objs) {
    if (visit.scouting ? WHILE_SCOUTING.has(o.kind) : !visit.asVesper || o.kind === 'charger')
      interact(game, o, dt);
    if (game.kip !== kip || game.mode !== 'story') return; // left the area
    if (STATION_KINDS.has(o.kind) && !visit.scouting) interactStation(game, o);
    if (game.kip !== kip || game.mode !== 'story') return; // left the area
    if (visit.scene || visit.memory || visit.talk || visit.swing || visit.ride) return;
    if (visit.tuning || visit.lift || visit.routing) return;
  }

  updateOverload(game, dt);
  if (game.spark && !visit.scouting) updateSpark(game, game.spark, dt);

  if (kip.charge <= 0) {
    if (!kip.dead) {
      game.emit('shutdown');
      loseRun(game);
      game.voice.say('SYS_SHUTDOWN');
    }
    kip.dead = true;
    visit.deadT += dt;
    if (visit.deadT >= STORY.shutdownDelay) {
      game.end({
        kind: 'shutdown',
        title: SCREENS.shutdownTitle,
        text: SCREENS.shutdownText(game.world.name) + (visit.lostRun ? ` ${SCREENS.runLost}` : ''),
      });
    }
  }
}

function isSafeLedge({ kip, world }: Game): boolean {
  const row = Math.floor(kip.y + kip.h + 0.01);
  const last = Math.floor(kip.x + kip.w + STORY.ledgeMargin);
  for (let x = Math.floor(kip.x - STORY.ledgeMargin); x <= last; x++) {
    if (!isSolid(world, x, row) || world.get(x, row) === 'i') return false;
  }
  return true;
}

export function near({ kip }: Game, o: Obj, reach: number): boolean {
  return (
    Math.abs(kip.x + kip.w / 2 - (o.x + 0.5)) < reach &&
    (o.kind === 'sealed' || Math.abs(kip.y + kip.h - o.floor) < REACH.height)
  );
}

/** Too faint to notice without the signal booster, or sealed until the Warden lifts the lockdown. */
export const isHidden = ({ save }: Game, o: Obj): boolean =>
  o.hidden && !save.upgrades.booster && !isLockdownOver({ save });

export function showPrompt(game: Game, o: Obj, id: PromptId): void {
  game.kip.prompt = id;
  game.visit.target = o;
}

function interact(game: Game, o: Obj, dt: number): void {
  const { kip, save, controls } = game;
  const act = controls.pressed('act');

  switch (o.kind) {
    case 'charger':
      if (o.unpowered) {
        if (o.broken) updateBrokenCharger(game, o, dt);
        if (!o.unpowered) break;
        if (!o.wasNear && near(game, o, REACH.charger))
          game.toast(
            o.broken
              ? TEXT.charger_broken
              : o.socket
                ? save.area === 'highway' || save.area === 'halden'
                  ? TEXT.solar_dead
                  : TEXT.board_dead
                : save.area === 'highway'
                  ? TEXT.switch_dead
                  : TEXT.no_power,
            4,
            'warn',
          );
        o.wasNear = near(game, o, REACH.charger);
        break;
      }
      if (o.wet) {
        if (!o.wasNear && near(game, o, REACH.charger)) {
          o.wasNear = true;
          game.toast(TEXT.charger_wet, 4, 'warn');
        }
        break;
      }
      if (near(game, o, REACH.charger)) {
        const arrived = !o.wasNear;
        o.wasNear = true;
        if (!o.done) {
          o.done = true;
          game.emit('charger');
          charge(kip, BATTERY.chargerBonus);
          game.toast(TEXT.charger, 4, 'charge');
          if (game.task === 'reachCharger') setTask(game, 'climbStairs');
        }
        game.charging = kip.charge < kip.cap - BATTERY.fullMargin;
        charge(kip, updateSong(game, o, dt) * dt);
        updateRest(game, dt);
        if (arrived) game.voice.say('SYS_CHARGER');
        if (!game.charging && !o.full) game.voice.say('SYS_FULL');
        o.full = !game.charging;
        if (arrived) {
          save.checkpoint = { area: save.area, x: o.x };
          game.persist();
        }
      } else if (o.wasNear) {
        o.wasNear = false;
        game.visit.song = null;
        game.persist(); // keep the charge gained here
        if (fraction(kip) < BATTERY.leaveWarning) game.toast(leaveWarning(percent(game)), 4.5, 'warn');
      }
      break;

    case 'note':
    case 'log':
      if (o.unpowered) {
        const close = near(game, o, REACH.use);
        if (close && !o.wasNear) game.toast(TEXT.too_dark, 4);
        o.wasNear = close;
        break;
      }
      if (near(game, o, REACH.use)) {
        if (o.text === 'metro_row') think(game, 'facingNorth');
        if (o.text === 'yard_shells') think(game, 'shells');
        if (o.text === 'house_note') think(game, 'goneNorth');
        showPrompt(game, o, 'read');
        if (act) readNote(game, o);
      }
      break;

    case 'tripDoor':
      updateTripDoor(game, o);
      break;

    case 'delivery':
      updateDelivery(game, o, dt);
      break;

    case 'part':
      updatePart(game, o);
      break;

    case 'dish':
      updateDish(game, o);
      break;

    case 'terminal':
      if (isHidden(game, o)) break;
      if (!o.done && !o.wasNear && Math.abs(kip.x - o.x) < VOICE.preloadReach) {
        o.wasNear = true;
        game.voice.preload(o.voice);
      }
      if (!o.done && near(game, o, REACH.use)) {
        showPrompt(game, o, isFree(o.voice) ? 'playFree' : 'play');
        // The signal breaks through by itself: the story turns on it.
        if (o.look === 'signal') {
          save.task = 'dontStop'; // the HUD follows when the line ends
          game.visit.turning = true;
          playLog(game, o, o.voice);
        } else if (act && (isFree(o.voice) || kip.charge > DRAIN.voiceLog)) playLog(game, o, o.voice);
      }
      break;

    case 'sealed':
      if (!save.upgrades.thruster) {
        if (gaveThruster(save) && !o.done) {
          if (!o.wasNear && near(game, o, REACH.sealed)) game.toast(TEXT.gap_given, 5, 'warn');
          o.wasNear = near(game, o, REACH.sealed);
          break;
        }
        if (!o.wasNear && near(game, o, REACH.sealed)) {
          o.wasNear = true;
          game.say(TEXT.f3_sealed, 5);
        }
      } else if (kip.ground && Math.abs(kip.y + kip.h - o.floor) < 0.1 && near(game, o, REACH.use)) {
        showPrompt(game, o, o.done ? 'read' : 'open');
        if (!act) break;
        if (o.done) {
          game.emit('read');
          game.say(TEXT[o.text], 6);
        } else {
          o.done = true;
          charge(kip, BATTERY.cell);
          game.emit('open');
          game.emit('cell');
          game.say(sealedOpened, 9);
          resolve(game, o);
        }
      }
      break;

    case 'cell': {
      const dx = kip.x + kip.w / 2 - (o.x + 0.5);
      const dy = kip.y + kip.h / 2 - (o.floor - 0.5);
      if (o.done || Math.abs(dx) >= REACH.cell.x || Math.abs(dy) >= REACH.cell.y) break;
      o.done = true;
      charge(kip, BATTERY.cell);
      game.emit('cell');
      resolve(game, o);
      break;
    }

    case 'upgrade':
      if (o.done || save.upgrades[o.upgrade] || !near(game, o, REACH.use)) break;
      showPrompt(game, o, UPGRADES[o.upgrade]!.prompt);
      if (!act) break;
      takeUpgrade(game, o, o.upgrade);
      break;

    case 'worker':
      updateWorker(game, o, dt);
      break;

    case 'walker':
      readLastTask(game, o, o.text);
      if (o.charged && !o.done && near(game, o, REACH.robot)) robotChoice(game, o, o.kind);
      break;

    case 'radioWalker':
      if (!(o.done && !o.left)) {
        if (Math.abs(o.x - kip.x) > REACH.radio) o.pingT = null;
        else if (o.pingT !== null) repeatPing(game, o, dt);
        else {
          o.pingT = 0;
          game.emit('pingFaint');
        }
      }
      if (!o.done && near(game, o, REACH.robot)) radioChoice(game, o);
      break;

    case 'rook':
      updateSearchlight(game, o, dt);
      if (!game.visit.scouting) updateRook(game, o, dt);
      break;

    case 'crusher':
      updateCrusher(game, o, dt);
      break;

    case 'crane':
      updateCrane(game, o);
      break;

    case 'lock':
      updateLock(game, o);
      break;

    case 'lure':
      updateLure(game, o, dt);
      break;

    case 'warden':
      updateWarden(game, o, dt);
      break;

    case 'dock':
      updateDock(game, o, dt);
      break;

    case 'recorder':
      updateRecorder(game, o);
      break;

    case 'pip':
      updatePip(game, o);
      break;

    case 'roof':
      updateRoof(game, o, dt);
      break;

    case 'anchor':
      updateAnchor(game, o);
      break;

    case 'relay':
      updateRelay(game, o, near(game, o, REACH.panel), dt);
      break;

    case 'gate':
      kip.holdE = 0;
      if (!o.done && near(game, o, REACH.panel)) gateChoice(game, o, dt);
      break;

    case 'vent':
      if (save.upgrades.syncLink || game.visit.fetching || !near(game, o, REACH.use)) break;
      if (!game.spark) {
        if (!o.wasNear) game.say(TEXT.vent_small, 5);
        o.wasNear = true;
        break;
      }
      showPrompt(game, o, 'sendSpark');
      if (act) {
        game.visit.fetching = o;
        game.spark.away = STORY.fetchTime;
        game.emit('chirpHappy');
        game.say(TEXT.vent_go, STORY.fetchTime);
      }
      break;

    case 'surge':
      updateSurge(game, o);
      break;

    case 'mirror':
      updateMirror(game, o);
      break;

    case 'valve':
      updateValve(game, o, dt);
      break;

    case 'board':
      updateBoard(game, o);
      break;

    case 'shelter':
      updateShelter(game, o);
      break;

    case 'switch':
      if (o.done || !near(game, o, REACH.use)) break;
      showPrompt(game, o, 'flip');
      if (act) flip(game, o);
      break;

    case 'spark':
      if (!o.done && near(game, o, REACH.robot)) sparkChoice(game, o);
      break;

    case 'crew':
      updateCrew(game, o);
      break;

    case 'cleaner':
      readLastTask(game, o, 'cleaner_task');
      if (!o.done && near(game, o, REACH.robot)) robotChoice(game, o, o.kind);
      break;

    case 'panel':
      if (!o.done && near(game, o, REACH.panel)) {
        showPrompt(game, o, 'clean');
        game.visit.holdTime = STORY.panelHold;
        if (controls.held('act')) {
          const strokes = Math.floor(kip.holdE / EFFECTS.brushEvery);
          kip.holdE += dt;
          kip.cleaning = true;
          if (Math.floor(kip.holdE / EFFECTS.brushEvery) !== strokes) game.emit('brush');
          if (kip.holdE > STORY.panelHold) {
            o.done = true;
            kip.cleaning = false;
            game.save.task = 'findSource'; // the HUD follows during the scene
            resolve(game, o);
            game.say(TEXT.panel_clean, 3);
            startSunset(game);
          }
        } else {
          kip.holdE = Math.max(0, kip.holdE - dt * STORY.panelDecay);
        }
      } else kip.holdE = 0;
      if (o.done && !game.visit.scene && (game.visit.sunset?.over ?? true)) repeatPing(game, o, dt);
      break;

    case 'exit': {
      if (o.style === 'cableCar') {
        updateCableCar(game, o);
        break;
      }
      const edge = o.x + REACH.exit;
      if (kip.x + kip.w <= edge) break;
      if (game.objs.some((p) => p.kind === 'panel' && !p.done)) {
        if (game.note.t <= 0) game.toast(TEXT.panel_dirty, 2.5);
        kip.x = edge - kip.w;
        kip.vx = 0;
        break;
      }
      const { sunset } = game.visit;
      if (sunset && !sunset.over) {
        hurrySunset(sunset);
        kip.x = edge - kip.w;
        kip.vx = 0;
        break;
      }
      const needs = AREA_META[save.area as AreaId]?.exitNeeds;
      if (needs && !save.upgrades[needs.upgrade]) {
        if (game.note.t <= 0) game.toast(TEXT[needs.text], 4);
        kip.x = edge - kip.w;
        kip.vx = 0;
        break;
      }
      if (isTrip(save.area)) {
        goHome(game);
        break;
      }
      if (o.style === 'hall' && hasStormed(save) && isRookWaiting(save)) {
        // The offer is for tonight only, so it does not end without an answer.
        if (game.note.t <= 0) game.toast(TEXT.rook_waits, 4);
        kip.x = edge - kip.w;
        kip.vx = 0;
        break;
      }
      if (o.style === 'hall' && !canEnterHall(save)) {
        kip.x = edge - kip.w;
        kip.vx = 0;
        if (!breakStorm(game) && game.note.t <= 0)
          game.toast(
            isPowered(save)
              ? TEXT.hall_done
              : hasTalked(save)
                ? partsMissing(partsDelivered(save))
                : TEXT.hall_locked,
            2.5,
          );
        break;
      }
      const after = LEVELS.get(save.area)?.next;
      const next = after === 'hall' && save.upgrades.syncLink ? 'hall_duo' : after;
      if (next && isAreaId(next)) enterArea(game, next, { charge: kip.charge });
      break;
    }
  }
}

export function readNote(game: Game, o: Obj & { text: TextId }): void {
  game.emit('read');
  game.say(TEXT[o.look === 'display' ? displayText(game.save) : o.text], 6);
  resolve(game, o);
  weighTruth(game);
}

/** Once the generator runs again, the display shows how far its power will go. */
function displayText(save: SaveData): TextId {
  if (!isPowered(save)) return 'station_display';
  return save.flags.damFixed || save.flags.tookDelivery ? 'display_two' : 'display_one';
}

interface UpgradeInfo {
  prompt: PromptId;
  voice?: VoiceId; // not every part has a line of its own
  text: TextId;
  capacity?: number;
}
/** What happens when Kip takes each upgrade. */
const UPGRADES: Partial<Record<Upgrade, UpgradeInfo>> = {
  booster: { prompt: 'takeBooster', voice: 'SYS_BOOSTER', text: 'booster_got' },
  tuner: { prompt: 'takeTuner', text: 'tuner_got' },
  arm: { prompt: 'takeArm', voice: 'SYS_ARM', text: 'arm_got' },
  thruster: { prompt: 'takeThruster', voice: 'SYS_THRUSTER', text: 'thruster_got' },
  solar: { prompt: 'takeSolar', voice: 'SYS_SOLAR', text: 'solar_got', capacity: BATTERY.solarCapacity },
  scanner: { prompt: 'takeScanner', voice: 'SYS_SCANNER', text: 'scanner_got' },
  syncLink: { prompt: 'takeSync', voice: 'SYS_SYNC', text: 'sync_got' },
  heatCoil: { prompt: 'takeHeatCoil', voice: 'SYS_HEATCOIL', text: 'heatcoil_got' },
};

function takeUpgrade(game: Game, o: Obj, upgrade: Upgrade, text?: TextId): void {
  const info = UPGRADES[upgrade]!;
  // A bigger battery always belonged to someone.
  const clean = !!info.capacity && isRun(game.save, 'clean');
  o.done = true;
  game.save.upgrades[upgrade] = true;
  if (!clean) game.kip.cap += info.capacity ?? 0;
  game.kip.arm = game.save.upgrades.arm;
  game.emit('upgrade');
  if (info.voice) game.voice.say(info.voice);
  game.say(TEXT[clean ? 'solar_clean' : (text ?? info.text)], 8);
  resolve(game, o);
}

/** Logs that do not count are a bonus, and free. Dr. Vos's last one still runs on its own old machine. */
const isFree = (id: VoiceId) => id !== 'VO_VOS_05' && !(COUNTED_LOGS as readonly VoiceId[]).includes(id);

function playLog(game: Game, o: Obj, id: VoiceId): void {
  const { logsHeard } = game.save.flags;
  o.done = true;
  // Never let the log itself shut Kip down.
  if (!isFree(id) && game.kip.charge > DRAIN.voiceLog) drain(game.kip, DRAIN.voiceLog);
  if (!logsHeard.includes(id)) logsHeard.push(id);
  game.emit('read');
  game.msg.t = 0; // the subtitle takes over the message box
  game.voice.say(id);
  resolve(game, o);
}

/** Spark is in the vent. It comes back with the Sync link. */
function updateFetch(game: Game, dt: number): void {
  const { visit, spark } = game;
  if (!visit.fetching || !spark) return;
  spark.away -= dt;
  if (spark.away > 0) return;
  spark.away = 0;
  spark.x = visit.fetching.x + 0.5;
  spark.y = visit.fetching.floor - 0.5;
  visit.fetching = null;
  const chip = game.objs.find((o) => o.kind === 'upgrade' && o.upgrade === 'syncLink');
  if (chip) takeUpgrade(game, chip, 'syncLink', 'sync_fetched');
  game.emit('chirpHappy');
}

interface Job {
  seconds: number;
  cost: number; // for the whole job
  poor: TextId; // said when there is too little charge to finish it
}
/** Work done by holding E. It costs charge as it goes, and Kip can stop and come back. True once it is done. */
export function holdJob(game: Game, o: Obj, dt: number, { seconds, cost, poor }: Job): boolean {
  const { kip, controls } = game;
  const rate = cost / seconds;
  game.visit.holdTime = seconds;
  if (controls.held('act')) {
    if (kip.charge <= (seconds - o.progress) * rate) {
      if (controls.pressed('act')) game.toast(TEXT[poor], 4, 'warn');
    } else {
      const turns = Math.floor(o.progress * 2);
      o.progress += dt;
      kip.cleaning = true;
      drain(kip, rate * dt);
      if (Math.floor(o.progress * 2) !== turns) game.emit('wheel');
    }
  }
  kip.holdE = o.progress;
  return o.progress >= seconds;
}

function gateChoice(game: Game, o: Obj, dt: number): void {
  showPrompt(game, o, 'gate');
  if (game.controls.pressed('alt') && o.progress === 0) {
    o.done = o.left = true;
    game.emit('leave');
    game.say(TEXT.gate_leave, 5);
    resolve(game, o, 'leave');
  } else if (holdJob(game, o, dt, { seconds: STORY.gateHold, cost: DRAIN.gate, poor: 'gate_poor' })) {
    o.done = true;
    game.save.flags.damFixed = true;
    game.emit('gates');
    game.fx.bump(EFFECTS.shakeLand);
    game.say(TEXT.gate_fix, 6);
    resolve(game, o, 'fix');
  }
}

function radioChoice(game: Game, o: Obj): void {
  const { save, controls } = game;
  showPrompt(game, o, 'radioWalker');
  if (controls.pressed('act')) {
    o.done = true;
    o.pingT = null;
    save.flags.tookRadio = true;
    game.emit('strip');
    game.say(TEXT.radio_take, 6);
    resolve(game, o, 'take');
  } else if (controls.pressed('alt')) {
    o.done = o.left = true;
    game.emit('leave');
    game.say(TEXT.radio_leave, 6);
    resolve(game, o, 'leave');
  }
}

function robotChoice(game: Game, o: Obj, who: 'cleaner' | 'walker'): void {
  const { kip, save, controls } = game;
  showPrompt(game, o, who);
  if (controls.pressed('act')) {
    if (keepsHandsClean(game)) return;
    o.done = o.stripped = true;
    save.flags.salvageCount++;
    if (who === 'cleaner') {
      kip.cap += BATTERY.cleanerCapacity;
      charge(kip, BATTERY.cleanerCharge);
      game.voice.say('SYS_CAPACITY');
    } else {
      charge(kip, BATTERY.walkerCharge);
    }
    game.emit('strip');
    game.say(TEXT[`${who}_strip`], who === 'cleaner' ? 5 : 4);
    resolve(game, o, 'strip');
  } else if (controls.pressed('alt')) {
    o.done = true;
    game.emit('leave');
    game.say(TEXT[`${who}_leave`], 4);
    resolve(game, o, 'leave');
  }
}

function sparkChoice(game: Game, o: Obj): void {
  const { kip, save, controls } = game;
  showPrompt(game, o, 'spark');
  if (controls.pressed('act')) {
    if (kip.charge <= DRAIN.shareSpark) return game.toast(TEXT.spark_poor, 4, 'warn');
    o.done = true;
    drain(kip, DRAIN.shareSpark);
    save.flags.sharedDrone = true;
    game.spark = createSpark(kip, o.x + 0.5, o.floor - 1.1);
    game.emit('chirpHappy');
    game.say(TEXT.spark_share, 6);
    resolve(game, o, 'share');
  } else if (controls.pressed('alt')) {
    o.done = o.left = true;
    game.emit('leave');
    game.say(TEXT.spark_leave, 5);
    resolve(game, o, 'leave');
  }
}
