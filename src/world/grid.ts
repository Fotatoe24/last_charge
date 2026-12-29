import { AREA_META, AREA_ORDER, LEVELS } from '../levels/areas';

/**
 * The chargers that are dead in a Broken grid run: every other one, counted along the whole route.
 * The station has its own generator, and chargers that already wait for something else are left alone.
 */
export const BROKEN: ReadonlySet<string> = new Set(
  AREA_ORDER.filter((id) => id !== 'station')
    .flatMap((id) => {
      const level = LEVELS.get(id)!;
      const { switched } = AREA_META[id] ?? {};
      const waiting = [...(switched?.side ?? []), ...(switched?.ahead ?? [])];
      return level.markers
        .filter((m) => m.char === 'C' && level.grid[m.y][m.x] !== '~' && !waiting.includes(m.name))
        .map((m) => `${id}.${m.name}`);
    })
    .filter((_, i) => i % 2 === 1),
);
