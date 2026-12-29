import type { SaveData } from '../core/save';
import type { BoardLabel, TextId } from '../story/dialogue';
import type { VoiceId } from '../story/voice';
import { parseLevel, type Level } from '../world/parser';

/** The whole route, south to north. Areas without a level file yet stay locked on the map. */
export const AREA_ORDER = [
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
] as const;
/** Levels that belong to an area on the map without being a stop of their own. */
const PARTS = {
  basement: 'station',
  lighthouse: 'station',
  antenna: 'station',
  hall: 'station',
  hall_duo: 'station',
} as const;
export type AreaId = (typeof AREA_ORDER)[number] | keyof typeof PARTS;
/** Where notes and logs can be found, in the order of the Logs screen. */
export const LOG_AREAS: readonly AreaId[] = [...AREA_ORDER, 'basement', 'lighthouse', 'antenna'];
/** The stop on the map a level belongs to. */
export const mapArea = (id: string): string => (PARTS as Record<string, string>)[id] ?? id;
export const FIRST_AREA: AreaId = AREA_ORDER[0];

export type Upgrade = keyof SaveData['upgrades'];

export type Look =
  | 'hospital'
  | 'house'
  | 'drawing'
  | 'radio'
  | 'gasStation'
  | 'signal'
  | 'beds'
  | 'greenhouse'
  | 'chalk'
  | 'row'
  | 'sign'
  | 'camp'
  | 'tent'
  | 'photos'
  | 'quarantine'
  | 'display'
  | 'rollCall'
  | 'yardSign'
  | 'shells'
  | 'birthday';

/** What a Last Tasks robot was doing. `switch` is not a robot, but it stands in the way like one. */
export type Job = 'caretaker' | 'carrier' | 'janitor' | 'gardener' | 'gauge' | 'guard' | 'sorter' | 'switch';

/** A board that splits a few units between machines. `lights` and `socket` (the charger `<`) work anywhere. */
export interface Board {
  supply: number;
  lend: number; // units Kip can add from his own battery
  machines: readonly { id: 'lights' | 'socket' | 'earth'; name: BoardLabel; needs: number }[];
}

export interface AreaMeta {
  board?: Board;
  /** Mirrors in the order of the light: where it comes from, and the place each has to be turned to. */
  light?: { from: { x: number; y: number }; places: number; right: readonly number[] };
  /** Shown a few seconds after the intro on the first visit. */
  hint?: TextId;
  /** Texts for notes and logs, by marker name. */
  texts?: Record<string, TextId>;
  /** Voice logs in terminals, by marker name. */
  voices?: Record<string, VoiceId>;
  /** Messages without a terminal: Nell's toy recorder, in order, and what the dish hears. They do not count. */
  recorder?: readonly VoiceId[];
  /** What each upgrade pickup gives, by marker name. */
  upgrades?: Record<string, Upgrade>;
  /** Objects that do not look like the usual one of their kind, by marker name. */
  looks?: Record<string, Look>;
  /** Terminals that only show up with the signal booster, by marker name. */
  hidden?: readonly string[];
  /** Walkers that still hold charge, by marker name. */
  charged?: readonly string[];
  /** The robots with a last task, by marker name. Their texts say what it was. */
  jobs?: Record<string, Job>;
  /** Two lines that share one switch: which markers come alive with each answer. */
  switched?: { by: string; side: readonly string[]; ahead: readonly string[] };
  /** Chargers that only work with power from the dam, by marker name. */
  damPower?: readonly string[];
  /** How the final exit looks. A fire escape if left out. */
  exit?:
    | 'stairs'
    | 'metro'
    | 'haldenRoad'
    | 'cableCar'
    | 'relayRoad'
    | 'shaft'
    | 'road'
    | 'yardRoad'
    | 'damRoad'
    | 'passRoad'
    | 'stationRoad'
    | 'hall';
  /** The final exit stays shut without this upgrade. */
  exitNeeds?: { upgrade: Upgrade; text: TextId };
  /** Shown instead of the usual message when Kip falls without this upgrade. */
  fallHint?: { without: Upgrade; text: TextId };
  /** Things that need an upgrade from a later area. The map marks them once Kip has it. */
  secrets?: { marker: string; needs: Upgrade }[];
}

