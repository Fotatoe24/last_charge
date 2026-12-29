import { AREA_META, type AreaId, type Job, type Look, type Upgrade } from '../levels/areas';
import type { TextId } from '../story/dialogue';
import type { VoiceId } from '../story/voice';
import { BROKEN } from '../world/grid';
import { isSocketLive } from '../world/power';
import type { Level, Marker } from '../world/parser';

type Shape =
  | {
      kind:
        | 'charger'
        | 'cleaner'
        | 'crew'
        | 'panel'
        | 'cell'
        | 'spark'
        | 'switch'
        | 'gate'
        | 'vent'
        | 'radioWalker'
        | 'rook'
        | 'anchor'
        | 'relay'
        | 'roof'
        | 'recorder'
        | 'pip';
    }
  | { kind: 'crusher' | 'crane' | 'lock' | 'lure' | 'warden' | 'dock' }
  | { kind: 'jam' | 'surge' | 'valve' | 'mirror' | 'board' | 'shelter' }
  | { kind: 'tripDoor' | 'part' | 'dish' | 'delivery' }
  | { kind: 'vesper' | 'generator' | 'junction' | 'lever' | 'swing' | 'doorPanel' }
  | { kind: 'walker'; text: TextId; charged: boolean }
  | { kind: 'worker'; job: Job; text: TextId }
  | { kind: 'upgrade'; upgrade: Upgrade }
  | { kind: 'note' | 'log' | 'sealed'; text: TextId }
  | { kind: 'terminal'; voice: VoiceId }
  | {
      kind: 'exit';
      style:
        | 'stairs'
        | 'hatch'
        | 'escape'
        | 'road'
        | 'yardRoad'
        | 'damRoad'
        | 'relayRoad'
        | 'haldenRoad'
        | 'cableCar'
        | 'passRoad'
        | 'stationRoad'
        | 'hall'
        | 'metro'
        | 'shaft';
    };

export type Obj = Shape & {
  id: string; // unique in the whole game, such as "f1_offices.R1"
  x: number;
  look?: Look;
  floor: number; // row of the surface it stands on
  done: boolean;
  stripped: boolean;
  left: boolean; // the player chose to leave it
  progress: number; // seconds of holding E so far (gate wheel)
  wasNear: boolean;
  wet: boolean; // stands in water: a charger here is shorted out
  hidden: boolean; // only shows up with the signal booster
  unpowered: boolean; // charger that waits for power from the dam
  needsDam: boolean; // charger that the dam feeds
  broken: boolean; // charger that has to be repaired first, in a Broken grid run
  socket: boolean; // charger that waits for mirrors or a power board
  full: boolean; // charger: the battery was already full here
  since: number; // seconds since it was used on this visit
  pingT: number | null; // seconds since the signal was first heard (panel 14)
};

const TEXT_KINDS = { N: 'note', L: 'log', Z: 'sealed', $: 'note' } as const;

/** Letters that mean something else in these areas. */
type Machine =
  'crusher' | 'crane' | 'lock' | 'lure' | 'warden' | 'dock' | 'tripDoor' | 'part' | 'dish' | 'delivery';
const MACHINES: Partial<Record<string, Partial<Record<string, Machine>>>> = {
  scrapyard: { M: 'crusher', A: 'crane', Q: 'lock', O: 'lure' },
  station: { M: 'warden', Q: 'lock', J: 'dock', O: 'tripDoor', R: 'delivery' },
  basement: { F: 'part' },
  lighthouse: { F: 'part' },
  antenna: { F: 'part', Q: 'dish' },
};

