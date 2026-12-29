import { VIEW } from '../core/tuning';
import type { Theme } from '../world/world';

export const { width: W, height: H, tile: TS, rows: ROWS } = VIEW;

export type Ctx = CanvasRenderingContext2D;
/** What draw functions need to place things on screen. */
export interface View {
  ctx: Ctx;
  cam: number;
  time: number;
  calm: boolean; // reduced motion: no shake, no flicker
  touch: boolean; // touch screen: bigger text, kept clear of the buttons
  contrast: boolean; // patterns on the battery
  act: string; // name of the key for "use" and for "leave it"
  alt: string;
  overload: string;
}

export const P = {
  out: '#1e2026',
  kip: '#f0a03e',
  kipSh: '#d4802a',
  kipHi: '#fac880',
  boot: '#de623c',
  bootSh: '#b84a2c',
  pack: '#e8e4da',
  stripe: '#d64034',
  screen: '#181a1f',
  eye: '#ffe8a0',
  teal: '#50e2c8',
  amber: '#ffb648',
  red: '#ff5a4e',
  dark: '#2c2f37',
  metal: '#9aa0ae',
  box: '#966e40',
  boxD: '#76542e',
  top: '#747a88',
  topHi: '#929aa8',
  fill: '#424752',
  seam: '#363a44',
} as const;
export const LEVEL_COLOR = { high: P.teal, mid: P.amber, low: P.red } as const;
export const THEME_COLORS = {
  storage: { wall: '#2f3238', seam: '#272a2f' },
  office: { wall: '#323846', seam: '#2b303c' },
  break: { wall: '#3a424e', seam: '#323944' },
  server: { wall: '#1a1c22', seam: '#15171c' },
  roof: { wall: '#1e2230', seam: '#1e2230' },
  downtown: { wall: '#66736c', seam: '#66736c' },
  metro: { wall: '#1c1917', seam: '#141210' },
  highway: { wall: '#3a3446', seam: '#3a3446' },
  scrapyard: { wall: '#7a4636', seam: '#7a4636' },
  dam: { wall: '#4a5a6e', seam: '#415062' },
  relay: { wall: '#352f4a', seam: '#352f4a' },
  pass: { wall: '#8b9db0', seam: '#8b9db0' },
  halden: { wall: '#574f3f', seam: '#574f3f' },
  station: { wall: '#97a6b0', seam: '#8797a2' },
  bay: { wall: '#a9bccb', seam: '#a9bccb' },
  cliffs: { wall: '#3a465f', seam: '#3a465f' },
  basement: { wall: '#2b3038', seam: '#23272e' },
  endless: { wall: '#221f2e', seam: '#221f2e' },
} as const;

interface TileColors {
  top: string;
  topHi: string;
  fill: string;
  seam: string;
}
const CONCRETE: TileColors = P;
/** Themes whose ground is not plain concrete. */
const TILE_COLORS: Partial<Record<Theme, TileColors>> = {
  downtown: { top: '#6f7c77', topHi: '#93a19a', fill: '#3b4643', seam: '#303a37' },
  metro: { top: '#57504a', topHi: '#756b61', fill: '#38332f', seam: '#2b2724' },
  highway: { top: '#4a4d55', topHi: '#686c76', fill: '#3a3d44', seam: '#31343a' },
  scrapyard: { top: '#8a6a52', topHi: '#a98769', fill: '#46362f', seam: '#392b26' },
  dam: { top: '#7288a0', topHi: '#93a9c0', fill: '#36455a', seam: '#2d3a4c' },
  relay: { top: '#76718c', topHi: '#9a94b2', fill: '#443f56', seam: '#393548' },
  halden: { top: '#d8d3c4', topHi: '#efe9d6', fill: '#5a5448', seam: '#4c473c' },
  station: { top: '#c3ced6', topHi: '#eef4f8', fill: '#5a6772', seam: '#4d5963' },
  bay: { top: '#e6ecf2', topHi: '#ffffff', fill: '#6f7f8e', seam: '#62717f' },
  cliffs: { top: '#d3dbe6', topHi: '#f2f6fa', fill: '#4c566b', seam: '#414a5d' },
  basement: { top: '#6f7682', topHi: '#8b93a0', fill: '#3a4049', seam: '#30353d' },
  pass: { top: '#e6ecf2', topHi: '#ffffff', fill: '#7a808c', seam: '#6b717d' },
};
export const tileColors = (theme: Theme): TileColors => TILE_COLORS[theme] ?? CONCRETE;

export const sx = (v: View, x: number) => (x - v.cam) * TS;

export function rr(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill?: string | null,
  stroke?: string,
  lw = 3,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

export function label(ctx: Ctx, t: string, x: number, y: number): void {
  ctx.font = '600 17px Inter, sans-serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(t).width + 18;
  rr(ctx, x - w / 2, y - 20, w, 28, 8, 'rgba(14,15,20,.75)');
  ctx.fillStyle = '#d7dae0';
  ctx.fillText(t, x, y);
}
