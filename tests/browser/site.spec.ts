import { test, expect } from '@playwright/test';
for (const width of [320, 375, 768, 919, 1440, 1920]) {
  test(`homepage and math article fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/');
    await expect(page.locator('section[data-section]')).toHaveCount(6);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const order = await page.locator('section[data-section]').evaluateAll(nodes => nodes.map(n => n.id));
    expect(order).toEqual(['about','research','projects','experience','publications','notes']);
    // Every section is one tap away at every width, and the labels never overlap.
    const labels = await page.locator('#primary-nav a').evaluateAll(nodes => nodes.map(n => { const r = n.getBoundingClientRect(); return { left: r.left, right: r.right }; }));
    expect(labels).toHaveLength(6);
    expect(labels[0].left).toBeGreaterThanOrEqual(0);
    expect(labels[5].right).toBeLessThanOrEqual(width);
    for (let i = 1; i < labels.length; i++) expect(labels[i].left).toBeGreaterThanOrEqual(labels[i - 1].right - .5);
    await page.locator('#primary-nav').getByRole('link', { name: 'Projects' }).click();
    await expect(page).toHaveURL(/#projects$/);
    await expect(page.locator('#primary-nav a[aria-current]')).toHaveText('Projects');
    await page.goto('/notes/webull-auto-trading/');
    await expect(page.locator('.trading-framework')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.locator('.framework-node-live')).toContainText('Webull');
    if (width === 375 || width === 1440) {
      await page.locator('.trading-framework').screenshot({ path: test.info().outputPath(`trading-framework-${width}.png`) });
    }
    await page.goto('/notes/llm-sparsity/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('QIPrune: Quantum-Inspired Pruning of Large Language Models');
    await expect(page.locator('.katex-error')).toHaveCount(0);
    await expect(page.locator('.prose table')).toHaveCount(4);
    await expect(page.locator('.qiprune-panels img')).toHaveCount(2);
    for (const image of await page.locator('.qiprune-panels img').all()) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (width === 375 || width === 1440) {
      await page.locator('.qiprune-figure').screenshot({ path: test.info().outputPath(`qiprune-figure-${width}.png`) });
      await page.getByRole('heading', { name: 'Test set: WikiText-2', exact: true }).scrollIntoViewIfNeeded();
      await page.screenshot({ path: test.info().outputPath(`qiprune-results-${width}.png`) });
    }
    await page.goto('/notes/turboquant/');
    await expect(page.locator('.katex-display')).toHaveCount(28);
    await expect(page.locator('.katex-error')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const displays = await page.locator('.katex-display').evaluateAll(nodes => nodes.map(n => getComputedStyle(n).overflowX));
    expect(displays.every(value => value === 'auto')).toBe(true);
    await page.goto('/notes/awq/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('AWQ: Activation-Aware Weight Quantization');
    await expect(page.locator('.katex-error')).toHaveCount(0);
    await expect(page.locator('.katex-display')).toHaveCount(19);
    await expect(page.locator('.prose table')).toHaveCount(5);
    await expect(page.locator('.awq-figure img')).toHaveCount(2);
    for (const image of await page.locator('.awq-figure img').all()) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.goto('/notes/interior-point-methods/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Interior-Point Methods for Linear Programming');
    await expect(page.locator('.katex-error')).toHaveCount(0);
    await expect(page.locator('.katex-display')).toHaveCount(18);
    // The KaTeX stylesheet must match the renderer's version; otherwise its layout classes, such as .strut, are unstyled.
    expect(await page.locator('.katex .strut').first().evaluate(n => getComputedStyle(n).display)).toBe('inline-block');
    // Equation numbers sit at the right edge when the equation fits, and never cover a wide, scrolling equation.
    const tags = await page.locator('.katex-display').evaluateAll(displays => displays.flatMap(d => {
      const tag = d.querySelector('.tag');
      if (!tag) return [];
      const html = d.querySelector('.katex-html')!.getBoundingClientRect();
      const t = tag.getBoundingClientRect();
      const mathRight = Math.max(...[...d.querySelectorAll('.katex-html > .base')].map(b => b.getBoundingClientRect().right));
      return [{ fits: d.scrollWidth <= d.clientWidth, overlap: mathRight - t.left, gap: html.right - t.right }];
    }));
    expect(tags).toHaveLength(15);
    expect(tags.every(tag => tag.overlap <= 0.5)).toBe(true);
    expect(tags.filter(tag => tag.fits).every(tag => Math.abs(tag.gap) <= 0.5)).toBe(true);
    await expect(page.locator('.prose table')).toHaveCount(2);
    await expect(page.locator('.ipm-figure img')).toHaveCount(3);
    for (const image of await page.locator('.ipm-figure img').all()) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.goto('/notes/mccormick-big-m/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('McCormick Envelopes and Big-M Constraints');
    await expect(page.locator('.katex-error')).toHaveCount(0);
    await expect(page.locator('.katex-display')).toHaveCount(9);
    await expect(page.locator('.prose table')).toHaveCount(5);
    await expect(page.locator('.mcc-figure img')).toHaveCount(2);
    for (const image of await page.locator('.mcc-figure img').all()) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.goto('/notes/column-and-constraint-generation/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Benders-Dual Cuts and Column-and-Constraint Generation');
    await expect(page.locator('.katex-error')).toHaveCount(0);
    await expect(page.locator('.katex-display')).toHaveCount(16);
    await expect(page.locator('.prose table')).toHaveCount(7);
    await expect(page.locator('.ccg-figure img')).toHaveCount(1);
    for (const image of await page.locator('.ccg-figure img').all()) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.goto('/notes/guided-llm-sampling/');
    await expect(page.locator('.prose table')).toHaveCount(6);
    await expect(page.locator('.katex-error')).toHaveCount(0);
    expect(await page.locator('.katex-display').count()).toBeGreaterThan(10);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.locator('.article-subtitle')).toHaveCount(0);
    await expect(page.locator('.article-meta time')).toHaveText('Mar 15, 2026');
    await expect(page.locator('.article-header .tags li')).toHaveText(['Power Sampling', 'MCMC', 'LLM']);
    await expect(page.locator('.sampling-figure img')).toHaveCount(2);
    const diagram = page.locator('.sampling-figure img').first();
    await diagram.scrollIntoViewIfNeeded();
    await expect.poll(() => diagram.evaluate(n => (n as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    if (width === 375 || width === 1440) {
      await page.screenshot({ path: test.info().outputPath(`sampling-diagram-${width}.png`) });
    }
    const figure = page.locator('.sampling-figure img').last();
    await figure.scrollIntoViewIfNeeded();
    await expect.poll(() => figure.evaluate(n => (n as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    if (width === 375 || width === 1440) {
      await page.screenshot({ path: test.info().outputPath(`sampling-figure-${width}.png`) });
      await page.getByRole('heading', { name: 'Problems 30–39: 12 MCMC steps, 12 seeds' }).scrollIntoViewIfNeeded();
      await page.screenshot({ path: test.info().outputPath(`sampling-results-${width}.png`) });
    }
  });
}
test('search, counts, literal input, sorting, and article return state', async ({ page }) => {
  await page.goto('/#notes');
  const search = page.getByRole('searchbox');
  await expect(page.locator('.note-card')).toHaveCount(12);
  await expect(page.locator('.note-card').first()).toContainText('Nov 29, 2026');
  await page.locator('#note-sort').click();
  await expect(page.locator('.note-card').first()).toContainText('Nov 1, 2023');
  await search.fill('better reasoning');
  await expect(page.locator('.note-card')).toHaveCount(1);
  await expect(page.locator('.match-count')).toContainText('occurrence');
  await expect(page.locator('.note-excerpt')).toContainText(/sampling/i);
  await page.locator('.note-card h3 a').click();
  await expect(page).toHaveURL(/q=better\+reasoning&sort=asc/);
  await page.goBack();
  await expect(search).toHaveValue('better reasoning');
  await page.goForward();
  await expect(page.locator('.prose')).toBeVisible();
  await page.locator('.back-link').first().click();
  await expect(search).toHaveValue('better reasoning');
  await expect(page.locator('#note-sort')).toHaveAttribute('data-order', 'asc');
  await expect(page.locator('.note-card')).toHaveCount(1);
  await search.fill('Q^{-1}');
  await expect(page.locator('.note-card')).toHaveCount(1);
  await expect(page.locator('.match-count')).toHaveText(/\d+ occurrences/);
  await search.fill('<img src=x onerror=alert(1)>');
  await expect(page.locator('#note-empty')).toBeVisible();
  await expect(page.locator('#note-list img')).toHaveCount(0);
  await search.fill('   ');
  await expect(page.locator('.note-card')).toHaveCount(12);
});
test('keyboard navigation, reduced motion, and all local resources', async ({ page, request }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto');
  for (const image of await page.locator('img').all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate(n => (n as HTMLImageElement).complete && (n as HTMLImageElement).naturalWidth > 0)).toBe(true);
  }
  const resume = await page.getByRole('link', { name: 'Resume Download ↓' }).getAttribute('href');
  expect((await request.get(resume!)).status()).toBe(200);
  expect((await request.get('/favicon.png')).status()).toBe(200);
  await expect(page.locator('.contact-card a[href*="linkedin.com/in/zhiyuan-jia-241533295"]')).toHaveCount(1);
  await expect(page.locator('#publications a[href="https://arxiv.org/abs/2503.15878"]')).toHaveCount(1);
});

test('articles and all notes remain readable without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4322/');
  await expect(page.locator('.note-card')).toHaveCount(12);
  await expect(page.locator('#primary-nav')).toBeVisible();
  await page.goto('http://127.0.0.1:4322/notes/turboquant/');
  await expect(page.locator('.katex-display')).toHaveCount(28);
  await expect(page.locator('.katex-error')).toHaveCount(0);
  await context.close();
});

test('linked research, project, experience, and publication cards share the correct notes', async ({ page, request }) => {
  await page.goto('/');
  const expected = [
    ['#llm-sparsity', '/notes/llm-sparsity/'],
    ['#guided-sampling', '/notes/guided-llm-sampling/'],
    ['#quantum-optimization', '/notes/quantum-hamiltonian-descent/'],
    ['.project-card:nth-of-type(1)', '/notes/webull-auto-trading/'],
    ['.project-card:nth-of-type(2)', '/notes/ai-art-detection/'],
    ['.project-card:nth-of-type(3)', '/notes/gptcheck/'],
    ['.project-card:nth-of-type(4)', '/notes/yourplan/'],
    ['.timeline-row:nth-child(1)', '/notes/guided-llm-sampling/'],
    ['.timeline-row:nth-child(2)', '/notes/llm-sparsity/'],
    ['.timeline-row:nth-child(3)', '/notes/quantum-hamiltonian-descent/'],
    ['.publication:nth-of-type(1)', '/notes/llm-sparsity/'],
    ['.publication:nth-of-type(2)', '/notes/quantum-hamiltonian-descent/'],
  ];
  for (const [selector, href] of expected) {
    await expect(page.locator(selector + ' .card-link')).toHaveAttribute('href', href);
    expect((await request.get(href)).status()).toBe(200);
  }
  await page.locator('#llm-sparsity').click({ position: { x: 25, y: 25 } });
  await expect(page).toHaveURL(/\/notes\/llm-sparsity\//);
  await page.locator('.back-link').first().click();
  await expect(page).toHaveURL(/#research$/);
  const arxiv = page.locator('.publication:nth-of-type(2) .paper-link');
  await expect(arxiv).toHaveAttribute('href', 'https://arxiv.org/abs/2503.15878');
  await expect(arxiv).toHaveAttribute('target', '_blank');
  expect(await arxiv.evaluate(el => getComputedStyle(el).zIndex)).toBe('2');
});
test('whole note card opens article and restores exact position repeatedly, including browser back', async ({ page }) => {
  await page.goto('/?sort=asc#notes');
  await page.locator('.note-card').nth(2).scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => scrollY);
  for (let visit = 0; visit < 2; visit++) {
    await page.locator('.note-card').nth(2).click({ position: { x: 20, y: 20 } });
    await expect(page.locator('.prose')).toBeVisible();
    await page.locator('.back-link').first().click();
    await expect(page.locator('#note-sort')).toHaveAttribute('data-order', 'asc');
    await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(y, 0);
  }
  await page.locator('.note-card').nth(2).click({ position: { x: 20, y: 20 } });
  await page.goBack();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(y, 0);
});
test('the introduction leaves no empty space under the photo', async ({ page }) => {
  await page.goto('/');
  for (const width of [820, 955, 1024, 1180, 1181, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const gap = await page.evaluate(async () => {
      await document.fonts.ready;
      const photo = document.querySelector('.portrait')!.getBoundingClientRect(), bio = document.querySelector('.bio')!;
      const text = document.createRange();
      text.selectNodeContents(bio);
      const below = [...text.getClientRects()].filter((line) => line.left < photo.right && line.top >= photo.bottom - 4);
      return Math.min(bio.getBoundingClientRect().bottom, ...below.map((line) => line.top)) - photo.bottom;
    });
    // Wrapped text moves down in whole lines, so up to a line and a half (about 23px each) can stay open.
    expect(Math.abs(gap), `gap at ${width}px`).toBeLessThan(36);
  }
});