function shapeOf(level: Level, m: Marker): Shape {
  const meta = AREA_META[level.id as AreaId];
  const machine = MACHINES[level.id]?.[m.char];
  if (machine) return { kind: machine };
  switch (m.char) {
    case 'C':
      return { kind: 'charger' };
    case 'R':
      return { kind: level.id === 'halden' ? 'pip' : 'cleaner' };
    case 'K':
      return { kind: 'crew' };
    case 'P':
      return { kind: 'panel' };
    case 'X':
      return { kind: 'exit', style: 'stairs' };
    case 'H':
      return { kind: 'exit', style: 'hatch' };
    case 'E':
      return { kind: 'exit', style: meta?.exit ?? 'escape' };
    case '+':
      return { kind: 'cell' };
    case '<':
      return { kind: 'charger' };
    case '!':
      return { kind: 'jam' };
    case '&':
      return { kind: 'surge' };
    case '(':
      return { kind: 'valve' };
    case '/':
      return { kind: 'mirror' };
    case '[':
      return { kind: 'board' };
    case ']':
      return { kind: 'shelter' };
    case '*':
      return { kind: 'switch' };
    case 'D':
      return { kind: 'spark' };
    case 'M':
      return { kind: level.id === 'relay' ? 'anchor' : level.id.startsWith('hall') ? 'roof' : 'rook' };
    case 'B':
      return { kind: 'relay' };
    case 'O':
      return { kind: 'radioWalker' };
    case 'W': {
      const text = meta?.texts?.[m.name];
      if (!text) throw new Error(`Level ${level.id}: no last task for ${m.name} in areas.ts`);
      return { kind: 'walker', text, charged: meta?.charged?.includes(m.name) ?? false };
    }
    case '@': {
      const job = meta?.jobs?.[m.name];
      const text = meta?.texts?.[m.name];
      if (!job || !text) throw new Error(`Level ${level.id}: no last task for ${m.name} in areas.ts`);
      return { kind: 'worker', job, text };
    }
    case 'G':
      return { kind: level.id.startsWith('hall') ? 'generator' : 'gate' };
    case 'Y':
      return { kind: 'vesper' };
    case 'J':
      return { kind: 'junction' };
    case 'I':
      return { kind: 'lever' };
    case 'A':
      return { kind: 'swing' };
    case 'Q':
      return { kind: 'doorPanel' };
    case 'V':
      return { kind: 'vent' };
    case 'U': {
      const upgrade = meta?.upgrades?.[m.name];
      if (!upgrade) throw new Error(`Level ${level.id}: no upgrade for ${m.name} in areas.ts`);
      return { kind: 'upgrade', upgrade };
    }
    case 'T': {
      if (meta?.recorder) return { kind: 'recorder' };
      const voice = meta?.voices?.[m.name];
      if (!voice) throw new Error(`Level ${level.id}: no voice log for ${m.name} in areas.ts`);
      return { kind: 'terminal', voice };
    }
    case 'N':
    case 'L':
    case '$':
    case 'Z': {
      const text = meta?.texts?.[m.name];
      if (!text) throw new Error(`Level ${level.id}: no text for ${m.name} in areas.ts`);
      return { kind: TEXT_KINDS[m.char], text };
    }
    default:
      throw new Error(`Level ${level.id}: object "${m.char}" is not built yet`);
  }
}

export function createObject(id: string, shape: Shape, x: number, floor: number): Obj {
  return {
    ...shape,
    id,
    x,
    floor,
    done: false,
    stripped: false,
    left: false,
    progress: 0,
    wasNear: false,
    wet: false,
    hidden: false,
    unpowered: false,
    needsDam: false,
    broken: false,
    socket: false,
    full: false,
    since: Infinity,
    pingT: null,
  };
}

const ROBOTS: ReadonlySet<Obj['kind']> = new Set(['walker', 'crew', 'cleaner', 'worker']);

/** Creates a level's objects. Ones the player already used come back used. */
export function spawnObjects(level: Level, resolved: readonly string[], damFixed = false, run = ''): Obj[] {
  const switched = AREA_META[level.id as AreaId]?.switched;
  // Both lines are dead until Kip has chosen one.
  const lines = switched ? (['side', 'ahead'] as const) : [];
  const dead = lines.flatMap((line) =>
    resolved.includes(`${level.id}.${switched!.by}#${line}`) ? [] : switched![line],
  );
  return level.markers.map((m) => {
    const o = createObject(`${level.id}.${m.name}`, shapeOf(level, m), m.x, m.y + 1);
    o.look = AREA_META[level.id as AreaId]?.looks?.[m.name];
    o.needsDam = !!AREA_META[level.id as AreaId]?.damPower?.includes(m.name);
    o.unpowered = o.needsDam && !damFixed && !resolved.includes(`${o.id}#start`);
    o.socket = m.char === '<';
    if (o.socket) o.unpowered = !isSocketLive(resolved, level.id);
    if (dead.includes(m.name)) o.unpowered = true;
    o.broken = run === 'grid' && BROKEN.has(o.id) && !resolved.includes(`${o.id}#fix`);
    if (o.broken) o.unpowered = true;
    o.hidden = !!AREA_META[level.id as AreaId]?.hidden?.includes(m.name);
    o.wet = level.grid[m.y][m.x] === '~';
    o.stripped = resolved.includes(`${o.id}#strip`);
    o.left = resolved.includes(`${o.id}#leave`);
    // The plain id of a robot only says that Kip has read or remembered it, not what he chose.
    const used = (entry: string) => (entry === o.id && !ROBOTS.has(o.kind)) || entry.startsWith(`${o.id}#`);
    o.done = resolved.some(used) || (o.kind === 'crusher' && resolved.includes(`${level.id}.*1`));
    // A walker that an Overload has woken stands a step farther north.
    if (o.kind === 'walker' && resolved.includes(`woke.${o.id}`)) o.progress = 1;
    return o;
  });
}
