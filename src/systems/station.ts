import type { SaveData } from '../core/save';
import { EFFECTS, REACH, VESPER, VOICE } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { LEVELS } from '../levels/areas';
import { enterArea, near, resolve, showPrompt } from '../modes/story';
import { fuseFound, TEXT } from '../story/dialogue';
import { COUNTED_LOGS, type VoiceId } from '../story/voice';
import { drain } from './battery';
import { DOOR_OPENED, sayOnce, startSwing } from './duo';
import { lineNow, startMeeting, updateReplies } from './talk';

const TALKED = 'station.Y1';
const POWERED = 'station.power';
export const STORMED = 'station.storm';
const FUSES = 3;

const has = (save: SaveData, id: string) => save.flags.resolved.includes(id);
export const isPowered = (save: SaveData): boolean => has(save, POWERED);
export const canEnterHall = (save: SaveData): boolean => has(save, STORMED) && !isPowered(save);

export const hasTalked = (save: SaveData): boolean => has(save, TALKED);
export const hasStormed = (save: SaveData): boolean => has(save, STORMED);

/** True in the domes from the moment the storm knocks out the generator until it runs again. */
export function isBlackout({ save, visit, mode }: Game): boolean {
  if (mode === 'menu' || save.area !== 'station' || isPowered(save)) return false;
  return hasStormed(save) || lineNow(visit.talk) === 'VO_VESPER_STORM';
}

/** Wary of a scavenger first, then a friend who heard every log, otherwise a stranger. */
export function greetingFor({ flags }: SaveData): VoiceId {
  if (flags.salvageCount >= 3) return 'VO_VESPER_GREET_WARY';
  // The tenth log only plays during this conversation, so it cannot be asked for here.
  const before = COUNTED_LOGS.filter((id) => id !== 'VO_ARCEO_03');
  return before.every((id) => flags.logsHeard.includes(id))
    ? 'VO_VESPER_GREET_FRIEND'
    : 'VO_VESPER_GREET_STRANGER';
}

export function countFuses(game: Game): number {
  return game.objs.filter((o) => o.kind === 'fuse' && o.done).length;
}

export const STATION_KINDS: ReadonlySet<Obj['kind']> = new Set<Obj['kind']>([
  'vesper',
  'charger',
  'fuse',
  'generator',
  'junction',
  'lever',
  'swing',
  'doorPanel',
]);

/** Everything in the station that Kip or Vesper can use. */
export function interactStation(game: Game, o: Obj): void {
  const { kip, vesper, save, visit, controls } = game;
  const act = controls.pressed('act');
  const kipNear = (reach: number) => !visit.asVesper && near(game, o, reach);
  const vesperNear = (reach: number) =>
    vesper !== null &&
    Math.abs(vesper.x + vesper.w / 2 - (o.x + 0.5)) < reach &&
    Math.abs(vesper.y + vesper.h - o.floor) < 1.5;
  const once = (key: string, text: string, seconds: number) => {
    if (visit.told.has(key)) return;
    visit.told.add(key);
    game.toast(text, seconds);
  };

  switch (o.kind) {
    case 'vesper':
      if (vesper || !near(game, o, REACH.vesper)) break; // in the hall it is no longer an object
      if (isPowered(save)) {
        showPrompt(game, o, 'decide');
        if (act) game.openChoice();
      } else if (!o.done) startMeeting(game, o);
      else updateReplies(game, o);
      break;

    case 'charger':
      if (!o.unpowered && save.flags.damFixed && isHall(game) && o.id.endsWith('.C2')) {
        if (Math.abs(kip.x - o.x) < VOICE.preloadReach) sayOnce(game, 'VO_VESPER_DAM');
      }
      break;

    case 'fuse': {
      const dx = kip.x + kip.w / 2 - (o.x + 0.5);
      const dy = kip.y + kip.h / 2 - (o.floor - 0.5);
      if (o.done || Math.abs(dx) >= REACH.cell.x || Math.abs(dy) >= REACH.cell.y) break;
      o.done = true;
      game.emit('cell');
      game.toast(fuseFound(countFuses(game)), 3.5);
      resolve(game, o);
      break;
    }

    case 'generator':
      if (isPowered(save)) {
        // Vesper's line first, then back to the radio room.
        if (!game.voice.speaking) returnToRadioRoom(game, () => TEXT.hall_done);
        break;
      }
      if (!kipNear(REACH.robot)) break;
      if (countFuses(game) < FUSES) {
        once('fuses', TEXT.fuses_missing, 4);
        break;
      }
      showPrompt(game, o, 'insertFuses');
      if (!act) break;
      o.done = true;
      save.flags.resolved.push(POWERED);
      game.world.dark = false;
      game.emit('gates');
      game.fx.bump(EFFECTS.shakeLand);
      game.voice.stop();
      game.voice.say('VO_VESPER_RESTORED');
      game.persist();
      break;

    case 'junction':
      if (o.done || !kipNear(REACH.use)) break;
      showPrompt(game, o, 'powerLift');
      if (!act || kip.charge <= VESPER.liftCost) break;
      o.done = true;
      drain(kip, VESPER.liftCost);
      game.emit('open');
      game.toast(TEXT.lift_on, 5);
      resolve(game, o);
      break;

    case 'lever':
      if (o.done) break;
      if (visit.asVesper && vesperNear(REACH.robot)) {
        showPrompt(game, o, 'pullLever');
        if (!act) break;
        o.done = true;
        sayOnce(game, 'VO_VESPER_LEVER');
        game.toast(TEXT.door_open, 4);
        openFarDoor(game);
        resolve(game, o);
      } else if (kipNear(REACH.use)) once('lever', TEXT.lever_high, 4);
      break;

    case 'swing': {
      if (Math.abs(kip.x + kip.w / 2 - (o.x + 0.5)) > REACH.swing || kip.y + kip.h < o.floor - 3.2) break;
      if (!vesperNear(REACH.swing)) {
        if (kipNear(REACH.use)) once('swing', TEXT.need_vesper, 5);
        break;
      }
      if (countFuses(game) < FUSES - 1) {
        once('behind', TEXT.fuse_behind, 5);
        break;
      }
      showPrompt(game, o, 'swing');
      if (act) startSwing(game);
      break;
    }

    case 'doorPanel':
      if (has(save, DOOR_OPENED) || !kipNear(REACH.use)) break;
      if (!save.flags.tookRadio) {
        once('sealed', vesper ? TEXT.door_sealed_duo : TEXT.door_sealed, 5);
        break;
      }
      showPrompt(game, o, 'callVesper');
      if (!act) break;
      sayOnce(game, 'VO_VESPER_RADIO');
      openFarDoor(game);
      game.persist();
      break;
  }
}

const isHall = (game: Game) => game.save.area.startsWith('hall');

function openFarDoor(game: Game): void {
  if (!has(game.save, DOOR_OPENED)) game.save.flags.resolved.push(DOOR_OPENED);
  game.emit('open');
}

export function returnToRadioRoom(game: Game, greeting: () => string): void {
  const beside = LEVELS.get('station')!
    .markers.filter((m) => m.char === 'C')
    .at(-1)!;
  enterArea(game, 'station', { charge: game.kip.charge, at: beside.x, greeting });
}
