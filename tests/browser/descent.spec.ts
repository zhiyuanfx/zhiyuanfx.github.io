import { test, expect, type Page } from '@playwright/test';
// The homepage route: a dotted line from the summit to the capybara, with a mandarin on it at the current scroll position.
const sizes = [[360, 640], [390, 844], [820, 1180], [1024, 768], [1440, 900], [1920, 1080]];
const jump = (page: Page, fraction: number) => page.evaluate((t) => scrollTo({ top: t * (document.documentElement.scrollHeight - innerHeight), behavior: 'instant' }), fraction);
/** Waits until the mandarin has caught up with the scroll position. */
const settle = (page: Page) => page.evaluate(() => new Promise<void>((resolve) => {
  const fruit = document.querySelector<HTMLElement>('#fruit')!;
  let previous = '', still = 0;
  const check = () => { still = fruit.style.transform === previous ? still + 1 : 0; previous = fruit.style.transform; if (still > 5) resolve(); else requestAnimationFrame(check); };
  check();
}));
const fruitBox = (page: Page) => page.locator('#fruit').evaluate((n) => { const r = n.getBoundingClientRect(); return { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2, size: r.width }; });

for (const [width, height] of sizes) {
  test(`the route only goes down and the mandarin stays in view at ${width}x${height}`, async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('request', (request) => { if (!/^(http:\/\/127\.0\.0\.1:4322|data:)/.test(request.url())) problems.push(`outside request: ${request.url()}`); });
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.locator('.strip').first()).toBeAttached();
    await page.evaluate(() => document.fonts.ready);
    const route = (await page.locator('#route .ahead').getAttribute('d'))!.slice(1).split('L').map((point) => point.split(' ').map(Number));
    expect(route.length).toBeGreaterThan(500);
    expect(route.every(([, y], i) => !i || y >= route[i - 1][1] - .05)).toBe(true);
    // The route runs beside the panels, never under one.
    const covered = await page.evaluate((points) => {
      const top = document.querySelector('#world')!.getBoundingClientRect().top;
      const panels = [...document.querySelectorAll('.panel')].map((n) => n.getBoundingClientRect());
      return points.filter(([x, y]) => panels.some((r) => x > r.left - 8 && x < r.right + 8 && y + top > r.top && y + top < r.bottom)).length;
    }, route);
    expect(covered).toBe(0);
    let last = -Infinity;
    for (let step = 0; step <= 10; step++) {
      await jump(page, step / 10);
      await settle(page);
      const fruit = await fruitBox(page), depth = fruit.y + await page.evaluate(() => scrollY);
      expect(fruit.y).toBeGreaterThan(60);
      expect(fruit.y).toBeLessThan(height);
      expect(depth).toBeGreaterThanOrEqual(last - .5);
      last = depth;
    }
    expect(problems).toEqual([]);
  });
}

test('the mandarin waits at the summit with an arrow and lands on the capybara', async ({ page }) => {
  await page.goto('/');
  await settle(page);
  await expect(page.locator('.hint')).toHaveCSS('opacity', '1');
  await jump(page, 1);
  await settle(page);
  await expect(page.locator('.hint')).toHaveCSS('opacity', '0');
  await expect(page.locator('#fruit img').last()).toHaveCSS('opacity', '1');
  const fruit = await fruitBox(page), pet = (await page.locator('#pet').boundingBox())!;
  expect(Math.abs(fruit.x - (pet.x + pet.width * .2288))).toBeLessThan(1);
  expect(Math.abs(fruit.y - (pet.y + pet.height * .11875))).toBeLessThan(1);
  await jump(page, 0);
  await expect(page.locator('.hint')).toHaveCSS('opacity', '1');
});

// A phone's address bar hides and shows while scrolling: the window changes height but the page does not.
for (const [width, short, tall] of [[390, 760, 840], [1440, 760, 900]]) {
  test(`the mandarin still lands after the window changes height at ${width}px`, async ({ page }) => {
    const miss = async () => {
      await settle(page);
      const fruit = await fruitBox(page), pet = (await page.locator('#pet').boundingBox())!;
      return Math.hypot(fruit.x - (pet.x + pet.width * .2288), fruit.y - (pet.y + pet.height * .11875));
    };
    await page.setViewportSize({ width, height: short });
    await page.goto('/');
    const length = await page.evaluate(() => document.documentElement.scrollHeight);
    await jump(page, .5);
    await settle(page);
    // Hidden on the way down.
    await page.setViewportSize({ width, height: tall });
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(length);
    await jump(page, 1);
    expect(await miss()).toBeLessThan(1);
    // Shown on the way up, then hidden only after reaching the end.
    await jump(page, .5);
    await page.setViewportSize({ width, height: short });
    await jump(page, 1);
    expect(await miss()).toBeLessThan(1);
    await page.setViewportSize({ width, height: tall });
    expect(await miss()).toBeLessThan(1);
  });
}

test('the top bar travels to each section, and Back returns to the previous one', async ({ page }) => {
  await page.goto('/');
  for (const name of ['Research', 'Publications', 'Notes', 'Experience']) {
    await page.locator('#primary-nav').getByRole('link', { name }).click();
    await expect.poll(() => page.locator(`#${name.toLowerCase()}`).evaluate((n) => Math.abs(n.getBoundingClientRect().top - 90))).toBeLessThan(2);
    await expect(page.locator('#primary-nav a[aria-current]')).toHaveText(name);
  }
  await page.goBack();
  await expect(page).toHaveURL(/#notes$/);
  await expect.poll(() => page.locator('#notes').evaluate((n) => Math.abs(n.getBoundingClientRect().top - 90))).toBeLessThan(2);
});

test('the map is redrawn when a search makes the page shorter', async ({ page }) => {
  await page.goto('/#notes');
  const drawn = () => page.evaluate(() => Math.abs(parseFloat(document.querySelector<SVGElement>('#route')!.style.height) - document.querySelector<HTMLElement>('#world')!.offsetHeight));
  await expect.poll(drawn).toBeLessThan(1);
  await page.getByRole('searchbox').fill('better reasoning');
  await expect(page.locator('.note-card')).toHaveCount(1);
  await expect.poll(drawn).toBeLessThan(1);
});

test('the contents list on a note follows the reader, even when it is taller than the window', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 700 });
  await page.goto('/notes/quantum-hamiltonian-descent/');
  const links = page.locator('.contents a');
  await expect(links.first()).toHaveAttribute('aria-current', 'true');
  for (const fraction of [.3, .6, 1]) {
    await jump(page, fraction);
    await expect.poll(async () => { const box = (await page.locator('.contents [aria-current]').boundingBox())!; return box.y > 78 && box.y + box.height < 700; }).toBe(true);
  }
  await expect(links.last()).toHaveAttribute('aria-current', 'true');
  await page.setViewportSize({ width: 900, height: 700 });
  await expect(page.locator('.contents')).toBeHidden();
});
