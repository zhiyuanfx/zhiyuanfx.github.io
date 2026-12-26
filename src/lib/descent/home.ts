// Scrolling the homepage rolls a mandarin down a contour map. One number drives everything: the scroll position.
import { calm, clamp, ease, polyline, type XY } from './math';
import { planRoute, type Block, type Box, type Route } from './route';
import { drawTerrain } from './terrain';
import * as bar from './top-bar';

// Where the mandarin belongs on the footer drawing (lulu-goodbye-bare.webp), as fractions of its width and height.
const SEAT = { x: .2288, y: .11875, size: .23356 };
const PHONE = 820;

export function startDescent() {
  const get = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;
  const world = get<HTMLElement>('#world'), land = get<HTMLElement>('#land'), map = get<SVGSVGElement>('#route'), trail = get<SVGPathElement>('#trail path');
  const fruit = get<HTMLElement>('#fruit'), pet = get<HTMLElement>('#pet');
  const [rolling, resting] = [...fruit.children] as HTMLElement[];
  const sections = bar.links.map((link) => document.getElementById(link.hash.slice(1))!);

  let route: Route, pace: XY[] = [], size = 0, rollingSize = 0, max = 1, leaves = 0, width = 0, height = 0, current = scrollY;
  let stops: XY[] = [], line: XY[] = [], summit = 0;
  // How far the fruit still is from where the scroll position puts it, after the window changed height.
  let drift = 0;

  const padding = () => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);

  function survey() {
    width = world.clientWidth;
    height = world.offsetHeight;
    const top = world.getBoundingClientRect().top, narrow = innerWidth < PHONE;
    const box = (element: Element): Box => { const r = element.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top - top, b: r.bottom - top }; };
    const blocks = [...document.querySelectorAll<HTMLElement>('[data-side]')].map((element): Block => {
      const column = element.querySelector('.column'), heading = element.querySelector('.section-heading'), panel = box(element.querySelector('.panel')!);
      return { side: element.dataset.side!, b: box(element).b, panel: column ? { ...panel, l: box(column).l, r: box(column).r } : panel, heading: heading ? box(heading).t : undefined };
    });
    const seat = box(pet), petWidth = seat.r - seat.l;
    size = petWidth * SEAT.size;
    route = planRoute({
      width, narrow, blocks,
      end: { x: seat.l + petWidth * SEAT.x, y: seat.t + (seat.b - seat.t) * SEAT.y },
      newsTop: box(get('.news')).t, selectedTop: box(get('.selected-work')).t,
    });
    rollingSize = narrow ? Math.min(size * .8, route.gutter * 1.5) : size * .8;
    max = maxScroll();
    drift = 0;
    setPace(top + scrollY);
    drawTerrain(land, route, width, height);
    drawRoute();
    drawProfile();
    place();
  }

  /** Which route height the fruit is at for each scroll position: it stays mid-screen and takes its time over the crossings. */
  function setPace(offset: number) {
    const { legs, start, end, points, bends, find } = route;
    pace = [[0, start.y]];
    legs.forEach((leg, i) => {
      if (i && !(bends && i === 1)) pace.push([leg.a + offset - innerHeight * .42, leg.a]);
      pace.push([leg.b + offset - innerHeight * .6, leg.b]);
    });
    pace = pace.filter(([scroll], i) => !i || (scroll > 0 && scroll < max));
    pace.push([max, end.y]);
    for (let i = 1; i < pace.length; i++) pace[i][0] = Math.max(pace[i][0], pace[i - 1][0] + 1);
    if (!bends) return;
    // The first stretch bends a lot, so cover it at an even speed along the path.
    const [scroll, y] = pace[1], last = Math.max(2, find(y)), even: XY[] = [];
    for (let i = 4; i < last; i += 4) even.push([scroll * points[i].s / points[last].s, points[i].y]);
    pace.splice(1, 0, ...even);
  }
  function depthAt(scroll: number) {
    let i = 1;
    while (i < pace.length - 1 && scroll > pace[i][0]) i++;
    const [a, u] = pace[i - 1], [b, v] = pace[i];
    return u + (v - u) * clamp((scroll - a) / (b - a), 0, 1);
  }

  function drawRoute() {
    const { points, keys } = route;
    leaves = points[Math.max(1, points.findIndex((point) => point.s > 5))].y;
    map.setAttribute('viewBox', `0 0 ${width} ${height}`);
    map.style.height = `${height}px`;
    map.innerHTML = `<defs><linearGradient id="route-ink" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${height}"><stop offset="${(keys[8][0] / height).toFixed(3)}" stop-color="#062c40"/><stop offset="${(keys[9][0] / height).toFixed(3)}" stop-color="#fff"/></linearGradient></defs><path class="ahead" stroke="url(#route-ink)" d="${polyline(points.map(({ x, y }): XY => [x, y]))}"/><path class="hint" d="${arrow()}"/>`;
  }
  /** An arrow behind the waiting fruit, pointing at it and on along the route. */
  function arrow() {
    const { points, start, narrow } = route, ahead = points[Math.max(1, points.findIndex((point) => point.s > 45))];
    const angle = Math.atan2(ahead.y - start.y, ahead.x - start.x), tip = rollingSize / 2 + 9, length = narrow ? 36 : 46;
    const from = (distance: number, spread = 0, barb = 0) => `${(start.x - distance * Math.cos(angle) - barb * Math.cos(angle + spread)).toFixed(1)} ${(start.y - distance * Math.sin(angle) - barb * Math.sin(angle + spread)).toFixed(1)}`;
    return `M${from(tip + length)}L${from(tip)}M${from(tip, .62, 14)}L${from(tip)}L${from(tip, -.62, 14)}`;
  }

  function drawProfile() {
    const { width, top, range, centers } = bar.measure(), pad = padding();
    const ground = (scroll: number) => top + (1 - route.level(depthAt(scroll))) * range;
    stops = sections.map((section, i): XY => [i ? clamp(section.getBoundingClientRect().top + scrollY - pad, 0, max) : 0, centers[i]]);
    stops.push([max, width - 16]);
    line = bar.climb(centers[0], top, range);
    summit = line.length;
    for (let i = 0; i < stops.length - 1; i++) for (let k = 0; k < 24; k++) {
      const t = k / 24;
      line.push([stops[i][1] + (stops[i + 1][1] - stops[i][1]) * t, ground(stops[i][0] + (stops[i + 1][0] - stops[i][0]) * t)]);
    }
    line.push([width - 16, top + range], [width, top + range]);
    bar.drawBar(line, stops.slice(0, -1).map(([scroll, x]): XY => [x, ground(scroll)]));
  }

  function place() {
    const { points, legs, end, at, find } = route, progress = clamp(current / max, 0, 1), spot = at(depthAt(current) + drift);
    const landing = ease(clamp((progress - .975) / .025, 0, 1)), lastTurn = legs[legs.length - 1].b, total = points[points.length - 1].turn;
    const diameter = rollingSize + (size - rollingSize) * ease(clamp((spot.y - lastTurn) / (end.y - lastTurn), 0, 1));
    // A whole number of turns, so the stem is on top when the drawn mandarin takes over in the footer.
    const turns = total ? spot.turn / total * Math.round(total / (rollingSize * .42) / (2 * Math.PI)) : 0;
    fruit.style.transform = `translate(${spot.x.toFixed(2)}px,${spot.y.toFixed(2)}px) scale(${(diameter / 100).toFixed(4)})`;
    rolling.style.transform = `rotate(${(turns * 360).toFixed(2)}deg)`;
    rolling.style.opacity = String(1 - clamp(landing * 2 - 1, 0, 1));
    resting.style.opacity = String(clamp(landing * 2, 0, 1));
    fruit.classList.toggle('idle', progress < .002);
    map.classList.toggle('left', spot.y > leaves);
    // The travelled part, only as far back as the screen shows.
    const travelled: XY[] = [];
    for (let k = find(spot.y - innerHeight * 1.2); k <= spot.i; k += 2) travelled.push([points[k].x, points[k].y]);
    trail.setAttribute('d', polyline([...travelled, [spot.x, spot.y]]));
    // The same position on the top bar.
    let i = 0;
    while (i < stops.length - 2 && current >= stops[i + 1][0]) i++;
    const [a, x] = stops[i], [b, nextX] = stops[i + 1];
    bar.moveFruit(line, summit, x + (nextX - x) * clamp((current - a) / (b - a || 1), 0, 1));
    const active = Math.min(sections.length - 1, stops.findLastIndex(([scroll]) => current >= scroll - (scroll && innerHeight * .35)));
    bar.links.forEach((link, j) => { if (j === active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current'); });
  }

  // Follow the scroll with a little weight, so a wheel click reads as a roll.
  let frame = 0, last = 0;
  function tick(time: number) {
    const elapsed = Math.min(50, time - last || 16), shrink = (gap: number) => calm.matches || Math.abs(gap) < .4 ? 0 : gap * Math.exp(-elapsed / 85);
    last = time;
    current = scrollY - shrink(scrollY - current);
    drift = shrink(drift);
    place();
    frame = current === scrollY && !drift ? 0 : requestAnimationFrame(tick);
  }
  const roll = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };
  addEventListener('scroll', roll, { passive: true });
  // Coming back from a note: start where the reader left off instead of rolling down from the summit.
  addEventListener('note-position-restored', () => { current = scrollY; place(); });

  // Links on this page travel the route instead of jumping.
  let trip = 0;
  const stop = () => { cancelAnimationFrame(trip); trip = 0; };
  for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(type, stop, { passive: true });
  function travel(goal: number) {
    stop();
    const from = scrollY, start = performance.now(), duration = clamp(550 + Math.abs(goal - from) * .2, 600, 1900);
    if (calm.matches) { scrollTo(0, goal); return; }
    const step = (time: number) => {
      const t = clamp((time - start) / duration, 0, 1);
      scrollTo(0, from + (goal - from) * (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2));
      trip = t < 1 ? requestAnimationFrame(step) : 0;
    };
    trip = requestAnimationFrame(step);
  }
  const goalOf = (target: Element | null) => !target || target.id === 'about' ? 0 : clamp(target.getBoundingClientRect().top + scrollY - padding(), 0, maxScroll());
  document.addEventListener('click', (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]'), target = link && document.getElementById(link.hash.slice(1));
    if (!target || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    travel(goalOf(target));
  });
  addEventListener('popstate', () => travel(history.state?.notePosition?.y ?? goalOf(document.getElementById(location.hash.slice(1)))));

  survey();
  if (document.fonts.status !== 'loaded') void document.fonts.ready.then(survey);
  let wait = 0;
  new ResizeObserver(() => {
    if (world.clientWidth === width && world.offsetHeight === height) return;
    clearTimeout(wait);
    wait = window.setTimeout(() => { current = scrollY; survey(); }, 120);
  }).observe(world);
  // Phones hide and show the address bar while scrolling. That changes the window height, and with it the scroll position
  // where the page ends, so the pace has to follow or the fruit stops short of the capybara.
  addEventListener('resize', () => {
    const before = depthAt(current) + drift;
    max = maxScroll();
    setPace(world.getBoundingClientRect().top + scrollY);
    drift = before - depthAt(current);
    drawProfile();
    roll();
  });
}
