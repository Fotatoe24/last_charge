import { DRAIN, REACH, SHELTER } from '../core/tuning';
import type { SaveData } from '../core/save';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { near, resolve, showPrompt } from '../modes/story';
import { OBJECT_NAMES, OBJECT_TEXTS, RADIO_NAMES, RADIO_TEXTS, SPEAKERS, TEXT } from '../story/dialogue';
import { voiceLine, type VoiceId } from '../story/voice';
import { drain } from './battery';
import type { LogEntry } from './logs';

/** Once the dam runs again, the lights come on by themselves. */
export const isShelterLit = ({ save }: Pick<Game, 'save'>, o: Obj): boolean => o.done || save.flags.damFixed;

/** A maintenance shelter: the logs, the radio, and everything Kip has collected. */
export function updateShelter(game: Game, o: Obj): void {
  const { save, kip, controls, objs } = game;
  if (!near(game, o, REACH.use)) {
    o.wasNear = false;
    return;
  }
  const lit = isShelterLit(game, o);
  if (lit && !o.wasNear && game.spark) {
    game.spark.excitedT = SHELTER.blink;
    game.emit('chirpHappy');
  }
  o.wasNear = true;
  showPrompt(game, o, lit ? 'shelter' : 'wakeShelter');
  if (!controls.pressed('act')) return;
  if (!lit) {
    if (kip.charge <= DRAIN.shelter + SHELTER.spare) return game.toast(TEXT.shelter_poor, 4, 'warn');
    drain(kip, DRAIN.shelter);
    o.done = true;
    game.emit('charger');
    game.say(TEXT.shelter_lit, 7);
    resolve(game, o);
    return;
  }
  const charger = objs.find(
    (c) => c.kind === 'charger' && !c.unpowered && !c.wet && Math.abs(c.x - o.x) <= SHELTER.charger,
  );
  if (charger) save.checkpoint = { area: save.area, x: charger.x };
  game.persist();
  game.openShelter();
}

const CHALKS = ['metro.N1', 'highway.N3', 'dam.N2', 'relay.N2', 'pass.N1', 'halden.N3'];
/** How many of Nell's drawings Kip has seen. */
export const drawingsFound = ({ flags }: SaveData): number =>
  CHALKS.filter((id) => flags.resolved.includes(id)).length;

/** Every frequency Kip has come across, along the route. */
export function collectRadio({ flags, upgrades }: SaveData): LogEntry[] {
  const has = (id: string) => flags.resolved.includes(id);
  const heard = (id: VoiceId) => flags.logsHeard.includes(id);
  const entries: LogEntry[] = [];
  const add = (id: keyof typeof RADIO_TEXTS, sound?: LogEntry['sound']) => {
    const place = RADIO_NAMES[id];
    entries.push({ kind: 'radio', title: place, place, about: '', text: RADIO_TEXTS[id], sound });
  };
  const addLine = (name: keyof typeof RADIO_NAMES, id: VoiceId) => {
    if (!heard(id)) return;
    const line = voiceLine(id);
    const place = RADIO_NAMES[name];
    entries.push({
      kind: 'radio',
      title: place,
      place,
      about: SPEAKERS[line.voice] ?? '',
      text: line.text,
      line,
    });
  };
  if (has('roof.P1')) add('signal', 'ping');
  addLine('car', 'VO_ARCEO_02');
  if (upgrades.tuner) add('beacon', 'bait');
  addLine('decoded', 'VO_SIGNAL_01');
  if (flags.relayOn) add('relay', 'ping');
  if (has('pass.O1#leave')) add('walker', 'pingFaint');
  if (has('pass.O1#take')) add('walkerTaken', 'pingFaint');
  if (flags.wardenMethod === 'trick') add('allClear', 'beepTrue');
  addLine('dish', 'VO_ARCEO_04');
  addLine('aurora', 'VO_AURORA_01');
  return entries;
}

/** Things Kip carries that are not parts of him. */
export function collectObjects(save: SaveData): LogEntry[] {
  const { flags } = save;
  const has = (id: string) => flags.resolved.includes(id);
  const entries: LogEntry[] = [];
  const add = (id: keyof typeof OBJECT_TEXTS, about = '') => {
    const place = OBJECT_NAMES[id];
    entries.push({ kind: 'object', title: place, place, about, text: OBJECT_TEXTS[id] });
  };
  const drawings = drawingsFound(save);
  if (drawings) add('drawings', `${drawings} / ${CHALKS.length}`);
  if (has('highway.@1#take') && !flags.packageDelivered) add('package');
  if (flags.seedling) add('seedling');
  if (flags.crewState === 'tags') add('tags');
  if (has('halden.$1')) add('crown');
  if (flags.pipCarried) add('chip');
  return entries;
}
