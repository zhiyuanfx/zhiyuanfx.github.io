// Note pages: a quiet contour backdrop, the top bar parked at Notes, and a contents list the mandarin rolls down as you read.
import { calm, clamp, type XY, polyline } from './math';
import { drawBackdrop } from './terrain';
import { drawParkedBar } from './top-bar';

const TOP = 108, BOTTOM = 24;

export function startNote() {
  const backdrop = document.querySelector<SVGSVGElement>('#backdrop')!;
  let drawnWidth = 0;
  const redraw = () => { drawParkedBar(); if (innerWidth !== drawnWidth) { drawnWidth = innerWidth; drawBackdrop(backdrop); } };

  const contents = document.querySelector<HTMLElement>('.contents');
  const links = contents ? [...contents.querySelectorAll('a')] : [];
  const headings = links.map((link) => document.getElementById(decodeURIComponent(link.hash.slice(1)))!);
  if (!contents || !links.length) { redraw(); addEventListener('resize', redraw); void document.fonts.ready.then(redraw); return; }

  const fruit = contents.querySelector('img')!, [ahead, done] = contents.querySelectorAll('path');
  let current = scrollY, starts: number[] = [], centers: number[] = [], height = 0;
  const wave = (y: number) => 28 + 11 * Math.sin(y / height * Math.PI * 5);
  const path = (from: number, to: number) => { const points: XY[] = []; for (let y = from; y < to; y += 4) points.push([wave(y), y]); return polyline([...points, [wave(to), to]]); };

  function size() {
    redraw();
    height = contents!.offsetHeight;
    if (!height) return;
    const max = document.documentElement.scrollHeight - innerHeight;
    starts = headings.map((heading, i) => i ? Math.min(heading.getBoundingClientRect().top + scrollY - 150, max - 1) : 0);
    centers = links.map((link) => link.offsetTop + link.offsetHeight / 2);
    ahead.setAttribute('d', path(centers[0], centers[centers.length - 1]));
    place();
  }
  function place() {
    if (!height) return;
    const i = Math.max(0, starts.findLastIndex((start) => current >= start)), next = i + 1;
    const t = next < starts.length ? clamp((current - starts[i]) / (starts[next] - starts[i] || 1), 0, 1) : 0;
    const y = centers[i] + (next < starts.length ? (centers[next] - centers[i]) * t : 0);
    fruit.style.transform = `translate(${wave(y)}px,${y}px) rotate(${y / 17}rad)`;
    done.setAttribute('d', path(centers[0], y));
    links.forEach((link, j) => { if (j === i) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current'); });
    // A list taller than the window slides up as the mandarin moves down it.
    const room = innerHeight - TOP - BOTTOM;
    contents!.style.transform = height > room ? `translateY(${-clamp(y - room / 2, 0, height - room)}px)` : '';
  }
  let frame = 0, last = 0;
  function tick(time: number) {
    const elapsed = Math.min(50, time - last || 16), gap = scrollY - current;
    last = time;
    current += calm.matches || Math.abs(gap) < .4 ? gap : gap * (1 - Math.exp(-elapsed / 85));
    place();
    frame = current === scrollY ? 0 : requestAnimationFrame(tick);
  }
  addEventListener('scroll', () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } }, { passive: true });
  // Lazy images and fonts change where the headings are.
  new ResizeObserver(size).observe(document.querySelector('.prose')!);
  addEventListener('resize', size);
  void document.fonts.ready.then(size);
}
