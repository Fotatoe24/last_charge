import { winRun } from '../systems/runs';
import type { Controls } from '../core/input';
import { FINALE, SIGNAL, STORY } from '../core/tuning';
import { createKip, type Kip } from '../entities/kip';
import { createSpark, type Spark } from '../entities/spark';
import { createVesper, type Vesper } from '../entities/vesper';
import type { Game } from '../game';
import { choicesSummary, ENDINGS, FINALE_TEXT, OWN_TASKS, type FinaleAction } from '../story/dialogue';
import { availableEndings, closingLines, SCENE_LINES, type EndingId } from '../story/endings';
import { COUNTED_LOGS } from '../story/voice';

type Who = 'kip' | 'vesper';

/**
 * The last scene. Every ending is a list of steps on a small stage. With the Sync link the player does
 * them; without it the robots do the same things by themselves.
 */
export interface Finale {
  id: EndingId;
  playable: boolean;
  steps: readonly Step[];
  step: number;
  t: number; // seconds into the current step
  stage: 'radio' | 'garden' | 'road';
  who: Who; // the robot the player controls
  kip: Kip;
  vesper: Vesper;
  kipPower: number; // 0 to 1
  vesperPower: number;
  carried: boolean; // Vesper holds Kip
  seeds: Who | 'none'; // who carries the tray
  seedling: boolean; // the gardener's, planted beside Vesper's seeds
  plants: number[]; // how far each planter has grown; -1 is dead
  bloom: number; // 0 to 1: the years going by
  rook: number | null; // its power, 0 to 1, when it is in the room
  snow: number; // 0 to 1: how far the snow has covered it
  spark: Spark | null;
  pingT: number | null; // seconds since the last ping
  cam: number;
  prompt: FinaleAction | null;
  settle: { who: Who; x: number } | null; // a robot taking the last half step to its place
  goal: number | null; // where the player should go
  leaving: number; // seconds of walking against the wall
  card: boolean; // the text card at the end
  cardT: number;
}

interface Step {
  seconds?: number;
  begin?(game: Game, f: Finale): void;
  /** `p` runs from 0 to 1 over the step. */
  update?(f: Finale, p: number, dt: number, game: Game): void;
  /** Walk there and press E. */
  goal?: { who: Who; at(f: Finale): number; action: FinaleAction; done(game: Game, f: Finale): void };
  tend?: boolean;
  /** The player may walk around, with or without the Sync link, and leave when they want. */
  green?: boolean;
  road?: boolean;
}

export const PLANTERS = { radio: [12], garden: [2.5, 5.5, 8.5, 11.5, 14.5, 17.5], road: [] } as const;
export const WINDOW = 17;
/** Where Rook sits down, by the window. */
export const CRADLE = 18.2;

const wait = (seconds: number, update?: Step['update'], begin?: Step['begin']): Step => ({
  seconds,
  update,
  begin,
});
const plant = (who: Who, dx: number, then?: Step['begin']): Step => ({
  goal: {
    who,
    at: () => PLANTERS.radio[0] + dx,
    action: 'plantSeed',
    done(game, f) {
      f.plants[0] = Math.max(0.02, f.plants[0]);
      f.seeds = 'none';
      game.emit('read');
      then?.(game, f);
    },
  },
});

/** The First Green: a sprout comes up through the soil, slowly enough to wait for. */
const green = (update?: Step['update']): Step => ({
  green: true,
  seconds: FINALE.green,
  begin(game, f) {
    startPing(game, f);
    game.say(FINALE_TEXT.green, 8);
  },
  update(f, p, dt, game) {
    f.plants[0] = 0.02 + FINALE.sprout * p;
    update?.(f, p, dt, game);
  },
});

