import { defaultKeys, type KeyMap } from './keys';
import { BATTERY, SCOUT } from './tuning';
import type { VoiceSettings } from './voice';

const KEY = 'lastcharge.save.v1';
const OLD_BEST_KEY = 'lastcharge.best'; // the prototype's key

export const ROOK_STATES = ['none', 'freed', 'stripped'] as const;
export const CREW_STATES = ['none', 'stripped', 'tags'] as const;
export const WARDEN_METHODS = ['none', 'sneak', 'trick', 'thruster', 'overload'] as const;
/** Optional rules for another story, once one has been finished. */
export const RUN_IDS = ['clean', 'steady', 'grid'] as const;
export type RunId = (typeof RUN_IDS)[number];
export const TOUCH_SIZES = ['small', 'medium', 'large'] as const;
export interface Settings extends VoiceSettings {
  masterVolume: number; // volumes are 0 to 100
  effectsVolume: number;
  shake: boolean;
  reducedMotion: boolean; // also on when the system asks for it
  highContrast: boolean; // patterns on the battery
  touchSize: string; // one of TOUCH_SIZES
  keys: KeyMap;
}

export interface SaveData {
  version: 1;
  area: string; // level id, or '' when no story has been started
  furthest: string; // the last area unlocked on the map
  checkpoint: { area: string; x: number };
  charge: number;
  capacity: number;
  upgrades: {
    thruster: boolean;
    solar: boolean;
    scanner: boolean;
    heatCoil: boolean;
    syncLink: boolean;
    arm: boolean;
    booster: boolean;
    tuner: boolean;
    overload: boolean; // not a part, but learned like one
  };
  flags: {
    salvageCount: number;
    sharedDrone: boolean;
    sparkCharge: number; // units left in Spark's own battery
    overheated: boolean; // no Overload until he has rested at a charger
    damFixed: boolean;
    tookRadio: boolean;
    relayOn: boolean;
    pipCarried: boolean;
    rookState: string; // one of ROOK_STATES
    crewState: string; // one of CREW_STATES
    wardenMethod: string; // one of WARDEN_METHODS: how Kip got past it
    tookDelivery: boolean; // Rook's battery for Vesper (Act 4, not built yet)
    packageDelivered: boolean; // package 104, left with Pip
    seedling: boolean; // the gardener's
    truthFound: boolean; // the Aurora's manifest and Dr. Arceo's last log
    kipLog: string[]; // ids of the lines Kip has written about himself
    logsHeard: string[];
    resolved: string[]; // used object ids; choices also record the answer, as in "f1_offices.R1#strip"
  };
  task: string; // id in dialogue.ts
  run: string; // the hard run this story is, one of RUN_IDS, or ''
  runsWon: string[];
  endingsSeen: string[];
  endlessBest: number; // free runs
  dailyBest: number; // the best of all daily runs
  daily: { day: number; best: number }; // the last daily course played
  settings: Settings;
}

export function emptySave(): SaveData {
  return {
    version: 1,
    area: '',
    furthest: '',
    checkpoint: { area: '', x: 0 },
    charge: BATTERY.storyStart,
    capacity: BATTERY.startCapacity,
    upgrades: {
      thruster: false,
      solar: false,
      scanner: false,
      heatCoil: false,
      syncLink: false,
      arm: false,
      booster: false,
      tuner: false,
      overload: false,
    },
    flags: {
      salvageCount: 0,
      sharedDrone: false,
      sparkCharge: SCOUT.units,
      overheated: false,
      damFixed: false,
      tookRadio: false,
      relayOn: false,
      pipCarried: false,
      rookState: 'none',
      crewState: 'none',
      wardenMethod: 'none',
      tookDelivery: false,
      packageDelivered: false,
      seedling: false,
      truthFound: false,
      kipLog: [],
      logsHeard: [],
      resolved: [],
    },
    task: '',
    run: '',
    runsWon: [],
    endingsSeen: [],
    endlessBest: 0,
    dailyBest: 0,
    daily: { day: 0, best: 0 },
    settings: {
      masterVolume: 100,
      effectsVolume: 100,
      voiceVolume: 90,
      subtitles: true,
      systemVoice: true,
      shake: true,
      reducedMotion: false,
      highContrast: false,
      touchSize: 'medium',
      keys: defaultKeys(),
    },
  };
}

/** A fresh story that keeps what belongs to the player: endings found, the Endless bests and settings. */
export function newStorySave(old: SaveData, run = ''): SaveData {
  const { endingsSeen, runsWon, endlessBest, dailyBest, daily, settings } = old;
  return { ...emptySave(), run, endingsSeen, runsWon, endlessBest, dailyBest, daily, settings };
}

/** Reads saved JSON. Missing or damaged fields fall back to a new game's values. */
export function parseSave(json: string | null): SaveData {
  let raw: unknown = null;
  try {
    raw = JSON.parse(json ?? 'null');
  } catch {
    // Damaged save: start fresh.
  }
  const base = emptySave();
  if (!isRecord(raw) || raw.version !== 1) return base;
  const save = fill(base, raw);
  save.capacity = Math.max(BATTERY.startCapacity, save.capacity);
  if (save.charge <= 0) save.charge = BATTERY.rebootCharge;
  save.charge = Math.min(save.charge, save.capacity);
  const { settings } = save;
  for (const key of ['masterVolume', 'effectsVolume', 'voiceVolume'] as const) {
    settings[key] = Math.max(0, Math.min(100, settings[key]));
  }
  if (!(TOUCH_SIZES as readonly string[]).includes(settings.touchSize)) settings.touchSize = 'medium';
  if (!(ROOK_STATES as readonly string[]).includes(save.flags.rookState)) save.flags.rookState = 'none';
  if (!(CREW_STATES as readonly string[]).includes(save.flags.crewState)) save.flags.crewState = 'none';
  if (!(WARDEN_METHODS as readonly string[]).includes(save.flags.wardenMethod))
    save.flags.wardenMethod = 'none';
  if (!(RUN_IDS as readonly string[]).includes(save.run)) save.run = '';
  save.flags.sparkCharge = Math.max(0, Math.min(SCOUT.units, save.flags.sparkCharge));
  save.flags.logsHeard = save.flags.logsHeard.map((id) => (id === 'f2_arceo' ? 'VO_ARCEO_01' : id)); // old id
  return save;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Copies values from `raw` that have the same type as in `base`, field by field. */
function fill<T extends object>(base: T, raw: Record<string, unknown>): T {
  const out = { ...base } as Record<string, unknown>;
  for (const [key, fallback] of Object.entries(base)) {
    const value = raw[key];
    if (Array.isArray(fallback)) {
      if (Array.isArray(value)) out[key] = value.filter((v) => typeof v === 'string');
    } else if (isRecord(fallback)) {
      if (isRecord(value)) out[key] = fill(fallback, value);
    } else if (typeof value === typeof fallback && !(typeof value === 'number' && !Number.isFinite(value))) {
      out[key] = value;
    }
  }
  return out as T;
}

export function loadSave(): SaveData {
  try {
    const save = parseSave(localStorage.getItem(KEY));
    save.endlessBest = Math.max(save.endlessBest, Number(localStorage.getItem(OLD_BEST_KEY)) || 0);
    return save;
  } catch {
    return emptySave();
  }
}

export function writeSave(save: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Storage is unavailable: progress lasts for this visit only.
  }
}
