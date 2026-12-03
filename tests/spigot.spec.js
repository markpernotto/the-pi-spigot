// The page is loaded as-is. Tests that need a different setting rewrite that one
// constant on the way in (see `open`), and read the page's own top-level variables
// (fracCount, cap, cols, ...) with page.evaluate — so the page needs no test hooks.
const fs = require('fs');
const path = require('path');
const { test, expect, devices } = require('@playwright/test');

const HTML = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const URL = 'https://pi.test/';
const BG = [0x0E, 0x17, 0x26];

// first 500 digits of π (with the leading 3, no decimal point)
const PI =
  '31415926535897932384626433832795028841971693993751058209749445923078164062862089986280348253421170679821480865132823066470938446095505822317253594081284811174502841027019385211055596446229489549303819644288109756659334461284756482337867831652712019091456485669234603486104543266482133936072602491412737245870066063155881748815209209628292540917153643678925903600113305305488204665213841469519415116094330572703657595919530921861173819326117931051185480744623799627495673518857527248912279381830119491';

function setConst(html, re, line) {
  if (!re.test(html)) throw new Error(`couldn't find ${re} in index.html — did the setting move?`);
  return html.replace(re, line);
}

async function open(page, { fillMinutes, dir, fontPx, query = '' } = {}) {
  let html = HTML;
  if (fillMinutes !== undefined) html = setConst(html, /^let FILL_MINUTES = [^;]*;/m, `let FILL_MINUTES = ${fillMinutes};`);
  if (dir) html = setConst(html, /^const DIR=\{[^}]*\};/m, `const DIR=${JSON.stringify(dir)};`);
  if (fontPx) html = setConst(html, /^const FONT_PX = [^;]*;/m, `const FONT_PX = ${fontPx};`);
  await page.route((u) => u.hostname === 'pi.test', (route) => route.fulfill({ contentType: 'text/html', body: html }));
  await page.goto(URL + query);
}

const digits = (page) => page.evaluate('fracCount');

// open the controls as a person would, then skip the page's short "just arrived" guard
// (that guard has its own phone test below)
async function reveal(page) {
  await page.locator('.dock').hover();
  await page.evaluate('arrived = -1e9');
}

test.describe('digits', () => {
  test('are exactly π, and Copy copies all of them', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.clock.install();
    await open(page);
    await page.clock.fastForward(499_000);           // 499 seconds → 499 digits after "3."
    await expect(page.locator('#n')).toHaveText('499 digits');

    await reveal(page);
    await page.locator('#copy').click();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toBe('3.' + PI.slice(1));
  });

  test('arrive one per second', async ({ page }) => {
    await page.clock.install();
    await open(page);
    // frames come every ~16ms, so allow a digit to land within one frame of its second
    await page.clock.runFor(980);
    expect(await digits(page)).toBe(0);
    await page.clock.runFor(40);
    expect(await digits(page)).toBe(1);
    await page.clock.runFor(9_000);
    expect(await digits(page)).toBe(10);
  });

  test('catch up after a sleeping tab without freezing the page', async ({ page }) => {
    await open(page);
    const owed = 7_200;                              // pretend the tab slept for 2 hours
    await page.evaluate(`last -= ${owed * 1000}`);
    let worst = 0;
    while ((await digits(page)) < owed) {
      const t = Date.now();
      await page.evaluate('1');                      // round-trip to the page's main thread
      worst = Math.max(worst, Date.now() - t);
    }
    expect(worst, 'longest the page was unresponsive (ms)').toBeLessThan(250);
  });
});

test.describe('the clock (FILL_MINUTES)', () => {
  for (const [w, h] of [[1280, 800], [800, 600], [1920, 1080], [390, 844]]) {
    test(`fills a ${w}×${h} screen in 10 minutes`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await open(page, { fillMinutes: 10 });
      const cap = await page.evaluate('cap');
      expect(Math.abs(cap - 602) / 602).toBeLessThan(0.05); // 600 digits + "3."
    });
  }

  test('stays accurate when the window is resized', async ({ page }) => {
    await page.clock.install();
    await open(page, { fillMinutes: 10 });
    await page.clock.fastForward(120_000);
    await page.setViewportSize({ width: 700, height: 1000 });
    await page.clock.runFor(100);
    expect(await digits(page)).toBe(120);
    const cap = await page.evaluate('cap');
    expect(Math.abs(cap - 602) / 602).toBeLessThan(0.05);
  });
});

