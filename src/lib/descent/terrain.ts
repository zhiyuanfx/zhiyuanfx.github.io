// The ground under the route: a height field whose lowest line is the route itself, drawn as a contour map.
import { contours } from 'd3-contour';
import { clamp, ease } from './math';
import type { Route } from './route';

// [height, color], from the deepest water to the summit.
const BANDS: [number, string][] = [[-9, '#062c43'], [.05, '#083a57'], [.13, '#0b4c6e'], [.215, '#146287'], [.3, '#237a9f'], [.385, '#3b93b5'], [.47, '#5badc8'], [.56, '#80c5d8'], [.65, '#a5d8e3'], [.745, '#c6e7ec'], [.84, '#e2f3f3'], [.93, '#f8eecb'], [1, '#f3e2ab'], [1.08, '#ecd48a'], [1.17, '#e3c56b']];
const LINES = BANDS.slice(1).flatMap(([a], i) => { const b = BANDS[i + 2]?.[0] ?? a + .085; return [a, a + (b - a) / 3, a + (b - a) * 2 / 3]; });

/** Random hills and hollows, the same on every visit. */
function hills(nx: number, ny: number, cell: number, width: number, height: number, narrow: boolean) {
  const field = new Float32Array(nx * ny), gap = narrow ? 130 : 205;
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let by = -gap; by < height + gap; by += gap) for (let bx = -gap / 2; bx < width + gap; bx += gap) {
    const px = bx + (random() - .5) * gap, py = by + (random() - .5) * gap, size = gap * (.36 + random() * .42), rise = (random() - .5) * .19, reach = 3 * size;
    for (let j = Math.max(0, Math.floor((py - reach) / cell) + 1); j < Math.min(ny, (py + reach) / cell + 1); j++) {
      for (let i = Math.max(0, Math.floor((px - reach) / cell) + 1); i < Math.min(nx, (px + reach) / cell + 1); i++) {
        const dx = (i - 1) * cell - px, dy = (j - 1) * cell - py;
        field[j * nx + i] += rise * Math.exp(-(dx * dx + dy * dy) / (2 * size * size));
      }
    }
  }
  return field;
}

function heights(route: Route, nx: number, ny: number, cell: number, width: number, height: number) {
  const { points, start, end, keys, narrow, bends, level, find } = route;
  const bumps = hills(nx, ny, cell, width, height, narrow), field = new Float64Array(nx * ny);
  const valley = narrow ? 58 : 96, calmZone = narrow ? 80 : 150, pull = narrow ? 70 : 125, reach = narrow ? 170 : 300, peak = narrow ? 95 : 165, island = narrow ? 230 : 520;
  const heroEnd = keys[1][0], newsStart = keys[2][0];
  for (let j = 0; j < ny; j++) {
    const y = (j - 1) * cell, from = find(y - reach), to = Math.min(points.length - 2, find(y + reach) + 1), ground = level(y);
    const soft = bends ? clamp((keys[3][0] - y) / 160, 0, 1) : 0;
    const fade = 1 - ease(clamp((y - heroEnd * .7) / (newsStart - heroEnd * .7 + 160), 0, 1));
    for (let i = 0; i < nx; i++) {
      const x = (i - 1) * cell;
      // The nearest point of the route: its squared distance, its y, and how far along it is.
      let nearest = 1e12, routeY = y, routeS = 0, weights = 0, sumY = 0, sumS = 0;
      for (let k = from; k <= to; k++) {
        const a = points[k], b = points[k + 1], ux = b.x - a.x, uy = b.y - a.y;
        const t = clamp(((x - a.x) * ux + (y - a.y) * uy) / (ux * ux + uy * uy || 1), 0, 1), distance = (a.x + ux * t - x) ** 2 + (a.y + uy * t - y) ** 2;
        if (distance < nearest) { nearest = distance; routeY = a.y + uy * t; routeS = a.s + (b.s - a.s) * t; }
        if (soft) { const w = (b.s - a.s) * Math.exp(-Math.sqrt(distance) / 26); weights += w; sumY += w * (a.y + uy * t); sumS += w * (a.s + (b.s - a.s) * t); }
      }
      const toStart = (x - start.x) ** 2 + (y - start.y) ** 2, toEnd = (x - end.x) ** 2 + (y - end.y) ** 2;
      // Around the bends near the summit, blend nearby parts of the route instead of switching between them.
      if (soft && weights > 1e-9) {
        const amount = soft * (1 - Math.exp(-toStart / 14000));
        routeY += (sumY / weights - routeY) * amount;
        routeS += (sumS / weights - routeS) * amount;
      }
      const away = (scale: number) => 1 - Math.exp(-nearest / (scale * scale)), near = Math.exp(-nearest / (pull * pull)), summit = (d: number) => Math.exp(-d / (2 * peak * peak));
      field[j * nx + i] = ground * (1 - near) + level(routeY) * near
        + .1 * away(valley) * (1 - Math.exp(-toStart / (peak * peak * 2.6))) * (1 - Math.exp(-toEnd / 30000))
        + (bumps[j * nx + i] + .012 * Math.sin(x / 47 + y / 90) * Math.sin(y / 39)) * away(calmZone) * (1 - Math.exp(-toStart / (peak * peak * 3)))
        + .24 * (bends ? summit(toStart) * (1 - near) + summit(routeS * routeS) * near : summit(toStart))
        - .15 * Math.exp(-toEnd / (2 * 170 * 170))
        - .4 * (1 - Math.exp(-toStart / (island * island))) * fade * away(calmZone * 1.5);
    }
  }
  return field;
}

