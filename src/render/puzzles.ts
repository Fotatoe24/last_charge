import type { Obj } from '../entities/objects';
import type { Game } from '../game';
import { LEVELS } from '../levels/areas';
import { BOARD_LABELS, HUD } from '../story/dialogue';
import { isAimed, lightOf, supplyOf, type Routing } from '../systems/puzzles';
import { boardOf, unitsOf } from '../world/power';
import { H, P, rr, sx, TS, W, type Ctx, type View } from './draw';

const HEAD = 1.75; // height of a mirror's glass above its floor
const PANEL = 3; // and of the panel on a solar charger

/** Turning a mirror to the wrong place sends the sun here, in radians. */
const ASTRAY = [-2.2, -1.1, -0.45, 0.35] as const;

function nodesOf(game: Game): { x: number; y: number }[] {
  const mirrors = game.objs.filter((o) => o.kind === 'mirror');
  const target = game.objs.find((o) => o.socket);
  return [
    ...mirrors.map((o) => ({ x: o.x + 0.5, y: o.floor - HEAD })),
    ...(target ? [{ x: target.x + 0.5, y: target.floor - PANEL }] : []),
  ];
}

/** The sunbeam, as far as the mirrors carry it. */
export function drawBeam(v: View, game: Game): void {
  const light = lightOf(game.save.area);
  if (!light) return;
  const { ctx } = v;
  const mirrors = game.objs.filter((o) => o.kind === 'mirror');
  const nodes = nodesOf(game);
  if (sx(v, nodes.at(-1)!.x) < -200 || sx(v, light.from.x) > W + 200) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx(v, light.from.x), light.from.y * TS);
  for (const [i, o] of mirrors.entries()) {
    ctx.lineTo(sx(v, nodes[i].x), nodes[i].y * TS);
    if (isAimed(game, o)) {
      if (i === mirrors.length - 1) ctx.lineTo(sx(v, nodes[i + 1].x), nodes[i + 1].y * TS);
      continue;
    }
    const angle = ASTRAY[o.progress];
    ctx.lineTo(sx(v, nodes[i].x + Math.cos(angle) * 9), (nodes[i].y + Math.sin(angle) * 9) * TS);
    break;
  }
  for (const [width, color] of [
    [22, 'rgba(255,214,140,.16)'],
    [9, 'rgba(255,226,160,.4)'],
  ] as const) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawMirror(v: View, game: Game, o: Obj): void {
  const { ctx } = v;
  const x = sx(v, o.x + 0.5);
  const g = o.floor * TS;
  const nodes = nodesOf(game);
  const i = nodes.findIndex((n) => n.x === o.x + 0.5);
  const next = nodes[i + 1];
  const from = i ? nodes[i - 1] : lightOf(game.save.area)!.from;
  const out =
    isAimed(game, o) && next ? Math.atan2(next.y - nodes[i].y, next.x - nodes[i].x) : ASTRAY[o.progress];
  const back = Math.atan2(from.y - nodes[i].y, from.x - nodes[i].x);
  // The glass faces halfway between where the light comes from and where it goes.
  const facing = Math.atan2(Math.sin(out) + Math.sin(back), Math.cos(out) + Math.cos(back));
  rr(ctx, x - 5, g - HEAD * TS, 10, HEAD * TS, 3, '#5c6270', P.out, 3);
  rr(ctx, x - 24, g - 12, 48, 12, 4, '#4a5060', P.out, 3);
  ctx.save();
  ctx.translate(x, g - HEAD * TS);
  ctx.rotate(facing);
  rr(ctx, -9, -36, 14, 72, 4, '#5c6270', P.out, 3);
  rr(ctx, 1, -31, 7, 62, 2, '#dcecf4', P.out, 2);
  ctx.restore();
}

