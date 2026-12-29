import { EFFECTS } from '../core/tuning';

interface Dust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number; // 1 when new, 0 when gone
}

/** Screen shake and dust: purely visual, never affects play. */
export class Effects {
  shake = 0;
  readonly dust: Dust[] = Array.from({ length: EFFECTS.maxDust }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
  }));
  private next = 0;

  clear(): void {
    this.shake = 0;
    for (const d of this.dust) d.life = 0;
  }

  bump(amount: number): void {
    this.shake = Math.max(this.shake, amount);
  }

  /** A puff to both sides of the feet. `strength` is 0 to 1. */
  puff(x: number, y: number, strength: number): void {
    const count = 2 + Math.round(strength * 6);
    for (let i = 0; i < count; i++) {
      const d = this.dust[this.next];
      this.next = (this.next + 1) % this.dust.length;
      const side = i % 2 ? 1 : -1;
      d.x = x + side * (0.2 + Math.random() * 0.3);
      d.y = y - 0.05;
      d.vx = side * (0.6 + Math.random() * 2 * strength);
      d.vy = -(0.3 + Math.random() * 0.9 * strength);
      d.life = 1;
    }
  }

  update(dt: number): void {
    this.shake = Math.max(0, this.shake - EFFECTS.shakeDecay * dt);
    for (const d of this.dust) {
      if (d.life <= 0) continue;
      d.life -= dt / EFFECTS.dustLife;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vx *= Math.pow(0.05, dt);
    }
  }
}
