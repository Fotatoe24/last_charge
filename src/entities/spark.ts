import { SPARK } from '../core/tuning';
import type { Game } from '../game';
import type { Kip } from './kip';
import type { Obj } from './objects';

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
  noticed: Obj | null; // the secret it is excited about
}

export function createSpark(kip: Kip, x = kip.x - 1, y = kip.y): Spark {
  return { x, y, vx: 0, vy: 0, look: 1, chirpT: SPARK.idleChirp / 2, excitedT: 0, noticed: null, away: 0 };
}

export function updateSpark(game: Game, s: Spark, dt: number): void {
  if (s.away > 0) return;
  const { kip } = game;
  let tx = kip.x + kip.w / 2 - kip.face * SPARK.behind;
  let ty = kip.y - SPARK.above + Math.sin(game.time * 2.6) * 0.12;

  const secret = nearestSecret(game);
  if (secret) {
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
  s.chirpT -= dt;
  if (secret && secret !== s.noticed) s.chirpT = 0;
  s.noticed = secret;
  if (s.chirpT > 0) return;
  s.chirpT = secret ? SPARK.chirpEvery : SPARK.idleChirp;
  if (secret) s.excitedT = SPARK.excited;
  game.emit('chirp');
}

/** Hidden or easily missed things Kip has not used yet. */
function nearestSecret({ objs, kip, save }: Game): Obj | null {
  let best: Obj | null = null;
  let bestD: number = SPARK.secretReach;
  for (const o of objs) {
    const secret =
      o.kind === 'cell' ||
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