/** The panel above a charger that runs on sunlight, or the cable of one on a power board. */
export function drawSocket(ctx: Ctx, x: number, g: number, solar: boolean): void {
  const m = x + 0.5 * TS;
  if (!solar) {
    ctx.fillStyle = P.out;
    ctx.fillRect(m - 3, g - 2.6 * TS, 6, 0.9 * TS);
    rr(ctx, m - 14, g - 2.85 * TS, 28, 20, 4, '#565d6b', P.out, 3);
    return;
  }
  ctx.fillStyle = P.out;
  ctx.fillRect(m - 4, g - 2.8 * TS, 8, 1.1 * TS);
  ctx.save();
  ctx.translate(m, g - PANEL * TS);
  ctx.rotate(-0.35);
  rr(ctx, -44, -9, 88, 18, 3, '#2b4a72', P.out, 3);
  ctx.fillStyle = '#5b82b4';
  for (let i = 0; i < 4; i++) ctx.fillRect(-38 + i * 20, -5, 16, 9);
  ctx.restore();
}

/** Old switchgear, torn open by a surge that never quite stopped. */
export function drawSwitchgear(v: View, o: Obj): void {
  const { ctx } = v;
  const x = sx(v, o.x);
  const g = o.floor * TS;
  rr(ctx, x - 14, g - 2.9 * TS, 90, 2.9 * TS, 5, '#4d5f74', P.out, 3);
  rr(ctx, x - 4, g - 2.7 * TS, 70, 1.5 * TS, 3, '#1b222b', P.out, 2);
  const lively = !o.done || o.since < 1.5;
  ctx.fillStyle = lively ? '#d2a546' : '#3a4552';
  for (let i = 0; i < 3; i++) ctx.fillRect(x + 6 + i * 20, g - 0.9 * TS, 10, 16);
  if (!lively) return;
  ctx.strokeStyle = '#d8f6ff';
  ctx.lineWidth = 3;
  const beat = v.calm ? 0 : Math.floor(v.time * 12);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    for (let s = 0; s <= 4; s++)
      ctx.lineTo(x + 4 + s * 15, g - (2.4 - i * 0.4) * TS + Math.sin(beat * 2.7 + s * 4.1 + i * 2) * 11);
    ctx.stroke();
  }
}

/** A blast door that stuck halfway, years ago. */
export function drawJamTile(ctx: Ctx, px: number, py: number, y: number): void {
  rr(ctx, px + 8, py, TS - 16, TS + 1, 0, '#66788c', P.out, 3);
  ctx.fillStyle = y % 2 ? '#d2a546' : '#4d5f74';
  ctx.beginPath();
  ctx.moveTo(px + 12, py + 40);
  ctx.lineTo(px + TS - 12, py + 14);
  ctx.lineTo(px + TS - 12, py + 30);
  ctx.lineTo(px + 12, py + 56);
  ctx.fill();
}

