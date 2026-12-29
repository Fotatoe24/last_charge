import { BATTERY, EFFECTS, MEMORY, REACH } from '../core/tuning';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { near, resolve, showPrompt } from '../modes/story';
import { TEXT } from '../story/dialogue';
import { charge } from './battery';
import { keepsHandsClean } from './runs';
import { think } from './kiplog';

/** Kip finds his old crew, and the part of his memory that was wiped. He stands still and uses no power. */
export interface Memory {
  t: number;
  crew: Obj;
}

const isRemembered = (game: Game, crew: Obj) => game.save.flags.resolved.includes(crew.id);

export function updateCrew(game: Game, crew: Obj): void {
  if (crew.done || !near(game, crew, REACH.robot)) return;
  if (isRemembered(game, crew)) return crewChoice(game, crew);
  if (!game.kip.ground) return;
  game.kip.face = crew.x > game.kip.x ? 1 : -1;
  game.msg.t = 0;
  game.visit.memory = { t: 0, crew };
}

export function updateMemory(game: Game, memory: Memory, dt: number): void {
  const before = memory.t;
  memory.t += dt;
  const at = (moment: number) => before < moment && memory.t >= moment;
  const { controls } = game;
  if (memory.t > MEMORY.skipAfter && (controls.pressed('jump') || controls.pressed('act')))
    memory.t = Math.max(memory.t, MEMORY.length);
  if (at(MEMORY.found)) think(game, 'crewFound');
  if (at(MEMORY.back)) {
    think(game, 'memoryRestored');
    game.emit('chirpHappy');
    game.say(TEXT.crew_order, MEMORY.length - MEMORY.back + 2);
  }
  if (at(MEMORY.status)) think(game, 'crewStatus');
  if (memory.t < MEMORY.length) return;
  game.visit.memory = null;
  resolve(game, memory.crew); // remembered; the choice is still open
}

/** 0 to 1: how much of the old day shows through. */
export function memoryGlow({ t }: Memory): number {
  const rise = (t - MEMORY.back) / EFFECTS.memoryFade;
  const fall = (MEMORY.length - t) / EFFECTS.memoryFade;
  return Math.max(0, Math.min(1, rise, fall));
}

function crewChoice(game: Game, crew: Obj): void {
  const { kip, save, controls } = game;
  showPrompt(game, crew, 'crew');
  if (controls.pressed('act')) {
    if (keepsHandsClean(game)) return;
    crew.done = crew.stripped = true;
    save.flags.salvageCount += BATTERY.crewSize;
    save.flags.crewState = 'stripped';
    charge(kip, BATTERY.crewCharge);
    game.emit('strip');
    game.say(TEXT.crew_strip, 5);
    think(game, 'crewUsable');
    resolve(game, crew, 'strip');
  } else if (controls.pressed('alt')) {
    crew.done = true;
    save.flags.crewState = 'tags';
    game.emit('read');
    game.say(TEXT.crew_tags, 6);
    think(game, 'crewNames');
    resolve(game, crew, 'tags');
  }
}
