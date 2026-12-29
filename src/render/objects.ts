import { MEMORY, SIGNAL } from '../core/tuning';
import type { Kip } from '../entities/kip';
import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import type { EndlessState } from '../modes/endless';
import { isHidden } from '../modes/story';
import { LABELS } from '../story/dialogue';
import { memoryGlow, type Memory } from '../systems/memory';
import { OVERLOAD, VALVE } from '../core/tuning';
import { boardOf } from '../world/power';
import { drawBoardBox, drawMirror, drawSocket, drawSwitchgear, drawValve } from './puzzles';
import { drawCell } from './cell';
import { drawDeliveryShop, drawHospitalDoor, drawRoadSign, drawStuckSpark } from './downtown';
import { drawGate, drawInspector, drawTurbine, drawVent } from './dam';
import { drawChalk } from './chalk';
import { drawBirthday, drawCableCar, drawCampSign, drawHome, drawPip, drawTent } from './halden';
import { drawDepot, drawRobotRow, drawRook, drawShaftExit } from './metro';
import { drawAnchor, drawBooster, drawRelay, drawWarningSign } from './relay';
import { drawGasStation, drawHouse, drawRadioCar, drawUtilityRobot } from './highway';
import { drawRadio, drawSupplyCrate, drawWalker, drawWokenEyes } from './pass';
import { drawKip } from './kip';
import { drawBeds, drawGreenhouse, drawStationObject } from './station';
import { drawOffice, drawShells, drawYardObject, drawYardSign } from './scrapyard';
import { areTripsOpen, isDelivered, tripOf, type Trip } from '../systems/trips';
import { drawPart, drawStationDish, drawTripDoor } from './trips';
import { drawDisplay, drawQuarantineSign } from './warden';
import { drawSwitch, drawZaps } from './spark';
import { drawShelter } from './shelter';
import { drawPackage, drawPhotoCar, drawRollCall, drawWorker } from './workers';
import { H, label, P, rr, sx, tileColors, TS, W, type Ctx, type View } from './draw';

const ROAD_SIGNS: ReadonlySet<string> = new Set([
  'metro',
  'road',
  'yardRoad',
  'damRoad',
  'relayRoad',
  'haldenRoad',
  'passRoad',
  'stationRoad',
]);