export function drawValve(v: View, o: Obj, running: boolean): void {
  const { ctx } = v;
  const x = sx(v, o.x + 0.5);
  const g = o.floor * TS;
  rr(ctx, x - 9, g - 1.1 * TS, 18, 1.1 * TS, 3, '#5c6e82', P.out, 3);
  rr(ctx, x - 20, g - 14, 40, 14, 4, '#4d5f74', P.out, 3);
  ctx.save();
  ctx.translate(x, g - 1.3 * TS);
  ctx.rotate(o.progress * 3 + (running ? 1 : 0));
  for (const [width, color] of [
    [13, P.out],
    [7, running ? P.teal : '#b0443c'],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, 7);
    ctx.moveTo(-19, 0);
    ctx.lineTo(19, 0);
    ctx.moveTo(0, -19);
    ctx.lineTo(0, 19);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBoardBox(v: View, game: Game, o: Obj): void {
  const { ctx } = v;
  const x = sx(v, o.x);
  const g = o.floor * TS;
  rr(ctx, x - 6, g - 2.4 * TS, 72, 1.5 * TS, 6, '#565d6b', P.out, 3);
  rr(ctx, x + 25, g - 0.9 * TS, 10, 0.9 * TS, 2, '#4a5060', P.out, 2);
  const units = unitsOf(game.save.flags.resolved, game.save.area);
  boardOf(game.save.area)!.machines.forEach((m, i) => {
    for (let n = 0; n < m.needs; n++)
      rr(ctx, x + 4 + n * 19, g - 2.2 * TS + i * 38, 14, 24, 3, n < units[i] ? P.teal : '#20232a', P.out, 2);
  });
}

/** The board, close up. */
export function drawRouting(v: View, game: Game, routing: Routing): void {
  const { ctx } = v;
  const board = boardOf(game.save.area)!;
  const units = unitsOf(game.save.flags.resolved, game.save.area);
  const { free, lent } = supplyOf(game);
  const s = v.touch ? 1.35 : 1;
  const w = 560 * s;
  const h = 232 * s;
  const x = (W - w) / 2;
  const y = v.touch ? 128 : 96;
  rr(ctx, x, y, w, h, 16 * s, 'rgba(14,15,20,.94)', '#4a5060', 3);
  ctx.textAlign = 'center';
  ctx.font = `700 ${16 * s}px "Chakra Petch", sans-serif`;
  ctx.fillStyle = free ? P.teal : P.amber;
  ctx.fillText(HUD.boardUnits(free, board.lend - lent), W / 2, y + 32 * s);

  const gap = 16 * s;
  const each = (w - gap * (board.machines.length + 1)) / board.machines.length;
  board.machines.forEach((m, i) => {
    const left = x + gap + i * (each + gap);
    const on = units[i] >= m.needs;
    const chosen = i === routing.at;
    rr(ctx, left, y + 50 * s, each, 132 * s, 10 * s, '#1b1e26', chosen ? P.kip : '#3a3f4a', chosen ? 4 : 2);
    ctx.font = `700 ${19 * s}px "Chakra Petch", sans-serif`;
    ctx.fillStyle = on ? P.teal : '#d7dae0';
    ctx.fillText(BOARD_LABELS[m.name], left + each / 2, y + 84 * s);
    const cell = 34 * s;
    const start = left + each / 2 - (m.needs * (cell + 8 * s) - 8 * s) / 2;
    for (let n = 0; n < m.needs; n++)
      rr(
        ctx,
        start + n * (cell + 8 * s),
        y + 104 * s,
        cell,
        54 * s,
        6 * s,
        n < units[i] ? P.teal : '#2c2f37',
        P.out,
        3,
      );
  });
  ctx.font = `600 ${15 * s}px Inter, sans-serif`;
  ctx.fillStyle = '#d7dae0';
  ctx.fillText(HUD.boardHelp(v.act, v.alt), W / 2, y + 212 * s);
}

/** Water whose surface moves: the tunnel under the dam. */
export function drawPools(v: View, game: Game): void {
  const { ctx } = v;
  const { world } = game;
  const x0 = Math.max(0, Math.floor(v.cam) - 1);
  for (let x = x0; x <= x0 + W / TS + 2; x++) {
    if (!wetColumn(game, x)) continue;
    const top = (world.surface!(x) + 0.2) * TS;
    const floor = Math.min(H, 11 * TS);
    if (top >= floor - 2) continue;
    const px = Math.floor(sx(v, x));
    const wide = Math.floor(sx(v, x + 1)) - px;
    ctx.fillStyle = 'rgba(72,112,136,.5)';
    ctx.fillRect(px, top, wide, floor - top);
    ctx.fillStyle = 'rgba(150,180,184,.75)';
    ctx.fillRect(px, top, wide, 3);
    const drift = v.calm ? 0 : Math.sin(v.time * 1.3 + x * 1.7) * 9;
    ctx.fillStyle = 'rgba(150,180,184,.3)';
    if (floor - top > 20) ctx.fillRect(px + 14 + drift, top + 13, 26, 3);
  }
}

/** Water in the level file, whether or not it has run out by now. */
const wetColumn = ({ save }: Game, x: number): boolean => LEVELS.get(save.area)!.grid[10][x] === '~';
