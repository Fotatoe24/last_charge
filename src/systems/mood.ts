import type { Sound } from '../core/audio';
import { CRANE, MIMIC, SPARK } from '../core/tuning';
import type { Game } from '../game';
import type { KipLogId } from '../story/dialogue';
import { areaIndex } from '../levels/areas';
import type { Obj } from '../entities/objects';
import { think } from './kiplog';

// How Spark grows, from a frightened passenger into a small partner.

const BRAVE = 'spark.brave';

/** In the scrapyard Spark is terrified, until Kip has gone past the first crane himself. */
export const isBrave = ({ save }: Game): boolean =>
  save.area !== 'scrapyard' || save.flags.resolved.includes(BRAVE);

export type Mood = 'nervous' | 'scared' | 'ahead';
export function moodOf(game: Game): Mood {
  if (!isBrave(game)) return 'scared';
  return areaIndex(game.save.area) < areaIndex('metro') ? 'nervous' : 'ahead';
}

const STARTLING: ReadonlySet<Sound> = new Set(['splash', 'zap', 'land', 'thunder', 'slam', 'magnet']);
/** A frightened Spark chirps at every sound. */
export function startle(game: Game, sound: Sound): void {
  const { spark } = game;
  if (!spark || !game.inStory || !STARTLING.has(sound) || moodOf(game) === 'ahead') return;
  spark.chirpT = Math.min(spark.chirpT, SPARK.startle);
}

/** What Spark has heard on the highway, and plays back. */
const SOUNDS: readonly { id: string; sound: Sound; logs: readonly KipLogId[] }[] = [
  { id: 'spark.alarm', sound: 'mimicAlarm', logs: ['heardAlarm', 'notAlarm'] },
  { id: 'spark.bell', sound: 'mimicBell', logs: ['heardBell'] },
  { id: 'spark.voice', sound: 'mimicVoice', logs: ['heardVoice'] },
];

export function updateMood(game: Game): void {
  const { save, spark, kip, objs } = game;
  if (!spark) return;
  const { resolved } = save.flags;
  if (save.area === 'scrapyard' && !isBrave(game)) {
    const crane = objs.find((o) => o.kind === 'crane');
    if (crane && kip.x > crane.x + CRANE.half + CRANE.reach) {
      resolved.push(BRAVE);
      think(game, 'sparkBrave');
      game.emit('chirpHappy');
    }
  }
  if (save.area !== 'highway' || game.voice.speaking) return;
  const heard = [
    kip.x > MIMIC.alarmAt,
    kip.x > MIMIC.bellAt,
    save.flags.logsHeard.includes('VO_ARCEO_02') && kip.x > MIMIC.voiceAt,
  ];
  for (const [i, { id, sound, logs }] of SOUNDS.entries()) {
    if (!heard[i] || resolved.includes(id)) continue;
    resolved.push(id);
    spark.singT = SPARK.sings;
    game.emit(sound);
    think(game, ...logs);
    return;
  }
}

/** Every other idle chirp is one of the sounds Spark has learned, in its own small voice. */
export function idleSound(game: Game, turn: number): Sound {
  const known = SOUNDS.filter(({ id }) => game.save.flags.resolved.includes(id));
  return known.length && turn % 2 ? known[Math.floor(turn / 2) % known.length].sound : 'chirp';
}

/** Spark sees the crew's paint mark before Kip does. */
export function crewToNotice({ objs, kip, save }: Game): Obj | null {
  const crew = objs.find((o) => o.kind === 'crew');
  if (!crew || crew.done || save.flags.resolved.includes(crew.id)) return null;
  return Math.abs(crew.x - kip.x) < SPARK.mark ? crew : null;
}
