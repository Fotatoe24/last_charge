import { VIEW } from '../core/tuning';
import { THEMES, type Ramp, type Theme } from './world';

/** Characters that stay in the tile grid. */
export const TILES = '#=bdc%~^._sw|:-mkivnj';
/** Characters that become objects and are removed from the grid. */
export const OBJECTS = 'SCXHENTLRKPZU+DGVWOYFJIAQMB@*$!&(/[<]';
const EXITS = 'XHEG'; // a level can also end at a generator
const FLOATING = '+'; // everything else has to stand on a solid tile
const SOLID = '#=bdc^mki';

export interface Marker {
  /** Stable name inside the area, such as "C1": letter plus its number from left to right. */
  name: string;
  char: string;
  x: number;
  y: number;
}

export interface Level {
  id: string;
  theme: Theme;
  dark: boolean;
  cold: boolean;
  night: Ramp | null;
  storm: Ramp | null;
  /** Ids of texts in dialogue.ts. */
  task: string;
  intro: string;
  next: string | null;
  width: number;
  grid: string[];
  spawn: { x: number; y: number };
  markers: Marker[];
}

/** Parses a level file: a `key: value` header, a `---` line, then 12 rows of tiles. */
export function parseLevel(source: string): Level {
  const lines = source.replace(/\r/g, '').split('\n');
  const split = lines.indexOf('---');
  const header = parseHeader(split < 0 ? lines : lines.slice(0, split));
  const id = header.get('id') ?? '(no id)';
  const fail = (why: string): never => {
    throw new Error(`Level ${id}: ${why}`);
  };
  const required = (key: string): string => header.get(key) || fail(`missing "${key}"`);
  const flag = (key: string): boolean => {
    const value = header.get(key) ?? 'false';
    return value === 'true' || (value !== 'false' && fail(`"${key}" must be true or false`));
  };

  const ramp = (key: string): Ramp | null => {
    const value = header.get(key);
    if (value === undefined) return null;
    const match = /^(\d+)-(\d+)$/.exec(value);
    const [from, to] = [Number(match?.[1]), Number(match?.[2])];
    return from < to ? { from, to } : fail(`"${key}" must be two columns, such as 80-95`);
  };

  if (split < 0) fail('missing the --- line');
  required('id');
  const theme =
    THEMES.find((t) => t === header.get('theme')) ?? fail(`unknown theme "${header.get('theme')}"`);

  const rows = lines.slice(split + 1).filter((row) => row !== '');
  if (rows.length !== VIEW.rows) fail(`has ${rows.length} rows, needs ${VIEW.rows}`);
  const width = rows[0].length;

  const found: Omit<Marker, 'name'>[] = [];
  const grid = rows.map((row, y) => {
    if (row.length !== width) fail(`row ${y} is ${row.length} wide, row 0 is ${width}`);
    return Array.from(row, (char, x) => {
      if (TILES.includes(char)) return char;
      if (!OBJECTS.includes(char)) fail(`unknown character "${char}" at ${x},${y}`);
      if (!FLOATING.includes(char) && !SOLID.includes(rows[y + 1]?.[x] || ' ')) {
        fail(`"${char}" at ${x},${y} has nothing to stand on`);
      }
      found.push({ char, x, y });
      // An object keeps the water or the false wall around it.
      const around = [row[x - 1], row[x + 1]];
      return around.includes('~') ? '~' : around.includes('%') ? '%' : '.';
    }).join('');
  });

  const counts = new Map<string, number>();
  const markers = found
    .sort((a, b) => a.x - b.x || a.y - b.y)
    .map((m) => {
      const n = (counts.get(m.char) ?? 0) + 1;
      counts.set(m.char, n);
      return { ...m, name: `${m.char}${n}` };
    });

  const spawns = markers.filter((m) => m.char === 'S');
  if (spawns.length !== 1) fail(`has ${spawns.length} spawns, needs exactly 1`);
  if (!markers.some((m) => EXITS.includes(m.char))) fail('has no exit');

  return {
    id,
    theme,
    dark: flag('dark'),
    cold: flag('cold'),
    night: ramp('night'),
    storm: ramp('storm'),
    task: required('task'),
    intro: required('intro'),
    next: header.get('next') || null,
    width,
    grid,
    spawn: { x: spawns[0].x, y: spawns[0].y },
    markers: markers.filter((m) => m.char !== 'S'),
  };
}

function parseHeader(lines: string[]): Map<string, string> {
  const header = new Map<string, string>();
  for (const line of lines) {
    const match = /^(\w+):\s*(.*?)\s*(?:\s#.*)?$/.exec(line);
    if (match) header.set(match[1], match[2]);
  }
  return header;
}
