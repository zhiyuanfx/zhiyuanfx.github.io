// The route the mandarin rolls along: from the summit beside the introduction to the capybara in the footer.
// Pure geometry. All coordinates are pixels from the top left of #world.
import { clamp, ease, type XY } from './math';

const STEP = 6;

export interface Box { l: number; r: number; t: number; b: number }
export interface Block {
  /** The side the panels sit on; the route takes the other side. */
  side: string;
  /** Bottom of the whole block. */
  b: number;
  /** The panels: left, right, top, and bottom edge. */
  panel: Box;
  /** Top of the section heading, if the block has one. */
  heading?: number;
}
export interface RoutePoint { x: number; y: number; /** distance travelled */ s: number; /** distance rolled, signed by direction */ turn: number }
interface Leg { x: number; a: number; b: number; from?: number }
export interface Route {
  points: RoutePoint[];
  legs: Leg[];
  start: { x: number; y: number };
  end: { x: number; y: number };
  /** [y, height] pairs: a section, then a gap, and so on. */
  keys: XY[];
  /** Widest free strip the route runs through on a phone. */
  gutter: number;
  narrow: boolean;
  /** Whether the route bends around the news panel first (wide view). */
  bends: boolean;
  /** Height of the ground at a given y: gentle inside a section, steep between sections. */
  level: (y: number) => number;
  /** Index of the last point at or above y. The route only goes down, so this is a binary search. */
  find: (y: number) => number;
  at: (y: number) => { i: number; x: number; y: number; turn: number };
}

const DROP = [1, .88, .8, .775, .695, .665, .575, .545, .455, .425, .335, .305, .215, .165];

