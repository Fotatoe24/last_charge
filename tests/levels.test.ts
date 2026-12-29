import { describe, expect, it } from 'vitest';
import { spawnObjects } from '../src/entities/objects';
import { AREA_META, FIRST_AREA, isAreaId, LEVELS } from '../src/levels/areas';
import { AREA_NAMES, TASKS, TEXT } from '../src/story/dialogue';
import { OBJECTS, parseLevel, TILES } from '../src/world/parser';

// import.meta.glob runs the parser on every file in src/levels/, so a broken one fails this whole suite.
describe.each([...LEVELS.values()])('level $id', (level) => {
  it('is a known area with known texts and a real next area', () => {
    expect(isAreaId(level.id)).toBe(true);
    expect(AREA_NAMES).toHaveProperty(level.id);
    expect(TASKS).toHaveProperty(level.task);
    expect(TEXT).toHaveProperty(level.intro);
    if (level.next) expect(LEVELS.has(level.next)).toBe(true);
  });
  it('has 12 equal rows and objects that can be built', () => {
    expect(level.grid.map((r) => r.length)).toEqual(Array(12).fill(level.width));
    expect(spawnObjects(level, [])).toHaveLength(level.markers.length);
  });
  it('has areas.ts entries that match its objects', () => {
    const meta = AREA_META[level.id as keyof typeof AREA_META];
    const names = level.markers.map((m) => m.name);
    for (const n of [
      ...Object.keys({ ...meta?.texts, ...meta?.voices }),
      ...(meta?.secrets ?? []).map((s) => s.marker),
    ]) {
      expect(names).toContain(n);
    }
  });
});

it('links the areas in order', () => {
  const route = [];
  for (let id: string | null | undefined = FIRST_AREA; id; id = LEVELS.get(id)?.next) route.push(id);
  expect(route).toEqual([
    'b1_storage',
    'f1_offices',
    'f2_break',
    'f3_server',
    'roof',
    'downtown',
    'metro',
    'highway',
    'scrapyard',
    'dam',
    'relay',
    'pass',
    'halden',
    'station',
    'hall',
  ]);
});

describe('parser', () => {
  const head = 'id: test\ntheme: storage  # a comment\ntask: climbRoof\nintro: f1_intro\n---\n';
  const level = (row9: string, row10 = '#'.repeat(row9.length)) =>
    head + [...Array(9).fill('.'.repeat(row9.length)), row9, row10, row10].join('\n');

  it('accepts every tile and object in the legend', () => {
    const objects = OBJECTS.replace('S', '');
    const parsed = parseLevel(level(`S${objects}${TILES}`));
    expect(parsed.markers.map((m) => m.char).join('')).toBe(objects);
    expect(parsed.grid[9].endsWith(TILES)).toBe(true);
    expect(parsed).toMatchObject({ theme: 'storage', dark: false, next: null, spawn: { x: 0, y: 9 } });
  });
  it('numbers objects from left to right', () => {
    expect(parseLevel(level('SC.C.X')).markers.map((m) => m.name)).toEqual(['C1', 'C2', 'X1']);
  });
  it.each([
    ['two spawns', level('S.S.X'), /2 spawns/],
    ['no spawn', level('....X'), /0 spawns/],
    ['no exit', level('S....'), /no exit/],
    ['an unknown character', level('S.?.X'), /unknown character "\?" at 2,9/],
    ['a floating object', level('S.C.X', '##.##'), /"C" at 2,9 has nothing/],
    ['uneven rows', level('S...X').replace('.....', '....'), /wide/],
    ['a missing row', level('S...X').replace('.....\n', ''), /11 rows/],
    ['a bad theme', level('S...X').replace('storage', 'moon'), /unknown theme/],
  ])('rejects %s', (_name, source, message) => {
    expect(() => parseLevel(source)).toThrow(message);
  });
});
