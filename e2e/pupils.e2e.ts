import type { Page } from '@playwright/test';
import { expect, roomIsShown, test } from './helpers.ts';

test('a pupil goes from the first page to a place, and back in one press', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'My peg' }).tap();
  await expect(page.getByRole('heading', { name: 'My peg' })).toBeVisible();
  await roomIsShown(page);
  await page.getByRole('link', { name: 'Back' }).tap();
  await expect(page.getByRole('heading', { name: 'Our Classroom' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'My peg' })).toBeFocused();
});

test('a pupil looks around, and presses a symbol in the room', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Look around' }).tap();
  await page.locator('.pin[data-place="toilet"]').tap({ timeout: 15_000 });
  await expect(page.getByRole('heading', { name: 'Toilet' })).toBeVisible();
});

test('"Quiet" leads to the calm corner from a game, and stops it', async ({ page }) => {
  await page.goto('/#bounce');
  await page.getByRole('link', { name: 'Quiet' }).tap();
  await expect(page.getByRole('heading', { name: 'Calm corner' })).toBeVisible();
  await expect(page.locator('#bounce')).toBeHidden();
});

test('walking moves the view, and "Back" leads out', async ({ page }) => {
  await page.goto('/#walk-classroom');
  await roomIsShown(page);
  const before = await page.locator('#stage canvas').screenshot();
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(700);
  await page.keyboard.up('ArrowUp');
  await page.waitForTimeout(700);
  expect(before.equals(await page.locator('#stage canvas').screenshot())).toBe(false);
  await page.getByRole('link', { name: 'Back' }).tap();
  await expect(page.locator('#look')).toBeVisible();
});

test('a pupil draws a picture and pins it to the whiteboard', async ({ page }) => {
  await page.goto('/#draw');
  const paper = (await page.locator('#paper').boundingBox())!;
  await page.touchscreen.tap(paper.x + 100, paper.y + 80);
  await page.getByRole('button', { name: 'Pin it' }).tap();
  await expect(page.getByText("It's on the board!")).toBeVisible();
});

for (const without3D of [false, true]) {
  test.describe(without3D ? 'without 3D' : 'in 3D', () => {
    test.beforeEach(async ({ page }) => {
      if (!without3D) return;
      await page.addInitScript(() => {
        const real = HTMLCanvasElement.prototype.getContext as (...all: unknown[]) => unknown;
        HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
          return kind.startsWith('webgl') ? null : real.call(this, kind, ...rest);
        } as typeof HTMLCanvasElement.prototype.getContext;
      });
    });

    test('the bubble tube starts, changes colour and stops', async ({ page }) => {
      await page.goto('/#bubble-tube');
      const message = page.locator('#tube-message');
      await page.getByRole('button', { name: 'Start' }).tap({ timeout: 15_000 });
      await expect(message).toHaveText('Blue bubbles.');
      await page.getByRole('button', { name: 'Colour' }).tap();
      await expect(message).toHaveText('Green bubbles.');
      await page.getByRole('button', { name: 'Stop' }).tap();
      await expect(message).toHaveText('The bubbles stopped.');
    });

    test('basketball can miss, and can go in', async ({ page }) => {
      await page.goto('/#basketball');
      const message = page.locator('#basketball-message');
      await page.getByRole('button', { name: 'Big throw' }).tap({ timeout: 15_000 });
      await expect(message).toHaveText('Too big. Try again.');
      await expect(async () => {
        await page.getByRole('button', { name: 'Small throw' }).tap();
        await expect(message).toHaveText('It went in!', { timeout: 2000 });
      }).toPass({ timeout: 20_000 }); // the ball has to come back first
    });

    test('the matching game can be finished', async ({ page }) => {
      await page.goto('/#match');
      await roomIsShown(page);
      const wanted = await page.locator('#match-symbol').getAttribute('src');
      await page.locator('#match-cards button', { has: page.locator(`img[src="${wanted}"]`) }).tap();
      await expect(page.locator('#match-message')).toContainText('Yes');
      await expect(page.locator('#match-go')).toBeVisible();
    });
  });
}

test.describe('with only the keyboard', () => {
  test.use({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false });

  test('a pupil reaches a place, and Escape goes back to the same button', async ({ page }) => {
    await page.goto('/');
    const isOnTable = () => page.evaluate(() => (document.activeElement as HTMLElement).dataset.place === 'table');
    for (let i = 0; i < 20 && !(await isOnTable()); i++) await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
    await expect(page.getByRole('heading', { name: 'My table' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('link', { name: 'My table' })).toBeFocused();
  });
});

test('with only one switch, the lit choice is the one that gets picked', async ({ page }) => {
  await page.goto('/#settings');
  await page.getByRole('group', { name: 'One switch' }).getByText('On', { exact: true }).tap();
  await page.locator('#settings .close').tap();
  await page.locator('#places .lit', { hasText: 'Toilet' }).waitFor({ timeout: 25_000 });
  await page.keyboard.press('Space');
  await expect(page.getByRole('heading', { name: 'Toilet' })).toBeVisible();
});

test.describe('holding the one switch', () => {
  const start = async (page: Page, settings: object) => {
    await page.addInitScript((saved) => localStorage.setItem('our-classroom-settings', saved), JSON.stringify({ oneSwitch: true, ...settings }));
    await page.goto('/#drawings');
    await page.locator('.lit').waitFor({ timeout: 15_000 });
  };
  const calm = (page: Page) => page.getByRole('heading', { name: 'Calm corner' });

  test('goes to "Quiet" from a pop-up, and letting go there does nothing', async ({ page }) => {
    await start(page, {});
    await page.keyboard.down('Space');
    await expect(calm(page)).toBeVisible({ timeout: 2500 });
    await page.keyboard.up('Space');
    await page.waitForTimeout(1000);
    await expect(calm(page)).toBeVisible();
    await expect(page.locator('.lit')).toHaveCount(0);
  });

  test('a slow press still picks the choice that was lit, and only once', async ({ page }) => {
    await start(page, { seconds: 1 });
    const next = page.locator('#drawing-next.lit');
    await next.waitFor({ timeout: 15_000 });
    await page.keyboard.down('Space');
    await page.waitForTimeout(1200); // longer than each choice stays lit
    await expect(next).toBeVisible();
    await expect(page.locator('#drawing-count')).toContainText('1 of');
    await page.keyboard.up('Space');
    await expect(page.locator('#drawing-count')).toContainText('2 of');
  });

  test('does nothing more than a press when a helper turns it off', async ({ page }) => {
    await start(page, { holdForQuiet: false });
    await page.locator('#drawing-next.lit').waitFor({ timeout: 25_000 });
    await page.keyboard.down('Space');
    await expect(page.locator('#drawing-count')).toContainText('2 of', { timeout: 500 });
    await page.waitForTimeout(2000);
    await expect(calm(page)).toBeHidden();
    await page.keyboard.up('Space');
  });
});

test('settings are remembered', async ({ page }) => {
  await page.goto('/#settings');
  await page.getByText('Symbols only').tap();
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/symbols-only/);
  await expect(page.getByRole('radio', { name: 'Symbols only' })).toBeChecked();
});
