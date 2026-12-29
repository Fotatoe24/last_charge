import { AREA_META, isAreaId, type Board } from '../levels/areas';

// Which machines have power is only read from the list of used objects, so it needs no fields of its own.

export const boardOf = (area: string): Board | undefined =>
  isAreaId(area) ? AREA_META[area]?.board : undefined;

const entryOf = (area: string) => `${area}.[1=`;

/** Units each machine on the board of an area has now. */
export function unitsOf(resolved: readonly string[], area: string): number[] {
  const machines = boardOf(area)?.machines ?? [];
  const saved = resolved.find((r) => r.startsWith(entryOf(area)));
  const units = saved?.slice(entryOf(area).length).split(',').map(Number) ?? [];
  return machines.map((m, i) => Math.max(0, Math.min(m.needs, units[i] || 0)));
}

export function saveUnits(resolved: string[], area: string, units: readonly number[]): void {
  const at = resolved.findIndex((r) => r.startsWith(entryOf(area)));
  if (at >= 0) resolved.splice(at, 1);
  resolved.push(entryOf(area) + units.join(','));
}

export function isRouted(resolved: readonly string[], area: string, id: string): boolean {
  const i = boardOf(area)?.machines.findIndex((m) => m.id === id) ?? -1;
  return i >= 0 && unitsOf(resolved, area)[i] >= boardOf(area)!.machines[i].needs;
}

/** The mirrors of an area send the sun where it is needed. */
export const isLit = (resolved: readonly string[], area: string): boolean =>
  resolved.includes(`${area}.light`);

/** The charger that waits for mirrors or for a board. */
export const isSocketLive = (resolved: readonly string[], area: string): boolean =>
  isLit(resolved, area) || isRouted(resolved, area, 'socket');
