import type { Controls } from '../core/input';
import { CLIMB, DRAIN, EFFECTS, ICE, KIP, LOAD, OVERLOAD, THRUSTER } from '../core/tuning';
import type { PromptId } from '../story/dialogue';
import { drain, type Battery } from '../systems/battery';
import type { Reply } from '../systems/talk';
import { moveBody, type Body } from '../world/collision';
import { isMetal, type World } from '../world/world';

export interface Kip extends Body, Battery {
  face: 1 | -1;
  coyote: number;
  buffer: number;
  boosting: boolean;
  boostLeft: number;
  walkT: number;
  blink: number;
  holdE: number;
  prompt: PromptId | null;
  dead: boolean;
  // Only for drawing:
  squash: number; // above 0 stretched, below 0 squashed
  slump: number; // 0 upright, 1 fully shut down
  cleaning: boolean;
  strain: number; // multiplies every drain
  insulated: boolean; // wears the insulated shell
  arm: boolean; // the broken arm is repaired: magnet grip
  climbing: boolean;
  numb: number; // seconds until the magnet grip works again after a surge
  symbol: Reply | null; // on his screen, in place of his eyes
  load: number; // 0 to 1: how heavy what he carries is
  heat: number; // 1 warm, 0 frozen
  stiff: number; // 0 to 1: how much the cold slows his joints
  leap: number; // tiles per second, while an Overload carries him through the air
  hot: boolean; // after an Overload
  wind: number; // tiles per second it pushes him
  solar: number; // how far the solar panel is folded out, 0 to 1
}

export function createKip(x: number, floorRow: number, charge: number, cap: number): Kip {
  return {
    x,
    y: floorRow - KIP.height,
    w: KIP.width,
    h: KIP.height,
    vx: 0,
    vy: 0,
    ground: false,
    charge,
    cap,
    face: 1,
    coyote: 0,
    buffer: 0,
    boosting: false,
    boostLeft: 0,
    walkT: 0,
    blink: KIP.blinkMin,
    holdE: 0,
    prompt: null,
    dead: false,
    squash: 0,
    slump: 0,
    cleaning: false,
    strain: 1,
    insulated: false,
    arm: false,
    climbing: false,
    numb: 0,
    symbol: null,
    load: 0,
    heat: 1,
    stiff: 0,
    leap: 0,
    hot: false,
    wind: 0,
    solar: 0,
  };
}

export function isWalking(k: Kip): boolean {
  return Math.abs(k.vx) > KIP.walkSpeed && k.ground;
}

export interface KipRules {
  canBoost: boolean;
  drain: { readonly idle: number; readonly walk: number };
}

/** Things that happen while Kip moves, for sound and effects. */
export interface KipEvents {
  step(): void;
  hop(): void;
  land(speed: number): void;
}

export function updateKip(
  k: Kip,
  controls: Controls,
  world: World,
  rules: KipRules,
  events: KipEvents,
  dt: number,
): void {
  walk(k, controls, k.ground && onIce(k, world), dt);
  if (jump(k, controls, rules, dt)) {
    k.squash = EFFECTS.hopStretch;
    events.hop();
  }
  k.vy = Math.min(k.vy + KIP.gravity * dt, KIP.maxFall);

  climb(k, controls, world, dt);

  const wasGround = k.ground;
  const fallSpeed = k.vy;
  k.vx += k.wind;
  moveBody(k, world, dt);
  if (k.vx !== 0) k.vx -= k.wind; // 0 if he was stopped by a wall
  if (wasGround && !k.ground && k.vy >= 0) k.coyote = KIP.coyote;
  if (k.ground) k.boostLeft = THRUSTER.duration;

  if (!wasGround && k.ground && fallSpeed > EFFECTS.landMin) {
    k.squash = -EFFECTS.landSquash * Math.min(1, fallSpeed / EFFECTS.landMax);
    events.land(fallSpeed);
  }

  const walking = isWalking(k);
  if (walking) {
    const stride = Math.floor(k.walkT);
    k.walkT += dt * Math.abs(k.vx) * KIP.strideRate;
    if (Math.floor(k.walkT) !== stride) events.step();
  }
  drain(k, (walking ? rules.drain.walk : rules.drain.idle) * dt);

  k.squash *= Math.pow(EFFECTS.squashRecover, dt);
  if (k.dead) k.slump = Math.min(1, k.slump + dt / EFFECTS.slumpTime);
  updateBlink(k, dt);
}

