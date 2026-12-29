import { DRAIN } from '../core/tuning';
import type { Game } from '../game';
import { isWalking } from '../entities/kip';
import { drain } from './battery';

/** In the metro there is no other light, so Kip's glow has to work harder. Spark lights the way for free. */
export const isGlowing = ({ world, save }: Game): boolean =>
  world.theme === 'metro' && !save.flags.sharedDrone;

export function updateGlow(game: Game, dt: number): void {
  if (isGlowing(game) && isWalking(game.kip)) drain(game.kip, DRAIN.glow * dt);
}
