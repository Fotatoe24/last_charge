import { describe, expect, it } from 'vitest';
import { Controls } from '../src/core/input';
import { FixedStep } from '../src/core/loop';
import { rng } from '../src/core/rng';
import { charge, drain, level } from '../src/systems/battery';
import { moveBody, type Body } from '../src/world/collision';
import type { World } from '../src/world/world';

const room = (rows: string[]): World => ({
  name: '',
  width: rows[0].length,
  theme: 'storage',
  dark: false,
  outdoor: false,
  deco: null,
  get: (x, y) => rows[y]?.[x] ?? '.',
});
const body = (over: Partial<Body>): Body => ({
  x: 1,
  y: 1,
  w: 1,
  h: 1.7,
  vx: 0,
  vy: 0,
  ground: false,
  ...over,
});

describe('battery', () => {
  it('never leaves the range 0 to capacity', () => {
    const b = { charge: 10, cap: 125 };
    drain(b, 50);
    expect(b.charge).toBe(0);
    charge(b, 500);
    expect(b.charge).toBe(125);
  });
  it('changes colour above 60% and at 25%', () => {
    expect([0.61, 0.6, 0.26, 0.25].map(level)).toEqual(['high', 'mid', 'mid', 'low']);
  });
});

describe('collision', () => {
  const world = room(['######', '#....#', '#....#', '#....#', '######']);
  it('lands on the floor', () => {
    const b = body({ y: 2.2, vy: 20 });
    moveBody(b, world, 0.05);
    expect(b).toMatchObject({ ground: true, vy: 0 });
    expect(b.y + b.h).toBeCloseTo(4);
  });
  it('stops at walls on both sides', () => {
    const r = body({ x: 3.9, vx: 5.8 });
    moveBody(r, world, 0.05);
    expect(r.vx).toBe(0);
    expect(r.x + r.w).toBeLessThan(5);
    const l = body({ x: 1.05, vx: -5.8 });
    moveBody(l, world, 0.05);
    expect(l.vx).toBe(0);
    expect(l.x).toBeGreaterThan(1);
  });
  it('bumps its head without landing', () => {
    const b = body({ y: 1.1, vy: -15 });
    moveBody(b, world, 0.05);
    expect(b).toMatchObject({ ground: false, vy: 0 });
    expect(b.y).toBeGreaterThan(1);
  });
});

describe('controls', () => {
  it('reports a press once and holds until every source lets go', () => {
    const c = new Controls();
    c.press('jump', 'Space');
    c.press('jump', 'KeyW');
    expect(c.pressed('jump')).toBe(true);
    c.endStep();
    expect(c.pressed('jump')).toBe(false);
    c.release('jump', 'Space');
    expect(c.held('jump')).toBe(true);
    c.release('jump', 'KeyW');
    expect(c.held('jump')).toBe(false);
  });
});

describe('timing and randomness', () => {
  it('runs about 120 steps per second at any frame rate', () => {
    for (const fps of [30, 60, 144]) {
      const fixed = new FixedStep();
      let steps = 0;
      for (let i = 0; i < fps; i++) fixed.advance(1 / fps, () => steps++);
      expect(Math.abs(steps - 120)).toBeLessThanOrEqual(1);
    }
  });
  it('repeats the same sequence for the same seed', () => {
    const a = rng(7);
    const b = rng(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});