/** Holding toward a metal wall makes Kip climb it. */
function climb(k: Kip, controls: Controls, world: World, dt: number): void {
  k.numb = Math.max(0, k.numb - dt);
  k.climbing = k.arm && k.numb <= 0 && k.charge > 0 && !k.boosting && touchesMetal(k, controls, world);
  if (!k.climbing) return;
  k.vy = -CLIMB.speed;
  k.walkT += dt * CLIMB.stride;
  drain(k, DRAIN.climb * dt);
}

function touchesMetal(k: Kip, controls: Controls, world: World): boolean {
  const dir = Number(controls.held('right')) - Number(controls.held('left'));
  if (dir === 0) return false;
  const x = Math.floor(dir > 0 ? k.x + k.w + 0.02 : k.x - 0.02);
  return isMetal(world, x, Math.floor(k.y + k.h - 0.01)) || isMetal(world, x, Math.floor(k.y + k.h / 2));
}

function onIce(k: Kip, world: World): boolean {
  const under = world.get(Math.floor(k.x + k.w / 2), Math.floor(k.y + k.h + 0.01));
  return under === '^' || under === 'i';
}

/** Stiff joints and a heavy load do not add up, so every gap stays possible. */
const hampered = (k: Kip): number => Math.max(k.load, k.stiff);

function walk(k: Kip, controls: Controls, ice: boolean, dt: number): void {
  const dir = k.charge > 0 ? Number(controls.held('right')) - Number(controls.held('left')) : 0;
  if (k.leap !== 0) {
    if (k.ground) k.leap = 0;
    else {
      if (dir === -Math.sign(k.leap))
        k.leap -= Math.sign(k.leap) * Math.min(Math.abs(k.leap), OVERLOAD.brake * dt);
      k.vx = k.leap;
      return;
    }
  }
  if (dir !== 0) {
    k.vx += dir * (ice ? ICE.accel : KIP.accel) * dt;
    k.face = dir > 0 ? 1 : -1;
  } else {
    k.vx *= Math.pow(ice ? ICE.friction : KIP.friction, dt);
    if (Math.abs(k.vx) < KIP.stopSpeed) k.vx = 0;
  }
  const fastest = KIP.maxSpeed * (1 - LOAD.walk * hampered(k));
  k.vx = Math.max(-fastest, Math.min(fastest, k.vx));
}

/** Returns true on the step a hop starts. */
function jump(k: Kip, controls: Controls, rules: KipRules, dt: number): boolean {
  let hopped = false;
  const pressed = controls.pressed('jump');
  if (pressed) k.buffer = KIP.jumpBuffer;
  k.buffer -= dt;
  k.coyote -= dt;

  if (k.buffer > 0 && (k.ground || k.coyote > 0) && k.charge > 0) {
    k.vy = KIP.hopVelocity * (1 - LOAD.hop * hampered(k));
    k.ground = false;
    k.coyote = 0;
    k.buffer = 0;
    drain(k, DRAIN.hop);
    hopped = true;
  } else if (pressed && !k.ground && rules.canBoost && k.boostLeft > 0) {
    k.boosting = true;
  }

  if (!controls.held('jump') || k.charge <= 0 || k.boostLeft <= 0) k.boosting = false;
  if (k.boosting) {
    k.vy = Math.max(k.vy - THRUSTER.accel * dt, -THRUSTER.maxRise);
    k.boostLeft -= dt;
    drain(k, DRAIN.thruster * dt);
  }
  return hopped;
}

export function updateBlink(k: Kip, dt: number): void {
  k.blink -= dt;
  if (k.blink < -KIP.blinkTime) k.blink = KIP.blinkMin + Math.random() * KIP.blinkSpread;
}
