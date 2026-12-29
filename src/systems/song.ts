import { BATTERY, SONG } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { nightness } from './daylight';
import { think } from './kiplog';

const HEARD = 'highway.song';
/** Seconds one playing takes, and when the second one starts and ends. */
const LENGTH = SONG.notes.reduce((sum, [, beats]) => sum + beats, 0) * SONG.beat;
const AGAIN = SONG.wait + LENGTH + SONG.pause;
export const SONG_END = AGAIN + LENGTH;

/** The moment each note starts, counted from the start of a playing. */
const STARTS = SONG.notes.map((_, i) =>
  SONG.notes.slice(0, i).reduce((sum, [, beats]) => sum + beats * SONG.beat, 0),
);

/**
 * At a highway charger at night, Spark plays an old recording, twice. The battery fills slowly meanwhile and
 * is full when the song ends. Kip can walk away at any time. Returns how fast the charger works.
 */
export function updateSong(game: Game, charger: Obj, dt: number): number {
  const { spark, visit, save, world, kip } = game;
  const { resolved } = save.flags;
  if (!spark || visit.scouting || save.area !== 'highway' || resolved.includes(HEARD))
    return BATTERY.chargerRate;
  if (nightness(world, charger.x) <= 0.5) return BATTERY.chargerRate;

  const before = visit.song ?? 0;
  const t = before + dt;
  visit.song = t;
  const at = (moment: number) => before < moment && t >= moment;
  for (const start of [SONG.wait, AGAIN])
    for (let i = 0; i < STARTS.length; i++)
      if (at(start + STARTS[i])) {
        game.emit('song', i);
        spark.singT = 1;
      }
  if (at(SONG.wait + LENGTH)) think(game, 'audioUnknown');
  if (t >= SONG_END) {
    think(game, 'audioStillUnknown');
    resolved.push(HEARD);
    visit.song = null;
    return BATTERY.chargerRate;
  }
  return Math.min(BATTERY.chargerRate, Math.max(0, kip.cap - kip.charge) / (SONG_END - t + dt));
}
