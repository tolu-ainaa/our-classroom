import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, PUPIL_PAGES, roomIsShown, test } from './helpers.ts';

const RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

async function expectNoProblems(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(RULES).analyze();
  expect(violations.flatMap(({ id, nodes }) => nodes.map(({ target }) => `${id}: ${target.join(' ')}`))).toEqual([]);
}

test.describe('axe finds no problems on', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } }); // nothing is half faded while it checks colours

  for (const address of PUPIL_PAGES) {
    test(address || 'the first page', async ({ page }) => {
      await page.goto(`/${address}`);
      if (await page.locator('#stage').isVisible()) await roomIsShown(page);
      await page.waitForTimeout(500); // for symbols that arrive once the room stands still
      await expectNoProblems(page);
    });
  }
  for (const address of ['symbols.html', 'teacher.html', 'teacher.html?place=pegs', 'teacher.html?place=calm-corner', 'teacher.html?versions']) {
    test(address, async ({ page }) => {
      await page.goto(`/${address}`);
      await expect(page.locator('h1:visible')).toHaveCount(1);
      await expectNoProblems(page);
    });
  }
});

const SIZES = [
  { name: 'a small phone', width: 320, height: 568, least: 44 },
  { name: 'a phone', width: 375, height: 812, least: 44 },
  { name: 'a phone on its side', width: 812, height: 375, least: 44 },
  { name: 'a tablet', width: 768, height: 1024, least: 44 },
  { name: 'a laptop', width: 1280, height: 800, least: 44 },
  { name: 'a short, narrow window', width: 320, height: 440, least: 44 },
  { name: 'a laptop zoomed in to 200%', width: 640, height: 400, least: 24 },
  { name: 'a laptop zoomed in to 400%', width: 320, height: 256, least: 24 },
];

/** Everything that is too small to press, or that runs off the side of the page. */
const problemsNow = (page: Page, least: number) =>
  page.evaluate((least) => {
    const problems: string[] = [];
    const isSeen = (element: Element) =>
      element.getBoundingClientRect().width > 1 && getComputedStyle(element).visibility !== 'hidden' && !element.closest('[inert], .only-heard');
    const nameOf = (element: Element) => element.id || element.textContent!.trim();
    if (document.documentElement.scrollWidth > innerWidth + 1) problems.push('the page scrolls sideways');
    for (const element of document.querySelectorAll('a, button, input, summary')) {
      if (!isSeen(element)) continue;
      const { width, height } = (element.closest('label') ?? element).getBoundingClientRect();
      if (width < least || height < least) problems.push(`${nameOf(element)} is ${Math.round(width)} by ${Math.round(height)}`);
    }
    for (const element of document.querySelectorAll('a, button, label, h1, h2, p, legend, summary')) {
      const { left, right } = element.getBoundingClientRect();
      if (isSeen(element) && (left < -1 || right > innerWidth + 1)) problems.push(`${nameOf(element)} is off the side`);
    }
    return problems;
  }, least);

// Still pictures here, as the layout is the same and they are much faster to check.
for (const { name, width, height, least } of SIZES) {
  test(`everything fits, and is big enough to press, on ${name}`, async ({ page }) => {
    test.slow(); // it visits every page
    await page.setViewportSize({ width, height });
    await page.goto('/?no-3d');
    for (const address of PUPIL_PAGES) {
      if (address === '#walk-classroom') continue; // it needs 3D
      await page.evaluate((hash) => (location.hash = hash), address);
      if (await page.locator('#stage').isVisible()) await roomIsShown(page);
      await page.waitForTimeout(450); // for a pop-up to grow into place
      expect(await problemsNow(page, least), address || 'the first page').toEqual([]);
      if (!address) continue;
      // Nothing may cover the way out. Behind a pop-up, the page's own Back can't be pressed, so look for Close.
      const isPopUp = await page.locator('.pop-up:visible').count();
      await page.locator(isPopUp ? '.pop-up:visible .close' : 'section:visible .back').click({ trial: true, timeout: 3000 });
    }
  });
}

test('"Quiet" can be seen and pressed on every page, even with more space between letters', async ({ page }) => {
  await page.goto('/?no-3d');
  await page.addStyleTag({ content: '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }' });
  for (const address of PUPIL_PAGES.filter((one) => one !== '#calm')) {
    await page.evaluate((hash) => (location.hash = hash), address);
    await page.locator('#quiet').click({ trial: true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), address).toBe(true);
  }
});

test('high contrast mode still shows what is chosen', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/#settings');
  const colourOf = (value: string) =>
    page.locator(`.tools label:has([name="oneSwitch"][value="${value}"])`).evaluate((label) => getComputedStyle(label).backgroundColor);
  expect(await colourOf('false')).not.toBe(await colourOf('true'));
});