export const AREA_META: Partial<Record<AreaId, AreaMeta>> = {
  b1_storage: { hint: 'b1_hint' },
  f1_offices: { texts: { N1: 'f1_note', R1: 'cleaner_task' } },
  f2_break: { voices: { T1: 'VO_ARCEO_01' } },
  f3_server: {
    board: {
      supply: 3,
      lend: 2,
      machines: [
        { id: 'lights', name: 'lights', needs: 2 },
        { id: 'socket', name: 'socket', needs: 3 },
      ],
    },
    texts: { L1: 'f3_tasklog', Z1: 'f3_crew' },
    secrets: [{ marker: 'Z1', needs: 'thruster' }],
  },
  downtown: {
    texts: { N1: 'hospital_note', '@1': 'task_caretaker' },
    jobs: { '@1': 'caretaker' },
    looks: { N1: 'hospital' },
    upgrades: { U1: 'thruster' },
    exit: 'metro',
    fallHint: { without: 'thruster', text: 'gap_wide' },
  },
  metro: {
    texts: { N1: 'metro_chalk', N2: 'metro_row' },
    looks: { N1: 'chalk', N2: 'row' },
    upgrades: { U1: 'arm' },
    exit: 'shaft',
    exitNeeds: { upgrade: 'arm', text: 'shaft_stuck' },
  },
  highway: {
    light: { from: { x: 71.5, y: -1 }, places: 4, right: [2, 1] },
    texts: {
      N1: 'house_note',
      '@1': 'task_carrier',
      N2: 'house_drawing',
      '@2': 'task_janitor',
      '@3': 'task_gardener',
      N3: 'highway_chalk',
      '@4': 'switch_dead',
      N4: 'photos',
    },
    jobs: { '@1': 'carrier', '@2': 'janitor', '@3': 'gardener', '@4': 'switch' },
    switched: { by: '@4', side: ['C3', 'N4'], ahead: ['C4'] },
    voices: { T1: 'VO_ARCEO_02' },
    looks: { N1: 'house', N2: 'drawing', N3: 'chalk', T1: 'radio', C2: 'gasStation', N4: 'photos' },
    upgrades: { U1: 'solar' },
    exit: 'yardRoad',
  },
  scrapyard: {
    texts: { N1: 'yard_sign', '@1': 'task_sorter', N2: 'yard_shells' },
    jobs: { '@1': 'sorter' },
    looks: { N1: 'yardSign', N2: 'shells' },
    upgrades: { U1: 'tuner' },
    exit: 'damRoad',
  },
  dam: {
    texts: { N1: 'dam_note', N2: 'dam_chalk', L1: 'dam_warning', '@1': 'task_gauge' },
    jobs: { '@1': 'gauge' },
    voices: { T1: 'VO_TOMAS_01', T2: 'VO_MAE_01', T3: 'VO_MAE_02', T4: 'VO_SIGNAL_01' },
    looks: { T4: 'signal', N2: 'chalk' },
    upgrades: { U1: 'scanner', U2: 'syncLink' },
    exit: 'relayRoad',
  },
  relay: {
    hint: 'relay_hint',
    board: {
      supply: 3,
      lend: 2,
      machines: [
        { id: 'earth', name: 'earth', needs: 3 },
        { id: 'socket', name: 'topSocket', needs: 3 },
      ],
    },
    texts: { N1: 'relay_sign', N2: 'relay_chalk' },
    looks: { N1: 'sign', N2: 'chalk' },
    voices: { T1: 'VO_VOS_01', T2: 'VO_VOS_02', T3: 'VO_VOS_03' },
    hidden: ['T3'],
    upgrades: { U1: 'booster' },
    exit: 'passRoad',
  },
  pass: {
    looks: { N1: 'chalk' },
    texts: {
      N1: 'pass_chalk',
      W1: 'walker_1',
      W2: 'walker_2',
      W3: 'walker_3',
      W4: 'walker_4',
      W5: 'walker_5',
      W6: 'walker_6',
    },
    charged: ['W3', 'W5'],
    upgrades: { U1: 'heatCoil' },
    exit: 'haldenRoad',
  },
  halden: {
    light: { from: { x: 79, y: -1 }, places: 4, right: [3, 2] },
    texts: {
      N1: 'halden_camp',
      $1: 'halden_birthday',
      '@1': 'task_guard',
      L1: 'halden_rollcall',
      N2: 'halden_tent',
      N3: 'halden_chalk',
    },
    jobs: { '@1': 'guard' },
    looks: { N1: 'camp', N2: 'tent', N3: 'chalk', L1: 'rollCall', $1: 'birthday' },
    recorder: ['VO_NELL_01', 'VO_NELL_02', 'VO_NELL_03'],
    exit: 'cableCar',
  },
  station: {
    texts: {
      N1: 'station_beds',
      N2: 'station_greenhouse',
      N3: 'warden_sign',
      L1: 'station_log',
      L2: 'station_display',
    },
    looks: { N1: 'beds', N2: 'greenhouse', N3: 'quarantine', L2: 'display' },
    voices: { T1: 'VO_VOS_04' },
    hidden: ['T1'],
    secrets: [{ marker: 'T1', needs: 'booster' }],
    exit: 'hall',
  },
  basement: {
    texts: { N1: 'basement_sign', N2: 'basement_slips' },
    exit: 'stairs',
  },
  lighthouse: {
    texts: { N1: 'bay_sign', N2: 'aurora_manifest' },
    voices: { T1: 'VO_VOS_05' },
    exit: 'stationRoad',
  },
  antenna: {
    texts: { N1: 'cliff_sign', Q1: 'aurora_message' },
    recorder: ['VO_ARCEO_04', 'VO_AURORA_01'],
    exit: 'stationRoad',
  },
  hall: { damPower: ['C2', 'C3'] },
  hall_duo: { damPower: ['C2', 'C3'] },
};

