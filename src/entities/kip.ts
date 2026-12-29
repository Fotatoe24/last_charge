import type { Controls } from '../core/input';
import { DRAIN, KIP, THRUSTER } from '../core/tuning';
import type { PromptId } from '../story/dialogue';
import { drain, type Battery } from '../systems/battery';
import { moveBody, type Body } from '../world/collision';
import type { World } from '../world/world';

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
  };
}

export function isWalking(k: Kip): boolean {
  return Math.abs(k.vx) > KIP.walkSpeed && k.ground;
}

export interface KipRules {
  canBoost: boolean;
  drain: { readonly idle: number; readonly walk: number };
}

export function updateKip(k: Kip, controls: Controls, world: World, rules: KipRules, dt: number): void {
  walk(k, controls, dt);
  jump(k, controls, rules, dt);
  k.vy = Math.min(k.vy + KIP.gravity * dt, KIP.maxFall);

  const wasGround = k.ground;
  moveBody(k, world, dt);
  if (wasGround && !k.ground && k.vy >= 0) k.coyote = KIP.coyote;
  if (k.ground) k.boostLeft = THRUSTER.duration;

  const walking = isWalking(k);
  if (walking) k.walkT += dt * Math.abs(k.vx) * KIP.strideRate;
  drain(k, (walking ? rules.drain.walk : rules.drain.idle) * dt);

  k.blink -= dt;
  if (k.blink < -KIP.blinkTime) k.blink = KIP.blinkMin + Math.random() * KIP.blinkSpread;
}

function walk(k: Kip, controls: Controls, dt: number): void {
  const dir = k.charge > 0 ? Number(controls.held('right')) - Number(controls.held('left')) : 0;
  if (dir !== 0) {
    k.vx += dir * KIP.accel * dt;
    k.face = dir > 0 ? 1 : -1;
  } else {
    k.vx *= Math.pow(KIP.friction, dt);
    if (Math.abs(k.vx) < KIP.stopSpeed) k.vx = 0;
  }
  k.vx = Math.max(-KIP.maxSpeed, Math.min(KIP.maxSpeed, k.vx));
}

function jump(k: Kip, controls: Controls, rules: KipRules, dt: number): void {
  const pressed = controls.pressed('jump');
  if (pressed) k.buffer = KIP.jumpBuffer;
  k.buffer -= dt;
  k.coyote -= dt;

  if (k.buffer > 0 && (k.ground || k.coyote > 0) && k.charge > 0) {
    k.vy = KIP.hopVelocity;
    k.ground = false;
    k.coyote = 0;
    k.buffer = 0;
    drain(k, DRAIN.hop);
  } else if (pressed && !k.ground && rules.canBoost && k.boostLeft > 0) {
    k.boosting = true;
  }

  if (!controls.held('jump') || k.charge <= 0 || k.boostLeft <= 0) k.boosting = false;
  if (k.boosting) {
    k.vy = Math.max(k.vy - THRUSTER.accel * dt, -THRUSTER.maxRise);
    k.boostLeft -= dt;
    drain(k, DRAIN.thruster * dt);
  }
}
