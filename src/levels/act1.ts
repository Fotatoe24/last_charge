import type { ObjSpec } from '../entities/objects';
import { STORY, VIEW } from '../core/tuning';
import { TASKS, type TextId } from '../story/dialogue';
import type { Theme } from '../world/world';

// The prototype's level tables, ported as they are. M1 replaces this file with ASCII levels.

export interface LevelSpec {
  theme: Theme;
  width: number;
  start: number;
  task: string;
  intro: TextId;
  hint?: TextId;
  dark?: boolean;
  outdoor?: boolean;
  gaps?: [from: number, to: number][];
  bridges?: [from: number, to: number][];
  blocks?: [x: number, height: number, tile: 'b' | 'd'][];
  ledges?: [from: number, to: number, row: number][];
  objects: ObjSpec[];
}

export const ACT1: readonly LevelSpec[] = [
  {
    theme: 'storage',
    width: 44,
    start: 2,
    task: TASKS.reachCharger,
    intro: 'b1_intro',
    hint: 'b1_hint',
    blocks: [
      [16, 1, 'b'],
      [21, 1, 'b'],
      [22, 2, 'b'],
      [28, 1, 'b'],
      [33, 2, 'b'],
      [34, 1, 'b'],
    ],
    objects: [
      { kind: 'charger', x: 8 },
      { kind: 'exit', x: 41, style: 'stairs' },
    ],
  },
  {
    theme: 'office',
    width: 52,
    start: 2,
    task: TASKS.climbRoof,
    intro: 'f1_intro',
    blocks: [
      [10, 1, 'd'],
      [18, 1, 'd'],
      [26, 1, 'd'],
      [41, 1, 'd'],
      [42, 2, 'b'],
    ],
    objects: [
      { kind: 'note', x: 14, text: 'f1_note' },
      { kind: 'cleaner', x: 33 },
      { kind: 'exit', x: 49, style: 'stairs' },
    ],
  },
  {
    theme: 'break',
    width: 52,
    start: 2,
    task: TASKS.climbRoof,
    intro: 'f2_intro',
    gaps: [
      [13, 14],
      [40, 42],
    ],
    objects: [
      { kind: 'charger', x: 24 },
      { kind: 'terminal', x: 33, text: 'f2_arceo' },
      { kind: 'exit', x: 49, style: 'stairs' },
    ],
  },
  {
    theme: 'server',
    width: 52,
    start: 2,
    task: TASKS.findHatch,
    intro: 'f3_intro',
    dark: true,
    blocks: [
      [32, 1, 'b'],
      [38, 2, 'b'],
      [39, 1, 'b'],
    ],
    ledges: [[20, 26, 5]],
    objects: [
      { kind: 'log', x: 10, text: 'f3_tasklog' },
      { kind: 'sealed', x: 23 },
      { kind: 'exit', x: 49, style: 'hatch' },
    ],
  },
  {
    theme: 'roof',
    width: 60,
    start: 2,
    task: TASKS.cleanPanel,
    intro: 'roof_intro',
    outdoor: true,
    gaps: [
      [17, 18],
      [32, 35],
    ],
    bridges: [[32, 35]],
    blocks: [
      [24, 1, 'b'],
      [25, 2, 'b'],
    ],
    objects: [
      { kind: 'crew', x: 7 },
      { kind: 'panel', x: 42 },
      { kind: 'charger', x: 46 },
      { kind: 'exit', x: 56, style: 'escape' },
    ],
  },
];

type Geometry = Pick<LevelSpec, 'width' | 'outdoor' | 'gaps' | 'bridges' | 'blocks' | 'ledges'>;

export function buildGrid(L: Geometry): string[][] {
  const floor = STORY.floorRow;
  const g = Array.from({ length: VIEW.rows }, () => new Array<string>(L.width).fill('.'));
  for (let x = 0; x < L.width; x++) {
    for (let y = floor; y < VIEW.rows; y++) g[y][x] = '#';
    if (!L.outdoor) g[0][x] = '#';
  }
  for (const row of g) row[0] = row[L.width - 1] = '#';
  for (const [a, b] of L.gaps ?? []) {
    for (let x = a; x <= b; x++) for (let y = floor; y < VIEW.rows; y++) g[y][x] = '.';
  }
  for (const [a, b] of L.bridges ?? []) for (let x = a; x <= b; x++) g[floor][x] = '=';
  for (const [x, h, tile] of L.blocks ?? []) for (let i = 1; i <= h; i++) g[floor - i][x] = tile;
  for (const [a, b, y] of L.ledges ?? []) for (let x = a; x <= b; x++) g[y][x] = '#';
  return g;
}