const files = import.meta.glob<string>('./*.txt', { query: '?raw', import: 'default', eager: true });
export const LEVELS: ReadonlyMap<string, Level> = new Map(
  Object.values(files).map((source) => {
    const level = parseLevel(source);
    return [level.id, level];
  }),
);

export function isAreaId(id: string): id is AreaId {
  return areaIndex(id) >= 0;
}
/** Position on the route, or -1 for "nowhere yet". */
export function areaIndex(id: string): number {
  return (AREA_ORDER as readonly string[]).indexOf(mapArea(id));
}
export function isUnlocked(save: SaveData, id: AreaId): boolean {
  return LEVELS.has(id) && areaIndex(id) <= areaIndex(save.furthest);
}
export const gaveThruster = ({ flags }: SaveData): boolean => flags.wardenMethod === 'thruster';
/** Areas after the thruster was found, with gaps that were built for it. */
const THRUSTER_AREAS: ReadonlySet<string> = new Set([
  'downtown',
  'metro',
  'highway',
  'scrapyard',
  'dam',
  'relay',
  'pass',
]);
/** True if this area has gaps Kip cannot cross any more, because he has given the thruster away. */
export const hasClosedGaps = (save: SaveData, id: string): boolean =>
  gaveThruster(save) && THRUSTER_AREAS.has(id);
/** True if a visited area holds something Kip could not reach before but can now. */
export function hasNewlyReachable(save: SaveData, id: AreaId): boolean {
  if (!isUnlocked(save, id)) return false;
  const secrets = AREA_META[id]?.secrets ?? [];
  return secrets.some((s) => save.upgrades[s.needs] && !save.flags.resolved.includes(`${id}.${s.marker}`));
}
