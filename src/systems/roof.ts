import { EFFECTS, ROOF } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { resolve } from '../modes/story';
import { TEXT } from '../story/dialogue';
import { drain } from './battery';

export const isHeld = ({ save }: Game): boolean => save.flags.rookState === 'freed';

/** The hall's roof comes down once. Rook holds it, if it is free to; otherwise Kip has to dodge the slabs. */
export function updateRoof(game: Game, o: Obj, dt: number): void {
  const { kip } = game;
  if (!o.done) {
    const below = kip.y + kip.h > o.floor - 3;
    if (!below || kip.x < o.x - ROOF.notices) return;
    o.done = true;
    o.since = 0;
    game.emit('gates');
    game.fx.bump(EFFECTS.shakeFall);
    if (isHeld(game)) game.voice.say('VO_ROOK_ROOF');
    else game.say(TEXT.roof_falls, 4);
    resolve(game, o);
    return;
  }
  const before = o.since;
  o.since += dt;
  if (isHeld(game)) return;
  for (const { x, at } of ROOF.slabs) {
    if (before >= at || o.since < at) continue;
    const middle = o.x + 0.5 + x;
    game.emit('land');
    game.fx.bump(EFFECTS.shakeLand);
    game.fx.puff(middle, o.floor, 1);
    const off = kip.x + kip.w / 2 - middle;
    if (Math.abs(off) > ROOF.reach || kip.y + kip.h < o.floor - 3) continue;
    drain(kip, Math.min(ROOF.hit, Math.max(0, kip.charge - 1)));
    kip.vx = off < 0 ? -KNOCK : KNOCK;
    game.emit('zap');
    game.toast(TEXT.roof_hit, 3, 'warn');
  }
}
const KNOCK = 5;
