import { BATTERY } from '../core/tuning';

export interface Battery {
  charge: number;
  cap: number;
  strain?: number; // multiplies every drain, such as 2 in the cold
}

export function drain(b: Battery, amount: number): void {
  b.charge = Math.max(0, b.charge - amount * (b.strain ?? 1));
}
/** A blow that never takes the last bit, however cold it is or however much Kip carries. */
export function drainSparing(b: Battery, amount: number): void {
  b.charge = Math.max(Math.min(1, b.charge), b.charge - amount * (b.strain ?? 1));
}
export function charge(b: Battery, amount: number): void {
  b.charge = Math.min(b.cap, b.charge + amount);
}
export function fraction(b: Battery): number {
  return b.charge / b.cap;
}

export type Level = 'high' | 'mid' | 'low';
export function level(pct: number): Level {
  return pct > BATTERY.high ? 'high' : pct > BATTERY.low ? 'mid' : 'low';
}
/** Steady when `calm` (reduced motion). True on the "off" half of the blink that warns of a nearly empty battery. */
export function blinkedOff(pct: number, time: number, calm = false): boolean {
  return !calm && pct < BATTERY.critical && Math.floor(time * 3) % 2 === 0;
}
