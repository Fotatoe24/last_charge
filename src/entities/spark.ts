import { SPARK } from '../core/tuning';
import type { Game } from '../game';
import type { Kip } from './kip';
import type { Obj } from './objects';
import { TEXT } from '../story/dialogue';
import { think } from '../systems/kiplog';
import { crewToNotice, idleSound, moodOf } from '../systems/mood';
import { isSolid } from '../world/world';

/** The scout drone. Hovers behind Kip, and gets excited near things worth finding. */
export interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  look: number; // -1 left, 1 right
  chirpT: number;
  excitedT: number;
  away: number; // seconds until it comes back out of a vent
  carrying: Obj | null; // the cell it is bringing to Kip
  singT: number; // seconds the note over its head still shows
  chirps: number;
  noticed: Obj | null; // the secret it is excited about
}

export function createSpark(kip: Kip, x = kip.x - 1, y = kip.y): Spark {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    look: 1,
    chirpT: SPARK.idleChirp / 2,
    excitedT: 0,
    carrying: null,
    singT: 0,
    chirps: 0,
    noticed: null,
    away: 0,
  };
}

export function updateSpark(game: Game, s: Spark, dt: number): void {
  if (s.away > 0) return;
  const { kip } = game;
  const mood = moodOf(game);
  const middle = kip.x + kip.w / 2;
  let tx = middle - kip.face * (mood === 'ahead' ? SPARK.behind : SPARK.hiding);
  let ty = kip.y - (mood === 'ahead' ? SPARK.above : 0) + Math.sin(game.time * 2.6) * 0.12;
  const front = middle + kip.face * SPARK.ahead;
  // At a charger it settles down next to him.
  if (mood === 'ahead' && !game.charging && !isSolid(game.world, Math.floor(front), Math.floor(kip.y))) {
    tx = front;
    ty += SPARK.above - SPARK.aheadAbove;
  }

  const crew = crewToNotice(game);
  const secret = mood !== 'scared' ? nearestSecret(game) : null;
  if (crew) {
    if (!game.visit.told.has('mark')) {
      game.visit.told.add('mark');
      s.excitedT = SPARK.excited;
      game.emit('chirpHappy');
      game.say(TEXT.spark_mark, 6);
      think(game, 'sparkMark');
    }
    if (Math.floor(game.visit.time / SPARK.blinks) % 2) {
      tx = crew.x - 0.6;
      ty = crew.floor - 1.6;
    }
    s.look = tx < s.x ? -1 : 1;
  } else if (secret) {
    // Lean toward it, but stay with Kip.
    const dx = secret.x + 0.5 - s.x;
    const dy = secret.floor - 1 - s.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    tx += (dx / d) * 1.2;
    ty += (dy / d) * 0.8;
    s.look = dx < 0 ? -1 : 1;
  } else {
    s.look = kip.face;
  }

  if (Math.hypot(tx - s.x, ty - s.y) > SPARK.snap) {
    s.x = tx;
    s.y = ty;
    s.vx = s.vy = 0;
  }
  s.vx += ((tx - s.x) * SPARK.pull - s.vx * SPARK.damping) * dt;
  s.vy += ((ty - s.y) * SPARK.pull - s.vy * SPARK.damping) * dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;

  s.excitedT = Math.max(0, s.excitedT - dt);
  s.singT = Math.max(0, s.singT - dt);
  s.chirpT -= dt;
  if (secret && secret !== s.noticed) s.chirpT = 0;
  s.noticed = secret;
  if (s.chirpT > 0) return;
  s.chirpT = secret ? SPARK.chirpEvery : SPARK.idleChirp;
  if (secret) s.excitedT = SPARK.excited;
  if (game.visit.song !== null) return; // it is playing something
  const sound = secret ? 'chirp' : idleSound(game, s.chirps++);
  if (sound !== 'chirp') s.singT = SPARK.sings;
  game.emit(sound);
}

/** Hidden or easily missed things Kip has not used yet. */
function nearestSecret({ objs, kip, save }: Game): Obj | null {
  let best: Obj | null = null;
  let bestD: number = SPARK.secretReach;
  for (const o of objs) {
    const secret =
      o.kind === 'cell' ||
      o.kind === 'switch' ||
      o.look === 'birthday' ||
      (o.kind === 'vent' && !save.upgrades.syncLink) ||
      (o.kind === 'sealed' && save.upgrades.thruster);
    if (!secret || o.done) continue;
    const d = Math.hypot(o.x - kip.x, o.floor - 1 - kip.y);
    if (d < bestD) {
      best = o;
      bestD = d;
    }
  }
  return best;
}