const STEPS: Record<EndingId, readonly Step[]> = {
  calling: [
    wait(FINALE.give, (f, p) => {
      f.kipPower = 1 - p;
      f.vesperPower = 0.3 + 0.7 * p;
    }),
    {
      goal: {
        who: 'vesper',
        at: (f) => f.kip.x - 1.2,
        action: 'carryKip',
        done(game, f) {
          f.carried = true;
          game.emit('read');
        },
      },
    },
    {
      goal: {
        who: 'vesper',
        at: () => WINDOW - 1,
        action: 'setDown',
        done(game, f) {
          f.carried = false;
          f.kip.x = WINDOW + 0.4;
          f.kip.y = STORY.floorRow - f.kip.h;
          f.kip.face = 1;
          game.emit('land', 0.4);
        },
      },
    },
    plant('vesper', 1.4, (game) => game.voice.say(SCENE_LINES.calling)),
    green(),
    wait(FINALE.last, (f, p) => {
      f.plants[0] = Math.max(f.plants[0], 0.5 * p);
      f.bloom = p;
    }),
  ],
  garden: [
    wait(2),
    { tend: true },
    wait(
      FINALE.last,
      (f, p) => {
        f.kipPower = Math.min(f.kipPower, 1 - p);
        f.vesperPower = Math.min(f.vesperPower, 1 - p);
      },
      (game) => {
        game.voice.say(SCENE_LINES.garden);
        lastVoices(game);
      },
    ),
    wait(FINALE.last, (f, p) => {
      f.bloom = p;
      f.plants = f.plants.map((g) => Math.max(g, p));
    }),
  ],
  walk: [
    wait(1.5),
    {
      goal: {
        who: 'vesper',
        at: (f) => f.kip.x - 1.6,
        action: 'giveSeeds',
        done(game, f) {
          f.seeds = 'kip';
          game.emit('read');
          game.voice.say(SCENE_LINES.walk);
        },
      },
    },
    wait(FINALE.fade, (f, p) => (f.vesperPower = Math.min(f.vesperPower, 1 - p))),
    { seconds: FINALE.walk, road: true, begin: (game, f) => toRoad(game, f, 'kip') },
  ],
  trade: [
    wait(
      FINALE.trade,
      (f, p) => {
        f.rook = 1 - p;
        f.vesperPower = 0.3 + 0.7 * p;
      },
      (game) => {
        game.voice.say('VO_ROOK_TRADE');
        game.emit('charger');
      },
    ),
    wait(FINALE.give, undefined, (game) => {
      game.emit('shutdown');
      game.voice.say(SCENE_LINES.trade);
    }),
    plant('vesper', -2.6),
    plant('kip', 1.4),
    green((f, p) => (f.snow = p)),
  ],
  both: [
    wait(FINALE.give, (f, p) => (f.vesperPower = 0.3 + 0.7 * p)),
    plant('vesper', -2.6),
    plant('kip', 1.4, (game) => game.voice.say(SCENE_LINES.both)),
    green(),
    { seconds: FINALE.credits, road: true, begin: (game, f) => toRoad(game, f, 'kip') },
  ],
};

/** The walker that was left calling is still out there. And on Pip's chip there is one more message. */
function lastVoices(game: Game): void {
  if (!game.save.flags.tookRadio) game.voice.say('VO_SIGNAL_02');
  if (game.save.flags.pipCarried) game.voice.say('VO_NELL_04');
}
function startPing(game: Game, f: Finale): void {
  f.pingT = 0;
  game.emit('ping');
  lastVoices(game);
}
function toRoad(game: Game, f: Finale, who: Who): void {
  f.stage = 'road';
  f.settle = null;
  f.who = who;
  f.plants = [];
  game.fade = 1;
  f.kip.x = FINALE.roadStart;
  f.kip.face = -1;
  f.vesper.x = FINALE.roadStart + 2.2;
  f.vesper.face = -1;
  f.cam = FINALE.roadStart - 9;
  if (f.id === 'walk') f.spark = game.save.flags.sharedDrone ? createSpark(f.kip) : null;
  if (f.id === 'walk') startPing(game, f); // in the other ending it has been calling since the radio room
}