/** Draws the map in short strips, so the browser only paints the ones near the screen. */
export function drawTerrain(target: HTMLElement, route: Route, width: number, height: number) {
  const cell = route.narrow ? 11 : 14, nx = Math.ceil(width / cell) + 3, ny = Math.ceil(height / cell) + 3;
  const field = heights(route, nx, ny, cell, width, height), rows = Math.max(8, Math.round(616 / cell)), strips = document.createDocumentFragment();
  for (let row = 0; row * cell < height; row += rows) {
    const first = Math.max(0, row - 1), last = Math.min(ny, row + rows + 4), top = row * cell, stripHeight = Math.min(rows * cell, height - top);
    const part = Array.from(field.subarray(first * nx, last * nx)), generator = contours().size([nx, last - first]);
    const ring = (points: number[][]) => 'M' + points.map(([x, y]) => `${((x - 1.5) * cell).toFixed(1)} ${((y - 1.5 + first) * cell - top).toFixed(1)}`).join('L') + 'Z';
    const shape = (value: number) => generator.contour(part, value).coordinates.map((polygon) => polygon.map(ring).join('')).join('');
    let low = Infinity, high = -Infinity;
    for (const value of part) { if (value < low) low = value; if (value > high) high = value; }
    let fills = '', dark = '', light = '', base = BANDS[0][1];
    for (const [value, color] of BANDS.slice(1)) { if (value <= low) base = color; else if (value < high) fills += `<path fill="${color}" d="${shape(value)}"/>`; }
    for (const value of LINES) if (value > low && value < high) { if (value < .3) light += shape(value); else dark += shape(value); }
    const strip = document.createElement('div');
    strip.className = 'strip';
    strip.style.cssText = `top:${top}px;height:${stripHeight}px;background:${base}`;
    strip.innerHTML = `<svg width="${width}" height="${stripHeight}" viewBox="0 0 ${width} ${stripHeight}">${fills}<path class="iso" d="${dark}"/><path class="iso light" d="${light}"/></svg>`;
    strips.append(strip);
  }
  target.replaceChildren(strips);
}

/** Quiet contour lines for the note pages, sized to the window. */
export function drawBackdrop(svg: SVGSVGElement) {
  const width = innerWidth, height = innerHeight, cell = 16, nx = Math.ceil(width / cell) + 3, ny = Math.ceil(height / cell) + 3, field: number[] = new Array(nx * ny);
  let seed = 23;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bumps = Array.from({ length: 26 }, () => [random() * width * 1.2 - width * .1, random() * height * 1.2 - height * .1, 90 + random() * 150, random() - .45]);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let value = j / ny * -.5;
    for (const [x, y, size, rise] of bumps) value += rise * Math.exp(-((i * cell - x) ** 2 + (j * cell - y) ** 2) / (2 * size * size));
    field[j * nx + i] = value;
  }
  const levels = Array.from({ length: 23 }, (_, i) => -1.6 + i * .14);
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.innerHTML = contours().size([nx, ny]).thresholds(levels)(field).map((shape) => `<path d="${shape.coordinates.map((polygon) => polygon.map((ring) => 'M' + ring.map(([x, y]) => `${((x - 1.5) * cell).toFixed(1)} ${((y - 1.5) * cell).toFixed(1)}`).join('L') + 'Z').join('')).join('')}"/>`).join('');
}
