import { BATTERY, DRAIN, REACH, STORY, VIEW } from '../core/tuning';
import type { Game } from '../game';
import { createKip } from '../entities/kip';
import { spawnObject, type Obj } from '../entities/objects';
import { ACT1, buildGrid } from '../levels/act1';
import { AREA_NAMES, leaveWarning, PROMPTS, SCREENS, TASKS, TEXT, type ChoiceId } from '../story/dialogue';
import { charge, drain, fraction } from '../systems/battery';
import { makeDeco } from '../world/deco';

/** What carries over from room to room during a story run. */
export interface StoryState {
  level: number;
  cap: number;
  salvage: number;
  logs: number;
  cleaned: boolean;
  choices: ChoiceId[];
  checkpoint: number;
  levelTime: number;
  deadT: number;
}

export function newStory(): StoryState {
  return {
    level: 0,
    cap: BATTERY.startCapacity,
    salvage: 0,
    logs: 0,
    cleaned: false,
    choices: [],
    checkpoint: 0,
    levelTime: 0,
    deadT: 0,
  };
}

export function enterLevel(game: Game, level: number, startCharge: number): void {
  const L = ACT1[level];
  const grid = buildGrid(L);
  game.world = {
    width: L.width,
    theme: L.theme,
    dark: !!L.dark,
    outdoor: !!L.outdoor,
    deco: makeDeco(L.theme, L.width, 7 + level),
    get: (x, y) => (x >= L.width ? '#' : grid[y][x]),
  };
  game.objs = L.objects.map(spawnObject);
  game.kip = createKip(L.start, STORY.floorRow, startCharge, game.story.cap);
  game.story.level = level;
  game.story.checkpoint = L.start;
  game.story.levelTime = 0;
  game.story.deadT = 0;
  game.task = L.task;
  game.cam = 0;
  game.fade = 1;
  game.mode = 'story';
  game.say(TEXT[L.intro], 5.5);
}

export function reboot(game: Game): void {
  const { level, checkpoint } = game.story;
  enterLevel(game, level, BATTERY.rebootCharge);
  game.story.checkpoint = checkpoint;
  game.kip.x = checkpoint;
}

export function updateStory(game: Game, dt: number): void {
  const { kip, story } = game;

  const before = story.levelTime;
  story.levelTime += dt;
  const hint = ACT1[story.level].hint;
  if (hint && before < STORY.hintDelay && story.levelTime >= STORY.hintDelay) game.say(TEXT[hint], 6);

  if (kip.y > VIEW.rows + STORY.fallMargin) {
    drain(kip, DRAIN.fall);
    kip.x = story.checkpoint;
    kip.y = STORY.floorRow - kip.h;
    kip.vx = kip.vy = 0;
    game.say(TEXT.fell, 3);
  }

  kip.prompt = null;
  for (const o of game.objs) {
    interact(game, o, dt);
    if (game.kip !== kip || game.mode !== 'story') return; // left the room
  }

  if (kip.charge <= 0) {
    kip.dead = true;
    story.deadT += dt;
    if (story.deadT >= STORY.shutdownDelay) {
      game.end({
        kind: 'shutdown',
        title: SCREENS.shutdownTitle,
        text: SCREENS.shutdownText(AREA_NAMES[game.world.theme]),
      });
    }
  }
}

function near(game: Game, o: Obj, reach: number): boolean {
  return Math.abs(game.kip.x + game.kip.w / 2 - (o.x + 0.5)) < reach;
}

function interact(game: Game, o: Obj, dt: number): void {
  const { kip, story, controls } = game;
  const act = controls.pressed('act');

  switch (o.kind) {
    case 'charger':
      if (near(game, o, REACH.charger)) {
        if (!o.done) {
          o.done = true;
          story.checkpoint = o.x;
          charge(kip, BATTERY.chargerBonus);
          game.say(TEXT.charger, 4);
          if (story.level === 0) game.task = TASKS.climbStairs;
        }
        charge(kip, BATTERY.chargerRate * dt);
        o.wasNear = true;
      } else if (o.wasNear) {
        o.wasNear = false;
        const pct = fraction(kip);
        if (pct < BATTERY.leaveWarning) game.say(leaveWarning(Math.round(pct * 100)), 4.5);
      }
      break;

    case 'note':
    case 'log':
      if (near(game, o, REACH.use)) {
        kip.prompt = PROMPTS.read;
        if (act) game.say(TEXT[o.text], 6);
      }
      break;

    case 'terminal':
      if (!o.done && near(game, o, REACH.use)) {
        kip.prompt = PROMPTS.play;
        if (act && kip.charge > DRAIN.voiceLog) {
          o.done = true;
          drain(kip, DRAIN.voiceLog);
          story.logs++;
          game.say(TEXT[o.text], 7);
        }
      }
      break;

    case 'sealed':
      if (!o.done && near(game, o, REACH.sealed)) {
        o.done = true;
        game.say(TEXT.f3_sealed, 5);
      }
      break;

    case 'cleaner':
    case 'crew':
      if (!o.done && near(game, o, REACH.robot)) robotChoice(game, o, o.kind);
      break;

    case 'panel':
      if (!story.cleaned && near(game, o, REACH.panel)) {
        kip.prompt = PROMPTS.clean;
        if (controls.held('act')) {
          kip.holdE += dt;
          if (kip.holdE > STORY.panelHold) {
            story.cleaned = true;
            o.done = true;
            o.pingT = 0;
            game.task = TASKS.findSource;
            game.say(TEXT.panel_clean, 8);
            game.hooks.ping?.();
          }
        } else {
          kip.holdE = Math.max(0, kip.holdE - dt * STORY.panelDecay);
        }
      }
      if (o.pingT !== null) o.pingT += dt;
      break;

    case 'exit': {
      const edge = o.x + REACH.exit;
      if (kip.x + kip.w <= edge) break;
      if (o.style !== 'escape') {
        enterLevel(game, story.level + 1, kip.charge);
      } else if (story.cleaned) {
        game.end({
          kind: 'act',
          title: SCREENS.actTitle,
          text: SCREENS.actText(story.choices, story.logs),
        });
      } else {
        if (game.msg.t <= 0) game.say(TEXT.panel_dirty, 2.5);
        kip.x = edge - kip.w;
        kip.vx = 0;
      }
      break;
    }
  }
}

function robotChoice(game: Game, o: Obj, who: 'cleaner' | 'crew'): void {
  const { kip, story, controls } = game;
  kip.prompt = PROMPTS.strip;
  if (controls.pressed('act')) {
    o.done = o.stripped = true;
    story.salvage++;
    if (who === 'cleaner') {
      story.cap += BATTERY.cleanerCapacity;
      kip.cap = story.cap;
      charge(kip, BATTERY.cleanerCharge);
    } else {
      charge(kip, BATTERY.crewCharge);
    }
    story.choices.push(`${who}_strip`);
    game.say(TEXT[`${who}_strip`], who === 'cleaner' ? 5 : 4);
  } else if (controls.pressed('alt')) {
    o.done = true;
    story.choices.push(`${who}_leave`);
    game.say(TEXT[`${who}_leave`], 4);
  }
}