export function startFinale(game: Game, id: EndingId): void {
  if (!availableEndings(game.save).includes(id)) return;
  const garden = id === 'garden';
  const kip = createKip(garden ? 4 : 7.5, STORY.floorRow, 100, 100);
  kip.ground = true;
  kip.face = garden ? 1 : -1;
  game.voice.stop();
  game.msg.t = game.note.t = 0;
  game.kipLog.clear();
  if (id === 'calling') {
    game.kipLog.add('keepCalling');
    game.kipLog.add('byKip');
  }
  game.fade = 1;
  game.mode = 'finale';
  game.finale = {
    id,
    playable: game.save.upgrades.syncLink,
    steps: STEPS[id],
    step: 0,
    t: 0,
    stage: garden ? 'garden' : 'radio',
    who: garden ? 'kip' : 'vesper',
    kip,
    vesper: createVesper(garden ? 16 : 4.6, STORY.floorRow),
    kipPower: 1,
    vesperPower: garden ? 1 : 0.3,
    carried: false,
    seeds: 'vesper',
    seedling: game.save.flags.seedling,
    plants: PLANTERS[garden ? 'garden' : 'radio'].map(() => -1),
    bloom: 0,
    rook: game.save.flags.rookState === 'freed' ? 1 : null,
    snow: 0,
    spark: null,
    pingT: null,
    cam: 0,
    prompt: null,
    settle: null,
    goal: null,
    leaving: 0,
    card: false,
    cardT: 0,
  };
  for (const line of [
    SCENE_LINES[id],
    'VO_ROOK_TRADE',
    'VO_SIGNAL_02',
    'VO_NELL_04',
    ...closingLines(id, game.save),
  ] as const) {
    game.voice.preload(line);
  }
  openFirst(game, game.finale);
  if (game.finale.playable) game.say(FINALE_TEXT.start[id], 7);
}

/** True when Tab does something, so touch screens can show the button. */
export function canSwap(f: Finale): boolean {
  const step = f.steps[f.step];
  if (f.card) return false;
  if (step?.green) return f.id !== 'calling'; // Kip's light is out there
  return f.playable && !!(step?.tend || (step?.road && f.id === 'both'));
}

export function updateFinale(game: Game, f: Finale, dt: number): void {
  const { controls, voice } = game;
  if (f.card) return updateCard(game, f, dt);
  const step = f.steps[f.step];
  f.t += dt;
  f.prompt = null;
  f.goal = null;
  f.kip.vx = f.vesper.vx = 0;
  if (f.pingT !== null) {
    f.pingT += dt;
    if (f.pingT > SIGNAL.repeatEvery) {
      f.pingT = 0;
      game.emit('pingFaint');
    }
  }
  if (canSwap(f) && controls.pressed('swap')) {
    f.who = f.who === 'kip' ? 'vesper' : 'kip';
    game.emit('scanOn');
  }

  if (step.goal) updateGoal(game, f, step.goal, dt);
  else if (step.tend) updateTending(game, f, dt);
  else {
    const p = Math.min(1, f.t / step.seconds!);
    step.update?.(f, p, dt, game);
    if (step.green && stroll(game, f, dt)) return next(game, f);
    if (f.settle) settle(f, f.settle, dt);
    if (step.road) updateRoad(game, f, dt);
    // A line that is still being spoken is never cut off.
    if (p >= 1 && !voice.speaking) next(game, f);
  }

  f.kip.slump = 1 - f.kipPower;
  f.kip.charge = f.kipPower * f.kip.cap;
  if (f.carried) {
    f.kip.x = f.vesper.x + f.vesper.w / 2 - f.kip.w / 2 + f.vesper.face * 0.75;
    f.kip.y = f.vesper.y + 0.55;
    f.kip.face = f.vesper.face;
  }
  f.kip.ground = !f.carried;
}

/** So that no one stands in front of the plant. */
function settle(f: Finale, { who, x }: { who: Who; x: number }, dt: number): void {
  const body = who === 'kip' ? f.kip : f.vesper;
  const step = FINALE.vesperSpeed * 0.5 * dt;
  body.x += Math.max(-step, Math.min(step, x - body.x));
}

