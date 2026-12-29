import { EFFECTS, LAST_LIGHT, REACH, REPLY, ROOK, VESPER, VOICE } from '../core/tuning';
import type { Kip } from '../entities/kip';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { near, resolve, setTask, showPrompt } from '../modes/story';
import { TEXT, type TextId } from '../story/dialogue';
import { type VoiceId } from '../story/voice';
import { drainSparing } from './battery';
import { think } from './kiplog';
import { isFaltering, partsDelivered, toldId, TRIPS, tripToTell, type Trip } from './trips';
import { greetingFor, hasStormed, hasTalked, isPowered, STORMED } from './station';

/** The four things Kip can say, in the order of the wheel. */
export const REPLIES = ['yes', 'no', 'question', 'heart'] as const;
export type Reply = (typeof REPLIES)[number];

/** A spoken line, a moment without words, or a question that waits for Kip's light. */
export type TalkStep = { say: VoiceId } | { show: TextId } | { ask: true };

/** A conversation in the radio room. Kip cannot move and uses no power, except for what he gives away. */
export interface Talk {
  t: number;
  lineT: number;
  next: number;
  steps: TalkStep[];
  pick: number; // which reply the wheel points at
  vesper: Obj;
  end(): void;
}

const say = (id: VoiceId): TalkStep => ({ say: id });
const show = (id: TextId): TalkStep => ({ show: id });
const ASK: TalkStep = { ask: true };

const stepNow = (talk: Talk): TalkStep | undefined => talk.steps[talk.next - 1];
export const isAsking = (talk: Talk | null): talk is Talk => !!talk && 'ask' in (stepNow(talk) ?? {});
export function lineNow(talk: Talk | null): VoiceId | null {
  const step = talk && stepNow(talk);
  return step && 'say' in step ? step.say : null;
}

/** True once Kip has shared his charge. */
export const hasWarmth = ({ steps, next }: Talk): boolean =>
  steps.slice(0, next).some((s) => 'show' in s && (s.show === 'reply_warmth' || s.show === 'falter_share'));

function begin(game: Game, vesper: Obj, steps: TalkStep[], end: () => void): void {
  game.voice.stop();
  game.msg.t = game.note.t = 0;
  game.kip.face = vesper.x > game.kip.x ? 1 : -1;
  for (const s of steps) if ('say' in s) game.voice.preload(s.say);
  game.visit.talk = { t: 0, lineT: 0, next: 0, steps, pick: 0, vesper, end };
}

/** The first meeting. Kip's light says nothing Vesper can read yet; the warmth he shares does. */
export function startMeeting(game: Game, vesper: Obj): void {
  const { pipCarried, relayOn, seedling, crewState, sharedDrone } = game.save.flags;
  game.voice.preload('VO_VESPER_TALK_01');
  game.voice.preload('VO_VESPER_TALK_02');
  const steps = [
    say(greetingFor(game.save)),
    ...(sharedDrone ? [show('reply_spark')] : []),
    ASK,
    ASK,
    show('reply_warmth'),
    say('VO_VESPER_THANKS'),
    say('VO_VESPER_ORDER'),
    say('VO_ARCEO_03'),
    ...(pipCarried ? [say('VO_VESPER_PIP')] : []),
    ...(relayOn ? [say('VO_VESPER_RELAY')] : []),
    ...(crewState === 'tags' ? [show('crew_signal')] : []),
    ...(seedling ? [say('VO_VESPER_SEEDLING')] : []),
    say('VO_VESPER_SEEDS'),
    ASK,
  ];
  begin(game, vesper, steps, () => {
    vesper.done = true;
    think(game, 'vesperFound', 'notAlone');
    setTask(game, 'keepVesper');
    game.say(TEXT.station_hub, 7);
    resolve(game, vesper);
  });
}

/** Kip shows what he has brought back. Every time, Vesper understands him a little better. */
function tellSteps(game: Game, trip: Trip): TalkStep[] {
  const last = partsDelivered(game.save) === TRIPS.length && !left(game, trip);
  const save = game.save;
  const knocks =
    save.flags.rookState === 'freed' && partsDelivered(save) === ROOK.knocks && !left(game, trip);
  return [
    // Its last 1% is gone. It takes some of Kip's to go on talking.
    ...(last ? [show('falter'), show('falter_share')] : []),
    show(`tell_${trip}`),
    ...(trip === 'basement' ? [say('VO_VESPER_BASEMENT')] : []),
    ASK,
    ...(knocks ? [show('rook_knocks')] : []),
    ...(last ? [show('parts_ready'), say('VO_VESPER_STORM')] : []),
  ];
}
/** True if there is another part to show after this one. */
const left = ({ save }: Game, trip: Trip): boolean =>
  TRIPS.some((t) => t !== trip && !save.flags.resolved.includes(toldId(t)));

/** Until the storm, and while the generator is still out, Kip can always try again. */
export function updateReplies(game: Game, vesper: Obj): void {
  if (!hasTalked(game.save) || isPowered(game.save) || !near(game, vesper, REACH.vesper)) return;
  const trip = tripToTell(game.save);
  const last = isFaltering(game.save);
  if (trip) {
    game.voice.preload('VO_VESPER_TALK_03');
    game.voice.preload('VO_VESPER_TALK_04');
    return begin(game, vesper, tellSteps(game, trip), () => {
      game.save.flags.resolved.push(toldId(trip));
      if (last) stormBroke(game);
      game.persist();
    });
  }
  showPrompt(game, vesper, 'reply');
  if (game.controls.pressed('act')) begin(game, vesper, [ASK], () => {});
}

