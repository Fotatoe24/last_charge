import { DRAIN, FADE_RATE, REACH, RIDE } from '../core/tuning';
import { updateSpark } from '../entities/spark';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { AREA_META } from '../levels/areas';
import { enterArea, near, resolve, showPrompt } from '../modes/story';
import { TEXT } from '../story/dialogue';
import { drain } from './battery';
import { deliverPackage } from './workers';

/** Nell's toy recorder: one message per press, in order, then from the start again. */
export function updateRecorder(game: Game, o: Obj): void {
  const messages = AREA_META.halden!.recorder!;
  if (!near(game, o, REACH.use)) return;
  if (!o.wasNear) messages.forEach((id) => game.voice.preload(id));
  o.wasNear = true;
  if (game.voice.showsStoryLine || (game.voice.speaking && game.voice.line?.voice !== 'system')) return;
  showPrompt(game, o, 'recorder');
  if (!game.controls.pressed('act')) return;
  const id = messages[o.progress % messages.length];
  o.progress++;
  const { logsHeard } = game.save.flags;
  if (!logsHeard.includes(id)) logsHeard.push(id);
  game.emit('read');
  game.msg.t = 0;
  game.voice.say(id);
  game.persist();
}

/** Pip at the container door: carry its memory, or leave it waiting. */
export function updatePip(game: Game, o: Obj): void {
  if (!near(game, o, REACH.robot)) return;
  if (o.done) return deliverPackage(game, o);
  showPrompt(game, o, 'pip');
  if (game.controls.pressed('act')) {
    o.done = true;
    game.save.flags.pipCarried = true;
    game.emit('cell');
    game.say(TEXT.pip_carry, 7);
    resolve(game, o, 'carry');
  } else if (game.controls.pressed('alt')) {
    o.done = o.left = true;
    game.emit('leave');
    game.say(TEXT.pip_leave, 6);
    resolve(game, o, 'leave');
  }
}

/** Pip's chip has to stay warm. */
export function updateChip(game: Game, dt: number): void {
  if (game.save.flags.pipCarried && !game.charging) drain(game.kip, DRAIN.chip * dt);
}

/** Kip is in the cable car. `from` is where he got on. */
export interface Ride {
  t: number;
  from: { x: number; y: number };
}

export function updateCableCar(game: Game, o: Obj): void {
  const { kip, visit } = game;
  const edge = o.x + 1.5;
  if (kip.x > edge) {
    kip.x = edge;
    kip.vx = 0;
  }
  if (!kip.ground || !near(game, o, REACH.robot)) return;
  showPrompt(game, o, 'cableCar');
  if (!game.controls.pressed('act')) return;
  if (kip.charge <= DRAIN.cableCar) return game.toast(TEXT.cable_poor, 4, 'warn');
  drain(kip, DRAIN.cableCar);
  kip.x = o.x;
  kip.face = 1;
  visit.ride = { t: 0, from: { x: kip.x, y: kip.y } };
  game.emit('gates');
}

/** How far the cabin has travelled, in tiles. It starts slowly. */
export function rideOffset(ride: Ride | null): { x: number; y: number } {
  const p = ride ? Math.min(1, ride.t / RIDE.length) : 0;
  const eased = p * p * (1.6 - 0.6 * p);
  return { x: eased * RIDE.across, y: -eased * RIDE.up };
}

export function updateRide(game: Game, ride: Ride, dt: number): void {
  const { kip, controls } = game;
  ride.t += dt;
  const { x, y } = rideOffset(ride);
  kip.x = ride.from.x + x;
  kip.y = ride.from.y + y;
  kip.vx = kip.vy = 0;
  kip.ground = true;
  if (game.spark) updateSpark(game, game.spark, dt);
  const skipped = ride.t > RIDE.skipAfter && (controls.pressed('act') || controls.pressed('jump'));
  if (skipped) ride.t = Math.max(ride.t, RIDE.length - RIDE.fade);
  // The game keeps fading the picture in, so hold it at the right darkness.
  const dark = 1 - (RIDE.length - ride.t) / RIDE.fade;
  if (dark > 0) game.fade = Math.min(1, dark + dt * FADE_RATE);
  if (ride.t >= RIDE.length) enterArea(game, 'station', { charge: kip.charge });
}