function next(game: Game, f: Finale): void {
  f.step++;
  f.t = 0;
  const step = f.steps[f.step];
  if (step) step.begin?.(game, f);
  else showCard(game, f);
}

/** Starting the plug-in step is up to the scene, because no step comes before it. */
const openFirst = (game: Game, f: Finale) => f.steps[0].begin?.(game, f);

/** Moves a robot along the stage. */
function walk(game: Game, f: Finale, who: Who, dir: number, dt: number): void {
  const body = who === 'kip' ? f.kip : f.vesper;
  if (dir === 0) return;
  const speed = who === 'kip' ? FINALE.kipSpeed : FINALE.vesperSpeed;
  const stride = Math.floor(body.walkT);
  body.face = dir > 0 ? 1 : -1;
  body.vx = dir * speed;
  body.x += body.vx * dt;
  if (f.stage !== 'road') body.x = Math.max(0.5, Math.min(FINALE.stageWidth - body.w - 0.5, body.x));
  body.walkT += speed * dt * (who === 'kip' ? 0.9 : 1);
  if (Math.floor(body.walkT) !== stride) game.emit(who === 'kip' ? 'step' : 'land', 0.25);
}

/** The player walks around as they like. True once they walk out of the room. */
function stroll(game: Game, f: Finale, dt: number): boolean {
  const dir = direction(game.controls);
  const body = f.who === 'kip' ? f.kip : f.vesper;
  if (dir !== 0 && f.settle?.who === f.who) f.settle = null;
  const before = body.x;
  walk(game, f, f.who, dir, dt);
  f.leaving = dir !== 0 && body.x === before ? f.leaving + dt : 0;
  return f.leaving > FINALE.leaveAfter;
}

const direction = (c: Controls) => Number(c.held('right')) - Number(c.held('left'));
const towards = (from: number, to: number) => (Math.abs(to - from) < 0.08 ? 0 : Math.sign(to - from));

function updateGoal(game: Game, f: Finale, goal: NonNullable<Step['goal']>, dt: number): void {
  const body = goal.who === 'kip' ? f.kip : f.vesper;
  const x = goal.at(f);
  f.who = goal.who;
  f.goal = x + body.w / 2;
  const near = Math.abs(body.x - x) < FINALE.reach;
  if (f.playable) {
    walk(game, f, goal.who, direction(game.controls), dt);
    if (near) f.prompt = goal.action;
    if (!near || !game.controls.pressed('act')) return;
  } else {
    const dir = towards(body.x, x);
    walk(game, f, goal.who, dir, dt);
    if (dir !== 0) f.t = 0;
    if (f.t < FINALE.pause) return;
  }
  // Face the thing being handled.
  const at = goal.action === 'plantSeed' ? PLANTERS.radio[0] : f.kip.x;
  if (body !== f.kip || goal.action === 'plantSeed') body.face = at > body.x ? 1 : -1;
  goal.done(game, f);
  if (goal.action === 'plantSeed') f.settle = { who: goal.who, x };
  next(game, f);
}