function stormBroke(game: Game): void {
  const { resolved } = game.save.flags;
  if (!resolved.includes(STORMED)) resolved.push(STORMED);
  game.say(TEXT.storm_broke, 7);
}

/** For saves in which Vesper had already seen all three parts: the storm breaks at the hall door instead. */
export function breakStorm(game: Game): boolean {
  const vesper = game.objs.find((o) => o.kind === 'vesper');
  if (!vesper || !hasTalked(game.save) || hasStormed(game.save)) return false;
  if (partsDelivered(game.save) < TRIPS.length) return false;
  begin(game, vesper, [say('VO_VESPER_STORM')], () => {
    stormBroke(game);
    game.persist();
  });
  return true;
}

export function updateTalk(game: Game, talk: Talk, dt: number): void {
  const { controls, voice, kip } = game;
  talk.t += dt;
  talk.lineT += dt;
  const pressed = controls.pressed('act') || controls.pressed('jump');
  kip.symbol = null;
  if (voice.speaking) {
    if (pressed && talk.lineT > VOICE.skipAfter) voice.skip();
    showSent(kip, talk);
    return;
  }
  const step = stepNow(talk);
  if (step && 'ask' in step) return chooseReply(game, talk);
  if (step && 'show' in step) {
    const skipped = pressed && talk.lineT > VOICE.skipAfter;
    showSent(kip, talk);
    if (talk.lineT < REPLY.showTime && !skipped) return;
    game.msg.t = 0;
  }
  if (talk.next >= talk.steps.length) {
    game.visit.talk = null;
    talk.end();
    return;
  }
  talk.next++;
  talk.lineT = 0;
  enterStep(game, stepNow(talk)!);
}

/** The symbol Kip has just sent stays on his face for a moment. */
function showSent(kip: Kip, talk: Talk): void {
  const before = talk.steps[talk.next - 2];
  if (before && 'ask' in before) kip.symbol = REPLIES[talk.pick];
}

function enterStep(game: Game, step: TalkStep): void {
  const { voice, kip, save } = game;
  if ('ask' in step) return;
  if ('show' in step) {
    game.say(TEXT[step.show], REPLY.showTime);
    if (step.show === 'reply_spark') game.emit('chirpHappy');
    if (step.show === 'crew_signal') game.emit('ping');
    if (step.show === 'rook_knocks') {
      game.emit('land');
      game.fx.bump(EFFECTS.shakeLand);
    }
    if (step.show === 'falter') game.emit('crackle');
    if (step.show !== 'reply_warmth' && step.show !== 'falter_share') return;
    drainSparing(kip, VESPER.share);
    game.emit('charger');
    return;
  }
  voice.say(step.say);
  if (step.say === 'VO_ARCEO_03') {
    if (!save.flags.logsHeard.includes(step.say)) save.flags.logsHeard.push(step.say);
  } else if (step.say === 'VO_VESPER_SEEDS') {
    game.emit('open');
  } else if (step.say === 'VO_VESPER_STORM') {
    game.emit('shutdown');
    game.fx.bump(EFFECTS.shakeFall);
  }
}

function chooseReply(game: Game, talk: Talk): void {
  const { controls, kip } = game;
  const turn = Number(controls.pressed('right')) - Number(controls.pressed('left'));
  if (turn) {
    talk.pick = (talk.pick + turn + REPLIES.length) % REPLIES.length;
    game.emit('menuMove');
  }
  kip.symbol = REPLIES[talk.pick];
  if (!controls.pressed('act') || talk.lineT < REPLY.settle) return;
  game.emit('menuPick');
  talk.steps.splice(talk.next, 0, misreading(game, REPLIES[talk.pick]));
  talk.next++;
  talk.lineT = 0;
  enterStep(game, stepNow(talk)!);
}

/** What Vesper makes of it. It speaks up the first time; after that it only looks. In Act 4 it starts to learn. */
function misreading(game: Game, reply: Reply): TalkStep {
  const learning = partsDelivered(game.save) > 0;
  const lines: Partial<Record<Reply, VoiceId>> = learning
    ? { yes: 'VO_VESPER_TALK_03', heart: 'VO_VESPER_TALK_04' }
    : { yes: 'VO_VESPER_TALK_01', question: 'VO_VESPER_TALK_02' };
  const line = lines[reply];
  const { resolved } = game.save.flags;
  if (line && !resolved.includes(`said.${line}`)) {
    resolved.push(`said.${line}`);
    return say(line);
  }
  return show(learning ? `learned_${reply}` : `reply_${reply}`);
}

/**
 * The Last Light: Kip steps into the radio room, everything else goes dark and quiet,
 * and one visor is still on. It lifts once Vesper has a little of his warmth.
 */
export function updateLastLight(game: Game, dt: number): void {
  const { visit, kip, save } = game;
  if (save.area !== 'station') return;
  const vesper = game.objs.find((o) => o.kind === 'vesper');
  if (!vesper) return;
  const { talk } = visit;
  const warmed = !!talk && hasWarmth(talk);
  const on = !hasTalked(save) && !warmed && kip.x > vesper.x - LAST_LIGHT.from;
  const step = dt / LAST_LIGHT.fade;
  visit.lastLight = Math.max(0, Math.min(1, visit.lastLight + (on ? step : -step)));
  if (!on || talk) return;
  visit.pingT -= dt;
  if (visit.pingT > 0) return;
  visit.pingT = LAST_LIGHT.pingEvery;
  game.emit('ping'); // close by, and clear for the first time
}
