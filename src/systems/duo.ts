import { DRAIN, STORY, THRUSTER, VESPER } from '../core/tuning';
import { createVesper, updateVesper, type Vesper } from '../entities/vesper';
import type { Game } from '../game';
import { TEXT } from '../story/dialogue';
import type { VoiceId } from '../story/voice';
import type { Body } from '../world/collision';
import { isSolid } from '../world/world';
import { drain } from './battery';
import { isGateOpen } from './scrapyard';

export const DOOR_OPENED = 'hall.door';
const LIFT = '-';
const DUO_AREA = 'hall_duo';

/** Vesper joins Kip in the generator hall. After a reboot it waits near Kip, on its side of the broken walkway. */
export function placeVesper(game: Game, kipX: number): Vesper | null {
  if (game.save.area !== DUO_AREA) return null;
  return createVesper(Math.min(kipX + 2, VESPER.edge - 1), STORY.floorRow);
}

/** Says a line the first time something happens in a story. */
export function sayOnce(game: Game, id: VoiceId): void {
  const { resolved } = game.save.flags;
  if (resolved.includes(`said.${id}`)) return;
  resolved.push(`said.${id}`);
  game.voice.say(id);
}

/**
 * `|` is a blast door: open while Vesper stands at it, or while Kip is in the doorway.
 * `:` is the far door: opened once, by lever or by radio. In the scrapyard it is a gate with a frequency lock.
 */
export function isDoorOpen(game: Game, door: string, x: number, y: number): boolean {
  const { save, vesper, kip } = game;
  if (save.area === 'scrapyard') return isGateOpen(game, x);
  if (door === ':') return save.flags.resolved.includes(DOOR_OPENED);
  const holding =
    vesper !== null &&
    Math.abs(vesper.x + vesper.w / 2 - (x + 0.5)) < VESPER.doorReach &&
    y + 1 > vesper.y &&
    y < vesper.y + vesper.h;
  const inside = kip.x + kip.w > x && kip.x < x + 1 && kip.y + kip.h > y && kip.y < y + 1;
  return holding || inside;
}

export function updateDuo(game: Game, dt: number): void {
  const { vesper, kip, visit, controls, world } = game;
  if (!vesper) return;
  if (!visit.told.has('sync')) {
    visit.told.add('sync');
    sayOnce(game, 'VO_VESPER_SYNC');
    game.say(TEXT.sync_start, 7);
  }

  if (visit.swing) return updateSwing(game, dt);
  if (controls.pressed('swap') && !kip.dead) {
    visit.asVesper = !visit.asVesper;
    game.emit('scanOn');
  }

  const before = { x: vesper.x, y: vesper.y };
  const riding = stands(kip, vesper.y, vesper.x, vesper.x + vesper.w);
  const steps = Math.floor(vesper.walkT);
  updateVesper(vesper, visit.asVesper && !kip.dead ? controls : null, world, dt);
  if (Math.floor(vesper.walkT) !== steps) game.emit('land', 0.3);
  // Both robots live off one battery.
  if (visit.asVesper && Math.abs(vesper.vx) > 0.5) drain(kip, (DRAIN.story.walk - DRAIN.story.idle) * dt);

  updateLift(game, vesper, dt);
  if (riding) carry(game, vesper.x - before.x);
  if (holdUp(kip, vesper.y, vesper.x, vesper.x + vesper.w, riding ? vesper.y - before.y : 0)) {
    kip.boostLeft = THRUSTER.duration;
    sayOnce(game, 'VO_VESPER_CARRY');
  }

  blastDoorNotes(game);
}

function updateLift(game: Game, vesper: Vesper, dt: number): void {
  const { visit, kip, save, world } = game;
  const row = STORY.floorRow;
  let from = -1;
  let to = -1;
  for (let x = 0; x < world.width; x++) {
    if (world.get(x, row) !== LIFT) continue;
    if (from < 0) from = x;
    to = x + 1;
  }
  if (from < 0) return;
  // Vesper has to stand well on it to start, and be all the way off before it goes back down.
  const margin = visit.liftY === row ? vesper.w / 2 : 0.1;
  const over = vesper.x + vesper.w > from + margin && vesper.x < to - margin;
  const aboard = over && Math.abs(vesper.y + vesper.h - visit.liftY) < 0.5;
  const powered = save.flags.resolved.includes(`${DUO_AREA}.J1`);
  const target = powered && aboard ? VESPER.liftTop : row;
  const move = VESPER.liftSpeed * dt;
  const step = Math.max(-move, Math.min(move, target - visit.liftY));
  visit.liftY += step;
  holdUp(vesper, visit.liftY, from, to, step);
  holdUp(kip, visit.liftY, from, to, step);
}

function stands(b: Body, top: number, from: number, to: number): boolean {
  const feet = b.y + b.h;
  return b.vy >= 0 && b.x + b.w > from + 0.1 && b.x < to - 0.1 && feet > top - 0.1 && feet < top + 0.4;
}

/** Keeps a body on top of something that moves. `rise` is how far the top just moved. */
function holdUp(b: Body, top: number, from: number, to: number, rise: number): boolean {
  if (!stands(b, top - Math.min(0, rise), from, to)) return false;
  b.y = top - b.h;
  b.vy = 0;
  b.ground = true;
  return true;
}

function carry({ kip, world }: Game, dx: number): void {
  const edge = Math.floor(dx > 0 ? kip.x + kip.w + dx : kip.x + dx);
  const bottom = Math.floor(kip.y + kip.h - 0.05);
  for (let y = Math.floor(kip.y); y <= bottom; y++) if (isSolid(world, edge, y)) return;
  kip.x += dx;
}

function blastDoorNotes(game: Game): void {
  const { kip, world, visit } = game;
  const row = STORY.floorRow - 1;
  const ahead = Math.floor(kip.x + kip.w + 0.2);
  if (world.get(ahead, row) === '|' && kip.y + kip.h > row && !visit.told.has('heavy')) {
    visit.told.add('heavy');
    game.toast(TEXT.too_heavy, 4);
  }
  if (visit.doorX >= 0 && isDoorOpen(game, '|', visit.doorX, row)) sayOnce(game, 'VO_VESPER_DOOR');
}

/** Vesper's arm lifts Kip over the collapsed walkway in one long arc. */
export function startSwing(game: Game): void {
  const { kip, visit } = game;
  visit.swing = { t: 0, from: { x: kip.x, y: kip.y } };
  visit.asVesper = false;
  kip.face = 1;
  game.emit('hop');
}

function updateSwing(game: Game, dt: number): void {
  const { kip, visit } = game;
  const swing = visit.swing!;
  swing.t = Math.min(1, swing.t + dt / VESPER.swingTime);
  const { t, from } = swing;
  const landing = STORY.floorRow - kip.h;
  kip.x = from.x + (VESPER.swingTo - from.x) * t;
  kip.y = from.y + (landing - from.y) * t - Math.sin(t * Math.PI) * VESPER.swingHeight;
  kip.vx = kip.vy = 0;
  if (t < 1) return;
  visit.swing = null;
  visit.ledge = { x: kip.x, y: kip.y };
  game.emit('land', 0.6);
}