/** The garden: both robots water the planters until the power fades. */
function updateTending(game: Game, f: Finale, dt: number): void {
  const power = 1 - f.t / FINALE.tend;
  f.kipPower = f.vesperPower = Math.max(FINALE.tendLeast, power);
  const rows = PLANTERS.garden;
  const free = (i: number) => f.plants[i] < 0;
  const planted = !f.plants.some((g) => g < 0);
  // Everything is planted: until the power fades there is nothing left to do but watch it grow.
  if (planted && stroll(game, f, dt)) return next(game, f);
  for (const who of planted ? [] : (['kip', 'vesper'] as const)) {
    const body = who === 'kip' ? f.kip : f.vesper;
    const middle = body.x + body.w / 2;
    const steered = f.playable && f.who === who;
    if (steered) {
      const at = rows.findIndex((x, i) => free(i) && Math.abs(middle - x) < FINALE.reach);
      walk(game, f, who, direction(game.controls), dt);
      if (at < 0) continue;
      f.prompt = 'tend';
      if (game.controls.pressed('act')) tendPlanter(game, f, at);
      continue;
    }
    if (f.playable) continue; // the other robot waits for its turn
    const order = who === 'kip' ? [0, 1, 2] : [5, 4, 3];
    const target = order.find(free);
    if (target === undefined) continue;
    const dir = towards(middle, rows[target]);
    walk(game, f, who, dir, dt);
    if (dir === 0) tendPlanter(game, f, target);
  }
  f.plants = f.plants.map((g) => (g < 0 ? g : Math.min(FINALE.seedling, g + dt * 0.1)));
  if (!planted && !f.plants.some((g) => g < 0)) game.say(FINALE_TEXT.green, 6);
  if (power <= FINALE.tendLeast) next(game, f);
}
function tendPlanter(game: Game, f: Finale, i: number): void {
  f.plants[i] = 0.02;
  game.emit('read');
}

function updateRoad(game: Game, f: Finale, dt: number): void {
  const together = f.id === 'both';
  if (together && f.playable) {
    const other: Who = f.who === 'kip' ? 'vesper' : 'kip';
    walk(game, f, f.who, direction(game.controls), dt);
    const lead = f.who === 'kip' ? f.kip.x : f.vesper.x;
    const behind = f.who === 'kip' ? f.vesper.x : f.kip.x;
    if (Math.abs(behind - lead) > 2.2) walk(game, f, other, Math.sign(lead - behind), dt);
  } else {
    walk(game, f, 'kip', -1, dt);
    if (together) f.vesper.x = f.kip.x + 2.2;
    if (together) f.vesper.walkT = f.kip.walkT;
    if (together) f.vesper.vx = f.kip.vx;
  }
  const lead = together && f.who === 'vesper' ? f.vesper.x : f.kip.x;
  f.cam += (lead - 11 - f.cam) * Math.min(1, dt * 3);
  if (f.spark) {
    f.spark.x += (f.kip.x - 2.2 - f.spark.x) * Math.min(1, dt * 2.5);
    f.spark.y = f.kip.y - 0.9 + Math.sin(game.time * 2.6) * 0.15;
    f.spark.look = -1;
  }
}

/** The card counts as reaching the ending, also when the scene was skipped. */
function showCard(game: Game, f: Finale): void {
  const { save, voice } = game;
  f.card = true;
  f.cardT = 0;
  f.prompt = null;
  f.goal = null;
  if (!save.endingsSeen.includes(f.id)) save.endingsSeen.push(f.id);
  winRun(save);
  game.persist();
  voice.stop();
  for (const id of closingLines(f.id, save)) voice.say(id);
}

function updateCard(game: Game, f: Finale, dt: number): void {
  const { voice, controls } = game;
  if (voice.speaking) {
    if (!controls.pressed('act')) return;
    voice.skip();
    if (voice.speaking) return;
  }
  if (f.cardT === 0 && f.id === 'walk') voice.say('SYS_TASK_SOMEONE');
  const skipped = f.cardT > SIGNAL.skipAfter && controls.pressed('act');
  f.cardT += dt;
  if (skipped || f.cardT >= (OWN_TASKS[f.id] ? FINALE.ownTask : FINALE.cardEnd)) finish(game, f);
}

function finish(game: Game, f: Finale): void {
  game.voice.stop();
  game.end({
    kind: 'finale',
    title: ENDINGS[f.id].title,
    text: choicesSummary(
      { ...game.save.flags, logsHeard: COUNTED_LOGS.filter((l) => game.save.flags.logsHeard.includes(l)) },
      COUNTED_LOGS.length,
    ),
  });
}

/** Esc: from the scene to the card, and from the card to the credits. */
export function skipFinale(game: Game, f: Finale): void {
  if (f.card) finish(game, f);
  else showCard(game, f);
}