export function drawObjects(v: View, game: Game): void {
  const { ctx } = v;
  const { kip } = game;
  for (const o of game.objs) {
    const x = sx(v, o.x);
    // The Warden's rail is longer than the screen.
    if ((x < -300 || x > W + 300) && o.kind !== 'warden') continue;
    if (isHidden(game, o)) continue;
    const g = o.floor * TS;
    if (o.look === 'gasStation') drawGasStation(ctx, x, g);
    if (o.kind === 'shelter') drawShelter(v, game, o);
    if (o.kind === 'charger') {
      drawCharger(v, o.x, o.floor, !o.wet && !o.unpowered);
      if (o.unpowered) label(ctx, LABELS.noPower, x + 0.5 * TS, g - 2.8 * TS);
      if (o.wet) {
        drawZaps(v, o.x + 0.5, o.floor - 1.7);
        label(ctx, LABELS.wet, x + 0.5 * TS, g - 2.8 * TS);
      }
    }
    if (o.kind === 'cell' && !o.done) drawCell(v, o.x + 0.5, o.floor - 0.8);
    if (o.kind === 'spark') drawStuckSpark(v, o);
    if (o.kind === 'switch') drawSwitch(ctx, x, g, o.done);
    if (o.kind === 'upgrade') {
      if (o.upgrade === 'booster') drawBooster(v, o);
      else if (o.upgrade === 'tuner') drawOffice(v, o);
      else if (o.upgrade === 'arm') drawDepot(v, o);
      else if (o.upgrade === 'scanner') drawInspector(v, o);
      else if (o.upgrade === 'syncLink') drawTurbine(v, o, game.save.upgrades.syncLink);
      else if (o.upgrade === 'heatCoil') drawSupplyCrate(v, o);
      else if (o.upgrade === 'solar') drawUtilityRobot(v, o);
      else drawDeliveryShop(v, o);
    }
    drawStationObject(v, game, o);
    if (o.kind === 'gate') drawGate(v, o);
    if (o.kind === 'mirror') drawMirror(v, game, o);
    if (o.kind === 'surge') drawSwitchgear(v, o);
    if (o.kind === 'valve')
      drawValve(v, o, game.visit.pools[o.id.endsWith('(1') ? 'south' : 'north'] < VALVE.open);
    if (o.kind === 'board') drawBoardBox(v, game, o);
    if (o.socket) drawSocket(ctx, x, g, !boardOf(game.save.area));
    if (o.kind === 'tripDoor') {
      const trip = tripOf(o);
      drawTripDoor(ctx, x, g, trip, isDelivered(game.save, trip), areTripsOpen(game.save));
    }
    if (o.kind === 'part' && !o.done) drawPart(ctx, x + 0.5 * TS, g, game.save.area as Trip);
    if (o.kind === 'dish') drawStationDish(v, o, game);
    if (o.kind === 'rook') drawRook(v, o, game.visit.search);
    drawYardObject(v, game, o);
    if (o.kind === 'anchor' && game.save.flags.rookState === 'freed') drawAnchor(v, o, game.visit.lightning);
    if (o.kind === 'recorder') drawHome(v, o);
    if (o.kind === 'pip') {
      drawPip(ctx, x, g, o.done && !o.left);
      if (game.save.flags.packageDelivered) drawPackage(ctx, x + 1.35 * TS, g);
    }
    if (o.kind === 'relay') {
      drawRelay(v, o);
      if (o.pingT !== null) drawRings(ctx, x + 0.5 * TS, g - 3 * TS, o.pingT, 150);
    }
    if (o.kind === 'worker') drawWorker(v, o);
    if (o.kind === 'walker') {
      const at = x + o.progress * TS;
      drawWalker(ctx, at, g, o.x, o.stripped);
      if (o.since < OVERLOAD.wake + 0.8) drawWokenEyes(ctx, at, g);
    }
    if (o.kind === 'radioWalker') {
      drawWalker(ctx, x, g, 1, false);
      const taken = o.done && !o.left;
      drawRadio(ctx, x, g, taken);
      if (!taken && o.pingT !== null) drawRings(ctx, x + 0.2 * TS, g - 2.35 * TS, o.pingT, 90);
    }
    if (o.kind === 'vent') drawVent(ctx, x, g);
    if (o.kind === 'exit') {
      if (o.style === 'escape') {
        ctx.strokeStyle = '#6a7080';
        ctx.lineWidth = 6;
        [x + 10, x + TS * 1.4].forEach((px) => {
          ctx.beginPath();
          ctx.moveTo(px, g - 2.2 * TS);
          ctx.lineTo(px, H);
          ctx.stroke();
        });
        for (let y = g - 2 * TS; y < H; y += 26) {
          ctx.beginPath();
          ctx.moveTo(x + 10, y);
          ctx.lineTo(x + TS * 1.4, y);
          ctx.stroke();
        }
      } else if (o.style === 'cableCar') {
        drawCableCar(v, o, game.visit.ride);
      } else if (o.style === 'shaft') {
        drawShaftExit(ctx, x, g);
      } else if (ROAD_SIGNS.has(o.style)) {
        drawRoadSign(ctx, x, g, LABELS[o.style]);
      } else if (o.style === 'hatch') {
        rr(ctx, x, g - 3.4 * TS, 2 * TS, 3.4 * TS, 6, '#22252c', '#50e2c8', 3);
        ctx.fillStyle = '#50e2c8';
        ctx.font = '600 18px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('↑', x + TS, g - 1.6 * TS);
      } else {
        // stairs going up
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = i % 2 ? '#5a606c' : '#646a77';
          ctx.fillRect(x + i * 0.5 * TS, g - (i + 1) * 0.8 * TS, 2.5 * TS - i * 0.5 * TS, 0.8 * TS);
        }
        ctx.strokeStyle = P.out;
        ctx.lineWidth = 3;
        ctx.strokeRect(x, g - 3.2 * TS, 2.5 * TS, 3.2 * TS);
      }
      if (!ROAD_SIGNS.has(o.style) && o.style !== 'shaft' && o.style !== 'cableCar')
        label(ctx, LABELS[o.style], x + TS, g - 3.6 * TS);
    }
    if (o.kind === 'note' && o.look === 'hospital') drawHospitalDoor(ctx, x, g);
    else if (o.kind === 'note' && o.look === 'chalk')
      drawChalk(ctx, x, g, o.text, game.world.outdoor ? tileColors(game.world.theme).fill : null);
    else if (o.look === 'birthday') drawBirthday(ctx, x, g);
    else if (o.look === 'photos') drawPhotoCar(v, x, g, !o.unpowered);
    else if (o.look === 'rollCall') drawRollCall(ctx, x, g);
    else if (o.look === 'yardSign') drawYardSign(ctx, x, g);
    else if (o.look === 'quarantine') drawQuarantineSign(ctx, x, g);
    else if (o.look === 'display') drawDisplay(v, x, g);
    else if (o.look === 'shells') drawShells(ctx, x, g);
    else if (o.look === 'camp') drawCampSign(ctx, x, g);
    else if (o.look === 'tent') drawTent(ctx, x, g);
    else if (o.look === 'sign') drawWarningSign(ctx, x, g);
    else if (o.look === 'row') drawRobotRow(ctx, x, g);
    else if (o.look === 'beds') drawBeds(ctx, x, g);
    else if (o.look === 'greenhouse') drawGreenhouse(ctx, x, g);
    else if (o.kind === 'note' && o.look) drawHouse(ctx, x, g, o.look === 'drawing');
    else if (o.kind === 'note') {
      rr(ctx, x, g - 1.15 * TS, TS * 0.9, TS * 0.2, 2, '#8a6a46');
      rr(ctx, x + 0.2 * TS, g - 1.55 * TS, 0.32 * TS, 0.4 * TS, 3, '#e6e2d6', P.out, 2);
      rr(ctx, x + 0.55 * TS, g - 1.4 * TS, 0.3 * TS, 0.25 * TS, 1, '#d6cdb2');
    }
    if (o.look === 'radio') drawRadioCar(v, x, g, o.done);
    else if (o.look !== 'rollCall' && o.look !== 'display' && (o.kind === 'log' || o.kind === 'terminal')) {
      rr(ctx, x - 0.3 * TS, g - 3.4 * TS, 1.6 * TS, 1.2 * TS, 6, '#4a5060', P.out, 3);
      rr(ctx, x - 0.15 * TS, g - 3.25 * TS, 1.3 * TS, 0.9 * TS, 3, '#141820');
      ctx.fillStyle = o.done ? '#3a3f48' : o.look === 'signal' ? P.amber : P.teal;
      for (let i = 0; i < 3; i++) ctx.fillRect(x - 0.05 * TS, g - 3.1 * TS + i * 14, (1 - i * 0.25) * TS, 4);
      ctx.fillStyle = '#4a5060';
      ctx.fillRect(x + 0.45 * TS, g - 2.2 * TS, 8, 2.2 * TS);
    }
    if (o.kind === 'sealed') {
      drawSealedRoom(ctx, x, g, o.done);
      if (!game.save.upgrades.thruster) label(ctx, LABELS.sealed, x + 0.5 * TS, g - 3.4 * TS);
    }
    if (o.kind === 'cleaner') drawDeadCleaner(ctx, x, g, o.stripped);
    if (o.kind === 'crew') {
      const { memory } = game.visit;
      drawCrew(ctx, x, g, o.stripped, memory ? memoryGlow(memory) : 0);
      if (memory) drawEcho(v, kip, o, memory);
    }
    if (o.kind === 'panel') {
      ctx.fillStyle = '#8a909c';
      ctx.fillRect(x + TS * 0.45, g - 1.3 * TS, 8, 1.3 * TS);
      ctx.beginPath();
      ctx.moveTo(x - 0.5 * TS, g - 1.3 * TS);
      ctx.lineTo(x + 1.6 * TS, g - 2.3 * TS);
      ctx.lineTo(x + 1.6 * TS, g - 1.8 * TS);
      ctx.lineTo(x - 0.5 * TS, g - 0.8 * TS);
      ctx.closePath();
      ctx.fillStyle = o.done ? '#4a82d0' : '#3a4a66';
      ctx.fill();
      ctx.strokeStyle = P.out;
      ctx.lineWidth = 3;
      ctx.stroke();
      if (!o.done) {
        ctx.fillStyle = 'rgba(150,140,120,.55)';
        for (let i = 0; i < 14; i++)
          ctx.fillRect(x - 0.3 * TS + i * 8, g - 1.2 * TS - i * 3.9 + ((i * 7) % 5), 4, 4);
      }
      if (game.visit.target !== o) label(ctx, LABELS.panel, x + 0.5 * TS, g - 2.7 * TS);
      if (o.pingT !== null) drawPingRings(v, kip, o.pingT);
    }
  }
}