export function planRoute({ width, narrow, blocks, end, newsTop, selectedTop }: {
  width: number; narrow: boolean; blocks: Block[]; end: { x: number; y: number }; newsTop: number; selectedTop: number;
}): Route {
  const lane = ({ side, panel }: Block) => side === 'l' ? panel.r + Math.min(66, (width - panel.r) / 2) : panel.l - Math.min(66, panel.l / 2);
  const hero = blocks[0].panel;
  const start = narrow
    ? { x: width * .64, y: Math.max(96, hero.t * .46) }
    : { x: (hero.r + width) / 2, y: hero.t + (hero.b - hero.t) * .4 };

  // Down each section's open side, and across in the gaps.
  const legs: Leg[] = blocks.map((block, i) => ({
    a: narrow ? (block.heading !== undefined ? block.heading + 14 : block.panel.t - 4) : i > 1 ? block.panel.t - 84 : i ? block.panel.t - 10 : start.y,
    b: narrow ? block.b : i ? block.b - 18 : start.y + (block.panel.b - start.y) * .3,
    x: i || narrow ? lane(block) : start.x,
  }));
  const gutter = Math.max(...legs.map((leg) => Math.min(leg.x, width - leg.x)));
  const sway = narrow ? gutter * .12 : 15;
  const path: XY[] = [];

  // A switchback: turn, run downhill, turn back. A wave uses the roundest arcs that fit, with no straight part.
  const cross = (x1: number, y1: number, x2: number, y2: number, wave = false) => {
    const dx = Math.abs(x2 - x1), sign = Math.sign(x2 - x1), dy = y2 - y1;
    if (dx < 2) { path.push([x2, y2]); return; }
    const waveAngle = Math.min(2 * Math.atan(dx / dy), 1.4);
    const radius = wave ? (dy * Math.sin(waveAngle) - dx * Math.cos(waveAngle)) / (2 * (1 - Math.cos(waveAngle))) : Math.min(dy * .4, narrow ? 80 : 120);
    let low = 0, high = Math.PI / 2 - .002, angle = waveAngle;
    if (!wave) for (let i = 0; i < 40; i++) {
      angle = (low + high) / 2;
      const run = (dy - 2 * radius * Math.sin(angle)) / Math.cos(angle);
      if (2 * radius * (1 - Math.cos(angle)) + run * Math.sin(angle) < dx) low = angle; else high = angle;
    }
    const run = Math.max(0, (dy - 2 * radius * Math.sin(angle)) / Math.cos(angle));
    const arcSteps = Math.max(3, Math.ceil(radius * angle / STEP)), runSteps = Math.max(1, Math.ceil(run / STEP));
    for (let i = 1; i <= arcSteps; i++) { const t = angle * i / arcSteps; path.push([x1 + sign * radius * (1 - Math.cos(t)), y1 + radius * Math.sin(t)]); }
    const [ax, ay] = path[path.length - 1];
    for (let i = 1; i <= runSteps; i++) path.push([ax + sign * run * Math.sin(angle) * i / runSteps, ay + run * Math.cos(angle) * i / runSteps]);
    const [bx, by] = path[path.length - 1];
    for (let i = 1; i <= arcSteps; i++) { const t = angle * (1 - i / arcSteps); path.push([bx + sign * radius * (Math.cos(t) - Math.cos(angle)), by + radius * (Math.sin(angle) - Math.sin(t))]); }
  };

  // Wide view: from the summit, drift a little toward Latest news, then swing out around the wider panel under it.
  const bends = !narrow;
  const bend = { x: Math.min(start.x - Math.min(90, (start.x - hero.r) * .25), legs[1].x - 60), y: newsTop - 10 };
  if (bends) legs[1].from = selectedTop + 45;
  legs.forEach((leg, i) => {
    if (i === 1 && bends) {
      cross(legs[0].x, legs[0].b, bend.x, bend.y, true);
      cross(bend.x, bend.y, leg.x, leg.from!, true);
    } else if (i) cross(legs[i - 1].x, legs[i - 1].b, leg.x, leg.a);
    else {
      path.push([start.x, start.y]);
      if (narrow) cross(start.x, start.y, leg.x, leg.a);
    }
    const top = leg.from ?? leg.a, length = leg.b - top, waves = Math.max(1, Math.round(length / 460)), steps = Math.max(2, Math.ceil(length / STEP));
    for (let k = 1; k <= steps; k++) {
      const t = k / steps, fade = ease(Math.min(1, t * 3, (1 - t) * 3));
      path.push([leg.x + (leg.from ? 0 : sway) * Math.min(1, length / 260) * (i ? 1 : .2) * fade * Math.sin(t * Math.PI * 2 * waves) * (i % 2 ? -1 : 1), top + length * t]);
    }
  });
  const last = legs[legs.length - 1];
  cross(last.x, last.b, end.x, end.y);

  let turn = 0, direction = 1, s = 0;
  const points = path.map(([x, y], i): RoutePoint => {
    if (i) {
      const dx = x - path[i - 1][0], step = Math.hypot(dx, y - path[i - 1][1]);
      if (Math.abs(dx) > .4) direction += (Math.sign(dx) - direction) * .1;
      turn += step * direction;
      s += step;
    }
    return { x, y, s, turn };
  });

  const keys: XY[] = legs.flatMap((leg, i): XY[] => [[leg.a, DROP[i * 2] ?? 0], [leg.b, DROP[i * 2 + 1] ?? 0]]);
  keys.push([end.y, 0]);
  keys[0][0] = start.y;
  const level = (y: number) => {
    let i = 1;
    while (i < keys.length - 1 && y > keys[i][0]) i++;
    const [a, u] = keys[i - 1], [b, v] = keys[i], t = clamp((y - a) / (b - a || 1), 0, 1);
    return u + (v - u) * (i % 2 ? t : t * .35 + ease(t) * .65);
  };
  const find = (y: number) => {
    let low = 0, high = points.length - 2;
    while (low < high) { const middle = (low + high + 1) >> 1; if (points[middle].y <= y) low = middle; else high = middle - 1; }
    return low;
  };
  const at = (y: number) => {
    const i = find(y), a = points[i], b = points[i + 1], t = clamp((y - a.y) / (b.y - a.y || 1), 0, 1);
    return { i, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, turn: a.turn + (b.turn - a.turn) * t };
  };
  return { points, legs, start, end, keys, gutter, narrow, bends, level, find, at };
}