test.describe('direction (DIR)', () => {
  // where digit i should land, written out independently of the page's code
  function cellOf(i, dir, cols, rows) {
    let c = dir.major === 'row' ? i % cols : Math.floor(i / rows);
    let r = dir.major === 'row' ? Math.floor(i / cols) : i % rows;
    if (dir.fromRight) c = cols - 1 - c;
    if (dir.fromBottom) r = rows - 1 - r;
    return [c, r];
  }

  for (const major of ['row', 'col'])
    for (const fromRight of [false, true])
      for (const fromBottom of [false, true]) {
        const dir = { major, fromRight, fromBottom };
        test(`lays out ${JSON.stringify(dir)}`, async ({ page }) => {
          await page.setViewportSize({ width: 400, height: 300 });
          await page.emulateMedia({ reducedMotion: 'reduce' });
          await page.clock.install();
          await open(page, { dir, fontPx: 40 });
          await page.clock.runFor(5_000);            // ~"3.14159"
          const n = (await digits(page)) + 2;        // characters on screen, incl. "3."
          expect(n).toBeGreaterThanOrEqual(6);

          const g = await page.evaluate('({cols, rows, cellW, cellH, mX, mY, dpr})');
          const ink = await page.evaluate(({ g, BG }) => {
            const ctx = document.getElementById('c').getContext('2d');
            const out = [];
            for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) {
              const d = ctx.getImageData((g.mX + c * g.cellW) * g.dpr, (g.mY + r * g.cellH) * g.dpr,
                                         g.cellW * g.dpr, g.cellH * g.dpr).data;
              let n = 0;
              for (let p = 0; p < d.length; p += 4)
                if (Math.abs(d[p] - BG[0]) + Math.abs(d[p + 1] - BG[1]) + Math.abs(d[p + 2] - BG[2]) > 150) n++;
              out.push(n > 10);
            }
            return out;
          }, { g, BG });

          const filled = [...Array(n).keys()].map((i) => cellOf(i, dir, g.cols, g.rows));
          const [nc, nr] = filled[n - 1];            // newest digit glows; skip its neighbours
          for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) {
            const want = filled.some(([fc, fr]) => fc === c && fr === r);
            const nearNewest = !want && Math.abs(c - nc) <= 1 && Math.abs(r - nr) <= 1;
            if (!nearNewest) expect(ink[r * g.cols + c], `cell (${c},${r})`).toBe(want);
          }
        });
      }
});

const pressed = (page, sel) => expect(page.locator(sel)).toHaveAttribute('aria-pressed', 'true');

test.describe('settings', () => {
  test('can come from the URL', async ({ page }) => {
    await open(page, { query: '?flow=col&from=br&minutes=10' });
    expect(await page.evaluate('({...DIR, FILL_MINUTES})'))
      .toEqual({ major: 'col', fromRight: true, fromBottom: true, FILL_MINUTES: 10 });
    await pressed(page, '[data-flow=col]');
    await pressed(page, '[data-from=br]');
    await expect(page.locator('[data-min][aria-pressed=true]')).toHaveCount(0); // 10m isn't a preset; that's fine
    expect(Math.abs((await page.evaluate('cap')) - 602) / 602).toBeLessThan(0.05);
  });

  test('ignores nonsense in the URL', async ({ page }) => {
    await open(page, { query: '?flow=sideways&from=middle&minutes=banana' });
    expect(await page.evaluate('({...DIR, FILL_MINUTES})'))
      .toEqual({ major: 'row', fromRight: false, fromBottom: false, FILL_MINUTES: null });
  });

  test('change from the controls, and the URL follows', async ({ page }) => {
    await open(page);
    await reveal(page);
    await page.locator('[data-from=br]').click();
    await page.locator('[data-flow=col]').click();
    expect(await page.evaluate('({...DIR})')).toEqual({ major: 'col', fromRight: true, fromBottom: true });
    await pressed(page, '[data-from=br]');
    await pressed(page, '[data-flow=col]');
    expect(new globalThis.URL(page.url()).search).toBe('?flow=col&from=br');

    await page.locator('[data-from=tl]').click();
    await page.locator('[data-flow=row]').click();
    expect(page.url()).toBe(URL);                    // back to the defaults → a clean link
  });

  test('picking a timer starts it now', async ({ page }) => {
    await page.clock.install();
    await open(page);
    await page.clock.fastForward(30_000);
    expect(await digits(page)).toBe(30);
    await reveal(page);
    await page.locator('[data-min="1"]').click();
    expect(await digits(page)).toBe(0);              // π starts over…
    expect(Math.abs((await page.evaluate('cap')) - 62) / 62).toBeLessThan(0.1); // …sized to fill in 1 min
    expect(new globalThis.URL(page.url()).search).toBe('?minutes=1');
    await page.locator('[data-min=""]').click();
    expect(await page.evaluate('FILL_MINUTES')).toBe(null);
    expect(page.url()).toBe(URL);
  });
});

test.describe('controls', () => {
  test('stay hidden until the mouse reaches the bottom edge', async ({ page }) => {
    await open(page);
    const controls = page.locator('.controls');
    await expect(controls).toHaveCSS('opacity', '0');
    await page.mouse.move(640, 300);
    await expect(controls).toHaveCSS('opacity', '0');
    await page.locator('.dock').hover();
    await expect(controls).toHaveCSS('opacity', '1');
  });

  test.describe('on a phone', () => {
    const { defaultBrowserType, ...pixel } = devices['Pixel 7'];
    test.use(pixel);

    test('reveal on the first tap at the bottom edge, without pressing anything', async ({ page, context }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await open(page);
      const before = await page.evaluate('({...DIR, FILL_MINUTES})');
      for (const b of await page.locator('.controls button').all()) {
        await page.mouse.move(0, 0);                 // fresh arrival each time
        const box = await b.boundingBox();
        await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
        expect(await page.evaluate('({...DIR, FILL_MINUTES})')).toEqual(before);
        await page.locator('canvas').tap({ position: { x: 50, y: 50 } }); // tap away to hide
        await page.waitForTimeout(400);
      }
      await page.locator('.dock').tap();
      await expect(page.locator('.controls')).toHaveCSS('opacity', '1');
      await page.waitForTimeout(400);
      await page.locator('#copy').tap();
      await expect(page.locator('#toast')).toHaveText(/^Copied/);
    });
  });
});
