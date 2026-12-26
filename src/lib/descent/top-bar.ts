// The top bar shows the whole descent from the side, with one stop per section.
import { clamp, ease, polyline, type XY } from './math';

const SEA: [number, string][] = [[.09, '#f3e2ab'], [.18, '#c6e7ec'], [.4, '#80c5d8'], [.6, '#3b93b5'], [.8, '#146287'], [1, '#062c43']];
const BEACH: [number, string][] = [[0, '#5badc8'], [.35, '#a5d8e3'], [.68, '#f8eecb'], [1, '#e3c56b']];

export const head = document.querySelector<HTMLElement>('.site-header')!;
export const links = [...document.querySelectorAll<HTMLAnchorElement>('#primary-nav a')];
const profile = document.querySelector<SVGSVGElement>('#profile')!;
const fruit = document.querySelector<HTMLElement>('#mini')!;

export function measure() {
  const width = head.clientWidth, height = head.clientHeight, left = head.getBoundingClientRect().left;
  const top = parseFloat(getComputedStyle(head).getPropertyValue('--label-height'));
  const centers = links.map((link) => { const box = link.getBoundingClientRect(); return (box.left + box.right) / 2 - left; });
  return { width, height, /** highest the line may go */ top, /** how far it may drop */ range: height - top - 12, centers };
}

/** The climb from the left edge to the first stop. */
export const climb = (x: number, top: number, range: number) => Array.from({ length: 31 }, (_, k): XY => [x * k / 30, top + range * .8 * (1 - ease(ease(k / 30)))]);

export function drawBar(line: XY[], stops: XY[]) {
  const { width, height, top, centers } = measure(), first = centers[0], d = polyline(line);
  const gradient = [...BEACH.map(([t, color]) => [t * first / width, color]), ...SEA.map(([t, color]) => [(first + (width - first) * t) / width, color])];
  profile.setAttribute('viewBox', `0 0 ${width} ${height}`);
  profile.innerHTML = `<defs><linearGradient id="bar-fill" gradientUnits="userSpaceOnUse" x1="0" x2="${width}" y1="0" y2="0">${gradient.map(([offset, color]) => `<stop offset="${offset}" stop-color="${color}"/>`).join('')}</linearGradient></defs><path fill="url(#bar-fill)" d="${d}V${height}H0Z"/><path class="line" d="${d}"/><path class="done"/>${stops.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5"/>`).join('')}`;
  // Each label rests on the ground under it.
  links.forEach((link, i) => {
    const half = link.offsetWidth / 2, ground = Math.min(...line.filter(([x]) => Math.abs(x - centers[i]) <= half + 2).map(([, y]) => y));
    link.style.transform = `translateY(${(ground - top).toFixed(1)}px)`;
  });
}

/** Puts the small mandarin at x on the line and marks everything since the summit as travelled. */
export function moveFruit(line: XY[], summit: number, x: number) {
  let k = 1;
  while (k < line.length - 1 && line[k][0] < x) k++;
  const [a, b] = [line[k - 1], line[k]], y = a[1] + (b[1] - a[1]) * clamp((x - a[0]) / (b[0] - a[0] || 1), 0, 1);
  fruit.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${((x - line[summit][0]) / 10).toFixed(3)}rad)`;
  profile.querySelector('.done')?.setAttribute('d', polyline([line[summit], ...line.slice(summit, Math.max(summit, k)), [x, y]]));
}

/** On a note page the mandarin is parked at the last stop, Notes. */
export function drawParkedBar() {
  const { width, top, range, centers } = measure(), levels = [1, .735, .6, .48, .35, .2], line = climb(centers[0], top, range), summit = line.length - 1, stops: XY[] = [line[summit]];
  for (let i = 0; i < centers.length - 1; i++) {
    for (let k = 1; k <= 20; k++) {
      const t = k / 20, drop = ease(clamp((t - .35) / .55, 0, 1)) * .8 + t * .2;
      line.push([centers[i] + (centers[i + 1] - centers[i]) * t, top + (1 - (levels[i] + (levels[i + 1] - levels[i]) * drop)) * range]);
    }
    stops.push(line[line.length - 1]);
  }
  const [x, y] = line[line.length - 1], rest = width - x;
  line.push([x + rest * .3, y + range * .03], [x + rest * .75, top + range], [width, top + range]);
  drawBar(line, stops);
  moveFruit(line, summit, x);
}