/** One ring per beep, spreading from Kip's antenna. */
function drawPingRings(v: View, kip: Kip, pingT: number): void {
  drawRings(v.ctx, sx(v, kip.x + 0.5 - 0.77 * kip.face), (kip.y - 0.5) * TS, pingT, 260);
}

export function drawRings(ctx: Ctx, x: number, y: number, pingT: number, reach: number): void {
  ctx.lineWidth = 3;
  ctx.strokeStyle = P.teal;
  ctx.save();
  for (const beep of SIGNAL.beeps) {
    const age = (pingT - beep) / SIGNAL.ringLife;
    if (age <= 0 || age >= 1) continue;
    ctx.globalAlpha = (1 - age) * (1 - age);
    ctx.beginPath();
    ctx.arc(x, y, 14 + age * reach, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSealedRoom(ctx: Ctx, x: number, g: number, open: boolean): void {
  const left = x - 0.4 * TS;
  const top = g - 3 * TS;
  if (!open) {
    rr(ctx, left, top, 1.8 * TS, 3 * TS, 6, '#22252c', '#a7adba', 3);
    ctx.fillStyle = '#4a5060';
    ctx.fillRect(left + 0.88 * TS, top + 8, 3, 3 * TS - 10);
    rr(ctx, left + 0.35 * TS, top + 1.3 * TS, 1.1 * TS, 0.22 * TS, 4, '#6a7080', P.out, 2);
    return;
  }
  // Doors pushed aside: an empty cell cradle and the crew log on the wall.
  rr(ctx, left, top, 1.8 * TS, 3 * TS, 6, '#2b303c', '#a7adba', 3);
  rr(ctx, left + 4, top + 6, 0.2 * TS, 3 * TS - 8, 3, '#22252c', P.out, 2);
  rr(ctx, left + 1.6 * TS - 4, top + 6, 0.2 * TS, 3 * TS - 8, 3, '#22252c', P.out, 2);
  rr(ctx, left + 0.45 * TS, top + 0.5 * TS, 0.9 * TS, 0.7 * TS, 4, '#141820', P.out, 3);
  ctx.fillStyle = P.teal;
  for (let i = 0; i < 3; i++)
    ctx.fillRect(left + 0.55 * TS, top + 0.65 * TS + i * 12, (0.7 - i * 0.18) * TS, 4);
  rr(ctx, left + 0.55 * TS, g - 0.35 * TS, 0.7 * TS, 0.35 * TS, 4, '#4a5060', P.out, 2);
}

export function drawEndlessObjects(v: View, endless: EndlessState): void {
  for (const c of endless.chargers) if (onScreen(v, c.x)) drawCharger(v, c.x, c.top, !c.used);
  for (const c of endless.cells) {
    if (c.taken || !onScreen(v, c.x)) continue;
    drawCell(v, c.x, c.y);
  }
}
const onScreen = (v: View, x: number) => sx(v, x) > -120 && sx(v, x) < W + 120;

function drawCharger(v: View, tx: number, groundRow: number, active: boolean): void {
  const { ctx } = v;
  const x = sx(v, tx),
    g = groundRow * TS;
  ctx.save();
  if (active) {
    ctx.shadowColor = P.teal;
    ctx.shadowBlur = 30 + (v.calm ? 0 : Math.sin(v.time * 3) * 8);
  }
  rr(ctx, x + 6, g - 2.4 * TS, TS - 12, 1.9 * TS, 10, '#cecac0', P.out, 3);
  ctx.restore();
  rr(ctx, x + 16, g - 2.2 * TS, TS - 32, 1.45 * TS, 6, '#1e2228');
  for (let i = 0; i < 5; i++)
    rr(ctx, x + 21, g - 2.1 * TS + i * 16, TS - 42, 11, 3, active ? P.teal : '#3a3f48');
  ctx.fillStyle = '#4a5060';
  ctx.fillRect(x + TS / 2 - 4, g - 0.5 * TS, 8, 0.5 * TS);
}

function drawDeadCleaner(ctx: Ctx, x: number, g: number, stripped: boolean): void {
  rr(ctx, x - 0.4 * TS, g - 1.05 * TS, 2.6 * TS, 1.0 * TS, 26, '#7888a0', P.out, 3);
  rr(ctx, x + 1.45 * TS, g - 0.9 * TS, 0.6 * TS, 0.6 * TS, 10, '#141820');
  ctx.fillStyle = '#3a404c';
  ctx.beginPath();
  ctx.arc(x + 1.75 * TS, g - 0.6 * TS, 5, 0, 7);
  ctx.fill();
  if (!stripped) {
    rr(ctx, x - 0.7 * TS, g - 0.9 * TS, 0.35 * TS, 0.7 * TS, 6, '#b0aca4', P.out, 2);
    rr(ctx, x - 0.64 * TS, g - 0.78 * TS, 0.22 * TS, 0.45 * TS, 3, P.amber);
  }
  ctx.strokeStyle = P.out;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 0.3 * TS, g - 1.05 * TS);
  ctx.lineTo(x + 0.1 * TS, g - 1.6 * TS);
  ctx.lineTo(x - 0.1 * TS, g - 1.7 * TS);
  ctx.stroke();
}

/** Kip's old crew: four rooftop units, huddled together against the wind. `memory` brings them back for a moment. */
function drawCrew(ctx: Ctx, x: number, g: number, stripped: boolean, memory: number): void {
  for (const [dx, back, face, color] of CREW) {
    const s = back ? 0.92 : 1;
    ctx.save();
    ctx.translate(x + dx * TS, g - (back ? 5 : 0));
    ctx.scale(face * s, s);
    ctx.rotate(0.06);
    rr(ctx, -0.46 * TS, -0.32 * TS, 0.38 * TS, 0.32 * TS, 5, '#7d4a3a', P.out, 3);
    rr(ctx, 0.1 * TS, -0.32 * TS, 0.38 * TS, 0.32 * TS, 5, '#7d4a3a', P.out, 3);
    if (!stripped) rr(ctx, -0.84 * TS, -1.45 * TS, 0.36 * TS, 0.9 * TS, 6, '#bebab2', P.out, 2);
    rr(ctx, -0.55 * TS, -1.72 * TS, 1.1 * TS, 1.44 * TS, 21, color, P.out, 3);
    rr(ctx, 0, -1.5 * TS, 0.46 * TS, 0.52 * TS, 7, '#1d2329', P.out, 2);
    if (memory > 0) {
      ctx.globalAlpha = memory;
      ctx.fillStyle = P.eye;
      ctx.fillRect(0.1 * TS, -1.32 * TS, 6, 9);
      ctx.fillRect(0.28 * TS, -1.32 * TS, 6, 9);
      ctx.globalAlpha = 1;
    }
    // The paint mark of tower seven, the same as on Kip's shell
    ctx.fillStyle = '#e8d6b4';
    ctx.fillRect(-0.4 * TS, -0.86 * TS, 15, 4);
    ctx.fillRect(-0.4 * TS + 11, -0.86 * TS, 4, 14);
    ctx.fillStyle = '#eef3f7';
    ctx.globalAlpha = 1 - memory;
    ctx.beginPath();
    ctx.ellipse(-0.02 * TS, -1.71 * TS, 0.5 * TS, 0.13 * TS, 0, 0, 7);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#eef3f7';
  ctx.beginPath();
  ctx.ellipse(x + 0.95 * TS, g + 3, 2.4 * TS, 0.2 * TS, 0, Math.PI, 0);
  ctx.fill();
}
/** [tiles from the marker, in the back row, facing, colour] */
const CREW = [
  [0.45, true, 1, '#97703f'],
  [1.5, true, -1, '#a37a45'],
  [-0.25, false, 1, '#b08048'],
  [2.15, false, -1, '#a8763c'],
] as const;

/** Kip as he was then: he turns round and walks back south, alone. */
function drawEcho(v: View, kip: Kip, crew: Obj, memory: Memory): void {
  const t = Math.max(0, memory.t - MEMORY.back - 1);
  const walked = t * MEMORY.echoSpeed;
  v.ctx.save();
  v.ctx.globalAlpha = 0.45 * memoryGlow(memory);
  const echo: Kip = {
    ...kip,
    x: crew.x - 1.6 - walked,
    y: crew.floor - kip.h,
    face: -1,
    vx: -1,
    walkT: walked * 0.9,
    slump: 0,
  };
  drawKip(v, echo);
  v.ctx.restore();
}
